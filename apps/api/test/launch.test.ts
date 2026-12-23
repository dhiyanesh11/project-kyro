import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { isBlockedName } from '@ark/shared';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config/index.js';
import { openDatabase } from '../src/db/index.js';
import { MailQuotaError, MailRouter } from '../src/lib/mailRouter.js';
import { MemoryMailer } from '../src/lib/mailer.js';
import { networkOf } from '../src/plugins/security.js';
import { Browser, ORIGIN, passenger, testApp } from './helpers.js';

const quiet = { warn: () => undefined, error: () => undefined };
const msg = { to: 'a@b.c', subject: 's', text: 't', html: 'h' };

describe('mail allowance', () => {
  it('stops new sign-ups first and keeps room for people who already have an account', async () => {
    const db = openDatabase(':memory:');
    const mailer = new MemoryMailer();
    const router = new MailRouter(db, [{ name: 'first', mailer, dailyLimit: 20 }], quiet);
    for (let i = 0; i < 17; i++) await router.send(msg, 'signup');
    expect(router.canSend('signup')).toBe(false);
    await expect(router.send(msg, 'signup')).rejects.toBeInstanceOf(MailQuotaError);
    await expect(router.send(msg, 'notice')).rejects.toBeInstanceOf(MailQuotaError);
    for (let i = 0; i < 3; i++) await router.send(msg, 'essential');
    await expect(router.send(msg, 'essential')).rejects.toBeInstanceOf(MailQuotaError);
    expect(mailer.sent.length).toBe(20);
  });

  it('uses the second sender when the first is down or used up, remembers usage, and starts fresh the next day', async () => {
    const db = openDatabase(':memory:');
    const good = new MemoryMailer();
    const down = { send: async () => Promise.reject(new Error('refused')) };
    let now = Date.UTC(2026, 11, 22, 20);
    const make = () => new MailRouter(db, [{ name: 'first', mailer: down, dailyLimit: 5 }, { name: 'second', mailer: good, dailyLimit: 2 }], quiet, () => now);
    await make().send(msg);
    await make().send(msg);
    expect(good.sent.length).toBe(2);
    await expect(make().send(msg)).rejects.toThrow('refused'); // second is used up, first is still down
    now += 24 * 3600 * 1000;
    await make().send(msg);
    expect(good.sent.length).toBe(3);
  });

  it('tells people to come back instead of taking a sign-up it cannot confirm', async () => {
    const t = await testApp();
    (t.mailer as MemoryMailer & { canSend?: (p: string) => boolean }).canSend = (p) => p !== 'signup';
    const b = new Browser(t.app);
    await expect(passenger(t, b, 'late_one')).rejects.toThrow(/mail_quota/);
    expect(t.ctx.db.prepare('SELECT COUNT(*) FROM users').pluck().get()).toBe(0);
    await t.app.close();
  });
});

describe('production settings', () => {
  const good = {
    NODE_ENV: 'production', COOKIE_SECURE: 'true', SMTP_HOST: 'smtp.test', SMTP_USER: 'u', SMTP_PASS: 'p',
    WEB_ORIGINS: 'https://ark.kyro.in', JWT_ISSUER: 'https://api.kyro.in', MAIL_FROM: 'ARK <hi@mail.kyro.in>', TURNSTILE_SECRET: '0x4secret',
    JWT_PRIVATE_JWK: '{}', OTP_PEPPER: Buffer.alloc(32, 1).toString('base64'), EMAIL_ENC_KEY: Buffer.alloc(32, 2).toString('base64'), EMAIL_HMAC_KEY: Buffer.alloc(32, 3).toString('base64'),
  };
  it('can run without the human check, but only when told to', async () => {
    expect((await loadConfig({ ...good, TURNSTILE_SECRET: 'off' })).turnstileSecret).toBeUndefined();
  });
  it('starts with real values', async () => {
    expect((await loadConfig(good)).webOrigins).toEqual(['https://ark.kyro.in']);
  });
  it.each([
    ['WEB_ORIGINS', 'http://localhost:5173'],
    ['WEB_ORIGINS', 'https://ark.kyro.in/'],
    ['WEB_ORIGINS', 'https://ark.example.in'],
    ['JWT_ISSUER', 'http://localhost:8787'],
    ['MAIL_FROM', 'ARK-100K <no-reply@localhost>'],
    ['SMTP_PASS', ''],
    ['TURNSTILE_SECRET', ''],
  ])('refuses %s=%s', async (key, value) => {
    await expect(loadConfig({ ...good, [key]: value })).rejects.toThrow(key);
  });
});

describe('shared addresses', () => {
  it('groups an IPv6 customer by /64 and leaves IPv4 alone', () => {
    expect(networkOf('103.21.4.9')).toBe('103.21.4.9');
    expect(networkOf('::ffff:103.21.4.9')).toBe('103.21.4.9');
    expect(networkOf('2409:40f0:10a2:0001:abcd::1')).toBe('2409:40f0:10a2:1::/64');
    expect(networkOf('2409:40F0:10a2:1:ffff:1:2:3')).toBe('2409:40f0:10a2:1::/64');
    expect(networkOf('2409::1')).toBe('2409:0:0:0::/64');
  });
});

describe('crash reports', () => {
  let t: Awaited<ReturnType<typeof testApp>>;
  beforeEach(async () => {
    t = await testApp();
  });
  afterEach(() => t.app.close());
  it('accepts a short report and rejects anything odd', async () => {
    const b = new Browser(t.app);
    expect((await b.request('POST', '/api/v1/report', { message: 'boom', page: '/ship', kind: 'crash' })).statusCode).toBe(204);
    expect((await b.request('POST', '/api/v1/report', { message: 'x'.repeat(400), page: '/', kind: 'crash' })).statusCode).toBe(400);
  });
});

describe('names', () => {
  it.each(['chutiya_01', 'b1tch.x', 'mc_bc', 'gandu', 'randi_99', 'f.u.c.k', 'sex_69', 'official'])('blocks %s', (n) => {
    expect(isBlockedName(n)).toBe(true);
  });
  it.each(['brandi', 'sussex_ali', 'skills', 'grapes', 'mcqueen', 'abc123', 'lundgren', 'captain_ravi', 'priya.07', 'killua'])('allows %s', (n) => {
    expect(isBlockedName(n)).toBe(false);
  });
});

describe('behind Vercel', () => {
  const secret = 'a-long-secret-that-only-vercel-knows-0123';
  const start = async () => {
    const config = await loadConfig({ NODE_ENV: 'test', DATABASE_PATH: ':memory:', WEB_ORIGINS: ORIGIN, HIBP_CHECK: 'false', PROXY_SECRET: secret });
    return (await buildApp(config, { mailer: new MemoryMailer() })).app;
  };

  it('refuses anyone who goes around the website, but answers the health check', async () => {
    const app = await start();
    const get = (url: string, headers = {}) => app.inject({ method: 'GET', url, headers }).then((r) => r.statusCode);
    expect(await get('/api/v1/ship/status')).toBe(403);
    expect(await get('/api/v1/ship/status', { 'x-ark-proxy': 'wrong' })).toBe(403);
    expect(await get('/api/v1/ship/status', { 'x-ark-proxy': secret })).toBe(200);
    expect(await get('/healthz')).toBe(200);
    await app.close();
  });

  it('counts limits per visitor, not per proxy', async () => {
    const app = await start();
    const left = async (ip: string) => Number((await app.inject({ method: 'GET', url: '/api/v1/ship/status', headers: { 'x-ark-proxy': secret, 'x-forwarded-for': `${ip}, 76.76.21.9` } })).headers['x-ratelimit-remaining']);
    const first = await left('203.0.113.1');
    expect(await left('203.0.113.1')).toBe(first - 1);
    expect(await left('203.0.113.2')).toBe(first);
    await app.close();
  });
});

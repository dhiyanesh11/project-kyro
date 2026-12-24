import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Browser, ORIGIN, passenger, testApp } from './helpers.js';
import { acceptsMail } from '../src/lib/emailDomain.js';
import { ageBand } from '../src/modules/auth/service.js';

let t: Awaited<ReturnType<typeof testApp>>;
beforeAll(async () => {
  t = await testApp();
});
afterAll(async () => {
  await t.app.close();
});

const base = { password: 'correct horse battery', dob: '2000-05-01', acceptTerms: true };

/** Holds a seat in this browser and returns a signup body that books it. */
async function signupBody(b: Browser, username: string, email: string, extra: Record<string, unknown> = {}) {
  const hold = await b.request('POST', '/api/v1/pods/hold', { spot: 'surprise' });
  return { ...base, username, email, booking: { number: hold.json().hold.number, department: 'garden', showPublic: false }, ...extra };
}

function lastChallenge(): string {
  return t.ctx.db.prepare('SELECT id FROM otp_challenges ORDER BY created_at DESC, rowid DESC LIMIT 1').pluck().get() as string;
}

describe('signup books a seat and confirms it by email code', () => {
  it('creates an account, emails a code and only verifies with the right code from the same browser', async () => {
    const b = new Browser(t.app);
    const body = await signupBody(b, 'pilot.one', 'Pilot@Example.com');
    const res = await b.request('POST', '/api/v1/auth/signup', body);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ next: 'otp', purpose: 'verify_email', emailHint: 'p***@e***.com' });
    const code = t.mailer.lastCode()!;

    // Unverified accounts are not passengers yet.
    t.ship.invalidate();
    expect((await b.request('GET', '/api/v1/ship/status')).json().onBoard).toBe(0);

    const other = new Browser(t.app);
    const stolen = await other.request('POST', '/api/v1/auth/otp/verify', { challengeId: res.json().challengeId, code });
    expect(stolen.statusCode).toBe(400);

    const wrong = await b.request('POST', '/api/v1/auth/otp/verify', { challengeId: res.json().challengeId, code: code === '000000' ? '111111' : '000000' });
    expect(wrong.json().error).toBe('invalid_code');

    const ok = await b.request('POST', '/api/v1/auth/otp/verify', { challengeId: res.json().challengeId, code });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().user).toMatchObject({ username: 'pilot.one', ageBand: 'adult', pod: { number: body.booking.number, department: 'garden' } });

    const replay = await b.request('POST', '/api/v1/auth/otp/verify', { challengeId: res.json().challengeId, code });
    expect(replay.statusCode).toBe(400);

    t.ship.invalidate();
    expect((await b.request('GET', '/api/v1/ship/status')).json().onBoard).toBe(1);
  });

  it('never stores the email in plain text', () => {
    const row = t.ctx.db.prepare('SELECT id, email_enc FROM users WHERE username = ?').get('pilot.one') as { id: string; email_enc: Buffer };
    expect(row.email_enc.toString('latin1')).not.toContain('example');
    expect(t.ctx.vault.open(row.email_enc, row.id)).toBe('pilot@example.com');
  });

  it('one email = one seat: a second signup with the same email books nothing', async () => {
    const b = new Browser(t.app);
    const sent = t.mailer.sent.length;
    const body = await signupBody(b, 'someone.else', 'pilot@example.com');
    const dupe = await b.request('POST', '/api/v1/auth/signup', body);
    expect(dupe.json()).toMatchObject({ next: 'otp' }); // same shape as a real signup: no account oracle
    expect(t.mailer.sent.length).toBe(sent + 1);
    expect(t.mailer.sent.at(-1)!.subject).toContain('Sign-up attempt');
    expect(t.ctx.db.prepare("SELECT COUNT(*) FROM pods WHERE status = 'claimed'").pluck().get()).toBe(1);
  });

  it('takes the usernames people already have: underscores and numbers anywhere, and a typed @', async () => {
    const { usernameSchema } = await import('@ark/shared/schemas');
    const ok = (v: string) => usernameSchema.safeParse(v).success;
    for (const name of ['_asha', 'asha_', '_asha_', '__asha__', 'a__b', '9lives', '007', 'a.b_c', '_.a', '@_Asha_ ']) expect(ok(name), name).toBe(true);
    for (const name of ['.asha', 'asha.', 'a..b', '___', '_._', 'ab', 'a b', 'a-b', 'asha!', '_admin', '__kyro__', 'x'.repeat(21)]) expect(ok(name), name).toBe(false);

    const b = new Browser(t.app);
    const res = await b.request('POST', '/api/v1/auth/signup', await signupBody(b, '@_Asha__07_', 'asha07@y.com'));
    expect(res.statusCode).toBe(200);
    const done = await b.request('POST', '/api/v1/auth/otp/verify', { challengeId: res.json().challengeId, code: t.mailer.lastCode() });
    expect(done.json().user.username).toBe('_asha__07_');
    await b.request('POST', '/api/v1/auth/logout');
    for (const identifier of ['_asha__07_', '@_Asha__07_']) {
      const login = await b.request('POST', '/api/v1/auth/login', { identifier, password: base.password });
      expect(login.json().user?.username, identifier).toBe('_asha__07_');
    }
  });

  it('rejects taken usernames, missing terms, seats held by another browser, under-13s and blocked names', async () => {
    const b = new Browser(t.app);
    const taken = await b.request('POST', '/api/v1/auth/signup', await signupBody(b, 'pilot.one', 'x@y.com'));
    expect(taken.json().fields.username).toBeTruthy();

    const noTerms = await b.request('POST', '/api/v1/auth/signup', await signupBody(b, 'terms.less', 'tl@y.com', { acceptTerms: false }));
    expect(noTerms.json().fields.acceptTerms).toBeTruthy();

    const holder = new Browser(t.app);
    const held = (await holder.request('POST', '/api/v1/pods/hold', { number: 5000 })).json().hold.number;
    const sniped = await b.request('POST', '/api/v1/auth/signup', { ...base, username: 'sniper', email: 's@y.com', booking: { number: held, department: 'garden' } });
    expect(sniped.json().error).toBe('pod_taken');

    const kid = await b.request('POST', '/api/v1/auth/signup', await signupBody(b, 'kid.one', 'k@k.com', { dob: `${new Date().getUTCFullYear() - 10}-01-01` }));
    expect(kid.statusCode).toBe(403);
    const rude = await b.request('POST', '/api/v1/auth/signup', await signupBody(b, 'kyro_official', 'r@r.com'));
    expect(rude.statusCode).toBe(400);
    expect(ageBand('2010-06-01', new Date('2026-12-21'))).toBe('teen');
  });
});

describe('login with new-device OTP and remembered devices', () => {
  it('trusted browser signs in without OTP; new browser needs OTP', async () => {
    const b = new Browser(t.app);
    await passenger(t, b, 'crew.two');
    await b.request('POST', '/api/v1/auth/logout');

    const again = await b.request('POST', '/api/v1/auth/login', { identifier: 'crew.two', password: 'long enough pass' });
    expect(again.json().next).toBe('session');

    const phone = new Browser(t.app, 'Mozilla/5.0 (Linux; Android 14) Chrome/131.0 Mobile');
    const login = await phone.request('POST', '/api/v1/auth/login', { identifier: 'CREW.TWO@ark.test', password: 'long enough pass' });
    expect(login.json()).toMatchObject({ next: 'otp', purpose: 'new_device' });
    expect(t.mailer.sent.at(-1)!.text).toContain('Chrome on Android');
    const ok = await phone.request('POST', '/api/v1/auth/otp/verify', { challengeId: login.json().challengeId, code: t.mailer.lastCode() });
    expect(ok.statusCode).toBe(200);

    const devices = (await phone.request('GET', '/api/v1/me/devices')).json();
    expect(devices).toHaveLength(2);
    expect(devices.filter((d: { current: boolean }) => d.current)).toHaveLength(1);
  });

  it('wrong password is generic and locks after repeated failures', async () => {
    const b = new Browser(t.app);
    const unknown = await b.request('POST', '/api/v1/auth/login', { identifier: 'nobody', password: 'whatever123' });
    const wrong = await b.request('POST', '/api/v1/auth/login', { identifier: 'crew.two', password: 'whatever123' });
    expect(unknown.json().error).toBe('invalid_credentials');
    expect(wrong.json().error).toBe('invalid_credentials');
    for (let i = 0; i < 8; i++) await b.request('POST', '/api/v1/auth/login', { identifier: 'locked.user', password: 'x' });
    expect((await b.request('POST', '/api/v1/auth/login', { identifier: 'locked.user', password: 'x' })).statusCode).toBe(429);
  });
});

describe('sessions', () => {
  it('rotates refresh tokens and kills the session on reuse', async () => {
    const b = new Browser(t.app);
    await b.request('POST', '/api/v1/auth/login', { identifier: 'pilot.one', password: base.password });
    await b.request('POST', '/api/v1/auth/otp/verify', { challengeId: lastChallenge(), code: t.mailer.lastCode() });
    const oldRefresh = b.cookie('ark_rt')!;
    expect(oldRefresh).toBeTruthy();

    expect((await b.request('POST', '/api/v1/auth/refresh')).statusCode).toBe(204);
    expect(b.cookie('ark_rt')).not.toBe(oldRefresh);

    t.ctx.db.prepare('UPDATE refresh_tokens SET used_at = used_at - 60000 WHERE used_at IS NOT NULL').run();
    const thief = await t.app.inject({
      method: 'POST',
      url: '/api/v1/auth/refresh',
      headers: { origin: ORIGIN, 'x-csrf-token': 'x' },
      cookies: { ark_rt: oldRefresh, ark_csrf: 'x' },
    });
    expect(thief.statusCode).toBe(401);
    expect((await b.request('GET', '/api/v1/me')).statusCode).toBe(401);
  });

  it('blocks cross-site writes', async () => {
    const res = await t.app.inject({ method: 'POST', url: '/api/v1/auth/login', headers: { origin: 'https://evil.example' }, payload: {} });
    expect(res.statusCode).toBe(403);
    const noCsrf = await t.app.inject({ method: 'POST', url: '/api/v1/auth/login', headers: { origin: ORIGIN }, payload: {} });
    expect(noCsrf.json().error).toBe('csrf');
  });
});

describe('email checks', () => {
  const fail = (code: string) => async () => Promise.reject(Object.assign(new Error(code), { code }));

  it('spots domains that cannot receive mail, and lets people through when DNS itself fails', async () => {
    const mx = async () => [{ exchange: 'mx.example.com', priority: 1 }];
    const a = async () => ['192.0.2.1'];
    expect(await acceptsMail('a@example.com', { resolveMx: mx, resolve4: fail('ENOTFOUND') } as never)).toBe(true);
    expect(await acceptsMail('a@gmial.con', { resolveMx: fail('ENOTFOUND'), resolve4: fail('ENOTFOUND') } as never)).toBe(false);
    expect(await acceptsMail('a@only-a-record.com', { resolveMx: fail('ENODATA'), resolve4: a } as never)).toBe(true);
    expect(await acceptsMail('a@example.com', { resolveMx: fail('ETIMEOUT'), resolve4: a } as never)).toBe(true);
  });

  it('never returns the code outside local test mode', async () => {
    const b = new Browser(t.app);
    const res = await b.request('POST', '/api/v1/auth/signup', await signupBody(b, 'no.leak', 'leak@y.com'));
    expect(res.json().next).toBe('otp');
    expect(res.body).not.toContain(t.mailer.lastCode()!);
  });

  it('lets someone who never entered their code sign up again with the same email', async () => {
    const b = new Browser(t.app);
    await b.request('POST', '/api/v1/auth/signup', await signupBody(b, 'half.done', 'half@y.com'));
    const again = await b.request('POST', '/api/v1/auth/signup', await signupBody(b, 'half.done', 'half@y.com', { password: 'a different phrase' }));
    expect(again.json()).toMatchObject({ next: 'otp', purpose: 'verify_email' });
    const ok = await b.request('POST', '/api/v1/auth/otp/verify', { challengeId: again.json().challengeId, code: t.mailer.lastCode() });
    expect(ok.json().user.username).toBe('half.done');
  });

  it('reports a failed code email instead of leaving people waiting', async () => {
    const b = new Browser(t.app);
    const send = t.mailer.send;
    t.mailer.send = async () => Promise.reject(new Error('smtp down'));
    const res = await b.request('POST', '/api/v1/auth/signup', await signupBody(b, 'mail.down', 'down@y.com'));
    t.mailer.send = send;
    expect(res.statusCode).toBe(503);
    const retry = await b.request('POST', '/api/v1/auth/signup', await signupBody(b, 'mail.down', 'down@y.com'));
    expect(retry.statusCode).toBe(200);
  });

  it('asks for a code on every sign-in when LOGIN_CODE is always', async () => {
    const b = new Browser(t.app);
    await passenger(t, b, 'every.time');
    await b.request('POST', '/api/v1/auth/logout');
    t.ctx.config.codeOnEveryLogin = true;
    const login = await b.request('POST', '/api/v1/auth/login', { identifier: 'every.time', password: 'long enough pass' });
    t.ctx.config.codeOnEveryLogin = false;
    expect(login.json()).toMatchObject({ next: 'otp', purpose: 'new_device' });
  });
});

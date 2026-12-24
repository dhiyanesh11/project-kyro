import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup } from '../src/jobs/scheduler.js';
import { fingerprint } from '../src/modules/dashboard/access.js';
import { Browser, passenger, testApp } from './helpers.js';

const API = '/api/v1';
const PAGE = `${API}/auth/control`;
const NOWHERE = `${API}/auth/no-such-page`;
const PASSWORD = 'long enough pass';

let t: Awaited<ReturnType<typeof testApp>>;
let owner: Browser;
beforeEach(async () => {
  t = await testApp();
  t.ctx.config.dashboardOwner = fingerprint('boss_kyro@ark.test');
  owner = new Browser(t.app);
});
afterEach(() => t.app.close());

const add = (b: Browser, email: string, password = PASSWORD) => b.request('POST', `${PAGE}/people`, { email, password });

/** What a visitor can tell apart: status, body and headers, without the values that differ on every reply. */
function visible(res: Awaited<ReturnType<Browser['request']>>) {
  const { date: _date, ...headers } = res.headers;
  return { status: res.statusCode, body: res.body, headers };
}

async function expectNothingHere(b: Browser) {
  for (const path of ['', '/', '/numbers', '/passengers?q=a', '/people']) {
    expect(visible(await b.request('GET', PAGE + path)), path).toEqual(visible(await b.request('GET', NOWHERE + path)));
  }
  const id = 'a'.repeat(64);
  expect(visible(await add(b, 'friend@ark.test'))).toEqual(visible(await b.request('POST', `${NOWHERE}/people`, { email: 'x' })));
  expect(visible(await b.request('DELETE', `${PAGE}/people/${id}`))).toEqual(visible(await b.request('DELETE', `${NOWHERE}/people/${id}`)));
}

describe('dashboard', () => {
  it('looks like an address that does not exist to visitors, passengers and other admins', async () => {
    await expectNothingHere(new Browser(t.app));
    const asha = new Browser(t.app);
    await passenger(t, asha, 'asha');
    await expectNothingHere(asha);
    t.ctx.db.prepare("UPDATE users SET role = 'admin'").run();
    await expectNothingHere(asha);
    expect(t.ctx.db.prepare('SELECT COUNT(*) FROM dashboard_access').pluck().get()).toBe(0);
  });

  it('gives a broken request the same answer as an unknown address', async () => {
    for (const payload of ['{"email":', '']) {
      const [here, nowhere] = await Promise.all(
        [PAGE, NOWHERE].map((p) => t.app.inject({ method: 'POST', url: `${p}/people`, headers: { origin: 'http://localhost:5173', 'content-type': 'application/json' }, payload })),
      );
      expect([here!.statusCode, here!.body]).toEqual([nowhere!.statusCode, nowhere!.body]);
    }
    for (const method of ['HEAD', 'OPTIONS'] as const) {
      const [here, nowhere] = await Promise.all([PAGE, NOWHERE].map((url) => t.app.inject({ method, url, headers: { origin: 'http://localhost:5173', 'access-control-request-method': 'GET' } })));
      expect(here!.statusCode).toBe(nowhere!.statusCode);
      expect(Object.keys(here!.headers).sort()).toEqual(Object.keys(nowhere!.headers).sort());
    }
  });

  it('opens for the owner once their email is confirmed, however the address is written', async () => {
    t.ctx.config.dashboardOwner = fingerprint('the.captain@gmail.com');
    await owner.request('POST', `${API}/pods/hold`, { number: 7 });
    const res = await owner.request('POST', `${API}/auth/signup`, {
      username: 'boss_kyro', email: 'TheCaptain+ark@gmail.com', password: PASSWORD, dob: '1999-01-01', acceptTerms: true, booking: { number: 7, department: 'garden' },
    });
    await expectNothingHere(owner);
    await owner.request('POST', `${API}/auth/otp/verify`, { challengeId: res.json().challengeId, code: t.mailer.lastCode() });

    const page = await owner.request('GET', PAGE);
    expect(page.statusCode).toBe(200);
    expect(page.headers).toMatchObject({ 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' });
    const nonce = /<script nonce="([^"]+)">/.exec(page.body)?.[1];
    expect(page.headers['content-security-policy']).toContain(`script-src 'nonce-${nonce}'`);
    expect((await owner.request('GET', `${PAGE}/numbers`)).json().level).toBe('owner');
  });

  it('opens the page after the 15-minute pass ran out, but not after logging out', async () => {
    await passenger(t, owner, 'boss_kyro');
    owner.dropCookie('ark_at');
    expect((await owner.request('GET', PAGE)).statusCode).toBe(200);
    expect((await owner.request('GET', `${PAGE}/numbers`)).statusCode).toBe(404);
    expect((await owner.request('POST', `${API}/auth/refresh`)).statusCode).toBeLessThan(300);
    expect((await owner.request('GET', `${PAGE}/numbers`)).statusCode).toBe(200);
    await owner.request('POST', `${API}/auth/logout`);
    await expectNothingHere(owner);

    const asha = new Browser(t.app);
    await passenger(t, asha, 'asha');
    asha.dropCookie('ark_at');
    await expectNothingHere(asha);
  });

  it('lets the owner add people, who can look but not add others, and shuts them out at once', async () => {
    await passenger(t, owner, 'boss_kyro');
    const friend = new Browser(t.app);
    const added = await add(owner, 'Friend@ark.test');
    expect(added.json().people).toMatchObject([{ email: 'friend@ark.test', hasAccount: false }]);
    await expectNothingHere(friend);

    await passenger(t, friend, 'friend');
    expect((await friend.request('GET', PAGE)).statusCode).toBe(200);
    expect((await friend.request('GET', `${PAGE}/numbers`)).json().level).toBe('viewer');
    expect((await friend.request('GET', `${PAGE}/people`)).statusCode).toBe(404);
    expect((await add(friend, 'other@ark.test')).statusCode).toBe(404);

    const { people } = (await owner.request('GET', `${PAGE}/people`)).json();
    expect(people).toMatchObject([{ email: 'friend@ark.test', hasAccount: true }]);
    expect((await friend.request('DELETE', `${PAGE}/people/${people[0].id}`)).statusCode).toBe(404);
    expect((await owner.request('DELETE', `${PAGE}/people/${people[0].id}`)).json().people).toEqual([]);
    await expectNothingHere(friend);
    expect(t.ctx.db.prepare("SELECT action FROM audit_log WHERE action LIKE 'dashboard.%' ORDER BY id").pluck().all()).toEqual(['dashboard.added', 'dashboard.removed']);
  });

  it('asks for the password to add someone, and refuses bad, repeated and own addresses', async () => {
    await passenger(t, owner, 'boss_kyro');
    expect((await add(owner, 'friend@ark.test', 'wrong password')).json().error).toBe('wrong_password');
    expect((await add(owner, 'not an email')).json().fields.email).toMatch(/email address/);
    expect((await add(owner, 'boss_kyro@ark.test')).json().error).toBe('owner');
    expect((await add(owner, 'friend@ark.test')).statusCode).toBe(200);
    expect((await add(owner, 'friend@ark.test')).json().error).toBe('on_the_list');
    for (let i = 0; i < 5; i++) await add(owner, 'friend@ark.test', 'wrong password');
    expect((await add(owner, 'friend@ark.test')).statusCode).toBe(429);
  });

  it('forgets an added person who deletes their account, but not because of a sign-up they never finished', async () => {
    await passenger(t, owner, 'boss_kyro');
    await add(owner, 'friend@ark.test');
    const stranger = new Browser(t.app);
    await stranger.request('POST', `${API}/pods/hold`, { number: 9 });
    await stranger.request('POST', `${API}/auth/signup`, { username: 'fake', email: 'friend@ark.test', password: PASSWORD, dob: '1999-01-01', acceptTerms: true, booking: { number: 9, department: 'garden' } });
    await expectNothingHere(stranger);
    cleanup(t.ctx, Date.now() + 8 * 24 * 3600 * 1000);
    expect((await owner.request('GET', `${PAGE}/people`)).json().people).toHaveLength(1);

    const friend = new Browser(t.app);
    await passenger(t, friend, 'friend');
    await friend.request('DELETE', `${API}/me`, { password: PASSWORD });
    expect((await owner.request('GET', `${PAGE}/people`)).json().people).toEqual([]);
  });

  it('counts right, finds people, and never sends emails, hashes or ages to the wrong reader', async () => {
    await passenger(t, owner, 'boss_kyro', { number: 1000, department: 'cockpit' });
    await passenger(t, new Browser(t.app), 'teen_one', { number: 2000, dob: '2011-01-01' });
    await passenger(t, new Browser(t.app), 'old_hand', { number: 3000, showPublic: false });
    const day = 24 * 3600 * 1000;
    t.ctx.db.prepare("UPDATE users SET email_verified_at = email_verified_at - ?, created_at = created_at - ? WHERE username = 'old_hand'").run(10 * day, 10 * day);
    t.ctx.db.prepare("UPDATE sessions SET last_seen_at = last_seen_at - ? WHERE user_id = (SELECT id FROM users WHERE username = 'old_hand')").run(10 * day);
    const b = new Browser(t.app);
    await b.request('POST', `${API}/pods/hold`, { number: 4000 });
    await b.request('POST', `${API}/auth/signup`, { username: 'halfway', email: 'halfway@ark.test', password: PASSWORD, dob: '1999-01-01', acceptTerms: true, booking: { number: 4000, department: 'garden' } });

    const n = (await owner.request('GET', `${PAGE}/numbers?tz=330`)).json();
    expect(n).toMatchObject({ passengers: 3, today: 2, week: 2, active: 2, unfinished: 1 });
    expect(n.days).toHaveLength(30);
    expect([n.days[29].n, n.days[19].n]).toEqual([2, 1]);
    expect(n.days.reduce((sum: number, d: { n: number }) => sum + d.n, 0)).toBe(3);
    expect(n.jobs).toContainEqual({ name: 'Med bay', n: 2 });
    expect((await owner.request('GET', `${API}/ship/status`)).json().onBoard).toBe(n.passengers);

    const all = await owner.request('GET', `${PAGE}/passengers`);
    const list = all.json();
    expect(list.total).toBe(4);
    expect(list.people[3]).toMatchObject({ name: 'old_hand', pod: 3000, job: 'Med bay', shown: false, confirmed: true, teen: false });
    expect(list.people.find((p: { name: string }) => p.name === 'teen_one')).toMatchObject({ teen: true });
    expect(list.people.find((p: { name: string }) => p.name === 'halfway')).toMatchObject({ confirmed: false, pod: null, job: null });
    expect(all.body).not.toMatch(/ark\.test|argon|hash|password|@/i);

    const names = async (q: string) => (await owner.request('GET', `${PAGE}/passengers?q=${encodeURIComponent(q)}`)).json().people.map((p: { name: string }) => p.name);
    expect(await names('OLD')).toEqual(['old_hand']);
    expect(await names('2000')).toEqual(['teen_one']);
    expect(await names('%')).toEqual([]);
    expect(await names('o_d')).toEqual([]); // _ and % are plain characters here
    expect(await names('d_h')).toEqual(['old_hand']);

    await add(owner, 'old_hand@ark.test');
    const viewer = new Browser(t.app);
    const login = await viewer.request('POST', `${API}/auth/login`, { identifier: 'old_hand', password: PASSWORD });
    if (login.json().challengeId) await viewer.request('POST', `${API}/auth/otp/verify`, { challengeId: login.json().challengeId, code: t.mailer.lastCode() });
    const seen = (await viewer.request('GET', `${PAGE}/passengers`)).json();
    expect(seen.people).toHaveLength(4);
    expect(seen.people.some((p: { teen: boolean }) => p.teen)).toBe(false);
  });

  it('counts countries, for people who sign up now and for older accounts at their next visit', async () => {
    await passenger(t, owner, 'boss_kyro');
    const asha = new Browser(t.app);
    await passenger(t, asha, 'asha');
    expect((await owner.request('GET', `${PAGE}/numbers`)).json()).toMatchObject({ countries: [{ code: null, n: 2 }], countriesOn: true });

    t.ctx.config.trustCloudflare = true;
    const inFrance = new Browser(t.app);
    inFrance.country = 'FR';
    await passenger(t, inFrance, 'lea');
    owner.country = 'IN';
    asha.country = 'XX'; // Cloudflare couldn't tell
    await asha.request('GET', `${API}/me`);
    const n = (await owner.request('GET', `${PAGE}/numbers`)).json();
    expect(n.countries).toEqual([{ code: 'FR', n: 1 }, { code: 'IN', n: 1 }, { code: null, n: 1 }]);
    const people = (await owner.request('GET', `${PAGE}/passengers`)).json().people as { name: string; country: string | null }[];
    expect(Object.fromEntries(people.map((p) => [p.name, p.country]))).toEqual({ lea: 'FR', boss_kyro: 'IN', asha: null });

    asha.country = 'JP';
    await asha.request('GET', `${API}/me`);
    expect((await asha.request('GET', `${API}/me/export`)).json().account.country).toBe('JP');
    expect((await asha.request('GET', `${API}/me`)).body).not.toContain('JP'); // the site itself doesn't get it
    owner.country = undefined;
    expect((await owner.request('GET', `${PAGE}/numbers`)).json().countriesOn).toBe(false);
  });

  it('starts a new day at the reader’s midnight', async () => {
    await passenger(t, owner, 'boss_kyro');
    const { overview } = await import('../src/modules/dashboard/numbers.js');
    t.ctx.db.prepare('UPDATE users SET email_verified_at = ?').run(Date.UTC(2026, 11, 24, 18, 29)); // 23:59 in India
    const at = Date.UTC(2026, 11, 24, 18, 31); // 00:01 in India
    expect(overview(t.ctx, 330, at)).toMatchObject({ today: 0, week: 1 });
    expect(overview(t.ctx, 330, at).days.slice(-2)).toEqual([{ day: '2026-12-24', n: 1 }, { day: '2026-12-25', n: 0 }]);
    expect(overview(t.ctx, 0, at).days.at(-1)).toEqual({ day: '2026-12-24', n: 1 });
  });
});

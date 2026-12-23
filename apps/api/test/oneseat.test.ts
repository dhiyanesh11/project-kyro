import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { reindexEmails } from '../src/db/emailIndex.js';
import { Browser, passenger, testApp } from './helpers.js';

const PASSWORD = 'long enough pass';
const API = '/api/v1';

let t: Awaited<ReturnType<typeof testApp>>;
beforeEach(async () => {
  t = await testApp();
});
afterEach(() => t.app.close());

const booked = () => t.ctx.db.prepare("SELECT COUNT(*) FROM pods WHERE status = 'claimed'").pluck().get() as number;
const podOf = (username: string) =>
  t.ctx.db.prepare('SELECT p.number, p.department FROM pods p JOIN users u ON u.id = p.user_id WHERE u.username = ?').get(username) as { number: number; department: string } | undefined;

/** Holds a pod in this browser and signs up with it. The emailed code is not entered yet. */
async function signUp(b: Browser, username: string, email: string, number: number, department = 'garden') {
  const hold = await b.request('POST', `${API}/pods/hold`, { number });
  if (hold.statusCode !== 200) throw new Error(`hold failed: ${hold.body}`);
  return b.request('POST', `${API}/auth/signup`, { username, email, password: PASSWORD, dob: '1999-01-01', acceptTerms: true, booking: { number, department } });
}
const enterCode = (b: Browser, challengeId: string, code = t.mailer.lastCode()) => b.request('POST', `${API}/auth/otp/verify`, { challengeId, code });

describe('one passenger, one pod, for good', () => {
  it('refuses a second booking, a move, another hold and another sign-up while logged in', async () => {
    const b = new Browser(t.app);
    const { number } = await passenger(t, b, 'asha', { number: 500 });

    expect((await b.request('POST', `${API}/pods/claim`, { number: 900, department: 'garden' })).json().error).toBe('already_claimed');
    expect((await b.request('POST', `${API}/pods/move`, { number: 900 })).statusCode).toBe(404);
    expect((await b.request('POST', `${API}/pods/hold`, { number: 900 })).json().error).toBe('already_claimed');
    const second = await b.request('POST', `${API}/auth/signup`, {
      username: 'asha_two', email: 'other@ark.test', password: PASSWORD, dob: '1999-01-01', acceptTerms: true, booking: { number: 900, department: 'garden' },
    });
    expect(second.json().error).toBe('already_aboard');

    expect((await b.request('GET', `${API}/me`)).json()).toMatchObject({ boardingNo: 1, pod: { number } });
    expect(booked()).toBe(1);
  });

  it('gives one pod when a passenger without one books twice at the same moment', async () => {
    const b = new Browser(t.app);
    await passenger(t, b, 'asha', { number: 500 });
    t.ctx.db.prepare("DELETE FROM pods WHERE number = 500").run();
    const both = await Promise.all([600, 601].map((number) => b.request('POST', `${API}/pods/claim`, { number, department: 'garden' })));
    expect(both.map((r) => r.statusCode).sort()).toEqual([200, 409]);
    expect(booked()).toBe(1);
  });

  it('tells a logged-out browser that someone already boarded from it, and nobody else', async () => {
    const b = new Browser(t.app);
    expect((await b.request('GET', `${API}/pods/hold`)).json()).toEqual({ hold: null, boardedHere: false });
    await passenger(t, b, 'asha', { number: 500 });
    await b.request('POST', `${API}/auth/logout`);
    expect((await b.request('GET', `${API}/pods/hold`)).json().boardedHere).toBe(true);
    expect((await new Browser(t.app).request('GET', `${API}/pods/hold`)).json().boardedHere).toBe(false);
  });

  it('lets someone who left the ship board again', async () => {
    const b = new Browser(t.app);
    await passenger(t, b, 'asha', { number: 500 });
    await b.request('DELETE', `${API}/me`, { password: PASSWORD });
    expect((await b.request('GET', `${API}/pods/hold`)).json().boardedHere).toBe(false);
    expect((await passenger(t, b, 'asha', { number: 501 })).number).toBe(501);
  });
});

describe('one inbox, one pod', () => {
  it.each([
    ['ravi.k@gmail.com', 'ravik+ark2@googlemail.com'],
    ['ravi@outlook.com', 'ravi+two@outlook.com'],
    ['ravi@icloud.com', 'ravi+x@icloud.com'],
  ])('treats %s and %s as the same person', async (first, again) => {
    const a = new Browser(t.app);
    const one = await signUp(a, 'ravi', first, 500);
    expect((await enterCode(a, one.json().challengeId)).statusCode).toBe(200);

    const b = new Browser(t.app);
    const two = await signUp(b, 'ravi_again', again, 501);
    expect(two.json().next).toBe('otp'); // looks like a normal sign-up, so nobody can test who is aboard
    expect(t.mailer.sent.at(-1)!.subject).toContain('Sign-up attempt');
    expect(podOf('ravi_again')).toBeUndefined();
    expect(booked()).toBe(1);

    // Either spelling logs in, and wrong passwords count against one account however it is spelled.
    const login = await b.request('POST', `${API}/auth/login`, { identifier: again, password: PASSWORD });
    expect(login.json()).toMatchObject({ next: 'otp', purpose: 'new_device' });
    for (let i = 0; i < 8; i++) await b.request('POST', `${API}/auth/login`, { identifier: first.replace('@', `+${i}@`), password: 'wrong' });
    expect((await b.request('POST', `${API}/auth/login`, { identifier: first, password: 'wrong' })).statusCode).toBe(429);
  });

  it('keeps addresses apart where dots and plus signs can be different people', async () => {
    for (const [name, email, pod] of [['one', 'a.b@school.edu', 500], ['two', 'ab@school.edu', 501], ['three', 'ab+c@school.edu', 502]] as const) {
      const b = new Browser(t.app);
      const r = await signUp(b, `kid_${name}`, email, pod);
      expect((await enterCode(b, r.json().challengeId)).statusCode).toBe(200);
    }
    expect(booked()).toBe(3);
  });

  it('brings accounts made before this rule along, and the older one keeps the address', async () => {
    const { db, vault } = t.ctx;
    const add = (id: string, email: string, at: number) =>
      db.prepare("INSERT INTO users (id, username, email_hash, email_enc, password_hash, email_verified_at, age_band, created_at) VALUES (?, ?, ?, ?, 'x', ?, 'adult', ?)")
        .run(id, id, vault.indexExact(email), vault.seal(email, id), at, at);
    add('newer', 'old.pal+1@gmail.com', 2);
    add('older', 'old.pal@gmail.com', 1);
    add('plain', 'someone@yahoo.com', 3);
    db.prepare("DELETE FROM settings WHERE key = 'email_index'").run();
    expect(reindexEmails(db, vault)).toEqual({ changed: 1, shared: 1 });
    const who = (email: string) => db.prepare('SELECT id FROM users WHERE email_hash = ?').pluck().get(vault.index(email));
    expect(who('oldpal@gmail.com')).toBe('older');
    expect(who('someone@yahoo.com')).toBe('plain');
    expect(reindexEmails(db, vault)).toBeNull(); // once is enough
  });
});

describe('the pass shows the pod you chose', () => {
  it('keeps the pod and job through slow emails and new codes', async () => {
    const b = new Browser(t.app);
    const r = await signUp(b, 'slow_mail', 'slow@ark.test', 700, 'cockpit');
    const { challengeId } = r.json();
    // Nine minutes later they ask for a new code, and type it eight minutes after that.
    const back = (ms: number) => {
      t.ctx.db.prepare('UPDATE otp_challenges SET last_sent_at = last_sent_at - ?, expires_at = expires_at - ?').run(ms, ms);
      t.ctx.db.prepare('UPDATE pod_holds SET expires_at = expires_at - ?').run(ms);
    };
    back(9 * 60_000);
    expect((await b.request('POST', `${API}/auth/otp/resend`, { challengeId })).statusCode).toBe(200);
    back(8 * 60_000);
    await new Browser(t.app).request('POST', `${API}/pods/hold`, { number: 9000 }); // clears expired holds
    expect((await enterCode(b, challengeId)).json().user.pod).toMatchObject({ number: 700, department: 'cockpit' });
  });

  it('gives the last pod they picked, not a random one, when they change it while the code is on its way', async () => {
    const b = new Browser(t.app);
    const r = await signUp(b, 'changed_mind', 'mind@ark.test', 700, 'cockpit');
    await b.request('POST', `${API}/pods/hold`, { number: 710 });
    expect((await enterCode(b, r.json().challengeId)).json().user.pod).toMatchObject({ number: 710, department: 'cockpit' });
  });

  it('never hands out a pod nobody chose', async () => {
    const b = new Browser(t.app);
    const r = await signUp(b, 'let_go', 'let@ark.test', 700);
    await b.request('DELETE', `${API}/pods/hold`);
    const { user } = (await enterCode(b, r.json().challengeId)).json();
    expect(user.pod).toBeNull();
    expect(booked()).toBe(0);
    const ok = await b.request('POST', `${API}/pods/claim`, { number: 701, department: 'library' });
    expect(ok.json()).toMatchObject({ boardingNo: 1, pod: { number: 701 } });
  });

  it('lets someone fix a mistyped email without losing their username or pod', async () => {
    const b = new Browser(t.app);
    await signUp(b, 'typo_person', 'typo@ark.tset', 700, 'medbay');
    const body = { username: 'typo_person', email: 'typo@ark.test', password: PASSWORD, dob: '1999-01-01', acceptTerms: true, booking: { number: 700, department: 'medbay' } };
    // Nobody else can take the name that way.
    const other = await signUp(new Browser(t.app), 'typo_person', 'thief@ark.test', 800);
    expect(other.json().fields.username).toBeTruthy();
    const again = await b.request('POST', `${API}/auth/signup`, body);
    expect(again.json()).toMatchObject({ next: 'otp', purpose: 'verify_email' });
    expect((await enterCode(b, again.json().challengeId)).json().user).toMatchObject({ username: 'typo_person', pod: { number: 700, department: 'medbay' } });
  });
});

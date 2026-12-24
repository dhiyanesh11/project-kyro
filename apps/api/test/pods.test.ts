import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { BESIDE_069_VISUAL, POD069_VISUAL, TOTAL_PODS, VISUAL_PODS, podRangeOfVisual, visualIndexOf } from '@ark/shared';
import { Browser, passenger, testApp } from './helpers.js';

let t: Awaited<ReturnType<typeof testApp>>;
beforeAll(async () => {
  t = await testApp();
});
afterAll(async () => {
  await t.app.close();
});

describe('pod mapping', () => {
  it('gives 069 a light of its own, with 068 and 070 in the one beside it', () => {
    expect(visualIndexOf(69)).toBe(POD069_VISUAL);
    expect(visualIndexOf(68)).toBe(BESIDE_069_VISUAL);
    expect(visualIndexOf(70)).toBe(BESIDE_069_VISUAL);
    expect(podRangeOfVisual(POD069_VISUAL)).toEqual([69, 69]);
  });

  it('puts every pod behind exactly one light, and the seat map shows the same pods', () => {
    const behind = new Uint16Array(VISUAL_PODS);
    for (let n = 1; n <= TOTAL_PODS; n++) {
      const v = visualIndexOf(n);
      behind[v]! += 1;
      const [lo, hi] = podRangeOfVisual(v);
      if (n < lo || n > hi) throw new Error(`pod ${n} is outside ${lo} to ${hi}`);
    }
    expect(behind[POD069_VISUAL]).toBe(1);
    expect(Math.min(...behind.filter((_, v) => v !== POD069_VISUAL))).toBeGreaterThanOrEqual(20);
    expect(Math.max(...behind)).toBeLessThanOrEqual(21);
    for (const n of [1, 500, 3_500, 99_999, 100_000]) {
      const [lo, hi] = podRangeOfVisual(visualIndexOf(n));
      expect(n >= lo && n <= hi).toBe(true);
    }
  });
});

describe('seat holds (stadium-style)', () => {
  it('a browser holds one seat at a time; others see it as held; lore pods refuse', async () => {
    const a = new Browser(t.app);
    const first = (await a.request('POST', '/api/v1/pods/hold', { number: 1200 })).json().hold;
    expect(first.number).toBe(1200);
    expect(first.expiresAt).toBeGreaterThan(Date.now());

    const b = new Browser(t.app);
    const clash = await b.request('POST', '/api/v1/pods/hold', { number: 1200 });
    expect(clash.json().error).toBe('pod_taken');
    expect(clash.json()).toMatchObject({ message: 'Someone else has pod 1,200. The closest free one is 1,201.', fields: { closest: '1201' } });

    // seat map shows 1200 as held for b, but as "your hold" for a
    const v = visualIndexOf(1200);
    const forB = (await b.request('GET', `/api/v1/ship/visual/${v}`)).json();
    expect(forB.pods.find((p: { pod: number }) => p.pod === 1200).status).toBe('held');
    const forA = (await a.request('GET', `/api/v1/ship/visual/${v}`)).json();
    expect(forA.yourHold.number).toBe(1200);
    expect(forA.pods.some((p: { pod: number }) => p.pod === 1200)).toBe(false);

    // holding another seat releases the first
    await a.request('POST', '/api/v1/pods/hold', { number: 1205 });
    expect((await b.request('POST', '/api/v1/pods/hold', { number: 1200 })).statusCode).toBe(200);

    const lore = await a.request('POST', '/api/v1/pods/hold', { number: 67 });
    expect(lore.json().message).toContain('Of course');
    const sealed = (await a.request('GET', `/api/v1/ship/visual/${POD069_VISUAL}`)).json();
    expect(sealed.pods.find((p: { pod: number }) => p.pod === 69).status).toBe('sealed');
  });

  it('lets a crowd behind one mobile address book, but not a script', async () => {
    const ip = '10.9.9.9';
    const codes: number[] = [];
    for (let i = 0; i < 61; i++) {
      const b = new Browser(t.app);
      Object.defineProperty(b, 'ip', { value: ip });
      codes.push((await b.request('POST', '/api/v1/pods/hold', { number: 20_000 + i })).statusCode);
    }
    expect(codes.slice(0, 60).every((c) => c === 200)).toBe(true);
    expect(codes.at(-1)).toBe(429);
  });
});

describe('booking', () => {
  it('beside 069 gives 068 or 070; one pod per account', async () => {
    const a = new Browser(t.app);
    const { number, user } = await passenger(t, a, 'window.seat', { spot: 'beside069' });
    expect([68, 70]).toContain(number);
    expect(user.pod.number).toBe(number);

    const again = await a.request('POST', '/api/v1/pods/claim', { number: 900, department: 'garden' });
    expect(again.json().error).toBe('already_claimed');
  });

  it('never shows a teen’s name publicly', async () => {
    const teen = new Browser(t.app);
    const { user } = await passenger(t, teen, 'young.crew', { dob: `${new Date().getUTCFullYear() - 15}-03-03`, showPublic: true });
    expect(user.pod.showPublic).toBe(false);
    const pods = (await teen.request('GET', '/api/v1/ship/pods')).json();
    expect(pods.claimed.some((p: [number, string]) => p[1] === 'young.crew')).toBe(false);
  });

  it('passengers = verified accounts; department counts; deleting an account frees its pod', async () => {
    t.ship.invalidate();
    const status = (await new Browser(t.app).request('GET', '/api/v1/ship/status')).json();
    expect(status.onBoard).toBe(2);
    expect(status.named).toBe(1);
    expect(status.departments.medbay).toBe(2);

    const c = new Browser(t.app);
    const { number } = await passenger(t, c, 'leaving.soon');
    expect((await c.request('DELETE', '/api/v1/me', { password: 'long enough pass' })).statusCode).toBe(204);
    t.ship.invalidate();
    expect((await c.request('GET', '/api/v1/ship/status')).json().onBoard).toBe(2);
    expect((await new Browser(t.app).request('POST', '/api/v1/pods/hold', { number })).statusCode).toBe(200);
  });
});

describe('boarding pass', () => {
  let t: Awaited<ReturnType<typeof testApp>>;
  beforeEach(async () => {
    t = await testApp();
  });
  afterEach(() => t.app.close());

  it('numbers passengers in the order they board, and never gives a number twice', async () => {
    const a = new Browser(t.app);
    const first = await passenger(t, a, 'first_one', { number: 500 });
    expect(first.user.boardingNo).toBe(1);
    const second = await passenger(t, new Browser(t.app), 'second_one', { number: 501 });
    expect(second.user.boardingNo).toBe(2);
    await a.request('DELETE', '/api/v1/me', { password: 'long enough pass' });
    const third = await passenger(t, new Browser(t.app), 'third_one', { number: 502 });
    expect(third.user.boardingNo).toBe(3);
  });

  it('shows a shared pass, hides names that are private or under 18, and offers the pod next door', async () => {
    await passenger(t, new Browser(t.app), 'asha', { number: 500, department: 'garden' });
    await passenger(t, new Browser(t.app), 'teen_ravi', { number: 501, dob: `${new Date().getFullYear() - 15}-01-01` });
    const visitor = new Browser(t.app);
    const pass = (await visitor.request('GET', '/api/v1/ship/pass/500')).json();
    expect(pass).toMatchObject({ pod: 500, deck: expect.any(Number), name: 'asha', department: 'garden', boardingNo: 1, freePod: 499 });
    expect(pass.nextDoor).toEqual([{ pod: 499, state: 'free', name: null }, { pod: 501, state: 'booked', name: null }]);
    expect((await visitor.request('GET', '/api/v1/ship/pass/501')).json().name).toBeNull();
    expect((await visitor.request('GET', '/api/v1/ship/pass/900')).statusCode).toBe(404);
    expect((await visitor.request('GET', '/api/v1/ship/pass/0')).statusCode).toBe(400);
    const beside = await passenger(t, new Browser(t.app), 'neighbour', { number: 68 });
    expect(beside.number).toBe(68);
    const p68 = (await visitor.request('GET', '/api/v1/ship/pass/68')).json();
    expect(p68.nextDoor.map((n: { state: string }) => n.state)).toEqual(['sealed', 'sealed']);
  });
});

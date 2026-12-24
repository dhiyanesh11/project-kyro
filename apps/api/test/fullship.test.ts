import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LORE_PODS, TOTAL_PODS, VISUAL_TAG, visualIndexOf } from '@ark/shared';
import layout from '@ark/shared/podLayout';
import { Browser, testApp } from './helpers.js';

const API = '/api/v1';
let t: Awaited<ReturnType<typeof testApp>>;
beforeEach(async () => {
  t = await testApp();
});
afterEach(() => t.app.close());

const tag = (pod: number) => (layout as { pods: number[][] }).pods[visualIndexOf(pod)]![3] ?? 0;

/** Books every pod except these. */
function fill(...free: number[]) {
  const keep = new Set([...free, ...Object.keys(LORE_PODS).map(Number)]);
  const insert = t.ctx.db.prepare("INSERT INTO pods (number, status, claimed_at) VALUES (?, 'claimed', 1)");
  t.ctx.db.transaction(() => {
    for (let n = 1; n <= TOTAL_PODS; n++) if (!keep.has(n)) insert.run(n);
  })();
}
const hold = (body: object) => new Browser(t.app).request('POST', `${API}/pods/hold`, body);

describe('finding a pod on a nearly full ship', () => {
  it('finds the last free pod, however far away it is', async () => {
    fill(98_765);
    const taken = await hold({ number: 12 });
    expect(taken.statusCode).toBe(409);
    expect(taken.json()).toMatchObject({ error: 'pod_taken', message: 'Someone else has pod 012. The closest free one is 98,765.', fields: { closest: '98765' } });
    expect((await hold({ spot: 'surprise' })).json().hold.number).toBe(98_765);
    expect((await hold({ spot: 'surprise' })).json().error).toBe('ship_full');
    expect((await hold({ number: 12 })).json()).toMatchObject({ message: 'Someone else has pod 012.' });
  });

  it('prefers the closer side, and never offers a story pod', async () => {
    fill(500, 540, 67, 1_000);
    expect((await hold({ number: 519 })).json().fields.closest).toBe('500');
    expect((await hold({ number: 521 })).json().fields.closest).toBe('540');
    expect((await hold({ number: 999 })).json()).toMatchObject({ message: 'Pod 999? Already taken. Of course.', fields: { closest: '1000' } });
    expect((await hold({ spot: 'beside069' })).json().hold.number).toBe(500);
  });

  it('finds the last pod by a window and by the engines', async () => {
    const last = (wanted: number) => Array.from({ length: TOTAL_PODS }, (_, i) => TOTAL_PODS - 1 - i).find((n) => tag(n) === wanted)!;
    const [window, engine] = [last(VISUAL_TAG.window), last(VISUAL_TAG.engine)];
    fill(window, engine, 5);
    expect((await hold({ spot: 'window' })).json().hold.number).toBe(window);
    expect((await hold({ spot: 'engine' })).json().hold.number).toBe(engine);
    expect((await hold({ spot: 'window' })).json().error).toBe('ship_full');
  });

  it('gives one pod to one person when two ask for it at once', async () => {
    const answers = await Promise.all([hold({ number: 42_000 }), hold({ number: 42_000 })]);
    expect(answers.map((r) => r.statusCode).sort()).toEqual([200, 409]);
    expect(answers.find((r) => r.statusCode === 409)!.json().fields.closest).toBe('42001');
  });

  it('refuses numbers that are not on the ship', async () => {
    for (const number of [0, -1, 100_001, 1.5, '12']) expect((await hold({ number })).statusCode, String(number)).toBe(400);
  });
});

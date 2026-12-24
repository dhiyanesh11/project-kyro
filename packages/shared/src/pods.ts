import { POD_069, TOTAL_PODS } from './canon.js';

/**
 * The x-ray drawing has 4,824 lights. One belongs to Pod 069 alone, at a fixed spot near the nose. The
 * other 99,999 pods share the rest, about 21 to a light, in order from nose to engines. The group with
 * 068 and 070 trades places with the one next to 069, so they really sleep beside it.
 */
export const VISUAL_PODS = 4824;
export const POD069_VISUAL = 168;
/** The light to the right of 069. */
export const BESIDE_069_VISUAL = 170;

const PODS = TOTAL_PODS - 1;
const LIGHTS = VISUAL_PODS - 1;
const GROUP_069 = Math.floor(((POD_069 - 1) * LIGHTS) / PODS);
const GROUP_BESIDE = BESIDE_069_VISUAL - 1;

const swap = (g: number): number => (g === GROUP_069 ? GROUP_BESIDE : g === GROUP_BESIDE ? GROUP_069 : g);

export function visualIndexOf(pod: number): number {
  if (pod === POD_069) return POD069_VISUAL;
  const place = pod < POD_069 ? pod - 1 : pod - 2; // counting without 069
  const g = swap(Math.floor((place * LIGHTS) / PODS));
  return g < POD069_VISUAL ? g : g + 1;
}

/** First and last real pod behind a light. The group beside 069 has 069 itself in the middle. */
export function podRangeOfVisual(visual: number): [number, number] {
  if (visual === POD069_VISUAL) return [POD_069, POD_069];
  const g = swap(visual < POD069_VISUAL ? visual : visual - 1);
  const pod = (place: number) => (place < POD_069 - 1 ? place + 1 : place + 2);
  return [pod(Math.ceil((g * PODS) / LIGHTS)), pod(Math.ceil(((g + 1) * PODS) / LIGHTS) - 1)];
}

/** Visual tag codes in podLayout.json: 0 plain, 1 window, 2 engine. */
export const VISUAL_TAG = { plain: 0, window: 1, engine: 2 } as const;

export function formatPod(n: number): string {
  return n < 1000 ? String(n).padStart(3, '0') : n.toLocaleString('en-US');
}

import { POD_069, TOTAL_PODS } from './canon.js';

/**
 * The x-ray drawing has 4,824 visual pods; each stands for ~20.7 real pods.
 * Real pod n maps to bucket floor((n-1)/K). Pod 069 is drawn at a fixed visual
 * slot near the nose, so its bucket and that slot are swapped: 068/070 then sit
 * physically beside 069 in the 3D view.
 */
export const VISUAL_PODS = 4824;
export const POD069_VISUAL = 168;
const K = TOTAL_PODS / VISUAL_PODS;
const BUCKET_069 = Math.floor((POD_069 - 1) / K);

function swap(v: number): number {
  if (v === BUCKET_069) return POD069_VISUAL;
  if (v === POD069_VISUAL) return BUCKET_069;
  return v;
}

export function visualIndexOf(pod: number): number {
  return swap(Math.floor((pod - 1) / K));
}

/** Inclusive real-pod range drawn by a visual pod. */
export function podRangeOfVisual(visual: number): [number, number] {
  const b = swap(visual);
  return [Math.floor(b * K) + 1, Math.floor((b + 1) * K)];
}

/** Visual tag codes in podLayout.json: 0 plain, 1 window, 2 engine. */
export const VISUAL_TAG = { plain: 0, window: 1, engine: 2 } as const;

export function formatPod(n: number): string {
  return n < 1000 ? String(n).padStart(3, '0') : n.toLocaleString('en-US');
}

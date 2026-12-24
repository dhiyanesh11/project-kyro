import { LORE_PODS, POD_069, type Spot, TOTAL_PODS, VISUAL_TAG, podRangeOfVisual, visualIndexOf } from '@ark/shared';
import layout from '@ark/shared/podLayout';
import { podGrid } from '../../three/hull';

/**
 * Finding a pod without asking the server. The page already has the list of booked pods for the drawing, so a
 * typed number is checked in one step. The server has the last word when somebody takes the pod.
 */
type Booked = ReadonlyMap<number, unknown>;

const tags = (layout as { pods: number[][] }).pods.map((p) => p[3] ?? 0);
const withTag = (tag: number) => tags.flatMap((t, i) => (t === tag ? [i] : []));
const upTo = (n: number) => Math.floor(Math.random() * n);

export const exists = (n: number) => Number.isInteger(n) && n >= 1 && n <= TOTAL_PODS;
export const isFree = (n: number, booked: Booked) => exists(n) && !(n in LORE_PODS) && !booked.has(n);

/** Steps away from n on both sides until something is free. Null when the ship is full. */
export function closestFree(n: number, booked: Booked): number | null {
  for (let d = 0; d < TOTAL_PODS; d++) {
    if (isFree(n + d, booked)) return n + d;
    if (isFree(n - d, booked)) return n - d;
  }
  return null;
}

/** A free pod by a window or the engines, the closest one to 069, or any pod at all. */
export function podFor(spot: Spot, booked: Booked): number | null {
  if (spot === 'surprise') return closestFree(1 + upTo(TOTAL_PODS), booked);
  if (spot === 'beside069') return [POD_069 - 1, POD_069 + 1].find((n) => isFree(n, booked)) ?? closestFree(POD_069, booked);
  const sections = withTag(spot === 'window' ? VISUAL_TAG.window : VISUAL_TAG.engine);
  const start = upTo(sections.length);
  for (let i = 0; i < sections.length; i++) {
    const [lo, hi] = podRangeOfVisual(sections[(start + i) % sections.length]!);
    const free = [];
    for (let n = lo; n <= hi; n++) if (isFree(n, booked)) free.push(n);
    if (free.length) return free[upTo(free.length)]!;
  }
  return null;
}

/** "Deck 14, by a window" */
export function whereIs(n: number): string {
  const visual = visualIndexOf(n);
  const away = Math.abs(n - POD_069);
  const near = away === 1 ? 'right beside Pod 069' : away <= 20 ? `${away} pods from Pod 069` : tags[visual] === VISUAL_TAG.window ? 'by a window' : tags[visual] === VISUAL_TAG.engine ? 'by the engines' : '';
  return `Deck ${podGrid().deckOf[visual]! + 1}${near && `, ${near}`}`;
}

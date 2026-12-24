import { POD069_VISUAL } from '@ark/shared';
import layout from '@ark/shared/podLayout';

/** Hull maths shared with blender/textures.py (spec units: radius 1, y down from the nose tip). */
const HULL = layout.hull as { NOSE: number; BOT: number };

function bezier(t: number): [number, number] {
  const p = [[1, HULL.NOSE], [1, 1.25], [0.17, 0], [0, 0]] as const;
  const u = 1 - t;
  const k = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3];
  return [k.reduce((s, w, i) => s + w * p[i]![0], 0), k.reduce((s, w, i) => s + w * p[i]![1], 0)];
}

export function radiusAt(y: number): number {
  if (y >= HULL.NOSE) return 1;
  if (y <= 0) return 0;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (bezier(mid)[1] > y) lo = mid;
    else hi = mid;
  }
  return bezier((lo + hi) / 2)[0];
}

export interface PodGrid {
  /** [x, y] spec units per drawn pod */
  xy: Float32Array;
  rowOf: Uint16Array;
  deckOf: Uint8Array;
  rows: number[];
  decks: { first: number; last: number; yTop: number; yBottom: number }[];
  /** visual pods of each row, sorted by x */
  byRow: number[][];
  podSize: { PW: number; PH: number; SPINE: number };
}

let grid: PodGrid | null = null;

/** Rows, decks (a rib every 11 rows) and neighbours of the 4,824 drawn pods. */
export function podGrid(): PodGrid {
  if (grid) return grid;
  const pods = (layout as { pods: number[][] }).pods;
  const size = layout.podSize as { PW: number; PH: number; SPINE: number; DECK_RIB_EVERY_ROWS: number };
  const rows = [...new Set(pods.map((p) => p[1]!))].sort((a, b) => a - b);
  const rowIndex = new Map(rows.map((y, i) => [y, i]));
  const xy = new Float32Array(pods.length * 2);
  const rowOf = new Uint16Array(pods.length);
  const deckOf = new Uint8Array(pods.length);
  const byRow: number[][] = rows.map(() => []);
  pods.forEach((p, i) => {
    xy[i * 2] = p[0]!;
    xy[i * 2 + 1] = p[1]!;
    const r = rowIndex.get(p[1]!)!;
    rowOf[i] = r;
    deckOf[i] = Math.floor(r / size.DECK_RIB_EVERY_ROWS);
    byRow[r]!.push(i);
  });
  byRow.forEach((list) => list.sort((a, b) => xy[a * 2]! - xy[b * 2]!));
  const deckCount = Math.ceil(rows.length / size.DECK_RIB_EVERY_ROWS);
  const decks = Array.from({ length: deckCount }, (_, d) => {
    const first = d * size.DECK_RIB_EVERY_ROWS;
    const last = Math.min(rows.length - 1, first + size.DECK_RIB_EVERY_ROWS - 1);
    return { first, last, yTop: rows[first]!, yBottom: rows[last]! };
  });
  grid = { xy, rowOf, deckOf, rows, decks, byRow, podSize: size };
  return grid;
}

type Direction = 'left' | 'right' | 'up' | 'down';

/** Neighbouring drawn pod in a direction (for the seat map's arrows). Steps over 069: there is nothing to book in it. */
export function neighbour(v: number, dir: Direction): number {
  const next = beside(v, dir);
  return next === POD069_VISUAL ? beside(next, dir) : next;
}

function beside(v: number, dir: Direction): number {
  const g = podGrid();
  const r = g.rowOf[v]!;
  if (dir === 'left' || dir === 'right') {
    const row = g.byRow[r]!;
    const i = row.indexOf(v) + (dir === 'left' ? -1 : 1);
    return row[Math.max(0, Math.min(row.length - 1, i))]!;
  }
  const nr = Math.max(0, Math.min(g.rows.length - 1, r + (dir === 'up' ? -1 : 1)));
  const x = g.xy[v * 2]!;
  return g.byRow[nr]!.reduce((best, c) => (Math.abs(g.xy[c * 2]! - x) < Math.abs(g.xy[best * 2]! - x) ? c : best), g.byRow[nr]![0]!);
}

/** Nearest drawn pod to a point in spec units (snaps taps on tiny pods). */
export function nearestPod(x: number, y: number): number {
  const g = podGrid();
  let r = 0;
  for (let i = 1; i < g.rows.length; i++) if (Math.abs(g.rows[i]! - y) < Math.abs(g.rows[r]! - y)) r = i;
  const row = g.byRow[r]!;
  return row.reduce((best, c) => (Math.abs(g.xy[c * 2]! - x) < Math.abs(g.xy[best * 2]! - x) ? c : best), row[0]!);
}

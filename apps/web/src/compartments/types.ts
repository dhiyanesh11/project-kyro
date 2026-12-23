export type Area =
  | { kind: 'rect'; x: [number, number]; z: [number, number] }
  | { kind: 'circle'; r: number }
  | { kind: 'ring'; inner: number; outer: number };

export interface Thing {
  name: string;
  detail: string;
  /** Blender material names, space separated; `*` ends a prefix. */
  parts: string;
  /** Optional spot [x, y, z, radius] that wins over material names. */
  near?: number[];
}

export interface Compartment {
  /** Matches the file names in blender/compartments and public/ship/rooms. */
  slug: string;
  title: string;
  subtitle: string;
  about: string;
  facts: string[];
  /** Height on the hull drawing (0 = nose tip) where its pin sits. */
  hullY: number;
  spawn: { at: [x: number, z: number]; yaw: number };
  /** Where a visitor may walk (union of areas). */
  walk: Area[];
  /** What a visitor learns by tapping something. */
  things: Thing[];
  doors: { to: string; at: [number, number, number] }[];
}

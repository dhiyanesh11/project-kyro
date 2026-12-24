import type { Area, Compartment } from '../../compartments/types';

const inArea = (a: Area, x: number, z: number): boolean => {
  if (a.kind === 'rect') return x >= a.x[0] && x <= a.x[1] && z >= a.z[0] && z <= a.z[1];
  const r = Math.hypot(x, z);
  return a.kind === 'circle' ? r <= a.r : r >= a.inner && r <= a.outer;
};

export const canStand = (areas: Area[], x: number, z: number) => areas.some((a) => inArea(a, x, z));

/** Next position after a step: slides along edges instead of stopping dead. */
export function step(areas: Area[], x: number, z: number, dx: number, dz: number): [number, number] {
  if (canStand(areas, x + dx, z + dz)) return [x + dx, z + dz];
  if (canStand(areas, x + dx, z)) return [x + dx, z];
  if (canStand(areas, x, z + dz)) return [x, z + dz];
  return [x, z];
}

/** Closest spot in one area. */
function closest(a: Area, x: number, z: number): [number, number] {
  if (a.kind === 'rect') return [Math.min(a.x[1], Math.max(a.x[0], x)), Math.min(a.z[1], Math.max(a.z[0], z))];
  const r = Math.hypot(x, z) || 1;
  const k = (a.kind === 'circle' ? Math.min(a.r, r) : Math.min(a.outer, Math.max(a.inner, r))) / r;
  return [x * k, z * k];
}

const STEP = 0.25;
const FAR = 9;

/** How far you can walk in a straight line. */
function clear(areas: Area[], x: number, z: number, dx: number, dz: number): number {
  let d = 0;
  while (d < FAR && canStand(areas, x + dx * (d + STEP), z + dz * (d + STEP))) d += STEP;
  return d;
}

/**
 * Where someone starts: just inside the door they came through, looking down the longest way ahead.
 * Without a door (a link, the room list) it is the room's own spot.
 */
export function arrival(room: Pick<Compartment, 'spawn' | 'walk' | 'doors'>, from: string | null): Compartment['spawn'] {
  const door = room.doors.find((d) => d.to === from);
  if (!door) return room.spawn;
  const [dx, , dz] = door.at;
  const gap = (p: [number, number]) => Math.hypot(p[0] - dx, p[1] - dz);
  const [x, z] = room.walk.map((a) => closest(a, dx, dz)).reduce((best, p) => (gap(p) < gap(best) ? p : best));
  const inward = Math.atan2(z - dz, x - dx);
  let best = { score: -1, angle: inward };
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * 2 * Math.PI;
    const away = Math.cos(angle - inward);
    if (away < -0.1) continue; // never back at the door
    const score = clear(room.walk, x, z, Math.cos(angle), Math.sin(angle)) + 2 * away;
    if (score > best.score) best = { score, angle };
  }
  const [cx, cz] = [Math.cos(best.angle), Math.sin(best.angle)];
  const inside = Math.min(0.5, clear(room.walk, x, z, cx, cz));
  return { at: [x + cx * inside, z + cz * inside], yaw: Math.atan2(-cx, -cz) };
}

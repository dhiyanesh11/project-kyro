import type { Area } from '../../compartments/types';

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

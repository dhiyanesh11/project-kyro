/**
 * Asset URLs + metadata produced by blender/exterior.py and blender/rooms.py.
 * Everything heavy is pre-rendered (lighting baked in Cycles), so the browser
 * only samples textures: fast on phones, no realtime shadows.
 */
import { art } from '../lib/art';

export type Quality = 'high' | 'low';

const BASE = '/ship';

export const exteriorUrls = (q: Quality) => {
  const s = q === 'high' ? '' : '_lite';
  return {
    glb: art(`${BASE}/exterior.glb`),
    meta: art(`${BASE}/exterior.json`),
    sky: art(`${BASE}/tex/sky${s}.webp`),
    hullAlbedo: art(`${BASE}/tex/hull_albedo${s}.webp`),
    hullEmissive: art(`${BASE}/tex/hull_emissive.webp`),
    groundAlbedo: art(`${BASE}/tex/ground_albedo${s}.webp`),
    lightmap: (name: string) => art(`${BASE}/tex/${name}_lm${s}.webp`),
  };
};

export type Vec3 = [number, number, number];

export interface ExteriorMeta {
  scale: number;
  shipBaseY: number;
  mountTop: number;
  lightmapMax: number;
  groundSize: number;
  navLights: { green: Vec3; red: Vec3 };
  noseBeacon: Vec3;
  beacons: Vec3[];
  lamps: Vec3[];
  floods: Vec3[];
  windows: Vec3[];
  fogOrigin: Vec3;
}

const cache = new Map<string, Promise<unknown>>();
export function fetchJson<T>(url: string): Promise<T> {
  if (!cache.has(url)) cache.set(url, fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new Error(url)))));
  return cache.get(url) as Promise<T>;
}

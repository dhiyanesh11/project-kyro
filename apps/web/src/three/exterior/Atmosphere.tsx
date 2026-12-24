import { useLayoutEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { ConeGeometry, Color, InstancedBufferAttribute, InstancedBufferGeometry, PlaneGeometry, Quaternion, Vector3 } from 'three';
import type { ExteriorMeta, Vec3 } from '../assets';
import { P } from '../palette';
import { beam, fogPuffs, fogSheet, halo } from '../shaders/effects';

/** Instanced quads with custom per-instance attributes (one draw call). */
function quads(count: number, attrs: Record<string, [Float32Array, number]>) {
  const g = new InstancedBufferGeometry();
  const base = new PlaneGeometry(1, 1);
  g.index = base.index;
  g.setAttribute('position', base.attributes.position!);
  g.setAttribute('uv', base.attributes.uv!);
  for (const [name, [arr, size]] of Object.entries(attrs)) g.setAttribute(name, new InstancedBufferAttribute(arr, size));
  g.instanceCount = count;
  return g;
}

/** Vapour pouring out of the flame trench and rolling across the pad. */
export function VentFog({ meta, density = 1 }: { meta: ExteriorMeta; density?: number }) {
  const count = Math.round(110 * density);
  const { geometry, material, sheet } = useMemo(() => {
    const seeds = new Float32Array(count * 4);
    const origins = new Float32Array(count * 3);
    const [ox, oy, oz] = meta.fogOrigin;
    for (let i = 0; i < count; i++) {
      const jet = i % 3; // two trench exits (±x) + a ring all around the mount
      const ang = jet === 0 ? 0.12 * (Math.random() - 0.5) : jet === 1 ? Math.PI + 0.12 * (Math.random() - 0.5) : Math.random() * Math.PI * 2;
      seeds.set([ang, 0.025 + Math.random() * 0.03, Math.random(), Math.random()], i * 4);
      const r = jet === 2 ? 7.2 : 3.2;
      origins.set([ox + Math.cos(ang) * r, oy, oz + Math.sin(ang) * r], i * 3);
    }
    return {
      geometry: quads(count, { aSeed: [seeds, 4], aOrigin: [origins, 3] }),
      material: fogPuffs(),
      sheet: fogSheet(),
    };
  }, [meta, count]);
  useFrame(({ clock }) => {
    material.uniforms.uTime!.value = clock.elapsedTime;
    sheet.uniforms.uTime!.value = clock.elapsedTime;
  });
  return (
    <group>
      <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={5} />
      <mesh material={sheet} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.35, 0]} renderOrder={4}>
        <planeGeometry args={[34, 34]} />
      </mesh>
    </group>
  );
}

export interface HaloSpec {
  pos: Vec3;
  color: Color;
  size: number;
  blink?: number;
}

const NONE: HaloSpec[] = [];

/** Glow around every lamp, beacon and lit window: the cheap stand-in for bloom. */
export function Halos({ meta, extra = NONE }: { meta: ExteriorMeta; extra?: HaloSpec[] }) {
  const specs = useMemo<HaloSpec[]>(() => {
    const warm = new Color(1.0, 0.72, 0.4);
    return [
      ...meta.lamps.map((p) => ({ pos: p, color: warm, size: 1.6 })),
      ...meta.floods.map((p) => ({ pos: p, color: new Color(1, 0.95, 0.85), size: 5.5 })),
      ...meta.windows.map((p) => ({ pos: p, color: new Color(1, 0.8, 0.5), size: 1.3 })),
      ...meta.beacons.map((p, i) => ({ pos: p, color: P.red, size: 1.4, blink: 2.6 + (i % 3) * 0.3 })),
      { pos: meta.navLights.red, color: P.red, size: 1.1, blink: 3.0 },
      { pos: meta.navLights.green, color: P.green, size: 1.1, blink: 3.0 },
      { pos: meta.noseBeacon, color: new Color(0.7, 1.0, 1.0), size: 1.8, blink: 1.4 },
      ...extra,
    ];
  }, [meta, extra]);
  const { geometry, material } = useMemo(() => {
    const n = specs.length;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 4);
    const blink = new Float32Array(n * 2);
    specs.forEach((s, i) => {
      pos.set(s.pos, i * 3);
      col.set([s.color.r, s.color.g, s.color.b, s.size], i * 4);
      blink.set([s.blink ?? 0, i * 1.7], i * 2);
    });
    return { geometry: quads(n, { aPos: [pos, 3], aHalo: [col, 4], aBlink: [blink, 2] }), material: halo() };
  }, [specs]);
  useFrame(({ clock }) => {
    material.uniforms.uTime!.value = clock.elapsedTime;
  });
  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={6} />;
}

/** Light shafts from the four floodlight towers onto the rocket. */
export function FloodBeams({ meta, target }: { meta: ExteriorMeta; target: Vec3 }) {
  const items = useMemo(() => {
    const t = new Vector3(...target);
    return meta.floods.map((f) => {
      const from = new Vector3(...f);
      const dir = t.clone().sub(from);
      const length = dir.length() * 0.92;
      const q = new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), dir.normalize());
      const geometry = new ConeGeometry(4.2, length, 28, 1, true).translate(0, -length / 2, 0);
      return { from, q, geometry };
    });
  }, [meta, target]);
  const material = useMemo(() => beam(P.flood.clone(), 0.11), []);
  useLayoutEffect(() => () => items.forEach((i) => i.geometry.dispose()), [items]);
  return (
    <group>
      {items.map((b, i) => (
        <mesh key={i} geometry={b.geometry} material={material} position={b.from} quaternion={b.q} renderOrder={7} />
      ))}
    </group>
  );
}

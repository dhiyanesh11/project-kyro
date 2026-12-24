import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color } from 'three';
import type { ExteriorMeta } from '../assets';
import { deckGlow } from '../shaders/effects';
import type { HaloSpec } from './Atmosphere';

/** x, z and size of the five nozzles, in hull units: one large, two medium, two small. */
const NOZZLES: readonly [number, number, number][] = [
  [0, 0, 1],
  [-0.46, 0.22, 0.78],
  [0.46, 0.22, 0.78],
  [-0.8, -0.08, 0.6],
  [0.8, -0.08, 0.6],
];
const FIRE = new Color(1.0, 0.5, 0.16);

/** Glow at each nozzle and where the exhaust leaves the platform. Drawn together with the lamps of the pad. */
export function engineHalos(meta: ExteriorMeta): HaloSpec[] {
  const S = meta.scale;
  return [
    ...NOZZLES.map(([x, z, size]): HaloSpec => ({ pos: [x * S, meta.mountTop + 0.5, z * S], color: FIRE, size: 2.2 + 2.2 * size })),
    { pos: [7.4, 0.9, 0], color: FIRE, size: 6 },
    { pos: [-7.4, 0.9, 0], color: FIRE, size: 6 },
  ];
}

/** Engines idling on the pad: the flames are down in the platform, so what you see is their light on the deck. */
export function Engines({ meta }: { meta: ExteriorMeta }) {
  const glow = useMemo(deckGlow, []);
  useFrame(({ clock }) => {
    glow.uniforms.uTime!.value = clock.elapsedTime;
  });
  return (
    <mesh material={glow} rotation={[-Math.PI / 2, 0, 0]} position={[0, meta.mountTop + 0.06, 0]} renderOrder={3}>
      <planeGeometry args={[11, 11]} />
    </mesh>
  );
}

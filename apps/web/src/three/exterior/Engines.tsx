import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { ConeGeometry } from 'three';
import { exhaust } from '../shaders/effects';

/** Five idle-burn plumes (large centre, two medium, two small), shown once engines unlock. */
export function Engines({ scale: S, baseY }: { scale: number; baseY: number }) {
  const mat = useMemo(exhaust, []);
  const cone = useMemo(() => new ConeGeometry(0.36, 2.2, 24, 1, true).rotateX(Math.PI).translate(0, -1.1, 0), []);
  useFrame(({ clock }) => {
    mat.uniforms.uTime!.value = clock.elapsedTime;
  });
  const top = baseY - 5.27 * S;
  const nozzles: [number, number, number][] = [
    [0, 0, 1],
    [-0.46, 0.22, 0.78],
    [0.46, 0.22, 0.78],
    [-0.8, -0.08, 0.6],
    [0.8, -0.08, 0.6],
  ];
  return (
    <group>
      {nozzles.map(([x, z, s]) => (
        <mesh key={`${x}${z}`} geometry={cone} material={mat} position={[x * S, top - 0.47 * s * S, z * S]} scale={s * S * 0.9} renderOrder={6} />
      ))}
    </group>
  );
}

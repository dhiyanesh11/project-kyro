import { type ComponentRef, useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Vector3 } from 'three';

export interface Shot {
  position: [number, number, number];
  target: [number, number, number];
}

export interface Limits {
  minAzimuthAngle?: number;
  maxAzimuthAngle?: number;
  minPolarAngle: number;
  maxPolarAngle: number;
  rotateSpeed?: number;
}

const FREE = { minAzimuthAngle: -Infinity, maxAzimuthAngle: Infinity, minPolarAngle: 0, maxPolarAngle: Math.PI };

/**
 * Drag to look around; no pinch/scroll zoom (distance is set by the scene).
 * When the shot changes the camera glides there; limits apply once it arrives
 * so the clamp never fights the move.
 */
export function CameraRig({ shot, limits, autoRotate = false, fov }: { shot: Shot; limits: Limits; autoRotate?: boolean; fov?: number }) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const camera = useThree((s) => s.camera);
  const goal = useRef({ pos: new Vector3(...shot.position), target: new Vector3(...shot.target), active: true });

  useEffect(() => {
    goal.current.pos.set(...shot.position);
    goal.current.target.set(...shot.target);
    goal.current.active = true;
    if (controls.current) Object.assign(controls.current, FREE);
  }, [shot]);

  useEffect(() => {
    if (fov && 'fov' in camera && camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }, [camera, fov]);

  useFrame((_, dt) => {
    const c = controls.current;
    if (!c || !goal.current.active) return;
    const k = 1 - Math.exp(-dt * 2.8);
    camera.position.lerp(goal.current.pos, k);
    c.target.lerp(goal.current.target, k);
    c.update();
    if (camera.position.distanceTo(goal.current.pos) < 0.02 && c.target.distanceTo(goal.current.target) < 0.02) {
      goal.current.active = false;
      Object.assign(c, FREE, limits);
    }
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableZoom={false}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={limits.rotateSpeed ?? 0.55}
      autoRotate={autoRotate}
      autoRotateSpeed={0.45}
      onStart={() => {
        goal.current.active = false;
        if (controls.current) Object.assign(controls.current, FREE, limits);
      }}
    />
  );
}

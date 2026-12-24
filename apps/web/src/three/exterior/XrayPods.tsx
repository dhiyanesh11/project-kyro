import { useLayoutEffect, useMemo, useRef } from 'react';
import { type ThreeEvent, useFrame } from '@react-three/fiber';
import type { InstancedMesh} from 'three';
import { Color, type Mesh, Object3D, PlaneGeometry, ShaderMaterial } from 'three';
import { VISUAL_PODS } from '@ark/shared';
import { nearestPod, podGrid, radiusAt } from '../hull';
import { P, hdr } from '../palette';

/** Rounded capsule pods: fill + lighter rim, colour per instance, drawn in one call. */
function podMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vCol;
      void main() {
        vUv = uv;
        vCol = vec3(1.0);
        #ifdef USE_INSTANCING_COLOR
          vCol = instanceColor;
        #endif
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vCol;
      float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
      void main() {
        vec2 p = (vUv - 0.5) * vec2(1.0, 1.95);
        float d = box(p, vec2(0.46, 0.93), 0.36);
        if (d > 0.0) discard;
        float rim = smoothstep(-0.12, -0.02, d);
        float glass = smoothstep(0.5, -0.4, p.y) * 0.35;
        vec3 col = vCol * (0.8 + glass) + rim * (vCol * 0.9 + vec3(0.02, 0.05, 0.1));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

export interface XrayPodsProps {
  visible: boolean;
  scale: number;
  baseY: number;
  bookedVisual: Uint16Array;
  namedVisual: Uint16Array;
  visual069: number;
  myVisual: number | null;
  selected: number | null;
  /** Visiting only looks; booking passes a handler to pick a section. */
  onSelect?: (v: number) => void;
}

const C_EMPTY = P.podEmpty.clone();
const C_BOOKED = hdr(P.podAboard, 1.5);
const C_NAMED = hdr(P.podNamed, 2.4);
const C_MINE = hdr(P.podMine, 2.6);
const C_069 = hdr(P.pod069, 2.6);

/** The 4,824-pod X-ray grid from the videos. Lit pods are real bookings only. */
export function XrayPods(p: XrayPodsProps) {
  const ref = useRef<InstancedMesh>(null);
  const marker = useRef<Mesh>(null);
  const g = podGrid();
  const S = p.scale;
  const geometry = useMemo(() => new PlaneGeometry(g.podSize.PW * S, g.podSize.PH * S * 0.92), [g, S]);
  const material = useMemo(podMaterial, []);
  const ribs = useMemo(() => g.decks.slice(1).map((d) => ({ y: p.baseY - (d.yTop - 0.0245) * S, width: 1.85 * radiusAt(d.yTop - 0.0245) * S })), [g, p.baseY, S]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const d = new Object3D();
    for (let i = 0; i < VISUAL_PODS; i++) {
      d.position.set(g.xy[i * 2]! * S, p.baseY - g.xy[i * 2 + 1]! * S, 0.02);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [g, S, p.baseY]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const c = new Color();
    for (let v = 0; v < VISUAL_PODS; v++) {
      c.copy(v === p.visual069 ? C_069 : v === p.myVisual ? C_MINE : p.namedVisual[v] ? C_NAMED : p.bookedVisual[v] ? C_BOOKED : C_EMPTY);
      mesh.setColorAt(v, c);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [p.bookedVisual, p.namedVisual, p.visual069, p.myVisual]);

  const focus = p.selected ?? p.myVisual;
  useFrame(({ clock }) => {
    const m = marker.current;
    if (!m || focus === null) return;
    m.position.set(g.xy[focus * 2]! * S, p.baseY - g.xy[focus * 2 + 1]! * S, 0.05);
    m.scale.setScalar(1 + 0.25 * Math.sin(clock.elapsedTime * 5));
  });

  // One invisible plane over the grid: a tap anywhere snaps to the nearest pod.
  const toPod = (e: ThreeEvent<PointerEvent | MouseEvent>) => nearestPod(e.point.x / S, (p.baseY - e.point.y) / S);

  return (
    <group visible={p.visible}>
      <instancedMesh ref={ref} args={[geometry, material, VISUAL_PODS]} renderOrder={2} raycast={() => null} />
      {p.visible && p.onSelect && (
        <mesh
          position={[0, p.baseY - 2.65 * S, 0.03]}
          onClick={(e) => {
            e.stopPropagation();
            p.onSelect?.(toPod(e));
          }}
        >
          <planeGeometry args={[1.85 * S, 4.85 * S]} />
          <meshBasicMaterial colorWrite={false} depthWrite={false} />
        </mesh>
      )}
      <mesh position={[0, p.baseY - 2.65 * S, 0.01]}>
        <planeGeometry args={[g.podSize.SPINE * S * 0.6, 4.75 * S]} />
        <meshBasicMaterial color={hdr(P.cyan, 1.3)} transparent opacity={0.8} />
      </mesh>
      {ribs.map(({ y, width }) => (
        <mesh key={y} position={[0, y, 0.015]}>
          <planeGeometry args={[width, 0.012 * S]} />
          <meshBasicMaterial color={hdr(P.cyan, 0.9)} transparent opacity={0.55} />
        </mesh>
      ))}
      {focus !== null && (
        <mesh ref={marker} renderOrder={4}>
          <ringGeometry args={[0.09, 0.12, 32]} />
          <meshBasicMaterial color={hdr(P.cyan, 3)} depthTest={false} transparent />
        </mesh>
      )}
    </group>
  );
}

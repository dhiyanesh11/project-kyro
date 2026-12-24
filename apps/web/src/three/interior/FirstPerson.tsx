import { useEffect, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { type Mesh, type PerspectiveCamera, Raycaster, Vector2, Vector3 } from 'three';
import { describe, isDoor } from '../../compartments/describe';
import type { Compartment, Thing } from '../../compartments/types';
import { arrival, canStand, step } from './walk';

const EYE = 1.65;
const SPEED = 2.6; // m/s
const TURN = 1.7; // rad/s with the arrow keys
const PAD = 52; // px from the centre of the pad to full speed
const TAP_PX = 8;

export interface Tap {
  thing: Thing;
  at: [number, number, number];
}

interface Props {
  room: Compartment;
  /** The room the visitor came from: they start at that door. */
  from: string | null;
  /** False while the room is scrolled away: the keys then belong to the page. */
  awake: boolean;
  /** The on-screen pad: hidden until a thumb lands, then it appears under it. */
  pad: RefObject<HTMLDivElement | null>;
  onTap: (tap: Tap | null) => void;
  onDoor: (slug: string) => void;
  /** First time the visitor moves or looks: the hint can go. */
  onUse: () => void;
}

/**
 * Walk and look.
 *  - Drag: look. Touch on the lower left: walk pad (works together with looking).
 *  - W A S D: walk. Arrows: turn. Trackpad or wheel scroll: walk; sideways scroll: step sideways.
 *  - Tap the floor to go there, a door to go through, anything else to read about it.
 */
export function FirstPerson({ room, from, awake, pad, onTap, onDoor, onUse }: Props) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const scene = useThree((s) => s.scene);
  const dom = useThree((s) => s.gl.domElement);
  const size = useThree((s) => s.size);
  const v = useRef({ yaw: 0, pitch: 0, x: 0, z: 0, vx: 0, vz: 0, goal: null as null | [number, number], keys: new Set<string>(), stick: [0, 0] as [number, number], scroll: [0, 0] as [number, number] }).current;
  const cb = useRef({ onTap, onDoor, onUse });
  cb.current = { onTap, onDoor, onUse };
  const on = useRef(awake);
  on.current = awake;
  useEffect(() => {
    if (!awake) v.keys.clear();
  }, [awake, v]);

  useEffect(() => {
    const start = arrival(room, from);
    Object.assign(v, { x: start.at[0], z: start.at[1], yaw: start.yaw, pitch: -0.03, vx: 0, vz: 0, goal: null });
    camera.rotation.order = 'YXZ';
  }, [room, from, camera, v]);

  useEffect(() => {
    camera.fov = size.width < size.height ? 78 : size.height < 480 ? 58 : 64;
    camera.updateProjectionMatrix();
  }, [camera, size]);

  useEffect(() => {
    const pointers = new Map<number, { mode: 'look' | 'walk'; x: number; y: number; sx: number; sy: number; at: number }>();

    const showPad = (x: number, y: number, dx = 0, dy = 0) => {
      const el = pad.current;
      if (!el) return;
      el.style.transform = `translate(${x}px, ${y}px)`;
      el.style.opacity = '1';
      (el.firstElementChild as HTMLElement).style.transform = `translate(${dx}px, ${dy}px)`;
    };
    const hidePad = () => {
      v.stick = [0, 0];
      if (pad.current) pad.current.style.opacity = '0';
    };

    const tapAt = (cx: number, cy: number) => {
      const r = dom.getBoundingClientRect();
      const ray = new Raycaster();
      ray.setFromCamera(new Vector2(((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2), camera);
      const hits = ray.intersectObjects(scene.children, true).filter((h) => (h.object as Mesh).isMesh && h.object.name);
      // Look through clear glass when there is something behind it.
      const hit = hits.find((h) => !/glass|ivbag/i.test(h.object.name)) ?? hits[0];
      if (!hit) return cb.current.onTap(null);
      const { point } = hit;
      const name = hit.object.name;
      if (isDoor(name)) {
        const door = room.doors.find((d) => Math.hypot(d.at[0] - point.x, d.at[2] - point.z) < 1.8);
        if (door) return cb.current.onDoor(door.to);
      }
      const thing = describe(room, name, point.x, point.y, point.z);
      const floor = point.y < 0.12 && hit.normal && Math.abs(hit.normal.y) > 0.8;
      if (floor && canStand(room.walk, point.x, point.z)) {
        v.goal = [point.x, point.z];
        return cb.current.onTap(null);
      }
      cb.current.onTap(thing ? { thing, at: [point.x, point.y, point.z] } : null);
    };

    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const r = dom.getBoundingClientRect();
      const fx = (e.clientX - r.left) / r.width;
      const fy = (e.clientY - r.top) / r.height;
      const walking = [...pointers.values()].some((p) => p.mode === 'walk');
      const inPad = e.pointerType === 'mouse' ? fx < 0.24 && fy > 0.5 : fx < 0.45 && fy > 0.35;
      pointers.set(e.pointerId, { mode: inPad && !walking ? 'walk' : 'look', x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, at: performance.now() });
      dom.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      const p = pointers.get(e.pointerId);
      if (!p) return;
      const far = Math.hypot(e.clientX - p.sx, e.clientY - p.sy);
      if (far > TAP_PX) cb.current.onUse();
      if (p.mode === 'walk') {
        if (far < 4) return;
        const k = Math.min(1, far / PAD) / far;
        const dx = (e.clientX - p.sx) * k;
        const dy = (e.clientY - p.sy) * k;
        v.stick = [dx, -dy];
        const r = dom.getBoundingClientRect();
        showPad(p.sx - r.left, p.sy - r.top, dx * PAD, dy * PAD);
      } else {
        const k = (e.pointerType === 'mouse' ? 2.4 : 3.4) / Math.max(dom.clientHeight, 480);
        v.yaw += (e.clientX - p.x) * k;
        v.pitch = Math.max(-1.2, Math.min(1.3, v.pitch + (e.clientY - p.y) * k));
      }
      p.x = e.clientX;
      p.y = e.clientY;
    };
    const up = (e: PointerEvent) => {
      const p = pointers.get(e.pointerId);
      if (!p) return;
      pointers.delete(e.pointerId);
      if (p.mode === 'walk') hidePad();
      if (e.type === 'pointerup' && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < TAP_PX && performance.now() - p.at < 400) tapAt(e.clientX, e.clientY);
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault(); // no page zoom from a pinch either
      if (e.ctrlKey) return;
      const unit = e.deltaMode === 1 ? 18 : 1;
      const clamp = (n: number) => Math.max(-2.2, Math.min(2.2, n));
      v.scroll = [clamp(v.scroll[0] + e.deltaX * unit * 0.006), clamp(v.scroll[1] - e.deltaY * unit * 0.006)];
      v.goal = null;
      cb.current.onUse();
    };
    const key = (e: KeyboardEvent) => {
      // Macs never report a key let go while Cmd is down, so Cmd stops the walk.
      if (e.key === 'Meta') v.keys.clear();
      if (!/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code)) return;
      // Letting go always counts, whatever else is held down.
      if (e.type === 'keyup') return void v.keys.delete(e.code);
      if (!on.current || e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      v.keys.add(e.code);
      cb.current.onUse();
    };
    const reset = () => {
      v.keys.clear();
      pointers.clear();
      hidePad();
    };

    dom.addEventListener('pointerdown', down);
    dom.addEventListener('pointermove', move);
    dom.addEventListener('pointerup', up);
    dom.addEventListener('pointercancel', up);
    dom.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', key);
    window.addEventListener('blur', reset);
    return () => {
      reset();
      dom.removeEventListener('pointerdown', down);
      dom.removeEventListener('pointermove', move);
      dom.removeEventListener('pointerup', up);
      dom.removeEventListener('pointercancel', up);
      dom.removeEventListener('wheel', wheel);
      window.removeEventListener('keydown', key);
      window.removeEventListener('keyup', key);
      window.removeEventListener('blur', reset);
    };
  }, [dom, camera, scene, room, pad, v]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const on = (k: string) => (v.keys.has(k) ? 1 : 0);
    v.yaw += (on('ArrowLeft') - on('ArrowRight')) * TURN * dt;
    v.pitch = Math.max(-1.2, Math.min(1.3, v.pitch + (on('ArrowUp') - on('ArrowDown')) * TURN * 0.7 * dt));

    let side = on('KeyD') - on('KeyA') + v.stick[0] + v.scroll[0];
    let ahead = on('KeyW') - on('KeyS') + v.stick[1] + v.scroll[1];
    const fade = Math.exp(-dt * 7);
    v.scroll = [v.scroll[0] * fade, v.scroll[1] * fade];
    const len = Math.hypot(side, ahead);
    if (len > 1) {
      side /= len;
      ahead /= len;
    }
    const sin = Math.sin(v.yaw);
    const cos = Math.cos(v.yaw);
    let tx = (side * cos - ahead * sin) * SPEED;
    let tz = (-side * sin - ahead * cos) * SPEED;
    if (len > 0.04) v.goal = null;
    else if (v.goal) {
      const dx = v.goal[0] - v.x;
      const dz = v.goal[1] - v.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.06) v.goal = null;
      else {
        const s = Math.min(SPEED, d * 4);
        tx = (dx / d) * s;
        tz = (dz / d) * s;
      }
    }
    const ease = 1 - Math.exp(-dt * 10);
    v.vx += (tx - v.vx) * ease;
    v.vz += (tz - v.vz) * ease;
    if (Math.hypot(v.vx, v.vz) > 0.01) {
      const [x, z] = step(room.walk, v.x, v.z, v.vx * dt, v.vz * dt);
      if (v.goal && x === v.x && z === v.z) v.goal = null;
      v.x = x;
      v.z = z;
    }
    camera.position.set(v.x, EYE, v.z);
    camera.rotation.set(v.pitch, v.yaw, 0);
    if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__ark = () => [v.x, v.z, v.yaw, v.pitch].map((n) => +n.toFixed(2));
  });

  return null;
}

/** Small ring on whatever was tapped. */
export function TapMarker({ at }: { at: [number, number, number] }) {
  const ref = useRef<Mesh>(null);
  const dir = useRef(new Vector3());
  useFrame(({ camera }) => {
    const m = ref.current;
    if (!m) return;
    dir.current.set(...at).sub(camera.position);
    const d = dir.current.length();
    m.position.set(...at).addScaledVector(dir.current, -Math.min(0.06, d * 0.05) / d);
    m.quaternion.copy(camera.quaternion);
    m.scale.setScalar(Math.max(0.25, d) * 0.022);
  });
  return (
    <mesh ref={ref} renderOrder={10} raycast={() => null}>
      <ringGeometry args={[0.62, 1, 40]} />
      <meshBasicMaterial color="#f2b632" depthTest={false} transparent toneMapped={false} />
    </mesh>
  );
}

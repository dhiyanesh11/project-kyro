import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { Html, useTexture } from '@react-three/drei';
import { EquirectangularReflectionMapping, SRGBColorSpace } from 'three';
import { COMPARTMENTS } from '../../compartments';
import { type ExteriorMeta, type Quality, exteriorUrls } from '../assets';
import { CameraRig, type Limits, type Shot } from '../CameraRig';
import type { PodData } from '../hooks/usePodData';
import { podGrid, radiusAt } from '../hull';
import { PAD_SKY, Stars } from '../Stars';
import { FloodBeams, Halos, VentFog } from './Atmosphere';
import { engineHalos, Engines } from './Engines';
import { LaunchSite } from './LaunchSite';
import { XrayPods } from './XrayPods';
import s from './pins.module.css';

export interface ExteriorProps {
  meta: ExteriorMeta;
  quality: Quality;
  /** X-ray hull instead of the solid one. */
  xray: boolean;
  reducedMotion: boolean;
  enginesOn: boolean;
  pods: PodData;
  myVisual: number | null;
  selected: number | null;
  /** Keep the ship clear of the booking panel. */
  panel?: boolean;
  onSelect?: (v: number) => void;
  onEnterRoom?: (slug: string) => void;
}

const HULL_LIMITS: Limits = { minPolarAngle: 1.05, maxPolarAngle: 1.6, rotateSpeed: 0.5 };
const BOARD_LIMITS: Limits = { minAzimuthAngle: -0.5, maxAzimuthAngle: 0.5, minPolarAngle: 1.3, maxPolarAngle: 1.82, rotateSpeed: 0.35 };

function Sky({ quality }: { quality: Quality }) {
  const tex = useTexture(exteriorUrls(quality).sky);
  const scene = useThree((st) => st.scene);
  useEffect(() => {
    tex.mapping = EquirectangularReflectionMapping;
    tex.colorSpace = SRGBColorSpace; // sRGB backgrounds are not tone-mapped twice
    tex.needsUpdate = true;
    scene.background = tex;
    return () => {
      scene.background = null;
    };
  }, [tex, scene]);
  return <Stars count={quality === 'high' ? 7000 : 3500} field={PAD_SKY} />;
}

function RoomPins({ meta, onEnter }: { meta: ExteriorMeta; onEnter: (s: string) => void }) {
  const S = meta.scale;
  return (
    <group>
      {COMPARTMENTS.map((room, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        const x = side * (radiusAt(room.hullY) * S + (room.hullY < 2 ? 0.4 : 1.1));
        return (
          <Html key={room.slug} position={[x, meta.shipBaseY - room.hullY * S, 0.4]} center zIndexRange={[20, 0]}>
            <button className={`${s.pin} ${side < 0 ? s.left : s.right}`} onClick={() => onEnter(room.slug)}>
              <i aria-hidden />
              {room.title}
            </button>
          </Html>
        );
      })}
    </group>
  );
}

/** The launch complex at night: 360° orbit outside; "board" turns the hull to X-ray to pick a pod. */
export function ExteriorScene(p: ExteriorProps) {
  const { meta } = p;
  const S = meta.scale;
  const size = useThree((st) => st.size);
  const aspect = size.width / size.height;
  const g = podGrid();
  const midY = meta.shipBaseY - 2.65 * S;

  const shot = useMemo<Shot>(() => {
    if (!p.xray) {
      const d = aspect < 0.8 ? 52 : 38;
      return { position: [d * 0.3, 6.5, d * 0.95], target: [0, meta.shipBaseY * 0.55, 0] };
    }
    if (p.selected !== null) {
      const x = g.xy[p.selected * 2]! * S;
      const y = meta.shipBaseY - g.xy[p.selected * 2 + 1]! * S;
      // Keep the picked section visible beside the seat panel (right on desktop, bottom on phones).
      const portrait = aspect < 0.8;
      const d = portrait ? 11 : 7.5;
      const tx = portrait ? x : x + 1.6;
      const ty = portrait ? y - 1.6 : y;
      return { position: [tx * 0.9, ty - 0.2, d], target: [tx, ty, 0] };
    }
    const portrait = aspect < 0.8;
    const d = portrait ? (p.panel ? 46 : 41) : p.panel ? 22 : 26;
    const covered = p.panel && !portrait ? (size.width <= 940 ? 0.55 : Math.min(432 / size.width, 0.47)) : 0;
    const tx = covered * d * Math.tan((20 * Math.PI) / 180) * aspect;
    // Lift the ship above the booking panel, or above the dock when visiting.
    const ty = portrait ? midY - (p.panel ? 7 : 3) : p.panel ? midY : midY - 1.6;
    return { position: [tx, ty + 0.4, d], target: [tx, ty, 0] };
  }, [p.xray, p.panel, p.selected, aspect, size.width, g, S, meta.shipBaseY, midY]);

  const high = p.quality === 'high';
  const fire = useMemo(() => (p.enginesOn ? engineHalos(meta) : undefined), [p.enginesOn, meta]);

  return (
    <>
      <Sky quality={p.quality} />
      <fogExp2 attach="fog" args={['#1e2a42', 0.0065]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]}>
        <circleGeometry args={[700, 48]} />
        <meshBasicMaterial color="#0e1424" />
      </mesh>
      <LaunchSite meta={meta} quality={p.quality} xray={p.xray} />
      <VentFog meta={meta} density={high ? 1 : 0.55} />
      {!p.xray && <Halos meta={meta} extra={fire} />}
      {!p.xray && <FloodBeams meta={meta} target={[0, meta.mountTop + 7, 0]} />}
      {p.enginesOn && <Engines meta={meta} />}
      <XrayPods
        visible={p.xray}
        scale={S}
        baseY={meta.shipBaseY}
        bookedVisual={p.pods.bookedVisual}
        namedVisual={p.pods.namedVisual}
        visual069={p.pods.visual069}
        myVisual={p.myVisual}
        selected={p.selected}
        onSelect={p.onSelect}
      />
      {p.onEnterRoom && <RoomPins meta={meta} onEnter={p.onEnterRoom} />}
      <CameraRig shot={shot} limits={p.xray ? BOARD_LIMITS : HULL_LIMITS} autoRotate={!p.xray && !p.reducedMotion} fov={40} />
    </>
  );
}

import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { AgXToneMapping } from 'three';
import type { Quality } from './assets';
import { ExteriorScene, type ExteriorProps } from './exterior/ExteriorScene';

export interface ExperienceProps extends Omit<ExteriorProps, 'quality'> {
  quality: Quality;
  label: string;
  onQualityDrop: () => void;
}

/** The launch pad. Lighting is pre-baked in Blender, so it runs on mid-range phones. */
export default function Experience({ quality, label, onQualityDrop, ...exterior }: ExperienceProps) {
  const high = quality === 'high';
  return (
    <Canvas
      dpr={high ? [1, 2] : [1, 1.4]}
      camera={{ fov: 40, near: 0.1, far: 1500, position: [9, 7.5, 27] }}
      gl={{ antialias: true, powerPreference: 'high-performance', stencil: false, toneMapping: AgXToneMapping, toneMappingExposure: 1.05 }}
      fallback={<div style={{ padding: 24 }}>Your browser can’t show the 3D ship. Try Chrome or Safari on a newer device.</div>}
      role="group"
      aria-label={label}
    >
      <PerformanceMonitor onDecline={onQualityDrop} flipflops={2} />
      <Suspense fallback={null}>
        <ExteriorScene {...exterior} quality={quality} />
      </Suspense>
    </Canvas>
  );
}

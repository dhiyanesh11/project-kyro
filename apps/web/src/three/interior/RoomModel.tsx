import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF, useTexture } from '@react-three/drei';
import { AgXToneMapping, EquirectangularReflectionMapping, type Mesh, PropertyBinding, RepeatWrapping, type ShaderMaterial, SRGBColorSpace, type Texture } from 'three';
import { art } from '../../lib/art';
import { useReducedMotion } from '../../lib/useViewPrefs';
import { exteriorUrls, type Quality } from '../assets';
import { PAD_SKY, Stars } from '../Stars';
import { SpaceView } from './SpaceView';
import { type MaterialInfo, type RoomLight, halos, roomMaterial } from '../shaders/room';

export interface RoomData {
  materials: Record<string, MaterialInfo>;
  lights: RoomLight[];
  exposure: number;
  sky: 'pad' | 'space' | null;
  lmScale: number;
}

const BASE = '/ship/rooms';

function Sky({ quality }: { quality: Quality }) {
  const tex = useTexture(exteriorUrls(quality).sky);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    tex.mapping = EquirectangularReflectionMapping;
    tex.colorSpace = SRGBColorSpace;
    tex.needsUpdate = true;
    scene.background = tex;
    return () => {
      scene.background = null;
    };
  }, [tex, scene]);
  return <Stars count={quality === 'high' ? 7000 : 3500} field={PAD_SKY} />;
}

/** A compartment: geometry from Blender, lighting baked on it, materials redrawn by our shaders. */
export function RoomModel({ slug, data, quality }: { slug: string; data: RoomData; quality: Quality }) {
  const gltf = useGLTF(art(`${BASE}/${slug}.glb`), false, true);
  const gl = useThree((s) => s.gl);
  const still = useReducedMotion();
  const names = useMemo(() => [...new Set(Object.values(data.materials).flatMap((m) => (m.tex ? [m.tex] : [])))], [data]);
  const textures = useTexture(names.map((n) => art(`${BASE}/tex/${n}.webp`))) as Texture[];

  const meshes = useMemo(() => {
    const maps = new Map(
      names.map((n, i) => {
        const t = textures[i]!;
        t.flipY = false; // glTF UV convention
        t.colorSpace = SRGBColorSpace;
        t.wrapS = t.wrapT = RepeatWrapping;
        t.anisotropy = gl.capabilities.getMaxAnisotropy();
        t.needsUpdate = true;
        return [n, t];
      }),
    );
    // three.js strips dots from node names, so sanitise ours the same way.
    const info = new Map(Object.entries(data.materials).map(([k, v]) => [PropertyBinding.sanitizeNodeName(k), v]));
    const meshes: Mesh[] = [];
    gltf.scene.updateWorldMatrix(true, true);
    gltf.scene.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      const m = info.get(mesh.name);
      if (!m) return;
      const copy = mesh.clone();
      copy.material = roomMaterial(m, data.lights, data.lmScale, m.tex ? (maps.get(m.tex) ?? null) : null);
      copy.matrixAutoUpdate = false;
      copy.matrix.copy(mesh.matrixWorld);
      meshes.push(copy);
    });
    return meshes;
  }, [gltf, data, names, textures, gl]);
  // Sized in screen pixels, so they change with the picture quality.
  const dpr = useThree((s) => s.viewport.dpr);
  const glow = useMemo(() => halos(data.lights, dpr), [data, dpr]);

  const plasma = useMemo(() => meshes.flatMap((m) => ((m.material as ShaderMaterial).uniforms.uTime ? [m.material as ShaderMaterial] : [])), [meshes]);
  useFrame(({ clock }) => {
    for (const m of plasma) m.uniforms.uTime!.value = still ? 0 : clock.elapsedTime;
  });

  useEffect(() => {
    const before = gl.toneMappingExposure;
    gl.toneMapping = AgXToneMapping;
    gl.toneMappingExposure = 2 ** data.exposure * 1.2;
    return () => {
      gl.toneMappingExposure = before;
    };
  }, [gl, data.exposure]);

  useEffect(
    () => () => {
      meshes.forEach((m) => (m.material as { dispose(): void }).dispose());
    },
    [meshes],
  );
  useEffect(
    () => () => {
      glow.geometry.dispose();
      glow.material.dispose();
    },
    [glow],
  );

  return (
    <>
      {data.sky === 'pad' && <Sky quality={quality} />}
      {data.sky === 'space' && <SpaceView low={quality === 'low'} />}
      {meshes.map((m) => (
        <primitive key={m.uuid} object={m} />
      ))}
      <points geometry={glow.geometry} material={glow.material} raycast={() => null} />
    </>
  );
}

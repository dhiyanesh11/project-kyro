import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useTexture } from '@react-three/drei';
import { Color, type Mesh, MeshBasicMaterial, NoColorSpace, SRGBColorSpace, type Texture } from 'three';
import { type ExteriorMeta, type Quality, exteriorUrls } from '../assets';
import { bakedMaterial } from '../shaders/baked';
import { xrayGlass } from '../shaders/effects';

const BAKED = ['hull', 'rocket', 'mount', 'tower', 'props', 'ground'] as const;

function prep(t: Texture, color: boolean): Texture {
  t.flipY = false; // glTF UV convention
  t.colorSpace = color ? SRGBColorSpace : NoColorSpace;
  t.anisotropy = 16;
  t.needsUpdate = true;
  return t;
}

/**
 * The Blender-built launch complex. Every surface uses its Cycles-baked
 * lightmap; the hull swaps to X-ray glass when you board.
 */
export function LaunchSite({ meta, quality, xray }: { meta: ExteriorMeta; quality: Quality; xray: boolean }) {
  const urls = exteriorUrls(quality);
  const { nodes } = useGLTF(urls.glb, false, true);
  const lightmaps = useTexture(Object.fromEntries(BAKED.map((n) => [n, urls.lightmap(n)])) as Record<string, string>);
  const tex = useTexture({ hull: urls.hullAlbedo, ground: urls.groundAlbedo, emissive: urls.hullEmissive });

  const materials = useMemo(() => {
    for (const t of Object.values(lightmaps)) prep(t, false);
    prep(tex.hull, true);
    prep(tex.ground, true);
    prep(tex.emissive, false);
    const lm = meta.lightmapMax;
    return {
      hull: bakedMaterial({
        lightmap: lightmaps.hull!,
        lmMax: lm,
        albedo: tex.hull,
        emissive: tex.emissive,
        emissiveColor: new Color(2.2, 1.35, 0.55),
        sheen: new Color(0.18, 0.22, 0.32),
        sheenPower: 3.5,
      }),
      ground: bakedMaterial({ lightmap: lightmaps.ground!, lmMax: lm, albedo: tex.ground, sheen: new Color(0, 0, 0) }),
      rocket: bakedMaterial({ lightmap: lightmaps.rocket!, lmMax: lm, vertexColors: true, sheen: new Color(0.14, 0.18, 0.26), sheenPower: 3.5 }),
      mount: bakedMaterial({ lightmap: lightmaps.mount!, lmMax: lm, vertexColors: true }),
      tower: bakedMaterial({ lightmap: lightmaps.tower!, lmMax: lm, vertexColors: true }),
      props: bakedMaterial({ lightmap: lightmaps.props!, lmMax: lm, vertexColors: true, sheen: new Color(0.08, 0.1, 0.14) }),
      glow: new MeshBasicMaterial({ vertexColors: true, color: new Color(3.2, 3.2, 3.2) }),
      xray: xrayGlass(),
    };
  }, [lightmaps, tex, meta.lightmapMax]);

  useEffect(() => {
    materials.hull.uniforms.uExposure!.value = 0.82; // keep panel seams and portholes readable under the floods
    return () => Object.values(materials).forEach((m) => m.dispose());
  }, [materials]);

  useFrame(({ clock }) => {
    materials.xray.uniforms.uTime!.value = clock.elapsedTime;
  });

  // Meshopt quantisation stores each mesh's scale/offset on its node: keep that transform.
  const mesh = (name: string) => {
    const m = nodes[name] as Mesh | undefined;
    m?.updateWorldMatrix(true, false);
    return m;
  };
  const glow = mesh('glow');
  return (
    <group>
      {BAKED.map((name) => {
        const m = mesh(name);
        // Lamp posts and vehicles would stand in front of the X-ray hull.
        if (!m || (xray && name === 'props')) return null;
        const material = name === 'hull' && xray ? materials.xray : materials[name];
        return (
          <mesh
            key={name}
            geometry={m.geometry}
            material={material}
            matrixAutoUpdate={false}
            matrix={m.matrixWorld}
            renderOrder={name === 'hull' && xray ? 3 : 0}
          />
        );
      })}
      {glow && <mesh geometry={glow.geometry} material={materials.glow} matrixAutoUpdate={false} matrix={glow.matrixWorld} />}
    </group>
  );
}

export function preloadExterior(quality: Quality) {
  useGLTF.preload(exteriorUrls(quality).glb, false, true);
}

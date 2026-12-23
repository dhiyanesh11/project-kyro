import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { art } from '../../lib/art';
import { type StarField, Stars } from '../Stars';
import { AdditiveBlending, BackSide, EquirectangularReflectionMapping, type Mesh, ShaderMaterial, SRGBColorSpace, type Texture, Vector3 } from 'three';

/** Pole and centre of the galaxy: same numbers as blender/space.py. */
const POLE = new Vector3(0.32, 0.62, -0.42).normalize();
const SUN = new Vector3(0.78, 0.42, -0.5).normalize();
const PLANET = new Vector3(-0.34, 0.34, 1).normalize().multiplyScalar(420);
const RADIUS = 138;

const FIELD: StarField = { pole: POLE, floor: -0.25, seed: 452 };

/** What the crew will see on arrival: Kepler-452b filling half the dome, the Milky Way behind it. */
export function SpaceView({ low }: { low: boolean }) {
  const [sky, surface] = useTexture([art('/ship/tex/space.webp'), art('/ship/tex/planet.webp')]) as [Texture, Texture];
  const scene = useThree((s) => s.scene);
  const planet = useRef<Mesh>(null);

  useEffect(() => {
    sky.mapping = EquirectangularReflectionMapping;
    sky.colorSpace = SRGBColorSpace;
    sky.needsUpdate = true;
    surface.colorSpace = SRGBColorSpace;
    surface.anisotropy = 8;
    surface.needsUpdate = true;
    scene.background = sky;
    scene.backgroundIntensity = 0.62;
    return () => {
      scene.backgroundIntensity = 1;
      scene.background = null;
    };
  }, [sky, surface, scene]);

  const parts = useMemo(() => {
    const common = `varying vec3 vN; varying vec3 vP; varying vec2 vUv;
      void main() { vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
    const ground = new ShaderMaterial({
      uniforms: { uMap: { value: surface }, uSun: { value: SUN } },
      vertexShader: common,
      fragmentShader: `uniform sampler2D uMap; uniform vec3 uSun; varying vec3 vN; varying vec3 vP; varying vec2 vUv;
        void main() {
          vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vP);
          vec3 base = texture2D(uMap, vUv).rgb;
          float sun = dot(N, uSun);
          float day = smoothstep(-0.12, 0.5, sun);
          vec3 col = base * day * vec3(1.9, 1.8, 1.65);
          col += base * vec3(0.9, 0.35, 0.12) * smoothstep(-0.14, 0.06, sun) * (1.0 - smoothstep(0.06, 0.34, sun)) * 0.6;
          float water = smoothstep(0.10, 0.0, base.r) * step(base.r, base.b);
          col += vec3(1.0, 0.9, 0.7) * pow(max(dot(N, normalize(uSun + V)), 0.0), 60.0) * water * 0.9;
          float rim = pow(1.0 - max(dot(N, V), 0.0), 2.6);
          col = mix(col, vec3(0.32, 0.66, 1.0) * (0.02 + 1.15 * day), rim * 0.82);
          col += base * vec3(0.012, 0.018, 0.035);
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const air = new ShaderMaterial({
      side: BackSide,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uSun: { value: SUN } },
      vertexShader: common,
      fragmentShader: `uniform vec3 uSun; varying vec3 vN; varying vec3 vP;
        void main() {
          vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vP);
          float edge = clamp(-dot(N, V) / 0.36, 0.0, 1.0);
          float lit = smoothstep(-0.35, 0.55, dot(N, uSun));
          gl_FragColor = vec4(vec3(0.30, 0.62, 1.0) * pow(edge, 3.2) * (0.03 + lit) * 0.95, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    return { ground, air };
  }, [surface]);

  useEffect(() => () => Object.values(parts).forEach((p) => p.dispose()), [parts]);
  useFrame((_, dt) => {
    if (planet.current) planet.current.rotation.y += Math.min(dt, 0.1) * 0.004;
  });

  return (
    <>
      <Stars count={low ? 4500 : 9000} field={FIELD} />
      <mesh ref={planet} position={PLANET} rotation={[0.32, 2.2, -0.2]} material={parts.ground}>
        <sphereGeometry args={[RADIUS, 96, 64]} />
      </mesh>
      <mesh position={PLANET} material={parts.air} renderOrder={1}>
        <sphereGeometry args={[RADIUS * 1.07, 96, 64]} />
      </mesh>
    </>
  );
}

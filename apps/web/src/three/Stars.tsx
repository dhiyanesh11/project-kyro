import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, ShaderMaterial, Vector3 } from 'three';

export interface StarField {
  /** Axis of the Milky Way: stars crowd towards the band at right angles to it. */
  pole: Vector3;
  /** No stars below this height (0 = horizon, 1 = straight up). They fade in above it. */
  floor: number;
  /** Direction that stays empty, for a moon. */
  clear?: Vector3;
  seed: number;
  brightness?: number;
}

/** Seen from the launch pad. Same moon as blender/sky.py. */
const deg = Math.PI / 180;
export const PAD_SKY: StarField = {
  pole: new Vector3(0.35, 0.55, -0.76).normalize(),
  floor: 0.1,
  clear: new Vector3(Math.cos(-118 * deg) * Math.cos(32 * deg), Math.sin(32 * deg), Math.sin(-118 * deg) * Math.cos(32 * deg)),
  seed: 7,
  brightness: 0.85,
};

function mulberry(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function build(count: number, { pole, floor, clear, seed, brightness = 1 }: StarField): BufferGeometry {
  const r = mulberry(seed);
  const pos: number[] = [];
  const col: number[] = [];
  const size: number[] = [];
  const d = new Vector3();
  const c = new Color();
  while (size.length < count) {
    const u = r() * 2 - 1;
    const a = r() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    d.set(s * Math.cos(a), u, s * Math.sin(a));
    const band = Math.abs(d.dot(pole));
    if (d.y < floor || r() > 0.28 + 0.72 * Math.exp(-((band / 0.2) ** 2))) continue;
    if (clear && d.dot(clear) > 0.9985) continue;
    const haze = Math.min(1, (d.y - floor) / 0.16 + (floor < 0 ? 1 : 0.1));
    d.multiplyScalar(700);
    pos.push(d.x, d.y, d.z);
    const mag = Math.min(1, 0.12 + 0.05 / (r() + 0.045)); // a few bright, most faint
    const temp = r();
    c.setRGB(temp < 0.25 ? 1 : 0.82, temp < 0.25 ? 0.84 : 0.9, temp < 0.25 ? 0.66 : 1).multiplyScalar(mag * haze * brightness);
    col.push(c.r, c.g, c.b);
    size.push(1.1 + mag * 2.3);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('tint', new BufferAttribute(new Float32Array(col), 3));
  g.setAttribute('size', new BufferAttribute(new Float32Array(size), 1));
  return g;
}

/** Stars as points: sharp at any screen size, unlike stars painted on a sky picture. */
export function Stars({ count, field }: { count: number; field: StarField }) {
  const gl = useThree((s) => s.gl);
  const parts = useMemo(
    () => ({
      geometry: build(count, field),
      material: new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uPx: { value: gl.getPixelRatio() } },
        vertexShader: `attribute vec3 tint; attribute float size; uniform float uPx; varying vec3 vT;
        void main() { vT = tint; gl_PointSize = size * uPx; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `varying vec3 vT;
        void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vT * smoothstep(1.0, 0.0, d) * 1.5, 1.0);
        #include <colorspace_fragment>
        }`,
      }),
    }),
    [gl, count, field],
  );
  useEffect(() => () => Object.values(parts).forEach((p) => p.dispose()), [parts]);
  return <points geometry={parts.geometry} material={parts.material} frustumCulled={false} />;
}

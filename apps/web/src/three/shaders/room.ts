import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, ShaderMaterial, type Texture, Vector2, Vector3 } from 'three';

/** One entry of public/ship/rooms/<slug>.json (written by blender/build_rooms.py). */
export interface MaterialInfo {
  type: 'lit' | 'emit' | 'screen' | 'glass' | 'plasma';
  color: [number, number, number];
  k?: number;
  rough?: number;
  metal?: number;
  tex?: string;
  grid?: { line: [number, number, number]; cell: [number, number]; width: number; floor: boolean };
}
export interface RoomLight {
  p: [number, number, number];
  c: [number, number, number];
  e: number;
  /** 0: a bare point with no visible lamp, so no glow is drawn. */
  h?: 0;
}

const HIGHLIGHTS = 6;

const VERT = /* glsl */ `
  varying vec3 vPos; varying vec3 vNormal; varying vec3 vBaked; varying vec2 vUv;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vPos = world.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vUv = uv;
    #ifdef USE_COLOR_ALPHA
      vBaked = color.rgb;
    #elif defined(USE_COLOR)
      vBaked = color;
    #else
      vBaked = vec3(0.35);
    #endif
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const LIT = /* glsl */ `
  uniform vec3 uColor; uniform float uRough; uniform float uMetal; uniform float uLmScale;
  uniform vec3 uLightPos[${HIGHLIGHTS}]; uniform vec3 uLightCol[${HIGHLIGHTS}];
  #ifdef HAS_MAP
    uniform sampler2D uMap;
  #endif
  #ifdef HAS_GRID
    uniform vec3 uLine; uniform vec2 uCell; uniform float uWidth; uniform float uFloor;
  #endif
  varying vec3 vPos; varying vec3 vNormal; varying vec3 vBaked; varying vec2 vUv;
  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  void main() {
    vec3 V = normalize(cameraPosition - vPos);
    vec3 N = normalize(vNormal);
    if (dot(N, V) < 0.0) N = -N;
    vec3 base = uColor;
    float rough = uRough;
    #ifdef HAS_MAP
      base *= texture2D(uMap, vUv).rgb;
    #endif
    #ifdef HAS_GRID
      // Panel seams, drawn per pixel so they stay crisp at any distance.
      vec2 g = mix(vec2(vPos.x - vPos.z, vPos.y), vec2(vPos.x, -vPos.z), uFloor) / uCell;
      vec2 d = (0.5 - abs(fract(g) - 0.5)) * uCell;
      float e = min(d.x, d.y);
      float aa = max(fwidth(e), 0.001);
      float seam = 1.0 - smoothstep(uWidth - aa, uWidth + aa, e);
      float bevel = (1.0 - smoothstep(uWidth + 0.012 - aa, uWidth + 0.012 + aa, e)) - seam;
      base *= 0.94 + 0.12 * hash(vec3(floor(g), uFloor));
      base = mix(base * (1.0 + 0.45 * bevel), uLine, seam);
      rough = mix(rough, 1.0, seam);
    #endif
    // Fine surface grain, faded out before it can shimmer.
    float fine = 1.0 - smoothstep(0.004, 0.012, length(fwidth(vPos)));
    base *= 1.0 + (hash(floor(vPos * 160.0)) - 0.5) * 0.09 * fine;

    vec3 irr = vBaked * vBaked * uLmScale;
    vec3 col = base * irr * (1.0 - 0.4 * uMetal);
    float shine = mix(220.0, 8.0, sqrt(rough));
    vec3 f0 = mix(vec3(0.04), base, uMetal);
    float lum = dot(irr, vec3(0.3, 0.6, 0.1));
    for (int i = 0; i < ${HIGHLIGHTS}; i++) {
      vec3 L = uLightPos[i] - vPos;
      float dist2 = dot(L, L);
      vec3 H = normalize(normalize(L) + V);
      float s = pow(max(dot(N, H), 0.0), shine) * (shine + 8.0) / 25.0;
      col += f0 * uLightCol[i] * s * (1.0 - rough) * min(1.0, lum * 2.0) / (1.0 + dist2 * 0.12);
    }
    if (uMetal > 0.3) {
      vec3 R = reflect(-V, N);
      float b = R.y * 1.7 + 0.35 * sin(R.x * 3.1 + 0.6) + 0.35 * sin(R.z * 2.7 + 1.9);
      float w = mix(0.10, 0.7, uRough);
      float env = 0.10 + 1.25 * smoothstep(0.15 - w, 0.15 + w, b) - 0.75 * smoothstep(0.85 - w, 0.85 + w, b) + 0.5 * smoothstep(1.35 - w, 1.35 + w, b);
      col = mix(col, base * irr * env * 1.15, uMetal * 0.72);
    }
    float fres = pow(1.0 - max(dot(N, V), 0.0), 5.0);
    col += irr * fres * (1.0 - rough) * 0.35;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const FLAT = /* glsl */ `
  uniform vec3 uColor; uniform float uK;
  #ifdef HAS_MAP
    uniform sampler2D uMap;
  #endif
  varying vec3 vPos; varying vec3 vNormal; varying vec2 vUv;
  void main() {
    vec3 col = uColor * uK;
    #ifdef HAS_MAP
      col *= texture2D(uMap, vUv).rgb;
    #endif
    float alpha = 1.0;
    #ifdef GLASS
      float fres = pow(1.0 - abs(dot(normalize(vNormal), normalize(cameraPosition - vPos))), 3.0);
      col = mix(uColor * 0.35, vec3(0.75, 0.9, 1.0), fres);
      alpha = 0.08 + 0.45 * fres;
    #endif
    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** The reactor column: rising filaments wound round a white-hot spine. */
const PLASMA = /* glsl */ `
  uniform vec3 uColor; uniform float uTime;
  varying vec3 vPos; varying vec3 vNormal; varying vec2 vUv;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
  float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * n(p); p = p * 2.03 + 7.7; a *= 0.5; } return s; }
  void main() {
    float a = atan(vPos.z, vPos.x);
    vec2 q = vec2(cos(a), sin(a)) * 1.6;
    float twist = vPos.y * 1.35 - uTime * 0.9;
    float body = fbm(vec2(q.x * cos(twist) - q.y * sin(twist), vPos.y * 0.9 - uTime * 1.3) * 1.7);
    float thread = 1.0 - abs(2.0 * fbm(vec2(a * 0.0 + q.x * cos(twist * 1.6) - q.y * sin(twist * 1.6), vPos.y * 1.6 - uTime * 2.1)) - 1.0);
    thread = pow(thread, 9.0);
    float face = abs(dot(normalize(vNormal), normalize(cameraPosition - vPos)));
    float spine = pow(face, 3.5);
    vec3 col = uColor * (0.10 + 1.15 * body * body) * (0.45 + 0.75 * face);
    col += vec3(0.30, 0.85, 1.0) * thread * 1.5;
    col += vec3(0.62, 0.93, 1.0) * spine * smoothstep(0.35, 0.75, body) * 0.75;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function roomMaterial(m: MaterialInfo, lights: RoomLight[], lmScale: number, map: Texture | null): ShaderMaterial {
  const flat = m.type !== 'lit';
  const defines: Record<string, string> = {};
  if (map) defines.HAS_MAP = '';
  if (m.grid) defines.HAS_GRID = '';
  if (m.type === 'glass') defines.GLASS = '';
  const picked = Array.from({ length: HIGHLIGHTS }, (_, i) => lights[Math.floor((i * lights.length) / HIGHLIGHTS)]);
  return new ShaderMaterial({
    defines,
    vertexColors: !flat,
    side: DoubleSide,
    transparent: m.type === 'glass',
    depthWrite: m.type !== 'glass',
    uniforms: {
      uColor: { value: new Color(...m.color) },
      uMap: { value: map },
      // Screens stay readable; bare light strips are allowed to bloom out.
      uK: { value: m.type === 'screen' ? Math.min(m.k ?? 1, 1.5) : m.type === 'emit' ? (m.k ?? 1) * 0.8 : 1 },
      uRough: { value: m.rough ?? 0.5 },
      uMetal: { value: m.metal ?? 0 },
      uLmScale: { value: lmScale },
      uLightPos: { value: picked.map((l) => new Vector3(...(l?.p ?? [0, -99, 0]))) },
      uLightCol: { value: picked.map((l) => new Color(...(l?.c ?? [0, 0, 0])).multiplyScalar(Math.min(1.2, (l?.e ?? 0) / 160))) },
      uLine: { value: new Color(...(m.grid?.line ?? [0, 0, 0])) },
      uCell: { value: new Vector2(...(m.grid?.cell ?? [1, 1])) },
      uWidth: { value: m.grid?.width ?? 0 },
      uFloor: { value: m.grid?.floor ? 1 : 0 },
      ...(m.type === 'plasma' ? { uTime: { value: 0 } } : {}),
    },
    vertexShader: VERT,
    fragmentShader: m.type === 'plasma' ? PLASMA : flat ? FLAT : LIT,
  });
}

/** Soft additive glow around every lamp, one draw call. */
export function halos(lights: RoomLight[], pixelRatio: number): { geometry: BufferGeometry; material: ShaderMaterial } {
  lights = lights.filter((l) => l.h !== 0);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(lights.flatMap((l) => l.p)), 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(lights.flatMap((l) => l.c)), 3));
  geometry.setAttribute('size', new BufferAttribute(new Float32Array(lights.map((l) => Math.min(1.1, 0.25 + l.e / 600))), 1));
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uScale: { value: 620 * pixelRatio } },
    vertexShader: /* glsl */ `
      attribute vec3 tint; attribute float size; uniform float uScale; varying vec3 vTint;
      void main() {
        vTint = tint;
        vec4 mv = viewMatrix * modelMatrix * vec4(position, 1.0);
        gl_PointSize = min(size * uScale / -mv.z, 220.0 );
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vTint;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(vTint * pow(max(1.0 - d, 0.0), 2.5) * 0.22, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  return { geometry, material };
}

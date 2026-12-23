import { AdditiveBlending, Color, DoubleSide, NormalBlending, ShaderMaterial } from 'three';

const NOISE = /* glsl */ `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { return 0.55 * vnoise(p) + 0.3 * vnoise(p * 2.1 + 3.1) + 0.15 * vnoise(p * 4.3 + 7.7); }
`;

/**
 * Cryogenic venting fog: camera-facing puffs that drift out of the flame trench
 * and across the pad, grow, and fade. All motion is computed in the vertex
 * shader from per-instance seeds, so it costs one draw call and no CPU.
 */
export function fogPuffs(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uTintNear: { value: new Color('#dfe8ff') },
      uTintFar: { value: new Color('#8ea2c8') },
      uWarm: { value: new Color('#ffd7a3') },
      uOpacity: { value: 0.5 },
    },
    vertexShader: /* glsl */ `
      attribute vec4 aSeed;   // x: angle, y: speed, z: phase, w: size
      attribute vec3 aOrigin;
      uniform float uTime;
      varying vec2 vUv;
      varying float vLife;
      varying float vSeed;
      varying float vHeight;
      void main() {
        float life = fract(uTime * aSeed.y + aSeed.z);
        vec3 dir = vec3(cos(aSeed.x), 0.0, sin(aSeed.x));
        float travel = life * (5.5 + 6.0 * aSeed.w);
        vec3 p = aOrigin + dir * travel;
        p.y += 0.15 + life * life * (1.4 + aSeed.w);          // slow rise, ground-hugging
        p.x += sin(uTime * 0.31 + aSeed.z * 9.0) * 0.6 * life; // swirl
        float size = (1.1 + aSeed.w * 1.6) * (0.55 + life * 1.6);
        vec4 mv = viewMatrix * vec4(p, 1.0);
        mv.xy += (uv - 0.5) * size * 2.0;                       // billboard in view space
        gl_Position = projectionMatrix * mv;
        vUv = uv;
        vLife = life;
        vSeed = aSeed.z;
        vHeight = p.y;
      }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      uniform float uTime;
      uniform vec3 uTintNear;
      uniform vec3 uTintFar;
      uniform vec3 uWarm;
      uniform float uOpacity;
      varying vec2 vUv;
      varying float vLife;
      varying float vSeed;
      varying float vHeight;
      void main() {
        vec2 c = vUv - 0.5;
        float r = length(c) * 2.0;
        float n = fbm(vUv * 3.2 + vec2(vSeed * 17.0, uTime * 0.08));
        float a = smoothstep(1.0, 0.15, r + (n - 0.5) * 0.55);
        a *= sin(3.14159 * vLife) * uOpacity;
        vec3 col = mix(uTintNear, uTintFar, vLife);
        col = mix(col, uWarm, smoothstep(2.0, 0.0, vHeight) * 0.25);  // floodlit from below
        gl_FragColor = vec4(col * (0.85 + 0.3 * n), a);
        #include <colorspace_fragment>
      }`,
  });
}

/** A low animated fog sheet over the pad: two scrolling noise layers, soft edges. */
export function fogSheet(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { uTime: { value: 0 }, uColor: { value: new Color('#b9c7e6') }, uOpacity: { value: 0.32 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      uniform float uTime; uniform vec3 uColor; uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p) * 2.0;
        float n = fbm(vUv * 6.0 + vec2(uTime * 0.03, uTime * 0.02));
        float m = fbm(vUv * 11.0 - vec2(uTime * 0.05, -uTime * 0.04));
        float a = smoothstep(1.0, 0.25, r) * smoothstep(0.25, 0.75, n * 0.7 + m * 0.5) * uOpacity;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
      }`,
  });
}

/** Soft additive halo for lamps and beacons (a textureless radial glow). */
export function halo(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec4 aHalo;   // rgb colour, a: size
      attribute vec3 aPos;
      attribute vec2 aBlink;  // x: rate (0 = steady), y: phase
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vCol;
      varying float vOn;
      void main() {
        vec4 mv = viewMatrix * vec4(aPos, 1.0);
        mv.xy += (uv - 0.5) * aHalo.a;
        gl_Position = projectionMatrix * mv;
        vUv = uv;
        vCol = aHalo.rgb;
        vOn = aBlink.x > 0.0 ? step(0.0, sin(uTime * aBlink.x + aBlink.y)) * 0.85 + 0.15 : 1.0;
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vCol; varying float vOn;
      void main() {
        float r = length(vUv - 0.5) * 2.0;
        float core = smoothstep(0.22, 0.0, r);
        float glow = pow(max(1.0 - r, 0.0), 2.6);
        gl_FragColor = vec4(vCol * (core * 2.5 + glow * 0.9) * vOn, 1.0);
      }`,
  });
}

/** Volumetric-looking floodlight beam: additive cone, bright at the lamp, fading out and at the edges. */
export function beam(color = new Color('#fff0d6'), strength = 0.14): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    uniforms: { uColor: { value: color }, uStrength: { value: strength } },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main() {
        vUv = uv;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - w.xyz);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uStrength;
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main() {
        float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
        float along = pow(vUv.y, 1.8);  // 1 at the lamp
        gl_FragColor = vec4(uColor * edge * along * uStrength, 1.0);
      }`,
  });
}

/** X-ray hull: dark glass with a cyan Fresnel edge and scanlines, like the videos. */
export function xrayGlass(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uEdge: { value: new Color('#66e6ff') }, uFill: { value: new Color('#06122c') }, uTime: { value: 0 }, uMix: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying float vY;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - w.xyz);
        vY = w.y;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uEdge; uniform vec3 uFill; uniform float uTime; uniform float uMix;
      varying vec3 vN; varying vec3 vV; varying float vY;
      void main() {
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4);
        float scan = smoothstep(0.92, 1.0, sin(vY * 7.0 - uTime * 1.6));
        vec3 col = mix(uFill, uEdge * 1.4, f) + uEdge * 0.25 * scan;
        gl_FragColor = vec4(col, (0.14 + 0.75 * f + 0.15 * scan) * uMix);
        #include <colorspace_fragment>
      }`,
  });
}

/** Rocket exhaust (used once the passenger count unlocks "engines on"). */
export function exhaust(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      uniform float uTime; varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.xz *= 1.0 + (sin(uTime * 31.0 + p.y * 9.0) * 0.04) * (1.0 - uv.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; varying vec2 vUv;
      void main() {
        float along = vUv.y;
        float flick = 0.85 + 0.15 * sin(uTime * 43.0 + vUv.x * 30.0);
        vec3 core = mix(vec3(1.0, 0.5, 0.15), vec3(1.0, 0.95, 0.8), pow(along, 1.5));
        float a = pow(along, 1.4) * flick;
        gl_FragColor = vec4(core * 2.2 * a, a);
      }`,
  });
}

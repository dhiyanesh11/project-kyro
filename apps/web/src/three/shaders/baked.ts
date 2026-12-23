import { Color, ShaderMaterial, type Texture, UniformsLib, UniformsUtils } from 'three';

/**
 * Lightmapped surface: albedo (vertex colour × optional texture) × baked Cycles
 * irradiance. One texture fetch for light; the expensive part ran offline.
 * A cheap Fresnel sheen fakes the glossy reflections the bake leaves out.
 */
const vertex = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
varying vec2 vUv;
varying vec3 vCol;
varying vec3 vN;
varying vec3 vV;
void main() {
  vUv = uv;
  vCol = vec3(1.0);
  #ifdef USE_COLOR
    vCol = color.rgb;
  #endif
  vec4 world = modelMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * normal);
  vV = normalize(cameraPosition - world.xyz);
  vec4 mvPosition = viewMatrix * world;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const fragment = /* glsl */ `
uniform sampler2D uLight;
uniform float uLmMax;
uniform float uExposure;
uniform vec3 uSheen;
uniform float uSheenPower;
#ifdef USE_ALBEDO
  uniform sampler2D uAlbedo;
#endif
#ifdef USE_EMISSIVE
  uniform sampler2D uEmissive;
  uniform vec3 uEmissiveColor;
#endif
varying vec2 vUv;
varying vec3 vCol;
varying vec3 vN;
varying vec3 vV;
#include <common>
#include <fog_pars_fragment>
void main() {
  vec3 albedo = vCol;
  #ifdef USE_ALBEDO
    albedo *= texture2D(uAlbedo, vUv).rgb;
  #endif
  vec3 light = pow(texture2D(uLight, vUv).rgb, vec3(2.2)) * uLmMax;
  vec3 col = albedo * light * uExposure;
  float f = pow(1.0 - max(dot(normalize(vN), normalize(vV)), 0.0), uSheenPower);
  col += uSheen * f * (0.25 + dot(light, vec3(0.3)));
  #ifdef USE_EMISSIVE
    col += uEmissiveColor * texture2D(uEmissive, vUv).r;
  #endif
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export interface BakedOptions {
  lightmap: Texture;
  lmMax: number;
  albedo?: Texture;
  emissive?: Texture;
  emissiveColor?: Color;
  vertexColors?: boolean;
  sheen?: Color;
  sheenPower?: number;
}

export function bakedMaterial(o: BakedOptions): ShaderMaterial {
  const defines: Record<string, string> = {};
  if (o.albedo) defines.USE_ALBEDO = '';
  if (o.emissive) defines.USE_EMISSIVE = '';
  return new ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    defines,
    vertexColors: !!o.vertexColors,
    fog: true,
    uniforms: UniformsUtils.merge([
      UniformsLib.fog,
      {
        uLight: { value: o.lightmap },
        uLmMax: { value: o.lmMax },
        uExposure: { value: 1.0 },
        uAlbedo: { value: o.albedo ?? null },
        uEmissive: { value: o.emissive ?? null },
        uEmissiveColor: { value: o.emissiveColor ?? new Color(0, 0, 0) },
        uSheen: { value: o.sheen ?? new Color(0.06, 0.08, 0.12) },
        uSheenPower: { value: o.sheenPower ?? 5.0 },
      },
    ]),
  });
}

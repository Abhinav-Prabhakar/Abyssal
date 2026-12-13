import * as THREE from 'three';
import type { SharedUniforms } from './contracts';

// Dawn over the Kermadec shelf. All colours are sRGB hex and converted to
// linear working space by THREE.Color.
export const SUN_DIRECTION = new THREE.Vector3(-0.42, 0.19, -0.88).normalize();
export const SUN_ELEVATION_DEG = Math.asin(SUN_DIRECTION.y) * (180 / Math.PI);

export function createSharedUniforms(): SharedUniforms {
  return {
    uTime: { value: 0 },
    uSunDir: { value: SUN_DIRECTION.clone() },
    uSunColor: { value: new THREE.Color('#ffd2a0').multiplyScalar(2.35) },
    uSkyZenith: { value: new THREE.Color('#264863') },
    uSkyHorizon: { value: new THREE.Color('#cfa07c') },
    uWaterDeep: { value: new THREE.Color('#03141c') },
    uWaterShallow: { value: new THREE.Color('#17636a') },
    uWaterAbsorb: { value: new THREE.Vector3(0.09, 0.03, 0.019) },
    uScatter: { value: new THREE.Color('#165763') },
    uFogDensity: { value: 0.017 },
    uCaustic: { value: 1.0 },
    uUnderwater: { value: 0 },
    uCameraDepth: { value: 0 },
    uSubPos: { value: new THREE.Vector3(0, 0, 0) },
    uSubVel: { value: new THREE.Vector3(0, 0, 0) },
    uSubForward: { value: new THREE.Vector3(0, 0, 1) },
    uSubThrottle: { value: 0 },
    uLightPool: { value: null },
    uSeaState: { value: 0.78 },
    uWaveTime: { value: 0 },
  };
}

export const sharedUniforms: SharedUniforms = createSharedUniforms();

/** GLSL functions shared by every water-aware shader: fog, caustics, noise. */
export const WATER_COMMON_GLSL = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uWaterDeep;
  uniform vec3 uWaterShallow;
  uniform vec3 uWaterAbsorb;
  uniform vec3 uScatter;
  uniform float uFogDensity;
  uniform float uCaustic;
  uniform float uTime;
  uniform float uUnderwater;
  uniform float uCameraDepth;
  uniform float uSeaState;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * vnoise(p);
      p = rot * p * 2.03 + 17.1;
      a *= 0.5;
    }
    return v;
  }

  vec3 skyTint(vec3 dir) {
    float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
    return mix(vec3(0.012, 0.028, 0.036), uScatter * 0.55, pow(h, 3.0));
  }

  // Per-channel extinction + depth graded scatter. Shared by every material
  // so silhouettes fade identically. dist in metres.
  vec3 waterFog(vec3 color, float dist, vec3 worldPos) {
    if (uUnderwater < 0.5) return color;
    float d = max(uCameraDepth, 0.0);
    vec3 sigma = uWaterAbsorb * (0.85 + 0.45 * exp(-d / 55.0));
    vec3 trans = exp(-sigma * dist * (0.75 + uFogDensity * 12.0));
    float scatterAmount = 1.0 - exp(-dist * mix(0.006, 0.016, clamp(d / 450.0, 0.0, 1.0)));
    // Keep the far colour close to the clear colour the renderer uses when
    // underwater (see main.ts): a pale scatter turns every distance milky.
    vec3 scatterCol = mix(uScatter * 0.52, uWaterDeep * 0.95, clamp(d / 300.0, 0.0, 1.0));
    // in-scattered sunlight is blue-green, not warm: red is absorbed first
    scatterCol += uScatter * 0.2 * exp(-d / 60.0);
    return color * trans + scatterCol * scatterAmount;
  }

  vec3 caustic(vec2 p, float t) {
    vec2 q = p * 0.52;
    float a = fbm(q + vec2(t * 0.07, t * 0.04));
    float b = fbm(q * 1.7 - vec2(t * 0.05, t * 0.08));
    float c = 1.0 - abs(a - b) * 3.2;
    c = pow(max(c, 0.0), 6.5);
    float d = 1.0 - abs(fbm(q * 0.63 + vec2(-t * 0.03, t * 0.06)) - fbm(q * 2.1 + vec2(t * 0.04)));
    d = pow(max(d, 0.0), 10.0);
    return vec3(max(c, d));
  }

  float causticIntensity(float depth) {
    return exp(-max(depth, 0.0) / 26.0) * uCaustic;
  }
`;

export function makeUnderwaterMaterial(
  vertexShader: string,
  fragmentShader: string,
  uniforms: Record<string, THREE.IUniform>,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    side: THREE.DoubleSide,
  });
}

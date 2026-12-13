precision highp float;

uniform float uTime;
uniform float uFlash;

attribute float aPart;
attribute float aPhase;
attribute vec3 aTint;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vPart;
varying vec3 vTint;
varying float vPhase;

void main() {
  vec3 p = position;
  float t = uTime;

  if (aPart < 0.5) {
    // mantle: a slow jet pulse
    float pulse = sin(t * 0.9 + aPhase);
    p.xz *= 1.0 + pulse * 0.06;
    p.y += sin(t * 0.45 + aPhase) * 0.01;
  } else if (aPart < 1.5) {
    // eight arms: travelling wave, tips lag
    float u = clamp(-p.z / 0.7, 0.0, 1.0);
    p.x += sin(t * 1.5 + aPhase - u * 4.4) * 0.10 * u * u;
    p.y += cos(t * 1.15 + aPhase * 1.2 - u * 3.2) * 0.055 * u * u;
  } else {
    // tail fins: small sculling flap
    p.x += sin(t * 1.1 + aPhase) * 0.03;
  }

  vec4 world = instanceMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vLocal = position;
  vPart = aPart;
  vTint = aTint;
  vPhase = aPhase;
  gl_Position = projectionMatrix * viewMatrix * world;
}

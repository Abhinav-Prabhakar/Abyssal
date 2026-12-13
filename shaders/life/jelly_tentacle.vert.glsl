precision highp float;

uniform float uTime;

attribute vec3 aBase;
attribute float aPhase;
attribute float aJScale;
attribute float aHue;

varying vec3 vWorld;
varying float vT;
varying float vHue;

void main() {
  float t = clamp(uv.y, 0.0, 1.0);
  vT = t;

  vec3 p = position;
  // trailing wave: tip lags the bell, amplitude grows toward the tip
  float wave = sin(uTime * 1.35 + aPhase - t * 4.6);
  p.x += wave * (0.10 + t * 0.45) * t;
  p.z += cos(uTime * 1.06 + aPhase * 1.31 - t * 3.9) * (0.08 + t * 0.34) * t;
  p.xz *= 1.0 + sin(uTime * 1.55 + aPhase) * 0.06 * (1.0 - t);

  vec3 base = aBase;
  base.x += sin(uTime * 0.19 + aPhase) * 0.55;
  base.y += sin(uTime * 0.12 + aPhase * 1.7) * 0.32;
  base.z += cos(uTime * 0.16 + aPhase * 0.9) * 0.48;

  vec3 world = base + p * aJScale;
  vWorld = world;
  vHue = aHue;
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}

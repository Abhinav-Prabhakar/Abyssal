precision highp float;

uniform float uTime;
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
  float wag = sin(t * 0.9 + aPhase);

  if (aPart < 0.5) {
    float tail = clamp(-(p.z + 0.10) / 0.30, 0.0, 1.0);
    p.x += wag * 0.035 * tail * tail;
  } else if (aPart < 1.5) {
    // illicium bends and the lure dangles
    float h = clamp(p.y / 0.34, 0.0, 1.0);
    p.x += sin(t * 0.55 + aPhase) * 0.055 * h;
    p.z += cos(t * 0.43 + aPhase * 1.4) * 0.035 * h;
  } else {
    p.x += sin(t * 0.7 + aPhase) * 0.008;
    p.y += sin(t * 0.8 + aPhase * 1.7) * 0.006;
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

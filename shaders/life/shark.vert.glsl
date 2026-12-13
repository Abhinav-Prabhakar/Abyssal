precision highp float;

uniform float uTime;
attribute float aPhase;
attribute vec3 aTint;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying vec3 vTint;

void main() {
  vec3 p = position;
  float tail = clamp(-p.z / 1.0, 0.0, 1.0);
  float swim = sin(uTime * 2.1 + aPhase - p.z * 3.4);
  p.x += swim * 0.10 * pow(tail, 1.8);
  p.y += sin(uTime * 1.3 + aPhase) * 0.008 * tail;
  vec4 world = instanceMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vLocal = p;
  vTint = aTint;
  gl_Position = projectionMatrix * viewMatrix * world;
}

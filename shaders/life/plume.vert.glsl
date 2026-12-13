precision highp float;

uniform float uTime;
uniform vec3 uSubPos;

attribute float aPhase;
attribute vec3 aTint;
attribute vec3 aCol;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vCol;
varying vec3 vTint;
varying vec3 vLocal;
varying vec2 vUv;

void main() {
  vec3 p = position;
  float h = clamp(uv.y, 0.0, 1.0);
  vec3 base = instanceMatrix[3].xyz;

  // Riftia plumes retract in a wave when the boat's lights come close.
  float d = distance(base, uSubPos);
  float retract = smoothstep(14.0, 3.0, d);
  p.y *= 1.0 - 0.72 * retract;
  p.xz *= 1.0 + retract * 0.22;

  float ph = aPhase + base.x * 0.17 + base.z * 0.11;
  float sway = sin(uTime * 0.8 + ph + h * 3.0) * 0.08;
  p.x += sway * h * h;
  p.z += cos(uTime * 0.63 + ph * 1.4) * 0.06 * h * h;

  vec2 away = normalize(base.xz - uSubPos.xz + vec2(0.001, 0.0));
  p.xz += away * retract * 0.22 * h;

  vec4 world = instanceMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vCol = aCol;
  vTint = aTint;
  vLocal = position;
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * world;
}

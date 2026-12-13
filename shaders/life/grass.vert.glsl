precision highp float;

uniform float uTime;

attribute float aPhase;
attribute float aHeight;
attribute vec3 aTint;
attribute vec3 aCol;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vCol;
varying vec3 vTint;
varying vec2 vUv;

void main() {
  vec4 world = instanceMatrix * vec4(position, 1.0);
  vec3 origin = instanceMatrix[3].xyz;
  float h = clamp(position.y / max(aHeight, 0.001), 0.0, 1.0);
  float ph = aPhase + origin.x * 0.13 + origin.z * 0.09;
  float bend = sin(uTime * 0.9 + ph) * 0.16 + sin(uTime * 1.7 + ph * 2.2) * 0.05;
  world.x += bend * h * h;
  world.z += cos(uTime * 0.7 + ph * 1.3) * 0.11 * h * h;
  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vCol = aCol;
  vTint = aTint;
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * world;
}

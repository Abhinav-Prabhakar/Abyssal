precision highp float;

uniform float uTime;

attribute float aPhase;
attribute float aPart;
attribute vec3 aTint;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying vec3 vTint;
varying float vPart;
varying float vTail;

void main() {
  vec3 p = position;
  float tail = clamp((7.2 - p.z) / 14.2, 0.0, 1.0);
  float wave = sin(uTime * 0.62 + aPhase - p.z * 0.30);

  // slow lateral undulation through the peduncle
  p.x += wave * pow(tail, 2.0) * 0.42;
  // vertical fluke stroke, much heavier and slower than a fish
  float stroke = sin(uTime * 0.66 + aPhase - p.z * 0.38 + 0.55);
  p.y += stroke * pow(tail, 3.0) * 0.34;
  if (aPart > 2.5 && aPart < 3.5) {
    p.y += stroke * 0.72;
  }
  // pectoral fins scull with a lag
  if (aPart > 0.5 && aPart < 2.5) {
    float fin = sin(uTime * 0.31 + aPhase + abs(p.x) * 0.11);
    p.y += fin * 0.075 * clamp(abs(p.x) / 3.2, 0.0, 1.0);
    p.z += fin * 0.05;
  }
  // head lifts a touch when the fluke drives
  p.y += stroke * 0.055 * smoothstep(4.0, 7.2, p.z);

  vec4 world = instanceMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vLocal = p;
  vTint = aTint;
  vPart = aPart;
  vTail = tail;
  gl_Position = projectionMatrix * viewMatrix * world;
}

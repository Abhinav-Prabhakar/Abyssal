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

void main() {
  vec3 p = position;
  float t = uTime;
  float ph = aPhase;

  if (aPart > 0.5 && aPart < 1.5) {
    // legs: alternating scuttle
    float side = sign(p.x + 0.0001);
    p.y += sin(t * 5.0 + ph + p.z * 18.0 + side) * 0.006;
    p.z += sin(t * 5.0 + ph + p.z * 18.0) * 0.006;
  } else if (aPart > 1.5) {
    // claws: slow feeding motion
    p.y += sin(t * 1.2 + ph + 1.7) * 0.008;
    p.z += cos(t * 0.9 + ph) * 0.006;
  }
  p.y += sin(t * 2.1 + ph) * 0.003;

  vec4 world = instanceMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vLocal = position;
  vPart = aPart;
  vTint = aTint;
  gl_Position = projectionMatrix * viewMatrix * world;
}

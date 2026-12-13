precision highp float;

uniform float uTime;
attribute float aPart;
attribute vec3 aTint;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vPart;
varying vec3 vTint;

void main() {
  vec3 p = position;
  float t = uTime;

  if (aPart < 0.5) {
    // mantle: soft respiratory pulse
    float pulse = sin(t * 0.7);
    p.xz *= 1.0 + pulse * 0.05;
    p.y += sin(t * 0.4) * 0.012;
  } else if (aPart < 1.5) {
    // arms: eight curling ribbons
    float u = clamp(-p.y / 0.22, 0.0, 1.0);
    p.x += sin(t * 1.05 - u * 5.0) * 0.035 * u * u;
    p.z += cos(t * 0.9 - u * 3.7) * 0.03 * u * u;
  } else {
    // dumbo ears: the signature flap
    float side = sign(p.x + 0.0001);
    float w = clamp(abs(p.x) / 0.16, 0.0, 1.0);
    float flap = sin(t * 1.25);
    p.y += flap * 0.05 * w;
    p.z += flap * 0.035 * w * side;
    p.x += side * flap * 0.012 * w;
  }

  vec4 world = instanceMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vLocal = position;
  vPart = aPart;
  vTint = aTint;
  gl_Position = projectionMatrix * viewMatrix * world;
}

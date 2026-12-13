precision highp float;

uniform float uTime;
attribute float aPart;
attribute float aPhase;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vPart;

void main() {
  vec3 p = position;
  float t = uTime;
  float ph = aPhase;

  if (aPart > 0.5 && aPart < 2.5) {
    // front flippers: a slow, powerful downstroke
    float side = aPart < 1.5 ? -1.0 : 1.0;
    float w = clamp(abs(p.x) / 0.95, 0.0, 1.0);
    float flap = sin(t * 0.78 + ph);
    p.y += flap * 0.34 * w;
    p.z += sin(t * 0.78 + ph + 1.35) * 0.16 * w * side;
    p.x += flap * 0.05 * w;
  } else if (aPart > 2.5 && aPart < 4.5) {
    // rear paddles, smaller and lagging
    float side = aPart < 3.5 ? -1.0 : 1.0;
    float w = clamp(abs(p.x) / 0.55, 0.0, 1.0);
    p.y += sin(t * 0.62 + ph - 1.1) * 0.12 * w;
    p.z += sin(t * 0.62 + ph + 0.4) * 0.10 * w * side;
  } else if (aPart > 4.5) {
    // head/neck: looks around slowly
    p.x += sin(t * 0.23 + ph) * 0.035;
    p.z += sin(t * 0.31 + ph * 1.7) * 0.028;
  }

  p.y += sin(t * 0.55 + ph) * 0.018;
  vec4 world = instanceMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vLocal = p;
  vPart = aPart;
  gl_Position = projectionMatrix * viewMatrix * world;
}

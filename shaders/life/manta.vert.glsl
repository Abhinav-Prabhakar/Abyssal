precision highp float;

uniform float uTime;
uniform float uPhase;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;

void main() {
  vec3 p = position;
  float t = uTime;
  float span = clamp(abs(p.x) / 2.6, 0.0, 1.0);
  float flap = sin(t * 0.62 + uPhase);
  // wing flex grows toward the tips, with a lag along the chord
  p.y += flap * 0.42 * pow(span, 1.55) * (0.7 + 0.3 * sin(t * 0.62 + uPhase - p.z * 0.5));
  p.z += flap * 0.07 * span * (p.z * 0.25);
  // cephalic horns steer gently
  if (abs(p.z) > 1.0) {
    p.y += sin(t * 0.44 + uPhase) * 0.025;
  }
  vec4 world = modelMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vLocal = p;
  gl_Position = projectionMatrix * viewMatrix * world;
}

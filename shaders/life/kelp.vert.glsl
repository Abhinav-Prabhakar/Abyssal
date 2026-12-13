precision highp float;

// Giant kelp / bull kelp. Geometry is a whole clump: stipe, gas bladders and
// 8 leaf ribbons. One instance is one stalk. Sway is applied in world space so
// all fronds lean with the same current, with per-stalk phase and height.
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
varying float vHeight;

void main() {
  vec4 world = instanceMatrix * vec4(position, 1.0);
  vec3 origin = instanceMatrix[3].xyz;
  float h = clamp(position.y / max(aHeight, 0.001), 0.0, 1.0);

  // two-frequency current, plus a slow cross-current. Height squared so the
  // holdfast is rigid and the canopy travels.
  float t = uTime;
  float ph = aPhase + dot(origin.xz, vec2(0.071, 0.047));
  vec2 current = normalize(vec2(0.82, 0.34));
  float a1 = sin(t * 0.27 + ph) + 0.42 * sin(t * 0.105 + ph * 1.7);
  float a2 = cos(t * 0.205 + ph * 0.8) + 0.38 * sin(t * 0.068 + ph * 2.1);
  vec2 sway = current * a1 * 0.70 + vec2(-current.y, current.x) * a2 * 0.38;
  float amp = pow(h, 1.72) * 2.5;
  world.xz += sway * amp;
  world.y -= dot(sway, sway) * amp * 0.045;

  // fine blade flutter, strongest at the tip
  world.x += sin(t * 1.05 + ph * 3.1 + position.y * 0.8) * 0.055 * h;
  world.z += cos(t * 0.91 + ph * 2.6 + position.y * 0.7) * 0.045 * h;

  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vCol = aCol;
  vTint = aTint;
  vUv = uv;
  vHeight = h;

  gl_Position = projectionMatrix * viewMatrix * world;
}

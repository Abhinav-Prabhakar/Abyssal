precision highp float;

uniform vec3 uColor;
uniform float uGlow;

varying vec3 vWorld;
varying float vAlpha;
varying float vSeed;

void main() {
  vec2 q = gl_PointCoord - 0.5;
  float d = length(q);
  float sprite = smoothstep(0.5, 0.06, d);
  if (sprite < 0.01) discard;

  // tiny irregular flake: not every particle is a perfect disc
  float flake = 0.7 + 0.5 * fract(sin(vSeed * 71.7) * 4137.1 + dot(q, q) * 3.0);
  vec3 col = uColor * (0.55 + 0.65 * sprite) * flake;
  col += vec3(0.35, 0.55, 0.55) * pow(sprite, 4.0) * uGlow;

  float fogT = 1.0 - exp(-length(cameraPosition - vWorld) * 0.026);
  vec3 fogged = finishLife(col, vWorld);
  float alpha = sprite * vAlpha * (1.0 - fogT * 0.72);
  gl_FragColor = vec4(fogged, alpha);
}

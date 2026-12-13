precision highp float;

uniform vec3 uColor;
uniform vec3 uCore;
uniform float uGlow;

varying vec3 vWorld;
varying float vAlpha;
varying float vPhase;
varying float vSeed;

void main() {
  vec2 q = gl_PointCoord - 0.5;
  float d = length(q);
  float core = smoothstep(0.18, 0.0, d);
  float halo = smoothstep(0.5, 0.1, d) * 0.55;
  if (halo < 0.01) discard;

  // lanternfish photophores sit as pairs; slight vertical elongation
  vec2 qq = vec2(q.x * 1.15, q.y * 1.8);
  float pair = smoothstep(0.16, 0.02, length(qq - vec2(0.0, 0.10)))
             + smoothstep(0.16, 0.02, length(qq + vec2(0.0, 0.10)));

  vec3 col = uColor * (halo + core * uGlow) + uCore * core * (0.5 + 0.5 * pair);
  col *= 0.7 + 0.6 * fract(sin(vSeed * 57.3 + vPhase) * 715.7);
  vec3 fogged = finishLife(col, vWorld);
  float dist = length(cameraPosition - vWorld);
  float alpha = (halo + core) * vAlpha * (1.0 - smoothstep(70.0, 160.0, dist));
  gl_FragColor = vec4(fogged, alpha);
}

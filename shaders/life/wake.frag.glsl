precision highp float;

varying vec3 vWorld;
varying float vAlpha;
varying float vSeed;

void main() {
  if (vAlpha < 0.002) discard;
  vec2 q = gl_PointCoord - 0.5;
  float d = length(q);
  float core = smoothstep(0.16, 0.0, d);
  float halo = smoothstep(0.5, 0.04, d);
  if (halo < 0.01) discard;

  vec3 bio = vec3(0.24, 0.95, 0.70);
  vec3 col = bio * halo * 1.5 + vec3(0.55, 1.0, 0.85) * core * 2.2;
  // a few sparks burn blue
  col = mix(col, vec3(0.25, 0.55, 1.0), step(0.87, fract(vSeed * 31.7)) * 0.55);
  col *= 0.8 + 0.4 * fract(vSeed * 91.3);

  vec3 fogged = finishLife(col, vWorld);
  float dist = length(cameraPosition - vWorld);
  gl_FragColor = vec4(fogged, halo * vAlpha * (1.0 - smoothstep(45.0, 90.0, dist)));
}

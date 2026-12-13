precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vCol;
varying vec3 vTint;
varying vec2 vUv;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  // grass blades are seen at grazing angles: bias toward the vertical normal
  N = normalize(mix(N, vec3(0.0, 1.0, 0.0), 0.35));
  vec3 albedo = vCol * vTint;
  albedo *= 0.8 + 0.4 * vnoise(vec2(vUv.y * 22.0, vUv.x * 4.0));

  float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
  if (edge < 0.35) discard;

  float sunV = lifeSunVis(depth);
  vec3 ambient = lifeAmbient(N, depth);
  float wrap = max((dot(N, uSunDir) + 0.6) / 1.6, 0.0);
  vec3 col = albedo * (ambient * 1.15 + uSunColor * sunV * wrap * 0.65);
  col += albedo * lifeTransmission(N, V, uSunDir, depth, vec3(0.62, 0.78, 0.3)) * 1.1;
  vec3 spec;
  float lamp = lifeSubLamp(vWorld, N, spec);
  col += albedo * lamp * 1.2;
  col += albedo * lifeCaustic(vWorld, N, depth, 0.7);
  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}

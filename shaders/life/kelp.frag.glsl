precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vCol;
varying vec3 vTint;
varying vec2 vUv;
varying float vHeight;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);
  float dist = length(cameraPosition - vWorld);

  vec3 albedo = vCol * vTint;
  albedo *= 0.82 + 0.30 * vnoise(vUv * vec2(9.0, 31.0));

  // serrated / torn frond edge. Geometry already tapers; this only nibbles.
  float edge = smoothstep(0.0, 0.13, vUv.x) * smoothstep(1.0, 0.87, vUv.x);
  float nibble = vnoise(vec2(vUv.y * 46.0, vUv.x * 7.0 + 3.7));
  if (edge < 0.42 && nibble > 0.62) discard;

  float sunV = lifeSunVis(depth);
  float ndl = dot(N, uSunDir);
  float wrap = max((ndl + 0.5) / 1.5, 0.0);
  vec3 ambient = lifeAmbient(N, depth);
  vec3 sun = uSunColor * sunV * wrap * 0.42;

  vec3 col = albedo * (ambient * 1.10 + sun);
  col += albedo * lifeTransmission(N, V, uSunDir, depth, vec3(0.42, 0.55, 0.18)) * 0.34;

  // wet rim on the stipe / bladder catches the last light
  float ndv = max(dot(N, V), 0.0);
  col += uSunColor * pow(1.0 - ndv, 4.0) * sunV * 0.10;
  col += albedo * vec3(0.045, 0.07, 0.035) * (1.0 - vHeight);

  vec3 spec;
  float lamp = lifeSubLamp(vWorld, N, spec);
  col += albedo * lamp * vec3(1.0, 0.92, 0.78) * 1.15;
  col += spec * uSunColor * 0.16;

  // a whisper of shallow-water caustics on the highest fronds
  col += albedo * lifeCaustic(vWorld, N, depth, 0.10);

  // thinning at distance keeps the canopy from becoming a wall of aliasing
  float fade = smoothstep(220.0, 150.0, dist) * 0.25 + 0.75;
  col *= fade;

  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}

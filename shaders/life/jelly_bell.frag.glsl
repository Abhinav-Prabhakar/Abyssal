precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vRim;
varying float vHue;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);
  float ndv = max(dot(N, V), 0.0);

  vec3 flesh = mix(vec3(0.52, 0.58, 0.62), vec3(0.72, 0.60, 0.62), vHue);
  vec3 col = flesh * (lifeAmbient(N, depth) * 1.6 + uSunColor * lifeSunVis(depth) * 0.2);
  col += flesh * pow(1.0 - ndv, 2.5) * 0.55;
  col += vec3(0.18, 0.26, 0.28) * vRim * 0.4;

  // four radial canals and a faint gut
  float a = atan(vLocal.z, vLocal.x);
  float canals = pow(abs(cos(a * 2.0)), 24.0) * vRim;
  col += vec3(0.30, 0.34, 0.32) * canals * 0.4;
  float gut = smoothstep(0.05, 0.0, length(vLocal.xz)) * 0.5;
  col += vec3(0.42, 0.32, 0.26) * gut;

  vec3 lampSpec;
  float lamp = lifeSubLamp(vWorld, N, lampSpec);
  col += flesh * lamp * 1.5;

  float alpha = 0.18 + 0.46 * pow(1.0 - ndv, 1.6) + 0.12 * vRim;
  alpha = clamp(alpha, 0.0, 0.78);

  gl_FragColor = vec4(finishLife(col, vWorld), alpha);
}

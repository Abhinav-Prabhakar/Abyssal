precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vPart;
varying vec3 vTint;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  vec3 albedo = mix(vec3(0.36, 0.12, 0.07), vec3(0.55, 0.28, 0.14), vTint.r);
  albedo *= 0.72 + 0.5 * vnoise(vLocal.xz * 42.0 + vLocal.y * 31.0);
  // pale underside / joints
  albedo = mix(albedo, vec3(0.55, 0.42, 0.30), smoothstep(0.2, -0.4, N.y) * 0.35);
  if (vPart > 0.5) {
    albedo *= 0.82;
    albedo = mix(albedo, vec3(0.62, 0.36, 0.18), smoothstep(0.6, 0.9, vnoise(vLocal.xy * 60.0)));
  }

  float sunV = lifeSunVis(depth);
  vec3 col = albedo * (lifeAmbient(N, depth) * 1.15 + uSunColor * sunV * 0.1);
  vec3 spec;
  float lamp = lifeSubLamp(vWorld, N, spec);
  col += albedo * lamp * 1.5 + spec * 0.3;
  col += albedo * lifeCaustic(vWorld, N, depth, 0.18);
  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}

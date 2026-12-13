precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying vec3 vTint;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  vec3 back = mix(vec3(0.18, 0.16, 0.115), vTint * 0.22, 0.4);
  vec3 belly = vec3(0.64, 0.62, 0.54);
  float down = smoothstep(0.2, -0.42, N.y);
  vec3 albedo = mix(back, belly, down);

  // leopard shark rosettes: dark clusters with a lighter centre
  vec2 sp = vLocal.xz * 11.0;
  float n = vnoise(sp + 3.2);
  float rosette = smoothstep(0.55, 0.66, n) * smoothstep(0.85, 0.70, n + 0.08);
  float spot = smoothstep(0.70, 0.78, vnoise(sp * 2.3 + 7.0));
  albedo = mix(albedo, vec3(0.075, 0.07, 0.055), (rosette * 0.6 + spot * 0.4) * (1.0 - down * 0.5));

  // gill slits and snout
  float gill = smoothstep(0.012, 0.0, abs(vLocal.z + 0.28)) * smoothstep(0.11, 0.02, abs(vLocal.y));
  albedo *= 1.0 - gill * 0.4;
  albedo = mix(albedo, vec3(0.07), smoothstep(0.36, 0.46, vLocal.z) * 0.4);

  float sunV = lifeSunVis(depth);
  vec3 ambient = lifeAmbient(N, depth);
  float wrap = max((dot(N, uSunDir) + 0.4) / 1.4, 0.0);
  vec3 col = albedo * (ambient * 1.25 + uSunColor * sunV * wrap * 0.65);
  col += albedo * lifeCaustic(vWorld, N, depth, 0.55);
  vec3 spec;
  float lamp = lifeSubLamp(vWorld, N, spec);
  col += albedo * lamp * 1.35 + spec * 0.2;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  col += uScatter * fres * 0.22;
  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}

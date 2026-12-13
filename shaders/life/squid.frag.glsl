precision highp float;

uniform float uFlash;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vPart;
varying vec3 vTint;
varying float vPhase;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  vec3 skin = mix(vec3(0.32, 0.11, 0.075), vTint * 0.55, 0.6);
  vec3 pale = vec3(0.55, 0.46, 0.38);
  float down = smoothstep(0.15, -0.5, N.y);
  vec3 albedo = mix(skin, pale, down * 0.65);

  // chromatophores: a slow colour wave and sudden defensive flashing
  float wave = sin(vLocal.z * 16.0 - uTime * 2.2 + vPhase * 6.0);
  float mottle = smoothstep(0.55, 0.85, vnoise(vLocal.xy * 16.0 + vLocal.z * 9.0));
  albedo = mix(albedo, vec3(0.62, 0.20, 0.13), mottle * (0.4 + 0.3 * wave));
  float flash = uFlash * (0.55 + 0.45 * sin(uTime * 7.0 + vPhase * 12.0));
  albedo += vec3(0.75, 0.72, 0.62) * flash * 0.8;

  // huge eye on each side of the mantle
  vec2 ep = vec2(abs(vLocal.x), vLocal.y) - vec2(0.075, 0.015);
  float eye = smoothstep(0.035, 0.018, length(ep)) * smoothstep(-0.4, -0.15, vLocal.z);
  albedo = mix(albedo, vec3(0.015, 0.012, 0.01), eye);
  float gold = smoothstep(0.042, 0.030, length(ep)) * (1.0 - smoothstep(0.024, 0.016, length(ep)));
  albedo += vec3(0.55, 0.40, 0.14) * gold * 0.8;

  float sunV = lifeSunVis(depth);
  vec3 ambient = lifeAmbient(N, depth);
  float wrap = max((dot(N, uSunDir) + 0.4) / 1.4, 0.0);
  vec3 col = albedo * (ambient * 1.35 + uSunColor * sunV * wrap * 0.5);
  vec3 spec;
  float lamp = lifeSubLamp(vWorld, N, spec);
  col += albedo * lamp * 1.5 + spec * 0.35;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.8);
  col += uScatter * fres * 0.25;
  col += albedo * lifeThinFilm(N, V, vTint, 0.15);
  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}

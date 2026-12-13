precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vTint;
varying vec3 vLocal;
varying float vTail;
varying float vPhase;

void main() {
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  // countershading: dark blue-green back, bright silver belly
  vec3 back = mix(vec3(0.035, 0.075, 0.095), vTint * 0.42, 0.55);
  vec3 belly = vec3(0.62, 0.68, 0.70) * (0.75 + 0.35 * vTint.g);
  float upness = smoothstep(-0.55, 0.55, N.y);
  vec3 albedo = mix(belly, back, upness);
  albedo *= 0.86 + 0.22 * vnoise(vec2(vLocal.z * 34.0, vLocal.x * 20.0 + vPhase));

  // thin-film flash on the flanks, strongest when looking along the body
  float flank = smoothstep(0.25, 0.95, 1.0 - abs(N.y));
  vec3 sheen = lifeThinFilm(N, V, vTint, 0.42 * flank);
  albedo += sheen * vec3(0.45, 0.65, 0.75);

  // eye: tiny dark disc with a wet catchlight
  vec2 ep = vec2(abs(vLocal.x), vLocal.y) - vec2(0.052, 0.026);
  float eye = smoothstep(0.024, 0.012, length(ep)) * smoothstep(0.20, 0.30, vLocal.z);
  albedo = mix(albedo, vec3(0.006, 0.008, 0.009), eye);
  float glint = smoothstep(0.010, 0.002, length(ep - vec2(-0.006, 0.008))) * eye;
  albedo += vec3(0.55, 0.7, 0.75) * glint;

  // faint gill line
  float gill = smoothstep(0.020, 0.0, abs(vLocal.z - 0.23)) * 0.3;
  albedo *= 1.0 - gill;

  float sunV = lifeSunVis(depth);
  vec3 ambient = lifeAmbient(N, depth);
  float wrap = max((dot(N, uSunDir) + 0.4) / 1.4, 0.0);
  vec3 col = albedo * (ambient * 1.15 + uSunColor * sunV * wrap * 0.62);

  // metallic glint from the surface light
  vec3 H = normalize(V + uSunDir);
  float spec = pow(max(dot(N, H), 0.0), 60.0);
  col += uSunColor * spec * sunV * 0.55 * flank;

  // fresnel rim reads a school at 50 m as a single silver body
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  col += uScatter * fres * 0.45;
  col += lifeThinFilm(N, V, vTint, 0.18) * fres * 0.4;

  vec3 lampSpec;
  float lamp = lifeSubLamp(vWorld, N, lampSpec);
  col += albedo * lamp * vec3(1.0, 0.9, 0.72) * 1.5;
  col += lampSpec * 0.55;

  col += albedo * lifeCaustic(vWorld, N, depth, 0.28);

  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}

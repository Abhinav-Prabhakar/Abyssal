// -----------------------------------------------------------------------------
// ABYSSAL life shading — shared helpers.
// Included AFTER WATER_COMMON_GLSL, which provides uTime, uSunDir, uSunColor,
// uWaterDeep, uWaterShallow, uWaterAbsorb, uScatter, uFogDensity, uCaustic,
// uUnderwater, uCameraDepth, uSeaState, waterFog(), caustic(), fbm(), etc.
// -----------------------------------------------------------------------------

uniform vec3 uSubPos;
uniform vec3 uSubVel;
uniform vec3 uSubForward;
uniform float uSubThrottle;
uniform float uLifeFlood; // 0..1, driven from the floodlight state

float lifeSat(float x) { return clamp(x, 0.0, 1.0); }

// How much of the surface sun survives at this depth (red is gone first in
// the real world; this scalar drives the green/blue transmitted key).
float lifeSunVis(float depth) {
  return exp(-max(depth, 0.0) / 52.0);
}

// Cold-depth-graded hemispheric fill. No neutral white anywhere below water.
vec3 lifeAmbient(vec3 N, float depth) {
  vec3 deep = uWaterDeep * (1.55 + 0.55 * exp(-depth / 85.0));
  vec3 shallow = uScatter * (0.72 + 0.5 * exp(-depth / 45.0));
  vec3 c = mix(deep, shallow, exp(-depth / 62.0));
  float hemi = 0.55 + 0.45 * clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
  return c * hemi;
}

// Analytic stand-in for the two forward floodlights. The engine exposes the
// real spot lights; this is the light they cast on life, not a new light.
// Returns diffuse irradiance; writes a specular lobe for wet surfaces.
float lifeSubLamp(vec3 wp, vec3 N, out vec3 spec) {
  vec3 rel = wp - uSubPos;
  float d = length(rel);
  vec3 V = normalize(cameraPosition - wp);
  if (d < 0.002) {
    spec = vec3(0.0);
    return 0.0;
  }
  vec3 L = rel / d;
  vec3 F = normalize(uSubForward);
  float fwd = dot(L, F);
  float cone = smoothstep(0.28, 0.86, fwd);
  // Four forward floods on the boat reach roughly 60 m; the analytic term is
  // deliberately long-legged so a whale pass at 30 m still reads.
  float fall = smoothstep(120.0, 2.0, d) / (1.0 + d * d * 0.0045);
  float ndl = clamp(dot(N, -L), 0.0, 1.0) * 0.8 + 0.2;
  float sp = pow(max(dot(reflect(L, N), V), 0.0), 26.0);
  spec = vec3(sp) * cone * fall;
  return cone * fall * ndl * uLifeFlood * 3.4;
}

// Caustic light on upward faces. Deliberately capped below 52 m: below that
// only the boat's lamps and bioluminescence exist.
vec3 lifeCaustic(vec3 wp, vec3 N, float depth, float strength) {
  if (depth > 52.0) return vec3(0.0);
  vec3 c = caustic(wp.xz * 1.22, uTime);
  float mask = clamp(N.y * 0.85 + 0.15, 0.0, 1.0);
  return uSunColor * c * mask * causticIntensity(depth) * strength;
}

// Thin-film iridescence for sardine flanks and squid skin.
vec3 lifeThinFilm(vec3 N, vec3 V, vec3 seed, float amount) {
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float f = pow(1.0 - ndv, 2.4);
  vec3 film = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + ndv * 1.7 + seed.r * 0.37));
  return film * f * amount;
}

vec3 finishLife(vec3 col, vec3 wp) {
  return waterFog(col, length(cameraPosition - wp), wp);
}

// Kelp / blade translucency: looking toward the sun through a thin sheet.
vec3 lifeTransmission(vec3 N, vec3 V, vec3 sunDir, float depth, vec3 tint) {
  float back = pow(max(dot(-V, sunDir), 0.0), 2.4);
  float through = 0.35 + 0.65 * abs(dot(N, V));
  return tint * back * through * lifeSunVis(depth);
}

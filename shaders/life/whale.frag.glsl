precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying vec3 vTint;
varying float vPart;
varying float vTail;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  // countershading: slate dorsal, bone-white ventral, mottled boundary
  float mottle = vnoise(vec2(vLocal.z * 1.7 + vLocal.x * 0.9, vLocal.y * 3.4)) * 0.5
              + vnoise(vec2(vLocal.z * 6.0, vLocal.x * 2.2 + 9.0)) * 0.5;
  float bellyLine = -0.08 + mottle * 0.16;
  float down = smoothstep(0.18, -0.42, N.y) * smoothstep(bellyLine - 0.1, bellyLine + 0.28, vLocal.y);
  vec3 dorsal = vec3(0.055, 0.075, 0.085) * vTint;
  vec3 ventral = vec3(0.62, 0.63, 0.585) * (0.72 + 0.38 * vTint.g);
  vec3 albedo = mix(dorsal, ventral, down);

  // throat pleats on the ventral surface
  float throat = smoothstep(2.0, 5.4, vLocal.z) * down;
  float pleat = smoothstep(0.68, 0.98, sin(vLocal.x * 46.0 + vLocal.z * 4.0) * 0.5 + 0.5);
  albedo *= 1.0 - throat * pleat * 0.28;

  // barnacles: pale clusters high on the head and trailing edge
  float barnacleMask = smoothstep(1.2, 3.0, vLocal.z) * 0.55
                     + smoothstep(0.2, 1.0, vTail) * 0.65
                     + smoothstep(0.5, 0.95, N.y) * 0.3;
  float barn = smoothstep(0.80, 0.90, vnoise(vec2(vLocal.z * 11.0, vLocal.x * 13.0 + vLocal.y * 3.0)));
  barn *= clamp(barnacleMask, 0.0, 1.0);
  albedo = mix(albedo, vec3(0.52, 0.52, 0.46), barn * 0.7);

  // old white scars, thin and irregular
  float scar = smoothstep(0.90, 0.98, vnoise(vec2(vLocal.z * 2.6, vLocal.x * 0.8 + 21.0)));
  albedo = mix(albedo, vec3(0.55, 0.56, 0.52), scar * 0.35);

  // pectoral fin leading edge is lighter and knobbly
  if (vPart > 0.5 && vPart < 2.5) {
    float edge = smoothstep(2.4, 3.4, abs(vLocal.x));
    albedo = mix(albedo, vec3(0.60, 0.60, 0.56), edge * 0.45);
    albedo += vec3(0.10) * step(0.76, vnoise(vec2(vLocal.z * 16.0, vLocal.x * 16.0))) * edge;
  }

  float sunV = lifeSunVis(depth);
  vec3 ambient = lifeAmbient(N, depth);
  float wrap = max((dot(N, uSunDir) + 0.3) / 1.3, 0.0);
  vec3 col = albedo * (ambient * 1.4 + uSunColor * sunV * wrap * 0.8);

  // wet hide: broad, soft specular rather than sharp plastic
  vec3 H = normalize(V + uSunDir);
  float sheen = pow(max(dot(N, H), 0.0), 26.0) * 0.28;
  col += uSunColor * sheen * sunV;

  vec3 lampSpec;
  float lamp = lifeSubLamp(vWorld, N, lampSpec);
  col += albedo * lamp * vec3(1.0, 0.9, 0.74) * 1.9;

  // bioluminescent motes drifting past catch the skin
  float mote = step(0.996, vnoise(vec2(vLocal.z * 3.1, vLocal.x * 2.7 + uTime * 0.2)));
  col += vec3(0.15, 0.45, 0.34) * mote * 0.25;

  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.2);
  col += uScatter * fres * 0.22;

  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}

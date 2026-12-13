precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vPart;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  vec3 shell = vec3(0.16, 0.19, 0.115);
  vec3 skin = vec3(0.36, 0.36, 0.25);
  vec3 belly = vec3(0.62, 0.58, 0.42);
  vec3 albedo = skin;

  if (vPart < 0.5) {
    // keratin scutes: irregular polygons in shell space
    vec2 sp = vLocal.xz * 7.0;
    float plate = smoothstep(0.44, 0.5, abs(fract(sp.x) - 0.5) + abs(fract(sp.y) - 0.5));
    float grain = vnoise(vLocal.xz * 24.0);
    albedo = mix(shell, shell * 1.8 + vec3(0.05, 0.04, 0.01), plate * 0.45);
    albedo *= 0.75 + 0.4 * grain;
    albedo = mix(albedo, vec3(0.30, 0.26, 0.15), smoothstep(0.4, 0.8, vnoise(vLocal.xz * 3.1)) * 0.35);
  } else {
    albedo = mix(skin, belly, smoothstep(0.1, -0.5, N.y) * 0.6);
    albedo *= 0.8 + 0.3 * vnoise(vLocal.xy * 20.0 + vLocal.z * 4.0);
    if (vPart > 4.5) {
      // head: eye and beak
      vec2 ep = vec2(abs(vLocal.x), vLocal.y) - vec2(0.055, 0.02);
      float eye = smoothstep(0.022, 0.010, length(ep)) * smoothstep(0.10, 0.18, vLocal.z);
      albedo = mix(albedo, vec3(0.008), eye);
      albedo = mix(albedo, vec3(0.48, 0.46, 0.36), smoothstep(0.24, 0.30, vLocal.z) * 0.5);
    }
  }

  float sunV = lifeSunVis(depth);
  vec3 ambient = lifeAmbient(N, depth);
  float wrap = max((dot(N, uSunDir) + 0.4) / 1.4, 0.0);
  vec3 col = albedo * (ambient * 1.25 + uSunColor * sunV * wrap * 0.7);
  col += albedo * lifeCaustic(vWorld, N, depth, 0.85);
  vec3 spec;
  float lamp = lifeSubLamp(vWorld, N, spec);
  col += albedo * lamp * 1.25 + spec * 0.2;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  col += uScatter * fres * 0.2;
  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}

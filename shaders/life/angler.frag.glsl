precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vPart;
varying vec3 vTint;
varying float vPhase;

void main() {
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  vec3 albedo = vec3(0.075, 0.055, 0.038) * vTint;
  albedo *= 0.7 + 0.55 * vnoise(vLocal.xz * 26.0 + vLocal.y * 12.0);
  albedo = mix(albedo, vec3(0.16, 0.12, 0.08), smoothstep(0.2, -0.4, N.y) * 0.45);

  // jaw line / gape
  float jaw = smoothstep(0.012, 0.0, abs(vLocal.y + 0.025)) * smoothstep(0.10, 0.22, vLocal.z);
  albedo *= 1.0 - jaw * 0.6;

  float sunV = lifeSunVis(depth);
  vec3 col = albedo * (lifeAmbient(N, depth) * 1.2 + uSunColor * sunV * 0.15);
  vec3 spec;
  float lamp = lifeSubLamp(vWorld, N, spec);
  col += albedo * lamp * 1.5 + spec * 0.12;

  if (vPart > 1.5) {
    // the lure is the only light in the trench
    float pulse = 0.75 + 0.25 * sin(uTime * 1.7 + vPhase * 6.0);
    vec3 lure = vec3(0.32, 1.0, 0.66) * (4.6 * pulse);
    gl_FragColor = vec4(lure, 1.0);
    return;
  }

  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  col += uScatter * fres * 0.18;
  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}

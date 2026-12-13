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

  vec3 skin = vec3(0.42, 0.16, 0.10) * vTint;
  vec3 pale = vec3(0.66, 0.42, 0.33);
  float down = smoothstep(0.2, -0.5, N.y);
  vec3 albedo = mix(skin, pale, down * 0.55);
  albedo *= 0.78 + 0.38 * vnoise(vLocal.xy * 24.0 + vLocal.z * 8.0);

  // suckers on the arms
  if (vPart > 0.5 && vPart < 1.5) {
    float row = smoothstep(0.06, 0.0, abs(fract(vLocal.y * 26.0) - 0.5));
    albedo += vec3(0.22, 0.14, 0.11) * row * down * 0.5;
  }

  float sunV = lifeSunVis(depth);
  vec3 col = albedo * (lifeAmbient(N, depth) * 1.3 + uSunColor * sunV * 0.2);
  vec3 spec;
  float lamp = lifeSubLamp(vWorld, N, spec);
  col += albedo * lamp * 1.4 + spec * 0.2;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  col += uScatter * fres * 0.22;
  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}

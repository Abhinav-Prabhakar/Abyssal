precision highp float;

uniform float uCausticStrength;
uniform float uTrans;
uniform float uRough;
// 0 = painted vertex colour is the albedo (rocks, grass).
// 1 = painted colour is hue detail only, so vCol * aTint does not square the
//     darkness of a coral that is already a dark pigment.
uniform float uPigment;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vCol;
varying vec3 vTint;
varying vec3 vLocal;
varying vec2 vUv;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  vec3 pigment = vCol / max(max(vCol.r, vCol.g), max(vCol.b, 0.001));
  vec3 baseCol = mix(vCol, pigment, clamp(uPigment, 0.0, 1.0));
  vec3 albedo = baseCol * vTint;
  // cavity + polyp mottling from world position (no UV seams)
  float cavity = vnoise(vWorld.xz * 11.0 + vWorld.y * 7.0);
  float macro = vnoise(vWorld.xz * 0.9 + 17.0);
  albedo *= 0.72 + 0.45 * cavity;
  albedo *= 0.78 + 0.36 * macro;
  albedo = mix(albedo, albedo * vec3(0.65, 0.85, 0.9), pow(max(N.y, 0.0), 3.0) * 0.22);

  float sunV = lifeSunVis(depth);
  float wrap = max((dot(N, uSunDir) + 0.35) / 1.35, 0.0);
  vec3 ambient = lifeAmbient(N, depth);
  vec3 col = albedo * (ambient * 1.25 + uSunColor * sunV * wrap * 0.75);

  col += albedo * lifeCaustic(vWorld, N, depth, uCausticStrength);

  vec3 spec;
  float lamp = lifeSubLamp(vWorld, N, spec);
  col += albedo * lamp * 1.35;
  col += spec * uSunColor * (0.22 + 0.25 * uRough);

  // thin flesh / tentacle glow when backlit
  float trans = pow(max(dot(-V, uSunDir), 0.0), 2.2) * sunV;
  col += albedo * vec3(0.95, 0.62, 0.45) * trans * uTrans;

  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  col += uScatter * fres * 0.18;

  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}

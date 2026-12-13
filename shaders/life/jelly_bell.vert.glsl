precision highp float;

uniform float uTime;

attribute vec3 aBase;
attribute float aPhase;
attribute float aJScale;
attribute float aHue;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vRim;
varying float vHue;

void main() {
  float pulse = sin(uTime * 1.55 + aPhase);
  vec3 p = position;
  p.xz *= 1.0 + 0.17 * pulse;
  p.y *= 1.0 - 0.11 * pulse;

  vec3 base = aBase;
  base.x += sin(uTime * 0.19 + aPhase) * 0.55;
  base.y += sin(uTime * 0.12 + aPhase * 1.7) * 0.32;
  base.z += cos(uTime * 0.16 + aPhase * 0.9) * 0.48;

  float tilt = sin(uTime * 0.33 + aPhase) * 0.12;
  float ct = cos(tilt);
  float st = sin(tilt);
  vec3 rp = vec3(p.x * ct - p.y * st, p.x * st + p.y * ct, p.z);
  rp.x += p.z * sin(tilt * 0.7) * 0.4;

  vec3 rn = vec3(normal.x * ct - normal.y * st, normal.x * st + normal.y * ct, normal.z);
  vec3 world = base + rp * aJScale;
  vWorld = world;
  vNormalW = normalize(rn);
  vLocal = rp;
  vRim = smoothstep(0.02, 0.16, length(rp.xz));
  vHue = aHue;
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}

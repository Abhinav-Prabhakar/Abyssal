precision highp float;

uniform float uTime;
uniform float uSize;
uniform float uPixelScale;
uniform float uDrift;
uniform float uBlink;

attribute vec2 aSeed;
attribute float aSize;
attribute float aSpeed;
attribute float aPhase;

varying vec3 vWorld;
varying float vAlpha;
varying float vPhase;
varying float vSeed;

void main() {
  vec3 p = position;
  p.x += sin(uTime * 0.11 + aSeed.x * 6.283) * uDrift * (0.4 + aSpeed);
  p.y += sin(uTime * 0.17 + aPhase * 6.283) * uDrift * 0.55;
  p.z += cos(uTime * 0.09 + aSeed.y * 6.283) * uDrift * (0.4 + aSpeed);

  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = length(cameraPosition - p);
  gl_PointSize = clamp(aSize * uSize * uPixelScale * (13.0 / max(dist, 0.8)), 1.0, 12.0);

  float blink = mix(0.55, 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * uBlink + aPhase * 6.283), 4.0), step(0.01, uBlink));
  vAlpha = blink * smoothstep(0.4, 2.0, dist);
  vWorld = p;
  vPhase = aPhase;
  vSeed = aSeed.x;
}

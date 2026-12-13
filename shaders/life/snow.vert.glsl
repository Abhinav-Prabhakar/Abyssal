precision highp float;

uniform float uTime;
uniform vec3 uCenter;
uniform vec3 uBox;
uniform float uFall;
uniform float uSize;
uniform float uPixelScale;
uniform float uBrightness;
uniform float uDensity;

attribute vec2 aSeed;
attribute float aSize;
attribute float aSpeed;

varying vec3 vWorld;
varying float vAlpha;
varying float vSeed;

void main() {
  vec3 p = position;
  p.y -= uTime * uFall * (0.35 + aSpeed);
  p.x += sin(uTime * 0.083 + aSeed.x * 6.283) * 0.70
       + sin(uTime * 0.021 + p.y * 0.13 + aSeed.y * 3.1) * 1.15;
  p.z += cos(uTime * 0.061 + aSeed.y * 6.283) * 0.62;

  vec3 box = uBox * 2.0;
  vec3 rel = mod(p - uCenter + uBox, box) - uBox;
  vec3 world = uCenter + rel;
  float dist = length(cameraPosition - world);

  vec4 mv = viewMatrix * vec4(world, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(aSize * uSize * uPixelScale * (20.0 / max(dist, 0.65)), 1.0, 5.0);

  // no giant foreground blobs, no soup at the far edge
  vAlpha = smoothstep(0.28, 1.3, dist) * (0.55 + 0.45 * uDensity) * uBrightness;
  vAlpha *= 1.0 - smoothstep(uBox.z * 1.5, uBox.z * 2.0, length(rel));
  vWorld = world;
  vSeed = aSeed.x;
}

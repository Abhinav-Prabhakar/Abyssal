precision highp float;

uniform float uTime;
uniform float uPixelScale;
uniform float uLife;
uniform float uSize;

attribute float aBirth;
attribute vec3 aVel;
attribute float aSeed;
attribute float aSize;

varying vec3 vWorld;
varying float vAlpha;
varying float vSeed;

void main() {
  float age = uTime - aBirth;
  float alive = step(0.0, age) * step(age, uLife);

  vec3 p = position + aVel * age;
  p.x += sin(age * 1.15 + aSeed * 6.283) * 0.16 * age;
  p.y += age * 0.11 + sin(age * 0.9 + aSeed * 2.1) * 0.10 * age;
  p.z += cos(age * 0.83 + aSeed * 4.7) * 0.14 * age;

  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = length(cameraPosition - p);
  gl_PointSize = alive * clamp(aSize * uSize * uPixelScale * (1.0 + age * 0.12) * (16.0 / max(dist, 0.7)), 0.0, 18.0);
  if (alive < 0.5) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
  }

  float decay = 1.0 - age / uLife;
  vAlpha = clamp(decay * decay, 0.0, 1.0) * smoothstep(0.4, 1.2, dist);
  vWorld = p;
  vSeed = aSeed;
}

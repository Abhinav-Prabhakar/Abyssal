precision highp float;

uniform float uTime;
uniform float uSway;

attribute float aPhase;
attribute vec3 aTint;
attribute vec3 aCol;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vCol;
varying vec3 vTint;
varying vec3 vLocal;
varying vec2 vUv;

void main() {
  vec3 p = position;
  float h = clamp(uv.y, 0.0, 1.0);

  if (uSway > 0.0001) {
    float ph = aPhase + length(instanceMatrix[3].xyz) * 0.11;
    p.x += sin(uTime * 0.95 + ph + h * 4.2) * uSway * h * h;
    p.z += cos(uTime * 0.74 + ph * 1.3 + h * 3.6) * uSway * h * h * 0.8;
  }

  vec4 world = instanceMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(instanceMatrix) * normal);
  vCol = aCol;
  vTint = aTint;
  vLocal = position;
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * world;
}

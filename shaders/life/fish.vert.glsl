precision highp float;

uniform float uTime;

uniform vec3 uSchoolCenter;
uniform vec3 uSchoolRight;
uniform vec3 uSchoolUp;
uniform vec3 uSchoolForward;

attribute vec3 aOffset;
attribute float aPhase;
attribute float aSpeed;
attribute float aFishScale;
attribute float aYaw;
attribute vec3 aTint;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vTint;
varying vec3 vLocal;
varying float vTail;
varying float vPhase;

void main() {
  // body bend: anchored at the nose, quadratic toward the caudal fin
  float tail = clamp(-position.z * 2.0, 0.0, 1.0);
  float swim = sin(uTime * aSpeed + aPhase + position.z * 5.2);
  vec3 p = position;
  p.x += swim * (0.008 + 0.085 * tail * tail);
  p.y += sin(uTime * aSpeed * 0.47 + aPhase * 1.3) * 0.006 * tail;

  // gentle holding-station wander inside the school
  vec3 off = aOffset;
  off.x += sin(uTime * 0.55 + aPhase * 2.1) * 0.035;
  off.y += sin(uTime * 0.44 + aPhase * 1.7) * 0.025;

  float cy = cos(aYaw);
  float sy = sin(aYaw);
  vec3 rp = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy) * aFishScale;
  vec3 rn = vec3(normal.x * cy + normal.z * sy, normal.y, -normal.x * sy + normal.z * cy);

  vec3 world = uSchoolCenter
    + uSchoolRight * (off.x + rp.x)
    + uSchoolUp * (off.y + rp.y)
    + uSchoolForward * (off.z + rp.z);

  vWorld = world;
  vNormalW = normalize(
    uSchoolRight * rn.x +
    uSchoolUp * rn.y +
    uSchoolForward * rn.z
  );
  vTint = aTint;
  vLocal = p;
  vTail = tail;
  vPhase = aPhase;

  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}

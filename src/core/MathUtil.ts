import * as THREE from 'three';

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const invLerp = (a: number, b: number, v: number) => clamp((v - a) / (b - a), 0, 1);
export const smoothstep = (a: number, b: number, v: number) => {
  const t = invLerp(a, b, v);
  return t * t * (3 - 2 * t);
};
export const damp = (current: number, target: number, lambda: number, dt: number) =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));

export function dampVec3(current: THREE.Vector3, target: THREE.Vector3, lambda: number, dt: number) {
  const t = 1 - Math.exp(-lambda * dt);
  current.lerp(target, t);
  return current;
}

export function headingFromQuat(q: THREE.Quaternion): number {
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
  return (Math.atan2(fwd.x, fwd.z) * 180) / Math.PI;
}

export function shortestAngle(a: number, b: number): number {
  let d = ((b - a + 540) % 360) - 180;
  return d;
}

export function formatNumber(n: number, digits = 1): string {
  return n.toFixed(digits);
}

export function hash2(x: number, z: number, seed = 1337): number {
  let h = x * 374761393 + z * 668265263 + seed * 2147483647;
  h = (h ^ (h >> 13)) * 1274126177;
  h = h ^ (h >> 16);
  return ((h >>> 0) % 1000000) / 1000000;
}

export function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Smooth 2D value noise (CPU, for terrain + scatter). */
export function noise2(x: number, z: number, seed = 0): number {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = zf * zf * (3 - 2 * zf);
  const h = (a: number, b: number) => hash2(a, b, seed);
  const a = h(xi, zi);
  const b = h(xi + 1, zi);
  const c = h(xi, zi + 1);
  const d = h(xi + 1, zi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}

export function fbm2(x: number, z: number, octaves = 5, seed = 0): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * noise2(x * freq, z * freq, seed + i * 13);
    freq *= 2.07;
    amp *= 0.5;
  }
  return value;
}

export function wrap360(deg: number) {
  return ((deg % 360) + 360) % 360;
}

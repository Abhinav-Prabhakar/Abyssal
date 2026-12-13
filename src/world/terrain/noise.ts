/**
 * Deterministic CPU noise for the seafloor heightfield.
 *
 * Everything here is seeded from integer coordinates, so the bathymetry is
 * identical on every load and on every machine. No allocations in the hot
 * sampling path.
 */

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export const smoothstep = (a: number, b: number, v: number) => {
  const t = (v - a) / (b - a);
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * (3 - 2 * t);
};

export const smootherstep = (a: number, b: number, v: number) => {
  const t = (v - a) / (b - a);
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * t * (t * (t * 6 - 15) + 10);
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Fast 32-bit integer hash -> [0,1). */
export function hash2i(ix: number, iz: number, seed: number): number {
  let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iz | 0, 668265263) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Smooth value noise with quintic interpolation (no visible grid creases). */
export function valueNoise(x: number, z: number, seed = 1337): number {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
  const v = zf * zf * zf * (zf * (zf * 6 - 15) + 10);
  const a = hash2i(xi, zi, seed);
  const b = hash2i(xi + 1, zi, seed);
  const c = hash2i(xi, zi + 1, seed);
  const d = hash2i(xi + 1, zi + 1, seed);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}

const ROT_C = 0.8;
const ROT_S = 0.6;

/** Fractal Brownian motion, rotated every octave to kill axis alignment. */
export function fbm(x: number, z: number, octaves = 4, seed = 17): number {
  let px = x;
  let pz = z;
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(px, pz, seed + i * 131);
    norm += amp;
    const nx = (px * ROT_C - pz * ROT_S) * 2.03 + 13.7;
    const nz = (px * ROT_S + pz * ROT_C) * 2.03 - 7.1;
    px = nx;
    pz = nz;
    amp *= 0.5;
  }
  return sum / norm;
}

/** Ridged multifractal in [0,1]; sharp crests, useful for rock and vents. */
export function ridged(x: number, z: number, octaves = 4, seed = 71): number {
  let px = x;
  let pz = z;
  let sum = 0;
  let amp = 0.55;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = valueNoise(px, pz, seed + i * 97);
    const ridge = 1 - Math.abs(n * 2 - 1);
    sum += amp * ridge * ridge;
    norm += amp;
    const nx = (px * 0.74 - pz * 0.67) * 2.11 + 5.3;
    const nz = (px * 0.67 + pz * 0.74) * 2.11 + 11.9;
    px = nx;
    pz = nz;
    amp *= 0.52;
  }
  return sum / norm;
}

/** Domain-warped fbm for sediment drift and outcrop shapes. */
export function warpedFbm(x: number, z: number, octaves = 4, seed = 31): number {
  const wx = valueNoise(x * 0.35 + 17.0, z * 0.35 - 4.0, seed + 5) - 0.5;
  const wz = valueNoise(x * 0.35 - 9.0, z * 0.35 + 21.0, seed + 11) - 0.5;
  return fbm(x + wx * 1.7, z + wz * 1.7, octaves, seed);
}

/** Rotated, anisotropic Gaussian in the XZ plane. Returns 0..1. */
export function gaussian2(
  x: number,
  z: number,
  cx: number,
  cz: number,
  sx: number,
  sz: number,
  rot = 0,
): number {
  const dx = x - cx;
  const dz = z - cz;
  let rx = dx;
  let rz = dz;
  if (rot !== 0) {
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    rx = dx * c - dz * s;
    rz = dx * s + dz * c;
  }
  const nx = rx / sx;
  const nz = rz / sz;
  return Math.exp(-(nx * nx + nz * nz));
}

/** A cheap deterministic PRNG for scatter placement. */
export function makeRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

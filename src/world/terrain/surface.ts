import { fbm, gaussian2, smoothstep } from './noise';

export interface TerrainSplat {
  sand: number;
  silt: number;
  rock: number;
  rubble: number;
  mat: number;
  depth: number;
  slope: number;
}

/**
 * Material weights derived from the same landform masks the shader uses.
 * Shared by the mesh builder and by external scatter systems (kelp, coral),
 * so placement and appearance agree.
 */
export function computeSplat(x: number, z: number, slope: number, depth: number, out: TerrainSplat): void {
  const n = fbm(x * 0.031, z * 0.031, 3, 404);
  const patch = fbm(x * 0.115, z * 0.115, 2, 505);

  const reef = gaussian2(x, z, 210, -160, 260, 205);
  const kelp = gaussian2(x, z, -120, 60, 300, 235);
  const vent = gaussian2(x, z, 420, 260, 155, 130);
  const wreck = gaussian2(x, z, -290, 330, 130, 88);
  const deep = smoothstep(220, 315, depth);
  const trench = smoothstep(360, 560, depth);

  // Rock: steep ground, plus shelves where granite or faulted rock is exposed.
  let rock = smoothstep(0.16, 0.45, slope + (n - 0.5) * 0.13);
  rock = Math.max(rock, kelp * smoothstep(0.055, 0.22, slope) * smoothstep(0.42, 0.78, n));
  rock = Math.max(rock, trench * smoothstep(0.1, 0.3, slope));
  rock = Math.min(1, rock);

  // Coral rubble on the reef, a little debris around the wreck.
  let rubble = reef * (0.28 + 0.72 * patch) * (1 - rock * 0.85) * (1 - smoothstep(0.32, 0.58, slope));
  rubble += wreck * 0.22 * patch * (1 - rock);
  rubble = Math.min(1, rubble);

  // Silt covers the abyssal plain and the deep slope.
  let silt = deep * (1 - rock) * (0.62 + 0.38 * patch);
  silt = Math.min(1, silt);

  let sand = 1 - rock - rubble - silt;
  if (sand < 0.02) {
    const trim = sand - 0.02;
    const total = rock + rubble + silt;
    if (total > 1e-4) {
      const f = 1 + trim / total;
      rock *= f;
      rubble *= f;
      silt *= f;
    }
    sand = 0.02;
  }

  out.sand = sand;
  out.silt = silt;
  out.rock = rock;
  out.rubble = rubble;
  out.mat = (1 - rock * 0.5) * vent * smoothstep(0.22, 0.7, patch);
  out.depth = depth;
  out.slope = slope;
}

export interface TerrainTint {
  r: number;
  g: number;
  b: number;
}

/** Macro colour variation carried in the vertex attribute (no tiling). */
export function computeTint(x: number, z: number, depth: number, out: TerrainTint): void {
  const macro = fbm(x * 0.0082, z * 0.0082, 3, 909);
  const meso = fbm(x * 0.052, z * 0.052, 2, 313);
  const vent = gaussian2(x, z, 420, 260, 155, 130);
  const kelp = gaussian2(x, z, -120, 60, 300, 235);
  const reef = gaussian2(x, z, 210, -160, 260, 205);

  let t = 0.78 + 0.38 * macro + 0.08 * meso;
  t *= 1 - vent * 0.14;
  t *= 1 - smoothstep(480, 620, depth) * 0.12;

  out.r = t * (1.0 + 0.045 * (meso - 0.5) + reef * 0.035);
  out.g = t * (1.0 + 0.03 * (1 - macro) + kelp * 0.025);
  out.b = t * (0.94 + 0.09 * (1 - macro) - reef * 0.03);
}

export const emptySplat = (): TerrainSplat => ({
  sand: 0,
  silt: 0,
  rock: 0,
  rubble: 0,
  mat: 0,
  depth: 0,
  slope: 0,
});

import { LANDMARKS } from '../../data/landmarks';
import {
  clamp01,
  fbm,
  gaussian2,
  hash2i,
  lerp,
  makeRandom,
  ridged,
  smootherstep,
  smoothstep,
  valueNoise,
} from './noise';

export const TERRAIN_SIZE = 2048;
export const TERRAIN_HALF = TERRAIN_SIZE / 2;
export const HEIGHT_RES = 513; // 4 m samples; mesh is coarser but sampled from this
export const HEIGHT_CELL = TERRAIN_SIZE / (HEIGHT_RES - 1);

export interface AnchorTarget {
  id: string;
  x: number;
  z: number;
  y: number;
  radius: number;
}

export interface TerrainField {
  data: Float32Array;
  res: number;
  size: number;
  half: number;
  cell: number;
  anchors: AnchorTarget[];
}

/**
 * The bathymetry is authored as landform, not noise:
 *  - a protected northern shelf at -28..-35 m,
 *  - a diagonal shelf break dropping to an abyssal plain at -320 m,
 *  - a west ridge carrying the wreck shoulder and the whale road,
 *  - an eastern trench shoulder at -420 m,
 *  - the Erebus canyon, ~975 m long, cut to -620 m.
 */
export const TRENCH_POINTS: ReadonlyArray<readonly [number, number]> = [
  [590, 170],
  [620, 350],
  [620, 520],
  [740, 700],
  [950, 900],
  [1010, 1000],
];

const TRENCH_RIM = 100;
const TRENCH_FLOOR = 32;

/** Where each authored landmark must sit, derived from the shared manifest. */
export const ANCHOR_TARGETS: readonly AnchorTarget[] = (() => {
  const list: AnchorTarget[] = [
    { id: 'spawn', x: LANDMARKS.spawn.x, z: LANDMARKS.spawn.z, y: -30, radius: 42 },
  ];
  for (const l of Object.values(LANDMARKS)) {
    if (l.kind === 'surface') continue;
    const radius =
      l.id === 'plain' ? 140 : l.id === 'whales' ? 95 : l.id === 'trench' ? 55 : l.id === 'whalefall' ? 32 : 60;
    list.push({ id: l.id, x: l.x, z: l.z, y: -l.depth, radius });
  }
  return list;
})();

const shelfBreak = (x: number, z: number) => 150 + 0.12 * x;

/** Broad, hand-authored landform before any fractal detail. */
export function baseHeight(x: number, z: number): number {
  // Northern shelf.
  let h = -30;

  // Diagonal shelf break: shallow north-west, deep south-east.
  const breakDrop = smoothstep(-40, 170, z - shelfBreak(x, z));
  h -= 315 * breakDrop;

  // The Verglas shoulder / whale road: a west ridge above the plain.
  h += 140 * gaussian2(x, z, -300, 330, 115, 150);
  h += 134 * gaussian2(x, z, -90, 490, 170, 120);

  // Eastern basin falling toward the trench shoulder.
  h -= 200 * gaussian2(x, z, 450, 350, 260, 230);

  // Fossil reef terrace depression, then the vent bowl.
  h -= 18 * gaussian2(x, z, 210, -160, 120, 90);
  h -= 65 * gaussian2(x, z, 420, 260, 120, 100);

  // Abyssal plain and the whale-fall bench (south only, to protect the shelf).
  const south = smoothstep(140, 240, z);
  h -= 65 * gaussian2(x, z, 40, 300, 280, 230) * south;
  h += 100 * gaussian2(x, z, -100, 290, 130, 150) * south;

  return h;
}

/** Kelp-bay granite outcrops: a handful of authored, angular knolls. */
const OUTCROPS: ReadonlyArray<readonly [number, number, number, number]> = [
  [-48, -8, 17, 4.6],
  [-88, 42, 21, 5.4],
  [-172, 52, 26, 6.2],
  [-156, 124, 20, 4.4],
  [-82, 128, 16, 3.2],
  [-38, 96, 12, 2.2],
  [38, -12, 19, 3.8],
  [-214, 18, 25, 5.2],
  [-250, 112, 30, 4.4],
  [-24, 156, 14, 2.6],
];

function kelpOutcrops(x: number, z: number): number {
  let sum = 0;
  for (let i = 0; i < OUTCROPS.length; i++) {
    const [cx, cz, r, amp] = OUTCROPS[i];
    const dx = (x - cx) / r;
    const dz = (z - cz) / r;
    const d2 = dx * dx + dz * dz;
    if (d2 > 6.0) continue;
    const g = Math.exp(-d2 * 1.9);
    const rough = 0.62 + 0.75 * ridged(x * 0.085 + i * 11.3, z * 0.085 - i * 4.1, 2, 29 + i);
    sum += amp * g * rough;
  }
  return sum;
}

/** Long, current-combed fossil ridges across the reef terrace. */
function reefRidges(x: number, z: number, reefMask: number): number {
  if (reefMask < 0.01) return 0;
  let sum = 0;
  for (let i = 0; i < 4; i++) {
    const off = (i - 1.5) * 31;
    const line =
      -160 +
      0.5 * (x - 210) +
      off +
      15 * Math.sin((x - 210) * 0.017 + i * 1.83) +
      6 * Math.sin((x - 210) * 0.061 - i * 2.1);
    const width = 8.5 + 3.5 * valueNoise(i * 7.7, x * 0.022, 617);
    const amp = 3.6 + 2.4 * valueNoise(x * 0.018, i * 13.1, 313);
    const d = (z - line) / width;
    if (d > -4.2 && d < 4.2) sum += amp * Math.exp(-d * d);
  }
  return sum * reefMask;
}

/** Streamlined current-carved knolls along the whale road. */
const WHALE_DRIFTS: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
  [-82, 452, 15, 55, 5.2, 0.22],
  [12, 496, 20, 68, 6.0, 0.16],
  [-148, 512, 18, 50, 4.4, 0.3],
  [-34, 424, 12, 34, 3.0, 0.1],
];

function whaleDrifts(x: number, z: number): number {
  let sum = 0;
  for (let i = 0; i < WHALE_DRIFTS.length; i++) {
    const [cx, cz, sx, sz, amp, rot] = WHALE_DRIFTS[i];
    const g = gaussian2(x, z, cx, cz, sx, sz, rot);
    if (g < 0.001) continue;
    const comb = 0.8 + 0.35 * valueNoise(x * 0.12 + i * 3.7, z * 0.03, 91 + i);
    sum += amp * g * comb;
  }
  return sum;
}

function applyBenches(x: number, z: number, h: number): number {
  // A canted bench under the wreck, aligned with the shelf slope so the hull
  // can lie plausibly instead of bridging a 30 m drop over its length.
  const wreckW = gaussian2(x, z, -290, 330, 96, 62) * 0.68;
  if (wreckW > 0.002) {
    const plane = -205 - 0.14 * (z - 330) - 0.05 * (x + 290);
    h = lerp(h, plane, wreckW);
  }

  // The whale fall rests on a low, near-flat sediment bench.
  const fallW = gaussian2(x, z, -70, 300, 44, 35) * 0.55;
  if (fallW > 0.002) {
    const plane = -286 + 0.018 * (z - 300) + 0.01 * (x + 70);
    h = lerp(h, plane, fallW);
  }

  // Abyssal plain: a genuinely flat, silt-covered apron at the toe of the
  // shelf break. Without this the 300 m drop would still be climbing through
  // the plain anchor, which reads as a hillside rather than an abyssal floor.
  const plainW = gaussian2(x, z, 40, 300, 260, 210) * 0.96;
  if (plainW > 0.002) {
    const plain = -320 + 0.004 * (z - 300) + 0.006 * (x - 40);
    h = lerp(h, plain, plainW);
  }

  // A broad, gently tilted terrace on the vent shoulder. The fractal detail
  // added afterwards is what makes it rugged; the bench just stops the whole
  // field from sitting on a 45-degree wall.
  const ventW = gaussian2(x, z, 420, 260, 118, 100) * 0.78;
  if (ventW > 0.002) {
    const terrace = -420 + 0.045 * (x - 420) + 0.025 * (z - 260);
    h = lerp(h, terrace, ventW);
  }

  // Keep the departure shelf clean around the surface spawn.
  const spawnW = gaussian2(x, z, 0, -60, 34, 28) * 0.5;
  if (spawnW > 0.002) h = lerp(h, -30, spawnW);

  return h;
}

function detailHeight(x: number, z: number, base: number, rough: number): number {
  const depth = -base;
  const reefMask = gaussian2(x, z, 210, -160, 235, 185);
  const ventMask = gaussian2(x, z, 420, 260, 150, 122);
  const kelpMask = gaussian2(x, z, -120, 62, 290, 215);
  const deep = smoothstep(230, 320, depth);
  const shelf = 1 - smoothstep(80, 200, depth);

  // Broad, low-frequency swell: 8-14 m over 300-500 m.
  let h = base;
  h += (warpNoise(x * 0.0022, z * 0.0022, 3) - 0.5) * 15;
  h += (warpNoise(x * 0.0058, z * 0.0058, 3, 41) - 0.5) * 5.5;

  // Medium-scale rock and sediment. Shelves are smooth; vents and reef are not.
  const medAmp = 0.9 + 2.5 * reefMask + 4.6 * ventMask + 1.4 * rough + 0.35 * deep;
  h += (fbm(x * 0.031, z * 0.031, 3, 9) - 0.5) * medAmp;
  h += (ridged(x * 0.062, z * 0.062, 3, 23) - 0.52) * medAmp * 0.55;

  // Fine (but still above mesh Nyquist) roughness that the shader can carry.
  const fineAmp = 0.35 + 0.9 * kelpMask * shelf + 1.2 * reefMask + 2.1 * ventMask;
  h += (fbm(x * 0.13, z * 0.13, 2, 51) - 0.5) * fineAmp;

  // Abyssal sediment dunes: long, low, current-combed.
  const dune =
    Math.sin((x * 0.86 + z * 0.42) * 0.053 + fbm(x * 0.004, z * 0.004, 2, 77) * 7.0) * 0.95 +
    Math.sin((x * -0.25 + z * 0.94) * 0.104 + fbm(x * 0.006 + 3.0, z * 0.006, 2, 87) * 5.0) * 0.35;
  h += dune * deep;

  h += kelpOutcrops(x, z);
  h += reefRidges(x, z, reefMask);
  h += whaleDrifts(x, z);

  return h;
}

function warpNoise(x: number, z: number, octaves: number, seed = 17): number {
  const wx = valueNoise(x * 0.7 + 11.0, z * 0.7 - 3.0, seed + 7) - 0.5;
  const wz = valueNoise(x * 0.7 - 5.0, z * 0.7 + 17.0, seed + 19) - 0.5;
  return fbm(x + wx * 1.4, z + wz * 1.4, octaves, seed);
}

function riseAtEdge(x: number, z: number, height: number): number {
  const edge = Math.max(Math.abs(x), Math.abs(z));
  const e = smoothstep(770, 1015, edge);
  if (e <= 0) return 0;
  const relief = 0.4 + 0.9 * ridged(x * 0.0042 + 3.7, z * 0.0042 - 1.1, 3, 5);
  const depth = -height;
  const amp = 8 + 50 * smoothstep(80, 300, depth);
  const rise = e * amp * relief + e * e * 8;
  // Never let the boundary rim break the surface; it should read as a hazy
  // shoal at worst, not an island.
  return Math.min(rise, Math.max(0, -6 - height));
}

interface TrenchHit {
  distance: number;
  t: number;
}

interface TrenchSegment {
  ax: number;
  az: number;
  dx: number;
  dz: number;
  len: number;
  len2: number;
  startT: number;
}

let TRENCH_TOTAL_LEN = 0;

const TRENCH_SEGMENTS: readonly TrenchSegment[] = (() => {
  const segs: TrenchSegment[] = [];
  let total = 0;
  for (let i = 0; i < TRENCH_POINTS.length - 1; i++) {
    const ax = TRENCH_POINTS[i][0];
    const az = TRENCH_POINTS[i][1];
    const bx = TRENCH_POINTS[i + 1][0];
    const bz = TRENCH_POINTS[i + 1][1];
    total += Math.hypot(bx - ax, bz - az);
  }
  TRENCH_TOTAL_LEN = total;
  let travelled = 0;
  for (let i = 0; i < TRENCH_POINTS.length - 1; i++) {
    const ax = TRENCH_POINTS[i][0];
    const az = TRENCH_POINTS[i][1];
    const bx = TRENCH_POINTS[i + 1][0];
    const bz = TRENCH_POINTS[i + 1][1];
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    segs.push({ ax, az, dx, dz, len, len2: len * len, startT: travelled / total });
    travelled += len;
  }
  return segs;
})();

const trenchHits: TrenchHit = { distance: 0, t: 0 };

/** Closest point on the canyon centreline. Reuses a module-scoped scratch. */
function closestTrench(x: number, z: number): TrenchHit {
  let bestD2 = Infinity;
  let bestT = 0;
  for (let i = 0; i < TRENCH_SEGMENTS.length; i++) {
    const s = TRENCH_SEGMENTS[i];
    let t = ((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.len2;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    const px = s.ax + s.dx * t;
    const pz = s.az + s.dz * t;
    const d2 = (x - px) * (x - px) + (z - pz) * (z - pz);
    if (d2 < bestD2) {
      bestD2 = d2;
      bestT = s.startT + (t * s.len) / TRENCH_TOTAL_LEN;
    }
  }
  trenchHits.distance = Math.sqrt(bestD2);
  trenchHits.t = bestT;
  return trenchHits;
}

/** Target floor depth along the canyon; deepest by the mid-body. */
function trenchFloorY(t: number): number {
  const upper = smoothstep(0.04, 0.3, t);
  const lower = smoothstep(0.24, 0.62, t);
  return -420 - 32 * upper - 198 * lower;
}

function carveTrench(x: number, z: number, h: number): number {
  const hit = closestTrench(x, z);
  const rim = TRENCH_RIM + 16 * (valueNoise(hit.t * 13.7, 2.3, 911) - 0.5);
  if (hit.distance > rim + 34) return h;

  const wall = 1 - smootherstep(TRENCH_FLOOR, rim, hit.distance);
  const headFade = smoothstep(0.0, 0.085, hit.t);
  const target = trenchFloorY(hit.t);
  const carve = Math.max(0, h - target) * wall * headFade;
  let out = h - carve;

  // Stepped strata on the walls, plus a low rim shoulder.
  if (wall > 0.001) {
    const band = Math.sin(Math.PI * clamp01((hit.distance - TRENCH_FLOOR) / (rim - TRENCH_FLOOR)));
    const ledges =
      Math.sin((hit.distance - TRENCH_FLOOR) * 0.17 + valueNoise(hit.t * 31.0, 1.7, 57) * 5.0) * 2.1;
    const roughness = (ridged(x * 0.065, z * 0.065, 3, 15) - 0.5) * 5.5;
    out += band * (ledges + roughness) * headFade;
  }
  const shoulder = Math.exp(-Math.pow((hit.distance - rim - 10) / 26, 2)) * 5.5 * headFade;
  out += shoulder;
  return out;
}

/** Bilinear lookup; clamps to the field edge (no NaNs outside the map). */
export function sampleField(data: Float32Array, res: number, size: number, x: number, z: number): number {
  const half = size * 0.5;
  const cell = size / (res - 1);
  let fx = (x + half) / cell;
  let fz = (z + half) / cell;
  if (fx < 0) fx = 0;
  else if (fx > res - 1.0001) fx = res - 1.0001;
  if (fz < 0) fz = 0;
  else if (fz > res - 1.0001) fz = res - 1.0001;
  const ix = fx | 0;
  const iz = fz | 0;
  const tx = fx - ix;
  const tz = fz - iz;
  const i0 = iz * res + ix;
  const i1 = i0 + res;
  const a = data[i0];
  const b = data[i0 + 1];
  const c = data[i1];
  const d = data[i1 + 1];
  return lerp(lerp(a, b, tx), lerp(c, d, tx), tz);
}

/**
 * Force the bilinear surface to pass exactly through all authored anchors.
 * Two Gaussian passes get close; the final 2x2 blend removes the residual.
 */
function conformAnchors(data: Float32Array, res: number, size: number, anchors: readonly AnchorTarget[]): void {
  const half = size * 0.5;
  const cell = size / (res - 1);

  for (let pass = 0; pass < 4; pass++) {
    for (const a of anchors) {
      const ci = Math.round((a.x + half) / cell);
      const cj = Math.round((a.z + half) / cell);
      const current = data[cj * res + ci];
      const err = a.y - current;
      if (Math.abs(err) < 0.0005) continue;
      const r = a.radius;
      const cells = Math.ceil(r * 2.4 / cell);
      for (let j = Math.max(0, cj - cells); j <= Math.min(res - 1, cj + cells); j++) {
        const wz = (j - cj) * cell;
        for (let i = Math.max(0, ci - cells); i <= Math.min(res - 1, ci + cells); i++) {
          const wx = (i - ci) * cell;
          const w = Math.exp(-(wx * wx + wz * wz) / (r * r));
          if (w > 0.0008) data[j * res + i] += err * w;
        }
      }
    }
  }

  // Exact bilinear residue at each anchor. Normalise by the bilinear weight
  // energy so the sampled surface, not just the nearest cell, lands on target.
  for (const a of anchors) {
    const fx = (a.x + half) / cell;
    const fz = (a.z + half) / cell;
    const ix = Math.floor(fx);
    const iz = Math.floor(fz);
    const tx = fx - ix;
    const tz = fz - iz;
    if (ix < 0 || iz < 0 || ix >= res - 1 || iz >= res - 1) continue;
    const i0 = iz * res + ix;
    const i1 = i0 + res;
    const current = lerp(
      lerp(data[i0], data[i0 + 1], tx),
      lerp(data[i1], data[i1 + 1], tx),
      tz,
    );
    const residual = a.y - current;
    if (Math.abs(residual) < 0.002) continue;
    const w00 = (1 - tx) * (1 - tz);
    const w10 = tx * (1 - tz);
    const w01 = (1 - tx) * tz;
    const w11 = tx * tz;
    const denom = w00 * w00 + w10 * w10 + w01 * w01 + w11 * w11;
    if (denom < 1e-6) continue;
    data[i0] += (residual * w00) / denom;
    data[i0 + 1] += (residual * w10) / denom;
    data[i1] += (residual * w01) / denom;
    data[i1 + 1] += (residual * w11) / denom;
  }
}

export interface BuildFieldOptions {
  seed?: number;
}

/** Build the 513 x 513 deterministic bathymetry. Runs once at load. */
export function buildTerrainField(opts: BuildFieldOptions = {}): TerrainField {
  const res = HEIGHT_RES;
  const half = TERRAIN_HALF;
  const cell = HEIGHT_CELL;
  const data = new Float32Array(res * res);
  const seed = opts.seed ?? 20261212;
  const random = makeRandom(seed);

  // A tiny per-load offset keeps the authored shapes while decorrelating the
  // fractal octaves from the 4 m sampling lattice.
  const ox = (random() - 0.5) * 0.37;
  const oz = (random() - 0.5) * 0.37;

  for (let j = 0; j < res; j++) {
    const z = -half + j * cell;
    for (let i = 0; i < res; i++) {
      const x = -half + i * cell;
      const base = applyBenches(x + ox, z + oz, baseHeight(x + ox, z + oz));
      let h = detailHeight(x + ox, z + oz, base, 0.5 + 0.5 * hash2i(i, j, seed));
      h += riseAtEdge(x, z, h);
      h = carveTrench(x, z, h);
      data[j * res + i] = h;
    }
  }

  conformAnchors(data, res, TERRAIN_SIZE, ANCHOR_TARGETS);

  return { data, res, size: TERRAIN_SIZE, half, cell, anchors: [...ANCHOR_TARGETS] };
}

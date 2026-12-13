import type { Design, HullFamily, HullGeometry, Station } from '../types';
export type { HullGeometry } from '../types';
import { DENSITIES, MATERIALS, MISSIONS, propDef } from '../catalog';
import { clamp } from '../defaults';

const G = 9.81;
const NU = 1.19e-6;
const N_STATIONS = 96;

function simpson(f: (x: number) => number, a: number, b: number, n: number): number {
  if (n % 2 === 1) n += 1;
  const h = (b - a) / n;
  let sum = f(a) + f(b);
  for (let i = 1; i < n; i++) sum += f(a + i * h) * (i % 2 ? 4 : 2);
  return (sum * h) / 3;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function sectionArea(a: number, b: number, p: number): number {
  if (a <= 1e-7 || b <= 1e-7) return 0;
  return simpson((y) => {
    const u = Math.abs(y / a);
    if (u >= 1) return 0;
    return 2 * b * Math.pow(1 - Math.pow(u, p), 1 / p);
  }, -a, a, 24);
}

function sectionPerimeter(a: number, b: number, p: number): number {
  if (a <= 1e-7 || b <= 1e-7) return 0;
  const n = 96;
  let sum = 0;
  let py = a;
  let pz = 0;
  for (let i = 1; i <= n; i++) {
    const t = (i / n) * Math.PI * 2;
    const s = Math.sin(t);
    const c = Math.cos(t);
    const y = a * Math.sign(s) * Math.pow(Math.abs(s), 2 / p);
    const z = b * Math.sign(c) * Math.pow(Math.abs(c), 2 / p);
    sum += Math.hypot(y - py, z - pz);
    py = y;
    pz = z;
  }
  return sum;
}

function sectionWidth(a: number, b: number, p: number, y: number): number {
  const u = Math.abs(y / a);
  if (u >= 1) return 0;
  return b * Math.pow(1 - Math.pow(u, p), 1 / p);
}

interface ProfilePoint { a: number; b: number; p: number }

function profileAt(form: HullFamily, L: number, D: number, d: Design, t: number, tapered = false): ProfilePoint {
  const R = D / 2;
  if (form === 'frame') {
    const vTarget = 0.19 * (L / 3.2) * Math.pow(D / 0.6, 2);
    const Reff = Math.sqrt(vTarget / (Math.PI * L * 0.8));
    const sh = 0.12 * L;
    let ax = 1;
    if (t < sh) ax = Math.sqrt(Math.max(0, 1 - Math.pow((sh - t) / sh, 2)));
    else if (t > L - sh) ax = Math.sqrt(Math.max(0, 1 - Math.pow((t - (L - sh)) / sh, 2)));
    return { a: Reff * ax, b: Reff * ax, p: 2 };
  }
  if (form === 'myring') {
    const a = 0.2 * L;
    const b = 0.58 * L;
    const c = Math.max(0.05, 0.22 * L);
    const R0 = R;
    const theta = (18 * Math.PI) / 180;
    const tan = Math.tan(theta);
    if (t > L - a) {
      const xi = L - t;
      const u = clamp((a - xi) / a, 0, 1);
      const n = clamp(d.hull.noseFullness, 1.6, 3);
      return { a: R0 * Math.pow(1 - u * u, 1 / n), b: R0 * Math.pow(1 - u * u, 1 / n), p: 2 };
    }
    if (t < c) {
      const u = c - t;
      const r = R0
        - (3 * R0 / (c * c) - tan / c) * u * u
        + (2 * R0 / (c * c * c) - tan / (c * c)) * u * u * u;
      const rr = Math.max(0, r);
      return { a: rr, b: rr, p: 2 };
    }
    return { a: R0, b: R0, p: 2 };
  }
  if (form === 'superellipse') {
    const sh = 0.16 * L;
    let ax = 1;
    if (t < sh) ax = Math.sqrt(Math.max(0, 1 - Math.pow((sh - t) / sh, 2)));
    else if (t > L - sh) ax = Math.sqrt(Math.max(0, 1 - Math.pow((t - (L - sh)) / sh, 2)));
    const pMid = clamp(d.hull.boxiness, 2, 6);
    const blend = smoothstep(0, 0.16, Math.min(t, L - t) / L);
    const p = 2 + (pMid - 2) * blend;
    return { a: R * ax, b: R * ax, p };
  }
  // capsule / custom: cylinder with tapered ends. The capsule rounds its caps
  // as prolate ellipsoids; the custom family pulls them straight with a small
  // blunt tip so the shape reads as a drawn taper, not a second capsule.
  const cN = clamp(R * (0.9 + 1.6 * d.hull.noseTaper), 0.08, 0.48 * L);
  const cT = clamp(R * (0.9 + 1.6 * d.hull.tailTaper), 0.08, 0.48 * L);
  const scale = Math.min(1, (0.94 * L) / (cN + cT));
  const cn = cN * scale;
  const ct = cT * scale;
  let r = R;
  if (tapered) {
    if (t < ct) r = R * (0.05 + 0.95 * (t / ct));
    else if (t > L - cn) r = R * (0.05 + 0.95 * ((L - t) / cn));
    return { a: r, b: r, p: 2 };
  }
  if (t < ct) r = R * Math.sqrt(Math.max(0, 1 - Math.pow((ct - t) / ct, 2)));
  else if (t > L - cn) r = R * Math.sqrt(Math.max(0, 1 - Math.pow((t - (L - cn)) / cn, 2)));
  return { a: r, b: r, p: 2 };
}

export interface StrengthResult {
  si: number;
  pCollapse: number;
  pYield: number;
  pBuckling: number;
  maxDepth: number;
  word: 'Fragile' | 'Marginal' | 'Sound' | 'Overbuilt';
  note: string;
}

export function strengthOf(d: Design): StrengthResult {
  const mat = MATERIALS.find((m) => m.id === d.material.id) ?? MATERIALS[0]!;
  const t = d.material.thickness / 1000;
  const frame = d.hull.form === 'frame';
  const D = frame ? 0.2 : d.hull.diameter;
  const L = frame ? 1.8 : d.hull.length;
  const rho = DENSITIES[d.water.density];
  const pAllow = 1.5 * rho * G * d.water.targetDepth;
  const pYield = (2 * mat.yieldMpa * 1e6 * t) / D;
  const denom = Math.pow(1 - 0.09, 0.75) * Math.max(0.2, L / D - 0.45 * Math.sqrt(t / D));
  // A capsule's rounded ends carry pressure as membrane, not as a long
  // ring-stiffened cylinder. The same shell is far more efficient in that form.
  const formFactor = (d.hull.form === 'capsule' || d.hull.form === 'custom') ? 7.5 : 1;
  const pBuckling = (2.42 * mat.eGpa * 1e9 * Math.pow(t / D, 2.5)) * formFactor / denom;
  const pCollapse = Math.min(pYield, pBuckling);
  const si = clamp((100 * pCollapse) / Math.max(1, pAllow), 0, 140);
  const maxDepth = pCollapse / (1.5 * rho * G);
  const word: StrengthResult['word'] = si < 60 ? 'Fragile' : si < 85 ? 'Marginal' : si <= 100 ? 'Sound' : 'Overbuilt';
  const note = frame ? 'Pressure cylinders only. The frame and flotation are not pressure vessels.'
    : si < 60 ? 'Fails at the target depth with a 1.5 safety factor.'
      : si < 85 ? 'Passes at 1.5, with little margin. Deeper work needs a thicker wall.'
        : si <= 100 ? 'Comfortable at the target depth.'
          : 'Heavier than the target depth needs. The extra wall is stealing ballast and endurance.';
  return { si, pCollapse, pYield, pBuckling, maxDepth, word, note };
}

export function autoThickness(d: Design): number {
  let lo = 3;
  let hi = 80;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    const trial: Design = { ...d, material: { ...d.material, thickness: mid } };
    if (strengthOf(trial).si >= 88) hi = mid;
    else lo = mid;
  }
  return Math.ceil(hi);
}

export function formOf(d: Design): HullFamily {
  return d.hull.form === 'custom' ? 'capsule' : d.hull.form;
}

export function buildHull(d: Design): HullGeometry {
  const form = formOf(d);
  const L = d.hull.length;
  const D = d.hull.diameter;
  const R = D / 2;
  const N = N_STATIONS;
  const dx = L / N;
  const stations: Station[] = [];

  for (let i = 0; i <= N; i++) {
    const s = i / N;
    const t = s * L;
    const prof = profileAt(form, L, D, d, t, d.hull.form === 'custom');
    const area = sectionArea(prof.a, prof.b, prof.p);
    const perimeter = sectionPerimeter(prof.a, prof.b, prof.p);
    stations.push({
      s,
      x: (s - 0.5) * L,
      a: prof.a,
      b: prof.b,
      p: prof.p,
      area,
      perimeter,
      centroid: R,
    });
  }

  let volume = 0;
  let cbX = 0;
  let wettedArea = 0;
  let maxSectionArea = 0;
  let areaSum = 0;
  for (let i = 0; i <= N; i++) {
    const st = stations[i]!;
    const w = i === 0 || i === N ? 1 : i % 2 ? 4 : 2;
    volume += w * st.area;
    cbX += w * st.area * st.x;
    areaSum += st.area;
    maxSectionArea = Math.max(maxSectionArea, st.area);
    if (i < N) wettedArea += ((st.perimeter + stations[i + 1]!.perimeter) / 2) * dx;
  }
  volume *= dx / 3;
  cbX = (cbX * dx) / 3 / Math.max(volume, 1e-9);

  const isFrame = form === 'frame';
  if (isFrame) {
    const v0 = 0.19 * (L / 3.2) * Math.pow(D / 0.6, 2);
    volume = v0;
    wettedArea = 9.8 * (L / 3.2) * (D / 0.6);
    maxSectionArea = Math.PI * Math.pow(D / 2, 2);
  }
  const frontalArea = isFrame
    ? 0.32 * (L / 3.2) * (D / 0.6)
    : maxSectionArea * 1.12;

  const partial = (h: number) => {
    const yc = R;
    let vol = 0;
    let moment = 0;
    let wpArea = 0;
    let wpI = 0;
    for (let i = 0; i <= N; i++) {
      const st = stations[i]!;
      const y0 = yc - st.a;
      const y1 = yc + st.a;
      const wgt = i === 0 || i === N ? 1 : i % 2 ? 4 : 2;
      if (h <= y0 + 1e-9) {
        vol += 0;
      } else if (h >= y1 - 1e-9) {
        vol += wgt * st.area;
        moment += wgt * st.area * yc;
      } else {
        const aPart = simpson((y) => 2 * sectionWidth(st.a, st.b, st.p, y - yc), y0, h, 16);
        const mPart = simpson((y) => (y - yc + yc) * 2 * sectionWidth(st.a, st.b, st.p, y - yc), y0, h, 16);
        vol += wgt * aPart;
        moment += wgt * mPart;
      }
      const w = sectionWidth(st.a, st.b, st.p, h - yc);
      const ww = i === 0 || i === N ? 1 : i % 2 ? 4 : 2;
      wpArea += ww * 2 * w;
      wpI += ww * (2 / 3) * w * w * w;
    }
    return {
      volume: (vol * dx) / 3,
      moment: (moment * dx) / 3,
      area: (wpArea * dx) / 3,
      i: (wpI * dx) / 3,
      total: (areaSum * dx) / 3,
    };
  };

  const geom: HullGeometry = {
    form,
    length: L,
    diameter: D,
    volume,
    wettedArea,
    frontalArea,
    cbX,
    cbY: R,
    maxSectionArea,
    waterlineArea: 0,
    waterlineI: 0,
    draft: 0,
    cp: volume / Math.max(1e-9, maxSectionArea * L),
    block: volume / Math.max(1e-9, frontalArea * L),
    stations,
    radiusAt(s: number) {
      const t = clamp(s, 0, 1) * L;
      return profileAt(form, L, D, d, t);
    },
    volumeBelow(h: number) {
      return partial(h).volume;
    },
    centroidBelow(h: number) {
      const p = partial(h);
      return p.volume > 1e-9 ? p.moment / p.volume : 0;
    },
    waterplaneAt(h: number) {
      const p = partial(h);
      return { area: p.area, i: p.i };
    },
  };
  return geom;
}

export interface DragResult {
  Re: number;
  Cf: number;
  k: number;
  Cd: number;
  resistance: number;
}

export function dragAt(hull: HullGeometry, d: Design, v: number): DragResult {
  const rho = DENSITIES[d.water.density];
  const Re = Math.max(1e3, (v * hull.length) / NU);
  const Cf = 0.075 / Math.pow(Math.log10(Re) - 2, 2);
  const ld = hull.length / hull.diameter;
  const k = 1 + 1.5 / Math.pow(ld, 1.5) + 7 / Math.pow(ld, 3);
  const cdApp = hull.form === 'frame' ? 0.06 : hull.form === 'myring' ? 0.012 : hull.form === 'superellipse' ? 0.03 : 0.03;
  const Cd = Cf * k * (hull.wettedArea / hull.frontalArea) + cdApp;
  return { Re, Cf, k, Cd, resistance: 0.5 * rho * v * v * hull.frontalArea * Cd };
}

export interface HullMassResult {
  shellKg: number;
  appendageKg: number;
  totalKg: number;
  costKcr: number;
}

export function hullMassOf(hull: HullGeometry, d: Design): HullMassResult {
  const mat = MATERIALS.find((m) => m.id === d.material.id) ?? MATERIALS[0]!;
  const t = d.material.thickness / 1000;
  const frame = hull.form === 'frame';
  const shellArea = frame ? hull.wettedArea * 0.35 : hull.wettedArea;
  const shellKg = shellArea * t * mat.density * mat.frameFactor;
  const sail = frame ? 4 : 14 * Math.pow(hull.length / 6, 2) * Math.pow(mat.density / 2700, 0.6) + 9;
  const fins = frame ? 4 : 4 * (2.5 + 0.8 * Math.pow(hull.diameter / 1.2, 2));
  const viewports = frame ? 0 : 15;
  const appendageKg = sail + fins + viewports;
  return {
    shellKg,
    appendageKg,
    totalKg: shellKg + appendageKg,
    costKcr: shellArea * mat.fabKcrM2 + shellKg * mat.matKcrKg,
  };
}

export function missionOf(d: Design) {
  return MISSIONS.find((m) => m.id === d.missionId) ?? MISSIONS[0]!;
}

export function propDiameterOf(d: Design): number {
  return propDef(d.energy.propId).diameterM ?? 0.35;
}

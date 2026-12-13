import type { Design, MountBand, Tank, Trim } from './types';
import { DENSITIES, MISSIONS } from './catalog';

export interface Limits {
  length: [number, number];
  diameter: [number, number];
  noseTaper: [number, number];
  tailTaper: [number, number];
  fullness: [number, number];
  boxiness: [number, number];
  thickness: [number, number];
  depth: [number, number];
  hold: [number, number];
  range: [number, number];
  tankVolume: [number, number];
  tankFill: [number, number];
  tankStation: [number, number];
  pumpRate: [number, number];
  pumpPower: [number, number];
  capacity: [number, number];
  crew: [number, number];
  o2: [number, number];
  scrubber: [number, number];
  trimMass: [number, number];
  pitch: [number, number];
}

export const LIMITS: Limits = {
  length: [1.8, 24],
  diameter: [0.4, 3.4],
  noseTaper: [0, 1],
  tailTaper: [0, 1],
  fullness: [1.6, 3],
  boxiness: [2, 6],
  thickness: [3, 80],
  depth: [5, 500],
  hold: [5, 240],
  range: [1, 250],
  tankVolume: [20, 2500],
  tankFill: [0.02, 1],
  tankStation: [-0.5, 0.5],
  pumpRate: [1, 200],
  pumpPower: [20, 3000],
  capacity: [0.5, 40],
  crew: [0, 6],
  o2: [0, 60],
  scrubber: [0, 60],
  trimMass: [0, 30000],
  pitch: [0.5, 1.4],
};

export const clamp = (v: number, lo: number, hi: number) =>
  Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;

let uidCounter = 0;
export function uid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}-${Date.now().toString(36).slice(-4)}${uidCounter.toString(36)}`;
}

export function newTank(volumeL = 300): Tank {
  return {
    uid: uid('tank'),
    volumeL,
    fill: 0.02,
    station: 0,
    pumpLpm: Math.round(clamp(7 + volumeL * 0.065, 8, 120)),
    pumpW: Math.round(clamp(40 + volumeL * 0.62, 80, 1400)),
    blow: volumeL <= 1200,
  };
}

export function newTrim(massKg = 25, mount: MountBand = 'keel', station = 0): Trim {
  return { uid: uid('trim'), massKg, station, mount, fixed: false };
}

export function emptyDesign(): Design {
  return {
    v: 1,
    id: uid('design'),
    name: 'Untitled boat',
    hullNumber: 'Y-001',
    missionId: 'm-kelp',
    hull: {
      form: 'capsule',
      length: 3.4,
      diameter: 0.8,
      noseTaper: 0.35,
      tailTaper: 0.45,
      noseFullness: 2,
      boxiness: 4,
    },
    material: { id: 'acrylic', thickness: 12 },
    water: {
      density: 'salt',
      targetDepth: MISSIONS[0]!.depth,
      holdMinutes: MISSIONS[0]!.holdMinutes,
      targetRangeKm: MISSIONS[0]!.rangeKm,
    },
    ballast: {
      tanks: [newTank(300)],
    },
    energy: {
      storage: 'life',
      capacityKwh: 2,
      motorId: 'mot-12',
      propId: 'prop-35',
      pitchRatio: 0.8,
      blades: 3,
    },
    hotel: {
      lights: true,
      electronics: true,
      compressor: false,
      airL: 25,
      beacon: true,
      skids: true,
    },
    crew: { count: 1, o2BottlesKg: 0, scrubberKg: 0 },
    payload: [],
    trim: [],
    layout: {
      battery: { station: -0.02, mount: 'low' },
      motor: { station: 0.35, mount: 'low' },
      lifeSupport: { station: -0.08, mount: 'mid' },
      crew: { station: 0.02, mount: 'mid' },
    },
    livery: { palette: 'survey', finish: 'matte', showName: true },
  };
}

/** Defensive normaliser. The only way untrusted JSON becomes a Design. */
export function clampDesign(input: Design): Design {
  const d: Design = structuredClone(input);
  d.v = 1;
  d.name = String(d.name ?? 'Untitled boat').slice(0, 48);
  d.hullNumber = String(d.hullNumber ?? 'Y-001').slice(0, 12);
  d.hull.form = ['capsule', 'myring', 'superellipse', 'frame', 'custom'].includes(d.hull.form)
    ? d.hull.form : 'capsule';
  d.hull.length = clamp(+d.hull.length, ...LIMITS.length);
  d.hull.diameter = clamp(+d.hull.diameter, ...LIMITS.diameter);
  d.hull.noseTaper = clamp(+d.hull.noseTaper, ...LIMITS.noseTaper);
  d.hull.tailTaper = clamp(+d.hull.tailTaper, ...LIMITS.tailTaper);
  d.hull.noseFullness = clamp(+d.hull.noseFullness, ...LIMITS.fullness);
  d.hull.boxiness = clamp(+d.hull.boxiness, ...LIMITS.boxiness);
  if (!['acrylic', 'aluminium', 'steel', 'composite'].includes(d.material.id)) d.material.id = 'acrylic';
  d.material.thickness = clamp(+d.material.thickness, ...LIMITS.thickness);
  if (!['fresh', 'brackish', 'salt'].includes(d.water.density)) d.water.density = 'salt';
  d.water.targetDepth = clamp(+d.water.targetDepth, ...LIMITS.depth);
  d.water.holdMinutes = clamp(+d.water.holdMinutes, ...LIMITS.hold);
  d.water.targetRangeKm = clamp(+d.water.targetRangeKm, ...LIMITS.range);
  if (!MISSIONS.some((m) => m.id === d.missionId)) d.missionId = 'm-kelp';
  d.ballast.tanks = (Array.isArray(d.ballast.tanks) ? d.ballast.tanks : []).slice(0, 3).map((t) => ({
    uid: t.uid || uid('tank'),
    volumeL: clamp(+t.volumeL, ...LIMITS.tankVolume),
    fill: clamp(+t.fill, ...LIMITS.tankFill),
    station: clamp(+t.station, ...LIMITS.tankStation),
    pumpLpm: clamp(+t.pumpLpm, ...LIMITS.pumpRate),
    pumpW: clamp(+t.pumpW, ...LIMITS.pumpPower),
    blow: !!t.blow,
  }));
  if (!d.ballast.tanks.length) d.ballast.tanks = [newTank(300)];
  if (!['lead', 'life', 'ion', 'fuel'].includes(d.energy.storage)) d.energy.storage = 'life';
  d.energy.capacityKwh = clamp(+d.energy.capacityKwh, ...LIMITS.capacity);
  d.energy.pitchRatio = clamp(+d.energy.pitchRatio, ...LIMITS.pitch);
  d.energy.blades = ([3, 4, 5].includes(+d.energy.blades) ? d.energy.blades : 3) as 3 | 4 | 5;
  d.hotel.airL = [0, 25, 75, 120].includes(+d.hotel.airL) ? +d.hotel.airL : 0;
  d.crew.count = Math.round(clamp(+d.crew.count, ...LIMITS.crew));
  d.crew.o2BottlesKg = clamp(+d.crew.o2BottlesKg, ...LIMITS.o2);
  d.crew.scrubberKg = clamp(+d.crew.scrubberKg, ...LIMITS.scrubber);
  d.payload = (Array.isArray(d.payload) ? d.payload : []).slice(0, 14).map((p) => ({
    uid: p.uid || uid('pay'),
    defId: String(p.defId),
    station: clamp(+p.station, ...LIMITS.tankStation),
    mount: normalizeMount(p.mount),
  }));
  d.trim = (Array.isArray(d.trim) ? d.trim : []).slice(0, 12).map((t) => ({
    uid: t.uid || uid('trim'),
    massKg: clamp(+t.massKg, ...LIMITS.trimMass),
    station: clamp(+t.station, ...LIMITS.tankStation),
    mount: normalizeMount(t.mount),
    fixed: !!t.fixed,
  }));
  d.layout = normalizeLayout(d.layout);
  d.livery = {
    palette: ['survey', 'navy', 'rescue', 'scientific'].includes(d.livery?.palette)
      ? d.livery.palette : 'survey',
    finish: ['matte', 'gloss', 'worn'].includes(d.livery?.finish) ? d.livery.finish : 'matte',
    showName: !!d.livery?.showName,
  };
  if (!d.id) d.id = uid('design');
  return d;
}

export function normalizeMount(m: unknown): MountBand {
  return ['keel', 'low', 'mid', 'high', 'deck'].includes(String(m))
    ? (m as MountBand) : 'mid';
}

function normalizeLayout(l: Design['layout'] | undefined): Design['layout'] {
  const out: Design['layout'] = {};
  if (!l) return out;
  for (const key of ['battery', 'motor', 'prop', 'lifeSupport', 'crew', 'hotel', 'air', 'beacon', 'skids'] as const) {
    const v = l[key];
    if (!v) continue;
    out[key] = {
      station: Number.isFinite(+v.station!) ? clamp(+v.station!, ...LIMITS.tankStation) : undefined,
      mount: v.mount ? normalizeMount(v.mount) : undefined,
    };
  }
  return out;
}

export function densityOf(d: Design): number {
  return DENSITIES[d.water.density] ?? 1025;
}

export function cloneDesign(d: Design): Design {
  return structuredClone(d);
}

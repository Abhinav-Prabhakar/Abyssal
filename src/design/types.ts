/** The whole product is a function of this object. Plain, versioned JSON. */

export type HullForm = 'capsule' | 'myring' | 'superellipse' | 'frame' | 'custom';
export type HullFamily = Exclude<HullForm, 'custom'>;
export type MaterialId = 'acrylic' | 'aluminium' | 'steel' | 'composite';
export type DensityId = 'fresh' | 'brackish' | 'salt';
export type StorageClass = 'lead' | 'life' | 'ion' | 'fuel';
export type MountBand = 'keel' | 'low' | 'mid' | 'high' | 'deck';
export type MissionId = 'm-kelp' | 'm-wreck' | 'm-vent' | 'm-transect';
export type LiveryId = 'survey' | 'navy' | 'rescue' | 'scientific';
export type FinishId = 'matte' | 'gloss' | 'worn';
export type TabId = 'hull' | 'mass' | 'ballast' | 'power' | 'crew' | 'water';
export type ViewId = '3d' | 'side' | 'section' | 'exploded';

export interface Tank {
  uid: string;
  volumeL: number;
  /** actual fraction of the tank filled with water; 0.02 is the residual */
  fill: number;
  /** longitudinal station, −0.5 (stern) … +0.5 (bow) */
  station: number;
  pumpLpm: number;
  pumpW: number;
  blow: boolean;
}

export interface Placed {
  uid: string;
  defId: string;
  station: number;
  mount: MountBand;
}

export interface Trim {
  uid: string;
  massKg: number;
  station: number;
  mount: MountBand;
  /** true for lead installed by the builder; false for user trim */
  fixed?: boolean;
}

export interface Layout {
  battery?: { station?: number; mount?: MountBand };
  motor?: { station?: number; mount?: MountBand };
  prop?: { station?: number; mount?: MountBand };
  lifeSupport?: { station?: number; mount?: MountBand };
  crew?: { station?: number; mount?: MountBand };
  hotel?: { station?: number; mount?: MountBand };
  air?: { station?: number; mount?: MountBand };
  beacon?: { station?: number; mount?: MountBand };
  skids?: { station?: number; mount?: MountBand };
}

export interface Design {
  v: 1;
  id: string;
  presetId?: string;
  name: string;
  hullNumber: string;
  missionId: MissionId;
  hull: {
    form: HullForm;
    length: number;
    diameter: number;
    noseTaper: number;
    tailTaper: number;
    noseFullness: number;
    boxiness: number;
  };
  material: { id: MaterialId; thickness: number };
  water: {
    density: DensityId;
    targetDepth: number;
    holdMinutes: number;
    targetRangeKm: number;
  };
  ballast: { tanks: Tank[] };
  energy: {
    storage: StorageClass;
    capacityKwh: number;
    motorId: string;
    propId: string;
    pitchRatio: number;
    blades: 3 | 4 | 5;
  };
  hotel: {
    lights: boolean;
    electronics: boolean;
    compressor: boolean;
    airL: number;
    beacon: boolean;
    skids: boolean;
  };
  crew: {
    count: number;
    o2BottlesKg: number;
    scrubberKg: number;
  };
  payload: Placed[];
  trim: Trim[];
  layout: Layout;
  livery: { palette: LiveryId; finish: FinishId; showName: boolean };
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface Station {
  s: number;
  x: number;
  a: number;
  b: number;
  p: number;
  area: number;
  perimeter: number;
  centroid: number;
}

export interface HullGeometry {
  form: HullFamily;
  length: number;
  diameter: number;
  volume: number;
  wettedArea: number;
  frontalArea: number;
  cbX: number;
  cbY: number;
  maxSectionArea: number;
  waterlineArea: number;
  waterlineI: number;
  draft: number;
  cp: number;
  block: number;
  stations: Station[];
  /** radius at a station in [0,1]; frame returns an equivalent hull radius */
  radiusAt(s: number): { a: number; b: number; p: number };
  /** submerged volume and centroid for a waterline height (from keel) */
  volumeBelow(h: number, samples?: number): number;
  centroidBelow(h: number): number;
  waterplaneAt(h: number): { area: number; i: number };
}

export interface MaterialDef {
  id: MaterialId;
  name: string;
  eGpa: number;
  yieldMpa: number;
  density: number;
  frameFactor: number;
  fabKcrM2: number;
  matKcrKg: number;
  look: { color: string; roughness: number; metalness: number; clearcoat: number };
}

export interface StorageDef {
  id: StorageClass;
  name: string;
  whKg: number;
  whL: number;
  kcrKwh: number;
  usable: number;
  cRate: number;
}

export interface ComponentDef {
  id: string;
  name: string;
  category:
    | 'tank' | 'battery' | 'motor' | 'prop' | 'lifeSupport'
    | 'payload' | 'hotel' | 'trim' | 'fitting';
  massKg: number;
  volumeL: number;
  costKcr: number;
  powerW: number;
  peakW?: number;
  station?: number;
  mount?: MountBand;
  tags?: string[];
  peakKw?: number;
  maxRpm?: number;
  crew?: number;
  o2Kg?: number;
  scrubberKg?: number;
  diameterM?: number;
  pitchRatio?: number;
  blades?: number;
  kind?: string;
  blurb: string;
}

export interface Mission {
  id: MissionId;
  name: string;
  depth: number;
  holdMinutes: number;
  crew: number;
  tags: string[];
  rangeKm: number;
  budgetKcr: number;
  density: DensityId;
}

export interface Issue {
  id: string;
  domain: 'buoyancy' | 'stability' | 'structure' | 'power' | 'life' | 'volume' | 'mission' | 'cost';
  title: string;
  why: string;
  formula: string;
  severity: 'blocker' | 'warning' | 'note';
  weight: number;
  detail?: string;
  fixes: Fix[];
}

export interface Fix {
  id: string;
  label: string;
  hint: string;
  apply: (d: Design) => Design;
}

export interface Score {
  dive: number;
  surface: number;
  stability: number;
  mission: number;
  total: number;
  verdict: 'pass' | 'marginal' | 'fail';
  limiting: string;
}

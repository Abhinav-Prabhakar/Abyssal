import type { Design, MissionId, Placed } from './types';
import { MISSIONS, MISSION_BY_ID } from './catalog';
import { emptyDesign, newTank, newTrim, uid } from './defaults';
import { analyzeMass } from './analysis/mass';

const pay = (defId: string, station: number, mount: Placed['mount'] = 'low'): Placed =>
  ({ uid: uid('pay'), defId, station, mount });

function base(id: string, name: string, hullNumber: string, missionId: MissionId): Design {
  const d = emptyDesign();
  const mission = MISSION_BY_ID.get(missionId) ?? MISSIONS[0]!;
  d.id = `preset-${id}`;
  d.presetId = id;
  d.name = name;
  d.hullNumber = hullNumber;
  d.missionId = missionId;
  d.water = {
    density: mission.density,
    targetDepth: mission.depth,
    holdMinutes: mission.holdMinutes,
    targetRangeKm: mission.rangeKm,
  };
  return d;
}

/**
 * Compute the lead needed so that either (a) full ballast leaves a chosen
 * reserve, or (b) neutral is reached at a chosen fill. This keeps every preset
 * self-consistent with the station table instead of trusting hand-written
 * masses.
 */
function withLead(
  d: Design,
  opts: { mode: 'netFull' | 'neutral'; value: number; mount: 'keel' | 'low' | 'mid' | 'high' | 'deck'; station?: number },
): Design {
  const empty = { ...d, trim: [] };
  const m = analyzeMass(empty);
  const lead = opts.mode === 'netFull'
    ? m.displacedKg - m.waterFullKg - opts.value - m.dryMassKg
    : m.displacedKg - opts.value * m.waterFullKg - m.dryMassKg;
  const massKg = Math.max(0, Math.round(lead / 10) * 10);
  const t = newTrim(massKg, opts.mount, opts.station ?? 0);
  t.fixed = true;
  return { ...d, trim: [t] };
}

const kelp = withLead((() => {
  const d = base('kelp', 'Kelp Skiff', 'KS-01', 'm-kelp');
  d.hull = { form: 'capsule', length: 3.4, diameter: 0.737, noseTaper: 0.35, tailTaper: 0.45, noseFullness: 2, boxiness: 4 };
  d.material = { id: 'acrylic', thickness: 12 };
  d.ballast.tanks = [{ ...newTank(780), fill: 0.02, station: 0.02, pumpLpm: 55, pumpW: 550, blow: true }];
  d.energy = { storage: 'life', capacityKwh: 2.4, motorId: 'mot-12', propId: 'prop-35', pitchRatio: 0.8, blades: 3 };
  d.hotel = { lights: true, electronics: true, compressor: false, airL: 25, beacon: true, skids: true };
  d.crew = { count: 1, o2BottlesKg: 0, scrubberKg: 0 };
  d.payload = [pay('pay-cam', 0.44)];
  d.layout = {
    battery: { station: -0.02, mount: 'low' },
    motor: { station: 0.35, mount: 'low' },
    lifeSupport: { station: -0.08, mount: 'mid' },
    crew: { station: 0.02, mount: 'mid' },
  };
  d.livery = { palette: 'survey', finish: 'matte', showName: true };
  return d;
})(), { mode: 'netFull', value: 63, mount: 'keel' });

const reef = withLead((() => {
  const d = base('reef', 'Reef Runner', 'RR-02', 'm-wreck');
  d.hull = { form: 'myring', length: 6.5, diameter: 1.2, noseTaper: 0.3, tailTaper: 0.35, noseFullness: 2, boxiness: 4 };
  d.material = { id: 'aluminium', thickness: 22 };
  d.ballast.tanks = [
    { ...newTank(900), fill: 0.02, station: -0.15, pumpLpm: 40, pumpW: 400, blow: true },
    { ...newTank(900), fill: 0.02, station: 0.15, pumpLpm: 40, pumpW: 400, blow: true },
  ];
  d.energy = { storage: 'life', capacityKwh: 10, motorId: 'mot-50', propId: 'prop-45', pitchRatio: 0.9, blades: 4 };
  d.hotel = { lights: true, electronics: true, compressor: false, airL: 75, beacon: true, skids: true };
  d.crew = { count: 2, o2BottlesKg: 0, scrubberKg: 0 };
  d.payload = [pay('pay-cam', 0.44), pay('pay-sonar', 0.45)];
  d.layout = {
    battery: { station: -0.02, mount: 'high' },
    motor: { station: 0.36, mount: 'low' },
    lifeSupport: { station: -0.08, mount: 'high' },
    crew: { station: 0.02, mount: 'deck' },
    air: { station: -0.1, mount: 'deck' },
  };
  d.livery = { palette: 'navy', finish: 'gloss', showName: true };
  return d;
})(), { mode: 'neutral', value: 0.5, mount: 'mid', station: 0 });

const crawler = withLead((() => {
  const d = base('crawler', 'Abyss Crawler', 'AC-03', 'm-vent');
  d.hull = { form: 'superellipse', length: 9, diameter: 1.6, noseTaper: 0.3, tailTaper: 0.35, noseFullness: 2, boxiness: 4 };
  d.material = { id: 'aluminium', thickness: 40 };
  d.ballast.tanks = [
    { ...newTank(1500), fill: 0.02, station: -0.08, pumpLpm: 90, pumpW: 900, blow: true },
    { ...newTank(1500), fill: 0.02, station: 0.08, pumpLpm: 90, pumpW: 900, blow: true },
  ];
  d.energy = { storage: 'life', capacityKwh: 20, motorId: 'mot-100', propId: 'prop-60', pitchRatio: 1.0, blades: 4 };
  d.hotel = { lights: true, electronics: true, compressor: true, airL: 120, beacon: true, skids: true };
  d.crew = { count: 3, o2BottlesKg: 0, scrubberKg: 0 };
  d.payload = [
    pay('pay-sidescan', 0.1), pay('pay-arm', 0.46),
    pay('pay-drop', -0.12, 'keel'), pay('pay-drop', -0.08, 'keel'),
    pay('pay-drop', 0.08, 'keel'), pay('pay-drop', 0.12, 'keel'),
  ];
  d.layout = {
    battery: { station: -0.05, mount: 'low' },
    motor: { station: 0.37, mount: 'low' },
    lifeSupport: { station: -0.1, mount: 'mid' },
    crew: { station: 0.02, mount: 'mid' },
  };
  d.livery = { palette: 'scientific', finish: 'worn', showName: true };
  return d;
})(), { mode: 'neutral', value: 0.5, mount: 'keel' });

const frame = withLead((() => {
  const d = base('frame', 'Frame AUV', 'FA-04', 'm-transect');
  d.hull = { form: 'frame', length: 3.2, diameter: 0.6, noseTaper: 0.3, tailTaper: 0.35, noseFullness: 2, boxiness: 3 };
  d.material = { id: 'composite', thickness: 8 };
  d.ballast.tanks = [{ ...newTank(60), fill: 0.02, station: 0, pumpLpm: 8, pumpW: 80, blow: true }];
  d.energy = { storage: 'ion', capacityKwh: 3, motorId: 'mot-06', propId: 'prop-20', pitchRatio: 0.8, blades: 3 };
  d.hotel = { lights: false, electronics: true, compressor: false, airL: 25, beacon: true, skids: false };
  d.crew = { count: 0, o2BottlesKg: 0, scrubberKg: 0 };
  d.payload = [pay('pay-sidescan', 0.1), pay('pay-ctd', 0.34)];
  d.layout = {
    battery: { station: -0.06, mount: 'low' },
    motor: { station: 0.35, mount: 'low' },
  };
  d.livery = { palette: 'rescue', finish: 'worn', showName: true };
  return d;
})(), { mode: 'neutral', value: 0.5, mount: 'keel' });

export const PRESETS: Design[] = [kelp, reef, crawler, frame];

export const PRESET_META = [
  { id: 'kelp', name: 'Kelp Skiff', index: '01', line: 'Cheap, tender, cheerful.', flaw: '63 kg light at full flood' },
  { id: 'reef', name: 'Reef Runner', index: '02', line: 'The all-rounder.', flaw: 'CG above CB' },
  { id: 'crawler', name: 'Abyss Crawler', index: '03', line: 'Heavy, stable, slow.', flaw: 'strength at 320 m' },
  { id: 'frame', name: 'Frame AUV', index: '04', line: 'No crew, all battery.', flaw: '41 min endurance' },
];

export function presetById(id: string): Design | null {
  const p = PRESETS.find((x) => x.presetId === id);
  return p ? structuredClone(p) : null;
}

export function randomHullNumber(): string {
  return `Y-${String(Math.floor(Math.random() * 900) + 100)}`;
}

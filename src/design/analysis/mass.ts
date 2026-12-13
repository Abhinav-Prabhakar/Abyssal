import type { Design, MountBand } from '../types';
import { BY_ID, MATERIALS, MISSIONS, STORAGE, tankDef } from '../catalog';
import { densityOf } from '../defaults';
import { buildHull, hullMassOf, type HullGeometry, type HullMassResult } from './hull';

export type MassGroup =
  | 'Hull' | 'Ballast tanks' | 'Battery' | 'Propulsion' | 'Life support'
  | 'Crew' | 'Payload' | 'Trim' | 'Hotel';

export interface MassItem {
  key: string;
  group: MassGroup;
  name: string;
  detail?: string;
  massKg: number;
  station: number;
  mount: MountBand;
  costKcr: number;
  volumeL: number;
  powerW: number;
  uid?: string;
  defId?: string;
  fixed?: boolean;
}

export interface MassResult {
  hull: HullGeometry;
  hullMass: HullMassResult;
  items: MassItem[];
  dryMassKg: number;
  dryCostKcr: number;
  waterKg: number;
  waterFullKg: number;
  waterEmptyKg: number;
  allUpKg: number;
  displacedKg: number;
  displacedVolume: number;
  netKg: number;
  netFullKg: number;
  netEmptyKg: number;
  cgX: number;
  cgY: number;
  cbX: number;
  cbY: number;
  bg: number;
  trimKgM: number;
  waterline: {
    draft: number;
    gm: number;
    kb: number;
    bm: number;
    waterplaneArea: number;
    waterplaneI: number;
    aw: number;
  };
  tankLitre: number;
  tankWaterL: number;
  neutralFill: number;
  habitableVolumeL: number;
  equipmentVolumeL: number;
  crewVolumePerPerson: number;
  lsUnit: { id: string; name: string; crew: number; massKg: number; powerW: number; o2Kg: number; scrubberKg: number } | null;
  powerHotelW: number;
  powerPayloadW: number;
}

export function mountHeight(m: MountBand, diameter: number): number {
  const D = diameter;
  switch (m) {
    case 'keel': return 0.04 * D;
    case 'low': return 0.22 * D;
    case 'deck': return 1.1 * D;
    case 'high': return 0.78 * D;
    default: return 0.5 * D;
  }
}

export function lsForCrew(count: number) {
  if (count <= 0) return null;
  const units = [1, 2, 4, 6];
  const n = units.find((u) => u >= count) ?? 6;
  const def = BY_ID.get(`ls-${n}`)!;
  return {
    id: def.id,
    name: def.name,
    crew: n,
    massKg: def.massKg,
    powerW: def.powerW,
    o2Kg: def.o2Kg ?? 2.52 * n,
    scrubberKg: def.scrubberKg ?? 3 * n,
  };
}

export function storageMass(d: Design): number {
  const s = STORAGE.find((x) => x.id === d.energy.storage) ?? STORAGE[1]!;
  return (d.energy.capacityKwh * 1000) / s.whKg;
}

export function analyzeMass(d: Design, providedHull?: HullGeometry): MassResult {
  const hull = providedHull ?? buildHull(d);
  const hullMass = hullMassOf(hull, d);
  const rho = densityOf(d);
  const L = d.hull.length;
  const D = d.hull.diameter;
  const items: MassItem[] = [];

  items.push({
    key: 'hull', group: 'Hull', name: 'Hull shell & appendages',
    detail: `${MATERIALS.find((m) => m.id === d.material.id)?.name ?? ''} · ${d.material.thickness} mm`,
    massKg: hullMass.totalKg, station: 0, mount: 'mid',
    costKcr: hullMass.costKcr, volumeL: 0, powerW: 0, fixed: true,
  });

  d.ballast.tanks.forEach((t, i) => {
    const def = tankDef(t.volumeL);
    items.push({
      key: `tank-${t.uid}`, group: 'Ballast tanks', name: `Tank ${i + 1} · ${Math.round(t.volumeL)} L`,
      detail: `${Math.round(t.fill * 100)}% flooded`, massKg: def.massKg,
      station: t.station, mount: 'low', costKcr: def.costKcr,
      volumeL: t.volumeL * 1.06, powerW: 0, uid: t.uid, defId: def.id, fixed: true,
    });
  });

  const batS = STORAGE.find((s) => s.id === d.energy.storage) ?? STORAGE[1]!;
  const batMass = storageMass(d);
  items.push({
    key: 'battery', group: 'Battery', name: `${batS.name} pack · ${d.energy.capacityKwh.toFixed(1)} kWh`,
    detail: `${Math.round(batMass)} kg · ${Math.round((d.energy.capacityKwh * 1000) / batS.whL)} L`,
    massKg: batMass,
    station: d.layout.battery?.station ?? -0.02,
    mount: d.layout.battery?.mount ?? 'low',
    costKcr: d.energy.capacityKwh * batS.kcrKwh,
    volumeL: (d.energy.capacityKwh * 1000) / batS.whL, powerW: 0,
  });

  const motor = BY_ID.get(d.energy.motorId) ?? BY_ID.get('mot-12')!;
  const prop = BY_ID.get(d.energy.propId) ?? BY_ID.get('prop-35')!;
  items.push({
    key: 'motor', group: 'Propulsion', name: motor.name,
    detail: `${motor.peakKw ?? 1.8} kW peak`, massKg: motor.massKg,
    station: d.layout.motor?.station ?? motor.station ?? 0.35,
    mount: d.layout.motor?.mount ?? 'low',
    costKcr: motor.costKcr, volumeL: motor.volumeL, powerW: 0,
  });
  items.push({
    key: 'prop', group: 'Propulsion', name: prop.name,
    detail: `pitch ${d.energy.pitchRatio.toFixed(2)} D`, massKg: prop.massKg,
    station: d.layout.prop?.station ?? prop.station ?? 0.47,
    mount: d.layout.prop?.mount ?? 'mid',
    costKcr: prop.costKcr, volumeL: prop.volumeL, powerW: 0,
  });

  const ls = lsForCrew(d.crew.count);
  if (ls) {
    items.push({
      key: 'ls', group: 'Life support', name: ls.name,
      detail: `72 h · ${ls.powerW} W`, massKg: ls.massKg,
      station: d.layout.lifeSupport?.station ?? -0.08,
      mount: d.layout.lifeSupport?.mount ?? 'mid',
      costKcr: BY_ID.get(ls.id)?.costKcr ?? 0,
      volumeL: BY_ID.get(ls.id)?.volumeL ?? 0, powerW: ls.powerW,
    });
  }

  if (d.crew.count > 0) {
    items.push({
      key: 'crew', group: 'Crew', name: `${d.crew.count} × crew + gear`,
      detail: '95 kg each', massKg: d.crew.count * 95,
      station: d.layout.crew?.station ?? 0.02,
      mount: d.layout.crew?.mount ?? 'mid',
      costKcr: 0, volumeL: 0, powerW: 0,
    });
  }

  d.payload.forEach((p) => {
    const def = BY_ID.get(p.defId);
    if (!def) return;
    items.push({
      key: `pay-${p.uid}`, group: 'Payload', name: def.name,
      detail: def.tags?.join(' · '), massKg: def.massKg,
      station: p.station, mount: p.mount, costKcr: def.costKcr,
      volumeL: def.volumeL, powerW: def.powerW, uid: p.uid, defId: p.defId,
    });
  });

  d.trim.forEach((t, i) => {
    if (t.massKg <= 0) return;
    items.push({
      key: `trim-${t.uid}`, group: 'Trim', name: `Lead trim · ${Math.round(t.massKg)} kg`,
      detail: i === 0 ? 'fixed ballast' : 'adjustable', massKg: t.massKg,
      station: t.station, mount: t.mount, costKcr: t.massKg * 0.002,
      volumeL: t.massKg / 11.3, powerW: 0, uid: t.uid, fixed: t.fixed,
    });
  });

  const hotel = d.hotel;
  const hotelDefs: Array<[boolean, string]> = [
    [hotel.lights, 'hot-lights'],
    [hotel.electronics, 'hot-elec'],
    [hotel.compressor, 'hot-comp'],
    [hotel.beacon, 'hot-beacon'],
    [hotel.skids, 'fit-skid'],
  ];
  hotelDefs.forEach(([on, id]) => {
    if (!on) return;
    const def = BY_ID.get(id);
    if (!def) return;
    items.push({
      key: id, group: 'Hotel', name: def.name,
      detail: def.kind === 'compressor' ? 'recharge only' : '',
      massKg: def.massKg, station: def.station ?? 0.1, mount: def.mount ?? 'mid',
      costKcr: def.costKcr, volumeL: def.volumeL, powerW: def.powerW, defId: id,
    });
  });
  if (hotel.airL > 0) {
    const airId = hotel.airL >= 120 ? 'hot-air-120' : hotel.airL >= 75 ? 'hot-air-75' : 'hot-air';
    const def = BY_ID.get(airId)!;
    items.push({
      key: 'air', group: 'Hotel', name: def.name,
      detail: `${(hotel.airL * 200).toLocaleString('en-US')} free litres`,
      massKg: def.massKg,
      station: d.layout.air?.station ?? -0.2,
      mount: d.layout.air?.mount ?? 'low',
      costKcr: def.costKcr, volumeL: def.volumeL, powerW: 0, defId: airId,
    });
  }

  const dryMassKg = items.reduce((a, i) => a + i.massKg, 0);
  const dryCostKcr = items.reduce((a, i) => a + i.costKcr, 0);
  const tankLitre = d.ballast.tanks.reduce((a, t) => a + t.volumeL, 0);
  const tankWaterL = d.ballast.tanks.reduce((a, t) => a + t.volumeL * t.fill, 0);
  const waterKg = (tankWaterL / 1000) * rho;
  const waterFullKg = (tankLitre / 1000) * rho;
  const waterEmptyKg = waterFullKg * 0.02;

  const cgX = items.reduce((a, i) => a + i.massKg * i.station * L, 0) / Math.max(1e-9, dryMassKg);
  // ballast water is part of the boat when she is trimmed
  const allUpKg = dryMassKg + waterKg;
  const waterCgX = d.ballast.tanks.reduce((a, t) => a + (t.volumeL * t.fill / 1000) * rho * t.station * L, 0) / Math.max(1e-9, waterKg);
  const cgAllX = (dryMassKg * cgX + waterKg * waterCgX) / Math.max(1e-9, allUpKg);
  const cgY = items.reduce((a, i) => a + i.massKg * mountHeight(i.mount, D), 0)
    / Math.max(1e-9, dryMassKg);
  // the water in each tank sits at the tank mount band
  const waterY = d.ballast.tanks.reduce((a, t) => a + (t.volumeL * t.fill / 1000) * rho * mountHeight('low', D), 0)
    / Math.max(1e-9, waterKg);
  const cgAllY = (dryMassKg * cgY + waterKg * waterY) / Math.max(1e-9, allUpKg);

  const displacedVolume = hull.volume;
  const displacedKg = displacedVolume * rho;
  const netKg = displacedKg - allUpKg;
  const netFullKg = displacedKg - (dryMassKg + waterFullKg);
  const netEmptyKg = displacedKg - (dryMassKg + waterEmptyKg);
  const bg = hull.cbY - cgAllY;
  const trimKgM = allUpKg * (cgAllX - hull.cbX);

  // surfaced waterline
  let draft = 0;
  let gm = 0;
  let kb = 0;
  let bm = 0;
  let waterplaneArea = 0;
  let waterplaneI = 0;
  if (allUpKg < displacedKg && allUpKg > 1) {
    const target = allUpKg / rho;
    let lo = 0;
    let hi = D * 1.1;
    for (let i = 0; i < 28; i++) {
      const mid = (lo + hi) / 2;
      if (hull.volumeBelow(mid) < target) lo = mid; else hi = mid;
    }
    draft = (lo + hi) / 2;
    kb = hull.centroidBelow(draft);
    const wp = hull.waterplaneAt(draft);
    waterplaneArea = wp.area;
    waterplaneI = wp.i;
    const vSub = hull.volumeBelow(draft);
    bm = wp.i / Math.max(0.01, vSub);
    gm = kb + bm - cgAllY;
  } else if (allUpKg >= displacedKg) {
    draft = D;
    kb = hull.cbY;
    gm = bg;
  }

  const neededWater = Math.max(0, (displacedKg - dryMassKg) / rho);
  const neutralFill = tankLitre > 0 ? Math.min(1, Math.max(0.02, (neededWater * 1000) / tankLitre)) : 0;

  const equipmentVolumeL = items
    .filter((i) => i.group !== 'Ballast tanks')
    .reduce((a, i) => a + i.volumeL, 0);
  const habitableVolumeL = Math.max(0, 0.82 * hull.volume * 1000 - equipmentVolumeL);
  const crewVolumePerPerson = d.crew.count > 0 ? habitableVolumeL / 1000 / d.crew.count : 0;

  const powerPayloadW = d.payload.reduce((a, p) => a + (BY_ID.get(p.defId)?.powerW ?? 0), 0);
  const powerHotelW = items
    .filter((i) => i.group === 'Hotel' || i.key === 'ls')
    .reduce((a, i) => a + i.powerW, 0);

  return {
    hull, hullMass, items, dryMassKg, dryCostKcr, waterKg, waterFullKg, waterEmptyKg,
    allUpKg, displacedKg, displacedVolume, netKg, netFullKg, netEmptyKg,
    cgX: cgAllX, cgY: cgAllY, cbX: hull.cbX, cbY: hull.cbY, bg, trimKgM, waterline:
      { draft, gm, kb, bm, waterplaneArea, waterplaneI, aw: waterplaneArea },
    tankLitre, tankWaterL, neutralFill, habitableVolumeL, equipmentVolumeL,
    crewVolumePerPerson, lsUnit: ls, powerHotelW, powerPayloadW,
  };
}

export function missionOf(d: Design) {
  return MISSIONS.find((m) => m.id === d.missionId) ?? MISSIONS[0]!;
}

import type { Design, MountBand, Placed } from '../types';
import { clamp, newTank, newTrim, uid } from '../defaults';
import { BY_ID } from '../catalog';
import { buildHull } from '../analysis/hull';

export function withTanks(d: Design, tanks: Design['ballast']['tanks']): Design {
  return { ...d, ballast: { ...d.ballast, tanks } };
}

export function addTankVolume(d: Design, litres: number, station = -0.05): Design {
  const add = Math.max(10, Math.round(litres));
  if (d.ballast.tanks.length < 3) {
    const t = newTank(add);
    t.station = station;
    t.fill = 0.02;
    return withTanks(d, [...d.ballast.tanks, t]);
  }
  const tanks = d.ballast.tanks.map((t, i) =>
    i === d.ballast.tanks.length - 1 ? { ...t, volumeL: clamp(t.volumeL + add, 20, 2500) } : t);
  return withTanks(d, tanks);
}

export function removeTankVolume(d: Design, litres: number): Design {
  let left = litres;
  const tanks = [...d.ballast.tanks].reverse().map((t) => {
    if (left <= 0) return t;
    const cut = Math.min(left, t.volumeL - 20);
    left -= cut;
    return { ...t, volumeL: t.volumeL - cut };
  }).reverse().filter((t) => t.volumeL >= 20);
  return withTanks(d, tanks.length ? tanks : [newTank(60)]);
}

export function addTrim(d: Design, massKg: number, mount: MountBand = 'keel', station = 0): Design {
  const t = newTrim(Math.max(1, Math.round(massKg)), mount, station);
  return { ...d, trim: [...d.trim, t] };
}

export function removeTrimMass(d: Design, massKg: number): Design {
  let left = massKg;
  const trim = [...d.trim]
    .sort((a, b) => b.massKg - a.massKg)
    .map((t) => {
      if (left <= 0) return t;
      const cut = Math.min(left, t.massKg);
      left -= cut;
      return { ...t, massKg: Math.round((t.massKg - cut) * 10) / 10 };
    })
    .filter((t) => t.massKg > 0.5);
  return { ...d, trim };
}

/** Move up to `massKg` of non-keel lead down to the keel. */
export function moveTrimToKeel(d: Design, massKg: number): Design {
  let left = Math.max(0, massKg);
  let moved = 0;
  let keelMass = d.trim.filter((t) => t.mount === 'keel').reduce((a, t) => a + t.massKg, 0);
  const trim = [...d.trim].map((t) => {
    if (left <= 0 || t.mount === 'keel') return t;
    const cut = Math.min(left, t.massKg);
    left -= cut;
    moved += cut;
    return { ...t, massKg: Math.round((t.massKg - cut) * 100) / 100 };
  }).filter((t) => t.massKg > 0.01);
  if (moved > 0) {
    keelMass += moved;
    trim.push({ ...newTrim(Math.round(moved), 'keel', 0), fixed: true });
  }
  return { ...d, trim };
}

export function moveTrimMass(d: Design, deltaKg: number, station: number, mount: MountBand): Design {
  const t = newTrim(Math.abs(Math.round(deltaKg)), mount, station);
  return { ...d, trim: [...d.trim, t] };
}

export function setItemMount(d: Design, key: 'battery' | 'motor' | 'lifeSupport' | 'crew', mount: MountBand): Design {
  return { ...d, layout: { ...d.layout, [key]: { ...(d.layout[key] ?? {}), mount } } };
}

export function setItemStation(d: Design, key: keyof Design['layout'], station: number): Design {
  return { ...d, layout: { ...d.layout, [key]: { ...(d.layout[key] ?? {}), station } } };
}

export function setAir(d: Design, litres: number): Design {
  const airL = [0, 25, 75, 120].find((l) => l >= litres) ?? 120;
  return { ...d, hotel: { ...d.hotel, airL } };
}

export function setThickness(d: Design, mm: number): Design {
  return { ...d, material: { ...d.material, thickness: clamp(Math.round(mm), 3, 80) } };
}

export function setCapacity(d: Design, kwh: number): Design {
  return { ...d, energy: { ...d.energy, capacityKwh: +clamp(kwh, 0.5, 40).toFixed(1) } };
}

export function setDiameter(d: Design, diameter: number): Design {
  return { ...d, hull: { ...d.hull, diameter: +clamp(diameter, 0.4, 3.4).toFixed(3) } };
}

export function growHullForVolume(d: Design, deltaVolumeM3: number): Design {
  const V = buildHull(d).volume;
  if (V <= 0) return d;
  const newD = d.hull.diameter * Math.sqrt((V + deltaVolumeM3) / V);
  return setDiameter(d, newD);
}

export function shiftTrim(d: Design, deltaStation: number): Design {
  return {
    ...d,
    trim: d.trim.map((t) => ({
      ...t,
      station: clamp(t.station + deltaStation, -0.5, 0.5),
    })),
  };
}

export function addPayload(d: Design, defId: string, count = 1): Design {
  const def = BY_ID.get(defId);
  if (!def) return d;
  const added: Placed[] = [];
  for (let i = 0; i < count; i++) {
    added.push({
      uid: uid('pay'),
      defId,
      station: def.station ?? 0.1,
      mount: def.mount ?? 'low',
    });
  }
  return { ...d, payload: [...d.payload, ...added] };
}

export function removePayload(d: Design, uidToRemove: string): Design {
  return { ...d, payload: d.payload.filter((p) => p.uid !== uidToRemove) };
}

export function removeHeaviestPayload(d: Design): Design {
  const sorted = [...d.payload].sort((a, b) => (BY_ID.get(b.defId)?.massKg ?? 0) - (BY_ID.get(a.defId)?.massKg ?? 0));
  const first = sorted[0];
  return first ? removePayload(d, first.uid) : d;
}

export function setTankStation(d: Design, tankUid: string, station: number): Design {
  return withTanks(d, d.ballast.tanks.map((t) => t.uid === tankUid ? { ...t, station } : t));
}

export function fitBlow(d: Design): Design {
  const tanks = [...d.ballast.tanks].sort((a, b) => b.volumeL - a.volumeL);
  const largest = tanks[0];
  if (!largest) return d;
  return withTanks(d, d.ballast.tanks.map((t) => t.uid === largest.uid ? { ...t, blow: true } : t));
}

export function fillTanks(d: Design, fill: number): Design {
  return withTanks(d, d.ballast.tanks.map((t) => ({ ...t, fill: clamp(fill, 0.02, 1) })));
}

export function setCrew(d: Design, count: number): Design {
  return { ...d, crew: { ...d.crew, count: clamp(Math.round(count), 0, 6) } };
}

export function nextMotor(d: Design, up = true): Design {
  const order = ['mot-06', 'mot-12', 'mot-25', 'mot-50', 'mot-100', 'mot-180'];
  const i = Math.max(0, order.indexOf(d.energy.motorId));
  const j = clamp(i + (up ? 1 : -1), 0, order.length - 1);
  return { ...d, energy: { ...d.energy, motorId: order[j]! } };
}

export function nextProp(d: Design, up = true): Design {
  const order = ['prop-20', 'prop-28', 'prop-35', 'prop-45', 'prop-60', 'prop-90'];
  const i = Math.max(0, order.indexOf(d.energy.propId));
  const j = clamp(i + (up ? 1 : -1), 0, order.length - 1);
  const def = BY_ID.get(order[j]!)!;
  return {
    ...d,
    energy: {
      ...d.energy,
      propId: def.id,
      pitchRatio: def.pitchRatio ?? d.energy.pitchRatio,
      blades: (def.blades ?? d.energy.blades) as 3 | 4 | 5,
    },
  };
}

export function setStorage(d: Design, storage: Design['energy']['storage']): Design {
  return { ...d, energy: { ...d.energy, storage } };
}

export function toggleHotel(d: Design, key: 'lights' | 'electronics' | 'compressor' | 'beacon' | 'skids'): Design {
  return { ...d, hotel: { ...d.hotel, [key]: !d.hotel[key] } };
}

export function volumeToGrow(m: { displacedVolume: number; hull: ReturnType<typeof buildHull> }, deficitKg: number): number {
  return deficitKg / 1025;
}

export function setTankField<K extends keyof Design['ballast']['tanks'][number]>(
  d: Design, tankUid: string, key: K, value: Design['ballast']['tanks'][number][K],
): Design {
  return withTanks(d, d.ballast.tanks.map((t) => t.uid === tankUid ? { ...t, [key]: value } : t));
}

export function removeTank(d: Design, tankUid: string): Design {
  if (d.ballast.tanks.length <= 1) return d;
  return withTanks(d, d.ballast.tanks.filter((t) => t.uid !== tankUid));
}

export function setTrimMount(d: Design, trimUid: string, mount: MountBand): Design {
  return { ...d, trim: d.trim.map((t) => t.uid === trimUid ? { ...t, mount } : t) };
}

export function setTrimMass(d: Design, trimUid: string, massKg: number): Design {
  return { ...d, trim: d.trim.map((t) => t.uid === trimUid ? { ...t, massKg: clamp(massKg, 0, 30000) } : t) };
}

export function removeTrim(d: Design, trimUid: string): Design {
  return { ...d, trim: d.trim.filter((t) => t.uid !== trimUid) };
}

export function setLayoutStation(d: Design, key: keyof Design['layout'], station: number): Design {
  return { ...d, layout: { ...d.layout, [key]: { ...(d.layout[key] ?? {}), station } } };
}

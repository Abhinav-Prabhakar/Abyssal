import type { Design } from '../types';
import { BY_ID, DENSITIES, STORAGE, propDef } from '../catalog';
import { dragAt, type HullGeometry } from './hull';
import type { MassResult } from './mass';

const G = 9.81;

export interface PowerResult {
  motorName: string;
  motorContKw: number;
  motorPeakKw: number;
  motorMaxRpm: number;
  propName: string;
  propDiameter: number;
  pitchRatio: number;
  blades: number;
  storageName: string;
  packKwh: number;
  usableKwh: number;
  packMaxW: number;
  hotelW: number;
  payloadW: number;
  auxW: number;
  lsW: number;
  topSpeedMs: number;
  topSpeedKn: number;
  cruiseMs: number;
  cruiseKn: number;
  rpm: number;
  slip: number;
  etaProp: number;
  cavitating: boolean;
  cavitationMargin: number;
  enduranceH: number;
  rangeKm: number;
  missionHours: number;
  missionEnergyKwh: number;
  energyNeedKwh: number;
  energyBreakdown: { propulsionKwh: number; hotelKwh: number; ballastKwh: number; reserveKwh: number };
  o2Hours: number;
  co2Hours: number;
  elecHours: number;
  lsHours: number;
  o2Kg: number;
  scrubberKg: number;
  hull: HullGeometry;
}

function solveTopSpeed(d: Design, hull: HullGeometry, shaftW: number, rpmMax: number) {
  const prop = propDef(d.energy.propId);
  const D = prop.diameterM ?? 0.35;
  const rho = DENSITIES[d.water.density];
  const j0 = d.energy.pitchRatio;
  const kT = 0.5 + 0.03 * (d.energy.blades - 3);
  const kQ = 0.07;
  const nMax = rpmMax / 60;
  const nBollard = Math.max(0.5, Math.min(nMax,
    Math.sqrt(Math.max(1, shaftW) / (2 * Math.PI * kQ * rho * Math.pow(D, 5)))));
  const thrustStatic = kT * rho * nBollard * nBollard * Math.pow(D, 4);
  const etaProp = Math.max(0.24, Math.min(0.6,
    0.34 + 0.035 * (d.energy.blades - 3) + 0.12 * (j0 - 0.8)));
  const thrust = (v: number) => Math.min(
    thrustStatic,
    (Math.max(1, shaftW) * etaProp) / Math.max(0.25, v),
  );
  let lo = 0.02;
  let hi = 6;
  for (let i = 0; i < 34; i++) {
    const mid = (lo + hi) / 2;
    if (thrust(mid) - dragAt(hull, d, mid).resistance > 0) lo = mid; else hi = mid;
  }
  const v = (lo + hi) / 2;
  const n = nBollard;
  const J = v / Math.max(1e-6, n * D);
  return { v, n, J, eta: etaProp };
}

function bestRangeSpeed(d: Design, hull: HullGeometry, top: number, auxW: number, eta: number): { v: number; propW: number } {
  const etaTotal = Math.max(0.2, eta * 0.94);
  let bestV = top * 0.6;
  let best = Infinity;
  const N = 90;
  for (let i = 1; i <= N; i++) {
    const v = (top * 0.98 * i) / N;
    const propW = (dragAt(hull, d, v).resistance * v) / etaTotal;
    const cost = (propW + auxW) / v;
    if (cost < best) { best = cost; bestV = v; }
  }
  const propW = (dragAt(hull, d, bestV).resistance * bestV) / etaTotal;
  return { v: bestV, propW };
}

export function analyzePower(d: Design, m: MassResult): PowerResult {
  const hull = m.hull;
  const motor = BY_ID.get(d.energy.motorId) ?? BY_ID.get('mot-12')!;
  const prop = BY_ID.get(d.energy.propId) ?? BY_ID.get('prop-35')!;
  const storage = STORAGE.find((s) => s.id === d.energy.storage) ?? STORAGE[1]!;
  const definedKw = motor.id === 'mot-06' ? 0.6 : motor.id === 'mot-12' ? 1.2
    : motor.id === 'mot-25' ? 2.5 : motor.id === 'mot-50' ? 5
      : motor.id === 'mot-100' ? 10 : 18;
  const shaftW = definedKw * 1000 * 0.9 * 0.94;

  const packKwh = d.energy.capacityKwh;
  const usableKwh = packKwh * storage.usable;
  const packMaxW = packKwh * storage.cRate * 1000;

  const lsW = m.lsUnit?.powerW ?? 0;
  const hotelW = (d.hotel.lights ? 40 : 0)
    + (d.hotel.electronics ? 90 : 0)
    + (d.hotel.beacon ? 5 : 0)
    + (d.hotel.compressor ? 0 : 0);
  const payloadW = m.powerPayloadW;
  const auxW = hotelW + payloadW + lsW;

  const top = solveTopSpeed(d, hull, shaftW, motor.maxRpm ?? 2500);
  const cruise = bestRangeSpeed(d, hull, top.v, auxW, top.eta);
  const cruiseEta = Math.max(0.2, top.eta * 0.94);
  const enduranceH = usableKwh > 0 ? usableKwh / Math.max(1, (cruise.propW + auxW) / 1000) : 0;
  const rangeKm = cruise.v * 3.6 * enduranceH;

  const rho = DENSITIES[d.water.density];
  const pumpKwh = (rho * G * Math.max(1, d.water.targetDepth) * (m.tankLitre / 1000) / 0.55) / 3.6e6;
  const holdKwh = (auxW * d.water.holdMinutes) / 60000;
  const transitHours = d.water.targetRangeKm / Math.max(0.1, cruise.v * 3.6);
  const transitKwh = ((cruise.propW + auxW) * transitHours) / 1000;
  const reserveKwh = usableKwh * 0.1;
  const energyBreakdown = {
    propulsionKwh: transitKwh,
    hotelKwh: holdKwh,
    ballastKwh: pumpKwh,
    reserveKwh,
  };
  const missionEnergyKwh = transitKwh + holdKwh + pumpKwh + reserveKwh;
  const missionHours = transitHours + d.water.holdMinutes / 60 + 0.2;

  const o2Kg = (m.lsUnit?.o2Kg ?? 0) + d.crew.o2BottlesKg;
  const scrubberKg = (m.lsUnit?.scrubberKg ?? 0) + d.crew.scrubberKg;
  const o2Hours = d.crew.count > 0 ? (o2Kg / (0.84 * d.crew.count)) * 24 : Infinity;
  const co2Hours = d.crew.count > 0 ? (scrubberKg / (1.0 * d.crew.count)) * 24 : Infinity;
  const elecHours = auxW > 0 ? (usableKwh * 1000) / auxW : Infinity;
  const lsHours = Math.min(o2Hours, co2Hours);

  const sigma = (101325 + rho * G * d.water.targetDepth - 2300)
    / Math.max(1, 0.5 * rho * top.v * top.v);
  const tau = (0.5 * rho * top.v * top.v * hull.frontalArea * 0.18)
    / Math.max(1e-6, 0.5 * rho * top.v * top.v * Math.PI * Math.pow(prop.diameterM ?? 0.35, 2) / 4);
  const cavitating = tau > 0.5 * sigma;
  const slip = 1 - top.v / Math.max(1e-6, top.n * 60 * d.energy.pitchRatio * (prop.diameterM ?? 0.35) / 60);

  return {
    motorName: motor.name, motorContKw: definedKw, motorPeakKw: motor.peakKw ?? definedKw * 1.5,
    motorMaxRpm: motor.maxRpm ?? 2500,
    propName: prop.name, propDiameter: prop.diameterM ?? 0.35,
    pitchRatio: d.energy.pitchRatio, blades: d.energy.blades,
    storageName: storage.name, packKwh, usableKwh, packMaxW,
    hotelW, payloadW, auxW, lsW,
    topSpeedMs: top.v, topSpeedKn: top.v * 1.94384,
    cruiseMs: cruise.v, cruiseKn: cruise.v * 1.94384,
    rpm: top.n * 60, slip, etaProp: top.eta,
    cavitating, cavitationMargin: tau / Math.max(1e-9, 0.5 * sigma),
    enduranceH, rangeKm, missionHours, missionEnergyKwh, energyNeedKwh: missionEnergyKwh,
    energyBreakdown, o2Hours, co2Hours, elecHours, lsHours, o2Kg, scrubberKg, hull,
  };
}

export function missionEnergyRatio(p: PowerResult): number {
  return p.missionEnergyKwh / Math.max(1e-6, p.usableKwh);
}

export function fmtDuration(hours: number): string {
  if (!Number.isFinite(hours)) return 'unlimited';
  if (hours <= 0) return '0 min';
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  const h = Math.floor(hours);
  const min = Math.round((hours - h) * 60);
  return min ? `${h} h ${min} min` : `${h} h`;
}

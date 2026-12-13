import type { Design } from '../types';
import { BY_ID, MISSION_BY_ID } from '../catalog';
import type { MassResult } from './mass';
import type { PowerResult } from './power';
import type { StrengthResult } from './hull';

export interface MissionCheck {
  id: 'depth' | 'hold' | 'crew' | 'payload' | 'range' | 'budget';
  label: string;
  pass: boolean;
  detail: string;
  target: string;
}

export function missionOf(d: Design) {
  return MISSION_BY_ID.get(d.missionId) ?? MISSION_BY_ID.get('m-kelp')!;
}

export function missionChecks(
  d: Design,
  m: MassResult,
  p: PowerResult,
  s: StrengthResult,
): MissionCheck[] {
  const mission = missionOf(d);
  const present = new Set<string>();
  for (const pl of d.payload) {
    const def = BY_ID.get(pl.defId);
    def?.tags?.forEach((t) => present.add(t));
  }
  const missing = mission.tags.filter((t) => !present.has(t));
  const volumeOk = d.crew.count === 0 || m.crewVolumePerPerson >= 0.9;
  const crewOk = d.crew.count >= mission.crew && volumeOk;
  const requiredRange = mission.rangeKm / 0.85;
  const energyOk = p.missionEnergyKwh * 1.05 <= p.usableKwh;
  return [
    {
      id: 'depth',
      label: 'Depth',
      pass: s.si >= 85,
      detail: `SI ${Math.round(s.si)} at ${Math.round(d.water.targetDepth)} m`,
      target: '≥ 85',
    },
    {
      id: 'hold',
      label: 'Energy',
      pass: energyOk,
      detail: `${p.missionEnergyKwh.toFixed(2)} of ${p.usableKwh.toFixed(1)} kWh`,
      target: '≤ usable',
    },
    {
      id: 'crew',
      label: 'Crew',
      pass: crewOk,
      detail: mission.crew === 0
        ? `${d.crew.count} aboard · no crew required`
        : `${d.crew.count} of ${mission.crew} · ${m.crewVolumePerPerson.toFixed(1)} m³ each`,
      target: mission.crew === 0 ? 'uncrewed' : '≥ 0.9 m³ each',
    },
    {
      id: 'payload',
      label: 'Payload',
      pass: missing.length === 0,
      detail: missing.length ? `missing ${missing.join(', ')}` : mission.tags.join(' · '),
      target: mission.tags.join(' + '),
    },
    {
      id: 'range',
      label: 'Range',
      pass: p.rangeKm >= requiredRange,
      detail: `${p.rangeKm.toFixed(0)} km · need ${requiredRange.toFixed(0)}`,
      target: `${mission.rangeKm} km + 15%`,
    },
    {
      id: 'budget',
      label: 'Budget',
      pass: m.dryCostKcr <= mission.budgetKcr,
      detail: `${m.dryCostKcr.toFixed(0)} of ${mission.budgetKcr} kcr`,
      target: `≤ ${mission.budgetKcr} kcr`,
    },
  ];
}

import type { Design, Fix, Issue } from '../types';
import { BY_ID, MISSION_BY_ID, STORAGE } from '../catalog';
import { clamp } from '../defaults';
import type { HullGeometry, StrengthResult } from '../analysis/hull';
import { autoThickness, strengthOf } from '../analysis/hull';
import type { MassResult } from '../analysis/mass';
import { mountHeight } from '../analysis/mass';
import type { PowerResult } from '../analysis/power';
import { fmtDuration } from '../analysis/power';
import type { MissionCheck } from '../analysis/mission';
import {
  addPayload, addTankVolume, addTrim, fitBlow, growHullForVolume, moveTrimToKeel,
  nextMotor, nextProp, removeHeaviestPayload, removeTrimMass, setAir, setCapacity,
  setCrew, setTankStation, setThickness, shiftTrim,
} from './fixes';

export interface DoctorInput {
  d: Design;
  hull: HullGeometry;
  m: MassResult;
  p: PowerResult;
  s: StrengthResult;
  checks: MissionCheck[];
}

const SEV_BASE = { blocker: 320, warning: 190, note: 80 } as const;

const MISSION_WEIGHTS: Record<string, Partial<Record<Issue['domain'], number>>> = {
  'm-kelp': { buoyancy: 1.5, stability: 1.1, power: 0.85, life: 1, structure: 0.7, volume: 1, mission: 1.1, cost: 0.7 },
  'm-wreck': { buoyancy: 1.2, stability: 1.35, power: 1.05, life: 1.1, structure: 1.1, volume: 1, mission: 1.15, cost: 0.8 },
  'm-vent': { buoyancy: 1.1, stability: 1.2, power: 1.15, life: 1.25, structure: 1.55, volume: 1.1, mission: 1.2, cost: 0.9 },
  'm-transect': { buoyancy: 1, stability: 1, power: 1.5, life: 1.1, structure: 1.05, volume: 1, mission: 1.2, cost: 0.9 },
};

const r0 = (n: number) => Math.round(n);
const r1 = (n: number) => Math.round(n * 10) / 10;
const pct = (n: number) => `${Math.round(n * 100)}%`;

export function runDoctor(input: DoctorInput): Issue[] {
  const { d, m, p, s, checks } = input;
  const issues: Issue[] = [];
  const rho = m.displacedKg / Math.max(1e-9, m.displacedVolume);
  const mission = MISSION_BY_ID.get(d.missionId) ?? MISSION_BY_ID.get('m-kelp')!;
  const L = d.hull.length;
  const D = d.hull.diameter;
  const trimMass = d.trim.reduce((a, t) => a + t.massKg, 0);
  const keelY = mountHeight('keel', D);

  const push = (issue: Omit<Issue, 'weight'>) => {
    const dom = MISSION_WEIGHTS[d.missionId]?.[issue.domain] ?? 1;
    issues.push({ ...issue, weight: SEV_BASE[issue.severity] * dom });
  };

  // ------------------------------------------------------------ buoyancy
  if (m.netFullKg > 0.003 * m.displacedKg) {
    const kg = Math.max(1, Math.ceil(m.netFullKg));
    const litres = Math.ceil(kg / rho * 1000 / 10) * 10;
    push({
      id: 'CANNOT_SUBMERGE', domain: 'buoyancy', severity: 'blocker',
      title: `You are ${kg} kg too light to submerge`,
      detail: `At full flood she still floats ${kg} kg high.`,
      why: `At full flood the tanks hold ${r0(m.waterFullKg)} kg of water. That is ${kg} kg short of neutral, so she sits on the surface with her tanks full and no way down. Ballast water is the only thing that turns a floating hull into a submarine.`,
      formula: `net(full) = Δ − (dry + ρΣV) = +${kg} kg`,
      fixes: [
        {
          id: 'add-tank', label: `Add ${litres} L tank`, hint: `+${r0(litres * rho / 1000)} kg flood`,
          apply: (x) => addTankVolume(x, litres),
        },
        {
          id: 'add-trim', label: `Add ${kg} kg lead low`, hint: 'also lowers CG',
          apply: (x) => addTrim(x, kg, 'keel'),
        },
      ],
    });
  }

  if (m.netEmptyKg < -0.003 * m.displacedKg) {
    const kg = Math.max(1, Math.ceil(-m.netEmptyKg));
    const newD = growHullForVolume(d, kg / rho).hull.diameter;
    const cm = Math.max(1, Math.round((newD - D) * 100));
    push({
      id: 'CANNOT_SURFACE', domain: 'buoyancy', severity: 'blocker',
      title: `Even empty she is ${kg} kg heavy`,
      detail: `Residual water in the tanks is not the problem; the boat is too heavy.`,
      why: `With every tank at its 2% residual she still displaces less than she weighs. She would reach the bottom and stay there, because there is no ballast left to blow.`,
      formula: `net(empty) = Δ − (dry + 0.02ρΣV) = −${kg} kg`,
      fixes: [
        trimMass > 0 ? {
          id: 'remove-lead', label: `Remove ${Math.min(kg, r0(trimMass))} kg lead`, hint: 'frees reserve buoyancy',
          apply: (x) => removeTrimMass(x, Math.min(kg, trimMass)),
        } : {
          id: 'remove-payload', label: 'Remove heaviest payload', hint: 'frees reserve buoyancy',
          apply: (x) => removeHeaviestPayload(x),
        },
        {
          id: 'grow-hull', label: `Grow hull ${cm} cm`, hint: `+${kg} kg displacement`,
          apply: (x) => growHullForVolume(x, kg / rho),
        },
      ],
    });
  }

  const blowTanks = d.ballast.tanks.filter((t) => t.blow);
  const blowTank = [...blowTanks].sort((a, b) => b.volumeL - a.volumeL)[0];
  const blowVolume = blowTank?.volumeL ?? 0;
  const freeAirAvailable = d.hotel.airL * 200;
  const freeAirRequired = blowVolume * (1 + Math.min(d.water.targetDepth, 120) / 10) * 1.2;
  if (!blowTank) {
    push({
      id: 'NO_EMERGENCY_BLOW', domain: 'buoyancy', severity: 'blocker',
      title: 'No emergency blow',
      detail: 'No tank is plumbed for compressed air.',
      why: 'Pumping out at depth is slow and consumes most of the battery. Air is the only fast way up, and no tank is connected to it.',
      formula: 'emergency blow requires a blow-capable tank and air',
      fixes: [
        { id: 'fit-blow', label: 'Fit emergency blow', hint: `to the ${r0(blowVolume || d.ballast.tanks[0]?.volumeL || 300)} L tank`, apply: (x) => fitBlow(x) },
        { id: 'fit-air', label: 'Fit 25 L air reservoir', hint: '40 kg, 5 kcr', apply: (x) => setAir(x, 25) },
      ],
    });
  } else if (freeAirAvailable < freeAirRequired) {
    const sizes = [25, 75, 120];
    const fit = sizes.find((l) => l * 200 >= freeAirRequired) ?? 120;
    push({
      id: 'NO_EMERGENCY_BLOW', domain: 'buoyancy', severity: 'blocker',
      title: `Emergency blow is ${r0(freeAirRequired - freeAirAvailable)} L short`,
      detail: `${freeAirAvailable.toLocaleString('en-US')} free litres aboard; ${r0(freeAirRequired).toLocaleString('en-US')} needed.`,
      why: `Blowing ${r0(blowVolume)} L at ${r0(d.water.targetDepth)} m needs about ${r0(freeAirRequired).toLocaleString('en-US')} free litres at 1 atm. The reservoir holds ${freeAirAvailable.toLocaleString('en-US')}.`,
      formula: 'free air = V_tank · (1 + h/10) · 1.2',
      fixes: [
        { id: 'fit-air', label: `Fit ${fit} L reservoir`, hint: `${r0((fit - d.hotel.airL) * 200).toLocaleString('en-US')} more free litres`, apply: (x) => setAir(x, fit) },
      ],
    });
  }

  const drops = d.payload.filter((pl) => pl.defId === 'pay-drop').length;
  if (d.water.targetDepth > 120 && drops === 0) {
    push({
      id: 'BLOW_TOO_DEEP', domain: 'buoyancy', severity: 'warning',
      title: `Emergency blow is ineffective at ${r0(d.water.targetDepth)} m`,
      detail: 'The air bank is rated for a 120 m blow.',
      why: 'Beyond 120 m the ambient pressure makes a practical air bank impossible, which is why deep submersibles carry droppable weights instead. Without them the only way up is the pump, which may outlast the battery.',
      formula: 'blow depth limit = 120 m',
      fixes: [
        { id: 'add-drops', label: 'Add 4 × 25 kg droppable weights', hint: 'one-shot ascent', apply: (x) => addPayload(x, 'pay-drop', 4) },
      ],
    });
  }

  // ----------------------------------------------------------- stability
  if (m.bg < 0.02) {
    const above = m.bg < 0;
    const cm = r1(Math.abs(m.bg) * 100);
    const deficit = Math.max(0, 0.02 - m.bg);
    const highTrim = d.trim.filter((t) => t.mount !== 'keel' && t.massKg > 1);
    const fromMount = highTrim.length
      ? highTrim.reduce((best, t) => (mountHeight(t.mount, D) > mountHeight(best.mount, D) ? t : best), highTrim[0]!)
      : null;
    const fromY = fromMount ? mountHeight(fromMount.mount, D) : mountHeight('high', D);
    const available = highTrim.reduce((a, t) => a + t.massKg, 0);
    const moveKg = Math.min(available, Math.ceil((deficit * m.allUpKg) / Math.max(0.05, fromY - keelY) / 10) * 10);
    const addKg = Math.ceil((deficit * m.allUpKg) / Math.max(0.05, m.cgY - keelY - deficit) / 10) * 10;
    const fixes: Fix[] = [];
    if (moveKg >= 10) {
      fixes.push({
        id: 'move-lead', label: `Move ${moveKg} kg lead to keel`,
        hint: `CG down ${r1((moveKg * (fromY - keelY)) / m.allUpKg * 100)} cm`,
        apply: (x) => moveTrimToKeel(x, moveKg),
      });
    }
    if ((d.layout.battery?.mount ?? 'low') !== 'low') {
      fixes.push({
        id: 'battery-low', label: 'Move battery to Low', hint: 'the heaviest lift',
        apply: (x) => ({ ...x, layout: { ...x.layout, battery: { ...(x.layout.battery ?? {}), mount: 'low' } } }),
      });
    }
    if (fixes.length < 2) {
      fixes.push({
        id: 'add-keel', label: `Add ${addKg} kg lead at keel`, hint: `BG +${r1(deficit * 100)} cm`,
        apply: (x) => addTrim(x, addKg, 'keel'),
      });
    }
    push({
      id: above ? 'CG_ABOVE_CB' : 'CG_MARGINAL',
      domain: 'stability',
      severity: above ? 'blocker' : 'warning',
      title: above ? `CG is ${cm} cm above CB` : `Only ${cm} cm of stability`,
      detail: above
        ? 'Submerged, she has negative righting moment.'
        : 'The margin is thin; a payload shift could invert it.',
      why: `A submerged hull is stable only while its centre of buoyancy is above its centre of gravity. Yours is ${above ? 'above' : 'only just below'} CB, so a roll produces ${above ? 'a capsizing' : 'a weak righting'} moment. Moving lead low is the cheapest cure.`,
      formula: `BG = y_CB − y_CG = ${m.bg >= 0 ? '+' : ''}${r1(m.bg * 100)} cm`,
      fixes,
    });
  }

  if (m.waterline.gm > -9 && m.waterline.gm < 0.03 && m.netKg > 0) {
    const addKg = Math.ceil(((0.04 - m.waterline.gm) * m.allUpKg) / Math.max(0.05, m.cgY - keelY) / 10) * 10;
    push({
      id: 'GM_LOW', domain: 'stability', severity: m.waterline.gm < 0 ? 'blocker' : 'warning',
      title: `Surfaced GM is ${r1(m.waterline.gm * 100)} cm`,
      detail: 'On the surface she is tender.',
      why: `The waterplane supplies the righting moment when the hull is not fully submerged. GM = KB + I/V − KG; with this waterplane and this KG, ${m.waterline.gm < 0.03 ? 'the margin is too small' : 'she is stable but tender'}.`,
      formula: `GM = KB + I/V − KG = ${r1(m.waterline.gm * 100)} cm`,
      fixes: [
        { id: 'add-keel', label: `Add ${addKg} kg lead at keel`, hint: 'GM +2 cm', apply: (x) => addTrim(x, addKg, 'keel') },
      ],
    });
  }

  if (Math.abs(m.trimKgM) > 0.03 * m.allUpKg * L) {
    const dir = m.trimKgM > 0 ? 'aft' : 'forward';
    const delta = -m.trimKgM / Math.max(1, trimMass * L);
    const shift = Math.abs(delta * L);
    push({
      id: 'OUT_OF_TRIM', domain: 'stability', severity: 'warning',
      title: `Out of trim by ${r0(Math.abs(m.trimKgM))} kg·m`,
      detail: `She will run ${m.trimKgM > 0 ? 'bow-up' : 'bow-down'} and drag her tail.`,
      why: `The weight is not centred on the buoyancy. At cruise this costs drag and depth control; at rest it shows as a list.`,
      formula: `T/g = Σm(x − x_CB) = ${r0(m.trimKgM)} kg·m`,
      fixes: trimMass > 0 ? [{
        id: 'shift-lead', label: `Shift ${r0(trimMass)} kg lead ${shift.toFixed(1)} m ${dir}`,
        hint: 'zeroes the moment', apply: (x) => shiftTrim(x, delta),
      }] : [],
    });
  }

  const forwardTank = d.ballast.tanks.find((t) => t.station > 0.15 && t.blow);
  if (forwardTank && Math.abs(m.trimKgM) > 0.01 * m.allUpKg * L) {
    push({
      id: 'TRIM_TANK_FORWARD', domain: 'stability', severity: 'warning',
      title: `Trim tank is ${(forwardTank.station * L).toFixed(1)} m forward of CG`,
      detail: 'Its arm is short; blowing it pitches the bow down.',
      why: 'A trim tank wants to sit near the centre of gravity. Forward of it, the tank changes pitch as much as depth, and the boat porpoises on ascent.',
      formula: `station ${forwardTank.station.toFixed(2)} L > 0.15 L`,
      fixes: [{
        id: 'tank-aft', label: 'Move trim tank to −0.1 L', hint: 'near the CG',
        apply: (x) => setTankStation(x, forwardTank.uid, -0.1),
      }],
    });
  }

  // ----------------------------------------------------------- structure
  if (s.si < 85) {
    const tAuto = autoThickness(d);
    const trial = strengthOf({ ...d, material: { ...d.material, thickness: tAuto } });
    const extraKg = Math.max(0, (tAuto - d.material.thickness) / 1000 * input.hull.wettedArea * 1.1 * 2700);
    push({
      id: 'STRENGTH_LOW', domain: 'structure', severity: s.si < 60 ? 'blocker' : 'warning',
      title: `Strength index ${r0(s.si)} at ${r0(d.water.targetDepth)} m`,
      detail: `${s.word}. ${s.pCollapse < s.pYield ? 'Elastic buckling governs.' : 'Yield governs.'}`,
      why: `The ring-stiffened shell is checked against yield and elastic buckling at 1.5× the target pressure. At this wall thickness, ${s.pCollapse < s.pYield ? 'buckling' : 'yield'} occurs at ${r0(s.maxDepth)} m.`,
      formula: `p_collapse = min(p_yield, p_buck) = ${(s.pCollapse / 1e6).toFixed(2)} MPa`,
      fixes: [{
        id: 'thicken', label: `Thicken wall to ${tAuto} mm`, hint: `SI ${r0(trial.si)} · +${r0(extraKg)} kg`,
        apply: (x) => setThickness(x, tAuto),
      }],
    });
  } else if (s.si > 108) {
    const tAuto = autoThickness(d);
    const saved = Math.max(0, (d.material.thickness - tAuto) / 1000 * input.hull.wettedArea * 1.1 * 2700);
    push({
      id: 'OVERBUILT', domain: 'structure', severity: 'note',
      title: `Overbuilt: SI ${r0(s.si)} for ${r0(d.water.targetDepth)} m`,
      detail: 'The wall is stronger than the mission needs.',
      why: `Every millimetre of wall is mass that has to be displaced by ballast. At the target depth the shell only needs ${tAuto} mm; the rest is stealing payload and endurance.`,
      formula: `SI = 100 · p_collapse / (1.5 ρ g h)`,
      fixes: [{
        id: 'thin', label: `Reduce wall to ${tAuto} mm`, hint: `saves ${r0(saved)} kg`,
        apply: (x) => setThickness(x, tAuto),
      }],
    });
  }

  // --------------------------------------------------------------- power
  const storage = STORAGE.find((x) => x.id === d.energy.storage) ?? STORAGE[1]!;
  if (p.packMaxW < p.motorContKw * 1000) {
    const need = Math.ceil((p.motorContKw / storage.cRate) * 10) / 10;
    push({
      id: 'POWER_SHORT', domain: 'power', severity: 'blocker',
      title: `Pack delivers ${r1(p.packMaxW / 1000)} kW, motor wants ${r1(p.motorContKw)} kW`,
      detail: 'The motor cannot reach its rating.',
      why: `${storage.name} has a ${storage.cRate}C continuous limit. Capacity and power are different purchases: a pack can hold enough energy and still be unable to deliver it.`,
      formula: `P_max = kWh · C-rate · 1000`,
      fixes: [{
        id: 'more-cap', label: `Raise capacity to ${need} kWh`, hint: `P_max ${r1(need * storage.cRate)} kW`,
        apply: (x) => setCapacity(x, Math.max(need, x.energy.capacityKwh)),
      }],
    });
  }

  const requiredHours = p.missionHours;
  if (p.enduranceH < requiredHours) {
    const need = Math.ceil(d.energy.capacityKwh * (requiredHours / Math.max(0.1, p.enduranceH)) * 10) / 10;
    push({
      id: 'ENDURANCE_SHORT', domain: 'power', severity: 'warning',
      title: `Endurance ${fmtDuration(p.enduranceH)} for a ${fmtDuration(requiredHours)} mission`,
      detail: `At cruise ${p.cruiseKn.toFixed(1)} kn, the pack is the limit.`,
      why: `Cruise is the speed that costs least energy per kilometre. Even there, propulsion plus hotel load empties ${p.usableKwh.toFixed(1)} usable kWh before the mission is done.`,
      formula: `t = usable / (P_prop + P_hotel + P_LS)`,
      fixes: [{
        id: 'more-energy', label: `Raise capacity to ${need} kWh`, hint: `+${fmtDuration(requiredHours - p.enduranceH)}`,
        apply: (x) => setCapacity(x, Math.max(need, x.energy.capacityKwh)),
      }],
    });
  }

  const requiredRange = mission.rangeKm / 0.85;
  if (p.rangeKm < requiredRange) {
    const need = Math.ceil(d.energy.capacityKwh * (requiredRange / Math.max(0.1, p.rangeKm)) * 10) / 10;
    push({
      id: 'RANGE_SHORT', domain: 'power', severity: 'warning',
      title: `Range ${Math.round(p.rangeKm)} km, mission needs ${Math.round(requiredRange)}`,
      detail: 'The transit alone spends the pack.',
      why: `Range is endurance multiplied by cruise speed. Adding capacity is the direct fix; slowing down helps less than it seems, because the hotel load keeps drawing.`,
      formula: `range = v_cruise · usable / P_cruise`,
      fixes: [{
        id: 'more-range', label: `Raise capacity to ${need} kWh`, hint: `+${Math.round(requiredRange - p.rangeKm)} km`,
        apply: (x) => setCapacity(x, Math.max(need, x.energy.capacityKwh)),
      }],
    });
  }

  if (p.cavitating) {
    push({
      id: 'CAVITATION', domain: 'power', severity: 'note',
      title: 'The propeller cavitates at top speed',
      detail: `Thrust loading is high for a ${p.propDiameter.toFixed(2)} m prop.`,
      why: 'At low ambient pressure and high thrust the blade sections vaporise water. Thrust falls, noise rises, and the blades erode. A larger diameter turning slower is the cure.',
      formula: `τ / (σ/2) = ${r1(p.cavitationMargin)} > 1`,
      fixes: [{
        id: 'bigger-prop', label: 'Fit the next prop size', hint: 'more area, lower RPM',
        apply: (x) => nextProp(x, true),
      }],
    });
  }

  if (p.topSpeedKn < 1.2) {
    push({
      id: 'SPEED_LOW', domain: 'power', severity: 'warning',
      title: `Top speed only ${p.topSpeedKn.toFixed(1)} kn`,
      detail: 'She can barely make headway against a current.',
      why: 'Thrust has to beat drag. Either the motor is too small for this hull, or the propeller is too small for the motor.',
      formula: `T(v) = R(v) at ${p.topSpeedKn.toFixed(1)} kn`,
      fixes: [{
        id: 'bigger-motor', label: 'Fit the next motor', hint: 'more shaft power',
        apply: (x) => nextMotor(x, true),
      }],
    });
  }

  // ---------------------------------------------------------------- life
  if (d.crew.count > 0) {
    if (p.o2Hours < p.missionHours) {
      const extra = Math.ceil((p.missionHours * 0.84 * d.crew.count / 24 - p.o2Kg) * 10) / 10;
      push({
        id: 'O2_SHORT', domain: 'life', severity: 'warning',
        title: `O₂ runs out at ${fmtDuration(p.o2Hours)}`,
        detail: `The mission needs ${fmtDuration(p.missionHours)}.`,
        why: `Each crew member consumes 0.84 kg of oxygen a day. The life-support unit carries 72 hours; bottles extend it.`,
        formula: `t_O₂ = O₂ / (0.84 · crew)`,
        fixes: [{
          id: 'o2-bottles', label: `Add ${Math.max(1, Math.ceil(extra / 2.4))} O₂ bottles`, hint: `+${r1(extra)} kg`,
          apply: (x) => ({ ...x, crew: { ...x.crew, o2BottlesKg: clamp(x.crew.o2BottlesKg + extra, 0, 60) } }),
        }],
      });
    }
    if (p.co2Hours < p.missionHours) {
      const extra = Math.ceil((p.missionHours * 1.0 * d.crew.count / 24 - p.scrubberKg) * 10) / 10;
      push({
        id: 'CO2_SHORT', domain: 'life', severity: 'warning',
        title: `CO₂ scrubbing runs out at ${fmtDuration(p.co2Hours)}`,
        detail: `The mission needs ${fmtDuration(p.missionHours)}.`,
        why: 'Soda-lime and amine scrubbers are consumables. Each crew member produces about 1 kg of CO₂ a day.',
        formula: `t_CO₂ = scrubber / (1.0 · crew)`,
        fixes: [{
          id: 'scrubber', label: `Add ${r1(extra)} kg scrubber`, hint: 'consumable',
          apply: (x) => ({ ...x, crew: { ...x.crew, scrubberKg: clamp(x.crew.scrubberKg + extra, 0, 60) } }),
        }],
      });
    }
    if (!m.lsUnit) {
      push({
        id: 'NO_LIFE_SUPPORT', domain: 'life', severity: 'blocker',
        title: 'Crew aboard with no life support',
        detail: 'No unit is fitted.',
        why: 'A sealed hull with people in it needs oxygen and CO₂ removal. There is no unit in the mass budget.',
        formula: 'crew > 0 → life-support unit',
        fixes: [],
      });
    }
    if (m.crewVolumePerPerson < 0.9) {
      const deficitL = Math.max(0, (0.9 * d.crew.count * 1000 - m.habitableVolumeL) / 0.82);
      const newD = growHullForVolume(d, deficitL / 1000).hull.diameter;
      const cm = Math.max(1, Math.round((newD - D) * 100));
      push({
        id: 'VOLUME_SHORT', domain: 'volume', severity: 'blocker',
        title: `${m.crewVolumePerPerson.toFixed(2)} m³ per crew, need 0.9`,
        detail: 'The payload has taken the cabin.',
        why: `Habitable volume is 82% of the hull less every component that lives inside it. Free volume is what is left for people, and ${d.crew.count} × 0.9 m³ does not fit.`,
        formula: `V_hab = 0.82V_hull − ΣV_components`,
        fixes: [
          {
            id: 'grow-cabin', label: `Grow hull ${cm} cm`, hint: `+${Math.round(deficitL)} L habitable`,
            apply: (x) => growHullForVolume(x, deficitL / 1000),
          },
          {
            id: 'drop-payload', label: 'Remove heaviest payload', hint: 'frees volume',
            apply: (x) => removeHeaviestPayload(x),
          },
        ],
      });
    }
  }

  if (m.equipmentVolumeL > 0.7 * m.displacedVolume * 1000) {
    push({
      id: 'VOLUME_OVER', domain: 'volume', severity: 'blocker',
      title: 'Equipment fills more than 70% of the hull',
      detail: `${Math.round(m.equipmentVolumeL)} L packed into ${Math.round(m.displacedVolume * 1000)} L.`,
      why: 'A hull is not a warehouse. The pressure boundary needs frames, tanks, wiring and access around every box; past 70% the build stops being buildable.',
      formula: `ΣV_components / V_hull = ${pct(m.equipmentVolumeL / (m.displacedVolume * 1000))}`,
      fixes: [{ id: 'drop', label: 'Remove heaviest payload', hint: 'frees volume', apply: (x) => removeHeaviestPayload(x) }],
    });
  }

  // -------------------------------------------------------------- mission
  const missing = checks.find((c) => c.id === 'payload' && !c.pass);
  if (missing) {
    const tagToDef: Record<string, string> = {
      camera: 'pay-cam', sonar: 'pay-sidescan', sampler: 'pay-sampler',
      science: 'pay-ctd', light: 'pay-cam4k', emergency: 'pay-drop', life: 'pay-o2',
    };
    const missingTags = mission.tags.filter((t) => missing.detail.includes(t));
    push({
      id: 'MISSION_PAYLOAD', domain: 'mission', severity: 'blocker',
      title: `Missing ${missingTags.join(' + ')} for ${mission.name}`,
      detail: 'The mission brief is a checklist, not a suggestion.',
      why: `A ${mission.name} sortie needs ${mission.tags.join(' and ')}. Without it the boat can dive but cannot do the job it was designed for.`,
      formula: 'payload tags ⊇ mission.tags',
      fixes: missingTags.map((t) => ({
        id: `add-${t}`, label: `Add ${t}`, hint: BY_ID.get(tagToDef[t] ?? 'pay-ctd')?.name ?? '',
        apply: (x: Design) => addPayload(x, tagToDef[t] ?? 'pay-ctd'),
      })),
    });
  }

  if (d.crew.count < mission.crew) {
    push({
      id: 'CREW_SHORT', domain: 'mission', severity: 'blocker',
      title: `${mission.crew} crew needed, ${d.crew.count} aboard`,
      detail: 'The brief assumes a pilot and a scientist.',
      why: `This mission is written for ${mission.crew}. An uncrewed boat can do the transit but not the sampling.`,
      formula: `crew ≥ ${mission.crew}`,
      fixes: [{
        id: 'add-crew', label: `Add ${mission.crew - d.crew.count} crew`, hint: '95 kg each + life support',
        apply: (x) => setCrew(x, mission.crew),
      }],
    });
  }

  if (m.dryCostKcr > mission.budgetKcr) {
    push({
      id: 'COST_OVER', domain: 'cost', severity: 'note',
      title: `${Math.round(m.dryCostKcr)} kcr against a ${mission.budgetKcr} kcr budget`,
      detail: 'Over budget.',
      why: 'The estimate is educational, but the relative costs are the lesson: pressure hull and energy are the expensive decisions.',
      formula: `cost − budget = +${Math.round(m.dryCostKcr - mission.budgetKcr)} kcr`,
      fixes: [
        d.hotel.airL > 0 ? {
          id: 'drop-air', label: 'Remove air reservoir', hint: `saves ${r0((BY_ID.get(d.hotel.airL >= 120 ? 'hot-air-120' : d.hotel.airL >= 75 ? 'hot-air-75' : 'hot-air')?.costKcr ?? 0))} kcr`,
          apply: (x) => setAir(x, 0),
        } : {
          id: 'drop-payload', label: 'Remove heaviest payload', hint: 'saves cost',
          apply: (x) => removeHeaviestPayload(x),
        },
      ],
    });
  }

  if (trimMass > 0.6 * m.displacedKg) {
    push({
      id: 'TRIM_HEAVY', domain: 'stability', severity: 'note',
      title: `Lead is doing most of the buoyancy work`,
      detail: `${Math.round(trimMass)} kg of trim against ${Math.round(m.displacedKg)} kg displaced.`,
      why: 'Trim is for moving the centre of gravity, not for making a small hull heavy. Above 60% of displacement the boat is mostly lead and the ballast has little authority left.',
      formula: `trim / displacement = ${pct(trimMass / m.displacedKg)}`,
      fixes: [{
        id: 'less-lead', label: `Remove ${Math.round(trimMass * 0.1)} kg lead`, hint: 'buoyancy above',
        apply: (x) => removeTrimMass(x, trimMass * 0.1),
      }],
    });
  }

  return issues.sort((a, b) => b.weight - a.weight || a.id.localeCompare(b.id)).slice(0, 3);
}

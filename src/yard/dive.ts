import type { Analysis } from '../design/analysis';

export type DivePhaseId = 'flood' | 'descend' | 'hold' | 'ascend' | 'surface' | 'done';
export type DiveKind = 'info' | 'ok' | 'warn' | 'fail';

export interface DiveEvent {
  at: number;
  kind: DiveKind;
  text: string;
  code?: string;
}

export interface DiveFailure {
  code: string;
  title: string;
  why: string;
  at: number;
}

export interface DiveMetrics {
  energyKwh: number;
  usableKwh: number;
  o2Kg: number;
  co2Kg: number;
  o2Hours: number;
  co2Hours: number;
  missionMinutes: number;
  pumpKwh: number;
  blowKwh: number;
  holdMinutes: number;
}

interface Phase {
  id: DivePhaseId;
  label: string;
  dur: number;
  from: number;
  to: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export class DiveSim {
  readonly analysis: Analysis;
  readonly targetDepth: number;
  readonly phases: Phase[] = [];
  readonly events: DiveEvent[] = [];
  readonly metrics: DiveMetrics;
  readonly failure: DiveFailure | null;
  readonly totalDur: number;
  readonly profile: Array<{ t: number; d: number }> = [];

  elapsed = 0;
  depth = 0;
  maxDepth = 0;
  phase: DivePhaseId = 'flood';
  phaseLabel = 'Flooding main ballast';
  phaseProgress = 0;
  done = false;
  pass = false;
  emitted = 0;

  constructor(a: Analysis) {
    this.analysis = a;
    const d = a.design;
    const m = a.mass;
    const target = d.water.targetDepth;
    this.targetDepth = target;

    const rho = m.displacedKg / Math.max(1e-9, m.displacedVolume);
    const cannotSubmerge = m.netFullKg > 0.003 * m.displacedKg;
    const cannotSurface = m.netEmptyKg < -0.003 * m.displacedKg;
    const collapse = a.strength.maxDepth < target;
    const blowTank = [...d.ballast.tanks].filter((t) => t.blow).sort((x, y) => y.volumeL - x.volumeL)[0];
    const freeAir = d.hotel.airL * 200;
    const airNeed = blowTank ? blowTank.volumeL * (1 + Math.min(target, 120) / 10) * 1.2 : 0;
    const hasBlow = !!blowTank && freeAir >= airNeed;
    const holdMinutes = d.water.holdMinutes;

    const floodDur = 4;
    const descendDur = 10 + target * 0.1;
    const holdDur = clamp(holdMinutes * 0.7, 8, 26);
    const ascendDur = hasBlow ? 10 + target * 0.05 : 15 + target * 0.09;
    const surfaceDur = 2.5;
    this.phases = [
      { id: 'flood', label: 'Flood main ballast', dur: floodDur, from: 0, to: 0 },
      { id: 'descend', label: 'Descend', dur: descendDur, from: 0, to: target },
      { id: 'hold', label: `Hold ${holdMinutes} min on station`, dur: holdDur, from: target, to: target },
      { id: 'ascend', label: hasBlow ? 'Emergency blow' : 'Pump out', dur: ascendDur, from: target, to: 0 },
      { id: 'surface', label: 'Surface', dur: surfaceDur, from: 0, to: 0 },
    ];
    this.totalDur = this.phases.reduce((s, p) => s + p.dur, 0);
    let t = 0;
    this.profile.push({ t: 0, d: 0 });
    for (const p of this.phases) {
      t += p.dur;
      this.profile.push({ t, d: p.to });
    }

    const testHours = (holdMinutes + 2 * (descendDur + ascendDur) * 0.08) / 60;
    const aux = a.power.auxW;
    const pumpPower = d.ballast.tanks.reduce((s, x) => Math.max(s, x.pumpW), 0);
    const pumpHours = hasBlow ? 0 : (holdMinutes + 10) / 60;
    const pumpKwh = (pumpPower * pumpHours) / 1000
      + (rho * 9.81 * Math.max(1, target) * (m.tankLitre / 1000) / 0.55) / 3.6e6;
    const freeAirUsed = hasBlow ? airNeed : 0;
    const blowKwh = freeAirUsed * 0.00015;
    const energyKwh = (aux * testHours) / 1000 + pumpKwh + blowKwh;
    const usable = a.power.usableKwh;
    const o2Kg = a.power.o2Kg * (testHours / Math.max(0.01, a.power.o2Hours || testHours));
    const co2Kg = a.power.scrubberKg * (testHours / Math.max(0.01, a.power.co2Hours || testHours));
    this.metrics = {
      energyKwh, usableKwh: usable, o2Kg, co2Kg,
      o2Hours: a.power.o2Hours, co2Hours: a.power.co2Hours,
      missionMinutes: holdMinutes + (descendDur + ascendDur) * 0.9,
      pumpKwh, blowKwh, holdMinutes,
    };

    let failure: DiveFailure | null = null;
    const e = (at: number, kind: DiveKind, text: string, code?: string) => {
      this.events.push({ at, kind, text, code });
    };
    e(0.4, 'info', `${d.name} · ${d.hullNumber} · ${target} m · ${holdMinutes} min hold`);
    if (cannotSubmerge) {
      failure = {
        code: 'CANNOT_SUBMERGE', at: floodDur - 0.2,
        title: `Still ${Math.ceil(m.netFullKg)} kg positive with tanks full`,
        why: 'The tanks cannot take enough water to make her negative. She stays on the surface with no way down.',
      };
      e(1.0, 'warn', `Flooding ${Math.round(m.tankLitre)} L · still ${Math.ceil(m.netFullKg)} kg light`);
    } else {
      e(1.0, 'ok', `Neutral at ${Math.round(m.neutralFill * 100)}% fill · ${Math.round(m.tankLitre)} L available`);
    }
    if (!hasBlow && !cannotSubmerge) {
      e(floodDur + 0.5, 'warn', target > 120
        ? 'No air bank for this depth · surfacing will be on the pump'
        : 'No effective air bank · surfacing will be on the pump');
    }
    if (Math.abs(m.trimKgM) > 0.03 * m.allUpKg * d.hull.length) {
      e(floodDur + 0.8, 'warn', `Out of trim: ${Math.abs(m.trimKgM) > 0 ? 'bow up' : 'bow down'} ${Math.abs(m.trimKgM / (m.allUpKg * d.hull.length) * 57.3).toFixed(1)}°`);
    }
    if (collapse && !failure) {
      const dur = this.phaseDur('descend');
      const at = this.phaseStart('descend') + dur * (a.strength.maxDepth / Math.max(1, target));
      failure = {
        code: 'HULL_COLLAPSE', at,
        title: `Hull fails at ${Math.round(a.strength.maxDepth)} m`,
        why: `The strength index is ${Math.round(a.strength.si)}. The shell reaches its collapse pressure before the target depth.`,
      };
      e(at - 0.8, 'warn', `Approaching the ${Math.round(a.strength.maxDepth)} m rating`);
    }
    if (!failure && m.netEmptyKg < 0) {
      failure = {
        code: 'CANNOT_SURFACE', at: this.phaseStart('ascend') + 0.5,
        title: `Still ${Math.ceil(-m.netEmptyKg)} kg heavy with tanks empty`,
        why: 'Emptying the tanks does not make her positive. She would stay on the bottom.',
      };
    }
    if (!failure && energyKwh > usable * 0.98) {
      failure = {
        code: 'ENERGY_SHORT', at: this.phaseStart('hold') + holdDur * 0.7,
        title: 'Battery exhausted on station',
        why: `The dive needs ${energyKwh.toFixed(2)} kWh from a ${usable.toFixed(2)} kWh usable pack.`,
      };
    }
    if (!failure && d.crew.count > 0) {
      if (a.power.o2Hours < holdMinutes / 60 + 0.4) {
        failure = {
          code: 'O2_SHORT', at: this.phaseStart('hold') + holdDur * 0.6,
          title: 'Oxygen runs out on station',
          why: `O₂ endurance is ${a.power.o2Hours.toFixed(1)} h; the dive is longer.`,
        };
      } else if (a.power.co2Hours < holdMinutes / 60 + 0.4) {
        failure = {
          code: 'CO2_SHORT', at: this.phaseStart('hold') + holdDur * 0.6,
          title: 'CO₂ scrubbing runs out on station',
          why: `Scrubber endurance is ${a.power.co2Hours.toFixed(1)} h; the dive is longer.`,
        };
      }
    }
    if (!failure && a.strength.si < 85) {
      e(this.phaseStart('descend') + 2, 'warn', `Hull strength is marginal at this depth (SI ${Math.round(a.strength.si)})`);
    }
    this.failure = failure;

    // scheduled events
    const descendStart = this.phaseStart('descend');
    const descendDur2 = this.phaseDur('descend');
    for (const frac of [0.18, 0.42, 0.68, 0.9]) {
      e(descendStart + descendDur2 * frac, 'info', `${Math.round(target * frac)} m · descent ${(0.4 + target / 900).toFixed(1)} m/s`);
    }
    e(this.phaseStart('hold'), 'ok', `On station · ${target} m · ${holdMinutes} min hold begins`);
    e(this.phaseStart('hold') + holdDur * 0.5, 'info', `Hold half complete · ${d.water.holdMinutes / 2} min`);
    e(this.phaseStart('hold') + holdDur - 0.1, 'ok', 'Hold complete · all samples stowed');
    e(this.phaseStart('ascend'), hasBlow ? 'ok' : 'warn', hasBlow
      ? `Emergency blow · ${Math.round(blowTank.volumeL)} L of air`
      : 'Pumping ballast · no emergency blow');
    e(this.phaseStart('ascend') + (hasBlow ? ascendDur * 0.7 : ascendDur * 0.8), 'info', `${Math.round(target * (hasBlow ? 0.3 : 0.2))} m · still rising`);
    if (!failure) e(this.phaseStart('surface') + 0.4, 'ok', 'Surfaced · all systems nominal');
    this.events.sort((x, y) => x.at - y.at);
  }

  private phaseStart(id: DivePhaseId): number {
    let t = 0;
    for (const p of this.phases) {
      if (p.id === id) return t;
      t += p.dur;
    }
    return t;
  }

  private phaseDur(id: DivePhaseId): number {
    return this.phases.find((p) => p.id === id)?.dur ?? 0;
  }

  update(dt: number) {
    if (this.done) return;
    this.elapsed += dt;
    if (this.failure && this.elapsed >= this.failure.at) {
      this.depth = this.depthAt(this.failure.at);
      this.maxDepth = Math.max(this.maxDepth, this.depth);
      this.done = true;
      this.pass = false;
      this.phase = 'done';
      this.phaseLabel = this.failure.title;
      this.phaseProgress = 1;
      this.events.push({
        at: this.elapsed, kind: 'fail', code: this.failure.code,
        text: `${this.failure.code} · ${this.failure.title}`,
      });
      return;
    }
    if (this.elapsed >= this.totalDur) {
      this.elapsed = this.totalDur;
      this.depth = 0;
      this.done = true;
      this.pass = true;
      this.phase = 'done';
      this.phaseLabel = 'Dive complete';
      this.phaseProgress = 1;
      return;
    }
    this.depth = this.depthAt(this.elapsed);
    this.maxDepth = Math.max(this.maxDepth, this.depth);
    const p = this.phaseAt(this.elapsed);
    this.phase = p.id;
    this.phaseLabel = p.label;
    this.phaseProgress = p.dur > 0 ? (this.elapsed - this.phaseStart(p.id)) / p.dur : 0;
    while (this.emitted < this.events.length && this.events[this.emitted]!.at <= this.elapsed) {
      this.emitted += 1;
    }
  }

  private phaseAt(t: number): Phase {
    let acc = 0;
    for (const p of this.phases) {
      acc += p.dur;
      if (t <= acc) return p;
    }
    return this.phases[this.phases.length - 1]!;
  }

  private depthAt(t: number): number {
    let acc = 0;
    for (const p of this.phases) {
      if (t <= acc + p.dur) {
        const u = p.dur > 0 ? (t - acc) / p.dur : 1;
        return p.from + (p.to - p.from) * clamp(u, 0, 1);
      }
      acc += p.dur;
    }
    return 0;
  }

  visibleEvents(): DiveEvent[] {
    return this.events.filter((e) => e.at <= this.elapsed + 0.01);
  }

  /** 0…1 progress along the depth profile */
  get profileProgress(): number {
    return this.elapsed / Math.max(0.001, this.totalDur);
  }

  /** Real seconds are compressed; event and clock times are mission minutes. */
  missionMinuteAt(t: number): number {
    return (Math.min(t, this.totalDur) / Math.max(0.001, this.totalDur)) * this.metrics.missionMinutes;
  }

  get clockMinutes(): number {
    return this.missionMinuteAt(this.elapsed);
  }

  /** Mission minutes actually completed, which stop at a failure. */
  get completedMinutes(): number {
    return this.missionMinuteAt(this.failure ? Math.min(this.elapsed, this.failure.at) : this.elapsed);
  }

  get stopTime(): number {
    return this.failure ? Math.min(this.failure.at, this.totalDur) : this.totalDur;
  }
}

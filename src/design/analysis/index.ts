import type { Design, HullGeometry, Issue, Score } from '../types';
import { buildHull, dragAt, strengthOf, type StrengthResult } from './hull';
import { analyzeMass, type MassResult } from './mass';
import { analyzePower, type PowerResult } from './power';
import { missionChecks, missionOf, type MissionCheck } from './mission';
import { runDoctor } from '../doctor/engine';

export interface Analysis {
  design: Design;
  hull: HullGeometry;
  mass: MassResult;
  power: PowerResult;
  strength: StrengthResult;
  checks: MissionCheck[];
  issues: Issue[];
  score: Score;
  mission: ReturnType<typeof missionOf>;
}

const hullCache = new WeakMap<Design['hull'], HullGeometry>();
const massCache = new WeakMap<Design, MassResult>();
const powerCache = new WeakMap<Design, PowerResult>();

function cachedHull(d: Design): HullGeometry {
  let h = hullCache.get(d.hull);
  if (!h) {
    h = buildHull(d);
    hullCache.set(d.hull, h);
  }
  return h;
}

function scoreOf(
  d: Design, m: MassResult, p: PowerResult, s: StrengthResult,
  checks: MissionCheck[], issues: Issue[],
): Score {
  const blow = d.ballast.tanks.some((t) => t.blow);
  const drops = d.payload.filter((x) => x.defId === 'pay-drop').length;
  const mission = missionChecks(d, m, p, s).filter((c) => c.pass).length / checks.length;

  let dive = 100;
  if (m.netFullKg > 0) dive -= Math.min(60, 40 + (m.netFullKg / Math.max(1, m.displacedKg)) * 400);
  if (s.si < 85) dive -= Math.min(45, (85 - s.si) * 1.2);
  if (p.missionEnergyKwh > p.usableKwh) dive -= 35;
  if (!blow) dive -= 12;
  if (d.water.targetDepth > 120 && drops === 0) dive -= 8;

  let surface = 100;
  if (m.netEmptyKg < 0) surface -= Math.min(80, 50 + (-m.netEmptyKg / Math.max(1, m.displacedKg)) * 400);
  if (!blow) surface -= 18;
  if (m.waterline.gm < 0.03) surface -= m.waterline.gm < 0 ? 45 : 25;
  if (d.water.targetDepth > 120 && drops === 0) surface -= 10;

  let stability = 100;
  if (m.bg < 0) stability -= Math.min(80, 50 + Math.abs(m.bg) * 400);
  else if (m.bg < 0.02) stability -= 25;
  if (m.waterline.gm < 0.03) stability -= 20;
  if (Math.abs(m.trimKgM) > 0.03 * m.allUpKg * d.hull.length) stability -= 15;

  const missionScore = Math.max(0, Math.min(100, mission * 100));
  const total = Math.round(dive * 0.3 + surface * 0.25 + stability * 0.2 + missionScore * 0.25);
  const hasBlocker = issues.some((i) => i.severity === 'blocker');
  const hasWarning = issues.some((i) => i.severity === 'warning');
  const verdict: Score['verdict'] = hasBlocker || total < 55 ? 'fail' : hasWarning || total < 75 ? 'marginal' : 'pass';
  return {
    dive: Math.round(Math.max(0, Math.min(100, dive))),
    surface: Math.round(Math.max(0, Math.min(100, surface))),
    stability: Math.round(Math.max(0, Math.min(100, stability))),
    mission: Math.round(missionScore),
    total,
    verdict,
    limiting: issues[0]?.title ?? 'All checks pass',
  };
}

export function analyze(d: Design): Analysis {
  const hull = cachedHull(d);
  let mass = massCache.get(d);
  if (!mass) {
    mass = analyzeMass(d, hull);
    massCache.set(d, mass);
  }
  let power = powerCache.get(d);
  if (!power) {
    power = analyzePower(d, mass);
    powerCache.set(d, power);
  }
  const strength = strengthOf(d);
  const checks = missionChecks(d, mass, power, strength);
  const issues = runDoctor({ d, hull, m: mass, p: power, s: strength, checks });
  const score = scoreOf(d, mass, power, strength, checks, issues);
  return { design: d, hull, mass, power, strength, checks, issues, score, mission: missionOf(d) };
}

export { dragAt };

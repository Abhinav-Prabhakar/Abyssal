import { PRESETS } from '../src/design/presets';
import { analyze } from '../src/design/analysis/index';

for (const d of PRESETS) {
  const a = analyze(d);
  const m = a.mass;
  const p = a.power;
  const s = a.strength;
  console.log(`\n=== ${d.name} (${d.hull.form} ${d.hull.length}×${d.hull.diameter}) ===`);
  console.log(`V ${m.displacedVolume.toFixed(3)} m³  disp ${Math.round(m.displacedKg)} kg  dry ${Math.round(m.dryMassKg)} kg  trim ${Math.round(d.trim.reduce((x,t)=>x+t.massKg,0))} kg`);
  console.log(`full ${Math.round(m.netFullKg)} kg  empty ${Math.round(m.netEmptyKg)} kg  neutral fill ${(m.neutralFill*100).toFixed(0)}%  draft ${(m.waterline.draft*100).toFixed(1)} cm`);
  console.log(`CG ${m.cgX.toFixed(2)},${m.cgY.toFixed(3)}  CB ${m.cbX.toFixed(2)},${m.cbY.toFixed(3)}  BG ${(m.bg*100).toFixed(1)} cm  GM ${(m.waterline.gm*100).toFixed(1)} cm  trim ${Math.round(m.trimKgM)} kg·m`);
  console.log(`hull ${Math.round(m.hullMass.totalKg)} kg  S ${m.hull.wettedArea.toFixed(2)}  Af ${m.hull.frontalArea.toFixed(2)}  SI ${Math.round(s.si)} ${s.word}  maxDepth ${Math.round(s.maxDepth)}`);
  console.log(`top ${p.topSpeedKn.toFixed(1)} kn  cruise ${p.cruiseKn.toFixed(1)} kn  end ${p.enduranceH.toFixed(1)} h  range ${p.rangeKm.toFixed(1)} km  aux ${p.auxW} W  energy ${p.missionEnergyKwh.toFixed(2)}/${p.usableKwh.toFixed(1)} kWh  cost ${Math.round(m.dryCostKcr)}`);
  console.log(`issues:`);
  for (const i of a.issues) console.log(`  [${i.severity}] ${i.id}: ${i.title}  fixes: ${i.fixes.map(f=>f.label).join(' | ')}`);
}

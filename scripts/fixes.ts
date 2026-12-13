import { PRESETS } from '../src/design/presets';
import { analyze } from '../src/design/analysis/index';

for (const d of PRESETS) {
  console.log(`\n=== ${d.name} ===`);
  let a = analyze(d);
  for (let step = 0; step < 4; step++) {
    const issue = a.issues[0];
    if (!issue) break;
    const fix = issue.fixes[0];
    if (!fix) { console.log('  no fix for', issue.id); break; }
    const next = fix.apply(d);
    a = analyze(next);
    console.log(`  ${issue.id} -> ${fix.label}`);
    console.log(`    netFull ${Math.round(a.mass.netFullKg)}  empty ${Math.round(a.mass.netEmptyKg)}  BG ${(a.mass.bg*100).toFixed(1)}cm  GM ${(a.mass.waterline.gm*100).toFixed(1)}cm  SI ${Math.round(a.strength.si)}  end ${a.power.enduranceH.toFixed(1)}h  range ${a.power.rangeKm.toFixed(0)}km  issues ${a.issues.map(i=>i.id).join(',')}`);
    if (issue.id === a.issues[0]?.id && fix.label === a.issues[0]?.fixes[0]?.label) break;
  }
}

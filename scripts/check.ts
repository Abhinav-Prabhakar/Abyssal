import { PRESETS } from '../src/design/presets';
import { analyze } from '../src/design/analysis/index';

for (const d0 of PRESETS) {
  let d = structuredClone(d0);
  console.log(`\n=== ${d.name} ===`);
  for (let step = 0; step < 3; step++) {
    const a = analyze(d);
    console.log(`state ${step}: netFull ${Math.round(a.mass.netFullKg)} empty ${Math.round(a.mass.netEmptyKg)} BG ${(a.mass.bg*100).toFixed(1)} GM ${(a.mass.waterline.gm*100).toFixed(1)} SI ${Math.round(a.strength.si)} end ${a.power.enduranceH.toFixed(1)}h range ${a.power.rangeKm.toFixed(0)} score ${a.score.total} ${a.score.verdict}`);
    console.log(`  issues: ${a.issues.map(i=>i.id).join(', ') || 'none'} | checks: ${a.checks.map(c=>`${c.id}:${c.pass?'Y':'N'}`).join(' ')}`);
    const issue = a.issues.find(i => i.severity !== 'note');
    if (!issue) break;
    const fix = issue.fixes[0];
    if (!fix) break;
    console.log(`  -> ${fix.label}`);
    d = fix.apply(d);
  }
}

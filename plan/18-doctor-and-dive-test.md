# 18 — Design Doctor & Dive Test

**Diagnose, don't verdict.** The doctor is a rule engine over the analysis; the dive test is a deterministic 1-DOF script that turns the numbers into a sequence of events. Together they answer the only question that matters: *what is stopping this design, and what would I change?*

---

## 1. The doctor contract

```ts
type Severity = 'blocker' | 'warning' | 'note';

interface Fix {
  id: string;
  label: string;              // '+70 L tank'
  preview: string;            // 'margin +63 → −8 kg'
  apply(design: Design): Design;
}

interface Issue {
  id: string;
  domain: 'buoyancy' | 'stability' | 'hull' | 'power' | 'life' | 'crew' | 'cost';
  severity: Severity;
  title: string;              // one sentence, no jargon
  why: string;                // two lines max, values interpolated
  formula?: string;           // 'BG = y_CB − y_CG'
  fixes: Fix[];               // 0–2
}

interface Rule {
  id: string;
  evaluate(design: Design, a: Analysis): Issue | null;
}
```

**Invariants**
- An issue never exists without the computed value that produced it.
- An issue never exists without either a fix or an explicit `no fix available` explanation.
- At most three issues are rendered; the rest are ranked and queued.
- Fixing an issue makes it disappear immediately; it only returns if the design recreates it.
- The doctor runs synchronously on every analysis (< 0.3 ms for 30 rules).
- The doctor is deterministic and testable without a DOM.

## 2. Ranking

```
rank = severityWeight · 1000 + missionWeight · impact
severityWeight: blocker 3, warning 2, note 1
impact ∈ [0, 1]  — normalized size of the violation
missionWeight ∈ [0.5, 1.5] — how much this domain matters to the mission
```

Mission weights:

| Domain | Kelp Survey | Wreck Inspection | Vent Sampling |
|---|--:|--:|--:|
| buoyancy | 1.5 | 1.5 | 1.5 |
| stability | 1.2 | 1.3 | 1.4 |
| hull | 0.8 | 1.1 | 1.5 |
| power | 1.2 | 1.3 | 1.0 |
| life | 1.1 | 1.2 | 1.2 |
| crew | 0.8 | 1.0 | 1.0 |
| cost | 0.7 | 0.8 | 0.8 |

Ties break by domain order, then by issue ID, so the order never flickers between frames.

## 3. The rules

Twenty-seven rules ship in the MVP. Each is listed with its exact predicate, its copy, and its fix.

### 3.1 Buoyancy

| # | Rule | Predicate | Severity | Copy | Fix |
|---|---|---|---|---|---|
| 1 | `CANNOT_SUBMERGE` | `margin(full) > 0.003·D` | blocker | “You are **{kg} kg too light** to submerge. Add {L} L of ballast volume or {kg} kg of trim.” | Add tank `{ceil(L/10)*10} L`; add trim `{kg}` low |
| 2 | `CANNOT_SURFACE` | `margin(empty) < −0.003·D` | blocker | “Even with every tank blown she is **{kg} kg heavy**. Remove {kg} kg or add {L} L of buoyancy.” | Drop 25 kg weight; remove trim; add 60 L tank |
| 3 | `NO_EMERGENCY_BLOW` | no blow tank **or** free air < required | blocker | “No emergency blow. Fit a {L} L / 200 bar reservoir — {kWh} kWh to recharge.” | Add air reservoir |
| 3b | `BLOW_TOO_DEEP` | target > 120 m and no droppable weights | warning | “Emergency blow is ineffective at {depth} m. Carry 50 kg of droppable weights or pump out.” | Add droppable weight |
| 4 | `NO_BALLAST` | `ΣV_t < 0.02·V_disp` | warning | “No useful ballast authority: {L} L for a {D} L hull.” | Add 300 L tank |
| 5 | `TANK_TOO_SMALL` | `f* > 0.92` | warning | “You need {pct}% of your tank to go neutral. There is no room to trim.” | Add 140 L tank |

### 3.2 Stability and trim

| # | Rule | Predicate | Severity | Copy | Fix |
|---|---|---|---|---|---|
| 6 | `CG_ABOVE_CB` | `BG < 0.02` | blocker | “CG is {cm} cm above CB. Move {moveKg} kg to the keel or add {leadKg} kg of lead low.” | Move battery low; add keel lead |
| 7 | `CG_MARGINAL` | `0.02 ≤ BG < 0.06` | warning | “Only {cm} cm of stability. Lower the battery or add keel weight.” | Add 25 kg lead low |
| 8 | `GM_LOW` | `GM_eff < 0.03` | blocker | “On the surface she is tender: GM {cm} cm. Lower the sail or widen the beam.” | Move battery low; reduce sail |
| 9 | `FREE_SURFACE` | `ΣFSM/m > 0.25·GM` | warning | “Half-full tanks cost {cm} cm of GM. Blow or fill them fully before surfacing.” | Set fill to 0 or 1 |
| 10 | `OUT_OF_TRIM` | `abs(T/g) > 0.03·m·L` | warning | “{kgm} kg·m bow-down. Move the battery {moveM} m aft or add {trimKg} kg of trim at the stern.” | Move battery; add trim aft |
| 11 | `TRIM_TANK_FORWARD` | blow tank `> 0.15L` forward of CG and trim out | warning | “Trim tank is {dist} m forward of CG; its arm is only {arm} m. Move it aft or add a second tank.” | Move tank; add aft tank |

### 3.3 Hull

| # | Rule | Predicate | Severity | Copy | Fix |
|---|---|---|---|---|---|
| 12 | `HULL_STRENGTH` | `SI < 60` | blocker | “At {depth} m the hull is **{SI} / 100** — fragile. {mm} mm of wall would fix it at +{kg} kg.” | Auto-thickness |
| 13 | `HULL_MARGINAL` | `60 ≤ SI < 85` | warning | “Strength index {SI} at {depth} m is marginal. {mm} mm adds {kg} kg.” | Auto-thickness |
| 14 | `HULL_OVERBUILT` | `SI > 110` | note | “The hull is overbuilt: {mm} mm of wall is carrying {kg} kg you could spend on ballast.” | Reduce to auto |
| 15 | `VOLUME_PER_CREW` | `crew > 0 && freeVol/crew < 1.2` | blocker | “{crew} crew need {need} m³; this hull has {have} m³ of free volume.” | Grow hull; remove payload; reduce crew |
| 16 | `PACKING` | `ΣcomponentVolume > 0.7·V_hull` | blocker | “Components fill {pct}% of the hull. There is no room to move.” | Remove payload; grow hull |

### 3.4 Power

| # | Rule | Predicate | Severity | Copy | Fix |
|---|---|---|---|---|---|
| 17 | `ENDURANCE_SHORT` | `t_e < missionTime/0.85` | blocker | “Battery limits endurance to **{min} min**; the mission needs **{need} min**.” | Add pack; reduce hotel; slower cruise |
| 18 | `RANGE_SHORT` | `range < target/0.85` | warning | “Range is {km} km against a {target} km target.” | Add pack; reduce hotel |
| 19 | `MOTOR_UNDERPOWERED` | `topSpeed < 1.0 m/s` | warning | “Top speed {kn} kn. She will not make headway against the transit.” | Bigger motor/prop |
| 20 | `BATTERY_POWER_LIMIT` | `P_max < motorContinuous` | blocker | “The pack delivers {packKW} kW; the motor wants {motorKW} kW.” | Larger pack; smaller motor |
| 21 | `PUMP_SLOW` | blow time > 20% of mission | warning | “Pumping out at {depth} m takes {min} min. The dive cycle is {pct}% pumping.” | Bigger pump; emergency blow |
| 22 | `HOTEL_HIGH` | `P_hotel > 0.5·P_cruise` | note | “Hotel load is {W} W — {pct}% of the cruise budget.” | Trim lights/electronics |

### 3.5 Life support and crew

| # | Rule | Predicate | Severity | Copy | Fix |
|---|---|---|---|---|---|
| 23 | `NO_LIFE_SUPPORT` | `crew > 0 && no LS unit` | blocker | “{crew} crew and no life support.” | Add LS unit |
| 24 | `LS_SHORT` | `LS endurance < missionTime/0.85` | warning | “O₂ runs out at {haveH}; the mission needs {needH}.” | Add O₂ bottles; larger unit |
| 25 | `CREW_OVER` | `crew > LS capacity` | warning | “The unit supports {n}; you have {crew}.” | Bigger unit |

### 3.6 Cost

| # | Rule | Predicate | Severity | Copy | Fix |
|---|---|---|---|---|---|
| 26 | `OVER_BUDGET` | `cost > budget` | warning | “{pct}% over budget: {cost} kcr against {budget} kcr.” | Cheaper battery; thinner hull; smaller payload |

That is the whole MVP rulebook. The number 26 is deliberately small enough to test exhaustively and large enough to feel like a real diagnostic.

## 4. Copy rules

- **Numbers first, jargon second.** “12 kg too light” before “positive residual buoyancy”.
- **One sentence for the title, two for the why.** No paragraphs.
- **Always name the fix in the same units as the problem.** kg, L, mm, min, kcr.
- **Never say safe, seaworthy, certified, or guaranteed.** The strongest word is “passes this estimate.”
- **Never repeat the title in the why.** The why adds the mechanism or the tradeoff.
- **Round like a human.** 12 kg, not 11.74 kg. 4 cm, not 0.041 m. 48 min, not 47.6.
- **The fix label shows the delta.** `+70 L tank`, `+63 kg lead low`, `Move battery low`.

## 5. Fixes

A fix returns a new design; it never mutates in place. That makes every fix an undoable command and lets the button preview the resulting margin without committing.

```ts
const fixAddTank = (litres: number): Fix => ({
  id: `add-tank-${litres}`,
  label: `+${litres} L tank`,
  preview: `margin ${fmt(marginNow)} → ${fmt(marginAfter)} kg`,
  apply: d => addTank(d, { volume: litres, station: -0.05, mount: 'low' }),
});
```

Fix selection is conservative:
- Add the **smallest** tank or weight that clears the threshold, rounded up to a catalogue size.
- Prefer moving an existing component over adding mass.
- Prefer low mountings when stability is the issue.
- Never apply two fixes at once; the user can chain them.
- A fix that would create a new blocker is still offered, with the preview naming it: `+70 L tank · creates 41 min endurance`.

## 6. The dive test

### 6.1 Script

```
PREP     2 s      checks, hatches, systems
FLOOD    t_fill   vent to 100%; abort if margin(full) > 0
DESCEND  t_down   planes 15° down, cruise forward speed, target depth
HOLD     t_hold   auto-depth, mission hold time
BLOW     t_blow   emergency air (12–20 s) or pump at depth
ASCEND   t_up     positive buoyancy + planes, surface at 0 m
DONE              result sheet
```

The test runs at a fixed **20 Hz**, rendered at 60 FPS with interpolation. Time is compressed per segment, because a 45-minute hold cannot play in real time and the product promises a five-minute loop:

| Segment | Mission time | Time scale | Real time (Kelp Skiff, 30 m) |
|---|---|---:|---:|
| PREP | 2 s | 1× | 2 s |
| FLOOD | 6 s | 4× | 1.5 s |
| DESCEND | 60 s | 4× | 15 s |
| HOLD | 45 min | 60× | 45 s |
| BLOW | 8 s / drop / pump | 2× / 2× / 30× | 4 s / 1 s / ≤ 20 s |
| ASCEND | 45 s | 4× | 11 s |
| **Total** | **~47 min** | — | **~78 s** |

The timeline always shows **mission time**; the telemetry spine shows `×60` while the clock is compressed. A `1×` toggle plays the real schedule for anyone who wants to watch it. `Skip to result` fast-forwards the same deterministic integrator.

### 6.2 Vertical dynamics

```
m_eff   = m + 0.2 · ρ · V_disp                  added mass
F_buoy  = ρ · V_disp · g
F_grav  = m · g
F_drag  = −0.5 · ρ · Cd_v · A_f · v · |v|        Cd_v = 0.85
F_plane = 0.5 · ρ · v_f² · A_plane · C_L(α)      A_plane = 0.08 · A_f
C_L(α)  = 2π · α, clamped ±1.2
dv/dt   = (F_buoy − F_grav + F_drag + F_plane) / m_eff
```

- `v_f` is the cruise forward speed from the propulsion solver; the script commands it, it does not accelerate.
- Planes are 15° down on descent and 10° up on ascent. If the boat is positively buoyant, descent is impossible even at full down-plane; the test fails at FLOOD with **NO_DIVE**.
- Depth is clamped to `[0, targetDepth + 5]`; hitting the bottom is a soft event, not destruction.
- Pitch is cosmetic: `θ = atan((x_CG − x_CB)/L_arm)`, clamped ±12°, eased at 2 Hz.
- Energy is integrated per step: `E += P(t)·dt`, with hotel, LS, propulsion and pumps.
- **Ascent method**, chosen in this order:
  1. **Emergency blow** if depth ≤ 120 m and air capacity is sufficient: fill moves linearly from 1 to 0.02 over `t_blow`.
  2. **Droppable weights** if the residual negative buoyancy is covered by the carried drop mass: 2 s, mass is removed for the rest of the run.
  3. **Pump out** at depth otherwise: `Q(h)` from `plan/15`, mission time = `ΔV / Q(h)`, played at 30× so a 5-hour pump does not hold the interface hostage.
- The chosen method is named in the event log and in the result (`ascent: blow`, `ascent: drop 100 kg`, `ascent: pump 326 min`).
- The test fails with **PUMP_TIMEOUT** if the pump cannot empty the tanks before the usable energy runs out, and with **NO_BLOW** if none of the three methods is available.

### 6.3 Events

| Time | Event | Caption |
|---|---|---|
| 0:00 | `PREP` | “Hatches secured · systems green” |
| 0:02 | `FLOOD` | “Vent opened · 780 L” |
| 0:08 | `FLOOD` | “Tanks full · margin +63 kg · she will not go down” |
| — | `ABORT` | “Positive buoyancy at full ballast” |

Captions are one line, lower-left, 9 px mono, fading after 4 s. No toasts, no cards.

### 6.4 Failure codes

| Code | Trigger | Result sentence |
|---|---|---|
| `NO_DIVE` | margin(full) > 0 | “She floats. 63 kg too light at full ballast.” |
| `NO_SURFACE` | margin(empty) < 0 | “She dives and stays down. 48 kg heavy with tanks blown.” |
| `NO_BLOW` | no air, no drops, no pump capacity | “No way to blow ballast at depth.” |
| `PUMP_TIMEOUT` | pump cannot empty within energy | “The pump needs 82 min and 0.55 kWh; the pack has 0.31 kWh left.” |
| `ENERGY` | usable energy exhausted | “Battery exhausted at 186 m on the ascent.” |
| `DEPTH` | target > 0.8 × max depth | “Hull margin exhausted at 292 m; target is 320 m.” |
| `STABILITY` | `abs(BG) < 0.02` during hold | “She rolls past 38° at depth; CG is above CB.” |
| `TRIM` | `abs(trim) > 0.03 mL` | “She runs 9° bow-down for the whole descent.” |
| `LIFE` | LS endurance < hold + transit | “CO₂ scrubber exhausted at 1 h 12 min.” |

The first failure is the **limiting factor**. If nothing fails, the limiting factor is the tightest margin among depth, endurance, stability and trim, with the margin quoted.

## 7. Result

The result sheet replaces the tab content in the same right-hand surface. No modal.

```
DIVE TEST                         MARGINAL
──────────────────────────────────────────
Will it dive?        ● yes
Will it surface?     ● yes
Will it stay stable? ● marginal
──────────────────────────────────────────
LIMITING FACTOR
Battery limits endurance to 41 min;
the mission needs 135 min.
                    Fix this →
──────────────────────────────────────────
DIVE & SURFACE   ████████████░░  82
STABILITY        ██████████░░░░  71
DEPTH            ██████████████  96
ENDURANCE        ██████░░░░░░░░  41
──────────────────────────────────────────
depth 120 m · 41 min · 1.9 kWh
[ Replay ]  [ Share card ]
```

### 7.1 Score

```
S_dive    = 100 · Π(check pass ? 1 : 0.45)          checks: flood, descend, hold, blow, ascend
S_stable  = 100 · clamp(BG/0.10) · clamp(GM/0.15) · trimFactor
S_depth   = 100 · clamp(SI/100)
S_endur   = 100 · clamp(t_e / (missionTime · 1.15))
overall   = 0.30·S_dive + 0.25·S_stable + 0.15·S_depth + 0.30·S_endur
```

- `trimFactor = 1 − clamp(|T/g| / (0.03·m·L), 0, 1) · 0.3`.
- The overall score is shown as a number, not stars or a letter. The words are **Pass**, **Marginal**, **Fail**.
- `Pass` requires no blocker, all mission checklist items, and overall ≥ 70.
- `Fail` if any blocker or a dive-test failure. `Marginal` otherwise.
- Scores are never persisted as a ranking; there is no leaderboard.

### 7.2 Mission checklist

Shown beneath the score, failing item first:

```
✓ depth        96 / 100 at 120 m
✓ crew         2 of 2, 1.8 m³/crew
✗ range        21 km of 30 km
✓ payload      camera, sonar
✓ budget       145 of 180 kcr
```

## 8. Determinism and tests

| Test | Fixture | Assertion |
|---|---|---|
| Rule order | design with 5 issues | top 3 sorted by severity then impact |
| No duplicate | same design twice | identical issue IDs and order |
| Copy interpolation | 62.4 kg deficit | copy contains “62 kg” |
| Fix idempotence | apply, apply again | second apply is a no-op |
| Fix undo | apply + undo | design deep-equals original |
| Dive determinism | same design, 2 runs | identical event list and final depth |
| Dive duration | Kelp Skiff fixed | ~80 s real time, ~47 min mission time |
| No-dive | Kelp Skiff preset | `NO_DIVE`, limiting factor as written |
| No-surface | trim 120 kg | `NO_SURFACE` |
| Pump timeout | 400 W pump at 120 m, 0.3 kWh | `PUMP_TIMEOUT` |
| Energy | hold 240 min | `ENERGY` before ascent |
| Score weights | hand-computed fixture | overall within 0.01 |
| Time compression | accelerated vs 1× | same final state |
| Skip | skip at 3 s vs full run | same final state ± 1 step |

## 9. What the doctor must never do

- Show an issue the dive test contradicts without explaining the difference.
- Recommend a fix that makes another blocker worse without saying so.
- Use “unsafe” or “certified.”
- Show an empty state as a green check. If there are no issues, it says **“No blocking issues. Run the test.”**
- Animate for more than 180 ms.
- Cover the boat.

---

*The product promise lives in one sentence the doctor and the result sheet share: the limiting factor, named, quantified, and fixable.*

# 21 — Build Plan & Quality Gates

**Vertical slices, not horizontal layers.** Every milestone ends with something a person can open, change and judge. The first slice is deliberately narrow: one boat, one hull slider, one mass bar, one doctor sentence, one dive test. If that loop is not good, no amount of library breadth will save it.

---

## 1. Build principles

1. **The loop first.** Shape → balance → diagnose → test → share. Each milestone must strengthen at least one arrow in that loop.
2. **Numbers before decoration.** A working formula with ugly typography beats a beautiful panel with fake physics.
3. **The stage is never a placeholder.** From Y2 onward, every screenshot is judged with the boat visible.
4. **Every rule has a test.** A doctor rule without a threshold test is a rumour.
5. **No milestone adds a modal.** If a flow needs one, the flow is wrong.
6. **Cut breadth, never the loop.** Three hull forms done well beat five done badly. The MVP cut order is explicit in §7.
7. **One renderer, one loop.** No second canvas, no second rAF.

## 2. Milestones

### Y0 — Shell and tokens (0.5 session)

**Deliver**
- `src/ui/styles/yard.css` tokens, type scale, hairline system.
- Static shell at 2560 × 1600 and 1440 × 900: top rail, left rail, right sheet, bottom strip, stage aperture.
- Six empty tabs that switch; panel collapse and focus mode.
- A grey placeholder hull in the stage, framed by the aperture.
- Route `#/yard` reachable from the title menu.

**Gate**
- No panel overlaps the aperture at either size.
- Tab switching does not reflow the stage.
- `F` hides the rails; pointer movement restores them.
- No console errors; one rAF.

### Y1 — The model (1 session)

**Deliver**
- `design/types.ts`, `defaults.ts`, `state.ts` with actions, undo/redo, coalescing.
- `catalog/` with all 60 entries and validation.
- Four presets and three missions.
- `hull/profiles.ts` and `stations.ts`: capsule, Myring, superellipse, frame.
- `analysis/hull.ts`: volume, areas, CB, strength, drag inputs.
- `analysis/mass.ts`: ledger, CG, cost.
- 25 unit tests with preset goldens.

**Gate**
- Preset volumes within ±2% of `plan/14` §9.
- Undo restores a drag in one step.
- Analysis ≤ 1.5 ms p95.
- `npm test` green.

### Y2 — The boat on the water (1.5 sessions)

**Deliver**
- `hull/mesh.ts`: loft, caps, sail, fins, prop, skids; rebuild ≤ 8 ms.
- `stage/YardStage.ts`: dawn sky, calm ocean, sand shelf, rocks, fog.
- `CameraRig`: orbit, aperture framing, idle drift.
- `Hydrostatics`: draft and pitch springs from the solved waterline.
- Livery materials: acrylic, aluminium, steel, composite.
- Hull tab wired to form, length, diameter, taper, material, thickness.

**Gate**
- Kelp Skiff floats at its solved draft ± 2 mm.
- +100 kg visibly settles the boat and matches the number.
- Dragging length changes the mesh at 60 FPS.
- Stage ≤ 25 draw calls, ≤ 120 k tris.
- A screenshot at 2560 × 1600 looks like a product, not a prototype.

### Y3 — Balance and diagnose (1.5 sessions)

**Deliver**
- Mass tab: ledger, drag along the hull, mount bands, Weight-vs-Water bar, ballast range bar.
- Ballast tab: 1–3 tanks, fill, neutral solve, pump/vent, emergency blow.
- `analysis/stability.ts`: waterline solve, BG, GM, trim, free surface.
- Doctor engine with the 27 rules; ranking; top three; fix previews and undo.
- Bottom strip: mass/displacement, CG/CB/GM, limiting factor.

**Gate**
- Kelp Skiff opens with `CANNOT_SUBMERGE` and the exact 63 kg copy; the fix clears it.
- Moving the battery low changes BG and the righting arrow.
- A 3-tank design can be trimmed within the neutral window.
- Doctor updates in ≤ 1 frame; fix is undoable.
- No rule fires on a healthy fixture.

### Y4 — Energy and life (1 session)

**Deliver**
- Power tab: storage, motor, prop, hotel, energy bar.
- `analysis/drag.ts`, `propulsion.ts`: speed solve, cruise, endurance, range.
- `analysis/life.ts`: O₂, CO₂, volume per crew.
- Crew & payload tab, Water & mission tab.
- Mission checklist and budget.

**Gate**
- Reef Runner top speed in 2.5–3.5 kn, endurance 3–5 h.
- Pump energy at 120 m within 1% of the hand calculation.
- Changing water density changes draft and ballast requirement.
- Life support flags fire at the right crew counts.

### Y5 — The dive test (1.5 sessions)

**Deliver**
- `simulation/vertical.ts` and `diveTest.ts`: fixed 20 Hz, six segments, events, failure codes.
- Telemetry spine, timeline strip, depth ruler, stage director.
- Result sheet: verdict, limiting factor, four scores, checklist.
- Replay, skip, 2×; deterministic.

**Gate**
- Same design twice → identical event list and final state.
- Kelp Skiff fails with `NO_DIVE` and the copy in `plan/18`.
- An energy-starved design fails with `PUMP_TIMEOUT` or `ENERGY`, not a hang.
- Result sheet fits the right sheet without scrolling at 1440 × 900.
- A full run is watchable at 60 FPS.

### Y6 — Views and sharing (1.5 sessions)

**Deliver**
- Side view: orthographic camera, SVG profile, CG/CB, trim arrow, component blocks.
- Section view: clipping plane, cut face, station strip.
- Exploded view: layout, stagger, leader lines, clickable labels.
- Livery: 8 palettes, name and hull number decals.
- Share card: offscreen render, 2D composition, PNG export.
- Share codec: deflate/base64url, migration, validation.
- Local persistence and saved designs.

**Gate**
- Profile overlay matches the mesh within 1 px at three zooms.
- Exploded labels do not overlap at 1440 or 2560.
- Card is byte-identical across two renders.
- Link round-trips 100 random designs; 100 corrupt links fail gracefully.
- Refresh restores the last design and its camera mode.

### Y7 — Polish and performance (1.5 sessions)

**Deliver**
- Responsive rules down to 900 px; bottom-sheet mode below 900.
- Keyboard map, focus rings, aria labels, reduced motion.
- Motion pass: every transition in `plan/13` §10.
- Performance: draw calls, tri budget, texture budget, adaptive scale.
- Failure fallbacks: context loss, storage, fonts, huge designs.
- Empty and edge states: 0 crew, 0 ballast, 20 m hull, budget 0.

**Gate**
- 60 FPS at 2560 × 1600, scale ≥ 0.85, all four view modes.
- 60 FPS with the dive test running.
- Keyboard-only: reach every control, run a test, export a card.
- No console errors across the full QA script.
- `npm run build` clean; `tsc --noEmit` clean.

### Y8 — Ship (0.5 session)

**Deliver**
- README Phase 2 section: hero, six screenshots, a 10 s clip of the boat settling, the five-minute loop, architecture, performance table.
- Capture script at 2560 × 1600, fixed camera, consistent grade.
- Final `npm run build`, `docs/` build, commit, push.
- No CI files, no `gh-pages`.

**Gate**
- README renders on GitHub; images return 200.
- Pages build from `main/docs` works at the repo subpath.
- Fresh clone → `npm install` → `npm run dev` → Design Lab in two clicks.

## 3. Order of integration

```
Y0 shell ──► Y1 model ──► Y2 stage ──► Y3 balance ──► Y4 energy ──► Y5 test ──► Y6 share ──► Y7 polish
                 │            │             │              │            │
                 └─ hull tab ─┘             └─ ledger ─────┘            └─ result
```

The vertical slice that must be demoable after Y3:

> Open Kelp Skiff → see 63 kg light → click Fix → watch the boat settle → run a 30 m dive → pass.

Everything else is breadth added around that spine.

## 4. Task list (checklist)

### Model
- [ ] `types.ts` with `Design`, `Analysis`, `ComponentDef`, `Issue`, `DiveResult`
- [ ] `defaults.ts` limits and `clampDesign`
- [ ] catalog JSON for 10 categories, 60 entries
- [ ] presets + missions with golden outputs
- [ ] store with undo, redo, coalescing
- [ ] hull profiles: capsule, Myring, superellipse, frame
- [ ] station table + Simpson/trapezoid integrals
- [ ] strength model + auto-thickness bisection
- [ ] mass ledger + CG + cost
- [ ] waterline solver + BG/GM/trim
- [ ] drag + propeller + speed solve + endurance
- [ ] life support + crew volume
- [ ] mission checklist + score
- [ ] 26 doctor rules + ranking + fixes
- [ ] dive test state machine + vertical integrator

### Stage
- [ ] hull loft mesh + rebuild
- [ ] sail/fins/prop/skids
- [ ] four material looks + livery + decals
- [ ] showroom scene (sky/ocean/shelf)
- [ ] camera rig + aperture framing
- [ ] hydrostatic springs
- [ ] displacement balloon
- [ ] side overlay
- [ ] section clip + SVG
- [ ] exploded layout + labels
- [ ] card render + composition

### UI
- [ ] shell layout + collapse + focus mode
- [ ] slider / segmented / stepper / ledger rows
- [ ] Hull tab
- [ ] Mass tab + drag
- [ ] Ballast tab + neutral solve
- [ ] Power tab
- [ ] Crew tab
- [ ] Water tab
- [ ] doctor footer + fix preview
- [ ] bottom strip
- [ ] dive test spine + timeline + result
- [ ] share overlay
- [ ] field manual sheet
- [ ] keyboard map
- [ ] responsive rules

### Quality
- [ ] unit suite (analysis, doctor, codec, mesh)
- [ ] browser QA script
- [ ] screenshot set at three sizes
- [ ] performance harness
- [ ] README phase 2
- [ ] build + push

## 5. Ownership and file contracts

If built with subagents, these boundaries prevent collisions. The lead owns integration and every file marked **shared**.

| Area | Owner | Files |
|---|---|---|
| Model | A | `design/types`, `defaults`, `catalog`, `presets`, `missions`, `state` |
| Physics | B | `analysis/**`, `doctor/**`, `simulation/**` |
| Stage | C | `stage/**`, `design/hull/mesh`, `materials` |
| UI | D | `ui/yard/**`, `ui/styles/**` |
| Share | E | `design/share/**` |
| Integration | Lead | `main.ts`, `app/**`, `index.html`, `package.json` (shared) |

Contracts frozen at Y1: `Design`, `Analysis`, `Issue`, `DiveResult`, `YardStage` API, QA API. Any change is a lead-approved interface change with a migration.

## 6. Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| Physics becomes a spreadsheet | Medium | Vertical slice; every number has a stage consequence; doctor copy is the product |
| Big lead mass feels absurd | Medium | Explain it in the ledger (“a single-skin hull needs fixed ballast”); allow auto-trim; show the real mass breakdown |
| Acrylic transmission kills FPS | High | Fake acrylic: opacity + fresnel, no transmission pass; measure at Y2 |
| Camera framing fights the sheet | Medium | Aperture solve tested at 3 aspect ratios; collapse animation |
| Doctor nags or contradicts | Medium | Threshold tests; fix preview; top three; re-evaluate after fix |
| Dive test feels like a cutscene | Medium | Scrub after run; 2×; live telemetry; stage stays interactive |
| Share card diverges | Low | Render from the same resolved design; deterministic camera and clock |
| Scope creep into CFD/accounts | High | The out-of-scope list in `plan/12` is a contract |
| 8 GB memory pressure | Medium | One renderer, dispose on mode switch, no transmission, texture budget |
| Phase 1 regression | Medium | Mode switch is additive; expedition smoke test at every milestone |

## 7. Cut order

If time runs short, cut in this order. The loop must survive every cut.

1. Frame AUV preset (keep three boats).
2. Frame hull family (keep capsule, Myring, superellipse).
3. Section view (keep side and 3D).
4. Fifth and sixth livery palettes.
5. Saved-design list (keep autosave and links).
6. Exploded stagger animation (keep the static exploded layout).
7. Dive test replay/scrub (keep run and result).
8. Field manual formulas (keep the disclaimer).

Never cut: the doctor, the dive test, the mass ledger, the share link, the stage.

## 8. Definition of done (Phase 2 MVP)

A new user can:

1. Open **DESIGN LAB** from the title screen.
2. Pick **Kelp Skiff**, rename it, change its livery.
3. Drag length and diameter, and watch the boat and the numbers change.
4. See **63 kg too light** and click **+70 L tank**.
5. Watch the boat settle, run a 30 m dive, and pass or fail with a named reason.
6. Open the mass ledger, move the battery, and see CG and the righting arrow respond.
7. Open the section view, cut the hull at 2.4 m, and read the stability markers.
8. Explode the boat, click the battery, and land on its ledger row.
9. Export a card, copy a link, open it in a new tab, and find the same design.
10. Refresh and find the design still there.
11. Do all of it at 60 FPS, at 2560 × 1600, without a single modal.

## 9. Verification script

Run at every milestone after Y2:

```
1. npm run typecheck
2. npm test
3. npm run build
4. npm run dev
5. open #/yard
6. load each preset; screenshot
7. apply every doctor fix; undo each
8. run each dive test to completion; skip each
9. cycle 3D / side / section / exploded at 1440 and 2560
10. export a card; open the link in a private window
11. throttle CPU 4×; confirm the UI stays responsive
12. check console: zero errors, zero warnings from our code
13. record stats: fps p95, calls, tris, rebuild ms
```

## 10. Effort

| Milestone | Sessions | Cumulative |
|---|--:|--:|
| Y0 Shell | 0.5 | 0.5 |
| Y1 Model | 1.0 | 1.5 |
| Y2 Stage | 1.5 | 3.0 |
| Y3 Balance | 1.5 | 4.5 |
| Y4 Energy | 1.0 | 5.5 |
| Y5 Dive test | 1.5 | 7.0 |
| Y6 Views + share | 1.5 | 8.5 |
| Y7 Polish | 1.5 | 10.0 |
| Y8 Ship | 0.5 | 10.5 |

Ten and a half focused sessions. The model and the stage are the expensive half; the UI is fast once the tokens and rows exist. If the estimate slips, apply §7, not heroics.

---

*The build is done when the five-minute loop is true: a stranger can design a boat, understand why it floats, fix it, test it, and want to show someone.*

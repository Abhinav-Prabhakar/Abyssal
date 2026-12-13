# ABYSSAL — Photoreal Submarine Simulator & Submarine Sandbox

**Master plan & index.** Project name: **Abyssal**. Two modes, one vessel and one design yard:

- **Expedition** — you drive and walk the **RV Erebus**, a 64 m diesel-electric deep-ocean research submarine, through a living shelf at a locked **60 FPS on Apple M2 / 8 GB** in the browser, with Blender-authored assets.
- **The Yard** — a Kerbal-ish **submarine design calculator**: shape a hull, balance it, read the doctor, run a scripted dive test, and share the design card. Not CAD, not CFD, not certification.

Phase 1 is shipped. Phase 2 is planned in documents 12–21 and built around one promise: **in 5 minutes, design a sub, understand why it floats/dives, run a dive test, diagnose the limiting factor, and share a design card.**

---

## 1. Vision

You start on the surface at dawn, the hull ticking as it warms in the sun. You drop through the bridge hatch, walk the spine of the boat, sit at the helm, and flood the ballast tanks. The world outside goes from gold to teal to ink. Kelp forests give way to coral gardens, then a broken freighter, then hydrothermal vents breathing black smoke into the dark. You drive with real inertia — a 1,860-tonne object that does not want to stop. You can leave the helm, walk the decks, stand in the observation blister while a humpback passes close enough to make the hull sing.

**Pillars**

1. **Believable water.** One continuous ocean from above the surface to 650 m: Gerstner swell, Snell's window, total internal reflection, depth absorption, caustics, god rays, marine snow, hull wake, propeller cavitation.
2. **A submarine you can feel.** Real mass, real drag, real ballast. The boat settles when you flood, rises when you blow, and leans into a turn.
3. **A place, not a tech demo.** A coherent 2 km × 2 km continental shelf with six named biomes and a hand-placed expedition route.
4. **Two ways to inhabit it.** Drive from the helm / exterior chase camera, or walk the full two-deck interior in first person and operate stations by hand.
5. **Restraint in service of realism.** Filmic grade, physical lens behaviour, minimal HUD, diegetic gauges, synthesized diegetic audio.

**Definition of done (MVP+):** Menu → depart → drive on the surface → flood and dive → walk interior → read working gauges → kelp forest, reef, wreck and vent all visitable → photo mode → stable 60 FPS with adaptive quality → no console errors → `npm run build` clean.

---

## 2. What the player can do

| Action | Where | Input |
|---|---|---|
| Helm: throttle, rudder, dive planes | Helm seat (interior) or exterior | W/S, A/D, ↑/↓, mouse drag levers |
| Flood / blow ballast | Dive station or helm | Space (blow), C (flood) |
| Auto depth / auto heading | Helm | G, H |
| Sonar ping + waterfall | Sonar shack | X; click console |
| Floodlights, interior lights, red night lights | Anywhere | L, K |
| Periscope / masts | Control room | P |
| Walk interior, climb ladders | On foot | WASD, mouse, E, ladder auto-mantle |
| Camera modes | Anywhere | Tab cycles: helm / walk / chase / orbit / photo |
| Photo mode + capture | Anywhere | `F2` toggles photo mode; capture saves a PNG |
| Fast travel to stations | Interior | Click a station on the deck plan |
| Expedition log | Anywhere | J |

No guns, no arcade damage. Collisions are soft and recoverable. The fantasy is competence and awe.

---

## 3. Technical stack

- **Rendering:** Three.js r18x (WebGL2), custom ShaderMaterials for water, seabed, caustics, kelp, fish, volumetrics. `postprocessing` via Three's EffectComposer with hand-written passes.
- **Language/build:** TypeScript, Vite, no framework for the 3D layer. DOM + CSS for UI (sharper text, cheaper than canvas UI).
- **Assets:** Blender 5.3 headless Python builds → glTF binary (`.glb`), PBR textures baked/generated procedurally → WebP. No runtime downloads.
- **Physics:** bespoke fixed-step (120 Hz) rigid-body-ish submarine model + heightfield collision. No external physics engine.
- **Audio:** Web Audio synthesis + generated impulse responses; engine loop is granular synthesis, sonar is a synthesized chirp through a custom convolution reverb.
- **Quality:** adaptive render scale, three quality tiers, instancing everywhere, GPU vertex animation, baked AO for interior.
- **Target machine:** Apple M2 8-core GPU, 8 GB, 1440×900 logical (Retina 2×). Chrome. Budget below.

---

## 4. Performance contract (non-negotiable)

Measured on the M2 at 1440×900, "High" tier:

- **Frame time p95 ≤ 16.6 ms**, adaptive scaler allowed to dip resolution to 0.65× before dropping effects.
- ≤ **450 draw calls** visible; ≤ **2.8 M triangles** submitted (after culling/LOD).
- ≤ **1.2 GB** JS heap + GPU textures; initial download ≤ **35 MB** (gzip/br compressed glb + webp).
- Initial interactive load ≤ **8 s** on a warm cache, ≤ 15 s cold.
- Zero per-frame allocations in the hot path (pooled vectors, typed arrays).
- Interior never rendered while outside; distant biomes culled by zone; fish animated on GPU.
- Quality tiers: **Cinematic** (photo mode, pauses sim), **High** (default), **Balanced** (1.0× DPR cap, fewer particles, no god-ray raymarch), **Battery** (0.75× scale, reduced scatter).

Full budgets and tactics: `plan/07-rendering-and-performance.md`.

---

## 5. Delivery milestones

| # | Milestone | Gate |
|---|---|---|
| 0 | Plans (this document set) | Signed off |
| 1 | Skeleton: Vite, engine loop, input, quality manager, loading screen | Empty stage at 60 FPS |
| 2 | Ocean + sky + seabed + caustics + post FX | Screenshot quality bar met; ≥ 70 FPS |
| 3 | Blender exterior hull + materials + propeller + lights | GLB inspected, silhouette reads at 20 m |
| 4 | Submarine physics, ballast, autopilot, chase camera | Boat handles; surface/dive transition smooth |
| 5 | Interior geometry + walk controller + stations + gauges | Two decks walkable, no gaps, 60 FPS indoors |
| 6 | Flora/fauna + six biomes + landmarks + particles | Kelp/reef/wreck/vent shots are "wow" |
| 7 | HUD, menus, audio, photo mode, expedition log | Cohesive product, no placeholder UI |
| 8 | Performance hardening, QA matrix, README, git push | All contracts pass |

---

## 6. Repository layout

```
Submarine/
├── plan.md                    ← this file
├── plan/                      ← the document set
├── index.html
├── src/
│   ├── main.ts                ← bootstrap, state machine
│   ├── core/                  ← loop, input, quality, assets, audio bus
│   ├── world/                 ← ocean, sky, terrain, scatter, creatures, particles, biomes
│   ├── sub/                   ← hull assembly, physics, systems, propeller, lights
│   ├── interior/              ← walk controller, stations, gauges, sonar console
│   ├── camera/                ← director + camera rigs
│   ├── ui/                    ← DOM UI, HUD, menus, photo mode
│   ├── fx/                    ← post-processing passes, caustics, god rays
│   └── data/                  ← tuning constants, species, landmarks, text
├── shaders/                   ← GLSL chunks imported as strings
├── art/
│   ├── scripts/               ← Blender headless build scripts
│   ├── source/                ← .blend files (generated, versioned)
│   └── renders/               ← beauty renders for QA
├── public/
│   ├── models/                ← exported .glb
│   └── textures/              ← generated .webp
├── tools/                     ← asset build + QA scripts
└── docs/                      ← screenshots, this plan rendered
```

---

## 7. The Phase 1 document set

1. [`plan/01-art-direction.md`](plan/01-art-direction.md) — look, light, grade, lens, typography, UI language.
2. [`plan/02-world-and-ocean.md`](plan/02-world-and-ocean.md) — bathymetry, biomes, water optics, weather, landmarks.
3. [`plan/03-submarine-exterior.md`](plan/03-submarine-exterior.md) — RV Erebus dimensions, hull loft, fittings, materials, Blender pipeline.
4. [`plan/04-interior-floorplan.md`](plan/04-interior-floorplan.md) — full deck plans, compartments, furniture, lighting, stations, traffic flow.
5. [`plan/05-simulation-and-controls.md`](plan/05-simulation-and-controls.md) — physics model, systems, cameras, input, missions.
6. [`plan/06-flora-fauna.md`](plan/06-flora-fauna.md) — species list, counts, animation, placement rules, LOD budgets.
7. [`plan/07-rendering-and-performance.md`](plan/07-rendering-and-performance.md) — render graph, shaders, budgets, adaptive quality, memory.
8. [`plan/08-asset-pipeline.md`](plan/08-asset-pipeline.md) — Blender scripts, naming, bakes, export/compression, budgets.
9. [`plan/09-ui-audio-narrative.md`](plan/09-ui-audio-narrative.md) — screens, HUD, sonar, expedition log, synthesized audio design.
10. [`plan/10-quality-and-testing.md`](plan/10-quality-and-testing.md) — QA matrix, FPS harness, visual checkpoints, failure modes.
11. [`plan/11-build-plan.md`](plan/11-build-plan.md) — work breakdown, subagent ownership, file contracts, integration order.

---

## 8. Key risks & mitigations

| Risk | Mitigation |
|---|---|
| 8 GB RAM / unified memory throttling | Bake interior lighting, tiny textures, GPU-instanced life, no runtime texture generation above 1024 except hull/facade atlases |
| Blender → glTF material loss | Bake procedurals to albedo/ORM; carry smooth groups and custom normals; validate with a Three.js inspection scene |
| Water looks like a game | Single physically-motivated scattering model, strong negative space, restrained caustics, no neon; reference photography grading |
| Interior is a corridor of boxes | Real deck plan with sightline design, overhead piping/cable trays, wear decals, warm/cool light contrast, props with stories |
| Scope explosion | Milestones with gates; each milestone independently demoable; cut photo scoring before cutting ocean |
| Subagent collisions | Explicit file ownership and shared contracts in `plan/11`; integration by lead only |

---

## 9. Controls card (final)

**Drive:** W/S throttle +/−, A/D rudder, ↑/↓ dive planes, Space blow ballast, C flood ballast, Shift emergency power, L floodlights, K interior lights, X sonar ping, M masts, R auto-depth, T auto-heading, F2 photo mode.

**Walk:** WASD, mouse look, Shift run, E interact, F flashlight, ladder climb (W), Esc release cursor.

**Camera:** Tab cycle chase / helm / orbit / walk. Scroll zoom in chase/orbit. Right-drag orbit. `1–4` direct camera presets.

**Menu:** Esc pauses. `J` expedition log. `H` help overlay (holds).

---

## 10. Ambient narrative

The boat is the **RV Erebus**, on charter to the **Kermadec Survey**. The expedition log frames four discoveries:

1. **The Kelp Cathedral** — dawn departure, photograph the canopy.
2. **The Verglas** — a 1927 freighter broken on the shelf edge at 210 m; her telegraph still answers the ping.
3. **The Choir** — humpback pod over the abyssal plain at dusk.
4. **Erebus Vent Field** — 420 m, black smokers and tube worms; the reason the boat exists.

No cutscenes. The log updates when you are near and looking. The world tells it.

---

## 11. Phase 2 — The Yard (Submarine Sandbox)

**Positioning.** A hobby/educational submarine design calculator with a living 3D stage. It is **not** CAD, **not** CFD and **not** an engineering certification. It is a place to shape a boat, watch it float, run a scripted dive and understand *why* it behaved that way.

**The five-minute loop**

| Minute | Step | What the product proves |
|---|---|---|
| 0:00 | **Choose** a mission or preset | There is a credible starting point |
| 0:45 | **Shape** length, diameter, taper, material | The boat changes immediately |
| 1:45 | **Balance** ballast, battery, crew, trim | Mass, CG and CB are visible |
| 3:00 | **Read** the doctor's top three issues | The boat is diagnosable |
| 3:45 | **Test** the scripted dive | It behaves in time, not just on paper |
| 4:40 | **Share** a card or a link | The design is theirs |

**Interface rule.** The 3D stage is full-bleed and is the main screen. Controls live in a top rail, a left rail, a single right sheet and a bottom strip. No box inside a box, no modal, no dialog over the boat. The only full-screen surface is the share card. The camera frames the hull inside the aperture left by the panels, and the hull's draft and pitch are driven by the solved hydrostatics, so adding lead visibly settles the boat.

**Phase 2 document set**

1. [`plan/12-sandbox-product.md`](plan/12-sandbox-product.md) — problem, promise, audiences, modes, MVP scope, missions, success criteria.
2. [`plan/13-interface-system.md`](plan/13-interface-system.md) — screen anatomy, panel grammar, six tabs, four view modes, doctor placement, motion, keyboard, responsive rules.
3. [`plan/14-hull-and-hydrostatics.md`](plan/14-hull-and-hydrostatics.md) — hull families, station table, volume and areas, drag, hull strength, mesh generation, preset fingerprints.
4. [`plan/15-stability-and-ballast.md`](plan/15-stability-and-ballast.md) — mass ledger, waterline solve, BG/GM, trim, tanks, pumps, emergency blow, flags, worked examples.
5. [`plan/16-power-and-life-support.md`](plan/16-power-and-life-support.md) — storage classes, motor, propeller, resistance, speed solve, endurance, dive-cycle energy, O₂/CO₂.
6. [`plan/17-component-library.md`](plan/17-component-library.md) — schema, 60-entry catalogue, four presets, three missions, validation.
7. [`plan/18-doctor-and-dive-test.md`](plan/18-doctor-and-dive-test.md) — 27 rules, ranking, fixes, dive state machine, failure codes, score, result sheet.
8. [`plan/19-stage-exploded-and-share.md`](plan/19-stage-exploded-and-share.md) — showroom, camera, live hydrostatics, side/section views, exploded layout, share card and link.
9. [`plan/20-architecture.md`](plan/20-architecture.md) — module map, design type, store and undo, analysis pipeline, routing, persistence, codec, CSS, testing, QA API.
10. [`plan/21-build-plan.md`](plan/21-build-plan.md) — nine milestones, gates, task list, ownership, risks, cut order, definition of done.

**Phase 2 pillars**

1. **The boat is the interface.** Panels attach to the edges; the subject is never covered.
2. **One surface, no boxes inside boxes.** Rows and hairlines, not nested cards.
3. **Explain the why.** Every number has a reason and every problem has a fix.
4. **Test, don't certify.** The dive test says “your pump is the bottleneck,” never “this is seaworthy.”
5. **Generous library, honest ranges.** Generic classes, explicit assumptions, an educational disclaimer.
6. **Make it yours.** Name, livery, hull number, a card worth sharing.
7. **Five minutes to a result.** The first meaningful test is reachable before the manual.

**Phase 2 definition of done.** A stranger opens Design Lab, picks the Kelp Skiff, sees that it is 63 kg too light, applies the fix, watches the boat settle, runs a 30 m dive, reads the limiting factor, exports a card and copies a link that reopens the same design — at 60 FPS, with the boat visible, without a modal.

---

*Phase 1 plan authored 2026-12-12. Phase 2 plan authored 2026-12-13. Machine: Apple M2, 8 GB, macOS, Chrome. Blender 5.3.0.*

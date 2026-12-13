# 11 — Build Plan, Ownership & Integration

## 1. Parallel workstreams

| Stream | Owner | Files (exclusive) | Deliverable |
|---|---|---|---|
| **Lead / integration** | main agent | `index.html`, `src/main.ts`, `src/core/**`, `src/sub/**`, `src/camera/**`, `src/interior/**`, `src/fx/**`, `src/data/**`, `vite.config.ts`, `tsconfig.json`, `package.json` | Engine, ocean, sub assembly, physics, interior walk, integration, perf |
| **A — Blender vessel exterior** | subagent | `art/scripts/exterior/**`, `art/build_exterior.py`, `art/renders/**`, `public/models/sub_*.glb` | Hull, sail, planes, propeller, fittings, LODs, manifest |
| **B — Blender interior** | subagent | `art/scripts/interior/**`, `art/build_interior.py`, `public/models/interior_*.glb` | Two decks, stations, furniture, props, colliders |
| **C — Terrain & landmarks** | subagent | `src/world/terrain.ts`, `src/world/landmarks.ts`, `src/world/scatter.ts`, `tools/gen_terrain.py` | Heightfield, biome splat, wreck/vents/chimneys/rocks placement |
| **D — Life** | subagent | `src/life/**` (all), `shaders/life/**` | Kelp, coral, fish, whales, jellies, particles, biolum |
| **E — UI/audio** | subagent | `src/ui/**`, `src/audio/**`, `src/styles/**`, `public/fonts/**` | Title, HUD, pause, log, photo UI, synthesized audio |

**Rule:** no agent edits another's files. Shared contracts are created by the lead in `src/core/contracts.ts` before streams start. Integration changes by the lead only.

## 2. Contracts (lead provides before spawning)

```ts
// src/core/contracts.ts
export interface FrameContext {
  time: number; dt: number; camera: THREE.Camera;
  renderer: THREE.WebGLRenderer; scene: THREE.Scene;
  quality: QualityTier; depth: number; underwater: boolean;
  sub: SubmarineApi; input: InputApi;
}
export interface WorldModule {
  init(scene: THREE.Scene, ctx: SharedContext): Promise<void>;
  update(f: FrameContext): void;
  setQuality(q: QualityTier): void;
  dispose(): void;
}
export interface QualityTier { level: 0|1|2|3; renderScale: number; particles: number; ... }
export interface SubmarineApi {
  position: THREE.Vector3; quaternion: THREE.Quaternion;
  forward: THREE.Vector3; speedKnots: number; depth: number;
  setInput(i: Partial<HelmInput>): void; state: SubState;
  headlights: THREE.Object3D[]; lightsOn: boolean;
}
export interface InputApi { down(k: string): boolean; pressed(k: string): boolean; ... }
```

Uniform bus (`WorldUniforms`) shared by lead-owned ocean/fx and stream C/D shaders: time, sun dir/colour, water colour, fog params, caustic strength, light pool texture, sub position, camera underwater flag.

## 3. Order of operations

1. Lead writes plan set. ✅
2. Lead scaffolds project, core loop, contracts, uniform bus, quality manager, debug API; verifies a spinning placeholder at 60 FPS.
3. **Spawn A + B** (Blender, long-running) with art docs and manifest spec.
4. Lead builds ocean, sky, seabed stub, lighting, post FX, camera director, submarine physics with placeholder hull.
5. When PC hull minimal exists: **spawn C + D + E** with contracts; lead continues integration.
6. Integrate A hull → verify pivots/scale → replace placeholder.
7. Integrate B interior → walk controller, stations, gauges.
8. Integrate C terrain/landmarks → collision + depth fog alignment.
9. Integrate D life → populate biomes, budgets.
10. Integrate E UI/audio → wire state, menus, photo mode.
11. QA matrix, benchmark, visual polish pass, README, git.

## 4. Milestone demos (each must run)

- **M1:** empty sea horizon + sun + 60 FPS, adaptive scaler working.
- **M2:** ocean surface + underwater transition + caustic seabed + particles; looks good enough to screenshot.
- **M3:** grey-box sub drives with physics and chase cam; ballast dive works.
- **M4:** Blender hull replaces grey-box; lights, prop, wake.
- **M5:** interior walkable with stations and gauges.
- **M6:** all six biomes populated; creature behaviours.
- **M7:** UI/audio/photo mode; title flow.
- **M8:** perf pass, README, push.

## 5. Subagent brief template

Every brief must include:
- Read `plan.md`, `plan/01`, and the relevant domain docs first.
- Exact owned files (and forbidden files).
- The contract/API to consume and export.
- Deliverable + how to verify locally (commands, screenshots, tri counts).
- Performance budget for the stream.
- "Do not touch `src/main.ts`, `src/core/**`, `index.html`, or another stream's files."
- Report format: what was built, what was verified, known gaps, next steps.

## 6. Timeboxing (build session)

| Phase | Target |
|---|---|
| Skeleton + ocean | 60–90 min |
| Sub exterior Blender | 45–75 min (parallel) |
| Interior Blender | 60–90 min (parallel) |
| Terrain + landmarks | 45–60 min (parallel) |
| Life | 45–60 min (parallel) |
| UI/audio | 40–60 min (parallel) |
| Integration + interior walk | 60–90 min |
| Perf + polish + QA | 45–60 min |

## 7. Risk register

| Risk | Owner | Trigger | Response |
|---|---|---|---|
| Blender export slow/fails on 8 GB | A/B | OOM, timeout | reduce subdivision/bake res, split export; use primitive fallbacks |
| Hull pivot/scale wrong | Lead | visual mismatch | fix at load with manifest, avoid re-export |
| Ocean shader too heavy | Lead | p95 > 20 ms | reduce Gerstner count, drop SSR, half-res |
| Life tanks performance | D | > 1.5 ms | halve instances, cull at 90 m, LOD |
| File collisions | Lead | subagent edits | revert, reassign, enforce ownership |
| Context loss | All | browser | reduce texture res, test fresh page |

## 8. Definition of complete product

- Title → expedition → drive → dive → walk → discover, all functional.
- 7 zones, 6 postcard moments, 4 log entries.
- 60 FPS p95 at High on M2, 1440×900.
- No console errors, no placeholder art in view.
- README with badges/screenshots, plan updated, git pushed.
- Built entirely from generated assets; no external copyrighted content; audio synthesized.

## 9. Post-MVP backlog (explicitly deferred)

ROV piloting, diver lockout, damage model, multiple submarines, VR mode, procedural missions, weather system, wake decal persistence, crew NPCs, dynamic music, multiplayer. Not now.

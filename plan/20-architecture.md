# 20 — Architecture, State & Persistence

**A small, boring engine for a product that must feel alive.** Plain TypeScript, immutably updated design data, pure analysis functions, one renderer shared with Phase 1, and a DOM UI with no framework. The interesting part is the model, not the plumbing.

---

## 1. Module map

```
src/
├── main.ts                     ← bootstrap, route switch, single rAF
├── app/
│   ├── App.ts                  ← owns renderer, audio, mode lifecycle
│   ├── routes.ts               ← #/ expedition · #/yard · #/d/{payload}
│   └── title.ts                ← menu integration (Phase 1)
├── design/
│   ├── types.ts                ← Design, Analysis, ComponentDef
│   ├── defaults.ts             ← new design, limits
│   ├── presets.ts              ← four complete boats
│   ├── missions.ts             ← three briefs
│   ├── catalog/                ← one JSON per category + index
│   ├── state.ts                ← store, actions, undo/redo
│   ├── analysis/
│   │   ├── hull.ts             ← stations, volume, areas, strength
│   │   ├── mass.ts             ← ledger, CG, cost
│   │   ├── stability.ts        ← waterline, BG, GM, trim, flags
│   │   ├── drag.ts             ← Cf, k, Cd
│   │   ├── propulsion.ts       ← K_T/K_Q, speed solve, endurance
│   │   ├── life.ts             ← O₂/CO₂/crew volume
│   │   ├── mission.ts          ← checklist, score inputs
│   │   └── index.ts            ← composition + memoization
│   ├── doctor/
│   │   ├── rules/*.ts          ← 27 rules, one file per domain
│   │   └── engine.ts           ← rank, cap at 3, fix execution
│   ├── hull/
│   │   ├── profiles.ts         ← capsule, Myring, superellipse, frame
│   │   ├── stations.ts         ← 96-station table + integrals
│   │   ├── mesh.ts             ← BufferGeometry build/update
│   │   └── materials.ts        ← four material looks + livery
│   ├── simulation/
│   │   ├── diveTest.ts         ← state machine, events, result
│   │   └── vertical.ts         ← 1-DOF integrator
│   └── share/
│       ├── codec.ts            ← deflate/base64url, migrations
│       └── card.ts             ← offscreen render + 2D composition
├── stage/
│   ├── YardStage.ts            ← scene, water, shelf, lights
│   ├── CameraRig.ts            ← orbit, aperture framing
│   ├── Hydrostatics.ts         ← draft/pitch springs
│   ├── Schematic.ts            ← SVG side + section overlays
│   ├── Exploded.ts             ← layout, labels, leader lines
│   └── Livery.ts               ← decals, palette
├── ui/
│   ├── yard/
│   │   ├── Yard.ts             ← shell, rails, sheet, strip
│   │   ├── panels/             ← Hull, Mass, Ballast, Power, Crew, Water
│   │   ├── components/         ← slider, segmented, ledger, doctor, test
│   │   ├── icons.ts            ← inline SVG, 1.5 px stroke
│   │   └── bind.ts             ← fine-grained text/attr updates
│   └── styles/
│       ├── yard.css            ← tokens, layout
│       ├── controls.css        ← rows, sliders, ledger
│       └── stage.css           ← overlays, doctor, card
└── data/
    └── yardText.ts             ← copy, formula labels, disclaimers
```

The Phase 1 tree (`world/`, `sub/`, `interior/`, `life/`, `fx/`) is untouched except for `main.ts` extracting the mode switch and `app/App.ts` owning the renderer.

## 2. The design type

The whole product is a function of this object. It is plain JSON, versioned, shareable, and small enough to snapshot for undo.

```ts
interface Design {
  v: 1;
  id: string;
  name: string;
  hullNumber: string;
  missionId: MissionId;
  hull: {
    form: 'capsule' | 'myring' | 'superellipse' | 'frame' | 'custom';
    length: number;          // m
    diameter: number;        // m
    noseTaper: number;       // 0..1
    tailTaper: number;       // 0..1
    noseFullness: number;    // 1.6..3.0 (Myring)
    boxiness: number;        // 2..6 (superellipse)
  };
  material: { id: MaterialId; thickness: number };  // m
  water: {
    density: 'fresh' | 'brackish' | 'salt';
    targetDepth: number;     // m
    holdMinutes: number;
    targetRangeKm: number;
  };
  ballast: { tanks: TankInstance[] };                // 1..3
  energy: {
    storageId: StorageId;
    capacityKwh: number;
    motorId: MotorId;
    propId: PropId;
    pitchRatio: number;      // 0.5..1.4 × D
    blades: 3 | 4 | 5;
  };
  hotel: {
    lights: boolean;
    electronics: boolean;
    compressor: boolean;
    airReservoir: boolean;
  };
  crew: {
    count: number;           // 0..6
    lsId: LifeSupportId | null;
    o2Bottles: number;
    scrubberKg: number;
    payload: PlacedComponent[];
  };
  trim: { slugs: TrimInstance[] };
  livery: { palette: LiveryId; accent: string; finish: 'matte' | 'gloss' | 'worn'; showName: boolean };
  fixed: PlacedComponent[];  // hull fittings, hotel boxes, life support
}
```

`TankInstance` carries `uid, volume, fill, station, pumpRate, pumpPower, blow`. `PlacedComponent` carries `uid, defId, station, mount`.

**Limits** live in `defaults.ts` and are enforced by `clampDesign`, the only function allowed to produce a design from untrusted input (localStorage, share link, fixes). The UI never clamps; it calls an action.

## 3. Store, actions, undo

```ts
interface Store {
  get(): Design;
  dispatch(action: Action): void;
  subscribe(fn: (d: Design, a: Analysis) => void): () => void;
  undo(): void; redo(): void;
  canUndo(): boolean; canRedo(): boolean;
}
```

- **Immutable updates.** Every action returns a new design with structural sharing: changing the battery replaces `energy` and the root, leaving `hull` and `ballast` reference-identical. That is what makes memoization free.
- **History** is a ring of 100 snapshots (`past`, `present`, `future`). A design is ~1.5 KB of JSON, so the whole history is ~300 KB worst case.
- **Coalescing.** A slider fires `input` continuously. The store applies the value on the next animation frame, and pushes **one** history entry on `change` (pointer up / key up). Dragging a ledger row coalesces the same way.
- **Undo granularity** is one gesture: one slider drag, one component move, one doctor fix, one preset load.
- **No async in the store.** Analysis is synchronous. Persistence is a side effect subscribed outside the store.

Actions:

| Action | Payload |
|---|---|
| `setHull` | partial hull |
| `setMaterial` | id, thickness |
| `setWater` / `setMission` | patch |
| `addTank` / `updateTank` / `removeTank` | instance |
| `setEnergy` | patch |
| `setCrew` / `setLifeSupport` / `setPayload` | patch |
| `addComponent` / `moveComponent` / `removeComponent` | placed component |
| `addTrim` / `removeTrim` | mass, station, mount |
| `setLivery` / `rename` | patch |
| `applyFix` | fix |
| `loadPreset` / `loadDesign` | design |
| `undo` / `redo` | — |

## 4. The analysis pipeline

```
hull ──► mass ──► stability ──► drag ──► propulsion ──► life ──► mission ──► doctor
  │        │          │           │           │            │          │
  └────────┴──────────┴───────────┴───────────┴────────────┴──────────┘
                              Analysis
```

| Stage | Depends on | Cost (M2) |
|---|---|--:|
| `hull` | hull, material | 0.35 ms |
| `mass` | hull + all components + trim | 0.15 ms |
| `stability` | mass + hull + ballast + water | 0.20 ms |
| `drag` | hull | 0.05 ms |
| `propulsion` | drag + energy + hotel | 0.25 ms |
| `life` | crew + hull volume | 0.02 ms |
| `mission` | all of the above + mission | 0.05 ms |
| `doctor` | analysis | 0.20 ms |
| **Total** | | **≤ 1.3 ms** |

**Memoization.** One `WeakMap` per stage, keyed by the input sub-object reference:

```ts
const hullMemo = memo1((hull: Design['hull'], mat: Design['material']) => computeHull(hull, mat));
```

Because updates are structurally shared, changing `crew.count` hits the cached hull, mass is recomputed (it must), and stability/propulsion recompute from the new mass. A battery change skips the hull table entirely. The station table is the expensive object and it survives almost every edit.

**Rebuild scheduling.** The analysis is synchronous on every action. The hull **mesh** rebuild is debounced to the next frame and only runs when the hull/material inputs changed. Slider drags therefore update numbers at input rate and geometry at 60 Hz, which is enough to feel direct.

## 5. Rendering lifecycle

- **One `WebGLRenderer` and one canvas**, owned by `App`. `quality` and `PostFX` from Phase 1 are shared.
- Modes implement `{ enter(), exit(), update(dt), render(dt) }`.
- Entering the Yard: pause expedition simulation, keep its scene in memory for 10 s, build the Yard scene, swap the composer. Exiting: dispose the Yard's geometries/textures after a 10 s grace period, resume the expedition and rebuild its composer if it was released.
- The Yard's ocean and sky are **instances**, not the expedition's, so water state and camera never bleed across modes. Shaders and textures are shared through a small `SharedAssets` cache.
- The single `requestAnimationFrame` loop lives in `main.ts` and dispatches to the active mode. The dive test uses a fixed-step accumulator; the stage uses variable `dt` clamped to 50 ms.

## 6. UI rendering

No React, no virtual DOM. Each panel is a class with:

```ts
class HullPanel {
  el: HTMLElement;
  mount(parent: HTMLElement): void;
  update(design: Design, analysis: Analysis): void;
  destroy(): void;
}
```

- Panels build their DOM once and update text, values, `aria-valuenow`, classes and styles in `update`. Sliders never lose focus or get re-created mid-drag.
- A tiny `h()` helper creates elements; a `bindText` / `bindClass` helper holds references. No template strings re-parsed per frame.
- The shell owns the six panels but mounts only the active one; switching tabs is a class toggle, not a rebuild. Hidden panels are detached from layout with `display: none`.
- The doctor and bottom strip always update, whichever tab is active.
- `update` runs at most once per frame, coalesced through the store subscription.

## 7. Routing

Hash routes, so GitHub Pages needs no rewrite rules:

| Route | Mode |
|---|---|
| `#/` | Expedition (Phase 1) |
| `#/yard` | Design Lab, last local design |
| `#/yard/{presetId}` | Design Lab with a preset |
| `#/d/{payload}` | Design Lab with a shared design |

- On first load with no hash, show the Phase 1 title. The menu gains **DESIGN LAB** as the second item.
- `hashchange` is the only navigation API; no history library.
- Leaving the Yard with unsaved changes is safe: the design autosaves every 400 ms.

## 8. Persistence

```
localStorage
  abyssal.yard.designs.v1   Design[]      max 20, newest first
  abyssal.yard.last.v1      Design
  abyssal.yard.settings.v1  { quality, reduceMotion, units: 'metric' }
```

- Autosave on a 400 ms debounce after any action.
- On quota failure: drop the oldest saved design and retry once; if it still fails, show a one-line strip and keep working in memory.
- `loadDesign` always runs `migrate` then `clampDesign`.
- Export/import as a `.json` file is a `⌘S` menu item in the field manual; the share link is the primary path.
- No accounts, no cloud, no network requests. The product works offline after first load.

## 9. Share codec

```ts
encode(design): string
  strip derived + uids + defaults
  JSON.stringify
  deflate-raw (CompressionStream)
  base64url

decode(payload): Design | { error }
  base64url → inflate → JSON → migrate → validate → clamp
```

- `CompressionStream('deflate-raw')` is available in Chrome 103+; a 12-line fallback stores base64 JSON if absent.
- UIDs are regenerated on decode; they are not part of the design's identity.
- The payload is inputs only. A link opened on a newer version migrates, and one opened on an older version refuses with a clear message rather than guessing.
- Fuzz test: 1,000 random valid designs round-trip deep-equal; 1,000 corrupted payloads return errors, never throw.

## 10. CSS architecture

- Tokens on `.yard` (`--ink`, `--bone`, `--signal`, `--ok`, `--warn`, `--bad`, `--rule`, spacing scale).
- Layout is CSS Grid for the shell, absolute positioning for the stage overlays.
- One class per component, BEM-ish (`sheet`, `sheet__head`, `row`, `row--slider`, `ledger__row`), no utility soup.
- No `!important` except `prefers-reduced-motion` and print.
- All sizes in `rem` for text, `px` for hairlines; `clamp()` for panel width.
- The film-grain overlay from Phase 1 is reused on the stage only, not over the panels.
- Total CSS ≤ 1,800 lines. If it grows past that, a component is doing too much.

## 11. Testing

| Layer | Tool | What |
|---|---|---|
| Pure analysis | `vitest` | 40+ unit tests, preset goldens, monotonicity, invariants |
| Doctor | `vitest` | every rule fires at its threshold ±ε, ranking, fix undo |
| Dive test | `vitest` | determinism, segment durations, failure codes |
| Codec | `vitest` | round-trip fuzz, corruption, migration |
| Mesh | `vitest` + `three` | vertex counts, bounds, determinism |
| UI | local Playwright script | tab switching, slider keyboard, focus, doctor fix, no console errors |
| Visual | screenshot diff | stage at 3 cameras, card render |
| Performance | `window.__yard.stats()` | frame p95, calls, tris, rebuild ms |

`npm test` runs the pure suite in under 3 seconds. The browser suite is a local script, never CI (global rule: no CI/CD).

## 12. QA API

Stable surface for automation, exposed only in dev and QA builds:

```ts
window.__yard = {
  design(): Design,
  loadPreset(id: string): void,
  set(patch: DeepPartial<Design>): void,
  analyze(): Analysis,
  doctor(): Issue[],
  applyFix(id: string): void,
  runDive(opts?: { speed?: 1 | 2 }): Promise<DiveResult>,
  skipDive(): Promise<DiveResult>,
  setView(mode: '3d' | 'side' | 'section' | 'exploded'): void,
  setAperture(open: boolean): void,
  share(): string,
  card(): Promise<Blob>,
  stats(): { fps: number; p95: number; calls: number; tris: number; rebuildMs: number },
};
```

Every visual and functional test in this plan is written against this API.

## 13. Build and delivery

- `npm run build` = `tsc --noEmit && vite build` (already the Phase 1 contract).
- `docs/` is the Pages target built from `main`; no `gh-pages` branch, no CI.
- The Yard is a lazy chunk (`import('./app/yard')`) so the Expedition's first paint is unchanged.
- Base is `./`, so the same build works at `github.io/Abyssal/` and at a custom domain.
- Bundle budget: initial ≤ 1.2 MB gzip (Phase 1 already), Yard chunk ≤ 180 KB gzip excluding shared Three, catalogue JSON ≤ 40 KB.
- `vite.qa.config.ts` keeps a stable port 5174 for automated screenshots.
- Fonts are already local via `@fontsource`; no runtime font fetch.

## 14. Error handling

| Case | Behaviour |
|---|---|
| Invalid share link | open the last design, one-line strip: “That link could not be read. Loaded your last design.” |
| Storage disabled | in-memory only, strip: “Saving is unavailable in this browser.” |
| WebGL lost | panels stay live, stage shows a paused still, auto-restore on `webglcontextrestored` |
| Analysis throws | keep the last good analysis, log once, strip: “A value is out of range; the last result is shown.” |
| Unknown preset | fall back to Kelp Skiff |

No error is ever a modal. The product keeps working.

## 15. Why not a framework

- The UI has six panels and ~40 controls. A framework would add a build step, a re-render model and 40 KB for no benefit.
- The 3D stage is imperative by nature; mixing declarative state with Three objects adds reconciliation bugs.
- A pure store plus fine-grained bindings is easier to test, easier to profile, and keeps the interface at 60 FPS without memoization gymnastics.
- The team is one agent and a plan. Boring wins.

---

*Architecture rule: if a feature needs a new state container, it is not a feature — it is a redesign.*

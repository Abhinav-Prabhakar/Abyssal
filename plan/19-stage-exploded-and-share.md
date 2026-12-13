# 19 — The Stage, Exploded View & Share Card

**A showroom, not a viewport.** The boat floats on a real shelf at dawn. The camera behaves like a camera. The water responds to mass. The exploded view is a technical illustration you can click. The card is a poster worth posting.

---

## 1. The stage

The Design Lab reuses the Phase 1 ocean, sky and post stack in a deliberately reduced configuration: one boat, one sandbank, one horizon. No creatures, no terrain streaming, no interior. That is what buys the frame budget for a beautiful hull.

| Layer | Content | Draw calls |
|---|---|--:|
| Sky | Phase 1 atmospheric sky, dawn preset | 1 |
| Ocean | Phase 1 Gerstner + absorption shader, calm 0.35 m swell | 1 |
| Seabed | 240 × 240 m sand shelf, caustics, ripples, 12 rocks | 3 |
| Distant coast | 6 instanced sea stacks, fog-faded | 1 |
| Boat | hull, sail, fins, prop, fittings | 1–3 |
| Water interaction | contact ring, wake, hull waterline foam | 2 |
| Post | bloom, grade, grain, FXAA | 4 |
| **Total** | | **13–16** |

The Phase 1 renderer already has the shaders; the stage is a second scene graph that borrows them. No new water model, no new sky.

**Time of day** is fixed at dawn (sun 9° above the horizon, warm key, cool fill) for the lab, because consistency makes designs comparable and the card reproducible. A `Light` control in the title screen offers Dawn / Noon / Dusk for photography only; it does not affect physics.

## 2. Camera

```
lens        35 mm equivalent, vertical FOV 37°
near/far     0.05 / 400 m
default     azimuth −32°, elevation 12°, distance 2.8 × L
limits      distance 1.4 L … 4.5 L, elevation 2° … 55°
```

- Custom orbit rig, not `OrbitControls`: damped target (`ζ 0.9`), damped distance, no pan, no roll.
- Pointer down stops the idle orbit; 8 s of stillness resumes it at 0.8°/s.
- Double-click focuses a part: the target eases to its world position over 500 ms, distance to 1.2 × part radius.
- **Aperture-aware framing.** The stage's safe rectangle is measured from the panels (CSS custom properties `--inset-left/top/right/bottom`). The rig solves for a distance and a screen-space pan so the hull's bounding sphere fits inside the aperture with 12% padding:

```
hfov = 2·atan(tan(vfov/2)·aspect_aperture)
d    = radius / sin(hfov/2) · 1.12
pan  = apertureCentre − screenCentre   → camera position += right·dx + up·dy
```

When the right sheet collapses, the aperture grows and the camera eases to the new frame over 700 ms. The boat never sits under a panel.

## 3. Live hydrostatics

This is the signature interaction and the reason the stage is not a viewer.

```
draft   = waterlineSolve(m_total)          plan/15
targetY = waterlineY − draft + D/2
targetPitch = trimAngle                    clamped ±8°
y''   = k(targetY − y) − c·y'              k = 120, ζ = 0.75
pitch'' = k_p(targetPitch − pitch) − c_p·pitch'
```

- Add 200 kg of lead: the boat settles 40 mm over 600 ms, the waterline climbs the hull, the foam ring rises.
- Empty a tank: she rises until the skids clear, the prop churns air, the wake changes.
- Move the battery aft: the bow lifts, the stern squats, the trim readout turns amber at the same moment.
- Too heavy: she sinks below the surface, the camera follows, the sky goes dim and green, the doctor fires `TOO_HEAVY`.
- Too light: she rides high and skips, which looks wrong in exactly the right way.

The response is computed from the same `draft` and `trimAngle` the numbers use, so it can never disagree with the panel.

**Crossing the surface** triggers a 0.6 s ring of foam and a muffled splash (Phase 1 audio bus), throttled to once per 1.5 s.

## 4. Hull presentation

| Material | Look |
|---|---|
| **Acrylic** | 32% opacity, strong fresnel rim, visible interior sphere and crew silhouette, `depthWrite: false`, sorted after opaque |
| **Aluminium** | painted, roughness 0.42, metalness 0.05, faint brushed anisotropy in the roughness map |
| **Steel** | painted, roughness 0.38, metalness 0.12, heavier edge wear |
| **Composite** | matte, roughness 0.62, subtle weave normal at 0.15 strength |

- Painted surfaces use a 512² tiling roughness/noise map and a small AO gradient at the waterline.
- The hull loft carries proper UVs (`u` around, `v` along), so decals and panel lines map correctly.
- One 1024 × 256 canvas texture holds the **name** on the bow and the **hull number** on the sail; it is redrawn on rename and reused for both sides.
- Livery is eight presets plus a custom accent:

| Preset | Hull | Accent |
|---|---|---|
| Harbour Grey | `#8b9196` | `#d9a441` |
| Survey White | `#d8d4c8` | `#2f6f6a` |
| Oxide Red | `#8a3b2c` | `#e8e3d8` |
| Kelp | `#3f5545` | `#d9a441` |
| Midnight | `#1d2429` | `#7fb58a` |
| Sand | `#b9a888` | `#3a3f42` |
| Signal | `#d8b23a` | `#1d2429` |
| Bare Metal | `#a7adb0` | `#8a3b2c` |

- **Finish** is a three-way choice that changes roughness and wear, not just colour: `Matte` (roughness 0.62), `Gloss` (0.24, stronger environment), `Worn` (0.48 with edge wear and a faint salt bloom along the waterline). It is the “textures and stuff” control that makes a boat feel owned.
- Trim weights appear as a stack of lead plates on the keel, sized by total mass.
- The displacement balloon (Hull tab, `B`) is an offset shell: 1.5× additive fresnel, 120 mm standoff, `depthWrite: false`, with a floating volume label. It fades in over 200 ms and never occludes the hull.

## 5. Side view

An orthographic elevation from starboard, still lit, desaturated 40%, with a blueprint overlay.

```
camera   orthographic, height = L · 0.62, centre at hull
overlay  SVG, 1 px, --bone at 55%, --signal for CG/CB
```

The overlay is generated from the station table and projected through the same camera, so it cannot drift:

- hull profile (outline) with station ticks every 0.5 m,
- waterline (bone, 1 px dashed) and draft dimension,
- component blocks at true `x` and `y`, labelled only on hover,
- **CG** as a bone cross, **CB** as an amber ring, with the horizontal distance in metres,
- ballast neutral band as a 2 px bracket under the hull,
- L, D and L/D dimension lines at the edges,
- a righting arrow at the stern whose length is `GZ(15°)`.

Clicking a component block jumps to its ledger row; hovering highlights the block in 3D.

## 6. Section view

- A clipping plane at station `s` cuts the hull and sail. `renderer.localClippingEnabled = true`; all boat materials share the plane.
- The cut face is an SVG section filled with a 45° hatch, drawn at the plane, plus:
  - pressure boundary in bone,
  - tanks as arcs at their fill level (water fill drawn as a partial arc),
  - battery and payload blocks,
  - crew silhouettes at 1.7 m scale,
  - CG and CB markers on the vertical centreline with the `BG` gap,
  - a righting arrow that tilts with the current stability.
- A 280 × 44 px station strip floats at the bottom centre of the stage — the only stage overlay — with a slider and `STATION 4.2 m · 62%`.
- The camera sits 25° off the section normal so the cut reads as a solid object, not a flat drawing.

## 7. Exploded view

### 7.1 Layout

Parts are ordered by station, then placed on alternating vertical rails so labels never collide:

```
rail A  y = +0.9 D    bow cap, sail, crew module, life support
rail B  y = −0.7 D    tanks, battery, trim, motor, prop
axis     x offsets spread from −1.8 L to +1.8 L
```

| Part | Offset axis | Distance |
|---|---|---|
| Bow cap | +x | 1.6 L |
| Hull shell (2 halves) | ±z | 0.9 D |
| Sail | +y | 1.1 D |
| Pressure hull / crew module | +x, +y | 0.7 L, 0.9 D |
| Tanks | −y | 0.7 D |
| Battery | −y, +x | 0.8 D, 0.3 L |
| Motor | −x | 1.2 L |
| Prop | −x | 1.7 L |
| Payload | +y, +x | 0.9 D, 0.5 L |
| Trim plates | −y | 0.5 D |

- Explode parameter `e ∈ [0,1]`, default 1, scroll-adjusted; all offsets are `e × distance` with a 30 ms stagger per part, 900 ms total.
- Each part is a real mesh or a proxy from the category library. Labels are DOM, positioned from projected anchors, 1 px amber leader lines.
- Label: name, mass, and a chevron; click jumps to the tab and collapses the explode.
- The water dims to 25% and the sky to 30%; a soft key light follows the camera so every part reads.

### 7.2 What the exploded view teaches

The layout is not decorative. It separates the boat into **envelope**, **buoyancy**, **energy**, **propulsion**, **crew** and **trim** — the same six concerns as the tabs. The parts are arranged in that order from bow to stern, so the picture has the same grammar as the interface.

## 8. Share card

### 8.1 Format

1600 × 1000 px, 8:5. Rendered at 2× (3200 × 2000) and downsampled to 1600 × 1000 for export.

```
┌───────────────────────────────────────────────┬──────────────────┐
│                                               │ ABYSSAL · YARD   │
│                                               │                  │
│                                               │ KELP SKIFF       │
│              beauty render                    │ 74               │
│                                               │ MARGINAL         │
│                                               │                  │
│                                               │ ● dive   ● rise  │
│                                               │ ● stable ○ range │
│                                               │                  │
│                                               │ L 3.4 m  D 0.8 m │
│                                               │ 1.20 t  2.0 kWh  │
│                                               │ 4.7 kn  13 km    │
│                                               │                  │
│                                               │ LIMITING FACTOR  │
│                                               │ 63 kg too light  │
│                                               │                  │
│                                               │ …/Abyssal/#/d/   │
└───────────────────────────────────────────────┴──────────────────┘
```

- Left 62%: a 1600 × 1000 render from a fixed camera (azimuth −28°, elevation 9°, distance 2.4 L), fixed sun, fixed water phase. The boat is at its computed draft, livery applied, name decal visible.
- Right 38%: ink panel `#0b0e10` at 96%, hairline at the seam, Instrument Serif name, mono specs, the limiting factor in bone, the URL in bone-dim.
- The score is a number only; the verdict word is `PASS`, `MARGINAL` or `FAIL`.
- Four status pills: dive, surface, stable, mission. Filled = pass, hollow = fail, half = marginal.

### 8.2 Rendering

```
1. document.fonts.ready
2. hide all DOM UI, set renderer size 3200×2000, camera to card rig
3. render to a WebGLRenderTarget (no preserveDrawingBuffer needed)
4. readRenderTargetPixels → ImageData
5. draw to a 2D canvas at 1600×1000: image, panel, rules, text, pills
6. toBlob('image/jpeg', 0.92) and toBlob('image/png')
7. restore renderer size and camera over one frame
```

- No `html2canvas`, no foreignObject, no screenshot of the live UI. The card is composed from data and one render, so it is deterministic and sharp.
- The card render pauses the idle camera and the clock; the water phase is set to a constant.
- Filename: `abyssal-{slug}-{score}.png`.
- Link encoding: `#/d/{deflate-base64url}`; the same payload as the share link, ~180–320 bytes.
- The printed origin is a single `SHARE_ORIGIN` constant, defaulting to the real deployment (`https://abhinav-prabhakar.github.io/Abyssal`). The card shows the shortened `abhinav-prabhakar.github.io/Abyssal/#/d/…`; the clipboard gets the full URL.

### 8.3 Share link

```ts
interface SharePayload {
  v: 1;
  n: string;          // name
  h: HullSpec;
  m: MaterialId;
  b: BallastTank[];
  e: EnergySpec;
  p: PropulsionSpec;
  c: CrewPayload;
  w: WaterSpec;
  l: Livery;
}
```

- JSON → `deflate-raw` → base64url. A 6.5 m boat with two tanks encodes in **270 characters**, comfortably inside a URL.
- Only inputs are encoded. Derived values are recomputed on open, so a link can never carry a stale score.
- On load: validate, migrate `v`, clamp, and show a one-line banner if anything was adjusted.
- Links open the Design Lab directly, with the doctor already evaluating.

### 8.4 Turntable clip (post-MVP)

The card is the MVP deliverable; a moving share asset is a stretch. The intended path is a **4-second, 24 fps, 720 × 720 WebM** turntable captured from a fixed camera with `MediaRecorder`, not a GIF encoder in the bundle. It loops cleanly, weighs 1–2 MB, and is produced from the same deterministic stage. It ships only if the card and the link are already perfect.

## 9. Performance

| Budget | Target |
|---|---|
| Frame time p95 | ≤ 16.6 ms at 2560 × 1600 |
| Draw calls | ≤ 90 |
| Triangles | ≤ 250 k |
| Textures | ≤ 64 MB |
| JS heap | ≤ 220 MB |
| Hull rebuild | ≤ 8 ms p95 |
| Analysis | ≤ 1 ms |
| Card render | ≤ 350 ms, once |

Tactics: one boat, one ocean, instanced rocks and stacks, no shadows except a 1024 map on the boat, no transmission pass, no post raymarch, adaptive render scale inherited from Phase 1, and a hard cap of 2× DPR.

## 10. Failure modes and fallbacks

| Failure | Fallback |
|---|---|
| WebGL context lost | pause the stage, keep the panels live, show a one-line “stage paused” strip; restore on context |
| Acrylic sorting flicker | fall back to opaque tinted acrylic with a dark interior |
| Fonts not loaded at card time | wait up to 1.5 s, then render with the system stack |
| Card render fails | offer the live stage screenshot via `preserveDrawingBuffer` as a second path |
| Share link too long | drop the livery, then payload details; never drop hull or ballast |
| Huge design (20 m) | clamp camera distance and aperture, allow the boat to exceed the frame with a pan hint |

## 11. Tests

| Test | Assertion |
|---|---|
| Aperture framing | hull sphere projects inside the safe rect ± 2 px at 3 aspect ratios |
| Panel collapse | camera eases, hull stays inside the new aperture |
| Draft response | +100 kg lowers the hull by the solved amount ± 1 mm after settle |
| Trim response | 100 kg·m pitches the hull by the computed small angle ± 0.2° |
| Side overlay | projected profile matches the mesh silhouette within 1 px at 3 zooms |
| Section clip | no z-fighting; the cut face is filled at every station |
| Exploded labels | no two labels overlap at 1440 and 2560 widths |
| Card determinism | two renders of the same design are byte-identical |
| Card layout | name, score, limiting factor and URL all present in the pixels |
| Link round-trip | encode → decode → deep-equal design for 100 random designs |
| Stage budget | ≤ 90 calls, ≤ 250 k tris in the QA harness |

---

*The stage is the product's memory: people will forget the slider they moved, but they will remember the boat settling when they added the lead.*

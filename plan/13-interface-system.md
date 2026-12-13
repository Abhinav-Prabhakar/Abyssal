# 13 — Interface System

**The stage is the product.** Everything else is instrumentation attached to its edges. This document defines the shell, the panel grammar, the six tabs, the view modes, and the rules that keep the 3D submarine visible while a design is being changed.

---

## 1. The one rule

> If a proposed UI element covers the submarine, it is in the wrong place.

The 3D stage is full-bleed and runs edge to edge. All controls live in a **top rail**, a **left rail**, a **right sheet**, and a **bottom strip**. No panel floats in the middle. No dialog opens over the boat. The only full-screen surface in the entire product is the share card, because the card *is* the deliverable.

## 2. Screen anatomy

At 2560 × 1600 physical / 1280 × 800 logical, macOS Chrome:

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  ABYSSAL  YARD     [ Kelp Skiff ✎ ]   [ Kelp Survey ▾ ]      3D Side Section │ 52
│                                                          Exploded   ↶ ↷  Share│
├────┬─────────────────────────────────────────────────────────┬───────────────┤
│    │                                                         │  HULL         │
│ ◇  │                                                         │  ───────────  │
│ ▤  │                                                         │  Preset       │
│ ◉  │                                                         │  Cylinder …   │
│ ⚡ │                    T H E   B O A T                      │  Length  4.2  │
│ 👤 │                                                         │  ─────●─────  │
│ ≈  │                                                         │  Diameter 0.9 │
│    │                                                         │  ───●───────  │
│    │                                                         │  Material     │
│    │                                                         │  Acrylic ▾    │
│    │                                                         │  Thickness 12 │
│    │                                                         │  ──────●────  │
│    │                                                         │  ───────────  │
│    │                                                         │  VOLUME 1.17  │
│    │                                                         │  MASS   1.09 t│
│    │                                                         │  ───────────  │
│    │                                                         │  DOCTOR       │
│    │                                                         │  ● 12 kg light│
│    │                                                         │  ● CG above CB│
│    │                                                         │  ● 48 min < 120│
├────┴─────────────────────────────────────────────────────────┴───────────────┤
│ 1,093 / 1,202 kg  ▓▓▓▓▓▓▓▓░░  −109    CG −0.12  CB −0.04  GM +0.09   [ TEST ] │ 60
└──────────────────────────────────────────────────────────────────────────────┘
  56                         flexible                             288–352
```

| Element | Size | Behaviour |
|---|---|---|
| Top rail | 52 px, full width | Always visible; contains identity, name, mission, view mode, history, share |
| Left rail | 56 px, from top rail to bottom strip | Six tab glyphs + labels at 8 px; active tab marked by a 2 px amber bar on the left edge |
| Right sheet | `clamp(288px, 22vw, 352px)` | One sheet, scrolls internally, doctor pinned at its foot |
| Bottom strip | 60 px | Mass against displacement, CG/CB/GM, primary **Run dive test** |
| Stage aperture | everything between them | The camera frames the hull inside this rectangle, never under a panel |

The panels have **no border radius, no drop shadow, no floating card edges**. They are translucent scrims: `linear-gradient(180deg, rgba(11,14,16,0.86), rgba(11,14,16,0.72))` with `backdrop-filter: blur(18px) saturate(0.8)`. A single hairline (`1px rgba(232,227,216,0.14)`) separates them from the stage. Elevation is communicated by blur and a slight darkening, never by stacked shadows.

## 3. Panel grammar

Every control row in the product follows one of six patterns. There are no others.

| Pattern | Height | Use |
|---|---|---|
| **Row** | 32 px | Label left, value right, optional unit. No background. Hover raises bone to 100%. |
| **Slider row** | 56 px | Label + value on one line, 2 px track beneath, 10 px thumb. Track is `--rule`; filled portion `--signal`. |
| **Segmented row** | 36 px | 2–5 text options separated by hairlines. Selected = bone text + amber underline 2 px. Not pill buttons. |
| **Stepper row** | 36 px | `−  3  +` with the number in mono, tabular. |
| **Ledger row** | 34 px | Name, mass, a 48 px position sparkline, drag handle. Used only in the mass budget. |
| **Section head** | 28 px | 9 px mono uppercase, letter-spaced 0.22em, dim. A hairline above, 20 px of air below. |

No card contains a card. A tab is a flat sequence of section heads and rows. An expandable ledger row opens *in place*, pushing the rows below it down — never in a popover, never in a modal. A dropdown (preset picker, material class) is a single sheet that drops from the row's left edge, matching the panel surface, and closes on select or `Esc`.

Sliders are the primary input. Every slider has:
- a keyboard step (arrows, `Shift` for ×10),
- a direct-entry number on double-click,
- a faint ghost tick at the preset's original value,
- an optional **link glyph** when the value is derived (fineness ratio, strength index).

## 4. Typography and colour

The Phase 1 language carries over unchanged, because the lab should feel like the same vessel.

| Token | Value | Use |
|---|---|---|
| `--ink` | `#0b0e10` | Panels, background |
| `--bone` | `#e8e3d8` | Primary text |
| `--bone-dim` | `#a9a79d` | Labels, secondary |
| `--signal` | `#d9a441` | Active state, values that changed, primary action |
| `--ok` | `#7fb58a` | Pass, within margin |
| `--warn` | `#d9a441` | Marginal |
| `--bad` | `#b4432f` | Blocker |
| `--rule` | `rgba(232,227,216,0.14)` | Hairlines, tracks |

- **Display:** Instrument Serif, 400, used only for the word **YARD**, the design name, the score, and the share card headline. Nothing else.
- **UI:** Instrument Sans, 400/500. 12 px labels, 13 px values, 15 px sheet title.
- **Data:** JetBrains Mono, 400/500. All numbers, units, formulas, timestamps. `font-variant-numeric: tabular-nums`.
- **Scale:** 8 / 9 / 11 / 13 / 15 / 22 / 40 / 72. No other sizes.
- **Colour is never the only signal.** Severity is dot + word + icon. Changed values also carry a small amber caret for one second.

## 5. The six tabs

The left rail is the whole navigation. There is no secondary nav, no accordion of tabs, no settings page.

### 5.1 Hull — shape the envelope

```
HULL
──────────────────────────────
FORM
Cylinder · Torpedo · Boxy · Frame · Custom     ← segmented, wraps to 2 lines
──────────────────────────────
LENGTH              4.20 m
────────●─────────────────────
MAX DIAMETER        0.90 m
──────●───────────────────────
FINENESS             4.67      ⛓
──────●───────────────────────
                                 ← linked: fineness drives diameter
                                   unlinked: readout only
──────────────────────────────
NOSE TAPER          0.55
──────────●───────────────────
TAIL TAPER          0.35
───────●──────────────────────
MATERIAL
Acrylic · Aluminium · Steel · Composite
WALL THICKNESS      12 mm
──────●───────────────────────
──────────────────────────────
DISPLACED           1.17 m³
DISPLACED MASS      1,202 kg   (salt)
FRONTAL AREA        0.64 m²
WETTED AREA         6.54 m²
DRAG COEFFICIENT    0.19       ⓘ at 1.5 m/s
HULL MASS           107 kg
STRENGTH INDEX      92 / 100   ⓘ
MAX DEPTH           41 m        (SF 1.5)
──────────────────────────────
[◉] Show displacement balloon
```

The displacement balloon is a translucent shell offset 120 mm from the hull, with a volume readout, toggled by `B` or the eye row. It fades in over 200 ms and does not occlude the hull (additive, depth-write off).

Changing a preset switches the form family while keeping length and diameter. Touching nose/tail taper on a preset switches the label to **Custom** and preserves the shape.

**Fineness** is a slider with a chain glyph. Linked, dragging it holds length and scales diameter; unlinked, it is a derived readout. That gives the classic length-to-drag tradeoff a direct handle without demoting length and diameter from primacy.

### 5.2 Mass — the ledger

```
MASS
──────────────────────────────
[ + Add component ]            ⌘K
──────────────────────────────
HULL                          107 kg
  Shell, caps, sail, fins       drag →
PRESSURE HULL                   0 kg
BALLAST TANKS                 184 kg
  Tank 1 · 900 L · empty        drag →
BATTERY                        18 kg
  LiFePO4 · 2.0 kWh             drag →
PROPULSION                     20 kg
  Motor 1.2 kW · prop 0.35 m    drag →
CREW                           95 kg
  1 × crew + gear               drag →
PAYLOAD                         6 kg
  Survey camera                 drag →
TRIM                          710 kg
  Lead slugs · low              drag →
──────────────────────────────
TOTAL MASS                  1,140 kg
DISPLACED                   1,202 kg
NET                           −62 kg   ← 62 kg light
──────────────────────────────
WEIGHT  ██████████████████░  1,140
WATER   ███████████████████  1,202
──────────────────────────────
BALLAST  light ●━━━━━━━━● heavy
         empty       neutral       full
──────────────────────────────
CG  −0.12 m    CB  −0.04 m
RIGHTING ARM  +0.08 m
```

- Dragging a ledger row horizontally changes its longitudinal station. A ghost of the component slides along the hull in the side view; release commits. `Shift` snaps to 0.1 m.
- The row chevron expands to Mount (`Keel · Mid · Deck`) and, for tanks, fill state. It pushes content down within the sheet.
- The two bars are the only chart in the tab; they are 8 px tall, stacked by category, with the total in mono at the right. They animate width over 180 ms.
- The ballast range bar marks the neutral window as a 2 px amber bracket; the current mass is a 1 px bone tick.

### 5.3 Ballast — the vertical controls

```
BALLAST
──────────────────────────────
TANK 1                 900 L
Volume          ───────●──────
Station         ────●─────────
Fill            Empty · Neutral · Full
                ▓▓▓▓▓▓░░░░░░  62%
Pump rate       40 L/min
Pump power      180 W
Emergency blow  [on]
──────────────────────────────
+ Add tank (2 max)
──────────────────────────────
NEUTRAL WINDOW
empty ●━━━━━━━━━━━━● full
      ┃   ████████   ┃
      ▲ current
──────────────────────────────
Flags appear here as doctor rows, not as alert boxes.
```

`Fill` is a segmented control with a live percentage beneath. **Neutral** solves for the fill fraction that makes net buoyancy zero and sets it, which is the single most satisfying button in the product. Tanks beyond the first are collapsed to a header row with volume and fill, expandable in place.

### 5.4 Power — the energy budget

```
POWER
──────────────────────────────
STORAGE
Lead-acid · LiFePO4 · Li-ion · Fuel cell
CAPACITY            2.0 kWh
────────●─────────────────────
MOTOR
Continuous          1.2 kW
Peak                2.4 kW
PROPELLER
Diameter            0.35 m
Pitch               0.28 m
Blades              3
──────────────────────────────
HOTEL LOAD
Lights               40 W
Electronics          90 W
Pumps               180 W
Life support        120 W
──────────────────────────────
TOP SPEED           3.1 kn
CRUISE              2.2 kn
ENDURANCE           3 h 12 min
RANGE               13.1 km
──────────────────────────────
ENERGY  propulsion ████████ 62%
        hotel      ███ 24%
        ballast    █ 8%
        reserve    █ 6%
```

### 5.5 Crew & payload

```
CREW & PAYLOAD
──────────────────────────────
CREW                    1
            −    1    +
O₂ bottles            2.4 kg
CO₂ scrubber          3.0 kg
Life-support power    120 W
──────────────────────────────
O₂ ENDURANCE         18 h 40 min
CO₂ ENDURANCE        14 h 10 min
HABITABLE VOLUME      0.62 m³
PER CREW              0.62 m³  ⚠ minimum 1.2
──────────────────────────────
PAYLOAD
Survey camera          6 kg · 25 W
+ Add payload
```

### 5.6 Water & mission

```
WATER & MISSION
──────────────────────────────
WATER
Fresh · Brackish · Salt
DENSITY            1,025 kg/m³
──────────────────────────────
MISSION
Kelp Survey · Wreck Inspection · Vent Sampling
TARGET DEPTH          30 m
────────●─────────────────────
HOLD TIME             45 min
──────────●───────────────────
RANGE TARGET          20 km
──────────────────────────────
BUDGET                60 kcr
SPENT                 41 kcr
```

Changing water density re-solves everything; the boat visibly rises or settles in the stage within half a second.

## 6. View modes

Four text chips in the top rail: **3D · Side · Section · Exploded**, cycled with `V` or clicked. They are a mode, not tabs; the design sheet stays open and editable in all four.

### 6.1 3D
The default. A cinematic showroom: the boat floating at the computed waterline on a calm dawn shelf, wake rings, gulls or none, marine haze. The camera orbits slowly when idle (0.8°/s), stops on pointer contact, and resumes after 8 s. Scroll zooms 3–18 m. Right-drag orbits freely. Double-click focuses the part under the cursor.

**Live hydrostatics is the signature interaction.** The hull's vertical position and pitch are not animated by hand; they are a damped spring driven by the computed net buoyancy and trim moment. Add 200 kg of lead and the boat settles 40 mm deeper over 600 ms. Empty a tank and it rises until the sail clears. This one behaviour teaches more than any number.

### 6.2 Side
An orthographic starboard elevation with a blueprint overlay: waterline, station ticks every 0.5 m, component blocks at their true longitudinal positions, CG (bone cross) and CB (amber circle), the ballast neutral band, and the fineness dimension. The hull remains a lit 3D object behind the linework, desaturated 40%, so it still reads as the boat and not a CAD drawing. Drag the CG marker to see the trim consequence previewed; release snaps it back — CG is a *result*, not an input.

The profile is drawn as SVG from the same station table used by the mesh, projected through the camera, so it cannot drift from the geometry.

### 6.3 Section
The hull is clipped at a station of the user's choosing. A station slider sits at the bottom of the stage in a single floating strip (the only element allowed over the stage, 44 px tall, 280 px wide). The cut face shows an SVG section: pressure boundary, tanks as arcs, battery blocks, crew silhouette, CG/CB vertical markers, and a righting arrow that tilts with the current list. Drag the slider to walk the cut fore and aft. This is where stability becomes spatial.

### 6.4 Exploded
The whole boat separates along its longitudinal axis: bow cap, hull shell halves, sail, pressure sphere, tanks, battery, motor, prop, crew module, payload, trim. Components move 0.4–1.6 m from their seats with a 900 ms staggered ease. Leader lines (SVG, 1 px, amber) connect each part to a label with name, mass and a click target that jumps to its tab. The water and sky dim to 25%; the boat becomes the only lit object. Labels never overlap the centreline; they alternate left/right by depth along the hull.

## 7. Doctor

The doctor is not a panel. It is the permanent foot of the right sheet, separated by a hairline: a section head (`DOCTOR`) and at most three rows.

```
DOCTOR                                     3 issues
──────────────────────────────────────
● 12 kg too light to submerge        Fix →
● CG 0.04 m above CB                 Fix →
● Battery limits endurance to 48 min Fix →
```

- Rows sort by severity, then by estimated impact on the current mission.
- Clicking a row expands it in place to a two-line **why**, the formula label, and up to two fix buttons. `Esc` collapses.
- **Fix** applies a concrete mutation and previews its side effect in the button (`+15 L` / `+12 kg lead low`). It is undoable with `⌘Z`, and the doctor re-evaluates immediately.
- When the sheet is collapsed, the doctor survives as a 44 px spine showing the worst severity dot and the issue count. The bottom strip always carries a one-line limiting factor, so the diagnosis is never more than a glance away.
- The doctor never shows more than three issues. Everything else is queued.
- A fixed issue does not reappear unless the design changes to recreate it (no nagging).

## 8. Dive test

Pressing **Run dive test** (or `Space`) collapses the sheet to a 72 px telemetry spine and hands the stage to the test director. There is no loading modal and no separate page.

- The camera drops to a three-quarter chase above the waterline, then follows the hull down a depth ruler that lives on the left edge of the stage.
- The bottom strip becomes a timeline: `PREP · FLOOD · DESCEND · HOLD · BLOW · ASCEND`, with a 2 px progress line, elapsed time, depth, net buoyancy and energy remaining. It is a scrubber after the run.
- The telemetry spine shows the four live numbers that matter: depth, vertical speed, energy, trim angle.
- Events appear as one-line stage captions at the lower left (`Vent opened · 900 L · 41 s`), never as toast cards.
- The run takes about 80 s at the default accelerated schedule (a 45-minute hold plays at 60×), with a `1×` real-time toggle. It can be paused, scrubbed after completion, and re-run.
- At the end the sheet returns as a **result sheet** in the same place, with a pass/fail verdict, the limiting factor, the four sub-scores and a `Fix this →` that jumps to the responsible tab.

## 9. Share card

The only overlay. The stage dims to 15%, the card appears at 1600 × 1000 scaled to fit, and slides up 24 px over 300 ms.

- The card is composed, not screenshotted from the panel: a 3D beauty render of the boat, the name in Instrument Serif, the score, four status pills, a spec table in mono, the limiting factor, and a quiet `…/Abyssal/#/d/…` line.
- Actions beneath the card: **Download PNG**, **Copy link**, **Copy embed**, **Close**. One row, text links, no buttons in boxes.
- The card is the only place the UI may cover the whole screen, because the card is the product being shared.

## 10. Motion

| Element | Duration | Easing |
|---|---|---|
| Slider consequence (numbers) | immediate | — |
| Hull geometry rebuild | 1 frame, damped 12 Hz | — |
| Boat heave / trim | 600 ms | spring, ζ 0.7 |
| Panel expand / collapse | 220 ms | `cubic-bezier(.22,.61,.36,1)` |
| View mode camera | 700 ms | `cubic-bezier(.33,0,.2,1)` |
| Exploded stagger | 900 ms, 30 ms per part | `cubic-bezier(.22,.61,.36,1)` |
| Doctor row reveal | 180 ms height + fade | ease-out |
| Card entrance | 300 ms | ease-out |

No bounce, no overshoot, no parallax on panels. `prefers-reduced-motion` collapses every transition to 1 ms except the boat's hydrostatic settle, which becomes 0.

## 11. Keyboard

| Key | Action |
|---|---|
| `1`–`6` | Hull / Mass / Ballast / Power / Crew / Water |
| `V` | Cycle view mode |
| `B` | Displacement balloon |
| `F` | Focus mode: hide both rails, keep the bottom strip |
| `Space` | Run / pause dive test |
| `⌘K` | Component search |
| `⌘Z` / `⇧⌘Z` | Undo / redo |
| `⌘E` | Share card |
| `Esc` | Collapse sheet / close dropdown / exit card |
| `?` | Field manual (a sheet, not a modal) |
| `⌘S` | Save snapshot to local designs |

## 12. Focus mode

`F` fades both rails to zero and leaves the boat, the bottom strip and a single breadcrumb (`Kelp Skiff · 63 kg light`). Any pointer movement brings the rails back at 12% opacity; moving into an edge restores them fully. This is the mode for photographing a design, and the default after 20 s of no interaction.

## 13. Responsive

| Width | Layout |
|---|---|
| ≥ 1600 | Sheet 352 px, full top rail, aperture framing |
| 1200–1599 | Sheet 320 px, mission moves into the sheet header |
| 900–1199 | Sheet 288 px, top rail identity collapses to `YARD`, tab labels hide |
| < 900 | Sheet becomes a 52vh bottom sheet toggled by the tab rail; stage full width; dive test uses the full stage |

Desktop is the design target. Phones are readable and testable but not the primary canvas.

## 14. Accessibility

- Every control is a real `<button>`, `<input type="range">` or `<select>`; the custom visuals sit on top of native semantics.
- Focus ring: 2 px `--signal`, 2 px offset. Never removed.
- Sliders announce label, value and unit through `aria-valuetext`.
- Doctor updates announce through a polite `aria-live` region (the count and the top issue only).
- Contrast: bone on ink ≥ 12:1; bone-dim on ink ≥ 5.4:1; amber on ink ≥ 6.8:1.
- Severity carries a glyph (● ▲ ■) as well as colour.
- All charts have a text summary in the DOM, visually hidden.

## 15. What is deliberately absent

- No onboarding modal. The first preset and the doctor *are* the onboarding.
- No settings drawer. Quality is a three-state chip in the title screen, inherited from Phase 1.
- No tooltips on every control; only on derived values, marked `ⓘ`.
- No grid of cards for components. The library is a search list.
- No progress wizard, no step numbers, no “next” button.
- No 3D viewport chrome: no axis gizmo, no grid toggle, no view cube.
- No numbers without units, and no unit switcher beyond metric.

---

*The measure of this interface: a screenshot at any moment should look like a beautiful photograph of a submarine with instrument readouts at its edges — not like a form with a 3D preview.*

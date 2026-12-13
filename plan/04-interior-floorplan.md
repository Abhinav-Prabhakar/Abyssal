# 04 — Interior Floor Plan

## 1. Clear dimensions envelope

Pressure hull outer Ø 8.4 m; inner shell Ø 8.24 m. Two decks plus a crawl space.

- **Lower deck floor** at z = −3.30 m (ship datum z = 0 at hull centreline in Blender; Three.js y = −3.30 after export remains relative to hull origin).
- **Lower deck headroom** to underside of deck girder: 2.32 m.
- **Upper deck floor** at z = −0.90 m.
- **Upper deck headroom** to overhead ducts: 2.28 m; clear centre height 2.55 m.
- **Below lower deck:** bilges, trim tanks, battery boxes; not walkable, glimpsed through floor plates.
- **Above upper deck:** cable trays, ventilation trunking, HP air lines, kingston valve rods; 0.7 m void.
- **Frame spacing:** 0.75 m, frames expressed as proud steel ribs on walls. Longitudinal stringers at 1.1 m.

Walkable tube length: y = −27.5 (torpedo room bulkhead) to +26.5 (shaft bulkhead). Bulkhead doors: elliptical openings 1.55 × 1.05 m with 8 dog latches, some permanently open, two closed.

## 2. Compartment schedule (forward → aft)

| Comp | Name | Y range (m) | Length | Decks | Crew |
|---|---|---|---|---|---|
| A | Sonar & Torpedo Room | −29.5 … −19.8 | 9.7 | single, tall | 3 |
| B | Control Room | −19.8 … −7.5 | 12.3 | two | 6 |
| C | Living Spaces | −7.5 … +6.2 | 13.7 | two | 12 |
| D | Machinery & Battery | +6.2 … +21.0 | 14.8 | two | 3 |
| E | Aft Tunnel | +21.0 … +28.5 | 7.5 | one, low | 0 |

Ship forward is −Y (Blender) / +Z (runtime). Above planning table uses Blender Y; the runtime maps `z_runtime = -y_blender`.

## 3. Deck plans — Lower Deck (z = −3.30 m)

```
 BOW (-Y)                                                                STERN (+Y)
 ┌──────────────┬───────────────────────────────────────────────┬──────────────────────┐
 │  TORPEDO     │              LOWER CONTROL ROOM               │   LOWER LIVING       │
 │  ROOM        │   sonar shack · CIC · battery aisle           │  berths · laundry    │
 │              │                                               │  freezer · stores    │
 │  [T1]┌──┐    │   ┌─────┐  ┌────────┐  ┌──────┐               │  ┌──┐┌──┐┌──┐        │
 │  [T2]│▣ │    │   │RACK │  │ SERVER │  │WORK  │               │  │B1││B2││B3│  HEAD  │
 │      └──┘    │   │ 1–4 │  │ ROOM   │  │BENCH │               │  └──┘└──┘└──┘        │
 │  ══ rail ══  │   └─────┘  └────────┘  └──────┘               │   ══ aisle ══        │
 │   [T3][T4]   │      battery hatch · trim manifold            │  ┌──┐┌──┐┌──┐  MESS  │
 │  escape ⬇    │                                               │  │B4││B5││B6│  LOWER │
 ├──────────────┴───────────────────────────────────────────────┴──────────────────────┤
 │      MACHINERY LOWER: 120-cell battery bank · motor room · shaft tunnel             │
 └─────────────────────────────────────────────────────────────────────────────────────┘
```

### A — Sonar & Torpedo Room (upper only, tall space)
- Four torpedo tubes: two port, two starboard, staggered at z = +1.0 and z = −0.2, muzzle doors on forward bulkhead; loading rail on the overhead with a chain hoist.
- Eight torpedoes on cradles (two rows of four), dark graphite with yellow bands, stencilled "SURVEY / DRILL" — this is a survey boat, war shots are historic.
- Sonar blister access: circular hatch in the forward bulkhead, dogged; inside, a crawlspace with the transducer array backside and a matte black window.
- Fire-control panel (1960s aesthetic, analogue repeaters, brass tags) repurposed for survey; one working CRT.
- Escape hatch in the floor with a yellow handwheel and a 1 m trunk; supposedly leads to the bow lockout.
- Smell cues in art: grease, hemp, cold steel. Props: torpedo loading beam, chain hoist, tool roll, canvas covers, a coffee tin.

### B — Lower Control Room
- **Sonar shack** (port, 3.2 × 2.6): waterfall display console, headphones rack, log desk with paper, dim green lighting, acoustic tiles, curtain.
- **Server room** (starboard, 2.4 × 2.2): racks with blinking LEDs, cold blue, glass door with a cracked hinge, cable spaghetti in trays.
- **CIC** benches under the deck edge, chart drawer, safe, breaker panel.
- Battery maintenance aisle behind a yellow railing; 120 lead-acid cells in trays, watering caps, hydrometer, insulated tools. Warning placards. A smell of sulphur and warm rubber (cue for audio: low hum, occasional bubbling).
- Lower deck connects to upper via two ladders (forward at y = −16.4, aft at y = −9.2).

### C — Lower Living
- **Crew berths:** 12 bunks in six two-tier alcoves, curtains not doors, reading lights, photos pinned to bulkheads, personal effects, a guitar in a case, boots.
- **Laundry:** two compact washers, drying rack with uniforms, humidity.
- **Freezer & dry stores:** stainless door with ice on the gasket, labelled crates.
- **Head & shower:** one wet room, teak grate, condensation, mirror with shaving kit.
- **Lower mess:** a booth for four against the hull with a porthole; this is the money shot — sitting here watching fish.

### D — Machinery Lower
- **Battery bank** (120 cells) under the deck, visible through grates; watering manifold.
- **Motor room:** two 1.6 MW DC motors, shaft couplings, forced-air ducts, painted vermilion flanges, oil mist.
- **Shaft tunnel:** low, 1.55 m clearance, ribbed, rotating shaft with a guard, dripping stuffing box; leads aft to `PIVOT_propeller`.
- Sound design: 58 Hz motor hum, bearing whine, dripping, relay clicks.

### E — Aft Tunnel (single deck)
- Stern planes hydraulic power pack, accumulator bottles, hose runs, manual emergency tiller (red), depth gauge, escape trunk up to the aft casing hatch. Not routinely crewed; atmospheric and slightly ominous.

## 4. Deck plans — Upper Deck (z = −0.90 m)

```
 BOW                                                                          STERN
 ┌──────────────┬───────────────────────────────────────────────┬──────────────────────┐
 │  TORPEDO     │                UPPER CONTROL ROOM             │    UPPER LIVING      │
 │  LOADING     │                                               │  wardroom · galley   │
 │  STATION     │  [HELM]      [PERISCOPE]      [DIVE STATION]  │                      │
 │              │   ▣ ▣          ║║║              ▣             │  ┌─────┐   ┌─────┐   │
 │              │  helm seat   periscope well   planes wheel   │  │MESS │   │GALLEY│  │
 │              │      ┌─────────────────────┐                 │  └─────┘   └─────┘   │
 │              │      │   chart table 2×1.4 │   [CAPTAIN]     │  [capt cabin]        │
 │              │      └─────────────────────┘                 │  [officer cabins]    │
 │              │  [navigation rack]   [annunciator panel]     │  [head]  [pantry]    │
 ├──────────────┴───────────────────────────────────────────────┴──────────────────────┤
 │  MACHINERY UPPER: diesel generator · switchboard · workshop · galley below deck?    │
 └─────────────────────────────────────────────────────────────────────────────────────┘
```

### B — Upper Control Room (12.3 × 6.4)
The heart of the boat and the hero interior.

- **Helm station (port forward, y = −18.1):** pedestal-mounted wheel (brass rim, worn), engine order telegraph (chrome, polished by hands, E.O.T. dial), throttle lever with detents, rudder angle indicator, gyrocompass repeater (working), depth gauge (analog, 0–1000 m), speed log, inclinometer (ball in curved glass), ballast control panel (3 × guarded toggle: FLOOD / BLOW / TRIM), alarm panel with 12 labelled lamps, a small CRT showing the boat's attitude. Two seats: helm and co-pilot, worn green leather. A footrest with paint worn through.
- **Dive station (starboard forward):** planes wheel (yoke), bubble inclinometer, ballast board with tank-level manometer tubes, compressed-air manifold (brass valves, red handwheels), depth transducer readouts, and the "chicken switch" (emergency blow) under a flip guard.
- **Periscope well (centre):** attack periscope (working elevation, search mode) and a second, larger observation scope; hydraulic column, greased seals, a folded canvas cover; brass eyepiece. A folding chart table under the scope, navigation plot with dividers, parallel rules, pencils, a half-drunk enamel mug.
- **Chart table (centre aft):** 2.0 × 1.4, backlit frosted glass, paper chart of the Kermadec shelf with hand annotations, weighted corners, a sextant in a box, binoculars, a ship's log with an open page.
- **Captain's chair** on a raised dais, worn leather, overlooking the whole room, with a repeater panel in the armrest.
- **Annunciator panel** that answers helm orders; brass-ringed engine room telegraph.
- **Nav rack / radio room** (aft port): HF radio, crypto box with a padlock, weather fax with curling paper, a wall clock stopped at 04:12.
- **Sonar repeater + alarm box** on the aft bulkhead.
- **Overhead:** exposed steel deckhead with insulation blankets, cable trays, red night-light circuit, two large dome lights, ventilation slots, fire hose reel, CO₂ release placard.

### C — Upper Living
- **Wardroom (y = −6.5 … −1.5):** a 6-seat table, oilcloth, bench seats, a sideboard bolted down with a strap, library of paperbacks, a small framed chart, porthole (0.45 m) with view, brass lamp over the table.
- **Galley (y = −1.5 … +2.2):** stainless counters with fiddle rails, three-burner range gassed off, sink, coffee percolator on a gimbal, magnetic knife strip, dry goods in latched cupboards, a chopping board with a knife mid-cut. Pantry below. Extract hood with grease.
- **Captain's cabin (starboard, 2.2 × 2.4):** bunk, tiny desk, books on navigation, a photograph, a brass lamp, a drawer that doesn't quite close.
- **Two officer cabins (port, 1.9 × 2.2 each):** bunk, locker, sink fold-down, papers.
- **Head (shared):** toilet, small sink, mirror cabinet, shower curtain ring (no curtain), damp.
- **Dumbwaiter/service hatch** to lower mess (not interactive, visual).

### D — Upper Machinery
- **Diesel generator room:** a 12-cylinder turbo-diesel on rubber mounts, lagged exhaust with a heat shield, day tank, fuel filters, pressure gauges, fire suppression bottles (red), a workbench with a disassembled injector, pegboard tools.
- **Switchboard:** 3 dead-front panels, analogue meters, busbars, porcelain insulators, brass labels, a rubber floor mat, danger signs.
- **Workshop:** lathe (1950s, oily), drill press, welding curtain, spares bins, a vice with brass soft jaws, a radio playing nothing.
- **Aft machinery trunk:** hydraulic power pack, compressor, air dryer, escape trunk.

### E — Aft
- Casing hatch ladder up to the deck; a porthole looking aft at the propeller guard; emergency tiller; a hand-painted sign "MIND YOUR HEAD".

## 5. Vertical circulation

- Two ladders in Control (forward/aft) — 68°, 10 rungs, brass handrails, 0.55 m wide.
- One ladder in Living (aft, near galley) and one in Machinery (port).
- Open engine-room grating stair (steep) at y = +8.5.
- All ladders are walkable with a 1.2 s auto-climb animation blended to smooth camera height; no teleports.
- Hatch coamings 0.2 m high with rubber gasket, not trip hazards visually.

## 6. Sightline design

From the helm looking aft you should see, in layers: the chart table lamp, the periscope column, the wardroom doorway glow, and a dark corridor with one red night light. From the wardroom you see the porthole and a bright wedge of water. From the lower mess, the porthole is the only light. Every compartment has at least one deep sightline and one warm/cool temperature contrast. Doors are offset so you never see a straight tube from bow to stern.

## 7. Furnishing & prop counts (budgeted)

| Category | Count | Notes |
|---|---|---|
| Instruments & gauges | 64 | 24 live (needle/CRT), rest static |
| Valve handwheels | 78 | 12 interactive (ballast/air) |
| Pipes (visible runs) | 210 segments | merged by material, 4 draw calls |
| Cable trays | 62 m | instanced brackets |
| Lamps | 38 | 6 real lights at once max |
| Bunks | 16 | 12 lower + 4 officers |
| Chairs/seats | 14 | 6 interactable |
| Lockers/cupboards | 34 | |
| Paper items | 90 decals | charts, labels, photos |
| Personal props | 140 | mugs, books, boots, tools, radio |
| Bulkhead doors | 11 | 4 closed |
| Portholes | 9 | 5 vessel sides, 4 internal |
| Fire extinguishers | 9 | red, inspected tags |

All static furniture merges into room-level meshes by material. Loose hero props (mug, sextant, logbook, framed photo) are individually interactable with inspect view.

## 8. Interior material & colour schedule

- Deckhead & structure: haze grey #7D858A, satin.
- Bulkheads: off-white enamel #C9C4B4, scuffed, one compartment accent (control pale blue-grey #9AAAB2).
- Lower decks: diamond plate #5A5F63, worn centre.
- Floors living: linoleum #6E6759, waxed.
- Panels: teak-faced ply in wardroom, laminate elsewhere.
- Seats: olive leather #4A4C37, cracks.
- Accents: safety yellow, vermilion flanges, brass.
- Red night mode: all practicals shift to 620 nm, emissives swap via material swap on a 0.3 s crossfade.

## 9. Lighting plan (per compartment)

| Compartment | Base | Practicals | Contrast |
|---|---|---|---|
| Torpedo | cold 5000 K from two cage lamps | work lamp 3000 K | high, dramatic shadows |
| Control | 3800 K dome + instrument glow | chart lamp 2700 K, CRT green, red night | medium, pools |
| Living | 2700 K warm domes | table lamp, reading lights, galley under-cabinet | low, inviting |
| Machinery | 4500 K fluorescent + bare bulbs | work lamp, switchboard amber | high, grimy |
| Aft | single red 620 nm | flashlight | near-dark |

Interior exposure is raised ~1.5 EV relative to exterior and blended over 0.6 s when crossing the hatch, so stepping inside feels like eyes adjusting.

## 10. Interior performance

- Each compartment is a separate combined mesh set, toggled by a portal graph (current + adjacent compartments only).
- Baked AO in vertex colour + one 1024 lightmap per major room (Control, Living) for soft shadowing; local point lights add highlights.
- Props within a compartment merged by material; only 8 hero props draw separately.
- No real-time shadows indoors. Contact shadows via baked AO and small dark decal planes under furniture.
- Target: ≤ 120 draw calls and ≤ 450k tris visible indoors.

## 11. Walkable acceptance

- [ ] Helm → chart table → wardroom → galley → lower mess path is continuous and readable without UI markers.
- [ ] Every ladder has landing space at top and bottom; no head clipping.
- [ ] No visible gaps at hull/deck junctions from eye height.
- [ ] At least 3 "postcard" viewpoints with a porthole + warm light + human prop.
- [ ] Red night mode changes the mood completely.

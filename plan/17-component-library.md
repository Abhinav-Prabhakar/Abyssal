# 17 — Component Library, Presets & Missions

**A generous catalogue of honest estimates.** The library is data, not bespoke art: one schema, one generic 3D proxy per category, and a search list instead of a card grid. Every entry is a *generic educational class*, never a real product or a certified part.

---

## 1. Schema

```ts
type Category =
  | 'hull' | 'tank' | 'battery' | 'motor' | 'prop'
  | 'lifeSupport' | 'payload' | 'hotel' | 'trim' | 'fitting';

type MountBand = 'keel' | 'low' | 'mid' | 'high' | 'deck';

interface ComponentDef {
  id: string;                 // 'bat-life-10'
  name: string;               // 'LiFePO₄ pack · 10 kWh'
  category: Category;
  massKg: number;
  volumeL: number;            // excluded from habitable volume
  costKcr: number;
  powerW: number;             // continuous draw, 0 if passive
  peakW?: number;
  station: number;            // default x / L, −0.5 … +0.5
  mount: MountBand;
  crewRequired?: number;      // life support sizing, manipulator, etc.
  payloadTags?: string[];     // 'camera' | 'sonar' | 'sampler' | 'light'
  specs: Record<string, number | string>;
  blurb: string;              // one sentence, shown in search results
}
```

Instances add `uid`, `station` and `mount` overrides. Parametric families (tanks, batteries, trim) expose a `make(params)` that returns a `ComponentDef`; the catalogue lists six curated points along the curve so the library still feels browsable.

**Rules**
- Costs are in **kcr**, a fictional but stable unit. One kcr ≈ one thousand credits. The numbers are tuned so a small boat is tens and a deep boat is hundreds.
- Masses are dry. Ballast water is not a component.
- Volumes are external; they subtract from habitable volume and count toward packing.
- No entry implies certification, pressure rating or seaworthiness.
- Generic names only: `LiFePO₄ pack`, `400 W ballast pump`, `3-blade prop`. No brands, no model numbers.

## 2. Materials

Already defined in `plan/14`. Exposed as four segmented options plus a thickness slider, not as catalogue rows.

## 3. Ballast tanks

Tank structure includes the shell, valves and a diaphragm; the pump is part of the tank to keep the tab short.

```
mass   = 0.05 kg/L · V + 6 kg
cost   = 0.015 kcr/L · V + 3 kcr
```

| ID | Name | Volume | Pump | Power | Mass | Cost |
|---|---|--:|--:|--:|--:|--:|
| `tank-60` | Trim tank · 60 L | 60 L | 8 L/min | 80 W | 9 kg | 3.9 |
| `tank-140` | Trim tank · 140 L | 140 L | 15 L/min | 150 W | 13 kg | 5.1 |
| `tank-300` | Main tank · 300 L | 300 L | 30 L/min | 300 W | 21 kg | 7.5 |
| `tank-500` | Main tank · 500 L | 500 L | 40 L/min | 400 W | 32 kg | 10.5 |
| `tank-780` | Main tank · 780 L | 780 L | 55 L/min | 550 W | 45 kg | 14.7 |
| `tank-1200` | Main tank · 1,200 L | 1,200 L | 90 L/min | 900 W | 66 kg | 21.0 |

Each tank has `emergencyBlow: boolean`, `residual: 0.02`, and a station. A second tank can be added for trim authority; the UI caps at three.

## 4. Batteries and fuel

| ID | Name | kWh | Mass | Volume | Cost | C-rate |
|---|---|--:|--:|--:|--:|--:|
| `bat-lead-24` | Lead-acid pack · 2.4 kWh | 2.4 | 80 kg | 30 L | 0.19 | 0.2 |
| `bat-lead-48` | Lead-acid pack · 4.8 kWh | 4.8 | 160 kg | 60 L | 0.38 | 0.2 |
| `bat-life-20` | LiFePO₄ pack · 2.0 kWh | 2.0 | 18 kg | 10 L | 0.70 | 0.5 |
| `bat-life-50` | LiFePO₄ pack · 5.0 kWh | 5.0 | 45 kg | 25 L | 1.75 | 0.5 |
| `bat-life-100` | LiFePO₄ pack · 10 kWh | 10.0 | 91 kg | 50 L | 3.50 | 0.5 |
| `bat-life-200` | LiFePO₄ pack · 20 kWh | 20.0 | 182 kg | 100 L | 7.00 | 0.5 |
| `bat-ion-30` | Li-ion pack · 3.0 kWh | 3.0 | 17 kg | 9 L | 1.35 | 1.0 |
| `bat-ion-80` | Li-ion pack · 8.0 kWh | 8.0 | 44 kg | 23 L | 3.60 | 1.0 |
| `bat-fuel-150` | Fuel-cell system · 15 kWh | 15.0 | 38 kg | 50 L | 13.5 | 0.1 |

The capacity slider is continuous; the rows above are catalogue waypoints. The `mass` includes the pack, not the H₂ tank for the fuel cell (that is a separate `hotel` item, 12 kg).

## 5. Motors

| ID | Continuous | Peak | Mass | Cost | Max RPM |
|---|--:|--:|--:|--:|--:|
| `mot-06` | 0.6 kW | 0.9 kW | 7 kg | 0.5 | 2,200 |
| `mot-12` | 1.2 kW | 1.8 kW | 11 kg | 1.1 | 2,500 |
| `mot-25` | 2.5 kW | 3.8 kW | 21 kg | 2.3 | 2,000 |
| `mot-50` | 5.0 kW | 7.5 kW | 38 kg | 4.5 | 1,800 |
| `mot-100` | 10.0 kW | 15 kW | 73 kg | 9.0 | 1,500 |
| `mot-180` | 18.0 kW | 27 kW | 129 kg | 16.0 | 1,200 |

Mass and cost scale linearly at `7 kg/kW + 3 kg` and `0.9 kcr/kW`.

## 6. Propellers

| ID | Diameter | Pitch | Blades | Mass | Cost |
|---|--:|--:|--:|--:|--:|
| `prop-20` | 0.20 m | 0.8 D | 3 | 1.0 kg | 0.25 |
| `prop-28` | 0.28 m | 0.8 D | 3 | 1.6 kg | 0.35 |
| `prop-35` | 0.35 m | 0.8 D | 3 | 2.2 kg | 0.45 |
| `prop-45` | 0.45 m | 0.9 D | 4 | 3.6 kg | 0.70 |
| `prop-60` | 0.60 m | 1.0 D | 4 | 6.8 kg | 1.20 |
| `prop-90` | 0.90 m | 1.1 D | 5 | 17.0 kg | 3.20 |

Pitch and blade count are editable on an instance; the catalogue value is the default.

## 7. Life support

| ID | Name | Crew | Mass | Volume | Cost | Power |
|---|---|--:|--:|--:|--:|--:|
| `ls-1` | Life-support unit · 1 | 1 | 22 kg | 28 L | 3.5 | 240 W |
| `ls-2` | Life-support unit · 2 | 2 | 34 kg | 42 L | 5.5 | 330 W |
| `ls-4` | Life-support unit · 4 | 4 | 58 kg | 72 L | 9.5 | 510 W |
| `ls-6` | Life-support unit · 6 | 6 | 82 kg | 104 L | 14.0 | 690 W |

Each unit carries O₂ and CO₂ capacity sized for its crew for **72 hours**. The 72-hour limit is the default; extra bottles and scrubber canisters extend it.

## 8. Payloads

| ID | Name | Mass | Volume | Cost | Power | Tags |
|---|---|--:|--:|--:|--:|---|
| `pay-cam` | Survey camera | 6 kg | 4 L | 2.0 | 25 W | camera |
| `pay-cam4k` | 4K camera + lights | 12 kg | 8 L | 6.0 | 90 W | camera, light |
| `pay-sonar` | Forward sonar | 14 kg | 10 L | 8.0 | 60 W | sonar |
| `pay-sidescan` | Side-scan sonar | 18 kg | 12 L | 11.0 | 80 W | sonar |
| `pay-arm` | Manipulator arm | 26 kg | 18 L | 14.0 | 120 W | sampler |
| `pay-sampler` | Sediment sampler | 15 kg | 9 L | 6.5 | 40 W | sampler |
| `pay-ctd` | CTD probe | 5 kg | 3 L | 2.5 | 10 W | science |
| `pay-box` | Science rack | 40 kg | 60 L | 4.0 | 0 W | science |
| `pay-drop` | Droppable weight · 25 kg | 25 kg | 6 L | 0.3 | 0 W | emergency |
| `pay-o2` | O₂ bottle · 2.4 kg | 5 kg | 6 L | 0.8 | 0 W | life |

Payload tags satisfy mission requirements (`camera`, `sonar`, `sampler`). The droppable weight is a one-shot `cannot surface` fix; the doctor can offer it when residual buoyancy fails.

## 9. Hotel and fittings

| ID | Name | Mass | Cost | Power | Notes |
|---|---|--:|--:|--:|---|
| `hot-lights` | Interior + flood lighting | 6 kg | 1.2 | 40 W | floodlights ×3 |
| `hot-elec` | Navigation & displays | 9 kg | 6.0 | 90 W | |
| `hot-comp` | Air compressor | 12 kg | 3.0 | 300 W | recharge only |
| `hot-air` | Air reservoir · 25 L / 200 bar | 40 kg | 5.0 | 0 | shallow blow (≤30 m) |
| `hot-air-75` | Air reservoir · 75 L / 200 bar | 90 kg | 12.0 | 0 | deep blow (≤120 m) |
| `hot-air-120` | Air reservoir · 120 L / 200 bar | 140 kg | 18.0 | 0 | large deep blow |
| `hot-beacon` | Acoustic beacon | 2 kg | 1.5 | 5 W | |
| `fit-sail` | Sail + bridge hatch | 14 kg | 3.0 | 0 | deck mount |
| `fit-view` | Viewport · 120 mm | 5 kg | 1.8 | 0 | 0–6 |
| `fit-skid` | Landing skids | 18 kg | 2.2 | 0 | keel |
| `fit-thruster` | Bow thruster · 0.8 kW | 9 kg | 2.4 | 800 W | |
| `fit-snorkel` | Snorkel mast | 7 kg | 1.0 | 0 | surface only |

## 10. Trim weights

| ID | Name | Mass | Cost |
|---|---|--:|--:|
| `trim-5` | Lead slug · 5 kg | 5 kg | 0.01 |
| `trim-10` | Lead slug · 10 kg | 10 kg | 0.02 |
| `trim-25` | Lead slug · 25 kg | 25 kg | 0.05 |
| `trim-50` | Lead block · 50 kg | 50 kg | 0.10 |

Trim is the cheapest and densest way to move CG and reach neutral. The ledger groups all slugs into one line with a count, but the 3D stage shows them as a stack of plates at the keel.

## 11. Presets

Four complete designs, each with a deliberate, diagnosable flaw.

### 11.1 Kelp Skiff — *cheap, tender, cheerful*

| | |
|---|---|
| Hull | Capsule, 3.4 × 0.8 m, acrylic 12 mm |
| Displacement | 1,202 kg |
| Dry mass | 339 kg (no fixed ballast) |
| Ballast | 780 L, 55 L/min, 550 W |
| Battery | LiFePO₄ 2.0 kWh |
| Motor / prop | 1.2 kW / 0.35 m, 3 blades |
| Crew | 1 |
| Payload | Survey camera |
| Cost | 67 kcr of 60 |
| **Flaw** | **63 kg light at full ballast — cannot submerge.** Fix: +70 L tank or +63 kg trim. Secondary: 7 kcr over budget. |

The first boat a user opens. It floats, it looks charming, and it refuses to dive. The doctor's first sentence teaches the entire premise.

### 11.2 Reef Runner — *the all-rounder*

| | |
|---|---|
| Hull | Myring, 6.5 × 1.2 m, aluminium 22 mm |
| Displacement | 7,072 kg |
| Dry mass | 6,150 kg (3.6 t fixed lead) |
| Ballast | 2 × 900 L, 40 L/min, 400 W each |
| Battery | LiFePO₄ 10 kWh |
| Motor / prop | 5 kW / 0.45 m, 4 blades |
| Crew | 2 |
| Payload | Survey camera + forward sonar |
| Cost | 145 kcr of 180 |
| **Flaw** | **CG 4 cm above CB.** Battery and life support are mounted high. Fix: move 240 kg of lead to the keel, or drop the battery to Low. |

### 11.3 Abyss Crawler — *heavy, stable, slow*

| | |
|---|---|
| Hull | Superellipse, 9.0 × 1.6 m, aluminium 40 mm |
| Displacement | 17,440 kg |
| Dry mass | 15,300 kg (7.0 t fixed lead) |
| Ballast | 3,000 L across two tanks |
| Battery | LiFePO₄ 20 kWh |
| Motor / prop | 10 kW / 0.60 m, 4 blades |
| Crew | 3 |
| Payload | Side-scan sonar + manipulator + 4 × 25 kg droppable weights |
| Cost | 277 kcr of 320 |
| **Flaw** | **Strength index 78 at 320 m — marginal.** Fix: 45 mm wall adds 950 kg, which then needs 1,000 L more ballast or 950 kg less lead. A three-step tradeoff, deliberately. |

### 11.4 Frame AUV — *no crew, all battery*

| | |
|---|---|
| Form | Open frame, 3.2 × 0.6 m |
| Displacement | 195 kg |
| Dry mass | 152 kg (40 kg fixed lead) |
| Ballast | 60 L trim tank |
| Battery | Li-ion 3 kWh |
| Motor / prop | 0.6 kW / 0.20 m, 3 blades |
| Crew | 0 |
| Payload | Side-scan sonar + CTD |
| Cost | 31 kcr of 180 |
| **Flaw** | **41 min endurance, 4.2 km range** against a 30 km target. Fix: 8 kWh pack (+700 kg buoyancy to trim) or a slower cruise. |

The Frame AUV is the lesson in hotel load: with no crew, the battery is spent on motion, and it still cannot cross the shelf.

## 12. Missions

| ID | Name | Depth | Hold | Crew | Payload | Range | Budget | Water |
|---|---|--:|--:|--:|---|---:|--:|---|
| `m-kelp` | Kelp Survey | 30 m | 45 min | 1 | camera | 20 km | 60 kcr | Salt |
| `m-wreck` | Wreck Inspection | 120 m | 30 min | 2 | camera + sonar | 30 km | 180 kcr | Salt |
| `m-vent` | Vent Sampling | 320 m | 20 min | 3 | sampler + sonar | 15 km | 320 kcr | Salt |

Mission fit is a checklist, not a score:

```
depth      SI at target ≥ 85
hold       hold + transit + 15% ≤ endurance
crew       crew capacity ≥ requirement, volume ≥ 1.2 m³/crew
payload    all required tags present
range      range ≥ target / 0.85
budget     cost ≤ budget
```

The result sheet shows the checklist with the failing line first.

## 13. Validation

| Rule | Response |
|---|---|
| `massKg > 0`, `volumeL ≥ 0`, `costKcr ≥ 0` | reject at load, log |
| unique `id` | reject duplicate |
| `abs(station) ≤ 0.5` | clamp |
| `tank.fill ∈ [0, 1]` | clamp |
| tank count ≤ 3 | disable Add |
| crew integer 0–6 | stepper clamps |
| battery peak power < motor continuous | warning |
| component volume sum > 0.7 · hull volume | blocker |
| crew > 0 and no life-support unit | blocker |
| payload required by mission missing | mission check |
| trim > 60% of displacement | note: *“lead is doing most of the buoyancy work”* |

## 14. The library is data

- One JSON file per category under `src/design/catalog/`.
- One generic proxy mesh per category (tank cylinder, battery box, motor cylinder, prop disc, payload crate), instanced in the exploded view.
- Search indexes `name`, `category`, `blurb`, `specs`; `⌘K` opens it.
- Adding a component is a data change plus a test, not a UI change.
- Costs and masses are covered by a snapshot test so accidental edits are visible.

## 15. What the library deliberately does not do

- No real manufacturers, part numbers or pressure ratings.
- No certified material data; the four classes are teaching abstractions.
- No bespoke 3D model per part in the MVP; the exploded view uses proxies with real labels.
- No compatibility matrix beyond power, crew, payload tags and volume. A tinkerer will want one; the MVP does not need it.

---

*The catalogue's job is to make the next decision obvious, not to be exhaustive. Sixty well-chosen entries beat six hundred rows.*

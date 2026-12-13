# 15 — Mass, Stability, Ballast & Trim

**Why it floats, why it tips, why it won't come up.** This document defines the mass ledger, the hydrostatic solve, the ballast model, the stability criteria, and the exact predicates behind every doctor flag in this domain.

---

## 1. The mass ledger

Every kilogram lives in exactly one category. The ledger is the single source for CG, cost and the Weight-vs-Water bar.

| Category | Source | Longitudinal position | Vertical band |
|---|---|---|---|
| **Hull** | shell + caps + sail + fins + viewports | hull CB, sail +0.10 L, fins −0.38 L | shell at `D/2`, sail at `0.92 D` |
| **Pressure hull** | only for the frame AUV's cylinders | +0.02 L | `0.35 D` |
| **Ballast tanks** | tank structure + pump + valve | tank station | `0.18 D` |
| **Ballast water** | derived from fill | tank station | `0.18 D` |
| **Battery / fuel** | pack mass | pack station | mount band |
| **Propulsion** | motor + shaft + prop | −0.46 L | `0.45 D` |
| **Crew** | 80 kg per person + 15 kg gear | +0.05 L per seat | `0.45 D` |
| **Life support** | O₂ bottles + scrubber + unit | +0.02 L | `0.55 D` |
| **Payload** | each item | item station | mount band |
| **Hotel** | lights, electronics, compressor | +0.08 L | `0.65 D` |
| **Trim** | lead slugs | user station | **keel preferred** |

Vertical positions are measured from the **keel** (`y = 0`). Mount bands resolve to:

```
Keel    y = 0.12 D
Low     y = 0.28 D
Mid     y = 0.50 D
High    y = 0.78 D
Deck    y = 0.92 D
```

```
m_total = Σ m_i
x_CG    = Σ m_i x_i / m_total
y_CG    = Σ m_i y_i / m_total
```

All three are recomputed in **under 0.2 ms**; nothing is cached across a design edit.

## 2. The waterline solve

Given total mass `m` and water density `ρ`, the hull floats where the displaced volume equals `m/ρ`. The station table gives submerged volume as a function of waterline height `h` above the keel:

```
V_sub(h) = ∫ A_sub(s, h) ds
```

`A_sub` is the section area below the waterline, integrated with the same 64-point section quadrature. Bisection on `h ∈ [0, D]` converges in 22 iterations to **0.1 mm**. This is the number that drives the boat's visual height in the stage, so it must be smooth: the solver is warm-started from the previous frame and the result is critically damped at 12 Hz.

Three cases fall out:

| Solve result | Meaning | Stage | Doctor |
|---|---|---|---|
| `0 < h < D` | Floating normally | boat sits at `h` | — |
| `h ≥ D` | Fully submerged / awash | boat sinks below the surface, camera follows | `TOO_HEAVY` |
| `h ≤ 0` | Too light to settle, or resting on the shelf | boat rides high, skids clear the water | `TOO_LIGHT` |

If the design cannot reach neutral at all, the stage still shows the consequence: a too-light boat bobs with the prop out of the water, a too-heavy one settles to the shelf and lists. Failure is visible before it is read.

## 3. Net buoyancy and the neutral solve

Define **buoyancy margin** as positive-up:

```
margin = ρ_w · V_disp − m_total
```

- `margin > 0` → the boat is light, it wants to rise.
- `margin < 0` → the boat is heavy, it wants to sink.
- Neutral is `|margin| ≤ 0.005 · ρ_w · V_disp` → **0.5% of displacement**.

With ballast fill fraction `f` over tanks of volume `V_t` (litres):

```
m_ballast(f) = ρ_w · Σ (V_t · f_t) / 1000
margin(f)    = ρ_w · V_disp − m_dry − m_ballast(f)
f*           = (ρ_w · V_disp − m_dry) / (ρ_w · ΣV_t / 1000)
```

`f*` is the **neutral fill**. It is valid only when `0 ≤ f* ≤ 1`. The neutral window is the fill range where `|margin| ≤ 0.5%`, which for a 1.2 t boat is about **±6 L** — narrow, and that is the point: buoyancy is a knife edge.

The **Ballast** tab's `Neutral` button sets every tank proportionally to `f*`. If `f*` is outside the range, the button is disabled and the doctor explains why.

## 4. Stability

Two different physics, two different numbers, one readout.

### 4.1 Fully submerged

There is no waterplane. Stability comes only from the vertical separation of the centre of gravity and the centre of buoyancy:

```
BG = y_CB − y_CG          (metres, positive = CG below CB = stable)
righting arm  GZ(θ) = BG · sin θ
righting moment M(θ) = m · g · BG · sin θ
```

For the hull forms in this product `y_CB ≈ D/2` (a symmetric section's centroid), so the whole battle is fought over `y_CG`: battery low, lead low, crew and sail high.

- **Stable:** `BG ≥ +0.06 m`
- **Marginal:** `+0.02 ≤ BG < +0.06 m`
- **Unstable:** `BG < +0.02 m`

The section view draws the CG and CB markers, the vertical `BG` gap, and an arrow whose length is `GZ(15°)`. Drag the battery's mount band and watch the arrow grow or collapse.

### 4.2 Surfaced

Now the waterplane matters:

```
BM = I / V_sub                I = ∫ (2/3) · b_w(x)³ dx
KB ≈ h / 2                    wall-sided approximation, stated in the manual
GM = KB + BM − KG
```

`KG = y_CG` from the keel. A submarine on the surface is usually *very* stable — the beam is wide compared with the draft. A tall sail and a high battery can still ruin it, and the same battery that was fine submerged can make the surfaced boat tender.

- **Stable:** `GM ≥ +0.10 m`
- **Marginal:** `+0.03 ≤ GM < +0.10 m`
- **Unstable:** `GM < +0.03 m`

### 4.3 Free surface

A partly filled tank lets its water move. The loss of metacentric height is:

```
FSM = ρ_liquid · i_free
i_free ≈ (l_t · b_w³ / 12) · 4 f (1 − f)     circular tank approximation
GM_eff = GM − Σ FSM / m_total
```

At `f = 0.5` the penalty peaks. The interface shows `GM 0.14 m → 0.09 m with tanks half full` when the correction exceeds 10%. It is a warning, not a blocker, until it crosses the stability band.

### 4.4 Trim

Longitudinal balance is separate from roll stability.

```
trim moment  T = m · g · (x_CG − x_CB)        [N·m]
display      T / g = m · (x_CG − x_CB)        [kg·m]
trim angle   θ ≈ atan((x_CG − x_CB) / L_arm)
```

`L_arm` is `BG` when submerged and `GM_L` when surfaced; both are small-angle approximations, labelled as such. The interface leads with **kg·m**, because “the battery is 340 kg·m too far aft” is a sentence a person can act on.

Bands:

| Trim moment | Reading |
|---:|---|
| `abs(T/g) ≤ 0.01 · m · L` | in trim |
| up to `0.03 · m · L` | noticeable |
| above | **out of trim** — the boat will run bow-down or drag its tail |

The fix is a mass moved along `x`, or a trim slug. The stage shows the hull pitched by `θ` (clamped to ±8° for legibility) whenever the design is out of trim.

## 5. Ballast tanks

One to three hard tanks. A tank is a cylinder along the hull axis with hemispherical ends, or a saddle tank for the capsule form; the geometry is cosmetic, the physics is the volume.

| Parameter | Range | Default | Notes |
|---|---|---|---|
| Volume | 20–1,500 L | 400 L | structure mass and cost scale with it |
| Station | −0.42 L … +0.42 L | −0.05 L | trim authority |
| Fill | 0–100% | 0% | segmented Empty / Neutral / Full + slider |
| Pump rate (nominal) | 5–120 L/min | 40 | at 1 m head |
| Pump power | 50–2,000 W | 400 | rated; limits rate at depth |
| Emergency blow | on / off | on | needs air capacity |
| Residual after blow | 2% | fixed | honest, and a real source of “cannot surface” |

### 5.1 Pumping at depth

The effective flow is limited by both the pump's nominal rate and its power against the head:

```
h    = max(depth, 1)                       avoids the surface singularity
Q(h) = min( Q0 , η · P / (ρ g h) )        η = 0.55, h in metres
t    = ΔV / Q(h)
E    = ρ g h ΔV / η                        [J], independent of time
```

This is the single best “why” in the power tab. A 400 W pump that empties 900 L in 22 minutes at the surface takes **82 minutes at 120 m**, and costs **0.55 kWh** — a quarter of a small battery. The doctor says so, and the fix is either a bigger pump or an emergency blow.

Flooding is free: the vent is large, `Q_vent = 2.5 · Q0`, driven by ambient pressure. The tank fills in `ΔV / Q_vent` seconds with no energy draw.

### 5.2 Emergency blow

Compressed air at 200 bar. Blowing acts on **one designated tank**, and is rated to **120 m** — beyond that the ambient pressure makes a practical air bank impossible, which is why deep submersibles carry droppable weights instead.

```
free air available = V_reservoir · 200
free air required  = V_blow_tank · (1 + min(depth, 120)/10) · 1.2
blow time          ≈ 12 s + 0.004 · V_blow_tank
residual fill      = 2%
recharge energy    ≈ 0.00015 kWh per free litre       (isothermal, 200 bar)
```

A 25 L reservoir holds 5,000 free litres: enough for a 780 L blow at 30 m (≈ 3,700 L), but only a third of what a 900 L blow needs at 120 m (≈ 14,000 L). A 75 L reservoir covers the deep case. The recharge costs **0.75 kWh** for the 25 L bottle — real money in a small battery, which is exactly why pumping is sometimes the better answer.

Below 120 m the flag is not “no air”, it is `BLOW_TOO_DEEP`: *“Emergency blow is ineffective at 320 m. Carry 50 kg of droppable weights or pump out.”*

### 5.3 Ballast range visual

The **Ballast** tab draws one horizontal axis: the total fill from empty to full, with the neutral point as a bone tick and the neutral window as an amber bracket. The current fill is a filled bar. Two labels beneath say `lightest 8 kg` and `heaviest 932 kg` — the actual margin at each end, not abstract percentages.

## 6. Flags and their exact predicates

The doctor rules for this domain, in evaluation order. `D = ρ_w·V_disp` is the displacement mass in kg.

| Flag | Predicate | Default severity | Copy |
|---|---|---|---|
| `CANNOT_SUBMERGE` | `margin(full) > +0.003 D` | blocker | “You are **12 kg too light** to submerge. Add 12 L of tank volume or 12 kg of trim.” |
| `CANNOT_SURFACE` | `margin(empty) < −0.003 D` | blocker | “Even with every tank blown you are **48 kg heavy**. Remove 48 kg or add 48 L of buoyancy.” |
| `NO_EMERGENCY_BLOW` | no tank has blow **or** free air < required at the target depth | blocker | “No emergency blow. Fit a {L} L / 200 bar reservoir (≈ {kWh} kWh to recharge).” |
| `BLOW_TOO_DEEP` | target depth > 120 m and no droppable weights | warning | “Emergency blow is ineffective at {depth} m. Carry 50 kg of droppable weights or pump out.” |
| `TRIM_TANK_FORWARD` | the only blow-capable tank sits `> 0.15 L` forward of CG and `abs(trim) > 0.01 mL` | warning | “Trim tank is 1.9 m forward of CG; its arm is only 0.6 m. Move it aft or add a second tank.” |
| `CG_ABOVE_CB` | `BG < +0.02 m` submerged | blocker | “CG is 0.04 m above CB. Move 20 kg of battery to the keel or add 15 kg of lead low.” |
| `CG_MARGINAL` | `+0.02 ≤ BG < +0.06 m` | warning | “Only 3 cm of stability. Lower the battery or add keel weight.” |
| `GM_LOW` | `GM_eff < +0.03 m` surfaced | blocker | “On the surface she is tender: GM 0.01 m. Widen the beam or lower the sail.” |
| `FREE_SURFACE` | `ΣFSM/m > 0.25 · GM` | warning | “Half-full tanks cost 0.05 m of GM. Blow or fill them fully before surfacing.” |
| `OUT_OF_TRIM` | `abs(T/g) > 0.03 · m · L` | warning | “340 kg·m bow-down. Move the battery 0.4 m aft or add 30 kg of trim at the stern.” |
| `NO_BALLAST` | `ΣV_t < 0.02 · V_disp` | warning | “No useful ballast authority. Add a tank.” |

Severity is ranked blocker > warning > note. The doctor shows the top three by severity and then by estimated effect on the current mission, never more.

## 7. Worked examples

These are the canonical explanations the doctor copy is built from; they double as test fixtures.

**“63 kg too light.”**
The Kelp Skiff: 1,202 kg displacement, 339 kg dry, one 780 L tank. Full ballast adds 800 kg, so the boat is still **63 kg buoyant**. Add 62 L of tank volume, or 63 kg of lead. The fix button adds a 70 L tank (rounds up) and re-solves.

**“CG above CB.”**
`y_CG = 0.46 m`, `y_CB = 0.42 m`, `BG = −0.04 m`. Moving 18 kg of battery from `y = 0.60` to `y = 0.20` changes `y_CG` by `18 × (−0.40) / 1,200 = −0.006 m`. To get `BG = +0.04 m` you need **0.08 m** of shift: moving 240 kg by 0.4 m gives the required 96 kg·m, or add roughly 280 kg of lead 0.34 m below the CG. The doctor computes the actual number, not a guess.

**“Pump too slow.”**
900 L at 120 m with a 400 W pump, `η = 0.55`: `Q = 0.55×400/(1025×9.81×120) = 0.000182 m³/s = 10.9 L/min` → **82 min** to blow. With a 1,200 W pump: 33 L/min → 27 min. With emergency air: 15 s. The result screen names the pump as the limiting factor.

**“Cannot surface.”**
Residual 2% of 780 L = 15.6 L = 16 kg, plus 32 kg of fixed negative trim → the boat is 48 kg heavy at empty. Fix: drop 50 kg of trim or add 50 L of soft buoyancy. This is exactly why real submersibles carry droppable weights.

## 8. Tests

| Test | Fixture | Assertion |
|---|---|---|
| Neutral solve | 1,202 kg displacement, 900 L tank, dry 1,140 kg | `f* = 0.0672` ± 0.0005 |
| Margin sign | fill `f* ± 0.01` | margin crosses zero once |
| Waterline monotonic | add mass in 10 kg steps | `h` strictly increases |
| CG shift | 100 kg moved 1 m | `x_CG` moves 0.0833 m ± 0.001 |
| BG sign | battery at keel vs deck | stable vs unstable |
| GM waterplane | rectangular pontoon, draft 0.5 m | `BM = I/V` within 0.2% |
| Free surface | half-full 900 L tank | `GM` drops by the computed FSM/m |
| Pump law | 400 W at 120 m | `Q = 10.9 L/min` ± 0.2 |
| Pump energy | 900 L at 120 m | `E = 0.55 kWh` ± 1% |
| Blow capacity | 900 L at 120 m | required free air ≈ 14,040 L |
| Blow depth limit | 900 L at 300 m | `BLOW_TOO_DEEP`, not a larger air bank |
| Trim angle | 340 kg·m on 1,200 kg with BG 0.1 m | `θ ≈ 16°` (clamped display) |
| Flag ordering | design with three failures | blockers before warnings, max three shown |

## 9. Deliberately out of scope (MVP)

- Roll and lateral CG — all masses sit on the centreline; the section view illustrates heel but does not simulate it.
- Salinity gradients, compressibility, temperature.
- Waterplane changes from swell; the stage is calm water.
- Soft bladders, droppable weights and variable-buoyancy foam are post-MVP components, though the residual-water flag is already written to make their absence felt.
- Full 6-DOF dynamics — the dive test is a vertical 1-DOF script with trim as a cosmetic pitch.

---

*The test of this system: every flag can be traced to a number, and every number to a line in the ledger.*

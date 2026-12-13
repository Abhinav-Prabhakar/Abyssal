# 16 — Power, Propulsion & Life Support

**Energy is the budget that every other decision spends.** This document defines the storage classes, the propeller and resistance model, the speed solver, the endurance chain, the dive-cycle energy, and the life-support approximation.

---

## 1. The energy chain

```
storage (kWh, usable)
   ├── propulsion   → motor → shaft → propeller → thrust
   ├── hotel        → lights, electronics, compressor
   ├── life support → O₂/CO₂ scrubber, fans
   └── ballast      → pumps (out only; flooding is free)
```

Everything is computed per mission segment, not per year. The Power tab shows a live budget at the **cruise condition**; the dive test shows the same budget integrated over the script.

## 2. Storage classes

Generic educational classes, not product data. The interface always labels them as such.

| Class | Wh/kg | Wh/L | kcr/kWh | Usable | Max C-rate | Character |
|---|--:|--:|--:|--:|--:|---|
| Lead-acid | 30 | 80 | 0.08 | 0.80 | 0.2 | cheap, heavy, forgiving |
| LiFePO₄ | 110 | 200 | 0.35 | 0.90 | 0.5 | the sensible default |
| Li-ion | 180 | 350 | 0.45 | 0.90 | 1.0 | light, expensive, fussy |
| Fuel cell | 400 | 300 | 0.90 | 0.95 | 0.1 | long legs, low power, costly |

```
mass   = kWh · 1000 / Wh_per_kg
volume = kWh · 1000 / Wh_per_L
cost   = kWh · kcr_per_kWh
usable = kWh · usable_fraction
P_max  = kWh · C_rate · 1000        [W]
```

The capacity slider is 0.5–40 kWh. A pack whose `P_max` is below the motor's continuous draw is flagged: *“This pack can only deliver 1.4 kW; the motor wants 2.4 kW.”*

## 3. Motor

| Parameter | Range | Default |
|---|---|---|
| Continuous power | 0.4–20 kW | 1.2 kW |
| Peak power (30 s) | 1.5× continuous | fixed |
| Max RPM | 800–4,000 | 2,500 |
| Efficiency | 0.85–0.93 | 0.90 |
| Mass | 7 kg/kW + 3 kg | derived |
| Cost | 0.9 kcr/kW | derived |

```
shaft power  P_s = P_cont · η_motor · η_drive      η_drive = 0.94
shaft torque Q_s = P_s / (2π n)
```

The motor is the limiter, not the propeller: at any speed the solver finds the highest RPM the motor can sustain, then asks what thrust that makes.

## 4. Propeller

| Parameter | Range | Default |
|---|---|---|
| Diameter | 0.15–1.20 m | 0.35 m |
| Pitch | 0.5–1.4 × D | 0.8 D |
| Blades | 3–5 | 3 |
| Efficiency (open water peak) | 0.55–0.68 | derived |

A generic open-water curve, parameterised by the zero-thrust advance ratio `J0 = pitch/D`:

```
J    = v / (n · D)
K_T  = k_T · max(0, 1 − J/J0)          k_T = 0.50 + 0.03·(blades − 3)
K_Q  = k_Q · max(0.015, 1 − J/J0)      k_Q = 0.070
T    = K_T · ρ · n² · D⁴
Q    = K_Q · ρ · n² · D⁵
P    = 2π · n · Q
η_o  = J · K_T / (2π · K_Q)
slip = 1 − v / (n · pitch)
```

Two physical caps:

- **Power:** `n ≤ sqrt(P_s / (2π K_Q ρ D⁵))`
- **RPM:** `n ≤ RPM_max / 60`

### 4.1 Cavitation

```
σ = (p_atm + ρ g h − p_v) / (0.5 ρ v²)        p_v = 2.3 kPa
τ = T / (0.5 ρ v² · π D²/4)
cavitating if τ > 0.5 σ
```

At 2 m depth and 3 m/s a small prop can cavitate; at 100 m it never will. The flag is a note, not a blocker, and the fix is “bigger diameter, lower RPM.” This is real submarine design in one sentence.

## 5. Resistance

From `plan/14`:

```
R(v) = 0.5 · ρ · v² · A_f · Cd(v)
Cd(v) = Cf(Re) · k · (S/A_f) + Cd_app
```

`Cd` is recomputed at each solver speed because `Re` depends on `v`. The solver evaluates this about 40 times per design change; it costs 0.05 ms.

## 6. The speed solve

Top speed is the root of `T(v) − R(v) = 0` over `v ∈ [0.05, 6] m/s`.

For each `v`:
1. compute `J0` and the power-limited RPM `n_p`;
2. `n = min(n_p, n_max)`;
3. `J = v/(nD)`, `K_T`, `T`;
4. return `T − R`.

`T − R` is monotonically decreasing in `v` for this model, so 30 bisection steps give 0.01 m/s. The solver also records the RPM, slip, open-water efficiency and cavitation number at the solution for the readouts.

**Cruise speed** is not a fixed fraction of top speed. It is the speed that minimises energy per metre:

```
best-range speed = argmin_v [ (P_prop(v) + P_hotel + P_LS) / v ]
```

evaluated over 60 points and refined with a local parabola. The Power tab shows both `TOP 3.1 kn` and `CRUISE 2.2 kn`, and a `ⓘ` that says *“cruise is the speed that costs the least energy per kilometre, not the fastest comfortable throttle.”*

## 7. Hotel and life support

| Load | Default | Notes |
|---|--:|---|
| Lights | 40 W | interior + floodlights; floodlights triple it |
| Electronics | 90 W | sonar, nav, displays |
| Pumps | derived | only during transfer |
| Life support | `90 W × crew + 150 W` | fans, scrubber, sensors |
| Compressor | 300 W | only when recharging air |

`P_hotel = lights + electronics + P_LS`, with pumps and compressor counted per segment in the dive test.

### 7.1 Life support

```
O₂ consumption   0.84 kg per crew per day
CO₂ production   1.00 kg per crew per day
O₂ endurance     bottle_capacity_kg / (0.84 · crew)          days
CO₂ endurance    scrubber_capacity_kg / (1.00 · crew)        days
LS endurance     min(O₂, CO₂)                                days
```

The MVP uses a **unit-per-crew-hour** approximation: the life-support unit carries `O₂ kg`, `scrubber kg` and draws its power. The result is the minimum of the three endurances: oxygen, CO₂, and electrical. In practice electrical almost always wins, which is itself the lesson.

```
habitable volume = 0.82 · V_hull − Σ(component volumes)
minimum           = 1.2 m³ per crew
```

A crew of 3 in a 1.17 m³ hull is a blocker with a plain sentence: *“Three crew need 3.6 m³; this hull has 0.62 m³ of free volume.”*

## 8. Endurance and range

```
P_cruise = P_prop(cruise) + P_hotel + P_LS
t_e      = usable_energy / P_cruise
range    = cruise_speed · t_e · 3.6        [km if speed in m/s, time in h]
```

For a transit mission, range is compared with the mission target and with a 15% reserve:

```
required = target_range / 0.85
```

`AUV` designs with no crew skip life support, which is why the Frame AUV can be small and still work.

## 9. Dive-cycle energy

The scripted dive is where the energy model becomes tangible. Per cycle:

```
flood      E = 0                                   t = ΔV / Q_vent
descend    E = P_cruise · t_descent                (planes + low throttle)
hold       E = (P_hotel + P_LS) · t_hold
blow       E = recharge_energy (or pump energy)    t = 12 s + 0.004·ΔV
ascend     E = P_cruise · t_ascend
reserve    10% of usable
```

Pump-out energy at depth:

```
E_pump = ρ g h ΔV / η_pump                          η = 0.55
```

A worked cycle for the Kelp Skiff: 780 L at 30 m costs **0.12 kWh** to pump out, the 45-minute hold costs **0.18 kWh**, and the descent/ascent at cruise costs **0.06 kWh**. On a 1.8 kWh usable pack that is 20% for one dive, leaving 80% for transit. The result sheet prints this breakdown as four bars.

## 10. Outputs

| Output | Unit | Formula |
|---|---|---|
| Top speed | kn | speed solve |
| Cruise speed | kn | best-range solve |
| Endurance | h:min | usable / P_cruise |
| Range | km | cruise × endurance × 3.6 |
| Energy used | kWh | integrated over the dive |
| Reserve | % | remaining / usable |
| Prop efficiency | % | `η_o` at cruise |
| Slip | % | `1 − v/(n·pitch)` |
| Cavitation margin | — | `0.5σ − τ` |

## 11. Tests

| Test | Fixture | Assertion |
|---|---|---|
| Storage mass | 10 kWh LiFePO₄ | 90.9 kg ± 0.1 |
| Usable energy | 10 kWh lead-acid | 8.0 kWh |
| Power cap | 2 kWh pack at 0.5 C | `P_max = 1,000 W` |
| Prop thrust | n = 10 rps, D = 0.4, J = 0, 3 blades | `T = 0.50·1025·100·0.0256 ≈ 1,312 N` (±1%) |
| Zero thrust | `J = J0` | `T = 0` |
| Speed monotonic | power ↑ | top speed strictly ↑ |
| Drag monotonic | v ↑ | resistance strictly ↑ |
| Energy balance | dive cycle | Σ segments + reserve = usable ± 0.5% |
| Endurance | 6.3 kWh usable, 1.5 kW | 4.2 h ± 0.01 |
| Range | 2 m/s, 4.2 h | 30.2 km ± 0.2 |
| LS endurance | 1 crew, 2.4 kg O₂ | 2.86 days ± 0.01 |
| No-crew | crew = 0 | LS power = 150 W base only |
| Cavitation | 3 m/s at 2 m | flag set |
| Cavitation deep | 3 m/s at 200 m | flag clear |

## 12. Assumptions the interface states

- Calm water, no current, no waves, fully submerged for all speed figures.
- Constant motor efficiency; no thermal derating.
- No battery voltage sag; usable fraction already discounts it.
- Propeller curves are generic and educational; a real prop needs a tank test.
- Hotel load is constant; the dive test uses segment averages.
- No hotel load from the galley, because there is no galley. The crew eats cold.

---

*The number to protect: a user should be able to point at the energy bar and say which slice is stealing their range.*

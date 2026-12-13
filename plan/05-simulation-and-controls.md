# 05 — Simulation, Physics & Controls

## 1. Philosophy

The boat is heavy and predictable. Nothing snaps. Every input has inertia, every readout has a plausible lag. The sim is approachable (autopilot available) but honest (ballast actually moves water, planes need flow to bite).

## 2. State

`SubmarineState` (typed, serialisable):

```
pos: Vec3 (world, y-up)
quat: Quat
vel: Vec3 (world)
angVel: Vec3 (body)
throttle: 0..1  (commanded)
rpm: 0..1      (lagged)
rudder: -1..1  (lagged 0.8 s)
planes: -1..1  (lagged 1.2 s)
ballast: 0..1  (flooded fraction; 0 = full buoyancy)
buoyancy: t displacement
depth: -pos.y
heading: deg
pitch/roll: deg
battery: 0..100
air: 0..100 (HP air for blow)
hullIntegrity: 100 (soft, cosmetic)
lights: {flood, interior, red, nav}
autopilot: {depth: number|null, heading: number|null}
```

Mass 1,860,000 kg. Displacement volume 1,860 m³ → neutral at `rho = 1025 kg/m³` with ballast 0.35. Ballast capacity 210 m³. Max safe depth 650 m; beyond 700 m cosmetic creaks, alarm, and a hard floor.

## 3. Forces (fixed step 1/120 s, accumulator)

1. **Buoyancy:** `F = rho(depth,T) * V_submerged * g`, applied at centre of buoyancy (0, −0.35, 0) body. Submerged volume from a cheap capsule intersection with the surface; full when depth > 8 m.
2. **Weight:** 18.24 MN down at CoG (0, −0.15, +0.2).
3. **Thrust:** `T = throttleCurve(rpm) * 2 * 1.6 MW / max(va, 2.2)` capped; along +Z body. Reverse to 30% via telegraph. RPM lag 2.8 s spool, 4.5 s decay.
4. **Drag:** anisotropic quadratic: forward CdA 4.4 m², lateral 48 m², vertical 36 m²; applied in body axes; plus linear skin term. At 14 kn (7.2 m/s) forward drag ≈ thrust — verify.
5. **Rudder:** side force `0.5*rho*A*Cl(sin δ)*va²` at (0,0,−22) body, yaw moment. Effective only with flow; stall clamped 35°.
6. **Stern planes:** pitch moment from flow × sin(plane) at (0,0,−23.5), plus a small heave force.
7. **Bow planes (optional, retracted by default):** if deployed, stronger pitch authority at low speed.
8. **Damping:** angular quadratic + linear added mass (yaw 2.2× , pitch 1.9×, roll 1.3×), roll restoring via metacentric height (GM 0.9 m).
9. **Waves:** above 8 m depth no effect; at periscope depth, orbital velocity from the 3 largest Gerstner waves applied at hull sample points, producing heave/roll/pitch; slam when surfacing in swell (audio + shake).
10. **Ground contact:** heightfield sample under 9 hull points; if penetration, push out along normal, kill normal velocity, add friction, camera shake, silt burst. No hull damage.
11. **Currents:** 2D flow field per biome (max 0.35 m/s), small lateral force and visual particle drift.

**Integration:** semi-implicit Euler at 120 Hz, quaternion renormalised each step. All forces integrated in body frame then transformed. Sleep below 0.02 m/s only when ballast neutral, to stop jitter.

## 4. Ballast & buoyancy behaviour

- **Flood:** vents open, ballast fraction rises 0→1 in 18 s; net buoyancy goes from +0.28 MN to −0.28 MN; boat settles, then dives with planes.
- **Blow:** HP air displaces water; fraction falls in 12 s, audible roar, bubbles at hull vents, boat rises. At surface, blow initiates porpoising if held.
- **Trim:** two trim tanks fore/aft, ±30 m³, adjusts pitch trim slowly. Auto-trim in autopilot.
- **Neutral buoyancy** is achievable and rewarded (a HUD trim bubble shows residual).
- **Emergency blow:** 4 s, dramatic, breaches the surface with spray; camera shake.

## 5. Autopilot

Two independent PID loops (depth, heading), gains tuned for 1,860 t, output limited to ±20° planes / ±25° rudder. Engage with R/T; disengage on manual input beyond 10%. Autopilot holds depth ±0.3 m in calm water. It must feel like a competent helmsman, not a rail.

## 6. Camera director

| Mode | Behaviour |
|---|---|
| **Helm** | First-person seated eye at (0.32, 1.28, +19.6) body; hull vibration + head sway; mouse look ±140° yaw, ±50° pitch; wheel/levers visible bottom of frame |
| **Walk** | Capsule radius 0.28, eye 1.68 m; 3.2 m/s walk, 5.4 m/s run; step-up 0.28 m; ladder auto-mantle; head bob amplitude 0.015 m |
| **Chase** | Spring arm 18 m, 0.35 s lag, pitch 6°, distance grows with speed, collides with terrain; slight Dutch roll; spray/cavitation in frame |
| **Orbit** | Free orbit around boat, scroll zoom 8–80 m, right-drag; pauses input to boat only while RMB |
| **Photo** | Free-fly or orbit, DOF, focal length 18–200 mm, exposure, crop, hide UI, save PNG |
| **Cinematic** | On first dive and on entering each biome: 6–9 s rail shot, letterboxed, skippable |

Camera transitions are eased 0.6–1.2 s with position + quaternion slerp. Never cut except cinematic cuts.

**Collision:** walk camera uses cylinder vs. interior colliders (walls, furniture, doors). Chase camera sphere-casts toward the boat.

## 7. Interior interactions

- **Look-at interaction:** ray from camera 2.2 m, highlight via subtle rim + prompt. `E` to interact.
- **Stations:** Helm, Dive, Periscope, Chart, Sonar, Telegraph/Machinery, Lights. Interacting opens a station overlay (gauges + instructions) and optionally locks the camera.
- **Physical controls:** throttle and rudder levers are draggable meshes with detents; wheel rotates 3 turns lock-to-lock; ballast toggles guarded.
- **Gauges:** analog needles driven by sim values each frame (64 gauges merged into 4 meshes; only needles animate, via morph targets or separate meshes).
- **Hero props:** mug, logbook, sextant, framed photo, telegraph — inspect overlay with a 3D turntable; small readable text.

## 8. Sonar

- Active ping: 1.5 s chirp 2.8→3.4 kHz, conical beam; returns from terrain and landmarks as delayed arcs on a polar waterfall; range 600 m. Passive mode shows contacts (whales, wreck, vent noise).
- Waterfall canvas: 512×256 scrolling, amber-on-black in control room CRT, green in the HUD. Returns computed by raycasting 48 bearings against a low-res heightfield + registered contacts. CPU budget 0.25 ms.
- Audio return: delayed filtered ping + reverb, pitch shifted by target size. Whale calls occasionally answer.

## 9. Systems (light sim)

Battery drains at 0.4%/min cruising, 1.2%/min at flank; diesel recharge only when surfaced (L: snorkel). O₂ constant (narrative). HP air 6 blows. Floodlights and masts have state and audible relays. Not a failure sim — meters create texture, never block play (auto-recovery below 5%).

## 10. Missions / expedition log

No fail states. Four discovery objectives, triggered by proximity + camera/gaze:

1. **Kelp canopy** at (−120, 90): photograph the canopy at dawn.
2. **The Verglas** at (−290, 330, −205): ping the wreck, find the bridge telegraph, read the name.
3. **The Choir** near (−40, 480): surface silently near a humpback pod; listen.
4. **Erebus Vent Field** at (420, 260, −420): hold station at a black smoker for 30 s and photograph a tube worm cluster.

Each entry fills a page in the expedition log with a photo you took, instrument data (depth, time, position), and two lines of prose. This turns photography into the reward loop.

## 11. Input map

Keyboard primary, mouse-look pointer lock, gamepad optional (left stick rudder/throttle, right stick camera, triggers ballast). Rebinding in settings (localStorage). All UI operable by keyboard.

## 12. Tuning targets

| Scenario | Expectation |
|---|---|
| Surface, full ahead | 6.2 kn in 40 s; wake visible; bow rises 1.5° |
| Flood + 10° down planes | dive to 40 m in ~50 s; no oscillation |
| Neutral, 5 kn, full rudder | turn radius ≈ 160 m; heel 6–9° outward |
| Emergency blow from 120 m | surface in ~55 s; breach + spray |
| Collision at 4 kn with rock | stop in 0.6 s, no penetration, silt burst |
| Autopilot depth hold | ±0.3 m, no visible hunting |

## 13. Debug tooling

- `~` toggles a sim overlay: depth, speed, buoyancy, trim, fps, draw calls, tris, quality scale.
- Query params: `?debug`, `?photo`, `?spawn=wreck`, `?time=...`, `?quality=high`, `?seed=...`.
- A "teleport to landmark" dev menu (not shipped in UI) for QA.

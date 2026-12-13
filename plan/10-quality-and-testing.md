# 10 — Quality & Testing

## 1. Quality gates

Every milestone must pass **build**, **runtime**, **visual** and **performance** gates before moving on.

| Gate | Tool | Pass condition |
|---|---|---|
| Types | `npx tsc --noEmit` | 0 errors |
| Build | `npm run build` | < 90 s, no warnings that affect runtime |
| Runtime | browser console | 0 errors, 0 unhandled rejections |
| Smoke | scripted camera/drive tour | all 7 zones reached, no crash |
| Visual | screenshot set | art-direction checklist below |
| Perf | `?bench` | p95 ≤ 16.6 ms @ 1440×900 High |
| Memory | performance.memory + renderer.info | heap < 450 MB, textures < 650 MB |
| Load | cold/warm | < 15 s / < 8 s |

## 2. Automated QA

`tools/qa.mjs` (Node + Playwright or the local browser tooling):
1. Start `vite preview` on a production build.
2. Open `/?bench&quality=high&seed=42`.
3. Wait for `window.__ABYSSAL_READY__`.
4. Run the scripted tour: surface → 40 m kelp → reef → wreck → vent → trench → interior helm → interior mess. Each step sets camera/boat state via a debug API, waits 3 s, captures a screenshot and frame-time stats.
5. Fail on console errors, p95 > 16.6 ms, or missing zones.
6. Write `docs/qa/<timestamp>/` screenshots + `report.json`.

Additional checks:
- **Shader compile:** all materials compiled in warm-up; any compile log fails CI-like local run.
- **Texture audit:** list dimensions/format/VRAM from `renderer.info`.
- **Draw-call audit per zone:** assert under 450.
- **Memory soak:** 5 minutes driving in a circle at kelp plus interior transitions; heap growth < 20 MB.

## 3. Visual checkpoints (screenshot set)

1. `title-dawn` — Erebus surfaced, sun low, wake, nav lights.
2. `surface-wake` — hull at speed, foam, spray.
3. `dive-transition` — camera crossing the surface, Snell's window.
4. `kelp-cathedral` — sun shafts through 28 m kelp, fish school, manta.
5. `reef-gardens` — coral, turtle, caustics.
6. `wreck-approach` — floodlights, silt, bow silhouette at 60 m.
7. `wreck-telegraph` — close prop, rust, octopus.
8. `whale-pass` — pod over the abyssal plain, silhouette.
9. `vent-field` — black smokers, tube worms, light cones.
10. `trench-anglerfish` — near-black, lure, hull lights.
11. `interior-helm` — gauges, warm/cool contrast, depth.
12. `interior-mess` — porthole, warm lamp, fish outside.
13. `interior-engine` — vermilion flanges, haze, work lamp.
14. `night-red` — red night mode in control room.

Each is reviewed against `plan/01-art-direction.md`; a shot fails if it reads as a generic game.

## 4. Manual test matrix

| Area | Test |
|---|---|
| Surface | Start, full ahead, turn both ways, wake visible, camera stable |
| Dive | Flood → 30 m; hold depth; planes at low speed stall; blow → surface |
| Autopilot | Set depth 80 m and heading 090; verify hold ±0.3 m, no hunting |
| Collision | Drive into reef at 4 kn; stop, silt, no penetration |
| Interior | Walk bow to stern via ladders; all doors passable; no head clipping |
| Stations | Helm, dive, periscope, sonar, telegraph, lights all operate |
| Gauges | Match sim values within 2% after 10 s |
| Cameras | Cycle all modes 3×; no snap; chase avoids terrain |
| Sonar | Ping at 600 m, returns from wreck; contacts move |
| Photo | DOF, exposure, crop, capture PNG valid |
| Audio | 10 min soak, no clicks; mute; tab switch resume |
| UI | Every screen keyboard-reachable; Esc path consistent |
| Settings | Quality change applies without reload; persists |

## 5. Performance probes

- **Bottleneck isolation:** toggle `?only=terrain|ocean|life|sub|interior|post` to measure each layer.
- **Scale test:** run at 0.65, 1.0, 1.5 render scale; target 60 at 1.0.
- **Worst case:** surface at 6 kn with full wake + god rays + all life → must hold p95.
- **Interior worst case:** control room looking aft through open door + porthole → ≤ 16 ms.
- **First-frame hitches:** log any frame > 50 ms after ready; precompile shaders and pre-upload textures.

## 6. Failure modes & responses

| Symptom | Likely cause | Fix |
|---|---|---|
| 30 FPS locked | vsync + missing budget | cut render scale first, then post |
| Water looks flat | normals/detail scale | increase detail normal, foam, parallax, wave count |
| Fish look like sprites | LOD too aggressive | raise near LOD, add bend/normal, limit fog |
| Interior washed out | no AO/contrast | strengthen baked AO, reduce ambient, add pools |
| Hull floats | contact shadow missing | add blob + wake trim + waterline band |
| Popping | LOD hysteresis | widen thresholds, fade via dither |
| Stutter every second | GC | pool allocations, avoid per-frame `.map` |
| Blurry | render scale too low | prioritize 1.0 scale, cut post instead |
| Sub glows | emissive/bloom threshold | lower emissive, raise bloom threshold |

## 7. Accessibility

- Reduced motion disables head bob, shake, camera lag oscillation, grain animation.
- Hold-to-interact optional; no rapid tapping; no colour-only signals.
- Subtitles for all radio lines; UI scale 100/125/150%; high contrast mode.
- Photo mode pausable indefinitely; no time pressure anywhere.

## 8. Sign-off checklist

- [ ] All visual checkpoints captured and reviewed.
- [ ] Bench passes in 7 zones.
- [ ] No console errors in a 10-minute soak.
- [ ] README with controls, credits, build instructions.
- [ ] Git commit + push.
- [ ] Plan documents updated to reflect what was built.

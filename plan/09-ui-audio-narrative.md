# 09 — UI, Audio & Narrative

## 1. Screen map

```
BOOT (black, instrument text, progress)
  ↓
TITLE (live dawn shot of Erebus, slow orbit, nav lights, gulls?)
  ├── BEGIN EXPEDITION → loading → INTRO CINEMATIC (bridge, 8 s) → HELM
  ├── SETTINGS (graphics, audio, controls, accessibility)
  ├── EXPEDITION LOG (locked entries shown as blank pages)
  └── CREDITS / ABOUT
PAUSE overlay (Esc): resume, settings, log, return to title
PHOTO MODE (F2): camera controls + exposure + crop + capture
```

All UI is DOM/CSS over the canvas. Title, pause, and photo mode are full-screen; HUD is a thin overlay.

## 2. Title screen

- Live 3D: Erebus surfaced at dawn, 18 m away, swell, navigation lights, a seal surfacing. Camera slow orbit (0.8°/s), letterbox 2.39:1, subtle grain.
- Left third: small wordmark `ABYSSAL` in Instrument Serif 64 px, beneath it `RV EREBUS · KERMADEC SURVEY` in 11 px tracked mono.
- Menu as a vertical list of four text buttons with thin rules; hover reveals a 1 px amber underline.
- Bottom right: version, build hash, `60 FPS TARGET`.
- No background music. Wind, water slap on hull, a distant bell buoy.

## 3. HUD (driving)

Minimal, corner-anchored, lowercase, tabular mono numbers:

```
top-left        top-center          top-right
DEPTH 41.2 m                        SONAR ○ PASSIVE
SPD 5.4 kn      [heading tape]      LIGHTS ●●●
BALLAST 68%     AUTO: DEPTH 40 m     AIR 84%
bottom-left                          bottom-right
vertical speed / trim bubble         camera mode · prompt
```

- Depth and speed update at 10 Hz with deci-digit roll animation; never jitter.
- Heading tape 240 px wide, 2° ticks, cardinal letters, current heading in amber with a caret.
- Ballast as a slim vertical bar with flood/blow state.
- Sonar scope bottom-center 140 px circle, only expanded when pinging.
- Prompts ("E — Take the helm", "Space — Blow ballast") appear bottom-center, fade after 4 s.
- Interior driving hides the HUD almost entirely: diegetic gauges instead, with a 1-line prompt.
- Red night mode tints HUD amber-red and dims to 60%.

## 4. Gauge design (diegetic)

- Faces: aged cream #D8CFB4, black numerals, amber patina, glass reflection (a subtle screen-space specular on a transparent quad).
- Needles: red-tipped white, 0.6 s damped movement, tiny overshoot.
- Bezels: knurled brass or black crinkle paint, screws at cardinal points.
- Labels etched in Letraset-style caps; a few hand-labelled Dymo strips.
- Working instruments: depth, speed, heading, rudder angle, pitch/roll inclinometer, ballast manometer, battery amps, air pressure, engine RPM, clock.
- CRT screens: 1 working sonar waterfall, 1 attitude display with scanlines and phosphor glow, 1 static "NO SIGNAL" with rolling bar.

## 5. Sonar console

- 512×256 waterfall, polar grid, range rings 100/300/600 m, sweeping beam line 3 s/rev, afterglow trail.
- Returns painted as arcs with intensity by range and material; contacts labelled `W-1`, `W-2` (whales), `VGL` (wreck), `VENT`.
- Amber CRT styling in 3D console; HUD version green.
- Ping animation: expanding ring + synthesized chirp, screen shake 1 px.
- Passive mode: ambient noise cloud + contact movement vectors.

## 6. Expedition log

- Full-screen book spread: left page = photo (player-captured or a restrained default), right page = date, position, depth, instrument strip, 2–3 lines of prose in Instrument Serif.
- Locked entries show a blank plate with "UNRECORDED" and a thin map hint.
- Navigable with arrows; a small chart in the back cover marks discoveries.
- Tone: dry, observational, occasionally awed. No exclamation marks.

## 7. Settings

Graphics: quality tier, render scale cap, bloom, grain, motion blur (photo only), FOV, colour-blind mode.
Audio: master, ambience, engine, UI, sonar; mono option.
Controls: remap keys, gamepad, invert pitch, sensitivity.
Accessibility: reduced motion (no head bob/shake), large HUD, high contrast, subtitles for radio/narrative barks, hold-to-interact option.
All settings persist in localStorage and apply live.

## 8. Audio architecture

Web Audio graph:

```
Sources → per-bus gain → master compressor → destination
  ambience bus: water bed, particulate hiss, whale song, creaks
  engine bus: motor hum (osc + noise), shaft whine, prop cavitation
  interior bus: ventilation, relays, footsteps, hull ticks
  UI bus: clicks, beeps, page turns
  sonar bus: ping source → convolution reverb (generated IR) → master
```

- **Engine:** sawtooth + triangle stack at 58 Hz with harmonics, amplitude/filter tied to RPM; a band-passed noise layer for water rush; cavitation = filtered noise burst density ∝ RPM and depth.
- **Hull:** low 28–40 Hz drone with slow random amplitude, occasional metallic tick (impulse through resonant filter), louder at depth.
- **Water:** pink noise through a low-pass that closes with depth (above water 6 kHz, at 300 m 900 Hz), plus sparse bubble impulses.
- **Interior:** ventilation hum, gyro whine at the helm, relay clicks near the switchboard, footsteps (three metal variants + a ladder clang), cutlery in the mess, a creaking pipe.
- **Sonar:** 2.8→3.4 kHz chirp, 120 ms, through a generated 6 s IR with early reflections; returns are delayed 2×range/c, pitch-shifted, quieter.
- **Whale song:** layered sine glissandi with formant filtering, 8–20 s phrases, spatialized (HRTF panner) with distance attenuation and muffling through the hull.
- **Spatialization:** one `PannerNode` for the whale pod, one for the wreck creak, one for the vent rumble; interior sounds dry, exterior through a low-pass "hull" filter.
- **No music in gameplay.** A single drone cue (cello + sub) fades in on first descent below 80 m and at the vent field; ends on ascent. Title has ambience only.

All audio is generated at runtime — no downloaded audio files. If a sample is needed later (door latch), synthesize and bake to a small WAV in `public/audio/`.

## 9. Voice & text

No voice acting. Radio messages appear as subtitles + soft radio click, e.g.:

- `KERMADEC SURVEY — EREBUS, you are cleared to dive.`
- `EREBUS — be advised, cetacean activity on the north ridge.`
- `EREBUS — we are reading your telemetry. Take your time.`

Expedition prose sample: *"The wreck lies on her starboard side, bow uphill as if still trying to climb out. Her name is gone. The telegraph is set to full ahead."*

## 10. Photographic UI

- Crop overlays: 16:9, 2.39:1, 4:5, 1:1.
- Exposure ±3 EV, focal 18–200 mm, aperture f/1.8–f/16, focus point (click), film grain toggle, LUT: `Natural`, `Kodak 2383`, `Cold Stock`, `Mono`.
- Histogram + rule-of-thirds toggle, horizon level indicator.
- Capture: render at 1.5×, 3-frame accumulation, save PNG named `abyssal_<biome>_<timestamp>.png`; small confirmation, no shutter sound (diegetic click from camera).
- Gallery: in-memory last 12 shots, viewable in pause; no server.

## 11. Copy voice

Sentences short. Instruments speak in nouns; narration speaks in observations. Never "Welcome, captain!" Never exclamation marks. Use lowercase labels, small caps for systems. The UI should feel like it was designed by the same people who built the boat.

## 12. Acceptance

- [ ] Title screen holds for 30 s without looking static (life, water, light).
- [ ] HUD legible at 1440×900 over bright and dark frames.
- [ ] Every screen reachable by keyboard.
- [ ] No UI element uses glassmorphism, gradients-as-decoration, or emoji.
- [ ] Audio runs 10 min without clicks/dropouts; context resumes after tab switch.
- [ ] Photo capture matches the graded frame.

# 01 — Art Direction

## 1. The image we are chasing

Not "video game underwater". The reference shelf is **natural-history documentary stills**: a Red Komodo on a dome port, available light, deep shadow, slow particles. Think *Blue Planet II* kelp sequences, *The Deep* (BBC), Gregory Colbert's water work, and the cockpit photography of a working ship. The frame should often be 70% water and negative space. Darkness is a material.

**Three words:** *cold, immense, inhabited.*

**Anti-references:** neon bioluminescent rave, turquoise game water, HUD-tastic arcade, plastic submarine, Instagram teal-orange.

---

## 2. Color script

| Depth / zone | Key light | Water color | Accent | Feeling |
|---|---|---|---|---|
| Surface dawn | 3200 K low sun, warm haze | #6E7F86 / graphite | sodium deck lamps | departures, dew, diesel |
| 0–25 m kelp | 5600 K shafts | #2E6B6B teal-green | kelp olive, fish silver | cathedral, optimism |
| 25–90 m reef | 6000 K diffuse | #1F5F72 blue-green | coral ochre, magenta | busy, alive |
| 90–220 m shelf edge | fading blue | #123A52 | wreck rust, silt | melancholy |
| 220–420 m abyss | no sun | #06131F | sub floodlight tungsten 3000 K, biolum cyan-green | isolation |
| 420 m vents | black | #03080D | ember orange, tubeworm crimson | primordial |

The art department rule: **warm light only from human objects** (lamps, gauges, filament bulbs) below 100 m. Everything natural is cold. This contrast is the signature.

---

## 3. Lighting

- **Above water:** single sun (directional), physical sky, exposure locked to EV 13 at dawn; ocean specular is the hero.
- **Below water:** sun converted to a directional "shaft" source with depth-dependent color and intensity; extinction coefficient per channel (red dies in the first 12 m). No ambient white light — a depth-graded hemispheric fill tinted by water color.
- **Caustics:** only in the top 45 m, projected along the refracted sun direction, intensity falls with depth and surface distance; blurred at depth. Never on the submarine interior.
- **Submarine:** 4 forward floodlights (narrow 18° + wide 45° pair) with warm-neutral 4200 K; red/green nav; amber strobe; white masthead; interior practicals 2400–3000 K. Volumetric cones only below 80 m and only when lights are on; additive planes with noise, no raymarch per light.
- **Interior:** baked AO/lightmap mood + real point lights only in the current compartment. Warm overheads in living spaces, cool fluorescent in control, hot work lamps in engine room, red night mode throughout.
- **Contrast philosophy:** let 30–40% of most exterior frames fall to near-black. Use the sub's lights as a moving pool of vision. In the interior, pools of light with dark gaps between fixtures — never uniform.

**Shadow strategy:** one 2048 sun shadow map above water only; underwater no real-time sun shadows (caustics carry the cue). Submarine self-shadowing approximated by baked AO, contact-shadow decals, and a blob shadow on the seabed. Interior shadows baked. Spotlights use cookie textures, no shadow maps. This is a deliberate 60 FPS decision.

---

## 4. Camera & lens language

- **Physical camera:** 36×20 mm sensor; 24 mm wide for exterior/underwater, 35 mm for chase, 28 mm for interior walk, 50 mm for detail/photo. FOV derived, not arbitrary.
- **Aperture feel:** deep focus by default (f/8-ish). Photo mode exposes f/1.8–f/11 with true bokeh (DOF pass).
- **Motion:** spring-damped chase with 0.35 s lag, subtle roll into turns, water-line bob; walk camera has 1.5 cm head bob, breathing sway; helm camera has hull vibration (amplitude tied to throttle/RPM) and a slow pitch with sea state.
- **Underwater housing feel:** very subtle barrel + chromatic edge in photo mode only; no constant GoPro fisheye.
- **Letterbox:** 2.39:1 bars in cinematic intro and photo mode, never during driving.
- **Shutter:** 180° motion blur only in photo mode and intro, never gameplay (cost + nausea).

---

## 5. Materials & surface truth

- **Hull:** satin anechoic tile rubber, roughness 0.72–0.88, base #14181B; tile grid visible only within 8 m via normal/roughness detail; rust weep at seams, vents, and waterline; biofouling green-brown only within 1.2 m of the waterline and on horizontal ledges. Paint chips reveal red oxide primer then steel.
- **Glass:** 45 mm viewport laminate, faint green edge, micro-scratches, condensation on interior when humidity high (interior only, subtle).
- **Brass/bronze:** tarnished, never polished except wear points (handrails, valve handles) — contact polish via roughness mask.
- **Interior:** painted steel with roller texture, chipped edges, diamond-plate floors worn to bare metal on traffic lines, wool blankets, worn leather, laminate tables, CRT phosphor, enamel gauges with yellowed faces, rope, grease.
- **Flora/fauna:** no cartoon saturation. Fish use physically plausible iridescence via thin-film approximation and scale normal detail; kelp translucency via backlit SSS approximation; coral uses vertex-color variation + cavity AO.
- **Decals are geometry or decal planes**, never screen-space overlays except UI.

**Texture philosophy:** 80% of surface detail comes from **triplanar procedural shaders** (tile grid, rust, scratches, panel seams) driven by world/object position with masks, plus a small number of high-quality tiling textures. This keeps VRAM low and avoids visible UV stretching.

---

## 6. Post-processing grade

Order: render (HDR, linear) → underwater volumetrics/god rays → bloom (Unreal, threshold 1.1, intensity 0.35) → exposure/AgX tone map → grade (lift/gamma/gain, slight cyan shadows, warm highlights) → vignette (0.18) → grain (0.025, animated, 24 fps stepped) → chromatic aberration (0.0006 at edges) → FXAA/SMAA → output sRGB.

- **No** heavy lens flares. One subtle veiling glare from the sun at surface.
- Underwater: depth-based desaturation and blue shift, plus a very slow refraction wobble (0.3 px) on the final image; disabled in interior.
- Above water: warmer grade, higher microcontrast, filmic highlight rolloff.
- Photo mode: optional LUT per biome, histogram, 16:9 / 2.39:1 / 4:5 crops.

---

## 7. UI & typography

- **Type:** bundled **Instrument Sans** (UI) + **Instrument Serif** (titles/expedition log) + tabular **JetBrains Mono** for numbers. All local woff2.
- **Palette:** bone #E8E3D8, ink #0B0E10, signal amber #D9A441, alarm red #B4432F, sonar green #7FB58A.
- **HUD:** corner-anchored, thin rules, lowercase labels with wide tracking, numbers in mono. Depth/speed/heading as restrained digital readouts, plus analog repeaters only in the interior.
- **Menus:** full-bleed live 3D background (the boat at dawn, slow orbit), type left-aligned, generous negative space, no cards or glassmorphism.
- **Interaction prompts:** verb-first ("Flood ballast", "Take the helm"), keycap in a thin outline.
- **Loading:** black, a single line of instrument text, percentage, then a slow fade. Never a spinner.

---

## 8. Sound direction (visual-adjacent)

Silence is designed. Underwater the bed is a low 28–40 Hz hull rumble, particulate hiss, occasional structural ticks. Sonar pings have a 6 s tail. Interior adds ventilation roar, gyro whine, relay clicks, cutlery, footsteps on steel. Music: none in gameplay; a single restrained ambient cue (cello/synth drone) on first descent and at the vent field.

---

## 9. Quality bar — visual acceptance

A frame passes if:
1. Water reads as a volume, not a plane: light falls off, particles have parallax, silhouettes soften with distance.
2. The submarine looks heavy: contact shadow, waterline grime, no floating.
3. The interior has at least three depth layers visible from any station and at least two light temperatures.
4. A viewer cannot identify a repeated asset within one screen (fish schools excepted).
5. Screenshot at 1440×900 could pass as a frame from a documentary, absent UI.

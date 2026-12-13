# 02 — World, Bathymetry & Ocean

## 1. Scale & coordinates

- **World:** 2,048 m × 2,048 m playable, centred at origin. Three.js Y-up; sea level `y = 0`; forward on the boat is +Z.
- **Vertical:** kelp shelf −18 to −42 m; reef plateau −28 to −65 m; shelf slope to −180 m; abyssal plain −280 to −360 m; Erebus Trench floor −640 m. Max operating depth 650 m.
- **World edge:** fog swallows it before the boundary. An invisible soft wall at r = 980 m plus a "return to survey area" subtitle. No visible map edge.
- **Fog:** exponential-squared underwater, extinction tuned per channel; visibility 55 m in kelp, 35 m on the plain, 18 m at the vents. Surface haze 4 km.
- **Streaming:** whole terrain is one 512² heightfield mesh (524k tris) in 8×8 chunks with 3 LOD rings; no runtime downloads.

## 2. Bathymetry design (not noise — landform)

A single heightfield generated offline into a 16-bit PNG + splat map, authored from hand-drawn control curves:

```
             N
   ┌───────────────────────────────┐
   │  KELP BAY        REEF TERRACE │
   │   (spawn)        coral gardens│
   │        \      /               │
   │         \    /  shelf edge    │
   │          \  /                 │
   │   WRECK  \/______             │
   │   (210m)  \      \            │
   │            \  ABYSSAL PLAIN   │
   │             \     (whale road)│
   │              \                │
   │          EREBUS TRENCH (640m) │
   │            vents at -420m     │
   └───────────────────────────────┘
```

- **Kelp Bay** (west, −18 to −35 m): protected bight, sandy floor, granite outcrops, dense *Macrocystis* forest, drop-off to the south.
- **Coral Terrace** (north-east, −26 to −60 m): fossil reef ridges, strong current, table/staghorn/brain corals, cleaning stations.
- **The Verglas wreck** (south-west shelf edge, −205 m): 112 m freighter, broken amidships, bow up-slope, stern down-slope, 28° list; silt drifts inside.
- **Abyssal Plain** (centre-south, −300 m): flat, featureless, manganese nodules, whale fall, tracks in sediment.
- **Erebus Vent Field** (south-east trench shoulder, −420 m): 14 active chimneys, black smoke, tube worms, shimmering heat haze (refraction billboards), bacterial mats.
- **Erebus Trench** (far south-east, −640 m): narrow canyon, near-black, bioluminescent walls, dumbo octopus, a single unexploded depth charge for melancholy.
- **Whale Road**: a current-swept ridge at −240 m where humpbacks pass on the expedition clock.

Landmark anchors (world XZ, metres): spawn (0, 0); kelp cathedral (−120, 90); reef gardens (210, −160); Verglas (−290, 330); vent field (420, 260); trench mouth (610, 520); whale road (−40, 480). Expedition log waypoints use these.

## 3. Ocean surface model

**Geometry:** camera-centred radial grid, 220 m radius, 256×256 (dense near, sparse far), plus a flat infinite ring to the fog. Skirt at the horizon is a separate cheap plane.

**Waves:** sum of 7 Gerstner waves (wavelength 84, 47, 26, 15, 8.2, 4.6, 2.4 m; steepness tuned to sea state 3) + 2 octaves of scrolling normal detail derived from a 512² tileable slope map. Analytic normals and Jacobian foam; foam threshold raised near hull and shoals. Sea state selectable (calm / swell / rough) in settings, default "dawn swell".

**Above-water shading:** Fresnel Schlick, GGX sun specular, sky reflection from a static procedural environment cube (captured once per sea state/time), subsurface term for wave crests, depth-based color ramp, distance haze to sky. Whitecaps via Jacobian + noise mask. Hull interaction: a radial wake field (render target 512² trailing the boat) drives foam density, normal perturbation and a Kelvin-arm displacement — this is the single most important realism cue when surfaced.

**Below-water interface (looking up):** this must be excellent.
- Snell's window: refracted sky visible inside a cone of half-angle 48.6°, distorted by the same wave normal, with total internal reflection outside — mirror of the underwater scene tinted by water color.
- TIR region shows a reflected, fogged copy of the scene (use the previous frame's blurred scene color, distorted); fresnel blend at the rim.
- Meniscus darkening at grazing angles; surface underside glows with sun transmission near the window.
- Rain rings, hull wake overhead, and bioluminescent sparkle at night.

**Reflections:** above water use the static sky env + screen-space reflection pass at half-res for the hull and rocks (limited to the surface only); below water no planar reflections. Cost capped at 1.2 ms.

## 4. Underwater optics

Single-scattering approximation, per-channel extinction: `sigma = (0.42, 0.09, 0.055)` per metre in the top 40 m (red absorbed fastest), easing to `(0.18, 0.075, 0.06)` in clear deep water. Scattering color shifts from #2E6B6B at surface to #06131F at 300 m.

Depth fog implemented per-material for terrain/life (so silhouettes fade correctly) **and** as a fullscreen pass for particles/haze, both using the same function `waterFog(worldPos, cameraPos)` so everything agrees.

- **Caustics:** animated 3-octave Voronoi/ridged noise projected from the refracted sun direction; intensity `exp(-depth/28)`; only on upward-facing surfaces; also projected on the hull and fish (cheap world-space lookup in their shaders). Optional in Balanced.
- **God rays:** screen-space radial blur from the sun's screen position when above 15° and camera looking up, masked by depth and occlusion; 12 taps at half res. Plus 6 fake volumetric shafts as additive geometry in kelp bay for the hero shot.
- **Marine snow:** 24k GPU points in a camera-following box (40×24×40 m), additive, depth-faded, drifting with slow noise; denser at depth; a smaller 4k near-hull set for parallax.
- **Suspended silt:** 3 large, slow-moving noise billboards near the seabed at the wreck and vents.
- **Bubbles:** 3 pooled systems — propeller cavitation (400), ballast blow (1,200), ambient vents (300) — camera-facing soft particles with refraction-ish distortion only for the blow system.
- **Heat shimmer:** refraction-only billboards over the vent field (screen-space UV offset).

## 5. Sky, weather, time

- Physical-ish sky: Rayleigh + Mie, sun disc with limb darkening, cirrus layer (2D noise) , horizon haze. Time of day fixed at **05:52** for the expedition (dawn), with a hidden debug slider.
- Surface weather: 4 m swell, 9 kn wind from the north-west, light chop. Optional "storm" preset (not default) for QA.
- Above/below transition: camera crossing `y=0` snaps neither fog nor exposure; a 0.4 s blend of grade and audio low-pass. Hull at surface sits 4.1 m draft, deck awash in swell.

## 6. Seabed material & scattering

Terrain uses triplanar blends of 4 materials: fine sand (ripple normals), silt (soft, high roughness), rock (fractured, lichen-like manganese), and coral rubble. Splat map from slope + depth + noise, with a 30 cm detail layer at close range and macro variation at 20 m. Caustics on top, per-pixel. Silt reacts to sub: a proximity "dust lift" decal when within 6 m of the floor at speed.

Scatter placement is deterministic from a seeded hash so screenshots are reproducible. Density masks: slope < 35° for kelp holdfasts, rock for corals, vent proximity for tube worms, etc.

## 7. Ambient particles & events

- **Whale fall** at (−70, 300, −286): a 14 m carcass, hagfish, crabs, bacterial mat. Static hero prop with slow life.
- **Snowstorm** of krill at night in the trench (animated point cloud, 6k).
- **Bioluminescent wake:** when the boat passes through a plankton bloom zone, the wake and hull edges emit cyan-green sparks for 20 s. Triggered by zone + speed.
- **Distant sonar contacts:** 3 whale contacts and 1 uncharted contact on the sonar for narrative texture; they move on rails.

## 8. World landmarks checklist

- [ ] Kelp holdfast clusters + 30 m canopy + sun shafts + sea otter
- [ ] Coral terrace ridges + cleaning station + turtle + schooling fish
- [ ] Verglas wreck (bow, stern, bridge, cargo hold, telegraph, silt)
- [ ] Abyssal plain + nodule field + whale fall + humpback pass
- [ ] Vent field + chimneys + smoke + tube worms + shimmer
- [ ] Trench + bioluminescent walls + anglerfish + depth charge
- [ ] Surface dawn + wake + distant coastline silhouette + buoy

## 9. Non-goals

No dynamic weather system beyond presets, no land gameplay, no multiplayer, no procedural infinite ocean. Density over size: 2 km done brilliantly beats 20 km of mush.

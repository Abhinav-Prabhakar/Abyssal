# 06 — Flora, Fauna & Ambient Life

## 1. Principles

1. **Density where it counts.** One spectacular kelp cathedral and one reef ridge beat uniform scatter. Empty water is a compositional tool.
2. **Motion sells life.** Everything alive moves with layered frequencies; nothing bobs on a single sine.
3. **Silhouette first.** Each creature must read at 20 m in 30% visibility fog; detail is for the close pass.
4. **GPU-first.** Fish, kelp and plankton animate in vertex shaders. CPU touches only a handful of hero creatures and the camera-nearest swarm centroids.
5. **No repeats in frame.** Instance variation in scale, hue, pose, and swim phase from a seeded hash.

## 2. Species roster

### Fish & cephalopods
| Species | Size | Behaviour | Count | Technique |
|---|---|---|---|---|
| Pacific sardine | 18 cm | 5 schools, tight, silver | 1,800 | InstancedMesh + vertex swim, sphere flock bounds |
| Yellowtail | 60 cm | loose school over reef | 120 | instanced |
| Giant sea bass | 2.2 m | 3 solitary, slow | 3 | skinned hero |
| Leopard shark | 1.8 m | 2 patrolling reef | 2 | skinned |
| Manta ray | 4.5 m | 1 gliding circuit | 1 | skinned, wing flex |
| Green sea turtle | 1.1 m | 1 grazing + 1 swimming | 2 | skinned |
| Giant Pacific octopus | 3 m span | 1 in wreck hold, 1 reef den | 2 | skinned idle + suckers |
| Moon jellyfish | 25 cm | 60 drifting, translucent | 60 | instanced shader pulse |
| Humboldt squid | 1.4 m | 12 in the deep, flashing | 12 | instanced + shader chromatophore |
| Lanternfish | 9 cm | 400 in trench, biolum | 400 | GPU points with sprites |
| Anglerfish | 45 cm | 2 in trench | 2 | skinned lure light |
| Dumbo octopus | 35 cm | 1 trench, ear-flap swim | 1 | skinned |
| Snow crab | 30 cm | 30 on whale fall | 30 | instanced scuttle shader |
| Hagfish | 60 cm | 20 knotting on carcass | 20 | instanced ribbon animation |
| Cleaner shrimp | 4 cm | 40 at cleaning station | 40 | instanced |
| Nudibranch | 5 cm | 24 on coral | 24 | instanced |
| Krill swarm | 1 cm | 6,000 points at night | 6000 | points, additive |

### Marine mammals
| Species | Size | Behaviour | Count |
|---|---|---|---|
| Humpback whale | 14 m | pod of 3, slow circuit over whale road; one close pass; song | 3 |
| Harbour seal | 1.7 m | 2 in kelp, curious approach | 2 |
| Sea otter | 1.2 m | 1 floating in kelp, grooming | 1 |

Whales are procedural skinned meshes (Blender-built, 12-bone spine + flukes + flippers) with a spline path; one scripted close pass near the Kelp Cathedral at expedition time 6 min. Their song is synthesized and spatial.

### Flora & benthic
| Species | Height | Count | Technique |
|---|---|---|---|
| Giant kelp (Macrocystis) | 28 m | 220 stalks, 6 fronds each | instanced blade ribbons, vertex sway |
| Bull kelp | 12 m | 140 | instanced |
| Eelgrass | 0.8 m | 4,000 patches | instanced cross-quads |
| Brain coral | 1.2 m | 70 | instanced + vertex AO |
| Staghorn coral | 1.8 m | 90 | instanced branching |
| Table coral | 2.4 m | 45 | instanced |
| Sea fan | 1.6 m | 80 | ribbon shader |
| Tube sponge | 1 m | 120 | instanced cylinders |
| Anemone | 25 cm | 300 | instanced shader tentacles (vertex) |
| Hydrothermal tube worm | 2.2 m | 900 at vents | instanced tubes + plume |
| Vent chimney | 3–9 m | 14 | sculpted meshes, 4 variants |
| Deep-sea coral | 1.4 m | 60 on trench walls | instanced |
| Kelp holdfast rock | 2–5 m | 60 | instanced rocks |

### Ambient
- **Marine snow:** 24,000 points, camera-local box, slow fall + turbulence.
- **Plankton bloom:** 8 zones; bioluminescent sparks when disturbed (wake, floodlight, hand).
- **Bubbles:** propeller, ballast, vents, diver? no divers.
- **Silt:** 3 turbulent billboard layers near the wreck and floor.

## 3. Animation architecture

**Kelp:** each blade is a vertical ribbon (8 segments × 2 verts). Vertex shader: base anchored, sway = sum of 2 sin waves (0.11 Hz, 0.07 Hz) with height² weighting + per-instance phase + current direction. Translucency: backlight term from sun direction + view-dependent olive-gold. Shadow disabled; AO baked into vertex colour.

**Fish (instanced):** each instance has position, heading, speed, phase, scale. Vertex shader bends the body sinusoidally along local Z (amplitude ∝ distance from head), tail beat frequency from speed. CPU updates only school centroid + 6 boids neighbours per instance every 3rd frame for 1,800 fish — or fully GPU path-following for sardines (3D Lissajous around moving centroid). Normals recomputed analytically in shader. Silver iridescence: thin-film term modulated by normal/view.

**Hero creatures:** glTF skeletal animations (idle, swim, turn), AnimationMixer capped at 4 active hero rigs at once; LOD to static pose beyond 45 m.

**Jellyfish:** bell pulse in vertex shader (scale xz ∝ sin), tentacles as trailing ribbons with lag, additive translucency + fresnel; 60 instances in 2 draw calls.

**Whale:** 14 m, procedural spine bones following a spline with phase offset; fluke beat 0.11 Hz; skin has barnacle decals and scars. Only one whale rig active at a time + 2 distant silhouette imposters.

**Squid:** chromatophore flashing via emissive pulse in shader, jet propulsion in short bursts (position steps), tentacle ribbons.

## 4. Placement rules

Deterministic seeded scatter on the terrain heightfield with masks:

- Kelp: slope < 25°, depth 12–38 m, rock substrate, density falls with distance from holdfast clusters; clear channels for navigation.
- Coral: slope 10–35°, depth 22–70 m, current-exposed ridges; species grouping by depth band; no overlap within 1.5 m.
- Vent worms: within 14 m of a chimney, density ∝ temperature mask.
- Fish schools: authored spawn anchors + patrol splines, not random.
- Hero creatures: hand-placed coordinates (wreck octopus, reef turtle, whale road).
- Keep a 6 m clear radius around the submarine spawn and the wreck's photogenic approach.

## 5. Budgets

| System | Draw calls | Tris | Update cost |
|---|---|---|---|
| Kelp (all) | 4 | 380k | 0 CPU (GPU sway) |
| Coral + rocks | 8 | 260k | 0 |
| Sardines | 1 | 36k (instanced 20 tri) | 0.2 ms GPU |
| Other fish instanced | 4 | 55k | 0.1 ms |
| Hero creatures | 8 | 120k | 0.4 ms CPU |
| Whales | 2 | 24k | 0.15 ms |
| Jellyfish | 2 | 18k | 0 |
| Particles (snow/bubbles) | 4 | points | 0.15 ms |
| Krill | 1 | points | 0 |
| **Total** | **~34** | **~920k** | **<1.1 ms** |

Density culling: life beyond 120 m is hidden; kelp beyond 220 m swapped to billboard cards; fish schools beyond 60 m reduce to half instances. All toggled by distance bands with hysteresis.

## 6. Lighting integration

- Every life shader shares `waterFog()` and caustics uniforms so nothing floats unnaturally.
- Fish get a cheap fresnel rim from the sun/sub lights; no per-fish lights.
- Sub floodlights tint nearby fish and particles via a world-space light pool texture (updated from the 2 active spots) — one RGBA 128² texture, no extra draw calls.
- Bioluminescence is the only saturated emissive allowed underwater; keep it cyan-green (#4FE0B0) with rare blue.

## 7. Close-pass moments (choreographed, not random)

1. **Departure:** a seal surfaces beside the boat at the buoy.
2. **Kelp dive:** a manta glides across the bow at 30 m while sun shafts break the canopy.
3. **Wreck:** the octopus leaves the hold as the floodlight sweeps the telegraph.
4. **Whale road:** the pod passes 15 m off the port bow; one whale rolls and shows a pectoral fin.
5. **Vent field:** tube worms retract in a wave as the lights approach; a crab crosses the chimney.
6. **Trench:** the anglerfish lure is the only light until the sub's floods find it.

Each moment is proximity-triggered once per session, skippable by driving away, and never blocks controls.

## 8. Scientific plausibility notes

Species are drawn from the Kermadec/Tasman region; giant kelp is pushed to the edge of plausibility but justified as a protected cool-water bight in fiction. Corals at 60 m are mesophotic species. Vent community is modelled on *Riftia* tubeworms and alvinellid mats. Nothing glowing lives above 120 m except jellyfish and dinoflagellates.

## 9. Acceptance

- [ ] Kelp canopy shot has 4 depth layers and visible sun shafts.
- [ ] A 400-fish school turns as one body without jitter.
- [ ] Whale close pass reads as 14 m and moves with weight.
- [ ] No fish intersects terrain or the hull.
- [ ] Bioluminescence only where the plan says.
- [ ] Life budget holds at ≤ 1.1 ms and 34 draw calls.

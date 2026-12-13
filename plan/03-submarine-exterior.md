# 03 — RV Erebus: Exterior

## 1. Vessel identity

**RV Erebus** — deep-ocean research submarine, diesel-electric, built 1998, refit 2021. Formerly a coastal patrol boat, now chartered to the Kermadec Survey. She should look **maintained but worked**: paint touched up in patches, anechoic tiles replaced in mismatched batches, brass worn at hand contact, rust weeping from every fastener. Not a luxury yacht, not a wreck.

| Spec | Value |
|---|---|
| Length overall | 64.0 m |
| Pressure hull | 58.0 m × 8.4 m Ø, HY-100, 42 mm |
| Beam (over planes) | 10.8 m |
| Height (keel to masthead) | 17.6 m |
| Draft surfaced | 4.1 m |
| Displacement | 1,860 t |
| Test depth | 650 m |
| Propulsion | 2 × 1.6 MW electric, single 7-blade skewback propeller, 4.6 m Ø, ducted ring guard |
| Speed | 6 kn surfaced, 14 kn submerged |
| Crew | 24 (12 berths on expedition rotation) |
| Endurance | 30 days |

**Silhouette priorities:** a clean teardrop pressure hull, a low streamlined sail set slightly forward of midships, retractable masts, bow sonar bulge, a visible ring guard around the propeller, and a research manipulator arm under the bow. The silhouette must read as *this specific boat* at 300 m in fog.

## 2. Coordinate & modelling conventions (critical)

- Blender: **forward = −Y**, up = +Z, starboard = +X. Origin at hull centre (mid-length), on the hull centreline.
- glTF export maps this to Three.js **forward = +Z**, up = +Y. All code assumes +Z forward.
- Units: metres, 1.0 scale. No applied transforms on export. Object origin at world origin for the hull assembly; propellers/planes/rudders have local pivots at their hinge.
- Named empties for runtime: `PIVOT_propeller`, `PIVOT_rudder`, `PIVOT_plane_port`, `PIVOT_plane_stbd`, `PIVOT_periscope`, `PIVOT_mast_radar`, `PIVOT_manipulator`, `SOCKET_floodlight_1..4`, `SOCKET_nav_port`, `SOCKET_nav_stbd`, `SOCKET_strobe`, `SOCKET_hatch_bridge`, `SOCKET_hatch_forward`, `SOCKET_docking`.

## 3. Hull loft

Built as a lofted surface from 22 cross-sections along Y (Blender), each an ellipse with superellipse exponent varying:

- Bow tip at y = −32: rounded elliptical nose, stem bar with sonar aperture.
- Bow shoulder y = −27..−20: full round, widening to 4.2 m radius; sonar bulge (a 3.1 m diameter blister) under the forefoot at y = −25, z = −1.6.
- Parallel midbody y = −18..+16: radius 4.2, slight flattening at keel; two knuckle lines for plating.
- Stern taper y = +16..+31: conical to 1.1 m radius at the shaft exit; stern planes mounted at +27.
- Keel: flat-ish 1.2 m wide sole from −14 to +18 with grounding skids and a redundant fathometer.
- Free-flooding superstructure: bow fairing, sail, aft engine casing, all with visible limber holes.

Mesh budget: LOD0 85k tris, LOD1 32k, LOD2 9k, LOD3 2.5k (imposter-like). Bevels on all openings; smooth shading with auto-smooth at 38°. Normal map supplies tile and weld detail; geometry supplies every hatch dog, cleat and handrail at LOD0.

**Sail:** from y = −12.5 to −4.5, 2.2 m wide at base tapering to 1.4 m, top at z = +6.4. Open bridge with coaming, windscreen (thick polycarbonate, scratched), two periscope wells, snorkel head, radar mast, whip antennas (thin cylinders, LOD-aware), jackstaff, bridge repeater console, grab rails, non-slip tread. Bridge drains. A small Perspex chart case with a paper chart inside (visible with flashlight).

**Anechoic tiles:** 50 cm square panels, staggered rows, 6 mm relief. Implemented as a tiling normal + roughness map masked by hull curvature and depth bands, with 11 hand-placed missing/bulged tile decals (planes) near hatches and the waterline. Never model 30,000 individual tiles.

## 4. External fittings inventory

Bow group: 4 torpedo door outlines (2 per side, dogged), bow plane roots (retracted), manipulator arm (6-function, stowed against hull), work lights (2× 1,200 lm), camera pod (small dome, red LED), sonar blister with transducer window (black polyurethane), cathodic protection anodes (zinc blocks, pitted), forward escape hatch (round, yellow handwheel), bollards, towing padeyes.

Midbody: sail with bridge, periscope(s), masts (radar, comms, ESM, snorkel), antennas, bridge hatch, deck hatches for torpedo loading and stores, life raft canisters (2, orange-grey, faded), lifting eyes, docking collar (black rubber ring, scuffed), handrails (stainless, polish wear), name board "EREBUS" in welded steel letters with chipped white paint, draft marks (rust-streaked numerals), bilge keel strips, viewports (5 along each side, 180 mm thick glass, green edge, brass dogs).

Stern: propeller in ring guard (7 skewed blades, bronze, leading-edge wear to bright metal, trailing edge cavitation erosion), rudder (spade, 3.2 m tall), stern planes with hydraulic actuators and visible hoses, shaft with stuffing box, shaft brake, cathodic anodes, emergency tow line in a canvas bag, stern light.

Underneath: keel skids, 6 ballast tank vent grilles, 4 flood ports, echo sounder transducers, sediment sampler rack, ROV garage rails, retractable landing legs? No — keep it a swimming boat.

## 5. Paint & wear logic (shader masks)

- **Base:** dark navy #171C21 anechoic rubber on the pressure hull; haze grey #6B7278 on the casing and sail; safety yellow #C79A2E on handwheels, lifting gear, escape hatches; black #0D0F11 on the sonar blister; bronze #6E5A3E propeller.
- **Rust:** 3 scales (speckle 2 mm, weep streaks 5–40 cm, bloom 10 cm) driven by triplanar noise + gravity streaks from fasteners, vents, and the waterline. Streak direction is world-down, not UV-down.
- **Waterline:** a 1.4 m band of algae/biofouling above and below the mean waterline, strongest on horizontal ledges; salt crystal speckle at the top edge.
- **Wear:** roughness reduction + slight metal exposure at hand-contact zones (hatch wheels, rails, ladder) authored as masks.
- **Patina:** anechoic tiles fade unevenly in patches (large-scale noise), replacement tiles slightly different tone (hash by tile cell).
- **No dirt noise overlay** — every mark has a physical cause and location.

## 6. Lighting fixtures (exterior)

| Fixture | Temp | Beam | Runtime |
|---|---|---|---|
| 2× wide flood | 4200 K | 45° | SpotLight no shadow + volumetric cone |
| 2× narrow flood | 4300 K | 18° | SpotLight no shadow |
| Down light under bow | 3800 K | 60° | PointLight, small |
| Port nav | red 620 nm | — | emissive + tiny point |
| Stbd nav | green 520 nm | — | emissive + tiny point |
| Masthead | white | — | emissive |
| Strobe | amber | — | emissive pulse 1 Hz |
| Work deck lamps | 3000 K | 120° | 2 PointLights |
| Interior spill through viewports | warm | — | emissive quads + baked glow decals |

Only **3 real lights** are active at once below water (2 spots + 1 point); the rest is emissive + volumetrics. Lens flare suppressed.

## 7. Blender generation plan

`art/scripts/build_exterior.py`, deterministic, no manual modelling needed:

1. Build hull loft from spline cross-sections; apply subdivision level 1 + bevel.
2. Boolean/inset all apertures (torpedo doors, viewports, hatches, vents). Clean normals.
3. Generate sail, planes, rudder, prop guard, propeller (twisted NACA sections along a skewed radial), masts, rails, ladders, cleats, anodes, lights.
4. Assign materials by slot with names matching the runtime table; add decal planes for name board, draft marks, missing tiles, warning stencils.
5. UV unwrap with Smart UV Project at 2 m/unit for the hull, 1 m/unit for fittings; pack 4 atlas pages (hull, fittings, sail/casing, props). Bake AO to vertex colours + 2 AO maps.
6. Export `.glb` (Draco off, WebP textures) + a JSON manifest with pivots, sockets, LOD names, tri counts.
7. Render 8 QA stills (bow 3/4, stern 3/4, waterline, bridge, prop, underside, night lights, fog silhouette) with Cycles 64 spp to `art/renders/`.

**Materials exported as glTF PBR:** baseColor, metallic, roughness, normal, AO, emissive. Triplanar wear detail lives in the runtime shader (onBeforeCompile patch) keyed to object-space position, so it costs no texture memory and works on all LODs.

## 8. Runtime assembly

`src/sub/Submarine.ts` loads the GLB, splits by material, applies a custom hull material (triplanar tiles/rust/biofouling, caustics, waterline foam, fresnel), attaches pivots, sets LOD groups, registers light sockets, and exposes `setThrottle`, `setRudder`, `setPlanes`, `setBallast`, `setLights`. Propeller RPM = f(throttle, speed); cavitation particle rate = f(RPM, depth); shaft vibration audio follows.

## 9. Acceptance renders

- [ ] Bow 3/4 at dawn, surfaced: waterline grime, tile grid, wet dark band, nav lights.
- [ ] Stern detail: propeller wear, ring guard, hydraulic hoses, anodes.
- [ ] Fog silhouette at 120 m: reads instantly.
- [ ] Night, floodlights on, 40 m depth: light cones, particulate, hull falloff.
- [ ] Bridge close-up: scratched windscreen, chart case, worn paint, rigging tension.

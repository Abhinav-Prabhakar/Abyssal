# 08 — Asset Pipeline (Blender → Three.js)

## 1. Golden rules

1. **Everything procedural in Blender, committed outputs.** Scripts are the source of truth; `.blend` files are regenerable products, GLBs are build artefacts.
2. **Metres, applied transforms, +Y-up export.** Blender forward = −Y so glTF forwards = +Z. Verify after every export with the inspector.
3. **No procedural materials in glTF.** Bake or convert to image textures + scalar PBR; carry complex wear into runtime triplanar shaders.
4. **Bake once, reuse everywhere.** AO in vertex colours, one atlas per object family, tiling detail textures shared.
5. **LOD from day one.** Every model over 5k tris ships LOD0–LOD2; hero props may be LOD0-only under 8k.

## 2. Toolchain

- Blender 5.3 headless: `blender --background --python art/scripts/build_exterior.py`.
- Python: Blender's bundled Python + `numpy`; image generation via Blender's `bpy.data.images` (no Pillow dependency).
- glTF export: built-in `bpy.ops.export_scene.gltf(export_format='GLB', export_apply=True, export_yup=True, export_image_format='WEBP', export_texcoords=True, export_tangents=True)`.
- Post-process: `npx @gltf-transform/cli optimize input.glb output.glb --compress webp --texture-resize 2048 --simplify false` (prune/dedup only; geometry simplification done in Blender).
- Validation: a dev-only `?inspect=model` scene loads the GLB, shows tri count, materials, bounding box, pivot list, and renders turntables.

## 3. File naming

| Kind | Pattern | Example |
|---|---|---|
| Model | `sub_<part>_lod<n>.glb` | `sub_exterior_lod0.glb` |
| Texture | `<family>_<map>_<size>.webp` | `hull_base_2048.webp` |
| Material | `<family>_<finish>` | `hull_anechoic`, `brass_tarnished` |
| Pivot | `PIVOT_<name>` | `PIVOT_propeller` |
| Socket | `SOCKET_<name>` | `SOCKET_floodlight_port` |
| Decal | `decal_<purpose>_<id>` | `decal_missing_tile_03` |
| Render | `render_<view>_<date>.png` | `render_bow34_2026-12-12.png` |

## 4. Build scripts

```
art/scripts/
├── lib/
│   ├── mesh.py          # loft, superellipse, bevel, boolean helpers
│   ├── materials.py     # PBR material builders + node groups
│   ├── textures.py      # numpy tileable noise/ORM/WebP writers
│   ├── export.py        # GLB export + manifest + validation
│   └── render.py        # Cycles QA stills
├── build_exterior.py    # hull, sail, planes, propeller, fittings
├── build_interior.py    # decks, bulkheads, furniture, instruments, props
├── build_creatures.py   # whale, fish, turtle, manta, octopus, squid
├── build_benthic.py     # kelp, corals, rocks, vents, tube worms
├── build_textures.py    # tiling PBR maps
└── build_all.py         # orchestrator
```

Each build script accepts `--lod N`, `--preview` (no bakes), `--out path`. Builds must be idempotent and finish under 4 min on the M2 (preview under 45 s).

## 5. Exterior build detail

1. **Loft:** 22 sections × 64 radial segments; superellipse exponent per section. Apply subdivision 1, bevel openings at 1.5 cm, recalc normals.
2. **Openings:** torpedo doors (4), viewports (10), hatches (4), vents (14), sonar window, propeller aperture. Boolean with cleanup, then weld verts.
3. **Fittings:** sail (profile extrusion + bridge cut), masts (cylinders + pivots), planes (airfoil NACA 0018), rudder, ring guard (torus segment), propeller (7 blades from a skewed NACA section loft), rails (curve bevel), ladders, cleats, anodes, lights, manipulator (6 segment arm).
4. **UVs:** Smart UV Project, angle 66°, island margin 0.003. Four atlases: hull (2048), casing/sail (2048), fittings (2048), props (1024).
5. **Materials:** 9 slots — hull anechoic, haze-grey paint, safety yellow, black rubber, bronze, stainless, glass, emissive white, red oxide primer. Named exactly as runtime expects.
6. **AO bake:** Cycles, 64 samples, 0.05 m ray distance → 2048 AO map + vertex colour for interior props. Bake time target < 90 s.
7. **Decals:** geometry planes 1–2 mm off surface with alpha; name board, draft marks, stencils, missing tiles, rust streaks (only the largest 12; the rest shader-driven).
8. **Export:** LODs as separate GLBs + combined `sub_exterior.glb` with `LOD0/1/2` node groups. Include empties for pivots/sockets. Manifest JSON with measurement.

**Triangle targets:** LOD0 85k, LOD1 32k, LOD2 9k. Propeller LOD0 9k. LOD0 only for hero close-ups, LOD1 in chase, LOD2 beyond 60 m.

## 6. Interior build detail

- Shell: pressure hull interior with frames, stringers, deck plates, bulkheads with door openings, ladders, cable trays, pipes, ventilation.
- Furniture from a library of ~40 procedural prop functions: bunk, locker, console, chair, table, sink, stove, lathe, generator, battery cell, valve, gauge cluster, CRT, lamp, extinguisher.
- Hero items hand-modelled: helm wheel, engine order telegraph, periscope, chart table, sextant, mug, logbook, framed photo, captain's chair.
- Materials: 14 interior materials with 2048 atlas + 1024 detail maps; AO baked to vertex colour and a 1024 lightmap per major room.
- Modular but not obviously modular: alternating panel widths, non-repeating decals, props placed by hand at authored transform tables (JSON in the script).
- Export split by compartment (`interior_control.glb`, `interior_living.glb`, …) so runtime can load/portal without one giant file. Shared material atlas to keep draw calls low.
- Triangle target: 420k total interior, ≤ 160k per compartment; control room gets the most.

## 7. Creature builds

- Low-poly base + subdivision level 1, hand-authored bone chains (whale 16 bones, fish 6, turtle 12, octopus 24 for arms, squid 18).
- Swim animations authored procedurally by bone phase offsets in Blender, baked at 24 fps, looped 2–4 s. Export clips named `idle`, `swim`, `turn`.
- Fish LOD0 1,200 tris; sardine 180 tris; whale 12k; turtle 4k; octopus 6k.
- Vertex colours for countershading variation and fin tips; one 1024 texture atlas per creature family, shared with coral where possible.
- All creatures exported Y-up, forward +Z, origin at centre of mass.

## 8. Texture generation

`build_textures.py` writes tileable WebP maps with numpy + Blender image save:

| Map set | Size | Contents |
|---|---|---|
| `hull_tiles` | 2048 | albedo (rubber, tile grid, variation), normal (6 mm relief + weld), ORM (roughness/metal/AO) |
| `hull_paint` | 2048 | haze grey paint with roller texture, chips, primer |
| `interior_panel` | 2048 | enamel, rivets, scuffs, grime in crevices |
| `interior_floor` | 2048 | diamond plate wear path, rust, grime |
| `wood_teak` | 1024 | grain, wear |
| `fabric` | 1024 | wool weave, leather cracks (2 variants) |
| `terrain_detail` | 1024 ×3 | sand ripples, silt, rock, coral rubble (normal + albedo) |
| `gauge_atlas` | 2048 | 24 gauge faces + labels, CRT screens, warning placards |
| `paper_atlas` | 2048 | charts, logs, photos, labels |
| `foam_noise` | 512 | ocean foam / wake mask |
| `light_cookie` | 512 | spotlight cookie + volumetric noise |

Total ≤ 22 MB WebP. Manager resolution and anisotropic filtering per surface.

## 9. glTF conventions for runtime

- Scene root `Erebus`, child groups `LOD0/1/2`, `Fittings`, `Decals`.
- `userData` on nodes: `{ "pivot": "propeller", "axis": "z" }`, `{ "socket": "floodlight_port" }`.
- Materials carry `userData.runtime = "hull" | "glass" | "emissive" | "interior"` to map to custom shaders on load.
- Sockets exported as empties with names only; positions read at load into a registry.
- Collision proxies exported as a separate invisible mesh (`sub_collision.glb`) with simple boxes/capsules, never rendered.

## 10. QA checklist per asset

- [ ] Bounding box matches spec (±2 cm).
- [ ] Origin at defined point; no rogue transforms.
- [ ] Forward +Z in glTF, up +Y.
- [ ] Tri count within budget; no non-manifold openings visible.
- [ ] All materials map to runtime shader/material table.
- [ ] No texture larger than 2048; all WebP; no missing UVs.
- [ ] LODs aligned within 1 cm; no popping silhouette.
- [ ] Pivots rotate correctly in the inspector scene.
- [ ] Naming matches manifest.
- [ ] Renders reviewed against art direction.

## 11. Delivery

```
public/
├── models/
│   ├── sub_exterior_lod0.glb … lod2.glb
│   ├── sub_collision.glb
│   ├── interior_control.glb, interior_living.glb, interior_machinery.glb, interior_torpedo.glb, interior_aft.glb
│   ├── creatures/*.glb
│   └── benthic/*.glb
├── textures/*.webp
└── data/manifest.json
```

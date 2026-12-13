# 07 — Rendering & Performance Architecture

## 1. Hard budget (Apple M2, 8-core GPU, 8 GB unified, 1440×900 logical)

| Resource | Budget | Kill switch |
|---|---|---|
| Frame | 16.6 ms p95; 16.0 ms mean | Lower render scale |
| CPU frame | ≤ 5.5 ms | Simplify boids, shadow updates |
| GPU frame | ≤ 10.5 ms | Reduce post FX, scatter |
| Draw calls | ≤ 450 | Merge rooms, cull biomes |
| Triangles submitted | ≤ 2.8 M | LOD bias +0.3 |
| Texture memory | ≤ 650 MB | 1024 maps, WebP |
| JS heap | ≤ 450 MB | Model disposal |
| Initial download | ≤ 35 MB | Texture atlas + compression |

`QualityManager` measures a rolling 90-frame GPU timer (EXT_disjoint_timer_query_webgl2 when available, else frame-time proxy) and adjusts **render scale** first (0.65–1.5), then effect levels, then instance density. Hysteresis: step down after 45 bad frames, up after 240 good frames. Never oscillate visibly. A persistent `?quality=balanced|high|cinematic` override for QA.

## 2. Render pipeline

```
shadow (sun, above water only)
  ↓
opaque scene (terrain, sub exterior, life, interior if inside)
  ↓
transparent (water surface, kelp backfaces, jellyfish, particles, volumetrics)
  ↓
HDR half-float target
  ↓
underwater volumetrics & god rays (half-res, only submerged)
  ↓
SSR (surface only, half-res, optional)
  ↓
bloom (4-mip Unreal, threshold 1.1)
  ↓
tone map AgX + grade LUT + vignette + grain + CA
  ↓
FXAA (high/balanced) or SMAA (cinematic)
  ↓
canvas (sRGB)
```

No TAA (ghosting on water/snow is unacceptable at 60 FPS). FXAA at render scale ≥ 1.0 is adequate with the film grain masking edges. At 0.75 scale, enable a cheap 2-tap sharpen.

## 3. Scene organisation & culling

- **Zones:** world split into 7 biome zones + 5 interior compartments. Each zone has a `Group` with visibility controlled by camera position (radius + 80 m). Interior is a separate scene root, rendered only in walk/helm mode, with portals.
- **Portals (interior):** camera compartment + adjacent = visible. Closed bulkhead doors cut adjacency. This keeps interior draws near 100.
- **LOD groups:** `Mesh` with 3 children (LOD0/1/2), manual hysteresis switch, plus imposters for propellers at distance.
- **Instancing:** all kelp, coral, fish, bubbles, nodules are `InstancedMesh` or GPU points. Scatter is built once at load into typed arrays, uploaded as instance attributes.
- **Batching:** static interior merged per room by material (≤ 6 materials/room); hull fittings merged by material on export; terrain chunks 8×8.
- **Frustum culling:** default; large object bounding spheres slightly shrunk to avoid false positives.
- **Occlusion:** no GPU occlusion queries (latency); rely on portal zones, terrain silhouette culling for scatter (only render scatter within 150 m and in front hemisphere).
- **Far plane:** 1,500 m; fog kills visibility by 120 m underwater. Sky dome at 4,000 (depth test off).

## 4. Shader inventory & cost

| Shader | Where | Notes |
|---|---|---|
| `ocean.vert/frag` | surface | 7 Gerstner in vertex, analytic normals, sky env, foam, wake texture; ~120 ALU |
| `water-under.frag` | surface from below | Snell + TIR + previous frame scene color, cheap |
| `terrain.frag` | seabed | triplanar 4-way splat, caustics, depth fog, detail normal, macro variation |
| `hull.frag` | submarine | triplanar tiles/rust/biofouling, caustics, fresnel, light pool, no shadow receive below water |
| `interior-standard` | interior | MeshStandardMaterial patched with fog + baked AO; 0 shadow maps |
| `kelp.vert/frag` | kelp | vertex sway, backlight SSS, vertex AO, alpha-test fronds |
| `fish.vert/frag` | fish | body bend, thin-film, fog, caustics, light pool |
| `points.frag` | snow/bubbles/krill | soft circular sprite, depth fade, fog, additive/alpha |
| `godray.frag` | post | 12-tap radial blur, mask |
| `caustic` chunk | shared | 3-octave animated ridged noise, world XZ; included in terrain/hull/life |
| `volumetric-cone` | sub lights | additive cone mesh, noise scroll, depth-soft; no raymarch |

All shaders share a `common.glsl` with fog, caustics, tonemap helpers and noise. Uniforms are packed into shared structs updated once per frame.

## 5. Lighting budget

- 1 directional sun (shadows 2048, 30 m cascade around boat above water only).
- 1 hemispheric ambient (custom gradient, depth-tinted).
- 2 spot lights (floodlights) + 1 point (down light) below water; no shadows, cookie textures.
- 1 point light at the helm when in interior; 1 per adjacent compartment; interior lights toggled by room.
- Emissive materials carry the rest; bloom does the perceived lighting.
- Light pool texture (128²) updated from active sub lights, sampled by life shaders — sells illumination without per-light cost.

## 6. Post FX budget (per frame, 1440×900)

| Pass | Cost target |
|---|---|
| Bloom (4 mips) | 0.8 ms |
| God rays (half res) | 0.5 ms |
| SSR (surface only) | 0.7 ms |
| Volumetric cones | 0.2 ms |
| Grade + grain + CA + vignette | 0.35 ms |
| FXAA | 0.35 ms |
| **Total** | **~2.9 ms** |

Balanced tier drops SSR and god rays (fake shafts only), halves bloom mips. Battery tier drops bloom to 3 mips, no grain/CA, render scale 0.65.

## 7. Memory strategy (8 GB machine)

- Textures: hull atlas 2048² ×3 (base/normal/ORM) = ~36 MB compressed; interior atlas 2048² ×4 = 48 MB; terrain tiles 1024² ×2 = 8 MB; small prop atlases 8 × 512² = 8 MB. Target < 150 MB GPU textures.
- Geometry: exterior 4 LODs (85k+32k+9k+2.5k tris) ≈ 4 MB; interior merged ≈ 12 MB; creatures ≈ 6 MB; total < 40 MB.
- Avoid duplicating materials at runtime; one hull material instance, one per interior material.
- Dispose Blender-source `.blend` from runtime entirely; only GLB/WebP in `public/`.
- Loading: parse GLB with `GLTFLoader`, then `DRACOLoader` not used (we keep meshes small; Draco decode CPU spikes load). Use `gltf-transform` prune/dedup + WebP.
- No runtime cubemap re-renders; environment captured once per sea state.

## 8. Load sequence

1. HTML shell + fonts + CSS (< 20 KB) render instantly; black screen with instrument text.
2. Load `core.glb` (interior shell + submarine exterior, ~8 MB) with progress.
3. Load terrain heightmap + splat + small atlases (~4 MB).
4. Build scatter on the GPU in a worker? Terrain sampling needs heightfield; build in `requestIdleCallback` chunks with progress; freeze until done.
5. Compile shaders asynchronously (`renderer.compileAsync`) with a hidden warm-up frame; then fade in.
6. Audio context starts on first gesture; menu appears with the boat at dawn, slow orbit.

## 9. Frame loop order

```
input → fixed-step physics (accumulator, max 4 steps) → systems → camera → visibility/zone update
→ LOD/instance band update → uniforms → shadow update (if above water) → scene render → post → UI (DOM)
```

UI updates at 20 Hz except critical readouts (depth/speed) at 60. Sonar canvas at 20 Hz. No `innerHTML` per frame.

## 10. Worker offload (only where it pays)

- Terrain heightfield + scatter point generation in a Web Worker at load (transferable Float32Arrays).
- Heightfield collision queries on main thread (cheap).
- No rendering in workers; WebGL stays on main.

## 11. Profiling instrumentation

- `?stats` — on-screen fps graph, frame breakdown (CPU/GPU), draw calls, tris, texture memory, instance counts, quality scale.
- `performance.mark` around load stages; console table of timings.
- Automatic 10-second benchmark mode (`?bench`) that runs a scripted camera path and prints p50/p95 frame time for each zone. Run after every major merge.
- Budget checks as `console.assert` in dev only (draw calls, tris threshold) to catch regressions early.

## 12. Degradation ladder (automatic, in order)

1. Render scale 1.0 → 0.85 → 0.75 → 0.65.
2. Disable god rays, then SSR, then marine snow density /2.
3. Bloom mips 5 → 4 → 3.
4. Scatter distance 150 → 110 → 85 m.
5. Shadow map 2048 → 1536 → 1024 (above water only).
6. Fish instances per school ×0.6.
7. Disable volumetric light cones.
8. Resolution floor 0.65 (never lower; instead drop to 30 FPS? No — 60 is the target; if still slow, show a quality notice).

## 13. Photography mode budget

Photo mode pauses simulation and renders at up to 1.5× resolution with SMAA, DOF and a 3-frame accumulation (temporal supersampling) — allowed to take a few hundred ms per frame because the sim is paused. This is how screenshots get documentary quality without costing gameplay performance.

## 14. Acceptance

- [ ] 60 FPS at spawn, kelp, wreck, vent field, interior helm, interior mess (measured, p95).
- [ ] No frame > 33 ms during a full dive from surface to 420 m.
- [ ] No texture pop visible during descent.
- [ ] Draw calls under budget in all six zones.
- [ ] Loading < 8 s warm.
- [ ] No GC hitch > 8 ms during 60 s of driving.

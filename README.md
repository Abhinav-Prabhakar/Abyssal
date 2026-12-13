<p align="center">
  <img src="art/readme/hero.jpg" alt="RV Erebus on the surface at dawn" width="100%" />
</p>

<h1 align="center">ABYSSAL</h1>

<p align="center">
  <sub>R V &nbsp; E R E B U S &nbsp;·&nbsp; KERMADEC SURVEY &nbsp;·&nbsp; 05:52 LOCAL</sub>
</p>

<p align="center">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" />
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js_r187-000000?style=flat-square&logo=three.js&logoColor=white" />
  <img alt="WebGL2" src="https://img.shields.io/badge/WebGL_2-990000?style=flat-square&logo=webgl&logoColor=white" />
  <img alt="Blender" src="https://img.shields.io/badge/Blender_5.3-E87D0D?style=flat-square&logo=blender&logoColor=white" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite_8-646CFF?style=flat-square&logo=vite&logoColor=white" />
  <img alt="60 FPS" src="https://img.shields.io/badge/60_FPS-1f6f5c?style=flat-square" />
</p>

<p align="center">
  <a href="https://abhinav-prabhakar.github.io/Abyssal/"><img alt="Live demo" src="https://img.shields.io/badge/OPEN_THE_LIVE_DEMO-1f6f5c?style=flat-square" /></a>
</p>

<p align="center">
  <i>A hand-built submarine simulator in the browser. Sixty-four metres of riveted steel,<br/>
  five walkable compartments, and a design lab that tells you whether she floats.</i>
</p>

<br/>

| | |
|:--|:--|
| **Hull** | 64 m · 1,860 t · 650 m test depth |
| **Interior** | 5 compartments · 11 doors · 4 ladders · 26 stations |
| **Life** | ~12,000 creatures · 36 instanced batches |
| **World** | 250k-triangle seabed · 9 charted sites · one continuous dive |
| **Frame** | 60 FPS at 2560 × 1600 |

<br/>

## The boat

RV Erebus is not on rails. A fixed 120 Hz step integrates buoyancy, drag, thrust and
control-surface lag; the mesh follows the physics, never the other way round. She can
hover, settle, answer a rudder, hold a depth, and light the bottom with twin 32,000 cd
work lamps.

- Ballast flood and blow, dive planes, rudder, depth and heading autopilot
- 71k-triangle Blender exterior, LOD1/LOD2, seven animated pivots
- Propeller, rudder, planes, periscope, radar and manipulator all move
- Above water: one shadow cascade that follows the boat; below: no shadow maps at all

## The inside

Five compartments, four ladders, eleven doors, twenty-six stations. Walking is
hull-local — the camera inherits the boat's roll and pitch, so the horizon tilts under
your feet. Bulkheads are real, and the low ones crouch you automatically.

- Control room, living quarters, machinery space, torpedo room, aft tunnel
- 424k triangles of Blender-authored interior across five GLBs
- Door-adjacency streaming: only the current and adjacent compartments render
- Only the current compartment's practicals are lit — warm domes and chart lamps against cold steel, three point lights in the control room, never all eleven
- Stations for helm, dive, chart, periscope, wardroom, galley, engine and lower mess

## The water

Two oceans, one system. Above the surface, a seven-wave table, world-space detail
normals and a cool horizon band. Below, every lit material attenuates light per channel —
0.09 red, 0.03 green, 0.019 blue per metre — so red disappears first and the hull goes
blue before it goes black.

- Per-channel Beer–Lambert absorption shared by PBR, terrain, kelp and life shaders
- Caustics, sediment ripples, slope darkening and relief self-shadowing on the seabed
- Depth-faded key light, cold ambient, warm practicals, and no underwater shadow maps
- Soft volumetric shafts from the floodlights, faded by view angle and distance

## The world

Kelp Cathedral, Coral Terrace, The Verglas, the Erebus vent field, the abyssal plain.
About twelve thousand creatures in thirty-six instanced draws: humpbacks and leopard
sharks, a manta, green turtles, sardine schools, jellies, anglerfish, dumbo octopus,
crabs, tube worms and ancient coral.

<br/>

<table>
<tr>
<td width="50%">
  <img src="art/readme/interior.jpg" alt="The control room of RV Erebus" />
  <br/>
  <sub><b>Control room</b> — chart table, helm, dive console, periscope.</sub>
</td>
<td width="50%">
  <img src="art/readme/kelp.jpg" alt="RV Erebus descending through the Kelp Cathedral" />
  <br/>
  <sub><b>Kelp Cathedral</b> — the boat picks her way down a forested ridge.</sub>
</td>
</tr>
<tr>
<td width="50%">
  <img src="art/readme/reef.jpg" alt="RV Erebus over the Coral Terrace" />
  <br/>
  <sub><b>Coral Terrace</b> — table coral, sea fans and a school holding station.</sub>
</td>
<td width="50%">
  <img src="art/readme/floodlight.jpg" alt="Floodlight beams cutting through deep water" />
  <br/>
  <sub><b>Work lamps</b> — two shafts of light and a hull that disappears into the blue.</sub>
</td>
</tr>
</table>

<p align="center">
  <img src="art/readme/dawn.jpg" alt="Hull details at first light" width="100%" />
  <br/>
  <sub><b>First light</b> — rivets, limber holes and a hull built for pressure.</sub>
</p>

## The Yard

The second mode, behind `#/yard`: draw a boat, watch the hydrostatics move, and find out
whether she dives before you commit. Five hull families, four materials, and a doctor that
names the problem and hands you the fix.

- Live displacement, draft, CG/CB, submerged BG and surfaced GM on every edit
- Six panels: hull, mass budget, ballast, power, crew, water & mission
- 27-rule design doctor with one-click, undoable fixes and a "why" for each
- Scripted dive test at a fixed 20 Hz — flood, descend, hold, blow, surface
- Exploded technical view, SVG side elevation and a computed midship section
- A 1600 × 1000 share card and a link that carries the whole design

<p align="center">
  <img src="art/readme/yard.jpg" alt="The Yard design lab with the Kelp Skiff" width="100%" />
  <br/>
  <sub><b>The Yard</b> — Kelp Skiff, one tank short of neutral, with the doctor already talking.</sub>
</p>

<table>
<tr>
<td width="50%">
  <img src="art/readme/yard-exploded.jpg" alt="Exploded view of every component" />
  <br/>
  <sub><b>Exploded</b> — every part, its mass and its station.</sub>
</td>
<td width="50%">
  <img src="art/readme/yard-dive.jpg" alt="A completed 30 metre dive test" />
  <br/>
  <sub><b>Dive test</b> — 30 m, 20 minutes on station, home with reserve.</sub>
</td>
</tr>
</table>

<br/>

## Performance

Measured at **2560 × 1600** on an Apple M2 with 8 GB. The quality governor is allowed to
move the internal render scale between 0.6 and 1.0; it spends resolution to protect the
frame rate, never the other way round.

| Scene | FPS | Render scale | Draw calls | Triangles |
|:--|--:|--:|--:|--:|
| Surface, chase camera | 60.2 | 0.80 | 88 | 502k |
| Coral Terrace, floodlights on | 60.3 | 0.76 | 74 | 706k |
| Control room, walk mode | 60.5 | 0.76 | 72 | 655k |

- Adaptive render scale with a 60 FPS target, DPR cap and a 0.6 floor
- Instanced life: 36 draws for roughly 12,000 creatures and 591k triangles
- Compartment light culling: three point lights in the room you are in, no more
- 120 Hz fixed-step physics; one shadow cascade above water, none below
- Synthesised Web Audio for the engine, wash, sonar and every cue

## Run it

```bash
npm install
npm run dev
```

Open **http://127.0.0.1:5173**, then press **Enter** to begin. `#/yard` opens the design
lab; `#/yard/kelp` starts the 63 kg demo. `npm run build` writes the static site to `docs/`.

Requires Node 20+, a WebGL2 browser and a reasonably modern GPU.

## Controls

**Helm**

| Key | Action |
|:--|:--|
| `W` / `S` | Throttle up / down |
| `Shift` | Full ahead |
| `A` / `D` | Rudder |
| `↑` / `↓` | Dive planes |
| `C` | Flood ballast (hold) |
| `Space` | Blow ballast (hold) |
| `G` | Depth autopilot |
| `H` | Heading autopilot |
| `L` / `K` / `N` | Floodlights / interior lights / red night lighting |
| `Tab` | Chase / orbit camera |
| `I` | Enter the boat |
| `Esc` | Pause |

**On foot**

| Key | Action |
|:--|:--|
| `WASD` | Walk |
| `Shift` | Sprint |
| Mouse | Look |
| `E` | Doors, ladders, stations |
| `I` | Return to the helm |

## Under the hood

| Path | What lives there |
|:--|:--|
| `src/core` | Renderer, quality governor, input, shared uniforms |
| `src/world` | Sky, ocean, terrain, landmarks, lighting |
| `src/sub` | Authored exterior, pivots, 120 Hz physics |
| `src/interior` | Hull-local walking, doors, ladders, stations |
| `src/life` | Instanced fauna and flora |
| `src/design` | Design model, hull maths, mass, power, doctor, share codec |
| `src/yard` | Design-lab scene, drawings, dive test and interface |
| `src/fx` | Bloom, FXAA, underwater grade, film grain |
| `src/audio` | Synthesised beds and cues |
| `shaders/` | Hand-written GLSL |
| `art/` | Blender 5.3 headless builders, sources and renders |

The exterior and interior are generated by Python scripts in `art/` and exported as GLBs.
There are no asset packs, no third-party models and no game engine — Three.js, a lot of
GLSL, and a headless Blender build.

<br/>

<p align="center">
  <sub>Built by Abhinav Prabhakar · Three.js · Blender 5.3 · TypeScript · Web Audio</sub>
</p>

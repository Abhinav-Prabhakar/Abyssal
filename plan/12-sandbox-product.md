# 12 — Submarine Sandbox: Product & Experience

**Phase 2 of ABYSSAL.** A hobby/educational submarine design calculator with a living 3D stage, wrapped around the existing simulator. Not CAD. Not CFD. Not certification.

---

## 1. The problem

People are curious about submarines for the same reason they are curious about rockets: the tradeoffs are legible. A heavier boat dives. A bigger battery goes further. A longer hull is faster but harder to turn. A thicker shell goes deeper but costs mass. Today, exploring those tradeoffs means reading forum posts, opening a spreadsheet, or installing engineering software that assumes a degree and a licence.

There is no place to **shape a boat, see it float, run a dive, and understand why it behaved that way** in five minutes.

## 2. The promise

> **In 5 minutes, design a sub, understand why it floats/dives, run a scripted dive test, diagnose the limiting factor, and share a design card.**

The product is a **Kerbal-ish submarine design calculator**: friendly enough to play with, honest enough to teach something, and specific enough that the numbers change your decisions.

## 3. Positioning

| It is | It is not |
|---|---|
| A design sandbox with live hydrostatics | CAD |
| A scripted dive test with a diagnosis | CFD |
| Generic educational component classes | A catalogue of real, certified parts |
| A shareable design card and link | A cloud engineering workspace |
| A way to see *why* a design behaves | A pass/fail game with hidden maths |
| A five-minute loop | A 40-hour campaign |

The product should feel like a beautiful instrument, not a spreadsheet with a 3D viewer bolted on. The submarine is always on screen. The numbers explain the submarine. The interface gets out of the way.

## 4. The key insight

Users do not want a submarine. They want to **see the tradeoffs**.

- Mass against displaced water.
- Ballast against trim.
- Battery against endurance.
- Hull strength against depth.
- Length against drag and interior volume.
- Crew against life support and hotel load.
- Cost against every one of the above.

Every result must answer **why**. A number without a reason is decoration. The doctor, the mass bar, the righting-moment arrow and the dive test all exist to make the tradeoff visible, not to pronounce a verdict.

## 5. Audiences

| Audience | Job to be done | What they need |
|---|---|---|
| Curious hobbyist | “Can I make a submarine that dives to 100 m?” | Fast presets, plain-language doctor, satisfying 3D |
| Student / educator | “Show me why buoyancy and stability trade off.” | Visible formulas, repeatable tests, shareable designs |
| Worldbuilder / streamer | “Make a weird boat and show people.” | Livery, naming, exploded view, design card |
| Tinkerer | “Can I get 6 hours out of this hull?” | Component library, exact numbers, endurance breakdown |
| Phase 1 player | “I want to understand the Erebus.” | A bridge between the design lab and the playable boat |

The first three are the MVP. The tinkerer is served by the numbers. The Phase 1 player is served by the shared visual language and a future “take it for a dive” path.

## 6. The five-minute loop

The entire product is designed around one loop. Every screen should make the next step obvious.

| Minute | Step | What the user does | What the product proves |
|---|---|---|---|
| 0:00 | **Choose** | Picks a preset or a mission brief | There is a credible starting point |
| 0:45 | **Shape** | Drags length, diameter, taper; picks a material | The 3D boat changes immediately |
| 1:45 | **Balance** | Adds ballast, battery, crew; drags components | Mass, CG and CB are visible |
| 3:00 | **Read** | The doctor names the top three problems | The boat is diagnosable, not a black box |
| 3:45 | **Test** | Runs the scripted dive | The design behaves in time, not just on paper |
| 4:40 | **Share** | Names it, picks a livery, exports a card | The design is theirs and worth showing |

The loop is not a wizard. The user can jump to any tab at any time. The progress rail is a suggestion, not a lock.

## 7. Product modes

### 7.1 Design Lab (default)
A 3D design stage at dawn. The submarine floats on a calm shelf; the UI is attached to the edges of the screen. Tabs shape the design; the doctor watches; the mass bar and stability markers update live.

### 7.2 Dive Test
The same boat, now in a scripted vertical test. The camera follows the hull down a depth ruler. A time/depth ribbon shows flood, descent, hold, blow and ascent. The result names the limiting factor.

### 7.3 Exploded View
A technical exploded view of the whole boat: hull, pressure sphere, ballast, batteries, motor, prop, crew, payload and trim. Labels use leader lines, not boxes. Components can be clicked to jump to their tab.

### 7.4 Share Card
A 1600 × 1000 poster render with the design, score, three status badges, key specs, limiting factor and a link. This is the only full-screen overlay in the product, because the card is the deliverable.

### 7.5 Expedition (Phase 1)
The existing playable RV Erebus remains. The Design Lab is a sibling mode, not a replacement. A future bridge can let a validated design become a playable boat; that is explicitly post-MVP.

## 8. Product pillars

1. **The boat is the interface.** The 3D stage occupies the centre and most of the pixels. Panels live on the edges and never cover the subject.
2. **One surface, no boxes inside boxes.** Every panel is a single edge-attached sheet. Controls are rows separated by hairlines, not cards nested in cards.
3. **Explain the why.** Every computed number has a short reason, a formula label, and a fix when it is wrong.
4. **Test, don’t certify.** The dive test is a scripted educational experiment. It says “your pump is the bottleneck,” not “this is seaworthy.”
5. **Generous library, honest ranges.** Dozens of components, generic classes, realistic-ish specs, explicit assumptions.
6. **Make it yours.** Name, livery, hull number, decals, a card worth sharing.
7. **Five minutes to a result.** The first meaningful test should be reachable before the user has read a manual.

## 9. Success criteria

### Product
- A new user reaches a completed dive test in **under 5 minutes** without opening help.
- At least **70%** of first-session users apply one doctor fix and re-run the test.
- A shared card or link is produced by at least **25%** of completed designs.
- The doctor’s top issue matches the dive test’s limiting factor in **>80%** of failed tests.
- Users can explain one tradeoff in their own words after the test (“the pump was too slow,” “the battery was too high,” “the hull was too thin”).

### Technical
- 60 FPS at 2560 × 1600 on the phase 1 target machine (Apple M2, 8 GB).
- Design recompute under 4 ms; geometry rebuild under 8 ms; no visible slider lag.
- Share link round-trips every MVP design; card renders deterministically.
- No console errors; `npm run build` clean.
- Unit tests cover every formula with at least one known-value case and one invariant.

### Experience
- The submarine is visible during every design action except the share card.
- No nested card stacks, no modal settings, no spreadsheet grids.
- The doctor never shows more than three issues at once.
- The dive test always ends with a named limiting factor, not just a red cross.

## 10. MVP scope

### In
- Four hull forms — capsule, torpedo, boxy ROV, open frame — plus a custom tapered profile.
- Four generic material classes with thickness.
- One to three hard ballast tanks; empty/neutral/full states; pump/vent rates; emergency-blow option.
- Battery/fuel classes, motor, propeller, hotel load.
- Crew 0–6, life support approximation, payload.
- Water density (fresh/brackish/salt), target depth, hold time.
- Mass budget with draggable longitudinal positions and vertical mount heights.
- Live CG/CB, righting moment, trim, neutral window.
- Design doctor with top three issues and one-click fixes.
- Scripted dive test (flood, descend, hold, blow, ascend).
- 3D showroom, profile, section, exploded view, livery, name.
- Design card PNG + compressed share link.
- Local persistence, undo/redo.
- Three missions and four presets.
- Onboarding tour.

### Out (post-MVP)
- Free-swimming the designed boat in the expedition world.
- Full 6-DOF manoeuvring, roll, yaw, waves, currents.
- Thermal models, salinity gradients, compressibility.
- Real certified material/component data.
- Multi-user collaboration, accounts, cloud storage.
- CFD, FEA, buckling certification.
- A full mission editor.
- Mobile-first layout (responsive is supported; desktop is the design target).

## 11. Missions and presets

Missions turn numbers into a brief. A design is not “good” in the abstract; it is good **for a job**.

| Mission | Depth | Hold | Crew | Payload | Range | Budget | Water |
|---|--:|--:|--:|---|--:|--:|---|
| Kelp Survey | 30 m | 45 min | 1 | camera | 20 km | 60 kcr | Salt |
| Wreck Inspection | 120 m | 30 min | 2 | camera + sonar | 30 km | 180 kcr | Salt |
| Vent Sampling | 320 m | 20 min | 3 | sampler + sonar | 15 km | 320 kcr | Salt |

Starting presets:

| Preset | Hull | L × D | Crew | Depth | Character |
|---|---|--:|--:|--:|---|
| Kelp Skiff | Acrylic cylinder | 4.2 × 0.9 m | 1 | 30 m | Cheap, tender, cheerful |
| Reef Runner | Aluminum torpedo | 6.5 × 1.2 m | 2 | 80 m | The all-rounder |
| Abyss Crawler | Steel cylinder | 9.0 × 1.6 m | 3 | 300 m | Heavy, stable, slow |
| Frame AUV | Open-frame composite | 3.2 × 0.6 m | 0 | 150 m | No crew, all battery |

Each preset is a complete, testable design with a known limiting factor. The first preset should be intentionally imperfect so the doctor has something to say.

## 12. Definition of done (MVP)

A new user can:

1. Open the Design Lab from the main menu.
2. Pick a preset, rename it, and change its livery.
3. Shape the hull and see displacement, drag and strength update.
4. Add ballast, battery, crew and payload; see mass vs displacement and CG/CB.
5. Read a doctor issue with a plain-language “why” and apply its fix.
6. Run a scripted dive test and watch the boat descend, hold and surface.
7. See a pass/fail result and the limiting factor.
8. Export a card and copy a link that reopens the same design.
9. Refresh the page and find the design still there.
10. Do all of it at 60 FPS, with the boat visible, without opening a modal.

## 13. Risks

| Risk | Mitigation |
|---|---|
| “Calculator” becomes a spreadsheet | 3D-first layout; every panel has a visible consequence; numbers are large and few |
| “Realistic” becomes “fake engineering” | Generic classes, explicit assumptions, formula labels, an “educational estimate” disclaimer |
| Doctor nags | Top three only; severity ordering; fixes preview their tradeoff; no repeat issue after a fix |
| 3D stage becomes a CAD viewport | Dawn environment, livery, cinematic camera, safe-area framing; schematic mode is a mode, not the default |
| Scope explosion | Hard MVP cut; no free-swim, no CFD, no accounts; component library is data, not bespoke art |
| Share card diverges from the design | Card renders from the same resolved state; link encodes inputs, not derived values |
| Mobile destroys the layout | Desktop-first; responsive collapse rules; the 3D stage remains full-bleed on every size |

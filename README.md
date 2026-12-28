# CUE GOLF

A single-player and local multiplayer 3D billiards game. Read the table, plan a bank, curve around a bumper or jump the water. Hole out at the green flag in as few strokes as possible.

**Play locally on Chrome or ChromeOS.** Download [index.html](https://github.com/tbenitz/Bolf-Billiards-Golf/raw/refs/heads/main/index.html) and open it in Chrome. The production file contains the engine, fonts, models and game. The first table opens immediately. Use the three-line menu to change modes. No installation, account, server or network connection is needed for local play.

**GitHub Pages.** The repository root is a ready-to-serve static site. For branch deployment use `main` and `/ (root)`. There is no build step on the host. The game accepts shared links with a seed, rules, level, venue and hole count, for example `?seed=BREAK01&level=2&venue=0&holes=9&rules=1`.

![Opening hole at The Breakroom with two bumpers, a pond and the flagged pocket](assets/opening-table.jpg)

## Getting started

- Click or drag on the felt to aim. Set power with the slider. Strike with Space or the lime button.
- The dotted line is calculated by simulating a copy of the board. The small circle at the end shows where the preview stops. Look for a lime circle at the target.
- Water, open edges and unmarked pockets normally add one stroke. Water returns the ball to a safe spot near the bank. Other misses restore the previous legal position. Use Reset ball in the menu for a one-stroke reset.
- Play a round of 9 or 18 holes. Score is relative to par for completed holes. Click the scorecard by the scoreboard to see total strokes, results and standings.
- Strike through tokens to collect single-use abilities. Click a slot to arm or disarm it. A full bag offers a choice of items to replace. Classic removes all items.
- Start with the neighborhood bar and unlock the next career venue by finishing in the top three. Earn coins for career cues. All 30 cues play the same. Try every venue, cue and item in casual play.
- Local multiplayer is pass-and-play for 2–8 players. Each person plays the whole hole from the same initial table state. Opponents in career and events use the same simulation as the player.
- The weekly event uses a shared week-based seed. Competitions and standings are local. There is no server or real-money play.
- In the builder, click to place a part. Right-click to erase, or choose Erase on a touchscreen. A dashed route is shown only after simulation succeeds. Fill the remaining holes with generated layouts or build each one. Save by name in this browser, or export JSON to transfer a course.

| Input | Action |
| --- | --- |
| Click / drag | Aim on the table. Drag horizontally in cue and follow views |
| Left / right | Rotate aim. Hold Shift for a finer adjustment |
| Up / down | Change power. Shift adjusts by five points |
| Space / Enter | Strike |
| Q / S | Shot technique / spin |
| 1 / 2 / 3 | Arm an item |
| U | Mulligan when available |
| Tab | Scorecard and seed sharing |
| C | Cycle cameras or return from walk mode |
| Right drag / Shift + drag / wheel | Orbit / pan / zoom |
| WASD and drag | Walk and look around |
| H / Esc / F | Help / menu / fullscreen |

## Source and verification

Use Node 22 or later. The checked-in HTML can be used without Node.

```sh
npm ci
npm test
npm run build
```

To edit the model kit install [Bob](https://github.com/Bndrwe/bob), edit `assets/club.pipe`, run `npm run models` and rebuild. The generated GLB is included. Bob is optional when rebuilding the web bundle from the existing kit.

| File | Responsibility |
| --- | --- |
| `src/physics.js` | 180 Hz fixed-step motion, spin and friction, impacts, hazards, recovery, shot prediction |
| `src/course.js` | Seeded layouts, route checks, simulated solutions, AI shot planning, course import checks |
| `src/catalog.js` | Venue, ability and equipment catalogs, compound obstacle geometry |
| `src/match.js` | Scoring, turn order, event cuts, inventory, IndexedDB, career and history |
| `src/art.js`, `src/room.js`, `src/table.js`, `src/view.js` | Bob parts, procedural textures, instanced props, rendering, cameras |
| `src/editor.js`, `src/screens.js`, `src/ui.js` | Builder, game menus, settings and HUD |
| `src/main.js`, `src/audio.js` | Match control, input, replays, Web Audio and local music |
| `tests/` | Node test suite with 900 generated routes, collisions, recovery, competitive and local play |

## Design and limitations

- Five graphics presets and adaptive resolution are available. Balanced targets modest integrated graphics. WebGPU is preferred on supported hardware with WebGL 2 as a fallback. Add `?webgl` to a hosted URL to force the fallback.
- The 12 stylized venues share a modular 3D architecture. Only the active table uses full gameplay detail. Each room has nine physical table locations. Fly or walk between them. The other eight use simplified models. An 18-hole round revisits the room with new layouts on the second circuit.
- The renderer uses PBR, an analytic HDR light probe, contact shading, optional dynamic shadows and an optional peripheral blur. It approximates room lighting and reflections. It does not implement screen-space reflections, a photographic HDR scan, physically traced caustics or full volumetric lighting.
- The simulation uses spherical balls and capsule colliders with finite step sizes and speed limits. Ramps and raised surfaces use height profiles. Spin is approximate. Special shots and items intentionally bend the rules. Moving objects can shift during aiming. The guide previews a strike at the sampled time.
- Validation looks for a conservative clear route and replays shots through the physics engine. A valid trick-shot-only layout may be rejected. The included test samples cover five difficulty levels. Performance on individual Chromebook hardware varies.
- Progress, history and named courses are stored in IndexedDB in the current browser and origin. Moving the file or switching between Pages and a local file may use a separate save. Export scorecards as CSV and courses as JSON for portability. The packed model kit is embedded, so there is no separate asset download cache.
- Three.js and DM Sans are distributed under their respective licenses in [assets](assets/). Original game code, geometry recipes and synthesized sounds live in this repository.


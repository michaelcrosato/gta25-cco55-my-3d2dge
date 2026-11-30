# Engine analysis: my-3D2dge under Grand Theft Moto

This is the final analysis, written after the build. It replaces the preliminary one in `PLAN.md` section 18, which
was written from planning research. `README.md`, the built page's header and the Credits & About screen carry its
summary (`src/about.js`). It was written at the slice's end (M13) and brought up to date with the work after it
(HANDOFF's L1-L7): the three districts, planes and boats, the desktop wrapper and the DualSense by WebHID; and then
with the 52in1 phase (`PLAN-52IN1.md` U0-U7): the engine upgraded to v0.108.11, and the game made to follow 52in1's
three protocols (*The 52in1 phase*, below).

- **The engine:** my-3D2dge v0.108.11, commit `d033d37c4378b04a646356f2cbfd095ebd7c0994` (2026-11-20),
  <https://github.com/michaelcrosato/my-3d2dge>, MIT. It is vendored whole at `vendor/my-3d2dge/` (the 1,029 KB
  `engine/my-3d2dge.js`, the modules the game loads, its tools, docs and mocap), checked against its SHA by
  `tools/vendor-check.mjs` on every `npm test`, and changed only by the six patches in `vendor/my-3d2dge/PATCHES.md`.
  The game was built on v0.46.1 (`cfa866a`, 2026-10-15) and upgraded across 123 releases for 52in1 (*The 52in1 phase*,
  below).
- **What sits on it:** MOTOR (`src/motor/`, about 20,000 lines of JavaScript at U6's close, 19,000 before the 52in1
  phase), an open-city layer, and the game's content (`src/game/`, about 13,100 lines), which imports MOTOR's public
  API alone (`tools/boundary-check.mjs` enforces it); their words are in 150 `*.lines.json` files beside them.
  MOTOR reaches the engine through one global, `E`, and its game object.
- **How this was worked out:** a census of every `E.*` name MOTOR and the content use (counts below are call sites),
  the decisions that chose against a piece (`docs/DECISIONS.md`), and the patches.

## What we used

**The loop and the frame.** `E.Game` runs everything: its exact fixed step (1/120 s, every system steps on `dt`), its
scenes and `game.go` fades (title, play, the interior, attract, the Proving Ground's zones), the boot screen and the
`expand` resolution (`res: 'ps1'`: a 480 × 270 buffer at 1080p). Headless, the same game runs in `node:vm` and steps
with `game.advance`: every sim test, the mission bot, the campaign and the soaks run the real game without a browser.
That one property carried the whole verification plan. A second `E.Game`, never looped, runs one of the engine's own
starter kits (the shooter) in Club Chrome's arcade cabinet, stepped and drawn by the outer game (L4).

**Pixels.** The primitives everywhere MOTOR draws for itself: `E.px` (87 call sites), `E.mkCanvas` and `E.ctx2d`
(39), the colour helpers `E.shade`, `E.hex` and `E.tones` (34), `E.tex` textures (13), the pixel font `E.font` with
its title face (41), `E.ui` boxes (4), and `E.hash2`, `E.noise2` and `E.rng` for procedural detail (33): every car,
facade, sign, floor tile, HUD glyph and card is drawn with them at run time, with no image files.

**The world.** `E.TileMap` holds each district's buildings (Lowtown, Ironside and Glass Heights, one built at a time
across the bridges, D38) and the rooms of the four interiors (the bank, Club Chrome, the Power Station, the Velvet
Casino): walls, roofs, facades, materials and heights, `ray` and `sight` for lines of sight, and the solids street
furniture and the Loop's deck pillars are made of (GTM-PATCH 1 and 3 made it city-sized). `E.Backdrop` paints ISO's sky
by the hour; the props registry (`E.prop`, `E.PROPS`, `E.HEIGHTS`) supplies street furniture.

**Rendering.** The depth-sorted renderer (`r.queue`, `r.box`, `r.actor`) draws every body in ISO through MOTOR's
Stage; `E.View`'s `iso` view is ISO's projection and the model for the others. Canvas lighting (`game.lights`,
made affordable at city scale by GTM-PATCH 7) lights the night in ISO. The particles and `hitFx` give every hit its
spark.

**The engine's two perspective tricks, generalized.** The stress test's side scrolling with depth (its `proj`,
`rowDepth`, `floor7`, `face7`, `view7`, `wall7`, `pool7`, `depthCut`) became SIDE-SCROLL MODE 7, a view the player
switches to anywhere, outdoors and indoors (D4), with a level camera and a shifted lens so towers stand upright (D8);
the chase camera (L4) is the same lens let off its rail, behind the player at any heading. The shooter kit's one-point
lean became TOP-DOWN: GTA2's perspective, the camera climbing with speed.

**Characters.** `E.Humanoid`, subclassed for the crew, the crowd, the police, the gangs and the guards, in both its
styles (the classic rig kept as images for far crowds, D13), with `drawPortrait` on the phone and its weapons drawn
in the rig, sorted with the limbs: through the engine's weapon registry (`E.Humanoid.weapon`) since the upgrade, by
GTM-PATCH 8 before it (D14, D54). The mocap clips (19 call sites: driving, sitting, the phone, the pistol, getting up)
animate them. `E.Mover` walks, climbs and vaults every ped; `E.ACTIONS` and `E.Action` are getting in and out,
carjacks and takedowns (D15); `E.ik3` reaches for a door.

**Perception and AI.** `E.sees` (14 call sites), `E.hears` (4) and `E.Suspicion` (6) are how the police see a crime,
how a gang spots a hostile on its turf and how the guards and cameras indoors notice the player. `E.FlowField` walks
the guards' rounds inside the interiors.

**Combat.** `E.Bullets` as the one pool every gun fires into, `E.Attack` for melee hits and `E.Combo` for the fists'
and the bat's chains.

**Input, sound and saves.** The Input class under MOTOR's own per-context bindings: DualSense detection, the dead
zones, `rumble` (one call site: MOTOR's `Rumble` plays its five profiles through it) and `consumeAll`, with the raw
device state GTM-PATCH 4 adds (analog triggers, the active pad, the activity clock the attract mode's idle timer
reads). `ChipAudio`'s effects and presets for the SFX map (14 call sites), and its buses (`audio.bus`: upstream's own
since v0.86.0, GTM-PATCH 5 before the upgrade) for MOTOR's own sequencer, radio and engine voices, so the engine's
volume chain, which inside 52in1 multiplies by the player's Music and Sound effects, reaches every sound (D56).
`E.store` keeps the three save slots; `game.settings` holds the settings the 10-foot screens edit. The DualSense's
adaptive triggers and light bar go past the engine by WebHID (L7, D46), with its rumble the fallback, and inside
52in1 through the hub's own channel (D56).

**Languages.** AI Hub Languages v1 came with the upgrade (v0.90.0), and MOTOR uses it as it is: `E.t` turns every
line into the player's language (blanks filled, plural forms, numbers in its format) with the English as its fallback;
`E.lang` reads the page's `game-lines` block, picks the language (`?lang=`, the player's choice, the browser's, the
game's own), offers a choice (`offer()`, `choose()`) and makes the three test languages (`en-XA`, `zh-XC`, `ar-XB`); the
pixel font hands the letters it lacks to the device's font; and `E.lang.engineLines()` gives the engine's own 260
lines, which the build writes into the block with the game's. `tools/lines.mjs --check`, the engine's, runs on the page
in every `npm test`.

**Determinism and tools.** The engine's session recorder (`?record=1`) and `replay.mjs` prove a recorded drive replays
checksum for checksum (`tests/e2e/replay.mjs`). `check.mjs` (look lint, no external requests, frame times) runs on the
city and the bank in every `npm test`; `filmstrip.mjs` took the animation strips of M3-M6.

## What we built on top, because the engine has no such piece

These are MOTOR's, each with its tests (`docs/ARCHITECTURE.md` has the map):
- **vehicles:** a 2D rigid body with bicycle-model tyre forces for eight classes (cars, trucks, the tow truck, bikes,
  boats, helicopters, planes, the L), box models in a painter's order, damage, fire and a fleet that sleeps and
  wakes (D15, D16);
- **the city's floor and decks:** floor chunks baked per view on demand (D9), decks with space under them (the Loop's
  elevated avenue, the drawbridge);
- **the Stage** with its three projectors (ISO, TOP-DOWN, MODE 7), the view manager and its dissolve, Auto-rail, the
  cut-aways indoors and out;
- **the roads and their traffic, the crowd** on the sidewalks, the emergency services, the police by tier with the
  wanted level, the gangs with respect and turf;
- **the mission runtime and its DSL,** the mission bot that plays any mission from its hints, the bot campaign;
- **the 10-foot UI** on its own canvas layer (D2, D23), our own pause;
- **audio:** a look-ahead sequencer, a composer and six radio stations on the play clock (D24, D36);
- **the attract mode's Director,** the Proving Ground, photo mode and the dev tools;
- **the districts,** one built at a time behind a crossing's fade, with the player, the vehicle, the crew, the time,
  the weather and the stars carried over (D38);
- **the DualSense by WebHID** (its output report by USB and Bluetooth, the triggers' effects, the light bar) and the
  **desktop wrapper** (Electron, `desktop/`) round the unchanged page (D46);
- **a deterministic Math** installed before the engine loads, so a seed plays the same game in Node and in every
  browser, the engine's own movement included (D33; the browsers' transcendental functions differ in the last bit);
- for 52in1 (the engine carries none of these; `PLAN-52IN1.md` U2-U6):
  - **the session layer** (`src/motor/hub/session.js`): `HubSession` over the hub's client (`window.AIHub`, pasted
    into the page unmodified), and the `rounds` content kind (the game's parallel round, Rampage, is one); the game's
    session scene opens straight into a round on the round's seed, and its play scene holds the world until the hub's
    clock (D57);
  - **moments** (`src/motor/hub/moments.js`), a content kind: a stretch's own stage played as it is, set up from the
    hub's stream for it, on the moment's own clock, reported once; ten of them, each cleared by the mission bot on
    seeds 1-3 (D58);
  - **52in1's DualSense channel** behind the face of MOTOR's own WebHID driver (`src/motor/input/hub-dualsense.js`),
    so the same haptics drive either (D56), and **the hub's controller chord** in MOTOR's bindings, which read the pads
    raw where the engine's own rule doesn't reach (D55);
  - **lines** (`src/motor/text/lines.js`): every word a player reads an id with its English in a `*.lines.json`
    beside what shows it; the simulation holds ids and values (`{ line, vars }`), never text, and `str()` makes them
    text only where they are drawn or sent, through `E.t`, an empty, broken or missing translation showing the English
    (D59); the 10-foot UI laid out by the font's own measures, wrapping between words where a script has no spaces,
    and mirrored right to left (`src/motor/text/measure.js`, `wrap.js`).

## What we did not use, and why

| Piece | Why not |
|---|---|
| The agent edition | It lacks props, lighting, `E.Mover`, perception, the shell and sessions. |
| The 3D engine (three.js + Rapier) | It must be served, not opened from disk; it has its own world and physics, and it doesn't draw in the 2D pixel style. |
| `PlatformMap` and `Platformer` | The bank is a `TileMap`, so stealth, the AI and all three views work in it unchanged. |
| `TileMap.drawFloor` on the city | It bakes the whole map per view (about 13 M px at 160 × 160). MOTOR bakes chunks; `?floor=engine` keeps the engine's bake for a side-by-side check on small maps (D7, D9). |
| `E.Shell`, its minimap and the HTML standard menus | Fixed small CSS with no UI scale, no ✕ ○ □ △ in the canvas font: not readable at 10 feet (D2). The radar scrolls with the player; the shell's minimap fits the whole map. |
| The `topdown` view | Orthographic: no GTA2 lean. TOP-DOWN is the shooter kit's lean, generalized. |
| `E.Body`, `r.shape` and `r.sprite` for vehicles | A circle with no heading, 32 facing steps and cache churn. Cars need oriented boxes, tyres and a turn of any angle (D15). `E.Body`'s step still slides a knocked-down ped. |
| `FlowField` for vehicles | One target and no cell costs; the road graph routes cars. |
| `Bullets.hit` | It can't refuse a hit, and its hits are circles: MOTOR resolves hits against vehicles' boxes and the crew's cover. |
| `input.use()` at run time, the fixed d-pad moves | `use()` clears held buttons; MOTOR switches binding contexts (on foot, in a vehicle, the menus) without it. |
| `music()` for the radio | One slot, `setInterval`, always from step 0: a station must be where its clock says, and a score must duck it (D24). |
| GPU lighting | Optional and needs WebGPU; canvas lighting does ISO's night in every browser and every check (D11). |
| The glow mask | MOTOR draws its own glows for lamps, neon, head and tail lights (D11). |
| `E.ramp` | `E.tones` covered every palette. |
| `engine/modules/dualsense.js` | One piece for both of a DualSense's paths (WebHID on a page of its own, 52in1's channel inside it), its rows defined in `game.settings` for the engine's own Settings screen: the game already drives the pad by WebHID (L7) from its own settings, so MOTOR put 52in1's channel behind its own driver instead (D56). |
| The engine's Language menu | It comes with `E.Shell`'s titles and Settings (D23); MOTOR draws its own on the title and in SETTINGS, DISPLAY, over the same `E.lang.offer()` and `E.lang.choose()`. |

## The patches

Seven on v0.46.1, six on v0.108.11 (U1, D54): each marked `// GTM-PATCH(n)` in the engine, tested in
`tests/unit/engine-patches.test.mjs` (the retired two's replacements in `tests/unit/engine-upstream.test.mjs`), recorded
in `PATCHES.md` and `PATCHES.json` with the issue text to offer upstream:

| # | What | Why |
|---|---|---|
| 1 | `queueWalls`' window (upstream's `_seen`, on v0.108.11) reaches down by the tallest wall; walls culled by their own height; a cached block checked by its neighbours' drawn heights, not the map's version; a cut block's top (the `cutAt` hook retired: upstream's `map.isFront` is replaceable) | 25,600 cells scanned a frame at 160 × 160 on v0.46.1; towers popped in at the bottom edge; a player-relative cut-away |
| 2 | one wall-block cache for every view, bounded by pixels; blocks cropped to what they draw; a time-budgeted prebake | the cache grew without bound; fast cameras baked dozens of blocks in a frame |
| 3 | `solidsNear`, a bulk `addSolids`, a bucket grid for the solid queries | hundreds of solids checked by every body, query and drawing |
| 4 | `input.raw`: every key and pad, the active pad, an activity clock (never the host's PS, nor Create with Options: CAT-8) | analog triggers, a DualSense that isn't pad 0, the attract mode's idle timer, our own bindings |
| 5 (retired) | `audio.bus(name)`: upstream's own since v0.86.0, with a voice bus | MOTOR's own voices through the engine's volume, mute and ducking |
| 7 | `lights.res` and a table for the tint curve | Lowtown's night lighting cost 8.2 ms a frame |
| 8 (retired) | `o.weaponDraw(api)` on the Humanoid: upstream's `E.Humanoid.weapon(id, { draw })` since v0.89.0 | eleven weapons drawn in the rig, a gun behind the arm that holds it |
| 9 | the session recorder keeps the page's own storage keys only, and a replay removes just those | in 52in1 every game shares one storage: `clear()` would wipe the others' saves |

Patch 6 (a `floor: false` flag) was planned and never needed: the city never calls `drawFloor`.

## The 52in1 phase: the upgrade to v0.108.11, and the game on 52in1 (U0-U7)

**How (U1).** `tools/vendor-sync.mjs` took v0.108.11's files; the patches came across by a three-way merge
(`git merge-file --diff3`: the pristine v0.46.1 as the base, the patched v0.46.1 as ours, v0.108.11 as theirs), which
carried 12 of the 19 hunks clean and left 15 small conflicts, each settled by hand. The walls' region was rewritten on upstream's
own code rather than merged, since upstream had grown its own visible-window scan (`_seen`) there.

**What upstream now does for us.** Its `audio.bus` and `E.Humanoid.weapon` retired patches 5 and 8 (MOTOR registers
its weapons, `gtm-gun` and `gtm-sword`, with the built-in kinds' poses); its replaceable `map.isFront` retired patch
1's `cutAt` hook (MOTOR's `cutFirst`); its chunked floor bakes (v0.70.0) and its `_seen` window took over part of
the "one thing to change". Genre systems now live in modules loaded after the core: the arcade cabinet's shooter kit
needs `engine/modules/arcade.js` (`E.Arcade`), which the page and every headless loader now load. For 52in1 the engine
brings AI Hub Languages v1 (`E.t`, `E.lang`, the device-font fallback), the hub's settings and controller chords, and
a DualSense module that speaks through the hub.

**What the game took of it for 52in1 (U2-U6).** Languages v1 whole (*Languages*, above: every word of the game is a
line through `E.t`, the engine's 260 among them, and the line check in the gate); the volume chain that multiplies by
52in1's Music and Sound effects, which MOTOR's sounds reach through `audio.bus` (U3); `E.store`'s fallback to memory
where a frame blocks storage. Not taken: the DualSense module and the engine's Language menu (*What we did not use*);
and the hub's controller chord only as a rule, written again in MOTOR's bindings, since MOTOR reads the pads through
GTM-PATCH 4's raw state, which the engine's own held-back Create doesn't reach (D55).

**What MOTOR still adds** (*What we built on top*): the session layer and the `rounds` kind, the `moment` kind,
52in1's DualSense channel behind MOTOR's own driver, the hub's chord, and the lines' resolver with the layout by the
font and right to left; and the engine still needs GTM-PATCHes 1-3 and 7 for a city, 4 for MOTOR's own bindings and the attract mode (the raw pads and the activity
clock), and 9 for 52in1's shared storage.

**What it cost.** Three of 475 unit and sim tests failed on the first run, all for names that moved (the arcade's
module, `isFront`, a cache key with the light in it); none for the simulation: the cross-runtime hash and every sim
test held, and the perf gate passed in every district's every view (Lowtown's ISO at 10.29 ms against 10.4). One look
moved and was set back to the game's (the walls' light direction, `map.light`, which v0.57.0 made view-relative by
default); one default cost frames and was set back too (the x-ray's ring, `r.xrayOutline`: D54's amendment). The
phase's whole proof, `npm run test:full` on the PR's head: on `6a10e82`, 47 of its 48 steps passed, the bot campaign at 97.4% (PROGRESS; being fixed). The page grew from 3,131,886 bytes
(`main`'s, the build on the wall) to about 4.6 MB at U6's close (4.44 MiB as packaged): the engine by
about 300 KB (742 KB to 1,042 KB, patched), its arcade module 19 KB, the hub's client 17 KB, the `game-lines` block
about 520 KB, and the game's bundle about 630 KB (MOTOR's new layers, and the words it now imports from its lines
files); with the hub's translations: about 15.6 MiB with all 79 of its languages (2,674 lines, 72,053 characters of English, about 144 KB a language: `tools/lines-size.mjs`), inside the catalogue's 25 MiB (LNG-7).

**What the phase found in the engine** is feedback F8 (`docs/FEEDBACK-FOR-ENGINE.md`): the upgrade itself (F8.1), the
session recorder's `clear()` in shared storage (F8.2, GTM-PATCH 9), modules a vendored game must load (F8.3), defaults
that move the look or cost frames (F8.4, F8.5), the engine's own lines without notes (F8.6), the boot and failure
screens' words that are not lines (F8.7), the hub's chord for a game that reads the pads itself (F8.8), and the
DualSense module's one piece for both paths (F8.9).

## If I could change one thing about the engine

**Make the world scale: a chunked, streamed `TileMap`.**
- The floor baked per chunk and per view, on demand, with a least-recently-used bound.
- Walls found and drawn only within the visible window, in a cache bounded by memory.
- The solids and every query on them indexed by place.
- Layered cells, so a bridge, an elevated road or a tunnel has space under it.

**Why this one.** The build bears out what planning guessed. Four of the seven patches (1, 2, 3, 7) existed only
because the districts are cities and not levels, and they carried Ironside and Glass Heights unchanged. Upstream has
since taken two of the steps (floors baked per chunk, walls found within the view: v0.70.0 and after), and the four are
still needed on v0.108.11 for the rest. MOTOR's floor chunks and
its decks are the rest of the same gap, written outside the engine. And the frame time, inside its budgets only after
L3's work on the drawing (D35), is spent mostly on drawing a big world, not on simulating it: a step's update is about a
millisecond, against a budget of 1.5. Every other gap a GTA-style game met could be built on top in game code: vehicles,
the perspective views, the TV-scale UI, analog triggers, the radio, the DualSense's own report. This one sits inside the
engine and holds back every open-world game made with it: city sandboxes, overworlds, large towns.

**A close second:** promote the stress test's side scrolling with depth from page code to a view any game can switch
to. MOTOR had to lift it out of a demo page and make it general (a level camera, any heading, textured faces,
occlusion indoors), and it is the engine's most distinctive picture.

# GRAND THEFT MOTO

**ID `GrandTheftMoto-5S`** · *If it has a motor, it's yours.*

Grand Theft Moto is an original spiritual successor to *Grand Theft Auto 2* (PC), with *Grand Theft Auto V*-depth
systems, in the my-3D2dge 2D pixel style. It is one self-contained HTML file: no install, no network, no image or sound
files. Everything is drawn and played by code.

![The attract mode: the Joyride reel](docs/media/m11/attract-joyride.gif)

The city is three districts, a bridge apart: **Lowtown** (the docks, the neon and the brick), **Ironside** (the
foundry, the scrapyards and the power station) and **Glass Heights** (the hill, the Strip and the marina), each with
its gangs, missions and side content, opened one by one as the story goes on. It is seen four ways:
- **ISOMETRIC** (primary), with a camera that turns (a tap a quarter; held, a spin that settles on one of eight angles)
  and pulls out with speed;
- **TOP-DOWN**: GTA2's perspective lean, the camera climbing as you go faster and turning smoothly to any angle;
- **SIDE-SCROLL MODE 7**: the engine's side scrolling with depth, a rail camera that follows you sideways while the
  avenues recede into the distance, its rail turned smoothly to any angle;
- **CHASE**: a free-turning Mario Kart-style camera behind what you drive (or the way you walk), pulled in short of the
  walls.

Switch any time (R3); the simulation never notices which view you watch it in. There are cars, bikes and trucks to
take, a helicopter, two planes and four boats; the L to ride; four interiors (the First Lowtown Bank, Club Chrome, the
Ironside Power Station and the Velvet Casino), three heists in them; and an arcade cabinet in Club Chrome that plays
the engine's own shooter starter kit.

| ISO at night | MODE 7 in the rain | TOP-DOWN |
|---|---|---|
| ![Neon Mile at night in ISO](docs/media/shots/neon-night-iso.png) | ![MODE 7 at night in the rain](docs/media/m7/side7-sky-night-rain.png) | ![TOP-DOWN by the bank](docs/media/m7/top-lean-bank.png) |
| **The First Lowtown Bank** | **The HUD in a car** | **JOB DONE** |
| ![The bank's lobby](docs/media/m7/bank-lobby-iso.png) | ![The HUD, the radar and its GPS line](docs/media/m9/hud-car-gps-1080p.png) | ![A JOB DONE card](docs/media/m9/job-done-1080p.png) |
| **SkyCam, behind it in CHASE** | **CHROME RAIDERS in Club Chrome** | **Riding the L** |
| ![The SkyCam helicopter in the chase view](docs/media/l4/skycam-chase.png) | ![The arcade cabinet's bezel over the club](docs/media/l4/club-cabinet.png) | ![On the L in ISO](docs/media/l4/l-riding.png) |
| **Ironside: the Duster over the works** | **The Velvet Casino's floor** | **Glass Heights: the Villa Pool jump** |
| ![The Duster in the air, chase view](docs/media/x2/duster-air-chase.png) | ![The casino floor in ISO](docs/media/x6/casino-floor-iso.png) | ![A Zephyr over Villa Marisol's pool](docs/media/x7/villa-pool-jump-iso.png) |

## What's in it

- **Three protagonists**, switched between on the fly: Dex Moreno the courier and wheelman, Viv Okafor the
  ex-detective, Gus Pilchard the tow-truck philosopher, each with an ability of their own.
- **32 missions** for seven gangs: the prologue; the Chrome Saints, the Harbor Rats and the Lawn Gnomes in Lowtown;
  the Rust Monks and the Volt Boys in Ironside; the Velvet Syndicate and the Yacht Club in Glass Heights (the Saints
  uptown too); and three heists, each in three setups and a finale: the First Lowtown Bank (LOUD or QUIET), Blackout
  at the Power Station, House Edge at the Velvet Casino.
- **Side content:** nine jobs at three levels (Moto Courier, Vigilante, Firefighter, Paramedic, Tow Truck, SkyCam in
  the helicopter, L Courier on the train, Crop Duster in the Duster, Limo on the Heights' doors), four races (two
  street races, the Ironside Air Race, the Heights Regatta on the water), five MAYHEMs, a high score on Club Chrome's
  cabinet, 55 Moto Tokens, eleven stunt jumps, six properties to buy, the Kwik-Lux hold-ups, random events, shops and
  the respray.
- **A city that lives:** traffic on one-way streets, the Loop's elevated deck and the bridges between the districts,
  crowds on the sidewalks, the police by wanted level (up to a helicopter and roadblocks), ambulances and fire
  engines, seven gangs with respect, turf and turf wars, a drawbridge, boats on the water, weather and a day.
- **A controller-first 10-foot UI** for a DualSense on a TV (keyboard and mouse work too): the HUD, the phone, the
  map, the pause, every setting, rebinding per context.
- **Sound:** six radio stations composed at run time (synth-punk, boom-bap, synthwave, surf rock, lounge and a talk
  show), with DJs and ads, and a score that comes up under the action.
- **An attract mode** that plays the game by itself after ten idle seconds on the title (seven reels, the districts'
  among them), and leaves on any input.
- **The Proving Ground** (EXTRAS on the title): the handling ground, the traffic lab, the combat range, a wanted
  sandbox, the mission bench, a stress pad, the UI gallery and jukebox, photo mode (with its filters) and the dev tools
  (`?dev=1`).

## How to play

Open `dist/index.html` in a desktop browser (Chromium, Chrome or Edge play it best) and press any button. Plug in a
controller first if you have one.

- **Start:** NEW GAME. The prologue teaches the verbs: walk, get in, drive, deliver.
- **Jobs come from payphones:** a ringing payphone on a gang's turf, or the crew's at the Greasy Spoke. Walk into its
  marker to see the JOB card. The phone (D-pad up) has your contacts, texts, and the city's jobs.
- **Money** buys guns, a respray (loses the police), the properties (they pay a little each night) and the heists.
- **The districts open with the story:** Lowtown's heist opens the west bridge to Ironside, Ironside's the Loop
  Causeway to Glass Heights. Drive over (or walk); your car, crew, time and stars come with you.
- **Respect** with each gang rises with its jobs and falls with its rivals'. Hostile gangs go for you on their turf;
  friendly ones back you up.
- **Stars** come from crimes the police see. Lose them out of sight, or at the respray. A job never starts while you
  are wanted (nor a crew switch, nor a cab): lose the stars first.
- **The pause** (Options) has the map, your brief, the stats (the completion percentage), the settings and help.

## Controls

The defaults, in the Modern control scheme: the right stick turns the camera, and aims while L2 is held. SETTINGS,
CONTROLS, Control scheme switches to Original, the twin-stick layout the game was built with (the right stick aims, R3
held turns the camera). Every button can be rebound per context there too. The full list is in
[`docs/CONTROLS.md`](docs/CONTROLS.md).

| Action | DualSense | Keyboard and mouse |
|---|---|---|
| Move / steer | left stick | WASD |
| Aim | hold L2 (locks on), then the right stick | mouse (right button locks on) |
| Attack / fire | R2 | left button |
| Accelerate / brake and reverse | R2 / L2 (analog) | W / S |
| Get in, out, use | △ | E |
| Sprint / horn | ✕ / L3 | Shift / H |
| Jump, climb / handbrake | □ / R1 | Space |
| Reload / roll | ○ / L2 + □ | R / X |
| Drive-by | ○ | left button |
| Weapon wheel / nitro | L1 | Q / Shift |
| Change view | R3 (tap) | V |
| Turn the camera (flick: a quarter; hold: spin) | right stick | [ and ] |
| Phone | D-pad ↑ | T |
| Switch character | D-pad ↓ | Z |
| Radio | D-pad ← → (in a vehicle) | , and . |
| Map | touchpad | M or Tab |
| Photo mode | Create | B |
| Pause | Options | Esc |

A DualSense's adaptive triggers and light bar answer in Chrome and Edge (SETTINGS, CONTROLS, DualSense haptics, switched
on with a key or a click the first time, and the browser asks which device) and in the desktop app at once: R2 and L2
by the gun or the car in hand, the light bar the character's colour, red and blue under stars.

## On 52in1

Grand Theft Moto is on [52in1](https://52in1.com)'s wall as `gta25-index`. This build goes there as
`games/gta25-index-v2.html`, a new build of that game (it keeps its page, votes and plays), when the owner takes it in
(`PLAN-52IN1.md` U8). On 52in1 the page runs in a frame of the hub's page, at the window's whole size, and follows the
hub's three protocols: AI Hub Catalogue v1 (the wall's card for it comes from its `<head>`, written from
`src/about.js`'s `HUB`), AI Hub Session Protocol v1 and AI Hub Languages v1. Played alone there, it is the game as it
is from `dist/index.html`, in the language 52in1 names and with the player's 52in1 settings; on a page of its own there
is no session and no hub's settings, and it plays as it always has.

- **Sessions** (MOTOR's `src/motor/hub/`, the game's `src/game/rounds/`, `src/game/moments/` and
  `src/game/scenes/session.js`). One to four players, each on their own device and their own copy of the city, start
  together. The hub's card before a round says what to do and how; the page then opens straight into the round, with
  no title, attract mode, menu, onboarding or travel, sets the world from the round's seed (every copy builds the same
  city and deals the same job) and holds it still, the camera on the start, until the hub's clock reaches 0. The copies
  send each other nothing. Nothing is saved, photo mode and the dev menu are off, and the pause keeps its settings and
  help but not QUIT THE JOB or QUIT TO TITLE: the hub starts and ends rounds.
  - **Rampage** (`parallel`, the main mode, three minutes): one of the five MAYHEMs, dealt by the round's seed, played
    from its skull with its weapon against its own clock. The score is its count, which the hub's scoreboard shows
    about once a second (`RATS 12/24`); a player who finishes it sends their time too and ranks first, the quickest
    first. The results show the count and the seconds left.
  - **Moments** (`moments`, three to a round): ten short stretches of the game, each a `hub:moment` tag, from the three
    districts and with eight verbs: `zap-rats` (defeat, 20 s), `saints-cars` (hit, 40 s), `boom-gangs` (destroy, 25 s),
    `nail-scrappers` (shoot, 30 s), `flare-limos` (destroy, 35 s), `duster-rings` (fly, 30 s), `regatta-buoys` (steer,
    40 s), `air-gates` (race, 45 s), `purse-snatcher` (catch, 15 s) and `loop-lap` (race, 45 s). The hub deals three
    and loads the page afresh for each; it opens straight into that stretch, set up the same on every copy, with the
    moment's own clock on the HUD, and reports once whether the player cleared it.
  - At the hub's time-up the page reports at once; at its end the sound stops, the world stands still and nothing more
    is sent.
- **Languages** (AI Hub Languages v1, *Building*). Every word a player reads is a line in the page's `game-lines`
  block, which the build writes from the `*.lines.json` beside each module that shows its words, the arcade kit's file
  and the engine's own 260 lines; developer text is under `dev.` ids, which translation skips. Lines are drawn through
  the engine's `E.t`, so a translation that is missing, empty or broken shows the English and the game carries on. The
  language is `?lang=`'s (52in1 always names one), then the player's choice, the browser's, then English. The title's
  LANGUAGE row and SETTINGS, DISPLAY offer the page's languages once it has two or more and the address names none; a
  choice restarts the game in it. `?lang=en-XA`, `?lang=zh-XC` and `?lang=ar-XB` show the three test languages
  (accented and longer, Chinese characters, Arabic letters right to left). The hub translates a game as it comes in;
  this repository translates nothing.
- **The hub's settings** (`window.AIHubSettings`, there only inside 52in1). Its Music volume multiplies the radio and
  the score, and its Sound effects everything else, voices included, again whenever the player changes them; the master
  volume is the hub's own. A DualSense's light bar and adaptive triggers go through `AIHubSettings.dualsense`, each only
  while the player allows it there; the rumble goes by the Gamepad API, which the hub scales; the page never opens a
  controller itself there (on its own page, WebHID as before). PS, and Create + Options held together, are the hub's.
- **The package.** `node tools/package.mjs --out <dir> --model "<the model's name>" --effort <level>` makes what the
  hub takes in, outside the repository (it is never committed): `games/gta25-index-v2.html`, this page with `hub:model`
  and `hub:effort` stamped in (no file here carries them: D3), and `covers/gta25-index/0.jpg` to `2.jpg`, 1920 × 1440
  baseline JPEGs at quality 90 (the title; ISO at night on Neon Mile, at the wheel; MODE 7 by day in Glass Heights, at
  the wheel by the Yacht Club). It then runs 52in1's checker on the package, compared with the wall (`--offline`
  without it), and 52in1's harness on the packaged page, prints the slug, the sizes and the verdicts, and fails on any
  problem. `npm test` runs the same checker on `dist/index.html`, the engine's check of the `game-lines` block and the
  hub's harness (parallel and moments at 1 and 2 players on a poor network, and with the host leaving);
  `npm run test:full` adds 3 and 4 players and every moment once.

## Source Information

| Item | Value |
|---|---|
| **Initial Date** | 2026-10-17 (UTC): the first prompt of the planning session. The repository was created on 2026-10-16 at 19:29 UTC-7. |
| **SOURCE** | *Grand Theft Auto 2* (PC, 1999; DMA Design / Rockstar Games), with depth, features and gameplay drawn from *Grand Theft Auto V* (2013; Rockstar North). In the my-3D2dge 2D pixel style, with the views isometric (primary), top-down (secondary), and the engine's side scrolling with depth (Mode 7). |
| **GAME ENGINE** | **my-3D2dge v0.108.11**, commit `d033d37` (`d033d37c4378b04a646356f2cbfd095ebd7c0994`, 2026-11-20), <https://github.com/michaelcrosato/my-3d2dge> (MIT). It is vendored at `vendor/my-3d2dge/` and extended by MOTOR (`src/motor/`). The game was built on v0.46.1 (`cfa866a`, 2026-10-15) and upgraded for 52in1 (`PLAN-52IN1.md` U1, D54). |
| **Environment** | Claude Code (2.1.302 when the run began, 2.1.309 at the slice's end, 2.1.311 at L1-L8's, 2.1.332 at the 52in1 phase's U6) in Anthropic's managed cloud environment: claude.ai/code remote sessions, started from the Claude desktop app. Linux: Ubuntu 24.04.5 LTS, x86_64. Node.js 22.22.0 (22.23.5 in the 52in1 phase). Headless Chromium (Playwright 1.56.1) for the tests: 141 (build 1194) for the slice, the container's 153 (build 1243) from L1 on (D32), its 158 in the 52in1 phase, driven by the same pin through `CHROMIUM_PATH` (D52). Electron 44.11.6 (44.7.0 until the 52in1 phase took the security release) for the desktop wrapper, run and packed by CI (D46), and in the 52in1 phase run in the container too. The game targets desktop browsers and runs from one HTML file, on its own page and on 52in1. |
| **Model and Effort Level** | AI lab: **Anthropic**. Effort: **max**, for the planning and for every implementation session of the slice (M0-M13), with `ultracode` for the fan-outs; **xhigh** for the run after it (L1-L8, one session), confirmed from that session's metadata; **xhigh** for the 52in1 phase (U0-U7, one session; its plan written at max), with `ultracode` for its fan-outs. The exact model is given in each session's chat report, and for 52in1 stamped into the package's `hub:model` alone (`tools/package.mjs`): this environment keeps model identifiers out of files pushed to the repository. |

## Game engine analysis

Kept separate from the Source Information above; the full analysis is [`docs/ENGINE-ANALYSIS.md`](docs/ENGINE-ANALYSIS.md),
and the feedback for the engine's maintainers is [`docs/FEEDBACK-FOR-ENGINE.md`](docs/FEEDBACK-FOR-ENGINE.md).

- **Used:** the exact fixed-step loop and headless stepping (the whole test plan runs the real game in Node), scenes
  and fades, the pixel primitives and font, `TileMap` for the buildings, the depth-sorted renderer and the `iso`
  view, canvas lighting, particles, `E.Humanoid` with its mocap, `E.Mover` and `E.ACTIONS`, perception (`E.sees`,
  `E.hears`, `E.Suspicion`), `E.Bullets` and the melee helpers, the input with DualSense detection and rumble,
  `ChipAudio` and its buses (which 52in1's volumes reach), `E.store`, `E.t` and `E.lang` for every word players read
  (with the three test languages, and the device's font for the letters the pixel font lacks), the session recorder
  and the checker. The stress test's side scrolling with depth became MODE 7, and the shooter kit's one-point lean
  became TOP-DOWN.
- **Not used:** the agent edition, the 3D engine, the platformer kit, the whole-map floor bake, `E.Shell` and the HTML
  menus (not readable at 10 feet), the orthographic top-down view, circle bodies for cars, `music()` for the radio, GPU
  lighting, the DualSense module (MOTOR drives the pad itself, by WebHID or through 52in1).
- **Patched** in six places, each recorded with the issue text to offer upstream
  ([`vendor/my-3d2dge/PATCHES.md`](vendor/my-3d2dge/PATCHES.md)): five of the original seven carried onto v0.108.11,
  two retired for upstream's own (its audio buses and its weapon registry), and one new, for 52in1's shared storage.
- **The one thing to change:** make the world scale. A streamed `TileMap` with bounded caches: upstream has since
  baked floors per chunk on demand and found walls within the view; the wall cache bounded by pixels, the solids indexed
  by place, and cells with space under bridges are still this game's patches, there only because the map is a city.

## Building and testing

- **Play:** `dist/index.html` (committed, rebuilt by every change).
- **Build:** `npm ci` (Node 22 or later), then `npm run build`. `npm run dev` serves it on `localhost:5173` and rebuilds
  on every change.
- **Test:** `npm test` is the gate (lint, the layer and vendor checks, a current build and tuning list, about 460 unit
  and sim tests, the 15 content recipes, FAN-OUT B's review tests (each a finding of the adversarial review, fixed), and
  the browser suites: smoke, replay, the Proving Ground's self-tests, audio, the attract mode, photo mode, the dev
  tools, one seed played headless and in Chromium to the same hash (D33), the engine's checker on the city and the
  bank, and for 52in1 its line check, its catalogue checker and its harness, the picture at eleven window shapes and
  the English ledger). `npm run test:full` adds the perf gate in each district, the soaks, every mission and activity level through
  the bot on three seeds and through a pad, the bot gym (a fixture per hint kind and per known limit,
  `tools/botgym.mjs`) both ways, the bot campaign to 100% across the three districts (the bot invulnerable there:
  `--god`) and the rest (`PROGRESS.md` has each run's evidence). In a Claude Code cloud session the SessionStart hook installs everything;
  elsewhere, run `npx playwright install chromium` once.
- **Desktop:** `npm run desktop` opens the built page in a window of its own (Electron, full screen, a DualSense's
  WebHID granted with no prompt, nothing let off the machine); `npm run desktop:build` packs it for this platform into
  `desktop/out/` (Windows, macOS, Linux and the Steam Deck). `desktop/` is a package of its own: the game's install and
  its gate never fetch Electron.
- **Deep links:** `#title`, `#play` (or `#play/<spawn>`), `#interior/<id>` (`bank`, `club-chrome`, `power-station`,
  `velvet-casino`), `#attract` (or `#attract/<reel>`), `#mission/<id>/<stage>`,
  `#proving/<zone>`. Options: `?view=iso|top|side7`, `?time=day|dusk|night`, `?weather=`, `?seed=`, `?dev=1` (the dev
  menu, its GO to Ironside and Glass Heights; `&district=ironside` or `&district=glass-heights` starts there,
  `&bridges=open` opens every bridge), `?record=1`, `?perf=1`, `?selftest=1`, `?god=1` (the crew and their rides take
  no harm: the bots'). In a 52in1 round none of them reaches the play scene (SES-4: the round's world and player come
  from the round alone); a test's or a tool's mission bot plays one by `__GTM_ROUND__ = { bot: '1' }`, set on the page
  before its scripts run.

## Repository

| Path | What it is |
|---|---|
| `PLAN.md` | the master plan: the contract the build followed |
| `GOAL.md`, `docs/HANDOFF.md` | the `/goal` prompt that started the run, and where a new session picks it up |
| `PLAN-52IN1.md` | the plan for the engine upgrade and the go-live on 52in1 (U0-U8), its `/goal` at the end |
| `PROGRESS.md` | each milestone's evidence: commits, tests, shots with verdicts, perf |
| `src/motor/`, `src/game/` | MOTOR (the open-city engine layer) and the game's content |
| `vendor/my-3d2dge/` | the pinned engine, its tools and docs, and its patches |
| `vendor/52in1-hub/` | 52in1's session client, harness, checker and the three protocols' pages, never patched (*On 52in1*) |
| `tools/`, `tests/` | the build, the dev server, the bots, the checks and the test suites |
| `desktop/` | the desktop wrapper (Electron, a package of its own: `npm run desktop`, `npm run desktop:build`) |
| `docs/` | `ARCHITECTURE.md`, `CONTENT-GUIDE.md` (a recipe per content type), `CONTROLS.md`, `TUNING.md`, `DECISIONS.md`, `ENGINE-ANALYSIS.md`, `FEEDBACK-FOR-ENGINE.md`, `QA-DUALSENSE.md`, `media/` |

## Credits

An original game in the spirit of *Grand Theft Auto 2*, with depth drawn from *Grand Theft Auto V*. Lowtown, its
people, gangs, vehicles, radio and every line are made up for it: no names, logos, music or text from those games.
Built on [my-3D2dge](https://github.com/michaelcrosato/my-3d2dge) by Michael Crosato (MIT; its notice is in
`vendor/my-3d2dge/LICENSE` and on the game's Credits & About screen). Published on [52in1](https://52in1.com); the
page carries 52in1's session client unmodified, by the 52in1 authors (MIT; its notice is in `vendor/52in1-hub/LICENSE`,
and the Credits & About screen credits it).

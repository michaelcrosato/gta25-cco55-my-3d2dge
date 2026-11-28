# GRAND THEFT MOTO on 52in1: the engine upgrade and the go-live

**Unique ID:** `GrandTheftMoto-5S` · **Plan:** 52IN1 v1.0, 2026-11-28 (its scope in `docs/DECISIONS.md` D52) ·
**Status:** planned; built milestone by milestone (U0-U8), with `PROGRESS.md` holding the evidence.

The game is done: the slice (PLAN.md M0-M13), the full game (HANDOFF L1-L7, `docs/EXPANSION.md`) and the owner's
camera and control requests (D48-D51), all merged into `main`. A build of it is already on 52in1's wall, taken in by
hand, with nothing in the page that the hub can read. This plan does two things:

1. **The engine upgrade.** It brings my-3D2dge under the game from v0.46.1 (vendored at `cfa866a`, 2026-10-15) to the
   latest release (v0.108.11 at `d033d37`, 2026-11-20, when this was written), re-applies or retires the seven
   GTM-PATCHes, and proves the whole game again.
2. **The go-live.** It makes the game follow 52in1's three protocols, AI Hub Catalogue v1, AI Hub Session Protocol v1
   and AI Hub Languages v1 (its *Building* part), and hands it in as a new build of the game already on the wall.

It is written in PLAN.md's form, as EXPANSION.md was, and PLAN.md stays the contract for everything this file does not
change.

## 0. How to use this plan

- **This file and PLAN.md are the contract.** Where they differ, this file decides for this phase. Scope changes go
  through `docs/DECISIONS.md` as PLAN.md section 0 says: never cut silently; keep the architecture and at least one
  working instance of anything cut.
- **The hub's pages are the spec** for section 2, read from a checkout of michaelcrosato/52in1 (`lib/hub/`) or at
  `https://52in1.com/lib/hub/`: `README.md` (AI Hub Session Protocol v1, client 1.4.0), `catalogue.md` (AI Hub
  Catalogue v1), `languages.md` (AI Hub Languages v1), with the checker `catalogue-check.mjs` and the harness
  (`harness.html`, `bridge.js`, `round.js`). They change often: when a page has moved on since this plan, the page
  wins, and the difference goes in DECISIONS.
- **Order:** U0 to U8 (section 4). Each milestone ends as PLAN.md's do: its acceptance passes, `dist/index.html` builds
  and plays, the work is committed and pushed, `PROGRESS.md` has the evidence, and HANDOFF's box is ticked. U1 to U7
  each close with `npm run test:full` passing alone on their last commit.
- **Requirement ids** (section 2: CAT, SES, LNG, SET) are what the tests, PROGRESS and the chat reports cite.
- **D21's rule holds:** after any engine, MOTOR, bot or map change, every merged mission and activity runs again. The
  engine upgrade is the largest such change the game has had.
- **Content stays content** (`docs/CONTENT-GUIDE.md`): a moment (section 3.3) is a new content kind, with a recipe and
  a recipe test like the fifteen others.
- **Fan-outs:** single-agent by default. The moments (U5) and the line lists (U6) split by file, so a bounded workflow
  can take them as A2 took M8's content (HANDOFF, *Fan-outs*); add `ultracode` to the /goal to allow it.
- **What turns up on the way** (problems, small improvements) follows section 5.

## 1. Where it stands (surveyed 2026-11-28)

### 1.1 The game
- `main` is at `26e1dbb` (michaelcrosato/gta25-cco55-my-3d2dge#5, merged 2026-10-29), and CI is green there. L8 (the
  upstream offer, the DualSense checklist) is with the owner.
- In a fresh cloud container (Node 22.23.5, npm 10.9.9, 4 CPUs, 15 GB), `npm test` passed all 19 steps in 12.6 min
  (unit and sim 474/474). The container's Chromium is now **158** (`/opt/pw-browsers/chromium`; D32 recorded 153), and
  the pinned Playwright 1.56.1 still drives it through `CHROMIUM_PATH`. The container's Chromium wrapper drops
  `--use-gl=swiftshader`, which the UI audit passes; the game draws no WebGL. The network policy is now unrestricted:
  Electron's binary downloads, and the desktop wrapper's smoke (`desktop/smoke.cjs` under `xvfb-run`) passes here,
  which D46 found it could not do.

### 1.2 On the wall
- 52in1 has the game as `games/gta25-index.html`: `main`'s build byte for byte (sha256 `37c3eb9b…`, 3,131,886 bytes),
  brought in by hand (its import record: a desktop file dated 2026-10-30; on the wall since 2026-11-07).
- The page carries no `hub:` tags, no session client and no line list, so the wall knows it only through an override
  in 52in1's `data/overrides.json`: the name Grand Theft Moto; a description that calls it "top-down" (its primary view
  is isometric); the tags top-down, vehicles, open world, crime, gamepad; source Grand Theft Auto 2, series Grand Theft
  Auto; the keyboard's controls only. Its covers are 640 × 480.
- It is in no session, it can't be translated, and its DualSense extras can't work there: the hub's frame has no
  WebHID.

### 1.3 What the hub's checks say today
`catalogue-check.mjs --offline` on a package of today's build gives **10 ✗ and 3 !**:
- ✗ `<meta charset>` is not in the first 1,024 bytes (the Source Information comment comes before `<html>`);
- ✗ no `hub:catalogue`, `theme-color`, `hub:type`, `hub:genre`, `hub:tags`, `hub:controls`, `hub:model` or
  `hub:session`;
- ✗ no `game-lines` block;
- ! no `hub:effort`, no `hub:harness`;
- ! the page opens a controller itself (`navigator.hid`: L7's WebHID);
- ! the engine's session recorder calls `localStorage.clear()` on a replay (`engine/my-3d2dge.js:8601`), which in 52in1's
  shared storage would wipe every other game's saves;
- ! a "browser dialog": the arcade cabinet's starter kit calls its own helper, `prompt('fire', 'shot')`, injected by
  `src/motor/play/arcade.js`. It is a false positive, but the checker can't tell.

And in a browser: at 1600 × 900, 1200 × 900 and 960 × 720 the game fills the window, but **at 2100 × 900 the world
stops about 210 px short of each side** (`src/main.js`: `expand: { maxW: 560, maxH: 320 }`), while the HUD draws into
the bands. There are no console errors at any of them.

### 1.4 The engine: v0.46.1 to v0.108.11
That is 123 releases. The engine grew from 742 KB to 1,029 KB, and its API index from 812 public names to 1,525; the 13
entries the index dropped are regroupings (`game.cam`'s members are still in the source) or a changed default
(`input.glyphs`), not removed names. What matters here:
- **Input (v0.87.0, v0.107.0):** Create (`Pad8`) reaches a game a quarter second late, and Options pressed while Create
  is held is no press, so the hub's chord reaches the game as nothing. PS (`Pad16`) never reaches a game.
  `input.glyphs` defaults to `'playstation'`. A mouse button pressed while another is held now counts (v0.89.3), and
  MOTOR has its own `input/mouse-chords.js`.
- **Drawing:** walls take view-relative light, and `map.light` defaults to `null` (v0.57.0; v0.46.1's was
  `V3.norm([-.6, -.8, 0])`), with lit edges and corner creases; a ground view's floor runs past the map's edge
  (`map.outside`); the x-ray look changed (v0.56.0: a 45% tint and a 1 px outline, and an occluder under 8 high hides
  nothing); the 5x7 font gained ✕ ○ □ △, accented Latin and more, keeping the old glyphs' pixels (v0.86.0).
- **Determinism:** the changelog names no change to the fixed step, `E.Mover`'s motion, `E.Bullets` or perception. A
  rig now draws once from `Math.random` when it is made, and its blinks from its own stream (v0.89.0): that reaches
  the drawing only, since the simulation draws from MOTOR's named streams and MOTOR's prelude leaves `Math.random`
  alone. The input timing changes and the re-applied patches will move pad-driven runs.
- **Names made public (v0.52.0):** `map._isFront` is `map.isFront`, `_build` is `game.lights.refresh()`, `_levels` is
  `audio.applyVolume()`, and more. The game's `src` uses none, but `tests/unit/engine-patches.test.mjs` uses two.
- **Now upstream, and used by this plan:**
  - AI Hub Languages v1 (v0.90.0): `E.t`, `E.lang`, the engine's own `engine.*` lines, the fonts handing the letters
    they lack to the device's font, the three test languages, `tools/lines.mjs` (it needs `tools/engine-lib.mjs`) and
    `tools/lines-scan.mjs`, and `docs/LANGUAGES.md`. Its Language menu comes only with `E.Shell` titles and the
    engine's own Settings, neither of which the game uses (D23);
  - inside 52in1: `AIHubSettings` music and effects on the engine's volume chain (v0.108.0); the hub's chords (above);
    `E.store` falling back to memory where a frame blocks storage (v0.87.0);
  - `engine/modules/dualsense.js` (v0.107.0, v0.108.0): a DualSense's extras over WebHID, or through `hub.dualsense`
    inside 52in1. Its `attach()` adds rows to `game.settings`, which the game does not use;
  - `audio.bus(name)`, with `sfx`, `music`, `voice` and `master` (v0.86.0): GTM-PATCH 5's purpose;
  - `E.Humanoid.weapon(id, { draw })` (v0.89.0): GTM-PATCH 8's purpose;
  - floors baked in chunks (v0.70.0) and a bounded floor cache (v0.86.0): part of ENGINE-ANALYSIS's "one thing to
    change".
- **Not upstream:** GTM-PATCHes 1-4 and 7 (the wall scan window and `map.cutAt`, the wall-block cache, `addSolids` and
  the solids grid, the raw input state and activity clock, the light field's resolution); the session protocol
  (`AIHub`), which each game carries itself; and the recorder's `localStorage.clear()`, still there at
  `engine/my-3d2dge.js:11424`.
- **Tools:** `filmstrip.mjs` is unchanged; `check.mjs` and `replay.mjs` keep their flags.

## 2. Live on 52in1: the requirements

Each row is a rule of the hub's pages, under an id; section 6 asks for every one with its proof.

**AI Hub Catalogue v1**

| Id | The rule | Met in |
|---|---|---|
| CAT-1 | The page opens `<!doctype html>`, `<html lang="en">`, `<head>`, `<meta charset="utf-8">` within its first 1,024 bytes; then the session client; then the catalogue's tags in its order; then `game-lines`; then the rest. Every `hub:` tag is within the first 512 KB, and there is no `hub:` tag the catalogue doesn't name. | U2 |
| CAT-2 | The values: `NAME — TAGLINE` (40 and 60 characters), a description of at most 200, `theme-color`, a square `data:` icon of at most 32 KB, `hub:type`, one genre and 2 to 5 tags from its lists, `hub:controls` (160, in its keycap words), `hub:model`, `hub:effort`, `hub:harness`, `hub:session`, `hub:source` and `hub:series` spelled as the wall spells them, `hub:multiplayer`, `hub:dualsense`. | U2, U7 |
| CAT-3 | The package: `games/FILE.html` (at most 25 MiB) and `covers/SLUG/0.jpg` to `2.jpg`, 1920 × 1440 baseline JPEGs at quality 90: the title, then two moments of play, each read and judged, no two alike. Nothing else. | U7 |
| CAT-4 | The picture reaches every edge at every window shape (16:9, 21:9, 4:3, a phone's), and follows a resize. | U2 |
| CAT-5 | In a frame, it never navigates the hub's page and opens no windows, tabs or dialogs. | U2 |
| CAT-6 | Shared storage: the game's keys under its own prefix; never `clear()`; never a key starting `ai-hub:`. | U1, U2 |
| CAT-7 | Nothing loaded from other sites; nothing sent anywhere. | holds |
| CAT-8 | Keys read by `event.code`; PS (button 16) left alone; Create and Options held together mean nothing. | U1, U2 |
| CAT-9 | It follows `?lang=` and ignores the hub's other parameters (`aihub`, `aihub-seed`). | U6 |
| CAT-10 | Nothing shows in the console as an error while it loads and plays. | U2 |
| CAT-11 | The checker: every ✗ fixed and every ! looked at, compared with the wall. | U7 |

**AI Hub Session Protocol v1**

| Id | The rule | Met in |
|---|---|---|
| SES-1 | `session.js` (client 1.4.0, or the hub's newer one) pasted unmodified as the first script, right after `<meta charset>`. | U4 |
| SES-2 | The tags: `hub:session` 1, `hub:session-players`, `hub:session-mode`, `hub:session-goal` (60), `hub:session-howto` (80, keys first, rows split by `;`), `hub:session-minutes`; `hub:multiplayer` naming every online mode; a mode's own card where it needs one. | U4, U5 |
| SES-3 | In a session the game goes straight into the round: no title, attract mode, menus, onboarding, story or travel; `connect()` naming every online mode; `ready()` with no key press; held still until `AIHub.time()` reaches 0. | U4 |
| SES-4 | The same start on every copy: the simulation seeded from the round's seed (`info.seed`, `AIHub.rng(label)`), never from the device; the card draws nothing. | U4 |
| SES-5 | `progress()` about once a second and `result()` once; on `time-up`, a result within `graceMs`; on `end`, no input, nothing sent, sound off. | U4 |
| SES-6 | `leave` handled; `fail()` where the browser can't run the game. | U4 |
| SES-7 | The page stays: no quit, restart, load or title in a session; no dialogs or windows; nothing saved. | U4 |
| SES-8 | Moments: at least five, each a `hub:moment` tag (ID, a VERB from the protocol's list, SECONDS from 3 to 60, a GOAL of at most 60 characters), opened straight into from `info.moment`, set up the same on every copy, cleared or failed within its seconds and reported once with `won`, with no screen after it. | U5 |
| SES-9 | The harness passes (`window.__hubCheck.pass`) as `hub-check` plays it: parallel and moments at 1 and 2 players on a poor network (`latency=150&jitter=50&loss=5`), and with the host leaving; outside a session the game is unchanged. | U4, U5, U7 |

**AI Hub Languages v1 (Building)**

| Id | The rule | Met in |
|---|---|---|
| LNG-1 | Every word players read is a line in the `game-lines` block, written into the page at build time: ids by place, whole sentences with `{blanks}`, plural forms on `{count}`, control tags `{key:action}`, `notes`, `max`, `names` and the `brief`; developer text under `dev.` ids. | U6 |
| LNG-2 | Lines shown through `E.t`; numbers, capitals and lists in the player's language; text drawn as text, with the device's font for what the pixel fonts lack; wrapping by `Intl.Segmenter`; right to left where the language runs that way. | U6 |
| LNG-3 | The language: `?lang=`, then the player's choice (saved under `lang:` and the page's path), the browser's, the game's own; a Language menu on the title when the address names none; `<html lang>` set. | U6 |
| LNG-4 | **Critical:** a missing or broken translation, or a missing, empty or broken line in it, shows the original line, and the game carries on. | U6 |
| LNG-5 | The three test languages: `en-XA` (no plain text anywhere, no cut brackets), `zh-XC` (no boxes or `?`, nothing running off), `ar-XB` (right to left). | U6 |
| LNG-6 | Saves keep ids and numbers, never sentences; copies send ids and numbers. | U4, U6 |
| LNG-7 | The page stays within 25 MiB with the translations the hub will add, or the hand-in says which language sets fit. | U6, U7 |

**Settings and the DualSense (Catalogue v1)**

| Id | The rule | Met in |
|---|---|---|
| SET-1 | Music times `AIHubSettings.music`, every other sound times `effects`, again on `change`; the master volume never applied. | U3 |
| SET-2 | Rumble left to the hub's vibration scale; the game's own setting stays. | U3 |
| SET-3 | Inside 52in1, a DualSense's extras only through `hub.dualsense`, each while its flag is true; `navigator.hid` never touched there. Outside, WebHID as L7 built it. | U3 |
| SET-4 | The whole game on any controller (M9's audit), and `hub:dualsense` naming what it uses. | U3, U7 |

## 3. Design

### 3.1 The engine upgrade
- **Which release:** the newest when U1 starts (v0.108.11, `d033d37`, at this writing), recorded in DECISIONS with its
  date. Upstream ships several releases a day: take a newer one mid-phase only when it fixes something this phase
  needs, and say so in DECISIONS.
- **How:** `tools/vendor-sync.mjs <checkout> --expect <sha>`, with its pin and file list brought up to date: add
  `docs/LANGUAGES.md`, `docs/CONTROLS.md`, `docs/CONTROLS-PAD.md`, `docs/CONTROLS-TV.md`, `tools/lines.mjs`,
  `tools/engine-lib.mjs`, `tools/lines-scan.mjs`, the shooter kit's `src/starter/30-shooter.lines.json`, and
  `engine/modules/dualsense.js` if U3 adopts it. Then `tools/mocap-cut.mjs` again, the patches by hand, then MOTOR.
- **The patches:**

| # | What | In v0.108.11 | The plan |
|---|---|---|---|
| 1 | the wall scan window, `map.cutAt`, blocks by their neighbours' heights | no (`map.isFront` is public now, v0.52.0) | re-apply |
| 2 | the wall-block cache (one LRU bounded by pixels), `prebakeWalls` | no | re-apply |
| 3 | `map.addSolids` and the solids' bucket grid | no | re-apply |
| 4 | the raw input state, the activity clock | partly (`input.value`, `game.hook('input')`, v0.88.0) | re-apply, or rebuild over the hooks; either way the hub's chords hold for what MOTOR reads raw (CAT-8) |
| 5 | `audio.bus(name)` | yes (v0.86.0, with `voice`) | retire: MOTOR's voices on upstream's buses |
| 7 | the light field's resolution, the tint curve's table | no | re-apply |
| 8 | the Humanoid's `weaponDraw` hook | yes, as `E.Humanoid.weapon(id, { draw })` (v0.89.0) | retire if the game's weapon models register there and draw the same (`filmstrip.mjs --compare`); else re-apply |
| 9 (new) | the session recorder reads and restores the game's own keys only (no `clear()`, never `ai-hub:`) | no (line 11424) | add (CAT-6) |

  Each re-applied patch keeps its GTM-PATCH markers, its test in `tests/unit/engine-patches.test.mjs` (moved to the
  public names) and its issue text in `vendor/my-3d2dge/PATCHES.md`, brought up to date for L8's offer.
- **Keep the look first, then judge the new one.** Set what the game had where upstream's defaults moved (`map.light`
  to v0.46.1's direction, `map.outside = false`), so the upgraded game first draws as before. Take an upstream look
  (the lit edges, the creases, the x-ray outline) only through a look pass with shots before and after, its verdict in
  PROGRESS.
- **Input:** Create 250 ms late moves photo mode's press and every pad script that presses it; the attract mode must
  still leave on any input at once (MOTOR reads the pads raw: U1 decides how the hub's chord and "at once" both hold);
  `input.glyphs` set to what the game shows (its own code-drawn glyphs); the mouse chords handled once, not twice.
- **Determinism (D33):** MOTOR's prelude still installs its Math before the engine, and the cross-runtime step must
  pass. A moved hash is re-recorded only once its cause is known: a change in the engine's simulation is expected, a
  view that changes the hash is a bug.
- **Adopt where it saves code and draws the same:** upstream's chunked floors in place of MOTOR's
  `render/floor-chunks.js`, only if as fast and pixel-identical (`tools/perf.mjs --dist`, interleaved); the version
  label (`My3D2dge.build`) in the Credits & About.
- **Proof:** `npm test` on every commit; then `test:full` alone: the perf gate against M2's build in the same container
  (or the owner's recorded call, as PR 5 had), the UI audits, the shots matrix with a look pass, the mission bot on
  seeds 1-3 and through a pad, the bot gym both ways, and the campaign to 100%.
- **Docs:** `VERSION.json`, `PATCHES.md` and `.json`; `src/about.js` (the GAME ENGINE line, which the README, the
  Credits & About screen and the HTML header take from it); `docs/ENGINE-ANALYSIS.md` (the upgrade: what changed, what
  was adopted, whether the one thing to change still stands); `docs/FEEDBACK-FOR-ENGINE.md` (F8: what the upgrade
  found, the recorder's `clear()` among it).

### 3.2 The page and the package
- **The head**, as `tools/build.mjs` writes it from `src/index.template.html` and `src/about.js` (one source for the
  values, as it already is for the Source Information):

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<script>/*! aihub-session 1.4.0 ... (the hub's client, unmodified) */</script>
<meta name="viewport" content="...">
<title>Grand Theft Moto — If it has a motor, it's yours.</title>
<meta name="description" ...> <meta name="theme-color" ...> <link rel="icon" href="data:...">
<meta name="hub:catalogue" content="1"> ... <meta name="hub:session" content="1">
<meta name="hub:source" ...> <meta name="hub:series" ...> <meta name="hub:multiplayer" ...> <meta name="hub:dualsense" ...>
<meta name="hub:session-players" ...> ... <meta name="hub:moment" ...> (one for each moment)
<script type="application/json" id="game-lines">{...}</script>
<!-- GRAND THEFT MOTO ... SOURCE INFORMATION ... GAME ENGINE ANALYSIS (the HTML header GOAL.md asks for) -->
<style>...</style>
</head>
```

- **The values.** The implementing session may improve one within its limits, and the owner may change any:

| Tag | Value | Why |
|---|---|---|
| `<title>` | `Grand Theft Moto — If it has a motor, it's yours.` | the wall's name for it, and the title screen's line (16 and 30 characters) |
| `description` | An open-city crime game in isometric pixel art, after Grand Theft Auto 2: steal any car, take jobs from payphones and rise with seven gangs across three districts. | 163 characters; isometric, not the override's "top-down" |
| `theme-color` | `#ff7a2a` | the middle of MOTO's gradient on the title (`#ffe066`, `#ff7a2a`, `#d0306a`) |
| `icon` | the inline SVG M the page has | square, far under 32 KB |
| `hub:type`, `hub:genre` | `Game`, `Action` | the override's, and where a player would look first |
| `hub:tags` | `isometric, pixel art, open world, crime, gamepad` | the primary view; `gamepad` because it plays fully on one |
| `hub:controls` | `WASD or left stick to move and drive; mouse or right stick to aim; click or R2 to fire; E or Triangle to get in or out; Esc or Options to pause` | 143 characters, in the Couch's keycap words |
| `hub:source`, `hub:series` | `Grand Theft Auto 2`, `Grand Theft Auto` | as the wall spells them (the override; San Andreas' series) |
| `hub:harness` | `Claude Code` | |
| `hub:model`, `hub:effort` | stamped into the package only, by `tools/package.mjs`, from what the session confirms of itself | D3: no model identifiers in repository files |
| `hub:session` | `1` | |
| `hub:multiplayer` | `parallel 1-4, moments 1-4` (and `ghost 1-4` if U5 builds it) | section 3.3 |
| `hub:dualsense` | `light bar, adaptive triggers, haptics` | what L7's module does; `touchpad` only if a swipe is used |
| `hub:players` | left out | the game plays together only in parallel and moments |

- **`hub:model` and D3.** The catalogue asks for the model that wrote the build, as its maker names it, and this
  repository keeps model identifiers out of its files (D3). The plan keeps both: the committed page carries every tag
  but that one and `hub:effort`, which goes with it, and `tools/package.mjs --model "<name>" --effort <level>` stamps
  them into the package, which is never committed. The session gives the values it can confirm from its own metadata,
  in its chat report. The owner may amend D3 instead.
- **The file name:** `games/gta25-index-v2.html`. A name ending `-v2` makes it a new build of the game on the wall: one
  tile showing the newest build, the older a click away, and the game keeps its slug (`gta25-index`), its page, votes,
  plays and ratings (52in1's README, *Several builds of one game*). A fresh slug (`grand-theft-moto.html`) would start
  a second tile from nothing; the owner may still choose it.
- **The covers:** taken by `tools/package.mjs` at 960 × 720 with a device scale of 2 (1920 × 1440), as baseline JPEGs at
  quality 90, from the finished game in English, outside a session, with nothing over it but the game. `0.jpg` is the
  title. `1.jpg` is ISO at night on Neon Mile, at the wheel, with traffic and neon about. `2.jpg` is another view, time
  and district (a chase in TOP-DOWN, Glass Heights by day in MODE 7, or the bank's vault). Each is read and judged in
  PROGRESS.
- **The hand-in notes** (in `PROGRESS.md`, at U7): the file name and slug; the checker's and the harness's results; the
  page's size and the translations' estimate; that the head now says everything 52in1's override says, so the override
  can go; the modes and the moments.

### 3.3 Sessions
- **The modes:**
  - **parallel**, the main one (`hub:session-mode`): every copy plays the same start, and the best score wins;
  - **moments**: short stretches of the game, three to a round;
  - **ghost**, optional (U5): in the races, the other players' cars shown as ghosts, never in the simulation;
  - **shared world** is out of this phase (section 8). GTA2's own network modes (deathmatch, tag, race) are the
    natural next ones, but a host-run city over the hub's channel (20 messages a second, 16 KB each) is a project of
    its own.
- **MOTOR's session layer** (`src/motor/hub/`, generic, with no Lowtown names). The boot asks `AIHub.active`; outside a
  session nothing changes. In one, it calls `AIHub.connect({ mode: ['parallel', 'moments'], seats: [1, 4] })`, then:
  - on `null`, it goes to the title as today;
  - on a welcome, it builds the round from the registry (the parallel round, or the moment `info.moment` names), seeds
    every simulation stream from `info.seed` (set-up draws come from `AIHub.rng(label)`), holds the round still with the
    camera on its start, calls `ready()` once loaded, and steps the simulation from `AIHub.time() >= 0`;
  - it reports `progress()` about once a second and `result()` once; on `time-up` it reports at once; on `end` it
    stops input and sound and sends nothing;
  - it never shows the title, attract mode (its idle timer off), onboarding, the load and new-game screens, the pause
    menu's quit, load, new game and title rows, photo mode's saving, the dev menu or the kiosk, and it writes no save
    (the save store locked). The pause itself, the settings and the help stay; the hub's clock runs on.
- **The same start on every copy:** D33 already makes one seed one game in Node and in Chromium. A test plays two
  headless copies from one welcome, with the same inputs (the same hash) and with different inputs (the hashes apart
  only through the players).
- **The parallel round** is a proposal, to be settled by playing it and through the bot: **Rampage**, one of the five
  MAYHEMs dealt by the round's seed, three minutes, scored by its own count. Its card: goal `Cause the most mayhem
  before time runs out` (42 characters), howto `WASD or left stick to move; click or R2 to fire; E or Triangle to get
  in` (72), `hub:session-minutes` 3. It must be clear from the card alone, fair on every copy, and playable on keys and
  on a pad. A street race for time is the alternative.
- **Moments** are a content kind, `moment`: a registry kind in MOTOR, a recipe in CONTENT-GUIDE.md, a recipe test, and
  `{ id, verb, seconds, goal, setup(m, rng), cleared(m), failed(m), hint }` each, with the build writing one
  `hub:moment` tag for each. Each is a stretch the game already has, opened straight into, cleared by playing well and
  never by luck. Each is proved: cleared by the mission bot on seeds 1-3, and failed by a player who does nothing (or,
  for a moment won by lasting, by one who dies). Ship at least eight, from different districts and with different
  verbs. The candidates, each to be checked against the stretch of the game it names:

| Id | Verb | s | Goal |
|---|---|---|---|
| `loop-gap` | jump | 20 | Clear the Loop Gap and land on your wheels |
| `villa-pool` | jump | 20 | Jump the Villa Pool and land upright |
| `lose-the-heat` | escape | 60 | Lose two wanted stars before time runs out |
| `boom-gangs` | destroy | 30 | Blow up three gang cars before time runs out |
| `zap-rats` | defeat | 30 | Zap six Harbor Rats on the Fish Market quay |
| `paramedic-run` | reach | 45 | Get the patient to the hospital alive |
| `limo-bay` | park | 30 | Park the limo in the marked bay |
| `purse-snatcher` | catch | 30 | Catch the purse snatcher on foot |
| `duster-fields` | fly | 45 | Dust the three fields from the air |
| `regatta-buoys` | steer | 45 | Round the three buoys in the speedboat |
| `loop-sprint` | race | 60 | Finish a lap of the Loop in under a minute |
| `getaway` | escape | 60 | Get the getaway car to the garage |

  A moment's id is kept once it is published: the wall files rounds under it.
- **The client:** `vendor/52in1-hub/session.js`, byte for byte the hub's (its sha256 in that folder's `VERSION.json`,
  checked by `tools/vendor-check.mjs`). The build pastes it unchanged, and a test compares the pasted copy with the
  vendored one, since the hub replaces only an unmodified copy.
- **The harness in the gate:** `vendor/52in1-hub/` also holds `harness.html`, `bridge.js` and `round.js`. A new e2e step
  serves them beside `dist/index.html` and plays parallel and moments at 1 and 2 players on the poor network, and with
  the host leaving, until `window.__hubCheck.pass`. `test:full` adds 3 and 4 players, each moment once by `&moment=`,
  and ghost if it is built.

### 3.4 Languages: ready for translation
- **The line list** lives beside what it serves, as upstream's kits keep theirs: a `*.lines.json` (`{ lines, notes,
  max, names, brief }`) next to a mission, an activity, a district, a scene or a part of MOTOR's UI, found at build time
  like the content itself. The build merges them with the engine's own (`E.lang.engineLines()`) into one block, sorted,
  so a rebuild stays byte-identical. Ids say where a line is used: `mission.h1.brief`, `hud.wanted`,
  `phone.texts.viv.1`.
- **Every word drawn for the player goes through `E.t`:** the HUD, the radar's labels, the menus, cards, phone and map
  legend, subtitles, the missions' briefs and objectives, the radio's DJs and ads where they show as text, and the
  Credits. MOTOR's prompt tokens (`(RMB)`, `(ENTER)`) become control tags (`{key:aim}`), filled by MOTOR's own glyphs
  (`E.lang.control` set to the bindings' labels). Capitals go through `E.lang.upper` and numbers through `E.lang.num`
  (the dollars stay dollars); counted things get plural forms.
- **Developer text** (the Proving Ground, the dev menu and overlays, the self-tests, and the Source Information and
  engine analysis on the About screen) goes under `dev.` ids, which the translation step skips.
- **The brief and names:** the brief gives the game and its tone (a comedy crime sandbox after GTA2), the three
  protagonists' voices and who they are, the gangs, the DJs and ads, and what is a joke and why. `names` holds people
  and places (Dex, Viv, Gus, Lowtown, Ironside); gang names made of ordinary words (the Lawn Gnomes) stay off it, so
  they are translated.
- **The Language menu:** on the title (and in SETTINGS, DISPLAY) when the address has no `?lang=` and the page has two
  languages or more (`E.lang.offer()`); a choice restarts the page in that language (`E.lang.choose`).
- **Proof:**
  - the en-XA walk: the UI audit's walk (`tools/ui-audit.mjs`), and the missions' cards and subtitles through the bot,
    in `?lang=en-XA`, failing on any text drawn that isn't a line (through a hook on the font's draw, or
    `lines-scan.mjs` behind a wrapper that serves the dist);
  - the zh-XC and ar-XB walks: no `?` or boxes, nothing past its box (the audit's overflow check), and right-to-left
    lines starting at their box's right edge;
  - the Critical fallback: a broken block, a missing line or an empty line shows the English;
  - the simulation's hash is the same in `en` and in `en-XA` (text is presentation);
  - `tools/lines.mjs dist/index.html --check` is clean.
- **Size (LNG-7):** about 117,000 characters of English today, by a count of the source's strings. In all 79 other
  languages that would add about 18 MB to a 3 MB page, near the 25 MiB limit. Putting developer text under `dev.`
  brings it down; U6 measures the block and states the estimate for each language set in the hand-in notes.
- **No translating** in this phase unless the owner asks: the hub translates a game as it comes in.

### 3.5 Settings, controls and the DualSense
- **Volumes (SET-1):** the radio and the score are music; everything else, voices included, is effects. With GTM-PATCH 5
  retired, MOTOR's buses are upstream's, whose volume chain applies `AIHubSettings` (v0.108.0). A test with a stand-in
  `AIHubSettings` proves both multiply and follow `change`.
- **Rumble (SET-2):** left as it is: the hub scales it.
- **The DualSense (SET-3):** inside 52in1 (`window.AIHubSettings`), MOTOR's haptics (`src/motor/input/haptics.js`)
  drive `hub.dualsense.light()` and `.trigger()` (the hub's effects: `resist`, `weapon`, `vibrate`) instead of WebHID,
  each while its flag is true, and `navigator.hid` is never touched there. Upstream's `dualsense.js` does this, but its
  `attach()` adds rows to `game.settings`, which the game does not use: adopt it if MOTOR's settings can host its rows,
  else write a small adapter in MOTOR. Outside 52in1, L7's WebHID is unchanged. `docs/QA-DUALSENSE.md` gets a section for
  the hub.
- **The chords (CAT-8):** PS is already locked out of rebinding. Create (photo mode) and Options (pause) held together do
  nothing, for the engine's presses and for what MOTOR reads raw.

### 3.6 The whole window
- Raise `expand.maxW` (and `maxH`, for a tall window) so the world reaches every edge, from a phone held upright to
  32:9. More width is more to draw: read the cost at 21:9 in the perf gate's terms and record it. The UI audit adds an
  ultrawide shape and an upright phone.

## 4. Milestones

### U0: Start
- A branch cut from `main` (a cloud session's own) in a draft PR to `main`, with CI green and this plan merged into it
  (it is on `claude/bold-lamport-9qcz4q`).
- The hub's files vendored into `vendor/52in1-hub/`: `session.js`, `harness.html`, `bridge.js`, `round.js`,
  `catalogue-check.mjs`, the three pages and the LICENSE (MIT), with a `VERSION.json` (52in1's commit and each file's
  sha256), synced by a new `tools/hub-sync.mjs` and checked by `tools/vendor-check.mjs`.
- The hub's versions (protocol, client, catalogue, languages) and the engine release to take, recorded in DECISIONS.
- **Accept:** `npm test` passes with the hub's files vendored and checked.

### U1: The engine at its latest release
Section 3.1. **Accept:** `npm test` on every commit; `test:full` alone on the last; the cross-runtime step; the look
pass's verdicts; PATCHES.md, ENGINE-ANALYSIS.md, FEEDBACK-FOR-ENGINE.md and the Source Information current.

### U2: The page, the window and the frame's rules
- The head (CAT-1, and CAT-2 but for the package's stamps), with the Source Information comment after it.
  `tests/unit/hub-head.test.mjs` reads the built page's head against CAT-1's order and CAT-2's limits. A gate step runs
  the vendored checker (`--offline`) on a package made from `dist/`, failing on any ✗ but those U4-U7 own (named in the
  test, a list that shrinks as they close).
- The whole window (section 3.6), the recorder patch (CAT-6), the arcade kit's helper renamed as the build embeds the
  kit (the vendored file untouched), the chords (CAT-8), and the console (CAT-10: the smoke fails on a console error).
- **Accept:** the browser check at 1600 × 900, 2100 × 900 and 1200 × 900 shows no bands; the checker's only ✗ are
  U4-U7's; every ! answered in PROGRESS.

### U3: The player's volumes and the DualSense through the hub
Section 3.5. **Accept:** tests with a stand-in `AIHubSettings` (the volumes and `change`; the `hub.dualsense` calls by
state; no `navigator.hid` inside); L7's tests unchanged; QA-DUALSENSE's section for the hub.

### U4: Sessions and the parallel round
Section 3.3. **Accept:** the harness's parallel run in `npm test`, as `hub-check` plays it; the two-copy test; the smoke
showing the game outside a session as before; `test:full`.

### U5: Moments
Section 3.3: at least eight moments; the `moment` recipe and its test; each cleared by the bot on seeds 1-3 and failed by
a player who does nothing; the harness in moments. Optionally ghost (its harness run; `race` in `hub:tags` only if the
five tags still say most about the game). **Accept:** as listed, with `test:full` running the moments' bot step.

### U6: Every word a line
Section 3.4. **Accept:** the three walks clean; the fallback tests; the hash unchanged by the language;
`lines.mjs --check` clean; the size stated; CONTENT-GUIDE's recipes saying where each kind's lines go, with their tests
updated; `test:full`.

### U7: The package and the release
- `tools/package.mjs --out <dir> --model "<name>" --effort <level>` makes the package outside the tree (it is never
  committed): `hub:model` and `hub:effort` stamped, the covers taken (section 3.2), then the checker online (compared
  with the wall) and the harness run on the packaged page; it prints the slug, the sizes and the verdicts.
- The covers read and judged; README (a 52in1 section: playing there, its sessions, its languages); the Credits & About
  (52in1 named wherever players see it, never AI Hub; the session client's credit); ENGINE-ANALYSIS,
  FEEDBACK-FOR-ENGINE and PATCHES' issue texts; HANDOFF; PROGRESS (section 6 item by item, and the hand-in notes).
- **Accept:** section 6 holds on the PR's head; `test:full` passes alone on it; CI is green, the desktop job included;
  the PR is ready for the owner.

### U8: Go live (the owner's)
Nothing reaches 52in1 without the owner's go-ahead, given in the session. With it, in a checkout of michaelcrosato/52in1
and by its own `CLAUDE.md` (work on `main`, a PATCH-NOTES line in the same commit, `pnpm test`; a push to `main`
deploys 52in1.com in about five minutes):
1. `pnpm ingest <package>`: the new build of `gta25-index`;
2. `node scripts/hub-check.mjs <game> --record`;
3. the game's translations as 52in1's `CLAUDE.md` says (`--games`, `--catalogue <slug>`), in the languages and with the
   model the owner chooses, with U6's size note;
4. the `gta25-index` override in `data/overrides.json` cut to what the head doesn't say;
5. a PATCH-NOTES line, `pnpm test` and the push, then the check `Workers Builds: crosato-arcade` green;
6. the live game played on 52in1.com: alone, in a session in parallel and in moments, and in a translated language.

A step that fails is rolled back (52in1's rule), and the cause fixed here first.

## 5. Fixing what turns up, and small improvements
- **A problem found on the way** is fixed where it lives, with a test that failed before the fix, in its own commit, as
  D30 did. One this phase can't fix goes in DECISIONS with its reason, and in HANDOFF.
- **A small improvement** is taken when it is easy (about 50 lines or fewer), safe (it doesn't change how the game plays,
  and it moves no hash unless that is its point), proved (a test, or a shot read and judged) and in its own commit;
  PROGRESS lists them under their milestone. Anything bigger goes in HANDOFF as a suggestion for the owner.
- **Found by this plan's survey:**
  1. HANDOFF called D49-D51 "in flight" on `claude/vibrant-heisenberg-dvvdqi`, which PR 5 merged, and its "Merged"
     line lacked PR 5; PROGRESS's opening paragraph predated L1-L8. (Fixed with this plan, D52.)
  2. D32 and HANDOFF's container note said Chromium 153; it is 158, and the pin still drives it. (HANDOFF fixed with
     this plan; D32 stays as written, as DECISIONS entries do.)
  3. The wall's description calls the game top-down. (U2, U8)
  4. The world's bands at 21:9. (U2)
  5. The recorder's `localStorage.clear()`. (U1)
  6. The arcade kit's helper, which the checker reads as a dialog. (U2)
  7. The desktop wrapper's smoke, CI's alone since D46, now runs here: `npm --prefix desktop ci`, then
     `xvfb-run -a desktop/node_modules/.bin/electron --no-sandbox desktop/smoke.cjs` passed on 2026-11-28 (the title
     up, WebHID there, the network shut, a popup refused). U7 runs it again on the finished page. (Found and done.)

## 6. Definition of Done (this phase)
1. The engine is the release DECISIONS names, with its patches as PATCHES.md lists them, each with its test and its
   issue text; `tools/vendor-check.mjs` passes for the engine and the hub's files.
2. `npm test` exits 0 on every commit; `npm run test:full` passes alone on the PR's head, with this phase's steps (the
   harness in parallel and moments, the moments through the bot, the language walks); CI is green, the desktop job
   included.
3. Every rule of section 2 holds, each with its test or evidence in PROGRESS: CAT-1 to 11, SES-1 to 9, LNG-1 to 7,
   SET-1 to 4.
4. The package passes the checker (no ✗, every ! answered), compared with the wall, and the harness on the packaged
   page; its three covers are read and judged.
5. PLAN.md 15 still holds as DECISIONS and EXPANSION.md amend it: every mission and activity through the bot on seeds
   1-3 and through a pad; the gym both ways; the campaign to 100%; every view (CHASE too) leaving the hash alone; the
   attract soak and the exit matrix; the UI audits (with the new shapes); determinism across runtimes; the perf gate,
   or the owner's recorded call.
6. Outside 52in1 the game plays as before: from `file://`, from a static server, and in the desktop wrapper.
7. README, the Credits & About and the HTML header carry the Source Information (with the new engine) and, apart from
   it, the engine analysis; ENGINE-ANALYSIS.md and FEEDBACK-FOR-ENGINE.md say what the upgrade found.
8. HANDOFF is current: U0-U7 ticked, U8 with the owner, the package and its hand-in notes ready.

## 7. Risks

| Risk | The answer |
|---|---|
| 123 releases move behaviour the tests depend on: hashes, pad timings, pixels. | Keep the old look first (3.1); change one thing at a time; re-record a hash only with its cause; D21's re-runs. |
| The bot's known limits shift (HANDOFF, *Known limits*). | The gym, both ways, shows it; a new limit is fixed, or kept with a DECISIONS entry, never hidden. |
| The bigger engine costs frames, and the perf gate was already over on three rows in PR 5's container. | Read against M2's build in the same container, interleaved; the owner's call recorded if it stays over. |
| The translations of about 117,000 characters come near the 25 MiB limit. | `dev.` for developer text; the size measured; the hand-in names which sets fit. |
| The hub's pages move during the phase. | Vendored with their versions, re-read at each milestone; a newer page wins, logged. |
| A moment that isn't the same on every copy. | Set-up only from `AIHub.rng(info.moment)` and the seed; the two-copy test; the bot clears each on three seeds. |
| D3 and `hub:model`. | Stamped into the package only (3.2); the owner may amend D3. |
| The container's Chromium outgrows Playwright 1.56.1. | Bump the pin (CI installs its own Chromium by the pin), with a DECISIONS entry. |

## 8. Out of this phase
Recorded in D52, each with its way back in:
- **Shared world** (GTA2's network deathmatch, tag and race), and split-screen: the next modes, as a plan of their own.
- **Translating:** the hub's step when the game comes in, or the owner's ask.
- **Upstream's other modules** (`mode7.js`, `drive.js` and the rest) and the 3D engine: MOTOR has its own, and taking
  them would be a rewrite, not an upgrade.
- **Touch controls:** phones keep the kiosk and attract mode (GOAL.md).

## 9. The /goal prompt

Paste it into a new session at the effort you choose (this run used max; PLAN.md 16 recommends xhigh). It is plain
ASCII and under the 4,000-character limit for `/goal`; `npm test`'s goal-sync step checks that, and that it is identical
to HANDOFF's copy. Add `ultracode` to allow bounded workflows where section 0 says.

```
/goal Upgrade GRAND THEFT MOTO (ID GrandTheftMoto-5S) in michaelcrosato/gta25-cco55-my-3d2dge to the latest my-3D2dge release and make it ready to go live on 52in1, exactly as PLAN-52IN1.md specifies: milestones U0-U8, in order. Read PLAN-52IN1.md first (if your branch lacks it, merge origin/claude/bold-lamport-9qcz4q), then docs/HANDOFF.md and its reading list. PLAN.md stays the contract for everything else; every scope change goes through docs/DECISIONS.md.

Sources: the engine at github.com/michaelcrosato/my-3d2dge (vendor its newest release when U1 starts and record which in DECISIONS). The hub's protocols in michaelcrosato/52in1, lib/hub/ (also https://52in1.com/lib/hub/): README.md (AI Hub Session Protocol v1), catalogue.md (AI Hub Catalogue v1) and languages.md (AI Hub Languages v1, its Building part), with catalogue-check.mjs and the harness. Where a page has moved past the plan, the page wins: log it in DECISIONS.

The work: U0 the hub's files vendored and checked; U1 the engine upgraded (patches re-applied or retired, PATCHES.md current, every merged mission and activity re-run); U2 the catalogue's head, the whole window at every shape, the frame's rules; U3 the player's volumes and the DualSense through the hub; U4 the session layer and a parallel round; U5 at least eight moments, each cleared by the bot; U6 every word players read a line through E.t, with the Language menu and the three test languages; U7 the package, the covers, the checker and the harness, and the release docs; U8 the go-live, which is the owner's.

Rules: GOAL.md's still hold (the engine patched only per PLAN.md 12, with GTM-PATCH markers; MOTOR in src/motor, content in src/game; no runtime dependency, network or binary asset; a deterministic, view-independent, headless-testable simulation; the controller-first 10-foot UI; attract mode). Outside a 52in1 session the game plays exactly as before. No model identifiers in repository files (D3): hub:model is stamped into the package only. Translate nothing unless the owner asks. Nothing reaches 52in1 (no ingest, no push there) without the owner's go-ahead in this session.

Along the way: fix every problem you find where it lives, with a test that failed before the fix, in its own commit. Take small improvements that are easy and safe (no change to how the game plays, proved by a test or a screenshot you read), each in its own commit and listed in PROGRESS.md. Put anything bigger in HANDOFF for the owner.

Process: work on this session's branch, cut from main, in a draft PR to main with CI green. Commit each green step only when npm test exits 0, with dist/index.html rebuilt, and push. Close each milestone with npm run test:full passing alone on its last commit, its evidence in PROGRESS.md and its box ticked in HANDOFF. Read your own screenshots and fix every look note.

Done when U0-U7 are ticked, PLAN-52IN1.md section 6 holds on the PR's head, and U8 is with the owner with the package ready. End each milestone with a chat report (what changed, the evidence, the PR link); the last also gives the checker's and the harness's results and the steps that put the game on 52in1.
```

// The Source Information block and the engine-analysis summary: one source for the built page's header comment, the
// in-game Credits & About screen and the docs. Plain data with no imports, so tools/build.mjs can read it in Node.
// Model identifiers stay out of repository files (an environment rule); each run's chat report names the model.

/** [label, value] rows, in the order the brief lists them */
export const SOURCE_INFO = [
  ['Initial Date', '2026-10-17 (UTC): the first prompt of the planning session'],
  ['SOURCE', 'Grand Theft Auto 2 (PC, 1999; DMA Design / Rockstar Games), with depth, features and gameplay drawn from Grand Theft Auto V (2013; Rockstar North); my-3D2dge 2D pixel style; views isometric (primary), top-down (secondary) and side scrolling with depth (Mode 7)'],
  ['GAME ENGINE', 'my-3D2dge v0.108.11, commit d033d37c4378b04a646356f2cbfd095ebd7c0994 (2026-11-20), https://github.com/michaelcrosato/my-3d2dge (MIT), vendored and extended by MOTOR; the game was built on v0.46.1 (cfa866aa45474868350cad1a7fc015e612f9305f, 2026-10-15) and upgraded for 52in1'],
  ['Environment', 'Claude Code (2.1.302 when the run began, 2.1.309 at the slice\'s end, 2.1.311 at L1-L8\'s, 2.1.332 at the 52in1 phase\'s U6) in Anthropic\'s managed cloud environment (claude.ai/code remote sessions, started from the Claude desktop app); Linux (Ubuntu 24.04.5 LTS, x86_64); Node.js 22.22.0 (22.23.5 in the 52in1 phase); headless Chromium (Playwright 1.56.1) for the tests: 141 for the slice, 153 from L1 on, 158 in the 52in1 phase; Electron 44.11.6 (44.7.0 until the 52in1 phase took the security release) for the desktop wrapper, run and packed by CI, and in the 52in1 phase run in the container too; the game targets desktop browsers, on its own page and on 52in1'],
  ['Model and Effort Level', 'AI lab: Anthropic. Effort: max, for the planning and every implementation session of the slice (M0-M13), with ultracode for the fan-outs; xhigh for the run after it (L1-L8, one session), confirmed from its metadata; xhigh for the 52in1 phase (U0-U7, one session; its plan written at max), with ultracode for its fan-outs. The exact model is named in each session\'s chat report, and for 52in1 stamped into the package\'s hub:model alone, never into a file here (this environment keeps model identifiers out of repository files)'],
];

/** the engine analysis in a few lines (docs/ENGINE-ANALYSIS.md has it all); kept separate from SOURCE_INFO */
export const ENGINE_SUMMARY = [
  'Used: the exact fixed-step loop and headless stepping (every test runs the real game in Node); scenes and fades; the pixel primitives, colours, textures and font; TileMap for the buildings; the depth-sorted renderer and the iso view; canvas lighting; particles; Humanoid rigs with mocap, Mover and ACTIONS; sees, hears and Suspicion; Bullets, Attack and Combo; the input with DualSense detection and rumble; ChipAudio and its buses, which 52in1\'s volumes reach; store and settings; E.t and E.lang for every word players read, with the three test languages and the device\'s font for the letters the pixel font lacks; the session recorder and the checker. The stress test\'s side scrolling with depth became MODE 7, and the shooter kit\'s one-point lean became TOP-DOWN.',
  'Not used: the agent edition, the 3D engine, the platformer kit, the whole-map floor bake, E.Shell and the HTML menus (not readable at 10 feet), the orthographic top-down view, circle bodies for cars, music() for the radio, GPU lighting, the DualSense module (MOTOR drives the pad itself, by WebHID or through 52in1). Six patches, each recorded with its upstream issue text: five of the original seven carried onto v0.108.11, two retired for upstream\'s own (its audio buses and weapon registry), one new for 52in1\'s shared storage.',
  'One change: make the world scale - a streamed TileMap with bounded caches. Upstream has since baked floors per chunk on demand and found walls within the view; the wall cache bounded by pixels, the solids indexed by place and cells with space under bridges are still this game\'s patches, there only because the map is a city.',
];

/** the engine's credit and its licence, as the Credits & About screen shows them */
export const ENGINE_CREDIT = [
  'my-3D2dge v0.108.11 by Michael Crosato: https://github.com/michaelcrosato/my-3d2dge. Vendored in vendor/my-3d2dge, patched only where vendor/my-3d2dge/PATCHES.md says, and extended by MOTOR, this game\'s own layer.',
  'MIT License. Copyright (c) 2026 Michael Crosato.',
  'Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:',
  'The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.',
  'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.',
];
/** the game's own credit */
export const GAME_CREDIT = [
  'An original game in the spirit of Grand Theft Auto 2, with depth drawn from Grand Theft Auto V. Lowtown, Ironside and Glass Heights, their people, their gangs, the vehicles, the radio and every line are made up for it: no names, logos, music or text from those games.',
  'Every picture and sound is drawn and played by code at run time: no image or audio files.',
  'Published on 52in1 (52in1.com), where it plays on its own and in 52in1\'s sessions, one to four players at a time, each on their own copy of the city.',
  'The page carries 52in1\'s session client unmodified, by the 52in1 authors: MIT License, Copyright (c) 2026 the 52in1 authors, with the same permission notice as the engine\'s above. In a 52in1 session it connects the game to the round.',
];

/** the game's identity */
export const GAME = { title: 'GRAND THEFT MOTO', id: 'GrandTheftMoto-5S', tagline: 'If it has a motor, it\'s yours.' };

/** the page's card on 52in1's wall (AI Hub Catalogue v1, PLAN-52IN1.md 3.2): the build writes each as a tag at the top of
 *  <head>, in the catalogue's order. hub:model and hub:effort are stamped into the package alone (tools/package.mjs:
 *  no model identifier in the repository, D3); the game-lines block with U6 */
export const HUB = {
  name: 'Grand Theft Moto', tagline: GAME.tagline,
  description: 'An open-city crime game in isometric pixel art, after Grand Theft Auto 2: steal any car, take jobs from payphones and rise with seven gangs across three districts.',
  themeColor: '#ff7a2a',   // (the middle of MOTO's gradient on the title)
  type: 'Game', genre: 'Action', tags: ['isometric', 'pixel art', 'open world', 'crime', 'gamepad'],
  controls: 'WASD or left stick to move and drive; mouse or L2+right stick to aim; click or R2 to fire; E or Triangle to get in or out; Esc or Options to pause',
  harness: 'Claude Code', source: 'Grand Theft Auto 2', series: 'Grand Theft Auto',
  dualsense: ['light bar', 'adaptive triggers', 'haptics'],   // (U3: by WebHID on its own page, through the hub's channel inside 52in1)
  // 52in1's sessions (AI Hub Session Protocol v1, U4, U5): the online modes, and the card before a round (goal 60, howto 80);
  // moments' own card (the first moment's: each after it has the hub's cue, its verb and goal from its hub:moment tag)
  multiplayer: 'parallel 1-4, moments 1-4',
  session: { players: '1-4', mode: 'parallel', goal: 'Cause the most mayhem before time runs out', howto: 'WASD or left stick to move; mouse or L2+right stick to aim; click or R2 to fire', minutes: 3 },
  modes: { moments: { goal: 'Clear three short stretches of the city, one after another', howto: 'WASD or left stick to move and steer; click or R2 to fire', minutes: 3 } },
};

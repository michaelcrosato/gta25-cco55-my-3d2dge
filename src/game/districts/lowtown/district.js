// Lowtown, Motopolis (PLAN.md 9.1): 160 x 160 tiles. Palm Terraces (north-west) and Neon Mile (north-east) above the
// Loop's avenue; Brickyard (west) and Harborfront (east) below it, down to the canal and across it to the sea. The L
// runs down the central avenue at z 112 (D17: clear of the tallest truck on the Loop); the Loop rings the middle at z 64, with a ramp off each corner and an
// unfinished stub over the construction site (the Loop gap). Three bridges cross the canal; the eastern one draws up.
// Landmarks are in landmarks.js; the neighbourhoods' looks in styles.js.
import { def, lines, english } from '../../../motor/index.js';
import { STYLES, HOODS } from './styles.js';
import LINES from './district.lines.json' with { type: 'json' };
const T = lines(LINES, 'district.lowtown.district');   // (its words: district.lines.json, U6)
// (its name a Line, shown where it is drawn: MOTOR's shape asks a string of a name, so the spec registers with the
// line's English and carries the Line once registered)
const defNamed = (kind, id, spec) => Object.assign(def(kind, id, { ...spec, name: english(spec.name.line) }), { name: spec.name });

const EMBANKMENT = { h: 32, top: '#5a6a4a', side: '#7a7468', face: 'stone', roof: 'grass' };

const NS = (at, from, to, kind = 'street', name = '', oneway) => ({ axis: 'y', at, from, to, kind, name, oneway });
const EW = (at, from, to, kind = 'street', name = '', oneway) => ({ axis: 'x', at, from, to, kind, name, oneway });

defNamed('districts', 'lowtown', {
  name: T('name'), size: [160, 160], seed: 1999, storey: 24, career: true,
  hoods: HOODS, styles: STYLES,
  hoodMap: [[0, 0, 79, 76, 'palm'], [80, 0, 159, 76, 'neon'], [0, 77, 79, 159, 'brick'], [80, 77, 159, 159, 'harbor']],
  water: [
    { rect: [0, 152, 159, 159], kind: 'sea' }, { rect: [154, 0, 159, 151], kind: 'sea' },
    { rect: [140, 108, 153, 151], kind: 'harbour' }, { rect: [0, 124, 139, 131], kind: 'canal' },
  ],
  roads: [
    // north to south. The streets are one-way (a car parks at the right-hand curb, the lane keeps left of it); the two
    // avenues are two-way. Terrace Road, Seawall Drive, Brick Lane and Gnome Row make a clockwise ring; the streets
    // inside it alternate, and south of the canal Dock Road comes down, Wharf Street runs west and Chapel Street goes
    // back up, so every street can be driven to and away from (the stubs at the district's edges aside)
    NS(6, 2, 122, 'street', 'Gnome Row', 'N'), NS(32, 2, 151, 'street', 'Chapel Street', 'N'), NS(56, 2, 122, 'street', 'Palm Walk', 'S'),
    NS(80, 2, 151, 'avenue', 'Motor Avenue'), NS(104, 2, 122, 'street', 'Marquee Street', 'N'), NS(128, 2, 151, 'street', 'Dock Road', 'S'),
    NS(149, 2, 104, 'street', 'Seawall Drive', 'S'),
    // west to east
    EW(6, 2, 151, 'street', 'Terrace Road', 'E'), EW(30, 2, 151, 'street', 'Sunset Strip', 'W'), EW(54, 2, 151, 'street', 'Lantern Lane', 'E'),
    EW(78, 2, 153, 'avenue', 'Loop Avenue'), EW(102, 2, 151, 'street', 'Brick Lane', 'W'), EW(118, 2, 137, 'street', 'Canal Street', 'W'),
    EW(140, 2, 137, 'street', 'Wharf Street', 'W'),
  ],
  decks: [
    { id: 'loop', kind: 'road', z: 64, width: 6, lanes: 4, closed: true, path: [[32, 78], [128, 78], [128, 102], [32, 102]], pillarEvery: 4,
      ramps: [{ at: [32, 78], dir: 'W', length: 16 }, { at: [128, 78], dir: 'E', length: 14 }, { at: [32, 102], dir: 'W', length: 16 }, { at: [128, 102], dir: 'E', length: 14 }] },
    { id: 'loop-gap', kind: 'road', z: 64, width: 4, lanes: 2, path: [[29, 91], [16, 91]], pillarEvery: 4, openEnd: true },
    // (a station's name is its identity, which the transit, the trains and the bot compare; its label, a Line, is what
    // the game shows: MOTOR's Transit gives it by the name, label(name), to the L's prompts and the L Courier's stops)
    { id: 'L', kind: 'rail', z: 112, width: 3, lanes: 2, path: [[80, 3], [80, 150]], pillarEvery: 4,
      stations: [{ name: 'Palm', label: T('station.palm'), rect: [76, 12, 84, 23] }, { name: 'Neon Mile', label: T('station.neon_mile'), rect: [76, 38, 84, 49] },
        { name: 'Brickyard', label: T('station.brickyard'), rect: [76, 86, 84, 97] }, { name: 'Harbor', label: T('station.harbor'), rect: [76, 136, 84, 147] }] },
  ],
  walls: [
    // the embankments round the north and west edges (Loop Avenue's way on west to Ironside cut back out of it: openings)
    { rect: [0, 0, 159, 1], type: EMBANKMENT }, { rect: [0, 2, 1, 151], type: EMBANKMENT },
    // the sea wall across Loop Avenue's east end, where it stops at the bay (the Causeway's place, EXPANSION.md): a road
    // run out into the water had taken a job's Medic, driven on past its end, with it
    { rect: [154, 73, 154, 85], type: { h: 12, top: '#a8a49a', side: '#7a7468', face: 'stone', roof: 'slab' } },
  ],
  props: { lampEvery: 6, clutter: .3 },
  // the west bridge (EXPANSION.md 2.1): Loop Avenue goes on west over the canal to Ironside, closed by the Gnomes'
  // strike (the embankment across the avenue's end, and the notice on it) until The Big Withdrawal is done. Open, the
  // embankment's two columns at the avenue's end are its gate, cut back out once the city is laid out (its blocks, lots
  // and props as they were); one comes in from Ironside eastbound, short of Gnome Row
  // The Loop Causeway (EXPANSION.md 2.1, X5): Loop Avenue goes on east from the sea wall across the bay to Glass
  // Heights, shut (the sea wall, the notice on it) until Blackout is done. Open, the sea wall's column across the
  // avenue's end is cut back out as the Causeway's first span, its gate, the deck going on out over the bay to the
  // map's edge (the road had stopped at the water), railed as Glass Heights' end is; one comes in from Glass Heights
  // westbound
  openings: [{ rect: [0, 74, 1, 82], surface: 'road', crossing: 'west-bridge' }, { rect: [0, 72, 1, 73], surface: 'walk', crossing: 'west-bridge' }, { rect: [0, 83, 1, 84], surface: 'walk', crossing: 'west-bridge' },
    { rect: [154, 72, 159, 84], surface: 'bridge', crossing: 'causeway', rails: [[154, 72, 159, 72], [154, 84, 159, 84]] }],
  crossings: [{ id: 'west-bridge', label: T('crossing.west_bridge'), to: 'ironside', via: 'east-bridge', gate: [0, 72, 1, 84], dir: 'W', arrive: [2, 80], opens: 'heist_big_withdrawal' },
    { id: 'causeway', label: T('crossing.causeway'), to: 'glass-heights', via: 'causeway-west', gate: [154, 72, 154, 84], dir: 'E', arrive: [151, 76], opens: 'heist_blackout' }],
  signs: [{ rect: [0, 75, 1, 81], text: T('sign.bridge_closed'), color: '#ff5a3a', h: 32, low: true, gate: 'west-bridge' },
    // (the Causeway's a board on posts on the sea wall's top, h its height: on the wall's face, its west, the ISO
    // camera from the south-east had seen half of it past the wall)
    { rect: [154, 75, 154, 81], text: T('sign.causeway_closed'), color: '#ffd23a', h: 12, billboard: true, gate: 'causeway' }],
  // Dock Road's bridge over the canal lifts for the boats (PLAN.md 9.1): its span, sidewalks and all
  drawbridges: [{ id: 'dock', rect: [124, 124, 132, 131], axis: 'y' }],
  // a loop through all four neighbourhoods on the streets, under the Loop twice (perf runs, the attract camera)
  // pickups (PLAN.md 8.12): health by the hospital and the safehouse, armour by the precinct and the marina,
  // weapons where their kind of trouble lives (Molotovs at the gas station, grenades on the container yard...), bribes
  pickups: [
    { kind: 'health', amount: 50, at: [21, 74], respawn: 60 }, { kind: 'health', amount: 50, at: [24, 50], respawn: 60 },
    { kind: 'armor', amount: 50, at: [94, 74], respawn: 90 }, { kind: 'armor', amount: 50, at: [136, 118], respawn: 90 },
    { kind: 'weapon', item: 'partystarter', amount: 3, at: [44, 20], respawn: 120 }, { kind: 'weapon', item: 'pineapple', amount: 3, at: [112, 100], respawn: 120 },
    { kind: 'weapon', item: 'buzzsaw', amount: 60, at: [30, 100], respawn: 120 }, { kind: 'weapon', item: 'slugger', amount: 1, at: [46, 75], respawn: 120 },
    { kind: 'weapon', item: 'persuader', amount: 12, at: [96, 98], respawn: 150 }, { kind: 'weapon', item: 'hotmess', amount: 100, at: [15, 94], respawn: 180 },
    { kind: 'weapon', item: 'zapomatic', amount: 30, at: [92, 54], respawn: 180 }, { kind: 'weapon', item: 'boomtube', amount: 3, at: [148, 145], respawn: 240 },
    { kind: 'ammo', item: 'snub38', amount: 24, at: [58, 32], respawn: 60 }, { kind: 'cash', amount: 75, at: [82, 80], respawn: 300 },
    // police bribes (PLAN.md 8.13: a star off), one in an alley of each neighbourhood
    { kind: 'bribe', at: [144, 13], respawn: 120 }, { kind: 'bribe', at: [68, 61], respawn: 120 }, { kind: 'bribe', at: [116, 134], respawn: 120 }, { kind: 'bribe', at: [6, 134], respawn: 120 },
  ],
  tour: [[32, 30], [128, 30], [128, 118], [32, 118]],
  zones: [
    { kind: 'patrol', rect: [80, 0, 159, 76], name: 'Neon Mile beat' }, { kind: 'patrol', rect: [0, 0, 79, 76], name: 'Palm beat' },
    { kind: 'patrol', rect: [0, 77, 159, 151], name: 'Docks beat' },
    { kind: 'noSpawn', rect: [140, 108, 159, 159] }, { kind: 'noSpawn', rect: [0, 124, 139, 131] },
  ],
});

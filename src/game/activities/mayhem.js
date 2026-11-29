// MAYHEM (PLAN.md 9.5; EXPANSION.md 5): the rampages, Lowtown's three, Ironside's and Glass Heights'. Each starts on foot at its skull
// marker in a gang's corner of town, hands
// over its weapon (the stage's alone: the player's own come back after) and counts against the clock:
//   - Zap Rats: the Zap-O-Matic among the Harbor Rats on the Fish Market's quay and round it (its arc chains through a
//     huddle; four zaps in a row kill). Any Rat zapped down counts, the city's own too;
//   - Bat Saints: the Lowtown Slugger on the Chrome Saints' car meet round the fountain on Marquee Plaza: beaten to
//     half, a car's tank catches (stand back: it goes up a few seconds later);
//   - Boom Gangs: the Boom Tube on gang vehicles parked round the L depot, all three gangs'. Any gang vehicle blown
//     up counts, the city's own too;
//   - Nail the Scrappers (Ironside, X4): the Nail Gun on the Rust Monks' crane trucks parked round the Scrap
//     Cathedral. Any Scrapper wrecked or set burning counts, the city's own too.
//   - Flare the Limos (Glass Heights, X7): the Flare Gun on the Velvet Syndicate's limos parked round the Velvet Casino.
//     Any Velvet limo set burning counts, the city's own too.
// While a rampage runs the precinct turns a blind eye (no stars), and the gang it's against keeps its own out of it
// (the city's members don't come running, and a stray costs no respect: the rampage's price is its own); however it
// ends, both are lifted. Proves: MAYHEM's frame (a skull, a weapon, a count, a clock), kills counted by the BUS, a
// stage's loadout alone.
import { defActivity, lines } from '../../motor/index.js';
import LINES from './mayhem.lines.json' with { type: 'json' };
const T = lines(LINES, 'act.mayhem');   // (its words: mayhem.lines.json, U6)

const SKULL = { name: T('skull'), color: '#ff3a3a' };
// an op held beside the count: the stars held at none while the rampage runs (lifted however it ends)
const blindEye = m => Object.assign(m.waitUntil(() => false), { start: mm => mm.wanted.cap(0), end: mm => mm.wanted.clear() });
// a spot near p a body can stand on: a walkable cell with nothing solid on it
function clearSpot(m, p) {
  const C = m.city, tile = C.T, map = C.map;
  for (let r = 0; r <= 96; r += 8) for (let k = 0; k < (r ? 12 : 1); k++) {
    const a = k / 12 * Math.PI * 2, x = p[0] + Math.cos(a) * r, y = p[1] + Math.sin(a) * r;
    if (!C.walkable(Math.floor(x / tile), Math.floor(y / tile))) continue;
    if (map.solidsNear && map.solidsNear(x, y, 12).some(s => !s.deck && s.top > 4 && Math.abs(x - s.x) < s.hx + 9 && Math.abs(y - s.y) < s.hy + 9)) continue;
    return [Math.round(x), Math.round(y)];
  }
  return p;
}
// a rampage: spec { title, district (Lowtown's when unsaid), at (its skull: a point of interest, or a point), brief, kit (the loadout), need, secs, label, tag (the
// targets the bot is pointed at), text, gangs (whose members keep out of it), peace (no turf war breaks out while it
// runs: where three gangs' turfs meet), spawn(m) (its targets, made once a try),
// listen(m) (its BUS listeners), count(m) (how many so far), lines, done (the line once it's over), rewards }
/** each rampage's spec by its id (its count, label and tag: what a 52in1 moment of it reads, src/game/moments/) */
export const RAMPAGES = {};
function rampage(id, S) {
  RAMPAGES[id] = S;
  defActivity(id, {
    title: S.title, kind: 'mayhem', district: S.district || 'lowtown', start: { at: S.at, foot: true, radius: 20 }, brief: S.brief, rewards: S.rewards,
    bonus: [{ id: 'fast', text: T('bonus.fast', { spare: String(S.spare) }), check: m => (m.data.left ?? 0) >= S.spare }],
    stages: [{
      id: 'rampage',
      setup(m) {
        if (m.dist(S.at) > 300) m.place('player', clearSpot(m, m.at(S.at)));   // (a deep link: at the skull)
        m.loadout({ ...S.kit, health: 100, armor: 100, only: true });
        for (const g of S.gangs) m.truce(g);
        if (S.peace) m.peace();
        m.data.city = 0; m.data.count = 0; m.data.need = S.need; m.data.label = S.label; S.spawn(m);   // (count, need, label: what a 52in1 round reads, PLAN-52IN1.md U4)
        if (S.listen) S.listen(m);
      },
      *run(m) {
        yield m.say(S.lines, SKULL);
        const tm = m.timer(S.secs, { label: T('count', { label: S.label, n: '0', need: String(S.need) }) });
        // (the count and the clock's seconds left kept each step: what a 52in1 round reports, however it ends)
        const count = Object.assign(m.waitUntil(mm => { const n = Math.min(S.need, S.count(mm)); mm.data.count = n; mm.data.left = tm.left; tm.label = T('count', { label: S.label, n: String(n), need: String(S.need) }); return n >= S.need; }), {
          nav: mm => { const P = mm.mover; let b = null, bd = 1e9; for (const a of mm.tagged(S.tag)) { if (a.dead || a.wrecked || (a.damage && a.damage.burning)) continue; const d = Math.hypot(a.x - P.x, a.y - P.y); if (d < bd) { bd = d; b = a; } } return b; },
          start: mm => { mm.objective(S.text, { hint: { kind: 'kill', targets: S.tag } }); for (const a of mm.tagged(S.tag)) mm.marker(a, { color: '#ff3a3a', ring: false }); },
        });
        yield m.first([blindEye(m), count]);
        m.data.left = tm.left; tm.stop();
        yield m.say([S.done], SKULL);
      },
    }],
  });
}
const dead = a => a.dead || a.out;
const blown = v => v.wrecked || !!(v.damage && v.damage.burning);

// ---- Zap Rats: the Harbor Rats round the Fish Market, in huddles of three spread over the harbour's blocks, each a
// good way from the next (no huddle hears another's fight); a huddle comes at the player once they're close (or it's
// hurt), fists and a bat
const RAT_HUDDLES = [[1220, 1360], [1480, 1300], [1760, 1350], [2000, 1400], [1270, 1610], [1800, 1620], [1200, 1850], [1460, 1850], [1720, 1840], [1990, 1840]];
rampage('mayhem_zap_rats', {
  title: T('zap_rats.title'), at: 'fish-market', brief: [T('zap_rats.brief.1'), T('zap_rats.brief.2')],
  kit: { weapons: ['zapomatic'], ammo: { zapomatic: 200 }, select: 'zapomatic' }, need: 24, secs: 90, spare: 20, label: T('zap_rats.label'), tag: 'rat',
  text: T('zap_rats.obj'), lines: [T('say.mayhem'), T('zap_rats.say')], done: T('zap_rats.done'),
  rewards: { cash: 2000, respect: { rats: -10 } }, gangs: ['rats'],
  spawn(m) {
    if (m.tagged('rat').length) return;
    RAT_HUDDLES.forEach((c, i) => { for (let k = 0; k < 3; k++) {
      const p = clearSpot(m, [c[0] + (k % 2) * 20 - 10, c[1] + (k >> 1) * 20 - 10]);
      m.spawn.ped(k === 0 && i % 2 ? 'rat-enforcer' : 'rat-grunt', p, { tag: 'rat', role: 'enemy', alert: 110, weapons: k === 2 ? ['fists', 'slugger'] : ['fists'], health: 100, armor: 0, facing: m.rng.next() * 6.28 });
    } });
  },
  listen(m) { m.on('kill', e => { if (e.by !== m.player.id) return; const b = m.byId(e.target); if (b && b.gang === 'rats' && b.owner !== 'mission') m.data.city++; }); },
  count: m => m.tagged('rat').filter(dead).length + (m.data.city || 0),
});

// ---- Bat Saints: the Chrome Saints' car meet, eight rides in a ring round the fountain on Marquee Plaza, noses in; a
// car beaten to half its health catches fire (and goes up a few seconds later). The ring is wide enough that a car
// going up neither sets off its neighbours (a blast's chain reach) nor sets them alight, and off the streets: the
// meet's on the plaza, not at the curbs, where the city's own parked cars (a fed sedan, an ambulance, a cruiser) went
// up with them one after another round the player. And wide enough that from a car's inner end there's room to run
// clear of its blast before the fountain (on a tighter ring the player ran back into the fountain 69 u from a car,
// and burned)
const FOUNTAIN = [1864, 296], RING = 118, SKULL_AT = [1864, 344];   // (the skull on the plaza south of the fountain: the plaza's point of interest is the fountain's middle, which no one can stand within 20 of)
const SAINT_SPOTS = [0, 1, 2, 3, 4, 5, 6, 7].map(k => { const a = (k + .5) * Math.PI / 4; return [Math.round(FOUNTAIN[0] + Math.cos(a) * RING), Math.round(FOUNTAIN[1] + Math.sin(a) * RING)]; });
rampage('mayhem_bat_saints', {
  title: T('bat_saints.title'), at: SKULL_AT, brief: [T('bat_saints.brief.1'), T('bat_saints.brief.2')],
  kit: { weapons: ['slugger'], select: 'slugger' }, need: 7, secs: 150, spare: 30, label: T('bat_saints.label'), tag: 'scar',
  text: T('bat_saints.obj'), lines: [T('say.mayhem'), T('bat_saints.say')], done: T('bat_saints.done'),
  rewards: { cash: 2000, respect: { saints: -10 } }, gangs: ['saints'],
  spawn(m) {
    m.clearSpot(FOUNTAIN, 100);   // (the meet's marshals clear the plaza: Channel 6's SkyCam off its pad by the fountain, inside the ring, kept out of it till the meet's over and back when nobody's looking; left there, a swing at a Saint caught it, it burned, and its blast and its wreck finished the job)
    if (m.tagged('scar').length) return;
    SAINT_SPOTS.forEach((p, i) => m.spawn.vehicle(i % 3 === 2 ? 'zephyr' : 'saint', p, { tag: 'scar', heading: Math.atan2(FOUNTAIN[1] - p[1], FOUNTAIN[0] - p[0]), gang: 'saints', color: i % 2 ? '#c8c8d0' : '#5af0ff' }));
  },
  // (beaten to half, a car's tank catches: it goes up a few seconds later)
  listen(m) { m.on('hit', e => { const v = m.tagged('scar').find(q => q.id === e.target); if (v && !blown(v) && v.damage.share <= .5) v.damage.flip(); }); },
  count: m => m.tagged('scar').filter(blown).length,
});

// ---- Boom Gangs: the gangs' wheels double-parked all round the L depot's block, all fair game for the Boom Tube: in
// the lanes of Brick Lane, Palm Walk, Canal Street and Motor Avenue next the depot (each on the lane running its
// street's way, 75 u and more from the next: past a blast's chain reach), the skull in the depot's yard among them.
// From the yard there's nothing but a sidewalk between the player and any of them: no parked car, no lane of traffic.
// (Elsewhere, it went badly: across the street on the lots, a car parked at the curb between hid them, and the bot
// side-stepped there for a minute and more; rockets at cars going by flew on past them; crossing the avenues to its
// targets the bot put rockets into the traffic and the emergency services' cars beside it, and the blasts killed it)
const GANG_CARS = [
  { def: 'zephyr', gang: 'saints', at: [1000, 1650], h: 180 }, { def: 'brute', gang: 'gnomes', at: [1075, 1650], h: 180 }, { def: 'hauler', gang: 'rats', at: [1150, 1650], h: 180 },
  { def: 'saint', gang: 'saints', at: [914, 1700], h: 90 }, { def: 'retiree', gang: 'gnomes', at: [914, 1800], h: 90 },
  { def: 'brute', gang: 'gnomes', at: [1000, 1906], h: 180 }, { def: 'zephyr', gang: 'saints', at: [1075, 1906], h: 180 }, { def: 'hauler', gang: 'rats', at: [1150, 1906], h: 180 },
  { def: 'retiree', gang: 'gnomes', at: [1266, 1720], h: 90 }, { def: 'saint', gang: 'saints', at: [1266, 1820], h: 90 },
];
rampage('mayhem_boom_gangs', {
  title: T('boom_gangs.title'), at: 'l-depot', brief: [T('boom_gangs.brief.1'), T('boom_gangs.brief.2')],
  kit: { weapons: ['boomtube'], ammo: { boomtube: 30 }, select: 'boomtube' }, need: 9, secs: 120, spare: 25, label: T('boom_gangs.label'), tag: 'gcar',
  text: T('boom_gangs.obj'), lines: [T('say.mayhem'), T('boom_gangs.say')], done: T('boom_gangs.done'),
  rewards: { cash: 2500, respect: { saints: -5, rats: -5, gnomes: -5 } }, gangs: ['saints', 'rats', 'gnomes'],
  spawn(m) {
    if (m.tagged('gcar').length) return;
    for (const c of GANG_CARS) { const q = m.lane(c.at, c.h * Math.PI / 180); m.spawn.vehicle(c.def, q, { tag: 'gcar', heading: q.heading, gang: c.gang }); }
  },
  listen(m) { m.on('vehicleDestroyed', e => { if (e.by !== m.player.id) return; const v = m.byId(e.vehicle); if (v && v.gang && v.owner !== 'mission') m.data.city++; }); },
  count: m => m.tagged('gcar').filter(blown).length + (m.data.city || 0),
});

// ---- Nail the Scrappers (Ironside, EXPANSION.md 5, X4): the Rust Monks' Scrappers parked round the Scrap Cathedral's
// block, in the lanes of Forge Street, Loop Avenue and Crusher Lane each its street's way (75 u and more apart), one
// in the yard; the skull in the yard's west strip, a sidewalk from Forge Street's three and in nail range of the rest.
// Nails at a truck: about two dozen wreck one (it burns first, and that counts)
const SCRAPPERS = [
  { at: [520, 1000], h: 90 }, { at: [520, 1080], h: 90 }, { at: [520, 1160], h: 90 },
  { at: [600, 936], h: 0 }, { at: [700, 936], h: 0 }, { at: [800, 936], h: 0 },
  { at: [600, 1288], h: 0 }, { at: [700, 1288], h: 0 }, { at: [800, 1288], h: 0 },
];
rampage('mayhem_nail_scrappers', {
  title: T('nail_scrappers.title'), district: 'ironside', at: [640, 1112], brief: [T('nail_scrappers.brief.1'), T('nail_scrappers.brief.2')],
  kit: { weapons: ['nailgun'], ammo: { nailgun: 1200 }, select: 'nailgun' }, need: 8, secs: 90, spare: 30, label: T('nail_scrappers.label'), tag: 'scrapper',
  text: T('nail_scrappers.obj'), lines: [T('say.mayhem'), T('nail_scrappers.say')], done: T('nail_scrappers.done'),
  rewards: { cash: 2500, respect: { monks: -10 } }, gangs: ['monks', 'gnomes', 'volts'],   // (all Ironside's out of it: the Gnomes' beat runs down Forge Street through the targets, and a stray nail had a Gnome beat the player down)
  spawn(m) {
    if (m.tagged('scrapper').length) return;
    for (const c of SCRAPPERS) { const q = m.lane(c.at, c.h * Math.PI / 180); m.spawn.vehicle('scrapper', q, { tag: 'scrapper', heading: q.heading, gang: 'monks' }); }
    m.spawn.vehicle('scrapper', [888, 1096], { tag: 'scrapper', heading: Math.PI / 2, gang: 'monks' });   // (in the yard's east strip)
  },
  listen(m) { m.on('vehicleDestroyed', e => { if (e.by !== m.player.id) return; const v = m.byId(e.vehicle); if (v && v.def.id === 'scrapper' && v.owner !== 'mission') m.data.city++; }); },
  count: m => m.tagged('scrapper').filter(blown).length + (m.data.city || 0),
});

// ---- Flare the Limos (Glass Heights, EXPANSION.md 5, X7): the Velvet Syndicate's limos parked round the Velvet
// Casino's block, in the lanes of Loop Avenue, Velvet Row, Heights Avenue and Casino Row each its street's way (75 u
// and more apart); the skull on the casino's forecourt, in flare range of all but the two round the back. A flare sets a limo burning (that counts),
// and a burning one goes up a while later: keep back
const LIMOS = [
  { at: [704, 880], h: 0 }, { at: [896, 880], h: 0 }, { at: [800, 920], h: 180 },   // (Loop Avenue, staggered: two rows side by side had gone up together)
  { at: [608, 1056], h: 90 }, { at: [608, 1152], h: 90 }, { at: [1040, 1056], h: 270 }, { at: [1040, 1152], h: 270 },
  { at: [704, 1280], h: 0 }, { at: [896, 1280], h: 0 },   // (Casino Row, round the back)
];
rampage('mayhem_flare_limos', {
  title: T('flare_limos.title'), district: 'glass-heights', at: [800, 1000], brief: [T('flare_limos.brief.1'), T('flare_limos.brief.2')],
  kit: { weapons: ['flaregun'], ammo: { flaregun: 40 }, select: 'flaregun' }, need: 7, secs: 90, spare: 25, label: T('flare_limos.label'), tag: 'vlimo',
  text: T('flare_limos.obj'), lines: [T('say.mayhem'), T('flare_limos.say')], done: T('flare_limos.done'),
  rewards: { cash: 2500, respect: { velvet: -10 } }, gangs: ['velvet', 'saints', 'yacht'], peace: true,
  spawn(m) {
    if (m.tagged('vlimo').length) return;
    for (const c of LIMOS) { const q = m.lane(c.at, c.h * Math.PI / 180); m.spawn.vehicle('velvetlimo', q, { tag: 'vlimo', heading: q.heading, gang: 'velvet' }); }
  },
  listen(m) { m.on('vehicleDestroyed', e => { if (e.by !== m.player.id) return; const v = m.byId(e.vehicle); if (v && v.def.id === 'velvetlimo' && v.owner !== 'mission') m.data.city++; }); },
  count: m => m.tagged('vlimo').filter(blown).length + (m.data.city || 0),
});

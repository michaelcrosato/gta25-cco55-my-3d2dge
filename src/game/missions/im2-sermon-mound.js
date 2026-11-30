// IM2 · Sermon on the Mound (EXPANSION.md 4, X3): the Rust Monks' second job. Brother Ferrous preaches from the scrap
// mound in Monk & Sons' crusher yard every Sunday, and the Volt Boys mean to break it up: three waves of them come in
// off Crusher Lane, Zap-O-Matics crackling. The Monks hand over a Nail Gun: hold the yard till the last of them is down.
// Then the raid's Bucket makes off with the collection: take the Monks' car at the gate after it, and stop it (wrecked,
// or caught and stopped). Proves: waves, a chase.
//   The waves come in from the yard's gate on Crusher Lane one after another, each when the last is down; the Bucket
//   runs rings round the yard's block, its crew jeering at the sermon, to shake the player off (X4: it had fled anywhere at all,
//   and the bot's Brute, behind it, met Ironside's worst: wedged at the world's edge, the Bucket waited while the chase
//   stood in a jam at the west bridge's lights for the rest of the hour, three times over in a campaign).
import { defMission, lines } from '../../motor/index.js';
import LINES from './im2-sermon-mound.lines.json' with { type: 'json' };
const T = lines(LINES, 'mission.im2');   // (its words: im2-sermon-mound.lines.json, U6)

const FERROUS = { name: T('who.ferrous'), color: '#d8903a' };
const YARD = [304, 1440], PULPIT = [216, 1488];   // (the crusher yard; the mound Ferrous preaches from)
const HOLD = [288, 1400];   // (where the player stands to hold it: in front of the crusher, the gate in sight)
// each wave's raiders come in off Crusher Lane by the yard's gate, a few steps apart
const WAVES = [
  [[400, 1320], [432, 1304], [464, 1328]],
  [[400, 1312], [440, 1336], [376, 1296], [480, 1312]],
  [[392, 1320], [432, 1304], [472, 1336], [512, 1312]],
];
const CAR = [440, 1272];   // (the Monks' Brute at the gate's curb)
const BUCKET = [520, 1288];   // (the raid's Bucket, waiting on Crusher Lane)
// (its run, round the crusher yard's block: south down Forge Street, west on River Road, north up Picket Row, east on
// Crusher Lane past the gate, and again; Ironside Avenue meets Crusher Lane under the Flyover, and a run by it had gone
// round the whole district, through the west bridge's lights)
const RUN = [[530, 1450], [300, 1618], [94, 1450], [300, 1280]];

function raid(m, i) {
  WAVES[i].forEach((at, k) => m.spawn.ped(k === 3 ? 'volt-enforcer' : 'volt-grunt', at, { tag: 'wave' + i, role: 'enemy', gang: 'volts', attack: true, weapons: ['fists', 'zapomatic'], profile: { range: .5, burst: .5, pause: 1, aimOff: .15 } }));
}

defMission('monks_sermon_mound', {
  title: T('title'), giver: { phone: 'monks' }, gang: 'monks', tier: 2, requires: ['monks_holy_scrap'], district: 'ironside',
  brief: [T('brief1'), T('brief2')],
  rewards: { cash: 4000, respect: { monks: 15, volts: -10 } },
  bonus: [
    { id: 'time', text: T('bonus.time'), check: m => m.elapsed < 300 },
    { id: 'ferrous', text: T('bonus.ferrous'), check: m => { const f = m.one('ferrous'); return !!f && f.vitals.health >= f.vitals.maxHealth; } },
  ],
  stages: [
    { id: 'call', setup() {}, *run(m) {
      yield m.say([T('say1'), T('say2'), T('say3')], FERROUS);
    } },
    {
      id: 'hold',
      // Ferrous on the mound, the player in front of the crusher with a Nail Gun, the waves to come (fresh each try)
      setup(m) {
        for (let i = 0; i < WAVES.length; i++) for (const p of m.tagged('wave' + i)) m.remove(p);
        m.ensure.ped('ferrous', 'monk-enforcer', PULPIT, { name: T('who.ferrous'), facing: -Math.PI / 2, weapons: ['fists'] });
        if (m.dist(YARD) > 160) m.place('player', HOLD);
        m.loadout({ weapons: ['nailgun'], ammo: { nailgun: 800 }, select: 'nailgun', health: 100, armor: 100 });
        m.wanted.clear();
      },
      *run(m) {
        m.allowWanted();   // (the shooting's heat: the Monks' yard, the Monks' business)
        m.wanted.cap(0);
        yield m.say([T('say4')], FERROUS);
        for (let i = 0; i < WAVES.length; i++) {
          raid(m, i);
          yield m.parallel([
            m.say([[T('wave1'), T('wave2'), T('wave3')][i]], FERROUS),
            m.kill('wave' + i, { text: T('obj1', { wave: String(i + 1), waves: String(WAVES.length) }) }),   // (wave k of n: which one, a position, as text)
          ]);
        }
      },
    },
    {
      id: 'bucket',
      // the raid's Bucket on Crusher Lane with the collection, making off; the Monks' Brute at the gate
      setup(m) {
        m.ensure.ped('ferrous', 'monk-enforcer', PULPIT, { name: T('who.ferrous'), facing: -Math.PI / 2, weapons: ['fists'] });
        for (const b of m.tagged('bucket')) m.remove(b);
        const q = m.curb(CAR), car = m.ensure.vehicle('ride', 'brute', q, { heading: q.heading, color: '#a8542a' }); if (car.damage.share < .6) car.damage.repair();
        if (m.dist(YARD) > 400) m.place('player', HOLD);
        const b = m.lane(BUCKET); m.spawn.vehicle('bucket', b, { tag: 'bucket', heading: b.heading, driver: 'volt-grunt', gang: 'volts', drive: { route: RUN, loop: true, style: 'fast' } });
        m.wanted.cap(0);
      },
      *run(m) {
        m.allowWanted();
        yield m.parallel([
          m.say([T('say5'), T('say6')], FERROUS),
          m.chase('bucket', { reach: 72, text: T('obj2'), vehicle: 'ride' }),   // (reach: on its tail with it stopped; the truck's half and the Brute's are 50 between their middles, nose to tail)
        ]);
        m.wanted.cap(5); m.wanted.clear();   // (the heat of the yard and the chase, held back while it lasted, gone with them: the Monks' business; lifted alone, it had come down on the crew as four stars)
        yield m.say([T('say7'), T('say8')], FERROUS);
      },
    },
  ],
});

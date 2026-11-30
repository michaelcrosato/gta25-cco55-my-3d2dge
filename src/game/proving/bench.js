// The mission bench (PLAN.md 8.23): one tiny job per kind of objective, in the Proving Ground's lab, each played by the
// mission bot from its hints alone (the bench zone runs them in turn and its self-test wants every one passed). They pay
// nothing and are never recorded (def('bench', ...): a reel's terms). The lab is 64 x 64 tiles: three avenues each way
// (centre lines at 136, 504 and 872), the safehouse door at (312, 408), the clinic's at (680, 408), the precinct's at
// (312, 600).
// Its words are developer lines (bench.lines.json, U6: dev.proving.bench. ids): each job's title, objectives, choice and
// reason.
import { defBench, lines } from '../../motor/index.js';
import LINES from './bench.lines.json' with { type: 'json' };

const T = lines(LINES, 'dev.proving.bench');   // (its words: bench.lines.json, U6)

const HOME = [312, 408];
// each job starts from the safehouse door on foot, the stars gone, and takes its car away with it when it passes (one
// left at the wheel is the world's: the next job's car would be spawned on top of it at the one curb)
const start = m => { m.wanted.clear(); m.place('player', HOME); };
const job = (id, title, op, play, setup = () => {}, time = 120) => defBench(id, { title, op, time, stages: [{ id: 'go', setup(m) { start(m); setup(m); },
  *run(m) { yield* play(m); for (const v of m.tagged('car')) m.remove(v); } }] });
// a parked car beside the door (a job's own: put back at the curb on a retry), the player at its wheel
const car = (m, def = 'cortez') => { const at = m.curb([360, 420]); const v = m.ensure.vehicle('car', def, at, { heading: at.heading }); return v; };

job('bench_reach', T('reach.title'), 'reach', function* (m) { yield m.reach('hospital', { text: T('reach.go'), foot: true }); });
job('bench_enter', T('enter.title'), 'enter', function* (m) { yield m.enter('car', { text: T('enter.go') }); }, m => { car(m); });
job('bench_deliver', T('deliver.title'), 'deliver', function* (m) {
  yield m.enter('car');
  const to = m.lane([760, 504], 0);
  yield m.deliver({ what: 'car', to: [to.x, to.y], text: T('deliver.go') });
}, m => { car(m); });
job('bench_follow', T('follow.title'), 'follow', function* (m) {
  yield m.enter('car');
  yield m.follow('lead', { text: T('follow.go'), until: mm => mm.stageTime > 25, lose: 520, grace: 8 });
}, m => {
  car(m);
  const pts = [m.lane([320, 136], 0), m.lane([504, 320], Math.PI / 2), m.lane([320, 504], Math.PI), m.lane([136, 320], -Math.PI / 2)].map(q => [q.x, q.y]);
  const at = m.lane([400, 504], Math.PI);
  m.spawn.vehicle('hauler', at, { tag: 'lead', heading: at.heading, driver: 'docker', drive: { route: [pts[2], pts[3], pts[0], pts[1]], loop: true, style: 'calm' } });
});
job('bench_chase', T('chase.title'), 'chase', function* (m) { yield m.chase('runner', { text: T('chase.go') }); }, m => {
  m.loadout({ weapons: ['snub38'], ammo: { snub38: 60 }, select: 'snub38' });
  m.spawn.ped('skater', [HOME[0] + 90, HOME[1] - 10], { tag: 'runner', role: 'flee', health: 30 });
});
job('bench_kill', T('kill.title'), 'kill', function* (m) { yield m.kill('foe', { text: T('kill.go') }); }, m => {
  m.loadout({ weapons: ['snub38'], ammo: { snub38: 60 }, select: 'snub38' });
  for (const dx of [110, 140]) m.spawn.ped('saint-grunt', [HOME[0] + dx, HOME[1] - 6], { tag: 'foe', role: 'enemy', attack: true, health: 30, weapons: ['fists'] });
});
job('bench_protect', T('protect.title'), 'protect', function* (m) {
  yield m.protect('friend', { text: T('protect.go'), until: mm => mm.stageTime > 12 });
}, m => { m.spawn.ped('office', [HOME[0] + 20, HOME[1]], { tag: 'friend', role: 'ally', health: 200 }); });
job('bench_collect', T('collect.title'), 'collect', function* (m) { yield m.collect('parcel', { text: T('collect.go') }); }, m => {
  for (const [dx, dy] of [[70, 0], [150, 4], [100, -40]]) m.spawn.pickup('item', [HOME[0] + dx, HOME[1] + dy], { tag: 'parcel', item: 'parcel' });
});
job('bench_photo', T('photo.title'), 'photo', function* (m) { yield m.photo([HOME[0] + 100, HOME[1]], { text: T('photo.go'), from: [HOME[0] + 20, HOME[1]] }); }, m => {
  m.loadout({ weapons: ['snap'], select: 'snap' });
});
job('bench_evade', T('evade.title'), 'evade', function* (m) {   // (in a car, across town first: the precinct is next door to the safehouse)
  yield m.enter('car');
  const far = m.lane([872, 300], Math.PI / 2);
  yield m.reach([far.x, far.y], { text: T('evade.go'), radius: 60 });
  m.wanted.set(1); yield m.evade({ text: T('evade.lose') });
}, m => { m.allowWanted(); car(m, 'zephyr'); }, 240);
job('bench_race', T('race.title'), 'race', function* (m) {
  yield m.enter('car');
  const line = [m.lane([320, 504], Math.PI), m.lane([136, 320], -Math.PI / 2), m.lane([320, 136], 0), m.lane([504, 320], Math.PI / 2)].map(q => [q.x, q.y]);
  yield m.race(line, { text: T('race.go') });
}, m => { car(m, 'zephyr'); });
job('bench_timer', T('timer.title'), 'timer', function* (m) { m.timer(45, { reason: T('timer.why') }); yield m.reach('hospital', { text: T('timer.go'), foot: true }); });
job('bench_choice', T('choice.title'), 'choice', function* (m) {
  const c = yield m.choice([{ id: 'north', text: T('choice.north') }, { id: 'south', text: T('choice.south') }], { title: T('choice.q'), bot: 'south' });
  yield m.reach(c === 'south' ? 'precinct' : [HOME[0], HOME[1] - 150], { text: c === 'south' ? T('choice.go_south') : T('choice.go_north'), foot: true });
});

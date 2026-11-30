// GV1 · The Comp (EXPANSION.md 4, X6): the Velvet Syndicate's first job, from their payphone on the Velvet Casino's
// forecourt. Madame Velour comps the high rollers who pay and collects from the ones who don't: four markers round the
// Strip tonight, collected in the Syndicate's own black limo. Two of them pay at the window (Mrs. Pomeroy at Spray &
// Pray Heights, the Riviera's night manager); two run (Lucky Lou on Velvet Row, Dr. Vane at the Grand Palms): out of
// the limo after them on foot, put them down (fists: dead men pay no debts) and they pay. Then the limo back to the
// casino. Proves: foot chases, takedowns.
//   Each stage's setup restores what it needs: the limo (kept: the job's own) and the player at its wheel near the
//   stop before, the debtor at his door.
import { defMission, lines } from '../../motor/index.js';
import LINES from './gv1-comp.lines.json' with { type: 'json' };
const T = lines(LINES, 'mission.gv1');   // (its words: gv1-comp.lines.json, U6)

const VELOUR = { name: T('name.velour'), color: '#c87aff' }, CELL = 16;
const C = (x, y) => [x * CELL, y * CELL];
const CASINO = C(50, 59.5);   // (Loop Avenue's eastbound curb at the casino's forecourt)
// the four, in the order of the round: where they stand (on the walk at their door), where the limo stops for them;
// the drive to each and a runner's chase, each a whole line
const DEBTS = [
  { id: 'lou', name: T('lou.name'), arch: 'jogger', at: C(41.5, 70), stop: C(38, 70), runs: true, owes: 800,
    meet: [T('lou.meet')], after: [T('lou.after')], drive: T('lou.drive'), running: T('lou.running') },
  { id: 'pomeroy', name: T('pomeroy.name'), arch: 'retiree', at: C(21, 62), stop: C(21, 59), runs: false, owes: 600,
    meet: [T('pomeroy.meet')], after: [T('pomeroy.after')], drive: T('pomeroy.drive') },
  { id: 'manager', name: T('manager.name'), arch: 'office', at: C(79, 50.5), stop: C(79, 53), runs: false, owes: 1500,
    meet: [T('manager.meet')], after: [T('manager.after')], drive: T('manager.drive') },
  { id: 'vane', name: T('vane.name'), arch: 'office', at: C(104, 76.5), stop: C(104, 79), runs: true, owes: 2400,
    meet: [T('vane.meet')], after: [T('vane.after')], drive: T('vane.drive'), running: T('vane.running') },
];
const STOP_R = 110, REACH = 30;

const curbAt = (m, at, h) => (q => ({ x: Math.round(q.x), y: Math.round(q.y), heading: +q.heading.toFixed(3) }))(m.curb(at, { heading: h }));
// the limo: the job's own (kept), else a fresh one at a curb (a deep link: at the casino's, or by the stop before)
function limo(m, near = CASINO) {
  let v = m.one('limo'); if (v && !v.wrecked) return v;
  const q = curbAt(m, near, 0); return m.spawn.vehicle('velvetlimo', [q.x, q.y], { tag: 'limo', heading: q.heading, color: '#16141c' });
}
// a stage's start: the limo (by the stop before when it is far, on a retry or a deep link) and the player at its wheel
function aboard(m, i) {
  const near = i ? DEBTS[i - 1].stop : CASINO, v = limo(m, near);
  if (m.vehicle !== v) { if (Math.hypot(v.x - near[0], v.y - near[1]) > 600) { m.remove(v); return aboard(m, i); } m.place('player', { in: v }); }
  return v;
}
// the debtor at his door, fresh for each try (a runner flees the player once he is close)
function debtor(m, d) {
  for (const a of m.tagged(d.id)) m.remove(a);
  return m.spawn.ped(d.arch, d.at, { tag: d.id, name: d.name, role: d.runs ? 'flee' : 'idle', facing: Math.PI / 2 });
}
function stage(i) {
  const d = DEBTS[i];
  return {
    id: d.id,
    setup(m) { aboard(m, i); debtor(m, d); m.loadout({ weapons: ['fists'], only: true, select: 'fists' }); },
    *run(m) {
      if (d.runs) m.failIf(mm => { const p = mm.one(d.id); return !p || p.dead; }, T('fail'));
      yield m.reach(d.stop, { vehicle: 'limo', radius: STOP_R, stopped: true, text: d.drive });
      yield m.say(d.meet, { name: T('name.gus'), color: '#ff9a2a' });
      if (d.runs) {
        yield m.chase(d.id, { reach: REACH, text: d.running });
      }
      yield m.say(d.after, { name: d.name, color: '#e8e8ec' });
      m.data.got = (m.data.got || 0) + d.owes;
    },
  };
}

defMission('velvet_comp', {
  title: T('title'), giver: { phone: 'velvet' }, gang: 'velvet', tier: 1, requires: ['heist_blackout'], district: 'glass-heights', plays: 'gus',
  brief: [T('brief1'), T('brief2')],
  rewards: { cash: 3500, respect: { velvet: 15, saints: -5 } },
  bonus: [
    { id: 'time', text: T('bonus.time'), check: m => m.elapsed < 300 },
    { id: 'clean', text: T('bonus.clean'), check: m => (m.data.health ?? 0) > .8 },
  ],
  stages: [
    { id: 'call', setup() {}, *run(m) {
      yield m.say([T('say1'), T('say2'), T('say3')], VELOUR);
    } },
    {
      id: 'limo',
      setup(m) { const v = limo(m); if (m.dist(v) > 700) m.place('player', [v.x - 30, v.y - 46]); },
      *run(m) { yield m.enter('limo', { text: T('text1'), lost: T('lost') }); },
    },
    ...DEBTS.map((d, i) => stage(i)),
    {
      id: 'home',
      setup(m) { aboard(m, DEBTS.length); },
      *run(m) {
        yield m.reach(CASINO, { vehicle: 'limo', radius: 100, stopped: true, text: T('text2') });
        const v = m.one('limo'); m.data.health = v ? v.damage.share : 0;
        yield m.say([T('say4'), T('say5')], VELOUR);
      },
    },
  ],
});

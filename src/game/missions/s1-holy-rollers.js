// S1 · Holy Rollers (PLAN.md 9.4): the Chrome Saints' first job, from their payphone outside Club Chrome. Father Fender
// wants three cars blessed by midnight: a Zephyr GT by Palm Park, a chrome Saint at the Fish Market (somebody's at its
// wheel), the Gnomes' Brute outside Gutterball Lanes. Each goes into the Saints' garage at Club Chrome above 60% of its
// health, or the blessing is off. Proves: several targets, parked cars and a carjack, damage, the garage drop-off.
// The reference mission for the content recipe (docs/CONTENT-GUIDE.md): each stage's setup restores what it needs
// (the car it is about, the player near enough to it), so a retry or #mission/saints_holy_rollers/<stage> starts it.
import { defMission, lines } from '../../motor/index.js';
import LINES from './s1-holy-rollers.lines.json' with { type: 'json' };
const T = lines(LINES, 'mission.s1');   // (its words: s1-holy-rollers.lines.json, U6)

const GARAGE = 'saints-hq';
const CARS = [
  { tag: 'zephyr', def: 'zephyr', near: 'palm-park', color: '#e8e8ec', text: T('text1') },
  { tag: 'saint', def: 'saint', near: 'fish-market', color: '#c8c8d0', driver: 'docker', text: T('text2') },
  { tag: 'brute', def: 'brute', near: 'gnomes-hq', color: '#8ad02a', text: T('text3') },
];
// a car's stage: the car parked (or idling) where it waits, unless it is still about; then in, and to the garage
const carStage = (c, i) => ({
  id: c.tag,
  setup(m) {
    const v = m.ensure.vehicle(c.tag, c.def, m.curb(c.near), { color: c.color, driver: c.driver || null });
    if (v.damage.share < .6) v.damage.repair();   // (a retry: the car again as it was)
    if (i > 0 && m.dist(GARAGE) > 900 && m.dist(v) > 900) m.place('player', GARAGE);   // (a deep link: at the garage, where the last one was left)
  },
  *run(m) {
    yield m.enter(c.tag, { text: c.text });
    yield m.deliver({ what: c.tag, to: GARAGE, radius: 60, stopped: true, health: .6, damaged: T('damaged'), text: T('text4') });
    m.data.health = Math.min(m.data.health ?? 1, m.one(c.tag).damage.share);
    m.remove(m.one(c.tag));   // (the garage takes it)
    yield m.say(i < 2 ? [T('say1'), T('to_go', { count: 2 - i })] : [T('say2')], { name: T('name1'), color: '#5af0ff' });
  },
});

defMission('saints_holy_rollers', {
  title: T('title'), giver: { phone: 'saints' }, gang: 'saints', tier: 1, requires: ['prologue'],
  brief: [T('brief1'), T('brief2')],
  rewards: { cash: 2500, respect: { saints: 15, rats: -5 } },
  bonus: [{ id: 'time', text: T('text5'), check: m => m.elapsed < 480 }, { id: 'clean', text: T('text6'), check: m => (m.data.health ?? 0) > .9 }],
  stages: [
    { id: 'call', setup() {}, *run(m) { yield m.say([T('say3'), T('say4')], { name: T('name1'), color: '#5af0ff' }); } },
    ...CARS.map(carStage),
  ],
});

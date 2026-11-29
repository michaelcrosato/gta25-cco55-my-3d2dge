// IH2 · Setup: The Lineman (EXPANSION.md 4, X3): Viv's second setup for Blackout, from the planning board at the flat
// over Sudsy's, played as Gus. The line into the Power Station runs on the pylons down Pylon Street, and only a cherry
// picker reaches it: the Volt Boys park one in Substation 9's yard. Gus steals it (the Substation's alarm: two stars),
// loses the police, and parks it at Pylon Street's curb under the line: stashed, so it stands there in the save's
// garage and Blackout finds it (m.garaged('bucket')). Proves: a heavy vehicle, the wanted level.
//   Each stage's setup restores what it needs: the Bucket in the yard (or, past the theft, at the wheel), the curb
//   under the line found once and kept in m.data.
import { defMission, lines } from '../../motor/index.js';
import LINES from './ih2-lineman.lines.json' with { type: 'json' };
const T = lines(LINES, 'mission.ih2');   // (its words: ih2-lineman.lines.json, U6)

const VIV = { name: T('who.viv'), color: '#3ad0c8' }, GUS = { name: T('who.gus'), color: '#ff9a2a' };
const YARD = [1304, 776], YARD_H = Math.PI / 2;   // (Substation 9's yard, south of the hall, nose to Loop Avenue between two of its lamps: nose west, it had a truck's turn to make in four cells of yard, and sawed at the lamps till the police had it)
const LINE = [1504, 680];   // (Pylon Street's east curb between the two pylons north of Loop Avenue)
const ACROSS = [1264, 816];   // (the sidewalk on Loop Avenue outside the yard)
const spot = m => (m.data.curb ||= (q => ({ x: Math.round(q.x), y: Math.round(q.y), heading: +q.heading.toFixed(3) }))(m.curb(LINE)));
/** a point by a curb spot: d along it (the way it faces) and r out to its right, onto the sidewalk */
const by = (q, d, r) => [q.x + Math.cos(q.heading) * d - Math.sin(q.heading) * r, q.y + Math.sin(q.heading) * d + Math.cos(q.heading) * r];
const bucket = (m, at = YARD, heading = YARD_H) => m.ensure.vehicle('bucket', 'bucket', at, { heading, color: '#ffd23a' });

defMission('heist_lineman', {
  title: T('title'), giver: { at: 'ironside-board' }, tier: 1, requires: ['heist_grid_map'], district: 'ironside', plays: 'gus',
  brief: [T('brief1'), T('brief2')],
  rewards: { cash: 2500 },
  bonus: [{ id: 'time', text: T('bonus.time'), check: m => m.elapsed < 300 }, { id: 'clean', text: T('bonus.clean'), check: m => (m.data.health ?? 0) > .8 }],
  stages: [
    { id: 'call', setup(m) { m.as('gus'); }, *run(m) {
      yield m.say([T('say1'), T('say2'), T('say3')], VIV);
    } },
    {
      id: 'steal',
      setup(m) {
        m.as('gus');
        m.clearSpot(YARD, 90);   // (what a try before left standing in the yard: the car Gus fled in, against the Bucket's door)
        const v = bucket(m); if (v.damage.share < .6) v.damage.repair();
        if (m.dist(v) > 700) m.place('player', ACROSS);   // (a deep link: across the street from the yard)
      },
      *run(m) {
        yield m.enter('bucket', { text: T('obj1'), lost: T('fail.gone') });
        m.wanted.set(2);   // (the Substation's alarm)
        yield m.parallel([m.say([T('say4')], VIV), m.evade({ text: T('obj2'), vehicle: 'bucket' })]);
      },
    },
    {
      id: 'park',
      setup(m) {
        m.as('gus');
        if (m.garaged('bucket')) return;
        const v = bucket(m); if (v.damage.share < .6) v.damage.repair();
        if (m.vehicle !== v) m.place('player', { in: v });
      },
      *run(m) {
        const q = spot(m);
        if (!m.garaged('bucket')) {
          yield m.deliver({ what: 'bucket', to: [q.x, q.y], radius: 48, stopped: true, lost: T('fail.gone'), text: T('obj3') });
          const v = m.one('bucket'); m.data.health = v.damage.share;
          if (m.vehicle === v) m.place('player', by(q, -6, v.hw + 16));
          m.place(v, [q.x, q.y], { heading: q.heading });
          m.stash(v, 'bucket', [q.x, q.y, q.heading]);
        }
        yield m.say([T('say5')], GUS);
        yield m.say([T('say6')], VIV);
      },
    },
  ],
});

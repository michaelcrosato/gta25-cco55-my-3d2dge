// The mission recipe's fixture (docs/CONTENT-GUIDE.md, "A mission"), as src/game/missions/x1-pizza-run.js, after the
// template (s1-holy-rollers.js): each stage's setup restores what it needs, so a retry or a deep link to a stage
// starts it; each op's hint is the bot's. Its words are lines, in mission.lines.json beside it (as the mission's own
// x1-pizza-run.lines.json). tests/recipes/mission.test.mjs plays it with the mission bot.
import { defMission, lines } from '../../motor/index.js';
import LINES from './x1-pizza-run.lines.json' with { type: 'json' };

const T = lines(LINES, 'mission.x1');

const DINER = 'greasy-spoke', COOK = { name: T('cook'), color: '#ff5a5a' };
// the scooter outside the diner (the job's own: put back at the curb on a retry), and the player near it
const scooter = m => m.ensure.vehicle('scooter', 'sparrow', m.curb(DINER), { color: '#ff5a5a' });

defMission('pizza_run', {
  title: T('title'), giver: { at: DINER }, tier: 1, requires: ['prologue'],
  brief: [T('brief1'), T('brief2')],
  rewards: { cash: 300 },
  bonus: [{ id: 'time', text: T('bonus_time'), check: m => m.elapsed < 180 }],
  stages: [
    { id: 'order', setup(m) { scooter(m); if (m.dist(DINER) > 400) m.place('player', DINER); },
      *run(m) { yield m.say([T('order')], COOK); yield m.enter('scooter', { text: T('obj_scooter') }); } },
    { id: 'deliver', setup(m) { const v = scooter(m); if (m.dist(v) > 300) m.place('player', { in: v }); },
      *run(m) {
        const kerb = m.curb('car-wash');   // (the curb by its door: somewhere a scooter can stop)
        yield m.deliver({ what: 'scooter', to: [kerb.x, kerb.y], radius: 50, text: T('obj_deliver') });
        yield m.say([T('done')], COOK);
      } },
  ],
});

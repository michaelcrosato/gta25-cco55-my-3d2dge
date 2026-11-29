// Lowtown's street moments (PLAN-52IN1.md U5, 52in1's Moments): a purse snatcher run down on foot, and a lap of the Loop
// against the clock, each from its stretch's stage (src/game/events/, src/game/activities/) as it is. The seconds from
// the mission bot's runs on seeds 1-3 (D58).
import { defMoment, momentActivity, get, lines } from '../../motor/index.js';
import '../events/purse-snatcher.js';
import '../activities/race-loop-sprint.js';
import LINES from './streets.lines.json' with { type: 'json' };
const T = lines(LINES, 'moment.streets');   // (its words: streets.lines.json, U6)
// a moment's goal is the hub's tag as it is (plain English: the build reads it, tools/build.mjs hubTags); what the game
// draws of it is its line, the same words: the title the pause's brief shows
const titled = (id, line) => { get('activities', momentActivity(id)).title = line; };

// the thief caught: reached on foot, or down (a thief run ragged who stands is caught only when he is reached)
const caught = m => { const k = m.one('thief'); return !k || k.dead || m.dist(k) <= 30; };
defMoment('purse-snatcher', { verb: 'catch', seconds: 15, goal: 'Catch the purse snatcher on foot', from: ['event_purse_snatcher', 'snatch'],
  setup: m => { m.loadout({ only: true, select: 'fists' }); m.failIf(mm => !!mm.vehicle, T('purse_snatcher.fail')); }, cleared: caught });
titled('purse-snatcher', T('purse_snatcher.goal'));
// one lap of the race's two (its checkpoint count on the HUD a lap's)
defMoment('loop-lap', { verb: 'race', seconds: 45, goal: 'Drive one lap of the Loop before time runs out', from: ['race_loop_sprint', 'race'],
  objective: T('loop_lap.objective'), cleared: m => (m.R.lap || 0) >= 1, during: m => { if (m.R.laps) m.R.laps = 1; } });
titled('loop-lap', T('loop_lap.goal'));

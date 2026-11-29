// The races' and the Crop Duster's moments (PLAN-52IN1.md U5, 52in1's Moments): a course flown or sailed from its
// start, the countdown passed by (the hub's own counts the players in), against a clock of the moment's. A race clears
// as its last checkpoint is passed (m.data.secs, set on that step: never its podium line after); its set-up clears what
// a retry would carry over. Each from its stretch's stage (src/game/activities/), as it is; the seconds from the
// mission bot's runs on seeds 1-3 (D58).
import { defMoment, momentActivity, get, lines } from '../../motor/index.js';
import '../activities/job-crop-duster.js';
import '../activities/race-heights-regatta.js';
import '../activities/race-ironside-air.js';
import LINES from './races.lines.json' with { type: 'json' };
const T = lines(LINES, 'moment.races');   // (its words: races.lines.json, U6)
// a moment's goal is the hub's tag as it is (plain English: the build reads it, tools/build.mjs hubTags); what the game
// draws of it is its line, the same words: the title the pause's brief shows
const titled = (id, line) => { get('activities', momentActivity(id)).title = line; };

const finished = m => m.data.secs != null;
const fresh = m => { m.data.secs = null; m.data.place = null; };
// (a flight at noon in clear air: the hoops and gates read the same in every round)
const flyingWeather = m => { m.time(12); m.weather('clear'); };

defMoment('duster-rings', { verb: 'fly', seconds: 30, goal: 'Take off and fly the Duster through all twelve rings', from: ['job_crop_duster', 'dust', 1], setup: flyingWeather });
titled('duster-rings', T('duster_rings.goal'));
defMoment('regatta-buoys', { verb: 'steer', seconds: 40, goal: 'Round all ten buoys in order on the jet-ski', from: ['race_heights_regatta', 'race'], setup: fresh, cleared: finished });
titled('regatta-buoys', T('regatta_buoys.goal'));
defMoment('air-gates', { verb: 'race', seconds: 45, goal: 'Fly the Duster through all twelve gates in order', from: ['race_ironside_air', 'race'], setup: m => { fresh(m); flyingWeather(m); }, cleared: finished });
titled('air-gates', T('air_gates.goal'));

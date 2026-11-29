// The MAYHEMs' moments (PLAN-52IN1.md U5, 52in1's Moments): a rampage's opening, played from its skull with its
// weapon and its targets set as the rampage sets them (src/game/activities/mayhem.js), cleared by a smaller count
// against a shorter clock. Each count is the rampage's own (the city's own of the kind counted too). The counts and
// seconds from the mission bot's runs on seeds 1-3 (D58): it reaches each count with a third of the clock or more to
// spare; a player who does nothing reaches none.
import { defMoment, momentActivity, get, lines } from '../../motor/index.js';
import { RAMPAGES } from '../activities/mayhem.js';
import LINES from './mayhem.lines.json' with { type: 'json' };
const T = lines(LINES, 'moment.mayhem');   // (its words: mayhem.lines.json, U6)

/** a rampage's moment: need of its targets in seconds. Its goal is the hub's tag as it is (plain English: the build reads
 *  it, tools/build.mjs hubTags); what the game draws of it is its line, the same words (shown: the objective, and the
 *  title the pause's brief shows) */
function rampageMoment(id, of, { verb, seconds, need, goal, line }) {
  const S = RAMPAGES[of], count = m => Math.min(need, S.count(m));
  defMoment(id, { verb, seconds, goal, from: [of, 'rampage'], objective: line, cleared: m => count(m) >= need, label: m => T('count', { label: S.label, n: String(count(m)), need: String(need) }) });
  get('activities', momentActivity(id)).title = line;
}
rampageMoment('zap-rats', 'mayhem_zap_rats', { verb: 'defeat', seconds: 20, need: 6, goal: 'Zap six Harbor Rats on the Fish Market quay', line: T('zap_rats.goal') });         // (the bot: 10.5, 12.2, 10.0 s)
rampageMoment('saints-cars', 'mayhem_bat_saints', { verb: 'hit', seconds: 40, need: 2, goal: 'Bat two Chrome Saints cars until they burn', line: T('saints_cars.goal') });          // (27.3 s on each seed)
rampageMoment('boom-gangs', 'mayhem_boom_gangs', { verb: 'destroy', seconds: 25, need: 6, goal: 'Blow up six gang cars with the Boom Tube', line: T('boom_gangs.goal') });          // (13.2, 9.9, 9.9 s)
rampageMoment('nail-scrappers', 'mayhem_nail_scrappers', { verb: 'shoot', seconds: 30, need: 5, goal: 'Wreck five Scrapper trucks with the Nail Gun', line: T('nail_scrappers.goal') }); // (18.1, 13.3, 18.7 s)
rampageMoment('flare-limos', 'mayhem_flare_limos', { verb: 'destroy', seconds: 35, need: 4, goal: 'Set four Velvet limos burning with the Flare Gun', line: T('flare_limos.goal') });  // (23.2 s on each seed)

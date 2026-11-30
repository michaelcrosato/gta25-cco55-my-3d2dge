// The first-time hints (PLAN.md 8.18's onboarding, MOTOR's Onboarding): each verb the first time it becomes possible,
// in the player's own glyphs. The prologue teaches the loop; these fill in the rest as the city offers it. ctx: { board
// (a vehicle in reach on foot), v (the vehicle driven), vt (seconds at its wheel), moving, gun (a gun in hand), weapons
// (how many carried), free (no job, no card), wanted, inside (an interior), t (seconds of play) }. Their words:
// tips.lines.json (U6), tip.<id>.
import { lines } from '../../motor/index.js';
import LINES from './tips.lines.json' with { type: 'json' };
const T = lines(LINES, 'tip');   // (its words: tips.lines.json, U6)

export const TIPS = [
  { id: 'steal', text: T('steal'), when: c => !!c.board },
  { id: 'drive', text: T('drive'), when: c => !!c.v },
  { id: 'handbrake', text: T('handbrake'), when: c => !!c.v && c.v.speed > 110 },
  { id: 'radio', text: T('radio'), when: c => !!c.v && c.vt > 12 },
  { id: 'getout', text: T('getout'), when: c => !!c.v && c.vt > 25 },
  { id: 'sprint', text: T('sprint'), when: c => !c.v && c.moving && c.t > 2 },
  { id: 'aim', text: T('aim'), when: c => !c.v && c.gun },
  { id: 'wheel', text: T('wheel'), when: c => !c.v && c.weapons >= 3 },
  { id: 'phone', text: T('phone'), when: c => c.free && c.t > 25 },
  { id: 'map', text: T('map'), when: c => c.free && c.t > 45 },
  { id: 'view', text: T('view'), when: c => c.t > 70 },
  { id: 'switch', text: T('switch'), when: c => c.free && c.t > 100 && !c.wanted },
  { id: 'crouch', text: T('crouch'), when: c => !!c.inside },
];

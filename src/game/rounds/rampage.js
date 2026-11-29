// Rampage, 52in1's parallel round (PLAN-52IN1.md 3.3): one of the MAYHEMs, dealt by the round's seed (the same on every
// copy), from its skull with its weapon, against its own clock; the score is its own count, higher ahead, and a player
// who finishes it sends their time too (ranked first, the quickest first). The card's words are the page's
// (src/about.js HUB.session).
import { def, all } from '../../motor/index.js';
import { RAMPAGES } from '../activities/mayhem.js';

/** the MAYHEMs, by id (sorted: the deal is the same whatever order they registered in) */
const mayhems = () => all('activities').filter(a => a.kind === 'mayhem').map(a => a.id).sort();
const counted = R => (R && R.data) || {};
/** the count now: the MAYHEM's own, read live (a kill in the step the job failed in counts: the runtime fails it
 *  before its count op runs), never less than the count it last kept (a pass lets its targets go) */
const countOf = R => { const d = counted(R), S = R && RAMPAGES[R.id], live = S && R.m ? Math.min(S.need, S.count(R.m)) : 0; return Math.max(d.count || 0, live); };

def('rounds', 'rampage', {
  mode: 'parallel',
  pick: rng => { const ids = mayhems(); return { route: ['mission', ids[Math.min(ids.length - 1, Math.floor(rng() * ids.length))], 'rampage'], level: 1 }; },
  progress: R => { const d = counted(R), n = countOf(R); return { score: n, label: d.label ? `${d.label} ${n}/${d.need}` : String(n) }; },
  // (finished: its time beside its count, so the finishers rank first, the quickest first; AI Hub Session Protocol v1)
  result: (R, o = {}) => {
    const d = counted(R), n = countOf(R), done = !!d.need && n >= d.need && !o.timeUp && o.time > 0;
    return { ...(done ? { time: Math.round(o.time) } : {}), score: n, stats: d.label ? { [d.label.slice(0, 16)]: n, 'Seconds left': Math.max(0, Math.round(d.left || 0)) } : {} };
  },
});

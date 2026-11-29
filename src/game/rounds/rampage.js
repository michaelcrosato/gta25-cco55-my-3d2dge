// Rampage, 52in1's parallel round (PLAN-52IN1.md 3.3): one of the MAYHEMs, dealt by the round's seed (the same on every
// copy), from its skull with its weapon, against its own clock; the score is its own count, higher ahead. The card's
// words are the page's (src/about.js HUB.session).
import { def, all } from '../../motor/index.js';

/** the MAYHEMs, by id (sorted: the deal is the same whatever order they registered in) */
const mayhems = () => all('activities').filter(a => a.kind === 'mayhem').map(a => a.id).sort();
const counted = R => (R && R.data) || {};

def('rounds', 'rampage', {
  mode: 'parallel',
  pick: rng => { const ids = mayhems(); return { route: ['mission', ids[Math.min(ids.length - 1, Math.floor(rng() * ids.length))], 'rampage'], level: 1 }; },
  progress: R => { const d = counted(R), n = d.count || 0; return { score: n, label: d.label ? `${d.label} ${n}/${d.need}` : String(n) }; },
  result: R => { const d = counted(R); return { score: d.count || 0, stats: d.label ? { [d.label.slice(0, 16)]: d.count || 0, 'Seconds left': Math.max(0, Math.round(d.left || 0)) } : {} }; },
});

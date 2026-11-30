// The hash ledger's scenarios (PLAN-52IN1.md U6): what tests/sim/hash-ledger.test.mjs records and
// tests/sim/lang-hash.test.mjs replays in the test languages. series(sc): the state's hash every EVERY seconds for SECS.
import { loadGame } from '../harness.mjs';

export const SECS = 30, EVERY = 2;
const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); };
const gen = s => () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** a stand-in for 52in1's client in a parallel round on a seed, its clock started */
function hub(seed) {
  const H = { active: true, clock: 0, connect: () => Promise.resolve({ mode: 'parallel', seed, me: 0, players: [] }), ready() {}, time: () => H.clock, progress() {}, result() {}, fail() {}, on: () => () => {},
    rng(label) { let h = 2166136261; for (const c of String(label)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return gen((seed ^ h) >>> 0); } };
  return H;
}
export const SCENARIOS = [
  { id: 'roam', hash: '#play/greasy-spoke', query: { seed: '1999', time: 'day', weather: 'clear' } },
  { id: 'holy-rollers', hash: '#mission/saints_holy_rollers', query: { seed: '2', bot: '1' } },
  { id: 'lcourier', hash: '#mission/job_lcourier', query: { seed: '1', bot: '1', level: '1' } },
  { id: 'attract', hash: '#attract', query: { seed: '3' } },
  { id: 'round', hash: '', query: {}, globals: () => ({ AIHub: hub(7), __GTM_ROUND__: { bot: '1' } }) },   // (a round's bot comes by its own switch, never the page's address: SES-4)
];
/** a scenario's series: the state's hash every EVERY seconds for SECS seconds */
export async function series(sc) {
  const { game } = await loadGame({ hash: sc.hash, query: sc.query, globals: sc.globals ? sc.globals() : {} }), out = [];
  if (sc.globals) await new Promise(r => setTimeout(r, 0));
  for (let t = 0; t < SECS; t += EVERY) { game.advance(EVERY); out.push(game.stateHash ? fnv(JSON.stringify(game.stateHash())) : '-'); }
  game.dispose && game.dispose();
  return out;
}


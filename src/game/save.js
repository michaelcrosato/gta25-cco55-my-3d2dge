// Grand Theft Moto's save (PLAN.md 7.8): the schema, a blank game, the field checks and the migrations, over MOTOR's
// SaveStore. Every field is checked and defaulted on load, so a save from any build loads. A save keeps ids and numbers,
// never words (AI Hub Languages v1, LNG-6): what a slot shows of where its game is comes from its district's id.
import { SaveStore, get } from '../motor/index.js';

export const GAME_ID = 'GrandTheftMoto-5S', SCHEMA = 1;
export const PROTAGONISTS = ['dex', 'viv', 'gus'];
export const STATS = ['driving', 'shooting', 'stamina', 'stealth', 'strength'];
const GANGS = ['saints', 'rats', 'gnomes', 'monks', 'volts', 'velvet', 'yacht'];   // (every district's: Ironside's two had lost their respect at each load, X4)

const num = (v, d, lo = -Infinity, hi = Infinity) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const arr = (v, f = x => x) => (Array.isArray(v) ? v.map(f).filter(x => x !== undefined) : []);
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
// (every string a save keeps is an id (LNG-6): a registry's ('saints_holy_rollers', 'garage-roof', 'roofMG'), a slot's or
// a colour; a word or a sentence where one belongs, an older or hand-edited save's, is dropped as it loads)
const ID = /^[a-z0-9][a-zA-Z0-9_.-]*$/, COLOR = /^#[0-9a-fA-F]{3,8}$/;
/** the form of every id a save keeps (a registry's, a token's, a stunt's, a stashed car's): content keeps to it, or a
 *  save would drop that id as it loads (tests/sim/save-words.test.mjs holds every id the game has to it) */
export const SAVE_ID = ID;
const id = (v, d) => (typeof v === 'string' && ID.test(v) ? v : d);
const ids = v => arr(v, x => id(x, undefined));
/** an object by id: its keys ids, each value f's (undefined: left out) */
const byId = (v, f) => Object.fromEntries(Object.entries(obj(v)).filter(([k]) => ID.test(k)).map(([k, x]) => [k, f(x)]).filter(([, x]) => x !== undefined));
/** a vehicle kept in the garage, as the career stashes it (scenes/career.js): its id, its vehicle's, its colour, its
 *  mods (each on or off, a count or an id) and where it was left; one without an id, a vehicle or a place is dropped */
function stashed(g) {
  const q = obj(g), at = Array.isArray(q.at) && q.at.length >= 2 && q.at.every(Number.isFinite) ? q.at.slice(0, 3) : null;
  if (!id(q.id) || !id(q.def) || !at) return undefined;
  const out = { id: q.id, def: q.def, mods: byId(q.mods, v => (typeof v === 'boolean' || Number.isFinite(v) ? v : id(v, undefined))), at };
  if (typeof q.color === 'string' && (COLOR.test(q.color) || ID.test(q.color))) out.color = q.color;
  return out;
}

/** one protagonist's saved state (pos null: at their own start point) */
export function blankProtagonist() {
  return { pos: null, map: 'lowtown', outfit: 0, weapons: ['fists'], ammo: {}, health: 100, armor: 0, stats: Object.fromEntries(STATS.map(s => [s, 10])), ability: 0 };
}
/** a new game */
export function blankSave() {
  return { schema: SCHEMA, game: GAME_ID, slot: '1', district: 'lowtown', playtime: 0, gameDay: 0, clock: 23, weather: 'clear', active: 'dex',
    protagonists: Object.fromEntries(PROTAGONISTS.map(p => [p, blankProtagonist()])), crewFund: 250,
    respect: Object.fromEntries(GANGS.map(g => [g, 0])), missions: { done: [], medals: {} }, activities: {}, collectibles: [], stunts: [], properties: [], garage: [],
    completion: 0, rngSeed: 1 };
}
function normProtagonist(p) {
  const b = blankProtagonist(), q = obj(p), pos = Array.isArray(q.pos) && q.pos.length >= 2 && q.pos.every(Number.isFinite) ? q.pos.slice(0, 3) : null;
  const stats = obj(q.stats);
  const weapons = ['fists', ...arr(q.weapons, w => (id(w) && w !== 'fists' ? w : undefined))];   // (fists always)
  return { pos, map: id(q.map, b.map), outfit: num(q.outfit, 0, 0, 15) | 0, weapons, current: id(q.current, 'fists'), ammo: byId(q.ammo, v => (Number.isFinite(v) ? Math.max(0, v | 0) : undefined)),   // (outfit: a character's own count checks it on load: a recipe adds looks)
    health: num(q.health, 100, 0, 100), armor: num(q.armor, 0, 0, 100), stats: Object.fromEntries(STATS.map(s => [s, num(stats[s], b.stats[s], 0, 100)])), ability: num(q.ability, 0, 0, 1) };
}
/** check every field and fill what is missing or wrong (PLAN.md 7.8: loading checks every field). district: where the
 *  player is (EXPANSION.md 2.1; one no build has loads Lowtown: the play scene's choice) */
export function normalizeSave(d) {
  const b = blankSave(), p = obj(d.protagonists), m = obj(d.missions), r = obj(d.respect);
  const out = { ...b, schema: SCHEMA, game: GAME_ID, slot: id(d.slot, b.slot), district: id(d.district, b.district), playtime: num(d.playtime, 0, 0), gameDay: num(d.gameDay, 0, 0) | 0,
    clock: num(d.clock, b.clock, 0, 24), weather: id(d.weather, b.weather), active: PROTAGONISTS.includes(d.active) ? d.active : b.active,
    protagonists: Object.fromEntries(PROTAGONISTS.map(k => [k, normProtagonist(p[k])])), crewFund: num(d.crewFund, b.crewFund, 0) | 0,
    respect: Object.fromEntries(GANGS.map(g => [g, num(r[g], 0, -100, 100)])), missions: { done: ids(m.done), medals: byId(m.medals, v => id(v, undefined)) },   // (a medal: gold, silver or bronze)
    activities: byId(d.activities, v => num(v, undefined, 0)), collectibles: ids(d.collectibles), stunts: ids(d.stunts),   // (an activity: the best level played)
    properties: arr(d.properties, q => (q && typeof q === 'object' && id(q.id) ? { id: q.id, till: num(q.till, 0, 0) } : undefined)), garage: arr(d.garage, stashed),
    completion: num(d.completion, 0, 0, 100), rngSeed: num(d.rngSeed, 1) >>> 0, savedAt: num(d.savedAt, 0), seq: num(d.seq, 0, 0) | 0 };
  return out;
}
/** v0 (the prototype's single hero and money) -> v1 (three protagonists and the crew fund) */
export const MIGRATIONS = {
  0: d => {   // (a v1 save taken for a v0, its schema lost to a hand edit, keeps its own protagonists and fund)
    const h = obj(d.hero), out = { ...d, schema: 1, protagonists: d.protagonists && typeof d.protagonists === 'object' ? d.protagonists : { dex: { ...blankProtagonist(), pos: Array.isArray(h.pos) ? h.pos : null, health: h.health ?? 100, weapons: h.weapons || ['fists'] } }, crewFund: d.crewFund ?? d.money ?? 250 };
    delete out.hero; delete out.money; return out;
  },
};
/** what a slot shows of where its game is (the attract's records): its district's name, from the id it keeps (one no
 *  build has, or none, Lowtown's, as on load). An older save's label ("Lowtown") is passed by, and dropped on load */
export function placeOf(d) { const D = get('districts', typeof d.district === 'string' ? d.district : 'lowtown') || get('districts', 'lowtown'); return D ? D.name : ''; }
/** the game's save store (o.backend: storage for tests) */
export function makeSaves(o = {}) { return new SaveStore({ game: GAME_ID, schema: SCHEMA, blank: blankSave, normalize: normalizeSave, migrations: MIGRATIONS, summary: d => ({ label: placeOf(d), completion: Number.isFinite(d.completion) ? d.completion : 0, day: Number.isFinite(d.gameDay) ? d.gameDay : 0, cash: Number.isFinite(d.crewFund) ? d.crewFund : 0 }), ...o }); }

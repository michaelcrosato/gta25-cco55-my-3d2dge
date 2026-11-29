// One Lowtown per seed, built once (about 80 ms) and kept across scene changes: the play scene's city and the title's
// fly-over share it. The seed is the deep link's (?seed=), 1999 by default.
import { buildCity, CityRenderer } from '../../motor/index.js';

const cache = new Map();
/** a district's city and its renderer for a seed and the crossings open (ids: EXPANSION.md 2.1, its bridges), kept per
 *  district: { seed, open, city, render } (Lowtown's for the game and the title, Ironside's, the Proving Ground's lab) */
export function cityFor(id, seed, open = []) {
  const key = [...open].sort().join(','), c = cache.get(id); if (c && c.seed === seed && c.open === key) return c;
  const city = buildCity(id, seed, { open }), out = { seed, open: key, city, render: new CityRenderer(city) }; cache.set(id, out); return out;
}
/** Lowtown's for a seed */
export const lowtown = seed => cityFor('lowtown', seed);
/** what an L station shows (its label, a Line: the district's), from its name, the identity the transit, the trains and
 *  the bot compare (a Transit station's, a train's station); the name itself for a station that gives no label */
export function stopLabel(city, name) {
  for (const d of (city && city.decks) || []) for (const s of d.stations || []) if (s.name === name) return s.label || name;
  return name;
}
/** the seed a page asks for */
/** Lowtown's seed: the page's ?seed= (a test's), else the city as made; links null (a 52in1 round: its world never
 *  reads the page's address, PLAN-52IN1.md SES-4), the city as made */
export const citySeed = links => +((links && links.query.get('seed')) || 1999);

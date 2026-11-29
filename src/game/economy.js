// The economy (PLAN.md 8.16, 9.10): Lowtown's seven shops, the properties (two in each district) and the
// completion checklist. Every price is a TUNE knob (section 'Prices'); a weapon's default is its Lead Farm price
// (weapons/arsenal.js), and a weapon with an unlock comes onto the shelves with that mission done. The Kwik-Lux chain
// keeps five stores (Ironside's and the Strip's among them), each with its till for a hold-up.
import { def, get, knob, lines, isLine, fillEnglish } from '../motor/index.js';
import './weapons/arsenal.js';   // (the guns' names and prices first)
import LINES from './economy.lines.json' with { type: 'json' };
const T = lines(LINES, 'game.economy');   // (its words: economy.lines.json, U6)

/** a knob's label from a name that may be a Line: its English (a knob's words are developer text, as declared) */
const en = x => (isLine(x) ? fillEnglish(x.line, x.vars) : x);
const made = new Set(), P = (id, label, value, max = 50000) => { if (!made.has(id)) { made.add(id); knob('Prices', id, label, value, 0, max, 5, `${label} ($)`); } return id; };
// Lead Farm: the guns, their ammo, the armour
const gun = (w, extra = {}) => { const s = get('weapons', w); return { id: w, name: s.name, kind: 'weapon', item: w, price: P('price_' + w, en(s.name), s.price), unlock: s.unlock || '', ...extra }; };
const ammo = (w, n) => { const s = get('weapons', w); return { id: 'ammo_' + w, name: T('ammo', { weapon: s.name, count: n }), kind: 'ammo', item: w, amount: n, price: P('price_ammo_' + w, en(s.name) + ' ammo', Math.round(s.price / 8)) }; };
def('shops', 'lead-farm', { name: T('shop.lead_farm'), poi: 'lead-farm', color: '#ffa23a', items: [
  gun('slugger'), gun('snub38'), ammo('snub38', 36), gun('buzzsaw'), ammo('buzzsaw', 90), gun('persuader'), ammo('persuader', 24),
  gun('partystarter'), gun('pineapple'), gun('hotmess'), gun('boomtube'), gun('zapomatic'),
  gun('nailgun'), ammo('nailgun', 120), gun('teslacoil'),   // (Ironside's, EXPANSION.md 6: on the shelves once the Monks' and the Volt Boys' jobs are done)
  gun('flaregun'), ammo('flaregun', 12),   // (Glass Heights', X6: the Yacht Club's, once Overboard is done)
  { id: 'armor', name: T('item.armor'), kind: 'armor', price: P('price_armor', 'Body armour', 400) },
] });
// Boom Box Garage: drive in for the mods (and Lefty's bombs)
def('shops', 'boom-box', { name: T('shop.boom_box'), poi: 'boom-box', drive: true, color: '#ff5a3a', items: [
  { id: 'mod_armor', name: T('item.mod_armor'), kind: 'mod', item: 'armor', price: P('price_mod_armor', 'Armour plating', 2500) },
  { id: 'mod_nitro', name: T('item.mod_nitro'), kind: 'mod', item: 'nitro', amount: 3, price: P('price_mod_nitro', 'Nitro', 1500) },
  { id: 'mod_oil', name: T('item.mod_oil'), kind: 'mod', item: 'oil', amount: 3, price: P('price_mod_oil', 'Oil slick', 800) },
  { id: 'mod_mines', name: T('item.mod_mines'), kind: 'mod', item: 'mines', amount: 3, price: P('price_mod_mines', 'Mines', 1200) },
  { id: 'mod_bomb', name: T('item.mod_bomb'), kind: 'mod', item: 'bomb', amount: 'ignition', price: P('price_mod_bomb', 'Car bomb', 2000) },   // (PLAN.md 8.8: set on exit, set off by the next driver's ignition or from the phone)
  { id: 'mod_roofmg', name: T('item.mod_roofmg'), kind: 'mod', item: 'roofMG', price: P('price_mod_roofmg', 'Roof gun', 6000) },
] });
// Spray & Pray: drive in for a new coat (and, wanted and unseen, the respray that loses the stars: the scene's)
const paint = (id, name, c) => ({ id: 'paint_' + id, name, kind: 'paint', item: c, price: P('price_paint', 'A paint job', 120) });
def('shops', 'spray-pray', { name: T('shop.spray_pray'), poi: 'spray-pray', drive: true, color: '#ff8af0', items: [
  { id: 'repair', name: T('item.repair'), kind: 'repair', price: P('price_repair', 'A repair', 250) },
  paint('red', T('item.paint_red'), '#c8423a'), paint('blue', T('item.paint_blue'), '#3a6ac8'), paint('green', T('item.paint_green'), '#3a8a5a'), paint('black', T('item.paint_black'), '#202026'), paint('pink', T('item.paint_pink'), '#ff8ac8'),
] });
// Threads: the possessed protagonist's three outfits (the item: the outfit's index)
def('shops', 'threads', { name: T('shop.threads'), poi: 'threads', color: '#7af0ff', items: [
  { id: 'outfit0', name: T('item.outfit0'), kind: 'outfit', item: 0, price: P('price_outfit0', 'The usual', 100) },
  { id: 'outfit1', name: T('item.outfit1'), kind: 'outfit', item: 1, price: P('price_outfit1', 'Night out', 400) },
  { id: 'outfit2', name: T('item.outfit2'), kind: 'outfit', item: 2, price: P('price_outfit2', 'Beach day', 600) },
] });
// the Greasy Spoke: a full plate, full health
def('shops', 'greasy-spoke', { name: T('shop.greasy_spoke'), poi: 'greasy-spoke', color: '#ff5a5a', items: [
  { id: 'plate', name: T('item.plate'), kind: 'health', price: P('price_plate', 'The blue plate', 30) },
  { id: 'coffee', name: T('item.coffee'), kind: 'snack', amount: 10, price: P('price_coffee', 'Coffee', 4) },
] });
// Gas'n'Sip and the Kwik-Lux stores: snacks, a small heal
const snacks = () => [
  { id: 'hotdog', name: T('item.hotdog'), kind: 'snack', amount: 20, price: P('price_hotdog', 'Hot dog', 8) },
  { id: 'soda', name: T('item.soda'), kind: 'snack', amount: 10, price: P('price_soda', 'Neon soda', 3) },
  { id: 'jerky', name: T('item.jerky'), kind: 'snack', amount: 30, price: P('price_jerky', 'Mystery jerky', 12) },
];
def('shops', 'gas-n-sip', { name: T('shop.gas_n_sip'), poi: 'gas-n-sip', color: '#ffd23a', items: snacks() });
for (const [id, name] of [['kwik-lux-palm', T('shop.kwik_lux_palm')], ['kwik-lux-neon', T('shop.kwik_lux_neon')], ['kwik-lux-harbor', T('shop.kwik_lux_harbor')], ['kwik-lux-ironside', T('shop.kwik_lux_ironside')], ['kwik-lux-strip', T('shop.kwik_lux_strip')]])   // (Ironside's on Crusher Lane, EXPANSION.md 5, X4; Glass Heights' on Casino Row, X7)
  def('shops', id, { name, poi: id, chain: 'kwik-lux', holdup: true, color: '#5aff8a', items: snacks() });

// the properties: bought at the door, paying into a till every midnight (collected by walking up)
def('properties', 'car-wash', { name: T('property.car_wash'), poi: 'car-wash', price: P('price_carwash', 'Palm Car Wash', 15000, 200000), income: P('income_carwash', 'Car wash income', 600, 20000), cap: P('cap_carwash', 'Car wash till', 3000, 100000) });
def('properties', 'pixel-palace', { name: T('property.pixel_palace'), poi: 'pixel-palace', price: P('price_arcade', 'Pixel Palace Arcade', 25000, 200000), income: P('income_arcade', 'Arcade income', 900, 20000), cap: P('cap_arcade', 'Arcade till', 4500, 100000) });
// Ironside's two (EXPANSION.md 5, X4): Sudsy's Launderette under the crew's flat, and the Airstrip's hangar
def('properties', 'launderette', { name: T('property.launderette'), poi: 'launderette', district: 'ironside', price: P('price_launderette', "Sudsy's Launderette", 20000, 200000), income: P('income_launderette', 'Launderette income', 700, 20000), cap: P('cap_launderette', 'Launderette till', 3500, 100000) });
def('properties', 'airstrip', { name: T('property.airstrip'), poi: 'hangar', district: 'ironside', price: P('price_airstrip', 'Ironside Airstrip', 40000, 200000), income: P('income_airstrip', 'Airstrip income', 1200, 20000), cap: P('cap_airstrip', 'Airstrip till', 6000, 100000) });
// Glass Heights' two (EXPANSION.md 5, X7): the Glass Tower's penthouse, and a berth at the marina
def('properties', 'penthouse', { name: T('property.penthouse'), poi: 'penthouse', district: 'glass-heights', price: P('price_penthouse', 'The Glass Tower penthouse', 60000, 200000), income: P('income_penthouse', 'Penthouse income', 1600, 20000), cap: P('cap_penthouse', 'Penthouse till', 8000, 100000) });
def('properties', 'berth', { name: T('property.berth'), poi: 'berth', district: 'glass-heights', price: P('price_berth', 'The Marina berth', 30000, 200000), income: P('income_berth', 'Berth income', 900, 20000), cap: P('cap_berth', 'Berth till', 4500, 100000) });

// the completion checklist (tenths of a percent: they sum to 1000)
const K = (id, label, kind, weight, order) => def('completion', id, { label, kind, weight, order });
K('missions', T('completion.missions'), 'missions', 420, 1); K('jobs', T('completion.jobs'), 'jobs', 120, 2); K('races', T('completion.races'), 'races', 60, 3); K('mayhem', T('completion.mayhem'), 'mayhem', 80, 4);
K('arcade', T('completion.arcade'), 'arcade', 20, 5);   // (L4: the cabinet in Club Chrome; its tenth from MAYHEM's and the stunts')
K('stunts', T('completion.stunts'), 'stunts', 90, 6); K('tokens', T('completion.tokens'), 'tokens', 100, 7); K('properties', T('completion.properties'), 'properties', 110, 8);

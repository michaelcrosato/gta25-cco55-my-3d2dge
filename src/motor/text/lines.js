// MOTOR's lines (AI Hub Languages v1; PLAN-52IN1.md 3.4, LNG-1; D59): every word a player reads is a line, an id with
// its English, kept in a *.lines.json beside the module that shows it ({ lines, notes, max, names, brief }). The module
// imports its file and registers it: `const T = lines(L, 'mission.h1')`, then T('call.1') is the Line
// { line: 'mission.h1.call.1', vars } it shows. A Line is plain, frozen data (the simulation may hold it: a save, a
// copy, a hash never see a sentence); it becomes text only where it is drawn or sent (str(), U6's resolver), through
// E.t, with its English as the fallback. The build writes the page's game-lines block from the same files and the
// engine's own lines (tools/build.mjs); headless, MOTOR loads the registry into the engine itself (createApp).
//   import L from './h1-getaway.lines.json';  const T = lines(L, 'mission.h1');  m.say([T('call.1'), T('call.2')])
import { E } from '../engine.js';

/** an id as the hub's spec gives it */
export const ID = /^[a-z0-9_]+(\.[a-z0-9_]+)*$/;
const REG = new Map(), MAX = new Map(), FROM = new Map();
const isPlural = v => !!v && typeof v === 'object' && !Array.isArray(v) && typeof v.other === 'string' && Object.values(v).every(s => typeof s === 'string');

/** a line to show: { line: id, vars } (frozen; vars may hold numbers, strings or other Lines) */
export function line(id, vars) {
  if (typeof id !== 'string' || !ID.test(id)) throw new Error(`MOTOR: "${id}" is not a line id`);
  return Object.freeze(vars ? { line: id, vars: Object.freeze({ ...vars }) } : { line: id });
}
/** a Line, frozen or cloned (a save's, a copy's) */
export const isLine = x => !!x && typeof x === 'object' && typeof x.line === 'string' && ID.test(x.line);
/** register a module's lines file (its imported JSON) under its prefix (every id in it starts with prefix + '.'); returns
 *  T(local, vars): the Line prefix.local. An id given twice with other words, a bad id or a line that is neither text nor
 *  plural forms with an other, throws as the module loads */
export function lines(json, prefix, from = prefix) {
  if (!ID.test(prefix)) throw new Error(`MOTOR: "${prefix}" is not a lines prefix`);
  for (const [id, v] of Object.entries((json && json.lines) || {})) {
    if (!ID.test(id) || !id.startsWith(prefix + '.')) throw new Error(`MOTOR: ${from}: line "${id}" is not under "${prefix}."`);
    if (!(typeof v === 'string' && v !== '') && !isPlural(v)) throw new Error(`MOTOR: ${from}: line "${id}" is neither text nor plural forms with an other`);
    if (REG.has(id) && JSON.stringify(REG.get(id)) !== JSON.stringify(v)) throw new Error(`MOTOR: line "${id}" is given by ${FROM.get(id)} and ${from}, differently`);
    REG.set(id, v); FROM.set(id, from);
  }
  for (const [id, n] of Object.entries((json && json.max) || {})) if (REG.has(id)) MAX.set(id, n);
  return (local, vars) => line(prefix + '.' + local, vars);
}
/** a line's English (the registry's), or undefined */
export const english = id => REG.get(id);
/** every registered id, sorted */
export const lineIds = () => [...REG.keys()].sort();
/** a stable key for what is shown: a string as it is; a Line as its id and its values (nested Lines by their ids) */
export function lineKey(x) {
  if (!isLine(x)) return typeof x === 'string' ? x : String(x);
  if (!x.vars) return x.line;
  const v = Object.keys(x.vars).sort().map(k => [k, isLine(x.vars[k]) ? lineKey(x.vars[k]) : x.vars[k]]);
  return x.line + '|' + JSON.stringify(v);
}
/** the registry as a game-lines object ({ version, language, lines, max }), ids sorted: what MOTOR loads into the engine
 *  headless (the page's block, written by the build, carries the notes, names and brief too) */
export function linesBlock() {
  const lines = {}, max = {};
  for (const id of lineIds()) { lines[id] = REG.get(id); if (MAX.has(id)) max[id] = MAX.get(id); }
  return { version: 1, language: 'en', lines, max };
}
/** headless (no page to read a block from), the registry into the engine, in the language the address asks (?lang=):
 *  the same E.t a page has, its test languages included */
export function loadLinesHeadless(lang = null) {
  if (typeof document !== 'undefined' || !E.lang || !E.lang.load) return false;
  E.lang.load({ lines: linesBlock(), lang: lang || null });
  return true;
}

// ---- numbers (LNG-2; AI Hub Languages v1, Numbers): an amount (money, a count, a score, seconds counted, a share in
// per cent) goes to its line as a number, and E.t writes it in the language the line is shown in: 12,500 in English,
// 12.500 in German. What a plain number can't say, MOTOR writes in the player's language the same way: an amount drawn
// by itself, in no line (amount: the HUD's rounds), and one a line wants with its places after the point or its sign
// (num: a completion's 0.0%, a respect change's +5). A number that is not an amount (a slot, a code, a version, a
// turbine's or a level's number, the clock, a position: parcel 2 of 5, page 3/8) goes to its line as text, never grouped.
const NF = new Map();
/** the language numbers are written in: the player's (a test language's, as E.t fills its blanks: its source's) */
const numLang = () => (E.lang && !E.lang.test && E.lang.code) || (E.lang && E.lang.source) || 'en';
function format(n, o, lang = numLang()) {
  const key = lang + '|' + JSON.stringify(o); let f = NF.get(key);
  if (!f) { try { f = new Intl.NumberFormat(lang, o); } catch (e) { f = new Intl.NumberFormat('en', o); } NF.set(key, f); }
  return f.format(n);
}
/** a number for a line's blank with its places after the point (o.places: num(45, { places: 1 }) is 45.0) or its sign
 *  (o.sign: +5, -3, 0): plain, frozen data the simulation may hold, as a Line's vars do; str() writes it */
export const num = (n, o = {}) => Object.freeze({ num: +n, ...(Number.isInteger(o.places) && { places: o.places }), ...(o.sign && { sign: true }) });
/** a num() */
export const isNum = x => !!x && typeof x === 'object' && typeof x.num === 'number' && !('line' in x);
const intl = x => ({ ...(x.places !== undefined && { minimumFractionDigits: x.places, maximumFractionDigits: x.places }), ...(x.sign && { signDisplay: 'exceptZero' }) });
/** an amount drawn by itself, in no line, in the player's language: amount(1050) is 1,050 in English, 1.050 in German
 *  (o: num's) */
export const amount = (n, o = {}) => format(+n, intl(num(n, o)));

// ---- the resolver (P3): a Line becomes text only here, where it is drawn or sent
let depth = 0;
/** inside str(): the engine's {key:action} tags are left for MOTOR's prompt drawing (E.lang.control answers null) */
export const resolving = () => depth > 0;
const TAGS = s => (String(s).match(/\{[^{}]*\}/g) || []).filter(t => t.includes(':')).sort().join('\u0001');
/** the English of a line, its blanks filled (Intl 'en', the English plural rules), its tags kept: the Critical fallback */
export function fillEnglish(id, vars = {}) {
  let en = REG.has(id) ? REG.get(id) : undefined;
  if (en === undefined) return String(id);
  if (typeof en === 'object') { const n = typeof vars.count === 'number' ? vars.count : 0; en = (n === 0 && en.zero) || en[new Intl.PluralRules('en').select(n)] || en.other; }
  const nf = new Intl.NumberFormat('en'), fill = v => (typeof v === 'number' ? nf.format(v) : isNum(v) ? format(v.num, intl(v), 'en') : String(v));
  return String(en).replace(/\{(\w+)\}/g, (tag, k) => (Object.prototype.hasOwnProperty.call(vars, k) ? fill(vars[k]) : tag));
}
// (str's last Line: true when it showed its English, the language having no line of its own for it or the Critical rule
// putting the English back; what up() capitalises it by)
let shownEnglish = false;
const ISOLATES = /[\u2066-\u2069]/g;
/** what x shows, in the player's language: a string as it is, a number as written, a num() as the language writes it, a
 *  Line through E.t with its English as the fallback (its nested Lines and num()s first). Critical (AI Hub Languages
 *  v1): an empty result, a tag the English keeps but the result lost, or a blank the English fills left open, shows the
 *  English */
export function str(x) {
  shownEnglish = false;
  if (x === null || x === undefined) return '';
  if (typeof x === 'string') return x;
  if (isNum(x)) return format(x.num, intl(x));
  if (!isLine(x)) return String(x);
  const vars = {};
  if (x.vars) for (const [k, v] of Object.entries(x.vars)) vars[k] = isLine(v) || isNum(v) ? str(v) : v;
  const en = REG.get(x.line);
  let out;
  depth++;
  try { out = E.t(x.line, vars, en); } catch (e) { out = null; } finally { depth--; }
  shownEnglish = false;
  if (en === undefined) return typeof out === 'string' && out ? out : x.line;
  const english = fillEnglish(x.line, vars), open = s => (String(s).match(/\{\w+\}/g) || []).length;
  if (typeof out !== 'string' || !out.trim() || out === x.line || TAGS(out) !== TAGS(english) || open(out) > open(english)) { shownEnglish = true; return english; }
  // (E.t's own English, where the language has no line for it: in a right-to-left language set in isolates)
  shownEnglish = out === english || (E.lang && E.lang.dir === 'rtl' && out.replace(ISOLATES, '') === english.replace(ISOLATES, ''));
  return out;
}
/** capitals in the language the text is shown in (LNG-2: Turkish i is İ), outside {tags} (a tag names an action, never
 *  a word): a Line shown in the player's language by theirs (E.lang.upper), one shown in its English (none in the
 *  player's language, or the Critical rule's) by English's, each Line inside it by its own; a string by the player's.
 *  (A translation word for word its English reads as English.) */
export function up(x) {
  if (isLine(x) && x.vars) {   // (a Line inside it in its own language's capitals first: capitals stay capitals in any)
    let vars = null;
    for (const k in x.vars) if (isLine(x.vars[k])) { vars ||= { ...x.vars }; vars[k] = up(x.vars[k]); }
    if (vars) x = { line: x.line, vars };
  }
  const s = str(x), english = shownEnglish;
  return s.split(/(\{[^{}]*\})/).map((p, i) => (i % 2 ? p : caps(p, english))).join('');
}
const caps = (p, english) => {
  if (!english && E.lang && E.lang.upper) return E.lang.upper(p);
  try { return p.toLocaleUpperCase('en'); } catch (e) { return p.toUpperCase(); }
};
/** two shown texts (strings or Lines) compared as the player reads them, in the player's language's order (E.lang.compare:
 *  a list sorted by its names, the cab service's) */
export const compareShown = (a, b) => (E.lang && E.lang.compare ? E.lang.compare(str(a), str(b)) : str(a).localeCompare(str(b)));   // (the engine's: a test language sorts as English)
/** at most n UTF-16 units, cut at a whole letter, never inside a bidi isolate left open (the hub's 24- and 16-unit labels) */
export function fit(x, n) {
  const s = str(x); if (s.length <= n) return s;
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map(g => g.segment) : [...s];
  let out = '', open = 0;
  for (const g of seg) {   // (each letter whole; what it leaves open closed within n)
    const o = open + (g.match(/\u2068/g) || []).length - (g.match(/\u2069/g) || []).length;
    if (out.length + g.length + Math.max(0, o) > n) break;
    out += g; open = o;
  }
  return out + '\u2069'.repeat(Math.max(0, open));
}

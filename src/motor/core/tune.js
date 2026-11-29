// TUNE: every gameplay number is a knob (PLAN.md 7.4). knob(section, id, label, def, min, max, step, about) declares one
// and returns its value; TUNE[id] is the current value (read it where it is used, every time, so tuning is live);
// tuneSet clamps and applies; overrides persist apart from the save. docs/TUNING.md is generated from the list.
// A declaration's words are its lines (developer text: U6, D59): knob() registers the knob's label and about as
// dev.knob.<section>.<id>.label and .about, and its section's name and tip as dev.knob.<section>.name and .about, from
// its own arguments; the dev menu's TUNING pages show those Lines. tune.lines.json holds the same lines, as the page's
// game-lines block carries them (the build reads lines files): registered first, so a declaration whose words differ
// from it throws as its module loads (the registry's own rule: write the knob's new words into it), and a knob it
// lacks is a registered line the page's block has not (tests/unit/game-lines.test.mjs says which).
import { E } from '../engine.js';
import { lines, isLine, str } from '../text/lines.js';
import LINES from './tune.lines.json' with { type: 'json' };

lines(LINES, 'dev.knob', 'core/tune.lines.json');   // (the knobs' words as the page carries them, U6)
const KNOBS = new Map(), SECTIONS = new Map();
/** the live values: TUNE.carTop */
export const TUNE = {};
const KEY = 'GrandTheftMoto-5S:tune';
/** a declared name as a segment of a line's id: 'On foot' -> on_foot, 'carTop' -> car_top */
const seg = s => String(s).replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'knob';
/** a section's Lines ({ name, about }), registered the first time a knob names it */
function sectionLines(section) {
  if (!SECTIONS.has(section)) {
    const at = 'dev.knob.' + seg(section);
    const T = lines({ lines: { [at + '.about']: `The ${String(section).toLowerCase()} knobs, live as they move`, [at + '.name']: String(section) } }, at, 'the knob section ' + section);
    SECTIONS.set(section, { name: T('name'), about: T('about') });
  }
  return SECTIONS.get(section);
}
/** a knob's Lines from its declaration: { label, about } (about null where it has none; words given as a Line already
 *  are shown as they are) */
function knobLines(section, id, label, about) {
  const at = 'dev.knob.' + seg(section) + '.' + seg(id), L = {};
  if (typeof label === 'string' && label) L[at + '.label'] = label;
  if (typeof about === 'string' && about) L[at + '.about'] = about;
  const T = lines({ lines: L }, at, 'the knob ' + id);
  return { label: isLine(label) ? label : L[at + '.label'] ? T('label') : String(label), about: isLine(about) ? about : L[at + '.about'] ? T('about') : null };
}

/** declare a knob; returns its current value */
export function knob(section, id, label, def, min, max, step = 0, about = '') {
  const was = KNOBS.get(id);
  if (was) E.warn('motor:tune:' + id, `MOTOR: knob "${id}" declared twice`);
  sectionLines(section);
  const same = was && was.section === section && was.label === label && was.about === about;
  const line = same ? was.line : was ? { label, about: about || null } : knobLines(section, id, label, about);   // (declared twice: its first lines kept)
  KNOBS.set(id, { section, id, label, def, min, max, step, about, line });
  if (!(id in TUNE)) TUNE[id] = def;
  return TUNE[id];
}
/** set a knob (clamped and stepped); returns the value applied */
export function tuneSet(id, v) {
  const k = KNOBS.get(id); if (!k) { E.warn('motor:tune:unknown:' + id, `MOTOR: no knob "${id}"`); return undefined; }
  if (typeof k.def === 'number') { v = E.clamp(+v, k.min, k.max); if (k.step) v = Math.round(v / k.step) * k.step; }
  return (TUNE[id] = v);
}
/** every knob, or a section's (k.line: its Lines, { label, about }) */
export const knobs = section => [...KNOBS.values()].filter(k => !section || k.section === section);
/** the knobs' sections, in declaration order */
export const sections = () => [...new Set([...KNOBS.values()].map(k => k.section))];
/** a section's Lines: { name, about } (its name, and the dev menu's tip for its page) */
export const sectionLine = section => sectionLines(section);
/** put every knob back to its default */
export function tuneReset() { for (const k of KNOBS.values()) TUNE[k.id] = k.def; }
/** load saved overrides (the browser only; headless runs keep the defaults) */
export function tuneLoad() { const o = E.store.get(KEY, {}) || {}; for (const [id, v] of Object.entries(o)) if (KNOBS.has(id)) tuneSet(id, v); }
/** save the knobs that differ from their defaults */
export function tuneSave() { const o = {}; for (const k of KNOBS.values()) if (TUNE[k.id] !== k.def) o[k.id] = TUNE[k.id]; E.store.set(KEY, o); return o; }
/** docs/TUNING.md: one table per section, in the declarations' own words */
export function tuningMarkdown() {
  let md = '# Tuning\n\nEvery gameplay number is a knob, declared beside the code that reads it (MOTOR\'s in `src/motor`, the game\'s in `src/game/tune.js`) and live in the dev menu\'s TUNING pages (`?dev=1`). Overrides are kept apart from the save. This file is generated from the knob list (`node tools/tuning-doc.mjs`; `npm test` checks it is current).\n';
  for (const s of sections()) {
    md += `\n## ${s}\n\n| Knob | Default | Range | What it does |\n|---|---|---|---|\n`;
    for (const k of knobs(s)) md += `| \`${k.id}\` ${str(k.label)} | ${k.def} | ${k.min}..${k.max} | ${str(k.about)} |\n`;
  }
  return md;
}

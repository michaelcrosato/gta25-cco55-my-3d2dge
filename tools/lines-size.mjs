// The page's size with the translations 52in1 will add (PLAN-52IN1.md LNG-7; AI Hub Languages v1, The block and
// Languages): the English the hub translates (every line of the page's game-lines block but the dev. ones, each plural
// form counted), its estimate of about 2 KB a language for every 1,000 characters of English, and which of the hub's
// language sets (its first, second and third, read from the vendored page) fit with the page within the catalogue's
// 25 MiB. The hand-in notes quote it (U7).
//   node tools/lines-size.mjs [--page dist/index.html] [--json]
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './build.mjs';

export const LIMIT = 25 * 1024 * 1024, PER_1000 = 2 * 1024;   // (the catalogue's limit; the hub's estimate a language)
/** the hub's language sets, in order: [{ name, codes }] from its Languages section's tables */
export function languageSets(md = readFileSync(join(ROOT, 'vendor/52in1-hub/languages.md'), 'utf8')) {
  const at = md.indexOf('\n## Languages'), end = md.indexOf('\n## ', at + 5), part = md.slice(at, end < 0 ? undefined : end);
  const sets = []; let cur = null;
  for (const line of part.split('\n')) {
    const m = /\bThe (first|second|third|fourth) set\b/.exec(line); if (m) { cur = { name: m[1], codes: [] }; sets.push(cur); continue; }
    const c = /^\| `([A-Za-z0-9-]+)` \|/.exec(line); if (c && cur) cur.codes.push(c[1]);
  }
  return sets;
}
/** the English a translation covers: every line but the dev. ones, each plural form, in characters */
export function englishChars(block) {
  let n = 0, lines = 0;
  for (const [id, v] of Object.entries(block.lines || {})) {
    if (id.startsWith('dev.')) continue;
    lines++; for (const s of typeof v === 'string' ? [v] : Object.values(v)) n += [...s].length;
  }
  return { chars: n, lines };
}
export function measure(page = join(ROOT, 'dist/index.html')) {
  const html = readFileSync(page, 'utf8'), m = html.match(/<script type="application\/json" id="game-lines">([\s\S]*?)<\/script>/);
  if (!m) throw new Error('lines-size: no game-lines block in ' + page);
  const block = JSON.parse(m[1]), { chars, lines } = englishChars(block), bytes = statSync(page).size, perLang = Math.round(chars / 1000 * PER_1000);
  const sets = languageSets().map(s => ({ ...s, codes: s.codes.filter(c => c !== (block.language || 'en')) })); let total = bytes, n = 0;   // (the page's own language is no translation)
  const steps = sets.map(s => { n += s.codes.length; total += s.codes.length * perLang; return { set: s.name, languages: s.codes.length, upTo: n, bytes: total, fits: total <= LIMIT }; });
  return { page: bytes, lines, chars, perLang, steps, all: steps.length ? steps[steps.length - 1] : null };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const i = process.argv.indexOf('--page'), r = measure(i > 0 ? process.argv[i + 1] : undefined), mib = b => (b / 1048576).toFixed(1) + ' MiB';
  if (process.argv.includes('--json')) { console.log(JSON.stringify(r, null, 1)); process.exit(0); }
  console.log(`lines-size: the page ${mib(r.page)}; ${r.lines} lines to translate, ${r.chars.toLocaleString('en-US')} characters of English (dev. lines left out): about ${Math.round(r.perLang / 1024)} KB a language`);
  for (const s of r.steps) console.log(`  with the ${s.set} set (${s.languages} languages, ${s.upTo} in all): ${mib(s.bytes)} ${s.fits ? 'fits' : 'is over'} the catalogue's 25 MiB`);
}

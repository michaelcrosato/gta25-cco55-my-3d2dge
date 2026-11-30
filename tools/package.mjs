// The 52in1 package (PLAN-52IN1.md U7, CAT-3, CAT-11; AI Hub Catalogue v1, *The package*, *The screenshots*, *Checks*):
// the built page as games/gta25-index-v2.html with hub:model and hub:effort stamped into its head (here alone: D3 keeps
// model identifiers out of the repository), its three covers taken from that page (1920 x 1440 baseline JPEGs at
// quality 90: the title, then two moments of play, in English, outside a session, nothing over them but the game), then
// 52in1's checker on the package, compared with the wall, and the hub's harness on the packaged page. It prints the
// slug, the sizes and the verdicts, and exits 1 on any ✗, any ! not answered, a cover that is not as the page asks, or a
// harness run that fails. The package is made outside the tree and is never committed.
//   node tools/package.mjs --out <dir> --model "<name>" --effort <level> [--file gta25-index-v2] [--offline]
//                          [--no-harness] [--covers-only]
// (--model as its maker names it, with its version: "Maker Model 1.0", never an identifier; --effort low, medium,
// high, xhigh, max or ultra, or none to leave the tag out.)
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join, resolve, relative, isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { ROOT } from './build.mjs';
import { ANSWERED } from './catalogue-gate.mjs';

export const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max', 'ultra'];
/** the covers (PLAN-52IN1.md 3.2): what each shows and how the page is brought there */
export const COVERS = [
  { what: 'the title', q: '', at: '', wait: 3500 },
  { what: 'ISO at night on Neon Mile, at the wheel', q: 'time=night&weather=clear&view=iso', at: '#play/hotel-marquee', board: true, drive: 0, after: 3000 },
  { what: 'MODE 7 by day in Glass Heights, at the wheel by the Yacht Club', q: 'dev=1&district=glass-heights&time=day&weather=clear&view=side7', at: '#play/yacht-club', board: true, radio: 'surf', drive: 0, after: 3000 },
];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** the page with hub:model and hub:effort in the head, where the catalogue puts them (after hub:controls) */
export function stamp(html, { model, effort }) {
  if (/<meta name="hub:(model|effort)"/.test(html)) throw new Error('package: the page has a hub:model or hub:effort already (D3: the repository\'s page carries neither)');
  const at = html.match(/<meta name="hub:controls" content="[^"]*">\n/);
  if (!at) throw new Error('package: no hub:controls tag to stamp after');
  const tags = `<meta name="hub:model" content="${esc(model)}">\n` + (effort && effort !== 'none' ? `<meta name="hub:effort" content="${esc(effort)}">\n` : '');
  return html.slice(0, at.index + at[0].length) + tags + html.slice(at.index + at[0].length);
}
/** a model's name as the catalogue asks for it: its maker's words with its version, at most 40 characters, never an id */
export function checkModel(model) {
  if (!model || typeof model !== 'string') return 'no --model: the model that wrote this build, as its maker names it ("Maker Model 1.0")';
  if (model.length > 40) return `--model is ${model.length} characters (at most 40)`;
  if (/^[a-z0-9]+(?:[-_.][a-z0-9]+)+$/.test(model)) return `--model "${model}" reads as an identifier: give the name as its maker writes it, with its version`;
  return null;
}
/** a JPEG's size and whether it is baseline (its frame a SOF0, never a progressive SOF2) */
export function jpegInfo(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  for (let i = 2; i + 9 < buf.length;) {
    if (buf[i] !== 0xff) return null;
    const m = buf[i + 1], len = buf.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { baseline: m === 0xc0, height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  return null;
}
/** the wall's name for a game, made from its file's (AI Hub Catalogue v1, *The package*): accents dropped, lowercase,
 *  every run of other characters one hyphen, none at either end, a version at the end left off */
export const slugOf = name => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').replace(/-v?\d+(?:[.-]\d+)*$/, '');
const mib = n => (n / 1048576).toFixed(2) + ' MiB';

/** the first-play hints' ids (src/game/ui/tips.js), read from its source */
const hintIds = () => [...readFileSync(join(ROOT, 'src/game/ui/tips.js'), 'utf8').matchAll(/\{ id: '([a-z0-9_]+)'/g)].map(m => m[1]);
/** the covers, taken from the packaged page as a returning player sees it (the first-play hints seen already: the game's
 *  own tipsSeen setting, kept in the browser), each with what it is checked for */
export async function covers(pagePath, dir, list = COVERS) {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const out = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 720 }, deviceScaleFactor: 2 });
    const warm = await ctx.newPage();
    await warm.goto(pathToFileURL(pagePath).href + '?cover=warm');
    await warm.waitForFunction(() => window.__gtm && window.__gtm.ready, null, { timeout: 30000 });
    const seen = await warm.evaluate(ids => { const S = window.__gtm.game.settings; if (!S.spec('tipsSeen')) S.define({ key: 'tipsSeen', group: 'Hidden', type: 'value', value: () => [] }); S.set('tipsSeen', ids); return (S.tipsSeen || []).length; }, hintIds());
    if (!seen) throw new Error('package: the first-play hints could not be marked seen');
    await warm.close();
    for (const [n, c] of list.entries()) {
      const page = await ctx.newPage(), errors = [];
      page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(pathToFileURL(pagePath).href + (c.q ? '?' + c.q + `&cover=${n}` : `?cover=${n}`) + c.at);
      await page.waitForFunction(() => window.__gtm && window.__gtm.ready, null, { timeout: 30000 });
      if (c.board) {   // (at the wheel: the nearest free car, boarded by its key; its station, as the player would tune it; driven up the street)
        await page.waitForTimeout(1500);
        await page.evaluate(() => { const g = window.__gtm, P = g.crew.ped, v = g.fleet.vehicles.filter(q => !q.driver && q.cls === 'car').sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0]; P.place(v.x + 18, v.y); });
        await page.waitForTimeout(300); await page.keyboard.press('KeyE'); await page.waitForTimeout(2500);
        for (let i = 0; c.radio && i < 8 && await page.evaluate(() => { const s = window.__gtm.crew.ped.seat; return s && s.vehicle.radio; }) !== c.radio; i++) { await page.keyboard.press('Period'); await page.waitForTimeout(400); }   // (the next station, by its key, until it is the one asked)
        if (c.drive) { await page.keyboard.down('KeyW'); await page.waitForTimeout(c.drive); await page.keyboard.up('KeyW'); }
        await page.waitForTimeout(c.after || 400);
      } else await page.waitForTimeout(c.wait);
      const file = join(dir, `${n}.jpg`), buf = await page.screenshot({ type: 'jpeg', quality: 90 });
      writeFileSync(file, buf);
      const seated = await page.evaluate(() => !!(window.__gtm.crew && window.__gtm.crew.ped && window.__gtm.crew.ped.seat));
      const snap = await page.evaluate(() => window.__gtm.game.debug.snapshot());
      out.push({ n, what: c.what, file, bytes: buf.length, jpeg: jpegInfo(buf), errors, seated, scene: snap.scene, hood: snap.hood, view: snap.view, url: 'data:image/jpeg;base64,' + buf.toString('base64') });
      await page.close();
    }
    // no blank frame, and no two alike: each drawn small and compared in a page
    const page = await ctx.newPage();
    const look = await page.evaluate(async urls => {
      const W = 96, H = 72, px = [];
      for (const u of urls) {
        const i = new Image(); await new Promise(r => { i.onload = r; i.src = u; });
        const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(i, 0, 0, W, H);
        const d = g.getImageData(0, 0, W, H).data, y = new Float32Array(W * H);
        for (let k = 0; k < W * H; k++) y[k] = .299 * d[k * 4] + .587 * d[k * 4 + 1] + .114 * d[k * 4 + 2];
        px.push(y);
      }
      const sd = y => { let m = 0; for (const v of y) m += v; m /= y.length; let s = 0; for (const v of y) s += (v - m) ** 2; return Math.sqrt(s / y.length); };
      const diff = (a, b) => { let s = 0; for (let k = 0; k < a.length; k++) s += Math.abs(a[k] - b[k]); return s / a.length; };
      return { sd: px.map(sd), diff: px.map((a, i) => px.map((b, j) => (i < j ? diff(a, b) : null))) };
    }, out.map(o => o.url));
    for (const o of out) { o.sd = look.sd[o.n]; o.url = undefined; }
    return { shots: out, diff: look.diff };
  } finally { await browser.close(); }
}

/** the checker's report read as the catalogue asks (*Checks*: every ✗ fixed, every ! looked at): an error fails; a
 *  warning fails unless it is one looked at and answered (tools/catalogue-gate.mjs ANSWERED, with its answer); a note
 *  (the wall's: this is a game's build 2) is only told */
export function verdicts(problems) {
  const out = { bad: [], answered: [], notes: [] };
  for (const p of problems) {
    const kept = p.level === 'warning' && ANSWERED.find(([re, level]) => re.test(p.text) && level === p.level);
    if (p.level === 'note') out.notes.push(p.text); else if (kept) out.answered.push(kept[2]); else out.bad.push(`${p.level}: ${p.text}`);
  }
  return out;
}
/** a cover's problems (AI Hub Catalogue v1, *The screenshots*) */
export function coverProblems(o, n, c = COVERS[n]) {
  const p = [];
  if (!o.jpeg) p.push('not a JPEG');
  else {
    if (o.jpeg.width !== 1920 || o.jpeg.height !== 1440) p.push(`${o.jpeg.width} x ${o.jpeg.height}, not 1920 x 1440`);
    if (!o.jpeg.baseline) p.push('not a baseline JPEG');
  }
  if (o.errors.length) p.push('page errors: ' + o.errors.join(' | '));
  if (o.sd < 12) p.push(`blank or nearly (its light varies by ${o.sd.toFixed(1)})`);
  if (n === 0 && o.scene !== 'title') p.push(`the title is not up (the scene is ${o.scene})`);
  if (n > 0 && o.scene !== 'play') p.push(`not in play (the scene is ${o.scene})`);
  if (c && c.board && !o.seated) p.push('not at the wheel');
  return p;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const argv = process.argv.slice(2), arg = (k, d = null) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; }, has = k => argv.includes('--' + k);
  const outArg = arg('out'), model = arg('model'), effort = arg('effort'), name = arg('file', 'gta25-index-v2');
  const fail = m => { console.error('package: ' + m); process.exit(2); };
  if (!outArg) fail('no --out <dir> (outside the repository: the package is never committed)');
  const out = resolve(outArg), rel = relative(ROOT, out);
  if (!rel || (!rel.startsWith('..') && !isAbsolute(rel))) fail(`--out ${out} is inside the repository: make the package outside it`);
  const bad = checkModel(model); if (bad) fail(bad);
  if (!effort || (effort !== 'none' && !EFFORTS.includes(effort))) fail(`--effort is one of ${EFFORTS.join(', ')}, or none to leave hub:effort out`);
  if (!/^[A-Za-z0-9-]+$/.test(name)) fail(`--file "${name}": letters, digits and hyphens`);
  // the page is the build of the tree as it is
  const cur = spawnSync(process.execPath, [join(ROOT, 'tools/build.mjs'), '--check'], { encoding: 'utf8' });
  if (cur.status !== 0) fail('dist/index.html is not the build of the tree: node tools/build.mjs first\n' + cur.stdout + cur.stderr);
  // a fresh package: an empty folder, or one this tool made (games/ and covers/ alone)
  if (existsSync(out)) {
    const left = readdirSync(out).filter(f => !['games', 'covers'].includes(f));
    if (left.length) fail(`--out ${out} holds other things (${left.join(', ')}): give an empty folder or a package this tool made`);
    rmSync(join(out, 'games'), { recursive: true, force: true }); rmSync(join(out, 'covers'), { recursive: true, force: true });
  }
  const slug = slugOf(name);
  const gamePath = join(out, 'games', name + '.html'), coverDir = join(out, 'covers', slug);
  mkdirSync(join(out, 'games'), { recursive: true }); mkdirSync(coverDir, { recursive: true });
  writeFileSync(gamePath, stamp(readFileSync(join(ROOT, 'dist/index.html'), 'utf8'), { model, effort }));
  const size = statSync(gamePath).size;
  console.log(`package: ${out}\n  games/${name}.html  ${mib(size)} (at most 25 MiB)  hub:model "${model}"${effort !== 'none' ? `, hub:effort ${effort}` : ', no hub:effort'}`);
  let failed = 0;
  // the covers
  const C = await covers(gamePath, coverDir);
  for (const o of C.shots) {
    const p = coverProblems(o, o.n);
    console.log(`  covers/${slug}/${o.n}.jpg  ${(o.bytes / 1024).toFixed(0)} KB  ${o.jpeg ? `${o.jpeg.width} x ${o.jpeg.height}${o.jpeg.baseline ? ' baseline' : ''}` : '?'}  ${o.what} (${o.scene}${o.hood ? ', ' + o.hood : ''}${o.view ? ', ' + o.view : ''})${p.length ? '\n    ✗ ' + p.join('\n    ✗ ') : ''}`);
    failed += p.length;
  }
  for (let i = 0; i < C.diff.length; i++) for (let j = i + 1; j < C.diff.length; j++) if (C.diff[i][j] < 8) { console.log(`    ✗ covers ${i} and ${j} are alike (they differ by ${C.diff[i][j].toFixed(1)})`); failed++; }
  console.log('  each cover is read and judged before it is handed in (PROGRESS.md, U7)');
  if (!has('covers-only')) {
    // 52in1's checker, compared with the wall (unless --offline)
    const args = [join(ROOT, 'vendor/52in1-hub/catalogue-check.mjs'), out, ...(has('offline') ? ['--offline'] : [])];
    const human = spawnSync(process.execPath, args, { encoding: 'utf8' }); process.stdout.write(human.stdout.replace(/^/gm, '  ') + human.stderr);
    const json = spawnSync(process.execPath, [...args, '--json'], { encoding: 'utf8' });
    let report = null; try { report = JSON.parse(json.stdout); } catch { console.log('  ✗ the checker gave no report'); failed++; }
    if (report) {
      const problems = [...(report.problems || []), ...(report.games || []).flatMap(g => g.problems || [])];
      const v = verdicts(problems);
      for (const a of v.answered) console.log(`  answered ! ${a}`);
      for (const n of v.notes) console.log(`  note: ${n}`);
      for (const b of v.bad) console.log(`  ✗ the checker: ${b}`);
      failed += v.bad.length;
      for (const g of report.games || []) console.log(`  the slug: ${g.slug} (games/${name}.html${g.version ? ', build ' + g.version : ''})`);
    }
    // the hub's harness on the packaged page: every run hub-check makes
    if (!has('no-harness')) {
      const h = spawnSync(process.execPath, [join(ROOT, 'tests/e2e/hub-harness.mjs'), '--page', gamePath], { encoding: 'utf8', env: { ...process.env } });
      const lines = h.stdout.split('\n').filter(l => /^(ok|FAIL) /.test(l));
      console.log(lines.map(l => '  harness ' + l).join('\n') + (h.status === 0 ? '\n  harness: every run passes (window.__hubCheck.pass, and no console error in a game frame)' : `\n  ✗ harness failed\n${h.stdout}${h.stderr}`));
      if (h.status !== 0) failed++;
    }
  }
  console.log(failed ? `\npackage: ${failed} problem(s)` : `\npackage: ready (${out})`);
  process.exit(failed ? 1 : 0);
}

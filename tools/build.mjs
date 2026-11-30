// Build GRAND THEFT MOTO into one self-contained page: dist/index.html = the template + MOTOR's prelude (the
// deterministic Math, D33) + the vendored engine (a classic script that defines My3D2dge, then its mocap player and GTM's
// cut of the clips) + the game bundle (src/main.js and every content module under src/game, bundled by esbuild into one
// IIFE). A rebuild of an unchanged tree is byte-identical: no dates, no hashes, sorted inputs.
//   node tools/build.mjs            write dist/index.html
//   node tools/build.mjs --check    fail if dist/index.html is not what the sources build (CI, the test gate)
//   node tools/build.mjs --out x    write the page to x instead (a worker's own build: never dist/)
// Other tools import bundle() to get the game script without writing anything.
import { build, buildSync } from 'esbuild';
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, existsSync } from 'node:fs';
import { join, relative, dirname, resolve, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { blockHTML } from '../vendor/my-3d2dge/tools/lines.mjs';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const ENGINE = join(ROOT, 'vendor/my-3d2dge/engine/my-3d2dge.js');
/** the engine's mocap player and GTM's cut of its clips, each a classic script loaded after the engine (in this order) */
/** the engine's modules the game loads, each a classic script after the engine (the arcade cabinet's kit names arcade) */
export const MODULES = ['engine/modules/arcade.js'].map(f => join(ROOT, 'vendor/my-3d2dge', f));
export const MOCAP = ['mocap/readable.js', 'mocap/mocap.js', 'mocap/sets/gtm.js'].map(f => join(ROOT, 'vendor/my-3d2dge', f));
const outArg = process.argv.indexOf('--out'), OUT = outArg > 0 ? resolve(process.argv[outArg + 1]) : join(ROOT, 'dist/index.html');

/** every .js file under src/game, sorted by path: content registers itself when imported */
export function contentFiles() {
  const base = join(ROOT, 'src/game'), out = [];
  const walk = d => { for (const n of readdirSync(d).sort()) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (n.endsWith('.js')) out.push(p); } };
  walk(base);
  return out.map(p => relative(base, p).split('\\').join('/')).sort();
}

/** the content modules, sorted by path; extra ([{ file, as }]: a recipe test's fixtures) are imported as if each file
 *  were at src/game/<as>, in its sorted place, its imports resolved from there */
const contentPlugin = (extra = []) => ({
  name: 'content',
  setup(b) {
    const list = [...contentFiles().map(f => ({ as: f })), ...extra].sort((a, b) => (a.as < b.as ? -1 : a.as > b.as ? 1 : 0));
    b.onResolve({ filter: /^virtual:content$/ }, () => ({ path: 'content', namespace: 'content' }));
    b.onLoad({ filter: /.*/, namespace: 'content' }, () => ({
      contents: list.map(f => `import ${JSON.stringify(f.file ? 'virtual:extra:' + f.as : './' + f.as)};`).join('\n') + '\nexport const CONTENT_FILES = ' + JSON.stringify(list.map(f => f.as)) + ';\n',
      resolveDir: join(ROOT, 'src/game'), loader: 'js',
    }));
    b.onResolve({ filter: /^virtual:extra:/ }, a => ({ path: a.path.slice('virtual:extra:'.length), namespace: 'extra' }));
    b.onLoad({ filter: /.*/, namespace: 'extra' }, a => { const f = extra.find(q => q.as === a.path); return { contents: readFileSync(resolve(ROOT, f.file), 'utf8'), resolveDir: dirname(join(ROOT, 'src/game', f.as)), loader: 'js' }; });
    b.onResolve({ filter: /^\./, namespace: 'extra' }, a => {   // (by path: its folder may be one no file is in yet)
      const f = extra.find(q => q.as === a.importer), own = f && './' + basename(f.as).replace(/\.js$/, '.lines.json');
      return { path: own === a.path ? resolve(ROOT, f.file.replace(/\.js$/, '.lines.json')) : resolve(a.resolveDir, a.path) };   // (its lines file, beside the fixture)
    });
  },
});

/** the lines files (AI Hub Languages v1; PLAN-52IN1.md 3.4): every *.lines.json under src/ (each beside what it serves),
 *  then each kit's the content plays (vendor/my-3d2dge/reference/<kit>.lines.json, beside the slice), sorted by path */
export function linesFiles() {
  const out = [], walk = d => { for (const n of readdirSync(d).sort()) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (n.endsWith('.lines.json')) out.push(p); } };
  walk(join(ROOT, 'src'));
  const kits = [...new Set(contentFiles().flatMap(f => [...readFileSync(join(ROOT, 'src/game', f), 'utf8').matchAll(/virtual:kit\/([\w-]+)/g)].map(m => m[1])))].sort();
  for (const k of kits) { const f = join(ROOT, 'vendor/my-3d2dge/reference', k + '.lines.json'); if (existsSync(f)) out.push(f); }
  return out;
}
/** the page's game-lines block's content: the lines files' lines, notes, max, names and briefs, then the engine's own lines
 *  (engine: { id: line }, the page's engine's: registered(code).engineLines), every map sorted by id so a rebuild is
 *  byte-identical; names always a list (52in1's check wants one); an id given two different lines is an error */
export function gameLines(engine) {
  const out = { version: 1, language: 'en', lines: {}, notes: {}, max: {}, names: [], brief: '' }, briefs = [];
  for (const f of linesFiles()) {
    const L = JSON.parse(readFileSync(f, 'utf8')), at = relative(ROOT, f);
    for (const k of ['lines', 'notes', 'max']) for (const [id, v] of Object.entries(L[k] || {})) {
      if (id in out[k] && JSON.stringify(out[k][id]) !== JSON.stringify(v)) throw new Error(`${at}: ${k} ${id} is given twice, differently`);
      out[k][id] = v;
    }
    for (const n of L.names || []) if (!out.names.includes(n)) out.names.push(n);
    if (L.brief) briefs.push({ depth: at.split(/[\\/]/).length, brief: L.brief });
  }
  briefs.sort((a, b) => a.depth - b.depth);   // (the game's own first, from the lines file at its top, src/main.lines.json; then its parts', by path)
  for (const [id, v] of Object.entries(engine || {})) { if (id in out.lines && JSON.stringify(out.lines[id]) !== JSON.stringify(v)) throw new Error(`engine line ${id} is given by a lines file too, differently`); out.lines[id] = v; }
  const sorted = o => Object.fromEntries(Object.keys(o).sort().map(k => [k, o[k]]));
  out.lines = sorted(out.lines); out.notes = sorted(out.notes); out.max = sorted(out.max);
  out.brief = [...briefs.map(b => b.brief), 'Lines with ids starting engine. are the engine\'s own words: its menus, settings, controls screen, save slots, notices and key names.'].join('\n\n');
  for (const k of ['notes', 'max']) if (!Object.keys(out[k]).length) delete out[k];
  out.names.sort();
  return out;
}

/** the engine's reference slices as text ('virtual:kit/<file>'): an arcade cabinet's starter kit, read-only from
 *  vendor/my-3d2dge/reference (play/arcade.js runs it) */
const kitPlugin = () => ({
  name: 'kit',
  setup(b) {
    b.onResolve({ filter: /^virtual:kit\// }, a => ({ path: a.path.slice('virtual:kit/'.length), namespace: 'kit' }));
    // (a kit's slice as text; its lines, 'virtual:kit/<file>.lines', as their JSON: the content registers them, U6)
    b.onLoad({ filter: /.*/, namespace: 'kit' }, a => (a.path.endsWith('.lines')
      ? { contents: readFileSync(join(ROOT, 'vendor/my-3d2dge/reference', a.path + '.json'), 'utf8'), loader: 'json' }
      : { contents: 'export default ' + JSON.stringify(readFileSync(join(ROOT, 'vendor/my-3d2dge/reference', a.path + '.js'), 'utf8')) + ';', loader: 'js' }));
  },
});

/** the game bundle as one IIFE (a string); extra: content files bundled as if they were under src/game (the recipe
 *  tests' fixtures: [{ file, as }]) */
export async function bundle({ minify = false, extra = [] } = {}) {
  const r = await build({
    entryPoints: [join(ROOT, 'src/main.js')], bundle: true, format: 'iife', target: 'es2022', platform: 'browser',
    write: false, plugins: [contentPlugin(extra), kitPlugin()], legalComments: 'none', charset: 'utf8', logLevel: 'warning', minify,
  });
  return r.outputFiles[0].text;
}

let preludeCode = null;
/** MOTOR's prelude (src/motor/core/prelude.js) as one classic script: it runs before the engine, in the page and in every
 *  headless loader (tests/harness.mjs), and puts the deterministic Math in place (D33) */
export function prelude() {
  if (preludeCode === null) {
    preludeCode = buildSync({
      entryPoints: [join(ROOT, 'src/motor/core/prelude.js')], bundle: true, format: 'iife', target: 'es2022', platform: 'browser',
      write: false, legalComments: 'none', charset: 'utf8', logLevel: 'warning',
    }).outputFiles[0].text;
  }
  return preludeCode;
}

/** the engine's boot splash markup, taken from the engine itself (as the engine's own build does) */
function bootSplash(title) {
  const ctx = { console: { log() {}, warn() {}, error() {} } };
  vm.createContext(ctx);
  vm.runInContext(readFileSync(ENGINE, 'utf8'), ctx, { filename: 'my-3d2dge.js' });
  return ctx.My3D2dge.bootSplash(title);
}

const esc = s => s.replace(/<\/script/gi, '<\\/script');
/** the storage the engine's session recorder may keep for this page (GTM-PATCH 9): the game's own keys, the engine's
 *  record flag and this page's language choice, never another game's in 52in1's shared storage (U1, D54) */
const sessionKeys = id => `globalThis.MY3D2DGE_SESSION_KEYS = ['my3d2dge:${id}:', 'my3d2dge:record', 'lang:' + (location.pathname || '')];\n`;
/** the page's card on 52in1's wall and its hub tags (AI Hub Catalogue v1: src/about.js HUB), attribute values escaped */
const attr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const meta = (name, content) => '<meta name="' + name + '" content="' + attr(content) + '">';
export const card = h => ['<title>' + attr(h.name + ' — ' + h.tagline) + '</title>', meta('description', h.description), meta('theme-color', h.themeColor)].join('\n') + '\n';
export const hubTags = (h, moments = []) => [['hub:catalogue', '1'], ['hub:type', h.type], ['hub:genre', h.genre], ['hub:tags', h.tags.join(', ')], ['hub:controls', h.controls], ['hub:harness', h.harness], ['hub:session', '1'],
  ['hub:source', h.source], ['hub:series', h.series], ['hub:multiplayer', h.multiplayer], ['hub:dualsense', h.dualsense.join(', ')],
  ['hub:session-players', h.session.players], ['hub:session-mode', h.session.mode], ['hub:session-goal', h.session.goal], ['hub:session-howto', h.session.howto], ['hub:session-minutes', h.session.minutes],
  ...Object.entries(h.modes || {}).flatMap(([mode, c]) => [['hub:session-goal-' + mode, c.goal], ['hub:session-howto-' + mode, c.howto], ['hub:session-minutes-' + mode, c.minutes]].filter(([, v]) => v != null)),
  ...moments.map(mo => ['hub:moment', `${mo.id} ${mo.verb} ${mo.seconds} ${mo.goal}`])]   // (one for each moment the content registers: U5)
  .map(([n, v]) => meta(n, v)).join('\n') + '\n';
/** 52in1's session client, pasted into the page unmodified (the hub replaces only an unmodified copy: PLAN-52IN1.md SES-1) */
export const SESSION_CLIENT = join(ROOT, 'vendor/52in1-hub/session.js');
/** what the page's bundle holds, read from it run headless as the tests run it (the engine, its modules and the mocap
 *  first; the game boots to its title with no screen): { moments (the content's: their hub:moment tags), engineLines
 *  (the page's engine's own lines, its core's and its loaded modules': the engine.* ids its game-lines block carries) } */
export function registered(code) {
  const ctx = vm.createContext(vm.constants.DONT_CONTEXTIFY), quiet = () => {};
  Object.assign(ctx, { console: { log: quiet, info: quiet, warn: quiet, error: quiet }, __GTM_OPTIONS__: { hash: '#none', query: {} } });
  vm.runInContext(prelude(), ctx, { filename: 'prelude.js' }); vm.runInContext(readFileSync(ENGINE, 'utf8'), ctx, { filename: 'my-3d2dge.js' });
  for (const f of MODULES) vm.runInContext(readFileSync(f, 'utf8'), ctx, { filename: f });
  for (const f of MOCAP) { const src = readFileSync(f, 'utf8'); vm.runInContext(f.includes('/sets/') ? '(function (window) {\n' + src + '\n})(globalThis);' : src, ctx, { filename: f }); }
  vm.runInContext(code, ctx, { filename: 'game.js' });
  const out = { moments: ctx.__gtm.motor.all('moments').map(s => ({ ...s })), engineLines: JSON.parse(JSON.stringify(ctx.My3D2dge.lang.engineLines())) };
  if (ctx.My3D2dge.current && ctx.My3D2dge.current.dispose) ctx.My3D2dge.current.dispose();
  return out;
}
const block = (rows, indent = '  ') => rows.map(r => indent + (Array.isArray(r) ? `* ${r[0]}: ${r[1]}` : '- ' + r)).join('\n').replace(/--/g, '- -');

export async function page() {
  const about = await import(pathToFileURL(join(ROOT, 'src/about.js')).href);
  const version = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version;
  const template = readFileSync(join(ROOT, 'src/index.template.html'), 'utf8'), code = await bundle(), inside = registered(code);
  const parts = {
    '{{VERSION}}': version, '{{BUILD}}': 'dev-build',
    '{{SOURCE_INFO}}': block(about.SOURCE_INFO), '{{ENGINE_SUMMARY}}': block(about.ENGINE_SUMMARY),
    '<!-- @session -->\n': '<script>\n' + readFileSync(SESSION_CLIENT, 'utf8') + '\n</script>\n',   // (the hub's session client, the page's first script: U4)
    '<!-- @card -->\n': card(about.HUB), '<!-- @hub -->\n': hubTags(about.HUB, inside.moments),
    '<!-- @lines -->\n': blockHTML(gameLines(inside.engineLines)) + '\n',   // (the game-lines block: AI Hub Languages v1, after the session client)
    '<!-- @boot -->': bootSplash(about.GAME.title),
    '<!-- @engine -->': ['<script>\n' + sessionKeys(about.GAME.id) + esc(prelude()) + '\n</script>', ...[ENGINE, ...MODULES, ...MOCAP].map(f => '<script>\n' + esc(readFileSync(f, 'utf8')) + '\n</script>')].join('\n'),
    '<!-- @bundle -->': '<script>\n' + esc(code) + '\n</script>',
  };
  let html = template;
  // a function replacement, so '$' sequences in the engine or the bundle are taken literally
  for (const [k, v] of Object.entries(parts)) { if (!html.includes(k)) throw new Error('template is missing ' + k); html = html.replace(k, () => v); }
  return html;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const html = await page(), check = process.argv.includes('--check');
  if (check) {
    let now = ''; try { now = readFileSync(OUT, 'utf8'); } catch {}
    if (now !== html) { console.error('dist/index.html is stale: run npm run build and commit it'); process.exit(1); }
    console.log('dist/index.html is current (' + (html.length / 1024).toFixed(0) + ' KB)');
  } else {
    mkdirSync(dirname(OUT), { recursive: true }); writeFileSync(OUT, html);
    const again = await page();
    if (again !== html) { console.error('the build is not repeatable: two builds of the same tree differ'); process.exit(1); }
    console.log('wrote ' + relative(ROOT, OUT) + ' (' + (html.length / 1024).toFixed(0) + ' KB, ' + contentFiles().length + ' content files)');
  }
}

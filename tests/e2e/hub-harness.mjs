// 52in1's own conformance run on the game (PLAN-52IN1.md U4, SES-9; AI Hub Session Protocol v1, *Test it*): the hub's
// harness (vendor/52in1-hub/harness.html, bridge.js, round.js, unmodified) served beside the page from one origin, as
// the hub's hub-check plays it: each online mode at 1 and 2 players on a poor network, and once more with the host
// leaving. A run passes when the harness's window.__hubCheck.pass is true and no game frame showed an error in the
// console (CAT-10: the harness counts a frame's uncaught errors from its load on, not its console); every check it made
// is printed.
//   node tests/e2e/hub-harness.mjs [--only parallel] [--players 3,4] [--each-moment] [--page <file>]   (--players: those counts on the poor
//   network instead: test:full's 3 and 4; --each-moment: every moment once, three to a round by &moment=: test:full's)
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { ROOT } from '../../tools/build.mjs';

const HUB = join(ROOT, 'vendor/52in1-hub'), GAME = 'games/gta25-index-v2.html';
const arg = k => (i => (i >= 0 ? process.argv[i + 1] : null))(process.argv.indexOf('--' + k)), only = arg('only');
const PAGE = arg('page') ? resolve(arg('page')) : join(ROOT, 'dist/index.html');   // (--page: another build of it: tools/package.mjs's packaged page)
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const files = { '/harness.html': join(HUB, 'harness.html'), '/bridge.js': join(HUB, 'bridge.js'), '/round.js': join(HUB, 'round.js'), ['/' + GAME]: PAGE };
const POOR = 'latency=150&jitter=50&loss=5&auto=1';   // (hub-check's query, as the README gives it: the harness's own play time)
/** the runs hub-check makes of the game: each online mode hub:multiplayer names at 1 and 2 players, and with the host
 *  leaving (moments: the harness draws three, as the hub does) */
export const RUNS = ['parallel', 'moments'].flatMap(mode => [
  { mode, q: `mode=${mode}&players=1&${POOR}` },
  { mode, q: `mode=${mode}&players=2&${POOR}` },
  { mode, q: `mode=${mode}&players=2&${POOR}&scenario=host-leave` },
]);

/** --players: each count on the poor network, every mode RUNS has */
const page = readFileSync(PAGE, 'utf8'), MOMENTS = [...page.matchAll(/<meta name="hub:moment" content="([a-z0-9-]+) /g)].map(m => m[1]);
const triples = MOMENTS.map((id, i) => MOMENTS.slice(i, i + 3)).filter((_, i) => i % 3 === 0).map(g => (g.length === 3 ? g : [...g, ...MOMENTS].slice(0, 3)));
const runs = process.argv.includes('--each-moment') ? triples.map(g => ({ mode: 'moments', q: `mode=moments&moment=${g.join(',')}&players=1&${POOR}` })) : arg('players') ? [...new Set(RUNS.map(r => r.mode))].flatMap(mode => arg('players').split(',').map(n => ({ mode, q: `mode=${mode}&players=${+n}&${POOR}` }))) : RUNS;
const server = createServer((req, res) => {
  const f = files[decodeURIComponent(req.url.split('?')[0])];
  if (!f || !existsSync(f)) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(f));
});
/** CAT-10 (nothing shows in the console as an error while it loads and plays): what a run's page shows in its console,
 *  every frame's (page.on('console') hears the child frames too, those mounted later included: each moment's fresh frame),
 *  with the uncaught errors and rejections (page.on('pageerror'), which the harness's own count misses until a frame has
 *  loaded). A line is a game frame's when it was written at the game's page, or about a resource a game frame asked for
 *  (a failed load is written at the resource's address); the harness page's own (harness.html, bridge.js, round.js, the
 *  browser's favicon.ico) are shown, not failed; one at no address can't be told apart, and fails */
function listen(page) {
  const asked = new Map(), seen = { game: [], own: [], warnings: [] };
  const inGame = u => { try { return new URL(asked.get(u) ?? u).pathname === '/' + GAME; } catch { return false; } };
  const at = (u, n) => (u ? ` (${u.replace(base, '')}${n >= 0 ? ':' + (n + 1) : ''})` : ' (no address)');
  page.on('request', q => { try { if (!q.isNavigationRequest()) asked.set(q.url(), q.frame().url()); } catch { /* a worker's */ } });
  page.on('console', m => {
    const { url, lineNumber } = m.location(), text = m.text().slice(0, 300);
    if (m.type() === 'error' || m.type() === 'assert') (!url || inGame(url) ? seen.game : seen.own).push(text + at(url, lineNumber));
    else if (m.type() === 'warning' && inGame(url)) seen.warnings.push(text);
  });
  page.on('pageerror', e => { const url = (String(e.stack || '').match(/https?:\/\/[^\s)]+?(?=:\d+:\d+)/) || [''])[0]; (!url || inGame(url) ? seen.game : seen.own).push(`uncaught: ${String(e.message).slice(0, 300)}${at(url)}`); });
  return seen;
}
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`, fails = [];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
try {
  for (const run of runs.filter(r => !only || r.mode === only)) {
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 } }), t0 = Date.now(), seen = listen(page);
    // (how long the harness page's timers were held up: its simulated network and the grace are timers on the thread the
    // game frames draw on, so a loaded machine can hold them past the grace (HANDOFF, the harness's timers); a probe of
    // our own beside the unmodified harness, in its top frame only)
    await page.addInitScript(() => { if (window !== window.top) return; let last = performance.now(); window.__stall = { max: 0, at: 0 }; setInterval(() => { const t = performance.now(), gap = t - last - 20; if (gap > window.__stall.max) window.__stall = { max: gap, at: t / 1000 }; last = t; }, 20); });
    await page.goto(`${base}/harness.html?game=${GAME}&${run.q}`);
    await page.waitForFunction(() => document.body.dataset.complete === 'true', null, { timeout: 180000 });
    const R = await page.evaluate(() => ({ pass: window.__hubCheck.pass, checks: window.__hubCheck.checks, log: window.__hubCheck.log, stall: window.__stall }));
    const held = R.stall ? `, timers held up to ${Math.round(R.stall.max)} ms at ${R.stall.at.toFixed(2)}` : '';
    const quiet = !seen.game.length, pass = R.pass && quiet;
    console.log(`${pass ? 'ok  ' : 'FAIL'} ${run.mode} ${run.q} (${((Date.now() - t0) / 1000).toFixed(1)} s${held})`);
    for (const c of R.checks) console.log(`       ${c.pass ? '✓' : '✗'} ${c.name}${c.detail ? ': ' + c.detail : ''}`);
    console.log(`       ${quiet ? '✓' : '✗'} no error in a game frame's console (CAT-10)${quiet ? '' : ': ' + seen.game.length + '\n         ' + seen.game.join('\n         ')}`);
    if (seen.own.length) console.log(`       (the harness page's own, not the game's: ${[...new Set(seen.own)].join('; ')})`);
    if (seen.warnings.length) console.log(`       (the game frames' warnings, not errors: ${[...new Set(seen.warnings)].join('; ')})`);
    if (!pass) { console.log('       log (the whole run: a failed check\'s messages may be well before the end):\n         ' + R.log.join('\n         ')); fails.push(`${run.mode} ${run.q}`); }
    await page.close();
  }
} finally { await browser.close(); server.close(); }
if (fails.length) { console.error('hub-harness: 52in1\'s harness failed ' + fails.join('; ')); process.exit(1); }
console.log('hub-harness: 52in1\'s harness passes every run hub-check makes');

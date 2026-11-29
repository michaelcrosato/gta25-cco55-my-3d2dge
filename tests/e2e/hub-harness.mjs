// 52in1's own conformance run on the game (PLAN-52IN1.md U4, SES-9; AI Hub Session Protocol v1, *Test it*): the hub's
// harness (vendor/52in1-hub/harness.html, bridge.js, round.js, unmodified) served beside the page from one origin, as
// the hub's hub-check plays it: each online mode at 1 and 2 players on a poor network, and once more with the host
// leaving. A run passes when the harness's window.__hubCheck.pass is true; every check it made is printed.
//   node tests/e2e/hub-harness.mjs [--only parallel] [--players 3,4]   (--players: those counts on the poor network instead:
//   test:full's 3 and 4)
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { ROOT } from '../../tools/build.mjs';

const HUB = join(ROOT, 'vendor/52in1-hub'), GAME = 'games/gta25-index-v2.html';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const files = { '/harness.html': join(HUB, 'harness.html'), '/bridge.js': join(HUB, 'bridge.js'), '/round.js': join(HUB, 'round.js'), ['/' + GAME]: join(ROOT, 'dist/index.html') };
const POOR = 'latency=150&jitter=50&loss=5&auto=1&play=8000';
/** the runs hub-check makes of a parallel game (moments join them with U5) */
export const RUNS = [
  { mode: 'parallel', q: `players=1&${POOR}` },
  { mode: 'parallel', q: `players=2&${POOR}` },
  { mode: 'parallel', q: `players=2&${POOR}&scenario=host-leave` },
];

const arg = k => (i => (i >= 0 ? process.argv[i + 1] : null))(process.argv.indexOf('--' + k)), only = arg('only');
/** --players: each count on the poor network, every mode RUNS has */
const runs = arg('players') ? [...new Set(RUNS.map(r => r.mode))].flatMap(mode => arg('players').split(',').map(n => ({ mode, q: `players=${+n}&${POOR}` }))) : RUNS;
const server = createServer((req, res) => {
  const f = files[decodeURIComponent(req.url.split('?')[0])];
  if (!f || !existsSync(f)) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`, fails = [];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
try {
  for (const run of runs.filter(r => !only || r.mode === only)) {
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 } }), t0 = Date.now();
    await page.goto(`${base}/harness.html?game=${GAME}&${run.q}`);
    await page.waitForFunction(() => document.body.dataset.complete === 'true', null, { timeout: 180000 });
    const R = await page.evaluate(() => ({ pass: window.__hubCheck.pass, checks: window.__hubCheck.checks, log: window.__hubCheck.log.slice(-12) }));
    console.log(`${R.pass ? 'ok  ' : 'FAIL'} ${run.mode} ${run.q} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    for (const c of R.checks) console.log(`       ${c.pass ? '✓' : '✗'} ${c.name}${c.detail ? ': ' + c.detail : ''}`);
    if (!R.pass) { console.log('       log:\n         ' + R.log.join('\n         ')); fails.push(`${run.mode} ${run.q}`); }
    await page.close();
  }
} finally { await browser.close(); server.close(); }
if (fails.length) { console.error('hub-harness: 52in1\'s harness failed ' + fails.join('; ')); process.exit(1); }
console.log('hub-harness: 52in1\'s harness passes every run hub-check makes');

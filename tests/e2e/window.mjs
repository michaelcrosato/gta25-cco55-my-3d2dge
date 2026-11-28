// The whole window at every shape (PLAN-52IN1.md U2, CAT-4; AI Hub Catalogue v1, *In the hub*): the picture reaches
// every edge, 16:9, 21:9, 32:9, 4:3 and a phone or tablet held upright, on the title and in play, with nothing in the
// console. The engine draws the picture in (OX, OY, W x S, H x S) of the canvas: an edge band is OX or OY above 0.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const PAGE = pathToFileURL(resolve('dist/index.html')).href, fails = [];
// (the catalogue's three; 21:9 and 32:9; the covers' 4:3; a phone and a tablet held upright, at their device scales; and a
// desktop window dragged narrow and tall, or short and wide, where the engine's whole-number scale is 1 and the picture
// is as many pixels as the window: src/main.js's expand caps reach them)
const SHAPES = [[1600, 900], [2100, 900], [1200, 900], [2560, 1080], [3440, 1440], [3840, 1080], [960, 720], [390, 844, 3], [820, 1180, 2], [390, 844], [1704, 479]];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const [w, h, dpr = 1] of SHAPES) for (const hash of ['#title', '#play']) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr }), errors = [];
    page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(PAGE + hash); await page.waitForFunction(() => window.__gtm && window.__gtm.ready, null, { timeout: 30000 }); await page.waitForTimeout(600);
    const s = await page.evaluate(() => { const c = window.My3D2dge.current.screen; return { OX: c.OX, OY: c.OY, W: c.W, H: c.H, S: +c.S.toFixed(3) }; });
    const ok = s.OX <= 0 && s.OY <= 0 && !errors.length;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${w}x${h}@${dpr} ${hash.padEnd(6)} buffer ${s.W}x${s.H} at x${s.S}, offset ${s.OX},${s.OY}${errors.length ? ' errors: ' + errors.slice(0, 2).join(' | ') : ''}`);
    if (!ok) fails.push(`${w}x${h}@${dpr} ${hash}`);
    await page.close();
  }
} finally { await browser.close(); }
if (fails.length) { console.error('window: bands or errors at ' + fails.join(', ')); process.exit(1); }
console.log('window: the picture reaches every edge at every shape');

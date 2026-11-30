// The whole window at every shape (PLAN-52IN1.md U2, CAT-4; AI Hub Catalogue v1, *In the hub*): the picture reaches
// every edge, 16:9, 21:9, 32:9, 4:3 and a phone or tablet held upright, on the title and in play, with nothing in the
// console; and it follows when the window is resized. The engine draws the picture in (OX, OY, W x S, H x S) of the
// canvas: an edge band is OX or OY above 0.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const PAGE = pathToFileURL(resolve('dist/index.html')).href, fails = [];
// (the catalogue's three; 21:9 and 32:9; the covers' 4:3; a phone and a tablet held upright, at their device scales; and a
// desktop window dragged narrow and tall, or short and wide, where the engine's whole-number scale is 1 and the picture
// is as many pixels as the window: src/main.js's expand caps reach them)
const SHAPES = [[1600, 900], [2100, 900], [1200, 900], [2560, 1080], [3440, 1440], [3840, 1080], [960, 720], [390, 844, 3], [820, 1180, 2], [390, 844], [1704, 479]];
// (a live resize: one page loaded at 1920 x 1080 and dragged through these, back to where it began, then halved and back:
// 960 x 540 keeps the 480 x 270 picture at half the scale. The resized page must stand as a fresh page at each shape does)
const RESIZES = [[1600, 900], [2560, 1080], [390, 844], [1200, 900], [1920, 1080], [960, 540], [1920, 1080]];
// what the page shows: the engine's screen (its buffer, scale and offset on the canvas), the canvas against the window,
// the UI layer's size, scale and box, and whether the picture's outermost pixels on each edge are drawn (not the bars'
// black nor a canvas cleared and not yet drawn)
const probe = page => page.evaluate(() => {
  const c = window.My3D2dge.current.screen, cv = c.canvas, L = window.__gtm.ui.layer, R = cv.getBoundingClientRect(), U = L.cv.getBoundingClientRect();
  const g = cv.getContext('2d'), w = cv.width, h = cv.height, at = (x, y) => { const d = g.getImageData(x, y, 1, 1).data; return d[3] > 0 && (d[0] | d[1] | d[2]) > 0; };
  const along = (f) => [1, 2, 3, 4, 5, 6, 7].some(i => f(i / 8));
  const edges = { left: along(t => at(0, Math.floor(t * h))), right: along(t => at(w - 1, Math.floor(t * h))), top: along(t => at(Math.floor(t * w), 0)), bottom: along(t => at(Math.floor(t * w), h - 1)) };
  const r2 = v => +v.toFixed(2);
  return { OX: c.OX, OY: c.OY, W: c.W, H: c.H, S: +c.S.toFixed(3), canvas: [w, h], window: [Math.round(innerWidth * (devicePixelRatio || 1)), Math.round(innerHeight * (devicePixelRatio || 1))],
    box: [R.left, R.top, R.width, R.height].map(r2), view: [0, 0, innerWidth, innerHeight], ui: { W: L.W, H: L.H, k: L.k, box: [U.left, U.top, U.width, U.height].map(r2) }, edges };
});
const show = s => `buffer ${s.W}x${s.H} at x${s.S}, offset ${s.OX},${s.OY}`;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** what a page at a shape must show, fresh or resized: no band, the canvas the whole window, nothing in the console */
const bands = (s, errors) => s.OX <= 0 && s.OY <= 0 && same(s.canvas, s.window) && same(s.box, s.view) && !errors.length;
const fresh = new Map();   // (each shape's fresh page, by its shape and link: the resized page is held to it)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const open = async (w, h, dpr, hash) => {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr }), errors = [];
  page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(PAGE + hash); await page.waitForFunction(() => window.__gtm && window.__gtm.ready, null, { timeout: 30000 }); await page.waitForTimeout(600);
  return { page, errors };
};
/** a fresh page's state at a shape (the shapes' loop asked most of them already) */
const freshAt = async (w, h, hash) => {
  const key = `${w}x${h}@1${hash}`; if (fresh.has(key)) return fresh.get(key);
  const { page, errors } = await open(w, h, 1, hash), s = await probe(page); await page.close();
  if (!bands(s, errors)) fails.push(`${w}x${h}@1 ${hash} fresh`);
  fresh.set(key, s); return s;
};
const frames = page => page.evaluate(() => new Promise(go => requestAnimationFrame(() => requestAnimationFrame(go))));   // (the frame after the resize, and the one it draws)
try {
  for (const [w, h, dpr = 1] of SHAPES) for (const hash of ['#title', '#play']) {
    const { page, errors } = await open(w, h, dpr, hash), s = await probe(page);
    const ok = bands(s, errors);
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${w}x${h}@${dpr} ${hash.padEnd(6)} ${show(s)}${errors.length ? ' errors: ' + errors.slice(0, 2).join(' | ') : ''}`);
    if (!ok) fails.push(`${w}x${h}@${dpr} ${hash}`);
    fresh.set(`${w}x${h}@${dpr}${hash}`, s);
    await page.close();
  }
  // the live resize: after each step, on the next frame and again after a settle, the page stands as a fresh one at that
  // shape does (the engine's screen, the canvas, the UI layer; the picture drawn to each edge where the fresh one is)
  for (const hash of ['#title', '#play']) {
    const { page, errors } = await open(1920, 1080, 1, hash), first = await probe(page);
    fresh.set(`1920x1080@1${hash}`, first);
    const ok0 = bands(first, errors);
    console.log(`${ok0 ? 'ok  ' : 'FAIL'} resize ${hash.padEnd(6)} 1920x1080 loaded   ${show(first)}`);
    if (!ok0) fails.push(`resize ${hash} 1920x1080 loaded`);
    for (const [w, h] of RESIZES) {
      await page.setViewportSize({ width: w, height: h });
      for (const when of ['next frame', 'settled']) {
        if (when === 'next frame') await frames(page); else await page.waitForTimeout(500);
        const s = await probe(page), f = await freshAt(w, h, hash);
        const differ = ['OX', 'OY', 'W', 'H', 'S', 'canvas', 'ui'].filter(k => !same(s[k], f[k])).concat(Object.keys(f.edges).filter(e => f.edges[e] && !s.edges[e]).map(e => 'edge ' + e));
        const ok = bands(s, errors) && !differ.length;
        console.log(`${ok ? 'ok  ' : 'FAIL'} resize ${hash.padEnd(6)} -> ${`${w}x${h}`.padEnd(9)} ${when.padEnd(10)} ${show(s)}${differ.length ? '; not as a fresh page: ' + differ.map(k => k + ' ' + JSON.stringify(s[k] ?? s.edges) + ' (fresh ' + JSON.stringify(f[k] ?? f.edges) + ')').join(', ') : ''}${errors.length ? ' errors: ' + errors.slice(0, 2).join(' | ') : ''}`);
        if (!ok) fails.push(`resize ${hash} ${w}x${h} ${when}`);
      }
    }
    await page.close();
  }
} finally { await browser.close(); }
if (fails.length) { console.error('window: bands or errors at ' + fails.join(', ')); process.exit(1); }
console.log('window: the picture reaches every edge at every shape, and follows a resize');

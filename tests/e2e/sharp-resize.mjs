// Sharp MODE 7 through a resize (PLAN.md 5.3's setting; CAT-4, AI Hub Catalogue v1, *The whole window*: "It follows
// when the window is resized"). With the side-scrolling view's SHARP MODE 7 on (Settings, Display), the world's buffer
// is the window's own pixels, and the UI layer and the overlays (marks, signs' glows) keep the game's own scale: the
// stage's baseS and px (src/motor/render/stage.js sharpSync). One page opened in MODE 7 (?view=side7) in play at
// 1920 x 1080, the setting on, is dragged through shapes at other scales. After each step, on its next frame and again
// after a settle, it must stand as a fresh page at that shape with the setting on does: the engine's buffer,
// scale and offset, the stage's base and the overlays' pixel size, the UI layer's size, scale and box, the picture on
// each edge the fresh page draws on, and the HUD where the fresh page draws it (each text's and prompt's box, the
// clock's minute masked, where both draw it: the tips and the ability's name come and go with the time; the HUD's
// corners both drew at 1920 x 1080 drawn at every step). Then, the setting turned off, it stands as a fresh page at its
// last shape with the setting off does: the game's own pixel size again. Each step changes the UI's size in UI pixels,
// so the UI layer lays its canvas out again whatever else it does on a resize.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const PAGE = pathToFileURL(resolve('dist/index.html')).href + '?view=side7#play', fails = [];
// (the game's own scale at each: 4, then 3, 3, 4, 2, 4, 3; the UI 480 x 270, then 426 x 240, 533 x 300, 480 x 270,
// 320 x 240, 480 x 270, 426 x 240 at Standard)
const START = [1920, 1080], RESIZES = [[1280, 720], [1600, 900], [1920, 1080], [640, 480], [1920, 1080], [1280, 720]];
const probe = page => page.evaluate(() => {
  const H = window.__gtm, c = H.game.screen, cv = c.canvas, L = H.ui.layer, st = H.stage, R = H.ui.record(), U = L.cv.getBoundingClientRect();
  const g = cv.getContext('2d'), w = cv.width, h = cv.height, at = (x, y) => { const d = g.getImageData(x, y, 1, 1).data; return d[3] > 0 && (d[0] | d[1] | d[2]) > 0; };
  const along = f => [1, 2, 3, 4, 5, 6, 7].some(i => f(i / 8)), r2 = v => +v.toFixed(2), mask = s => String(s).replace(/\d/g, '#');
  const hud = {};   // (each text and prompt by what it says, its digits masked: its box in UI pixels)
  for (const [kind, list] of [['text', R.texts], ['prompt', R.prompts]]) for (const t of list) hud[kind + ' ' + mask(t.s)] = [t.x, t.y, t.w, t.h].map(r2);
  // (the stage's baseS: the game's own scale while sharp, unread with the setting off)
  return { view: H.views.active, screen: { W: c.W, H: c.H, S: +c.S.toFixed(3), OX: c.OX, OY: c.OY, canvas: [w, h] },
    stage: st.sharp ? { sharp: true, baseS: st.baseS, px: st.px } : { sharp: false, px: st.px }, ui: { W: L.W, H: L.H, k: L.k, box: [U.left, U.top, U.width, U.height].map(r2) },
    edges: { left: along(t => at(0, Math.floor(t * h))), right: along(t => at(w - 1, Math.floor(t * h))), top: along(t => at(Math.floor(t * w), 0)), bottom: along(t => at(Math.floor(t * w), h - 1)) },
    hud };
});
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const show = s => `buffer ${s.screen.W}x${s.screen.H} at x${s.screen.S}, ${s.stage.sharp ? 'base ' + s.stage.baseS : 'not sharp'}, px ${s.stage.px}, UI ${s.ui.W}x${s.ui.H} at x${s.ui.k}`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
/** a page at a shape in MODE 7 in play, Sharp MODE 7 turned on (or left off) */
const open = async (w, h, sharp = true) => {
  const page = await browser.newPage({ viewport: { width: w, height: h } }), errors = [];
  page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(PAGE); await page.waitForFunction(() => window.__gtm && window.__gtm.ready, null, { timeout: 30000 });
  if (sharp) await page.evaluate(() => window.__gtm.game.settings.set('sharpSide7', true));
  await page.waitForTimeout(800);
  return { page, errors };
};
const fresh = new Map();
/** a fresh page's state at a shape: in MODE 7, sharp (its buffer the window's own pixels) or not */
const freshAt = async (w, h, sharp = true) => {
  const key = `${w}x${h}${sharp ? '' : ' off'}`; if (fresh.has(key)) return fresh.get(key);
  const { page, errors } = await open(w, h, sharp), s = await probe(page); await page.close();
  const ok = s.view === 'side7' && s.stage.sharp === sharp && (s.screen.S === 1) === sharp && same(s.screen.canvas, [w, h]) && !errors.length;
  console.log(`${ok ? 'ok  ' : 'FAIL'} fresh ${key.padEnd(9)} ${show(s)}${errors.length ? ' errors: ' + errors.slice(0, 2).join(' | ') : ''}`);
  if (!ok) fails.push(`fresh ${key}`);
  fresh.set(key, s); return s;
};
let core = [];   // (the HUD's corners: the texts both the fresh page and the resized one drew at 1920 x 1080)
/** where the resized page stands apart from the fresh one (none: as a fresh page) */
const apart = (s, f) => {
  const out = [];
  for (const k of ['view', 'screen', 'stage', 'ui']) if (!same(s[k], f[k])) out.push(`${k} ${JSON.stringify(s[k])} (fresh ${JSON.stringify(f[k])})`);
  for (const e of Object.keys(f.edges)) if (f.edges[e] && !s.edges[e]) out.push(`nothing drawn on the ${e} edge`);
  for (const [k, box] of Object.entries(f.hud)) if (k in s.hud && !same(s.hud[k], box)) out.push(`${k} at ${s.hud[k].join(',')} (fresh ${box.join(',')})`);
  for (const k of core) if (k in f.hud && !(k in s.hud)) out.push(`${k} not drawn`);
  return out;
};
const frames = page => page.evaluate(() => new Promise(go => requestAnimationFrame(() => requestAnimationFrame(go))));   // (the frame after the resize, and the one it draws)
try {
  const [w0, h0] = START, f0 = await freshAt(w0, h0);
  const { page, errors } = await open(w0, h0), first = await probe(page);
  core = Object.keys(first.hud).filter(k => k.startsWith('text ') && k in f0.hud);
  const d0 = apart(first, f0); if (core.length < 4) d0.push(`the HUD's corners: ${core.length} texts drawn by both`);
  console.log(`${d0.length || errors.length ? 'FAIL' : 'ok  '} loaded ${`${w0}x${h0}`.padEnd(9)}            ${show(first)}${d0.length ? '; not as a fresh page: ' + d0.join('; ') : ''}`);
  if (d0.length || errors.length) fails.push(`loaded ${w0}x${h0}`);
  for (const [w, h] of RESIZES) {
    await page.setViewportSize({ width: w, height: h });
    for (const when of ['next frame', 'settled']) {
      if (when === 'next frame') await frames(page); else await page.waitForTimeout(600);
      const s = await probe(page), f = await freshAt(w, h), d = apart(s, f), ok = !d.length && !errors.length;
      console.log(`${ok ? 'ok  ' : 'FAIL'} -> ${`${w}x${h}`.padEnd(9)} ${when.padEnd(10)} ${show(s)}${d.length ? '; not as a fresh page: ' + d.join('; ') : ''}${errors.length ? ' errors: ' + errors.slice(0, 2).join(' | ') : ''}`);
      if (!ok) fails.push(`${w}x${h} ${when}`);
    }
  }
  // (the setting off at the last shape: the game's own pixel size there)
  const [w1, h1] = RESIZES[RESIZES.length - 1];
  await page.evaluate(() => window.__gtm.game.settings.set('sharpSide7', false)); await page.waitForTimeout(600);
  const s1 = await probe(page), f1 = await freshAt(w1, h1, false), d1 = apart(s1, f1), ok1 = !d1.length && !errors.length;
  console.log(`${ok1 ? 'ok  ' : 'FAIL'} the setting off at ${w1}x${h1}  ${show(s1)}${d1.length ? '; not as a fresh page: ' + d1.join('; ') : ''}${errors.length ? ' errors: ' + errors.slice(0, 2).join(' | ') : ''}`);
  if (!ok1) fails.push(`${w1}x${h1} the setting off`);
  await page.close();
} finally { await browser.close(); }
if (fails.length) { console.error('sharp-resize: not as a fresh page at ' + fails.join(', ')); process.exit(1); }
console.log('sharp-resize: Sharp MODE 7 follows a resize, as a fresh page at every shape');

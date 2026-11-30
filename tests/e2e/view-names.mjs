// The views' names in the player's language (U6, LNG-1): the HUD's where line names the view (ISO, TOP-DOWN, MODE 7,
// CHASE), and each is a line (src/motor/render/view-manager.lines.json, depth/*.lines.json). In ar-XB every letter of a
// line is drawn in Arabic, so an English view name on the screen is one drawn from text that never went through E.t.
// The page in ar-XB (its <html lang> says so: LNG-3), its font hooked, the four views turned through by their key (V),
// what each frame draws read.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ok = (what, pass, detail = '') => { console.log(`${pass ? 'ok  ' : 'FAIL'} ${what}${detail ? ': ' + detail : ''}`); if (!pass) process.exitCode = 1; };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(pathToFileURL(resolve('dist/index.html')).href + '?lang=ar-XB#play');
  await page.waitForFunction(() => window.__gtm && window.__gtm.ready, null, { timeout: 30000 });
  const lang = await page.evaluate(() => document.documentElement.lang);   // (LNG-3: the page's <html lang> set to the language shown)
  ok('<html lang> is ar-XB', lang === 'ar-XB', lang);
  await page.evaluate(() => { const E = window.__gtm.motor.E, o = E.font.text; window.__drawn = new Set(); E.font.text = function (g, s, ...a) { window.__drawn.add(String(s)); return o.call(this, g, s, ...a); }; });
  const seen = [];
  for (let i = 0; i < 4; i++) {
    await page.waitForTimeout(600);
    await page.evaluate(() => window.__drawn.clear()); await page.waitForTimeout(300);
    const s = await page.evaluate(() => ({ view: window.__gtm.game.debug.snapshot().view, drawn: [...window.__drawn] }));
    const english = s.drawn.filter(t => /\b(ISO|TOP-DOWN|MODE 7|CHASE)\b/.test(t));
    seen.push(s.view);
    ok(`${s.view}: no English view name drawn`, !english.length, english.join(' | '));
    await page.keyboard.press('KeyV');
  }
  ok('the four views turned through', new Set(seen).size === 4, seen.join(', '));
  ok('no page errors', !errors.length, errors.join(' | '));
} finally { await browser.close(); }

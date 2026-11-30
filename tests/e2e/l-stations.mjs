// The L's prompts in the player's language (U6, D59): UP TO THE L, DOWN TO THE STREET, BOARD THE L and GET OFF name
// their station by its label, the district's Line, which MOTOR's Transit gives by the station's name (the identity the
// trains and the bot compare: tests/sim/l-stations.test.mjs). In ar-XB every letter of a line is drawn in Arabic, so a
// station's English name on the screen (PALM, NEON MILE...) is one drawn from its identity, never through E.t. The page
// in ar-XB, its font hooked: at the foot of Palm's stairs, at their top on the platform, and aboard a train there till
// it stops at the next station, what each frame draws read.
//   node tools/build.mjs && node tests/e2e/l-stations.mjs
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ok = (what, pass, detail = '') => { console.log(`${pass ? 'ok  ' : 'FAIL'} ${what}${detail ? ': ' + detail : ''}`); if (!pass) process.exitCode = 1; };
const NAMES = /palm|neon mile|brickyard|harbor/i;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_BROWSERS_PATH ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(pathToFileURL(resolve('dist/index.html')).href + '?lang=ar-XB&seed=1&time=day&weather=clear#play');
  await page.waitForFunction(() => window.__gtm && window.__gtm.ready && window.__gtm.fleet && window.__gtm.fleet.transit, null, { timeout: 60000 });
  await page.evaluate(() => { const E = window.__gtm.motor.E, o = E.font.text; window.__drawn = new Set(); E.font.text = function (g, s, ...a) { window.__drawn.add(String(s)); return o.call(this, g, s, ...a); }; });
  /** what the frames draw for a while: the strings, and those that name a station in English */
  const read = async (ms = 500) => { await page.evaluate(() => window.__drawn.clear()); await page.waitForTimeout(ms); return page.evaluate(() => [...window.__drawn]); };
  // the station's label as the prompt shows it (in capitals, in ar-XB's letters)
  const shown = await page.evaluate(() => { const G = window.__gtm, M = G.motor, T = G.fleet.transit; return Object.fromEntries(T.stations.map(s => [s.name, M.up(T.label(s.name))])); });
  ok('the stations\' labels are in Arabic', Object.values(shown).every(s => s && !/[A-Za-z]/.test(s)), JSON.stringify(shown));
  const check = async (what, at) => {
    const drawn = await read(), named = drawn.filter(s => NAMES.test(s)), has = drawn.some(s => s.includes('⁨' + shown[at] + '⁩'));   // (the prompt's blank, isolated: the where line's hood may hold the word too)
    ok(`${what}: the prompt names ${at} by its label`, has, has ? '' : drawn.filter(s => /\S/.test(s)).slice(0, 12).join(' | '));
    ok(`${what}: no station's English name drawn`, !named.length, named.join(' | '));
  };
  // at the foot of Palm's stairs, on the sidewalk: UP TO THE L
  await page.evaluate(() => { const G = window.__gtm, st = G.fleet.transit.stations.find(s => s.name === 'Palm'), f = st.sides[0].foot; G.teleport(f[0], f[1]); });
  await page.waitForTimeout(600); await check('the street', 'Palm');
  // at their top, on the platform: DOWN TO THE STREET
  await page.evaluate(() => { const G = window.__gtm, st = G.fleet.transit.stations.find(s => s.name === 'Palm'), t = st.sides[0].top; G.crew.ped.place(t[0], t[1], t[2]); G.game.cam.snap = true; });
  await page.waitForTimeout(600); await check('the platform', 'Palm');
  // a train stopped there, in reach of its doors: BOARD THE L (the platform's middle, beside the track)
  await page.evaluate(() => { const G = window.__gtm, st = G.fleet.transit.stations.find(s => s.name === 'Palm'), p = st.sides[0].platform; G.crew.ped.place(p[0], p[1], p[2]); G.game.cam.snap = true; });
  const boarded = await page.waitForFunction(() => { const G = window.__gtm; return !!G.fleet.transit.trainAt(G.crew.ped); }, null, { timeout: 150000, polling: 50 }).then(() => true, () => false);
  ok('a train stopped at Palm', boarded);
  if (boarded) {
    await check('beside the train', 'Palm');
    // aboard, till it stops at the next station: GET OFF
    await page.evaluate(() => { const G = window.__gtm, T = G.fleet.transit, at = T.trainAt(G.crew.ped); T.board(G.crew.ped, at.train, at.car); });
    const next = await page.waitForFunction(() => { const tr = window.__gtm.crew.ped.onTrain; return tr && tr.train.state === 'stop' && tr.train.station !== 'Palm' ? tr.train.station : null; }, null, { timeout: 150000, polling: 50 }).then(h => h.jsonValue(), () => null);
    ok('the train stopped at the next station', !!next, next || '');
    if (next) await check('aboard, stopped', next);
  }
  ok('no page errors', !errors.length, errors.join(' | '));
} finally { await browser.close(); }

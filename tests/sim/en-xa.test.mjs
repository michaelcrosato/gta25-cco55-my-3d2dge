// en-XA on the screens the UI audit's walk found wanting (U6, LNG-5; AI Hub Languages v1's test languages: "plain text on
// screen is a line missing from the list; a missing ] is a box that cuts text off"), headless: each frame's record read
// by record.js's auditBrackets, the rule tools/ui-audit.mjs walks every screen with in ?lang=en-XA. The title's version
// and the demo's game id are lines; the Credits & About's licence is a line (under dev.: never translated, as it is
// written in every language) and a paragraph paged over two pages says so; Viv is named on the phone by her line; the
// phone's cab app's title is cut to its card by the kit (cutTo: that screen's rule, recorded as a cut); the weapon
// wheel's empty slots show their short lines where the word doesn't fit, never three letters of a bracketed word. And
// English as it was on each.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGame, holdCode } from '../harness.mjs';
import { auditBrackets } from '../../src/motor/ui/record.js';
import { ENGINE_CREDIT } from '../../src/about.js';

const STEP = 1 / 120, SIZES = [['1080p', {}], ['720p', { p720: true }], ['HUD Huge', { p720: true, hud: 2 }]];
/** the game headless at a deep link in a language (null: English), at a size: o.p720 (a 1280 x 720 canvas, the engine's
 *  S = 3 there), o.hud (a HUD size); frame(): the UI layer drawn and its record */
async function open(hash, lang, o = {}) {
  const L = await loadGame({ hash, query: lang ? { lang } : {} }), { game, gtm } = L;
  if (o.p720) gtm.ui.layer._device = () => ({ w: 1280, h: 720, S: 3, dpr: 1 });
  if (o.hud) game.settings.set('hudSize', o.hud);
  game.advance(.5);
  const app = { ui: gtm.ui, game, bindings: gtm.bindings };
  return { ...L, S: gtm.motor.str, frame: () => { gtm.motor.uiFrame(app, game.scene); return gtm.ui.record(); } };
}
const words = R => [...R.texts].map(t => t.s);
/** a list's row by its line's id, chosen (its act) */
const choose = (gtm, id) => { const it = [...gtm.ui.screens.top.list.items].find(i => i.label && i.label.line === id); assert.ok(it, 'a row ' + id); it.act(); };

test('the title\'s version is a line: in en-XA in its brackets; in English as it was', async () => {
  for (const lang of [null, 'en-XA']) {
    const T = await open('', lang), R = T.frame(), ver = words(R).find(s => s.includes(T.E.version));
    assert.ok(ver, `${lang || 'English'}: the version drawn`);
    if (lang) assert.deepEqual([...auditBrackets(R)], [], 'the title in en-XA');
    else assert.equal(ver, T.E.versionLabel().replace(' · ', ' • '), 'English: the engine\'s label, as it was');
  }
});

test('the demo\'s title card: the game\'s id is a line, in its brackets in en-XA; English as it was', async () => {
  for (const lang of [null, 'en-XA']) {
    const T = await open('attract', lang), D = T.gtm.director;
    D.show.splice(D.i + 1, 0, { kind: 'card', id: 'title' }); D._next(); T.game.advance(STEP);
    const R = T.frame(), id = words(R).find(s => s.includes('GrandTheftMoto-5S'));
    assert.ok(id, `${lang || 'English'}: the id drawn`);
    if (lang) assert.deepEqual([...auditBrackets(R)], [], 'the title card in en-XA');
    else assert.equal(id, 'GrandTheftMoto-5S', 'English as it was');
  }
});

test('Credits & About in en-XA: every page\'s words in their brackets, the licence\'s too, a paragraph paged over two pages saying so; English as it was', async () => {
  for (const [size, o] of SIZES.slice(0, 2)) for (const lang of [null, 'en-XA']) {
    const T = await open('', lang, o), { game, gtm } = T;
    T.frame(); choose(gtm, 'title.extras'); T.frame(); choose(gtm, 'title.credits');
    const scr = gtm.ui.screens.top; assert.equal(scr.id, 'credits'); T.frame();
    const n = scr.paging()[1], bad = [], all = [];
    for (let k = 0; k < n; k++) {
      const R = T.frame(); assert.equal(scr.paging()[0], k);
      bad.push(...[...auditBrackets(R)].map(b => `page ${k + 1}: ${b}`)); all.push(...[...R.texts].filter(t => t.box).map(t => t.s));   // (the page's rows: laid in its box)
      holdCode(game, 'ArrowRight');
    }
    assert.ok(n > 1, `${size}: in pages (${n})`);
    if (lang) { assert.deepEqual(bad, [], `${size}: every page`); continue; }
    const read = all.join(' ');
    for (const p of ENGINE_CREDIT.slice(1)) assert.ok(read.includes(p), `${size}: the licence as it is written: ${p.slice(0, 40)}`);
  }
});

test('the phone in en-XA: Viv named by her line, the cab app\'s title cut to its card by the kit (a cut it records); English as it was', async () => {
  for (const lang of [null, 'en-XA']) {
    const T = await open('play', lang), { game, gtm } = T, card = () => gtm.career.card;
    holdCode(game, 'KeyT'); holdCode(game, 'Enter'); assert.equal(card().id, 'contacts');
    let R = T.frame();
    if (lang) assert.deepEqual([...auditBrackets(R)], [], 'CONTACTS'); else assert.ok(words(R).includes('VIV'), 'English: VIV, as it was');
    holdCode(game, 'Enter'); assert.equal(card().id, 'cabs'); R = T.frame();
    if (lang) { assert.deepEqual([...auditBrackets(R)], [], 'the cab app'); assert.ok([...R.texts].some(t => t.cut), 'its title cut to the card, recorded as a cut'); }
    else assert.ok(words(R).includes('LOWTOWN CABS') && ![...R.texts].some(t => t.cut), 'English: its title whole, as it was');
    holdCode(game, 'Escape'); holdCode(game, 'Escape'); holdCode(game, 'ArrowDown'); holdCode(game, 'Enter'); assert.equal(card().id, 'texts'); R = T.frame();
    if (lang) assert.deepEqual([...auditBrackets(R)], [], 'TEXTS'); else assert.ok(words(R).includes('VIV'), 'English: VIV, as it was');
  }
});

test('the weapon wheel in en-XA: an empty slot\'s word whole where it fits, else its short line, never three letters of a bracketed word; English as it was', async () => {
  const ENGLISH = { '1080p': ['HEAVY', 'MELEE', 'SHOTGUN', 'SMG', 'SPECIAL', 'THROWN'], '720p': ['HEAVY', 'MELEE', 'SHOTGUN', 'SMG', 'SPECIAL', 'THROWN'], 'HUD Huge': ['HEAVY', 'MELEE', 'SHO', 'SMG', 'SPE', 'THROWN'] };   // (the crew starts with its fists and a pistol)
  for (const [size, o] of SIZES) for (const lang of [null, 'en-XA']) {
    const T = await open('play', lang, o), { game } = T;
    game.input.press('KeyQ'); game.advance(.5); const R = T.frame(); game.input.release('KeyQ'); game.advance(.1);
    const cx = R.W / 2, cy = R.H / 2 + 4, ring = Math.min(R.W, R.H) * .34, on = t => Math.abs(Math.hypot(t.x + t.w / 2 - cx, t.y + t.h / 2 - cy) - ring) < ring * .3;   // (the slots' words, round the wheel's ring)
    const slots = [...R.texts].filter(on).map(t => t.s).sort();
    assert.equal(slots.length, 6, `${size}: six empty slots: ${slots.join(', ')}`);
    if (lang) assert.deepEqual([...auditBrackets(R)], [], `${size}: the wheel in en-XA`);
    else assert.deepEqual(slots, ENGLISH[size], `${size}: English as it was`);
  }
});
test('the crew wheel while wanted: the two who can\'t be switched to show their short names (DEX, VIV, GUS), whole lines in en-XA', async () => {
  for (const [size, o] of SIZES) for (const lang of [null, 'en-XA']) {
    const T = await open('play', lang, o), { game, gtm } = T;
    gtm.life.wanted.set(2, 'test'); game.advance(.2);
    game.input.press('KeyZ'); game.advance(.6); const R = T.frame(); game.input.release('KeyZ'); game.advance(.1);
    const others = gtm.crew.order.filter(id => id !== gtm.crew.active), drawn = words(R);
    if (lang) assert.deepEqual([...auditBrackets(R)], [], `${size}: the crew wheel in en-XA`);
    else for (const id of others) assert.ok(drawn.includes(id.toUpperCase()), `${size}: ${id.toUpperCase()} in its slot: ${drawn.join(' | ')}`);
  }
});

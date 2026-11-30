// Numbers in the player's language (AI Hub Languages v1, Numbers, dates and controls; PLAN-52IN1.md LNG-2): an amount
// goes to its line as a number, and E.t formats it in the language the line is shown in, 12,500 in English and 12.500
// in German; an amount drawn by itself (the HUD's rounds) and one a line needs with its places after the point (a
// completion's 0.0%) MOTOR formats the same way (num, amount). U6 had handed about sixty amounts to their lines as
// text (String(n)), which no language formats: the HUD's cash read $12500 beside the shop's own $12,500. A number that
// is not an amount (a slot, a turbine's number, a version, the clock, a position such as 3 of 5) stays text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGame, holdCode } from '../harness.mjs';

// a few lines in German, as a translation the hub adds gives them
const DE = { 'play.hud.cash': '{name}   {cash} $', 'career.cash_minus': '-{cash} $', 'round.rampage.progress': '{label} {n}/{need}', 'pause.brief.completion': 'Fortschritt {pct} %' };

test('the HUD\'s cash, a shop\'s price, a count, the rounds and a completion: as English and German write them', async () => {
  const { game, gtm } = await loadGame({ hash: 'play', query: { seed: '1' } }), M = gtm.motor, E = M.E;
  game.advance(.3);
  const frame = () => M.uiFrame({ ui: gtm.ui, game, bindings: gtm.bindings }, game.scene).rec.texts.map(t => t.s);
  const p = gtm.crew.ped, shop = M.get('shops', 'threads'), it = shop.items.find(q => q.id === 'outfit1');
  p.inv.give('buzzsaw', 1080); p.inv.select('buzzsaw');   // (30 in the magazine, 1,050 left)
  gtm.TUNE.price_outfit1 = 12500; gtm.crew.fund = 25000;
  gtm.career._buy(shop, it, { ped: p }); gtm.career.close();   // (bought: its price in a pop, 12,500 left)
  holdCode(game, 'Escape'); holdCode(game, 'KeyE'); assert.equal(gtm.ui.screens.top.tab, 'brief', 'the pause\'s BRIEF');
  const count = () => M.get('rounds', 'rampage').progress({ data: { label: 'RATS', count: 12500, need: 15000 } }).label;   // (a rampage's standing, sent to the hub)
  const en = frame();
  for (const s of ['DEX   $12,500', '-$12,500', '30 / 1,050', 'Completion 0.0%']) assert.ok(en.includes(s), `English: ${s} drawn (${JSON.stringify(en)})`);
  assert.equal(count(), 'RATS 12,500/15,000');
  try {
    E.lang.load({ lines: M.linesBlock(), translations: { de: { lines: DE } }, lang: 'de' }); assert.equal(E.lang.code, 'de');
    const de = frame();
    for (const s of ['DEX   12.500 $', '-12.500 $', '30 / 1.050', 'Fortschritt 0,0 %']) assert.ok(de.includes(s), `German: ${s} drawn (${JSON.stringify(de)})`);
    assert.equal(count(), 'RATS 12.500/15.000');
  } finally { E.lang.load({ lines: M.linesBlock(), lang: 'en' }); }
  game.dispose && game.dispose();
});
test('grouped, the widest the HUD\'s cash and rounds reach still fit: $999,999,999 and 100 / 99,899 at every HUD size, by the audit\'s rules', async () => {
  const { game, gtm } = await loadGame({ hash: 'play', query: { seed: '1' } }), M = gtm.motor;
  game.advance(.3);
  const p = gtm.crew.ped; p.inv.give('hotmess', 99999); p.inv.select('hotmess'); gtm.crew.fund = 999999999;
  for (const size of [0, 1, 2]) {   // (Standard, Large, Huge: the UI layer 480, 384 and 320 wide)
    game.settings.set('hudSize', size); game.advance(.1);
    const R = M.uiFrame({ ui: gtm.ui, game, bindings: gtm.bindings }, game.scene).rec.snapshot(), at = s => R.texts.find(t => t.s === s);
    assert.ok(at('DEX   $999,999,999') && at('100 / 99,899'), `HUD size ${size}: both drawn (${JSON.stringify(R.texts.map(t => t.s))})`);
    assert.deepEqual([...M.auditRecord(R)], [], `HUD size ${size}: inside the safe area, nothing drawn over another`);   // (a local array: the game's lives in its own realm)
  }
  game.dispose && game.dispose();
});

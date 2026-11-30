// The Language menu (AI Hub Languages v1, Choosing the language; PLAN-52IN1.md 3.4, LNG-3): on the title and in
// SETTINGS, DISPLAY while the page has two languages or more and the address names none (E.lang.offer()); it lists
// each language in its own language, the one in use marked, and a choice starts the game again in it (headless, at
// once). On the game's own page (English alone) and inside 52in1 (the hub names the language: ?lang=) it is not there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGame } from '../harness.mjs';

const TR = { es: { lines: { 'title.new_game': 'PARTIDA NUEVA' } }, fr: { lines: { 'title.new_game': 'NOUVELLE PARTIE' } } };
const labels = scr => scr.list.items.map(it => it.label);

test('English alone: no LANGUAGE on the title or in the settings', async () => {
  const { gtm } = await loadGame({ hash: '#title' }), M = gtm.motor, U = gtm.ui.screens;
  assert.equal(M.E.lang.offer(), false);
  assert.ok(!labels(U.top).some(l => M.str(l) === 'LANGUAGE'), 'the title: ' + labels(U.top).map(M.str).join(', '));
});
test('with Spanish and French translated: LANGUAGE on the title and in DISPLAY; the menu lists each in its own language; a choice changes it', async () => {
  const { game, gtm } = await loadGame({ hash: '#title' }), M = gtm.motor, U = gtm.ui.screens, E = M.E;
  E.lang.load({ lines: M.linesBlock(), translations: TR, lang: null });
  assert.equal(E.lang.offer(), true); assert.deepEqual([...E.lang.available], ['en', 'es', 'fr']);
  U.top.enter(); game.advance(.1);   // (the title's menu made again, as on its return)
  const row = U.top.list.items.find(it => M.str(it.label) === 'LANGUAGE');
  assert.ok(row, 'the title offers it: ' + labels(U.top).map(M.str).join(', '));
  assert.equal(row.right, 'English', 'the language in use, in its own language');
  const settings = M.settingsScreen(gtm.app || { ui: gtm.ui, game, bindings: gtm.bindings }, { tab: 1 });
  assert.ok(settings.list.items.some(it => M.str(it.label) === 'LANGUAGE'), 'DISPLAY offers it');
  row.act(); const menu = U.top;
  assert.equal(menu.id, 'language'); assert.deepEqual([...menu.list.items.map(it => it.label)], ['English', 'Español', 'Français']);
  menu.list.items[1].act();
  assert.equal(E.lang.code, 'es', 'chosen'); assert.equal(M.str(M.line('title.new_game')), 'PARTIDA NUEVA', 'and the game speaks it');
});
test('an address that names the language (52in1 always does): no LANGUAGE, the hub\'s menu is in charge', async () => {
  const { gtm } = await loadGame({ hash: '#title' }), M = gtm.motor;
  M.E.lang.load({ lines: M.linesBlock(), translations: TR, lang: 'fr' });
  assert.equal(M.E.lang.offer(), false); assert.equal(M.E.lang.code, 'fr');
});

// MOTOR's lines and their resolver (src/motor/text/lines.js; PLAN-52IN1.md U6, LNG-1, LNG-2, LNG-4, LNG-5): a Line is
// frozen data with a stable key; str() shows it in the player's language through E.t with its English as the fallback,
// and the Critical rule holds: a broken block, a missing, empty or broken line, a dropped tag or a blank left open shows
// the English, and the game carries on. up() keeps {tags}; fit() cuts at a whole letter and closes what it leaves open.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { engineGlobal } from '../harness.mjs';

const E = engineGlobal();
const L = await import('../../src/motor/text/lines.js');
const T = L.lines({ lines: {
  'test.hello': 'Hello, {name}!', 'test.lives': { one: '{count} life left', other: '{count} lives left' },
  'test.press': '{onFoot:interact} STEAL IT', 'test.cash': 'Paid {cash}', 'test.nest': 'You hear: {what}',
} }, 'test');
const block = () => ({ version: 1, language: 'en', lines: L.linesBlock().lines });
const lang = (code, translations = null) => E.lang.load({ lines: block(), translations, lang: code });

test('a Line is frozen data with a stable key; a lines file under its prefix, an id given twice with other words refused', () => {
  const x = T('hello', { name: 'Dex' });
  assert.deepEqual(JSON.parse(JSON.stringify(x)), { line: 'test.hello', vars: { name: 'Dex' } }); assert.ok(Object.isFrozen(x) && L.isLine(x));
  assert.ok(L.isLine(JSON.parse(JSON.stringify(x))), 'a cloned one (a save\'s) is a Line too');
  assert.equal(L.lineKey(x), 'test.hello|[["name","Dex"]]'); assert.equal(L.lineKey('PLAIN'), 'PLAIN', 'a string keeps its key (the bot\'s, unchanged)');
  assert.throws(() => L.lines({ lines: { 'other.x': 'X' } }, 'test'), /not under "test\."/);
  assert.throws(() => L.lines({ lines: { 'test.hello': 'Hi' } }, 'test'), /differently/);
  assert.throws(() => L.lines({ lines: { 'test.bad': { one: 'x' } } }, 'test'), /plural forms with an other/);
});
test('str shows English as written: blanks filled, plural forms, MOTOR\'s prompt tokens kept, strings and numbers as they are', () => {
  lang('en');
  assert.equal(L.str(T('hello', { name: 'Dex' })), 'Hello, Dex!');
  assert.equal(L.str(T('lives', { count: 1 })), '1 life left'); assert.equal(L.str(T('lives', { count: 3 })), '3 lives left');
  assert.equal(L.str(T('press')), '{onFoot:interact} STEAL IT', 'the prompt token for MOTOR to draw as a glyph');
  assert.equal(L.str(T('nest', { what: T('hello', { name: 'Viv' }) })), 'You hear: Hello, Viv!', 'nested Lines first');
  assert.equal(L.str('LOWTOWN'), 'LOWTOWN'); assert.equal(L.str(12500), '12500', 'a number as written (no grouping added)'); assert.equal(L.str(null), '');
});
test('the test languages: en-XA brackets and accents, zh-XC and ar-XB in their letters, the tokens untouched', () => {
  lang('en-XA'); const xa = L.str(T('press'));
  assert.ok(xa.startsWith('[') && xa.endsWith(']') && xa.includes('{onFoot:interact}') && /[ÁÉÍÓÚÑÇ]/.test(xa), xa);
  lang('zh-XC'); const zh = L.str(T('hello', { name: 'Dex' }));
  assert.ok(/[一-鿿]/.test(zh) && zh.includes('Dex'), zh);
  lang('ar-XB'); const ar = L.str(T('lives', { count: 2 }));
  assert.ok(/[؀-ۿ]/.test(ar), ar);
  lang('en');
});
test('Critical: a missing, empty or broken translation, a dropped tag or a blank left open shows the English; the game carries on', () => {
  const tr = lines => ({ es: { lines } });
  lang('es', tr({ 'test.hello': '¡Hola, {name}!' })); assert.equal(L.str(T('hello', { name: 'Dex' })), '¡Hola, Dex!', 'a good translation shown');
  lang('es', tr({ 'test.hello': '' })); assert.equal(L.str(T('hello', { name: 'Dex' })), 'Hello, Dex!', 'an empty one');
  lang('es', tr({ 'test.hello': 42 })); assert.equal(L.str(T('hello', { name: 'Dex' })), 'Hello, Dex!', 'a broken one');
  lang('es', tr({ 'test.lives': { one: '', other: '' } })); assert.equal(L.str(T('lives', { count: 2 })), '2 lives left', 'empty plural forms');
  lang('es', tr({ 'test.press': 'ROBARLO' })); assert.equal(L.str(T('press')), '{onFoot:interact} STEAL IT', 'a tag dropped');
  lang('es', tr({ 'test.hello': '¡Hola, {nombre}!' })); assert.equal(L.str(T('hello', { name: 'Dex' })), 'Hello, Dex!', 'a blank left open');
  E.lang.load({ lines: null, translations: tr({ 'test.hello': '¡Hola!' }), lang: 'es' }); assert.equal(L.str(T('lives', { count: 1 })), '1 life left', 'a broken game-lines block: the English all the same');
  assert.equal(L.str(L.line('test.nowhere')), 'test.nowhere', 'an id no file gives: its id, never a throw');
  lang('en');
});
test('up keeps {tags} and capitals the words; fit cuts at a whole letter and closes the isolates it leaves open', () => {
  lang('en');
  assert.equal(L.up('{onFoot:interact} steal it'), '{onFoot:interact} STEAL IT');
  assert.equal(L.fit('RATS 12/24', 24), 'RATS 12/24'); assert.equal(L.fit('ABCDEFGHIJ', 4), 'ABCD');
  const iso = 'RATS ⁨123⁩/⁨24⁩', f = L.fit(iso, 9);
  assert.ok(f.length <= 9, f); assert.equal((f.match(/⁨/g) || []).length, (f.match(/⁩/g) || []).length, 'every isolate opened is closed');
  assert.equal(L.fit('ééé', 3).normalize('NFC').length <= 2, true, 'never half a letter');
});
test('compareShown sorts shown text in the player\'s language\'s order, not the host\'s (a list of names: the cab service\'s)', () => {
  const was = E.lang.code;
  try {
    E.lang.code = 'sv'; assert.deepEqual(['Ärla', 'Zeta', 'Alfa'].sort(L.compareShown), ['Alfa', 'Zeta', 'Ärla'], 'Swedish: Ä after Z');
    E.lang.code = 'de'; assert.deepEqual(['Ärla', 'Zeta', 'Alfa'].sort(L.compareShown), ['Alfa', 'Ärla', 'Zeta'], 'German: Ä with A');
  } finally { E.lang.code = was; }
});

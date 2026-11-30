// Capitals in the text's own language (PLAN-52IN1.md LNG-2; AI Hub Languages v1, *Building*: "capitals ... in the
// player's language"): MOTOR's up() capitalises a line in the language it is shown in. With a Turkish translation loaded,
// a line Turkish gives shows its dotted capital I (i is İ, ı is I); a line it lacks shows its English, whose i is I, as
// a line shown in English always is; a line inside another keeps its own language's capitals; the {tags} stay as they are.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { engineGlobal } from '../harness.mjs';

const E = engineGlobal();
const L = await import('../../src/motor/text/lines.js');
const T = L.lines({ lines: {
  'caps.taxi': 'Taxi for hire', 'caps.city': 'Big city lights', 'caps.heard': 'Heard it: {what}', 'caps.press': '{onFoot:interact} to ride in it',
  'caps.lives': { one: '{count} life in it', other: '{count} lives in it' }, 'caps.who': '{name} is in',
} }, 'caps');
const block = () => ({ version: 1, language: 'en', lines: L.linesBlock().lines });
const TR = { tr: { lines: { 'caps.taxi': 'Kiralık taksi için', 'caps.heard': 'Duydun mu: {what}', 'caps.press': '{onFoot:interact} ile içine bin', 'caps.who': '{nombre} içeride' } } };
const lang = (code, translations = null) => E.lang.load({ lines: block(), translations, lang: code });

test('a line Turkish gives is capitalised as Turkish: i is İ, ı is I', () => {
  lang('tr', TR);
  assert.equal(E.lang.code, 'tr');
  assert.equal(L.str(T('taxi')), 'Kiralık taksi için');
  assert.equal(L.up(T('taxi')), 'KİRALIK TAKSİ İÇİN');
  assert.equal(L.up(T('press')), '{onFoot:interact} İLE İÇİNE BİN', 'its {tags} as they are');
});
test('a line Turkish lacks shows its English, capitalised as English: its i is I', () => {
  lang('tr', TR);
  assert.equal(L.str(T('city')), 'Big city lights', 'shown in English (no Turkish line)');
  assert.equal(L.up(T('city')), 'BIG CITY LIGHTS');
  assert.equal(L.up(T('lives', { count: 3 })), '3 LIVES IN IT', 'its plural forms too');
  assert.equal(L.str(T('who', { name: 'Vinnie' })), 'Vinnie is in', 'a translation that leaves its blank open: the English (Critical)');
  assert.equal(L.up(T('who', { name: 'Vinnie' })), 'VINNIE IS IN', 'and capitalised as English');
});
test('a line inside another keeps its own language\'s capitals', () => {
  lang('tr', TR);
  assert.equal(L.up(T('heard', { what: T('city') })), 'DUYDUN MU: BIG CITY LIGHTS', 'English inside Turkish');
  assert.equal(L.up(T('heard', { what: T('taxi') })), 'DUYDUN MU: KİRALIK TAKSİ İÇİN', 'Turkish inside Turkish');
});
test('in English every i is I, as it always was; a string as the player\'s language has it', () => {
  lang('en', TR);
  assert.equal(L.up(T('taxi')), 'TAXI FOR HIRE'); assert.equal(L.up(T('city')), 'BIG CITY LIGHTS');
  assert.equal(L.up(T('heard', { what: T('city') })), 'HEARD IT: BIG CITY LIGHTS');
  assert.equal(L.up('{onFoot:interact} ride it'), '{onFoot:interact} RIDE IT');
  lang('tr', TR); assert.equal(L.up('istasyon'), 'İSTASYON', 'a string (no line to say its language): the player\'s');
  lang('en');
});

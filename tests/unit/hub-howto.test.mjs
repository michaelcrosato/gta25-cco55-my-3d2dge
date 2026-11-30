// The card before a round (PLAN-52IN1.md SES-2; AI Hub Session Protocol v1, *Tags*: "hub:session-howto ... at most 80
// characters. The card before a round shows ... the controls a row each, so write them keys first, separated by
// semicolons"; Catalogue v1, *Controls*: "KEYS to ACTION; KEYS to ACTION"): each howto in the built head, the round's
// and each mode's own, is at most 80 characters, its rows split by ';', each row its keys, in the keycap words 52in1's
// checker reads for hub:controls (vendor/52in1-hub/catalogue-check.mjs, its rule copied here and held to the vendored
// file's text), then "to" and the action. hub:controls by the same rule. Evidence: the head was right (8d7f8ff).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page } from '../../tools/build.mjs';
import { HUB } from '../../src/about.js';

// ---- the checker's rule for what the Couch draws as keycaps, copied (catalogue-check.mjs keyAt and opensWithKeys)
const KEY_WORDS = new Set(['wasd', 'arrows', 'space', 'spacebar', 'shift', 'enter', 'return', 'esc', 'escape', 'tab', 'ctrl', 'alt', 'backspace', 'mouse', 'click', 'drag', 'scroll', 'wheel', 'pointer', 'tap', 'swipe', 'touch', 'joystick', 'gamepad', 'gamepads', 'lmb', 'rmb', 'up', 'down', 'left', 'right', 'stick', 'sticks', 'd-pad', 'dpad']);
const KEY_PHRASES = [/^(left|right) shift$/i, /^right mouse$/i, /^mouse wheel$/i, /^right click$/i, /^left click$/i, /^arrow keys$/i, /^number keys$/i, /^movement pad$/i, /^point and click$/i, /^(left|right) (?:stick|analog|thumbstick)$/i];
const PAD_KEYS = /^(?:Cross|Circle|Square|Triangle|Options|Share|Create|Start|Select|Touchpad|PS|[LR][123]|[LR][BT]|[LR]S|Z[LR])$/;
const TOKENS = /[A-Za-z0-9–'!.-]+|[/+−,]/g;
function keyAt(words, i, first) {
  const word = words[i];
  if (!word) return false;
  for (const n of [3, 2]) {
    const run = words.slice(i, i + n);
    if (run.length === n && KEY_PHRASES.some((p) => p.test(run.join(' ')))) return true;
  }
  if (KEY_WORDS.has(word.toLowerCase()) || PAD_KEYS.test(word)) return true;
  if (/^(shift|ctrl|alt|right)-(click|drag)$/i.test(word)) return true;
  if (/^[A-Z]$/.test(word) || /^F\d{1,2}$/.test(word)) return true;
  if (/^\d+(?:[–-]\d+)?$/.test(word)) return true;
  return word === '+' || word === '−' || (first && word === '/');
}
function opensWithKeys(control) {
  const words = String(control ?? '').trim().replace(/^or\s+/i, '').match(TOKENS) || [];
  if (/^(hold|the|keys)$/i.test(words[0] ?? '') && keyAt(words, 1, false)) return true;
  return keyAt(words, 0, true);
}
// ----
/** a row's keys, every word of them a keycap (keys that do the same joined by "or" or "/", a held one starting "hold") */
const allKeys = keys => { const w = keys.match(TOKENS) || []; return w.length > 0 && w.every((x, i) => /^(or|hold)$/i.test(x) || x === '/' || keyAt(w, i, i === 0)); };

const html = await page(), head = html.slice(0, html.indexOf('</head>'));
const tags = [...head.matchAll(/<meta name="hub:([a-z-]+)" content="([^"]*)">/g)].map(m => [m[1], m[2]]);
const howtos = tags.filter(([k]) => /^session-howto(-[a-z-]+)?$/.test(k));

test('the copied rule is the vendored checker\'s, word for word', () => {
  const src = readFileSync(new URL('../../vendor/52in1-hub/catalogue-check.mjs', import.meta.url), 'utf8');
  for (const [what, line] of [['KEY_WORDS', `const KEY_WORDS = new Set(${JSON.stringify([...KEY_WORDS]).replace(/"/g, '\'').replace(/,/g, ', ')});`],
    ['PAD_KEYS', `const PAD_KEYS = ${PAD_KEYS};`], ['TOKENS', `const TOKENS = ${TOKENS};`], ['opensWithKeys', `if (/^(hold|the|keys)$/i.test(words[0] ?? '') && keyAt(words, 1, false)) return true;`]]) assert.ok(src.includes(line), what + ': ' + line);
  assert.ok(src.includes(`const KEY_PHRASES = [${KEY_PHRASES.map(String).join(', ')}];`), 'KEY_PHRASES, the whole list');
  for (const f of [keyAt, opensWithKeys]) assert.ok(src.includes(f.toString()), f.name + ', its whole body');
  assert.equal(opensWithKeys('Move with WASD'), false, 'its own example: words first'); assert.equal(opensWithKeys('WASD or arrows to move'), true);
});
test('each howto in the head, the round\'s and each mode\'s, is at most 80 characters, its rows split by ";", each keys first then "to" and the action', () => {
  assert.deepEqual(howtos.map(([k]) => k), ['session-howto', ...Object.keys(HUB.modes).map(m => 'session-howto-' + m)], 'the round\'s and each mode\'s own');
  for (const [k, text] of howtos) {
    const want = k === 'session-howto' ? HUB.session.howto : HUB.modes[k.slice('session-howto-'.length)].howto;
    assert.equal(text, want, `hub:${k} as src/about.js gives it`);
    assert.ok(text.length <= 80, `hub:${k}: ${text.length} characters`);
    const rows = text.split(';').map(r => r.trim());
    assert.ok(rows.length >= 2 && rows.every(Boolean), `hub:${k}: its rows: ${rows}`);
    assert.equal(rows.join('; '), text, `hub:${k}: rows split by "; "`);
    for (const row of rows) {
      assert.ok(opensWithKeys(row.split(',')[0]), `hub:${k}: "${row}" opens with its keys (the checker's rule)`);
      const m = /^(.+?) to (\S.*)$/.exec(row);
      assert.ok(m && allKeys(m[1]) && /\p{L}/u.test(m[2]), `hub:${k}: "${row}" is KEYS to ACTION, its keys keycaps`);
    }
  }
});
test('hub:controls by the same rule (at most 160)', () => {
  const text = tags.find(([k]) => k === 'controls')[1];
  assert.equal(text, HUB.controls); assert.ok(text.length <= 160, text.length);
  for (const row of text.split(';').map(r => r.trim())) { const m = /^(.+?) to (\S.*)$/.exec(row); assert.ok(opensWithKeys(row) && m && allKeys(m[1]), row); }
});

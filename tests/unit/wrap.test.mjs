// MOTOR's line breaking (src/motor/text/wrap.js; U6, AI Hub Languages v1 Drawing text): at spaces, as English always
// broke; and a script written without spaces (zh-XC, the test language that stands for Chinese) between its words, so
// a tip, a help page or a subtitle in Chinese fits its box (the zh-XC walk found them running off the screen: the
// settings' tips, Credits & About, the field guide's pages).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { engineGlobal } from '../harness.mjs';

const E = engineGlobal();
const { wrapBy } = await import('../../src/motor/text/wrap.js');
const m = t => [...t.replace(/\{[^{}]*\}/g, 'XX')].length * 6;   // (6 px a letter, a tag a button two letters wide)

test('English breaks at its spaces, as it always did', () => {
  assert.deepEqual(wrapBy(m, 'HOLD THE BUTTON TO SPRINT ACROSS TOWN', 60), ['HOLD THE', 'BUTTON TO', 'SPRINT', 'ACROSS', 'TOWN']);
  assert.deepEqual(wrapBy(m, 'SHORT', 60), ['SHORT']);
  assert.deepEqual(wrapBy(m, 'SUPERCALIFRAGILISTIC', 60), ['SUPERCALIF', 'RAGILISTIC'], 'a word wider than the box alone: cut at whole letters (P7: a hash or an address in Credits, laid from the right in Arabic, had run off the screen\'s left)');
  assert.deepEqual(wrapBy(m, 'SEE HTTPS://EXAMPLE.COM/A/LONG/PATH TODAY', 60), ['SEE', 'HTTPS://EX', 'AMPLE.COM/', 'A/LONG/PAT', 'H TODAY'], 'as many lines as it takes, the words after it carried on');
});
test('Chinese, written without spaces, breaks between its words, every line within the box, its tags whole', () => {
  E.lang.code = 'zh';
  const s = '要过大：得着个的要你就一得自说得着不生年，道2以的人的对。{onFoot:map}之不们得着过的也生，一到一下。';
  const rows = wrapBy(m, s, 60);
  assert.ok(rows.length > 1, 'broken: ' + JSON.stringify(rows));
  for (const r of rows) assert.ok(m(r) <= 60, `"${r}" is ${m(r)} px wide`);
  assert.equal(rows.join(''), s, 'nothing lost, nothing added');
  assert.ok(rows.some(r => r.includes('{onFoot:map}')), 'the tag whole');
  E.lang.code = 'en';
});

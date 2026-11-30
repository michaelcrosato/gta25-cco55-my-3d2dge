// The page's size with the translations 52in1 will add (tools/lines-size.mjs; PLAN-52IN1.md LNG-7): the hub's three
// language sets read from its page (9, 17 and 53 languages besides English: its 79), the English counted without the
// dev. lines (each plural form counted), and the built page within the catalogue's 25 MiB with all of them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { languageSets, englishChars, measure, LIMIT } from '../../tools/lines-size.mjs';

test('the hub\'s language sets as its page lists them: 79 languages besides English', () => {
  const sets = languageSets();
  assert.deepEqual(sets.map(s => s.name), ['first', 'second', 'third']);
  assert.equal(sets.flatMap(s => s.codes).filter(c => c !== 'en').length, 79);
});
test('the English counted: dev. lines left out, each plural form counted', () => {
  const r = englishChars({ lines: { 'a.b': 'Hello', 'dev.x': 'never translated', 'a.c': { one: '{count} car', other: '{count} cars' } } });
  assert.deepEqual(r, { chars: 5 + 11 + 12, lines: 2 });
});
test('the built page with every language the hub adds stays within the catalogue\'s 25 MiB (LNG-7)', () => {
  const r = measure();
  assert.equal(r.steps.at(-1).upTo, 79);
  assert.ok(r.steps.at(-1).bytes <= LIMIT, `${(r.steps.at(-1).bytes / 1048576).toFixed(1)} MiB with all 79`);
});

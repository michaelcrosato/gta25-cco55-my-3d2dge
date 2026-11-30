// The debug snapshot reads as the player reads (U6, D59): what tools and tests take from game.debug.snapshot() (the
// objective the mission bot logs, check.mjs prints and the campaign reports) is text in the page's language, never a
// Line's data. MOTOR's default objectives are Lines (src/motor/mission/runtime.lines.json: a stage that gives no words
// of its own shows "Go there"), and so, once moved, is every mission's own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGame } from '../harness.mjs';

test('the snapshot gives an objective that is a Line as its English text, as one given as text', async () => {
  const { game, gtm } = await loadGame({ hash: '#play', query: { seed: '1' } });
  const R = gtm.career.R, M = gtm.motor;
  R.objective = { text: M.line('obj.reach'), hint: null };
  assert.equal(game.debug.snapshot().career.objective, 'Go there', 'a Line: its English');
  R.objective = { text: 'Walk out of the chapel to the street', hint: null };
  assert.equal(game.debug.snapshot().career.objective, 'Walk out of the chapel to the street', 'text: as it is');
});

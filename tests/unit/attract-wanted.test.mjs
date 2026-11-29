// LOWTOWN'S MOST WANTED (the attract mode's card of the local records, src/game/scenes/attract.js): a slot that won't
// read shows (DAMAGED), as it did when the save store gave it that label. U6 P5 made the store give a damaged slot a
// flag and no words (LNG-6), and the card fell through to SLOT 1 at 0% and $0, as if a game were saved there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { engineGlobal } from '../harness.mjs';

engineGlobal();
const { wantedRecords } = await import('../../src/game/scenes/attract.js');
const { str, up, loadLinesHeadless } = await import('../../src/motor/text/lines.js');
loadLinesHeadless();

test('a damaged slot reads (DAMAGED) on the card; a save its place, the autosave and a slot by name', () => {
  const r = wantedRecords([{ slot: '1', label: '', damaged: true }, { slot: '2', label: 'Ironside', completion: 31.5, cash: 900 }, { slot: 'auto', label: '', completion: 2, cash: 10 }]);
  assert.equal(up(r[0].name), '(DAMAGED)'); assert.equal(r[0].completion, 0); assert.equal(r[0].cash, 0);
  assert.equal(str(r[1].name), 'Ironside'); assert.equal(r[1].completion, 31.5);
  assert.equal(up(r[2].name), 'AUTOSAVE');
});

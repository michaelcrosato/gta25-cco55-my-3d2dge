// The L's stations as a player reads them (U6, D59): a station's name (Palm, Neon Mile, Brickyard, Harbor) is its
// identity, which the transit, the trains, the L Courier and the bot compare; what shows is its label, a Line of the
// district's, which MOTOR's Transit gives by the name (label(name); a station that has none shows its name). The L
// Courier's objective had named its stop by the identity, in English in every language: in ar-XB, where every line is
// written in Arabic, the stop stood in Latin letters. The L's prompts: tests/e2e/l-stations.mjs, in the page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGame } from '../harness.mjs';

/** the L Courier at level 1 played by the bot until its first parcel's objective shows: { objective, gtm } */
async function firstParcel(lang = null) {
  const { game, gtm, snap } = await loadGame({ hash: '#mission/job_lcourier', query: { seed: '1', bot: '1', level: '1', ...(lang ? { lang } : {}) } });
  for (let t = 0; t < 30 && !(gtm.career.R.stage && gtm.career.R.stage.id === 'parcel1' && snap().career.objective); t += .5) game.advance(.5);
  return { objective: snap().career.objective, gtm, game };
}

test('the L Courier\'s objective names its stop by the station\'s label: in English as before, in ar-XB no Latin letter', async () => {
  const en = await firstParcel();
  assert.equal(en.objective, 'Parcel 1 of 2: take the L to Brickyard', 'English as it read');
  en.game.dispose && en.game.dispose();
  const ar = await firstParcel('ar-XB');
  assert.ok(ar.objective && !/[A-Za-z]/.test(ar.objective), 'ar-XB: ' + ar.objective);
  ar.game.dispose && ar.game.dispose();
});
test('MOTOR\'s Transit gives a station\'s label by its name; a name no station has, as it is', async () => {
  const { gtm, game } = await loadGame({ hash: '#play', query: { seed: '1' } });
  game.advance(.3);
  const T = gtm.fleet.transit, M = gtm.motor;
  assert.deepEqual([...T.stations].map(s => M.str(T.label(s.name))), ['Palm', 'Neon Mile', 'Brickyard', 'Harbor'], 'each a Line, its English the name');
  assert.ok(T.stations.every(s => M.isLine(T.label(s.name))), 'Lines (the district\'s)');
  assert.equal(T.label('Nowhere'), 'Nowhere');
  game.dispose && game.dispose();
});

// The moment recipe (docs/CONTENT-GUIDE.md, "A 52in1 moment"): a moment in one new file (fixtures/moment.js). It
// registers with no warning, plays as an activity of the kind moment in its stretch's district, opens straight in by
// its deep link with its own countdown and no spoken lines, fails a player who does nothing when its seconds run out,
// and is cleared by the mission bot in time. The build writes its hub:moment tag from the registry (tools/build.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withRecipe, specWarnings } from './kit.mjs';
import { botRun } from '../../tools/bot.mjs';
import { hubTags } from '../../tools/build.mjs';

const AS = 'moments/duster-sixteen.js', ID = 'duster-sixteen', ACT = 'moment_duster_sixteen';

test('a moment from one new file: no warning; an activity of the kind moment; opened straight in; idle fails; the bot clears it', async () => {
  const g = await withRecipe('moment', AS, { hash: `#mission/${ACT}/moment`, query: { seed: '1' } }), { game, gtm, M } = g;
  assert.equal(specWarnings(g, [ID, ACT]).length, 0, specWarnings(g, [ID, ACT]).join('; '));
  const mo = M.get('moments', ID), a = M.get('activities', ACT);
  assert.ok(mo && a, 'registered'); assert.equal(a.kind, 'moment'); assert.equal(a.district, 'ironside', 'in its stretch\'s district');
  assert.ok(hubTags({ name: 'x', tagline: 'x', type: 'Game', genre: 'Action', tags: [], controls: '', harness: '', source: '', series: '', multiplayer: '', dualsense: [], session: {} }, [mo])
    .includes('<meta name="hub:moment" content="duster-sixteen fly 38 Fly the Duster through all sixteen rings">'), 'its tag');
  const R = gtm.career.R; game.advance(.5);
  assert.equal(R.id, ACT); assert.equal(R.state, 'running'); assert.equal(R.lines, null, 'no lines');
  assert.ok(R.timer && R.timer.left <= 38 && R.timer.left > 37, 'its countdown: ' + (R.timer && R.timer.left));
  for (let t = 0; t < 45 && R.state === 'running'; t += .5) game.advance(.5);
  assert.equal(R.state, 'failed', 'a player who does nothing'); assert.equal(M.str(R.failure), 'the rain came first', 'when the clock ran out (the stage\'s own, held to the moment\'s: a line, shown in English)');
  game.dispose && game.dispose();
  const r = await botRun({ id: ACT, seed: 1, secs: 48, extra: [{ file: 'tests/recipes/fixtures/moment.js', as: AS }] });
  assert.ok(r.passed && r.secs <= 38, 'the bot cleared it in time: ' + JSON.stringify(r));
});

// 52in1's moments played in the game (PLAN-52IN1.md U5, SES-8): each registered moment is valid; opened straight into
// by its deep link it shows its own goal and countdown and none of its stretch's spoken lines; the mission bot clears it
// within its seconds; a player who does nothing fails it when they run out (or clears it, for one won by lasting).
// npm test plays seed 1; test:full's mission bot plays every moment on seeds 1-3 (tools/bot.mjs --all).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGame } from '../harness.mjs';
import { botRun } from '../../tools/bot.mjs';

const { gtm: G0, game: g0 } = await loadGame({ hash: '#title' });
const M = G0.motor, MOMENTS = M.all('moments').map(mo => ({ id: mo.id, verb: mo.verb, seconds: mo.seconds, goal: mo.goal, lasts: mo.lasts }));
g0.dispose && g0.dispose();

test('every moment is valid, its activity one of the kind moment, never offered', () => {
  assert.ok(MOMENTS.length >= 5, `at least five moments (the protocol's minimum for a new game): ${MOMENTS.length}`);
  for (const mo of MOMENTS) {
    assert.equal(JSON.stringify(M.checkMoment({ ...M.get('moments', mo.id) }, mo.id)), '[]', mo.id);   // (as JSON: the game's arrays are another realm's)
    const a = M.get('activities', M.momentActivity(mo.id)); assert.equal(a.kind, 'moment', mo.id); assert.ok(!(a.start && a.start.at), mo.id + ': no start on the map');
  }
});

for (const mo of MOMENTS) {
  test(`${mo.id} (${mo.verb}, ${mo.seconds} s): opened straight in; the bot clears it in time; doing nothing ${mo.lasts ? 'lasts it out' : 'fails it'}`, async () => {
    const { game, gtm } = await loadGame({ hash: '#mission/' + M.momentActivity(mo.id) + '/moment', query: { seed: '1' } });
    const R = gtm.career.R; game.advance(.5);
    assert.equal(R.state, 'running', 'started by its deep link'); assert.equal(R.id, M.momentActivity(mo.id));
    assert.ok(R.timer && R.timer.left <= mo.seconds && R.timer.left > mo.seconds - 1, `its own countdown: ${R.timer && R.timer.left}`);
    assert.equal(R.lines, null, 'none of its stretch\'s spoken lines');
    if (R.objective) assert.ok(R.objective.hint, 'the stage\'s objective kept its hint for the bot');
    // (its clock is the game's: a hit's slow motion slows it too, so it is read in the job's own time, R.t)
    const t0 = R.t - R.stageT; let t = 0; for (; t < mo.seconds + 10 && R.state === 'running'; t += .25) { game.advance(.25); assert.equal(R.lines, null, 'no lines at ' + t); }
    const ran = R.t - t0;
    if (mo.lasts) assert.equal(R.state === 'passed' || (R.result && R.result.passed), true, 'lasted out');
    else {   // (failed by its clock, or sooner: an idle player in a rampage's huddle is beaten down)
      assert.equal(R.state, 'failed', `failed by doing nothing (${R.state} after ${t} s)`); assert.ok(ran <= mo.seconds + .3, `by its seconds: ${ran.toFixed(2)}`);
      if (R.failure === 'time') assert.ok(Math.abs(ran - mo.seconds) < .3, `its clock ran out at its seconds: ${ran.toFixed(2)} s of the job's time`);
    }
    game.dispose && game.dispose();
    const r = await botRun({ id: M.momentActivity(mo.id), seed: 1, secs: mo.seconds + 10 });
    assert.ok(r.passed, `the bot cleared it: ${JSON.stringify(r)}`); assert.equal(r.retries, 0, 'at the first try');
    assert.ok(r.secs <= mo.seconds, `within its seconds: ${r.secs} of ${mo.seconds}`);
  });
}

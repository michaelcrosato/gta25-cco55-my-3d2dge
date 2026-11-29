// MOTOR's session layer (src/motor/hub/session.js; PLAN-52IN1.md U4, SES-3 to SES-6), on a stand-in for 52in1's client:
// none without an active hub; connect names the online modes; ready once; playing from the hub's clock; progress only
// while the round runs and only a number; one result; time-up, end and leave heard; nothing after the end.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { engineGlobal } from '../harness.mjs';

engineGlobal();
const { HubSession, hubClient } = await import('../../src/motor/hub/session.js');

function hub(info = { mode: 'parallel', seed: 99 }) {
  const fns = {}, sent = [];
  return { sent, fns, active: true, t: -Infinity,
    connect(o) { sent.push(['connect', o]); return Promise.resolve(info); }, ready() { sent.push(['ready']); }, time() { return this.t; },
    progress(p) { sent.push(['progress', p]); }, result(r) { sent.push(['result', r]); }, fail(m) { sent.push(['fail', m]); }, rng: l => () => l.length / 10,
    on(type, fn) { (fns[type] ||= []).push(fn); return () => { fns[type] = fns[type].filter(f => f !== fn); }; },
    fire(type, e) { for (const f of fns[type] || []) f(e); } };
}

test('no session without an active hub: the page is as it was', () => {
  assert.equal(hubClient({}), null); assert.equal(hubClient({ AIHub: { active: false } }), null);
  assert.equal(HubSession.open({}, {}), null); assert.ok(HubSession.open({}, { AIHub: hub() }) instanceof HubSession);
});
test('connect names every online mode (one as itself), with the seats; null when there is no hub after all', async () => {
  const H = hub(), S = new HubSession(H, { modes: ['parallel'], seats: [1, 4] });
  assert.equal((await S.connect()).seed, 99); assert.deepEqual(H.sent[0], ['connect', { mode: 'parallel', seats: [1, 4] }]);
  const H2 = hub(); await new HubSession(H2, { modes: ['moments', 'parallel'] }).connect(); assert.deepEqual(H2.sent[0][1].mode, ['moments', 'parallel']);
  const H3 = hub(null), S3 = new HubSession(H3); assert.equal(await S3.connect(), null); assert.equal(S3.seed, 1, 'a seed all the same');
  assert.equal(S.seed, 99); assert.equal(S.mode, 'parallel'); assert.equal(S.rng('abc')(), .3, 'the hub\'s own streams');
});
test('ready once; playing from the hub\'s clock at 0; progress only a number, only while it runs; one result; nothing after the end', async () => {
  const H = hub(), S = new HubSession(H); await S.connect(); let up = null, end = null; S.onTimeUp = e => { up = e; }; S.onEnd = e => { end = e; };
  S.ready(); S.ready(); assert.equal(H.sent.filter(s => s[0] === 'ready').length, 1);
  assert.equal(S.playing, false, 'before the start'); H.t = -800; assert.equal(S.playing, false, 'in the countdown'); H.t = 0; assert.equal(S.playing, true);
  S.progress(3, 'RATS 3/24'); S.progress(NaN); S.progress(4);
  assert.deepEqual(H.sent.filter(s => s[0] === 'progress').map(s => s[1]), [{ score: 3, label: 'RATS 3/24' }, { score: 4 }]);
  H.fire('time-up', { graceMs: 3000 }); assert.deepEqual(up, { graceMs: 3000 }); assert.equal(S.over, false, 'time-up alone ends nothing');
  assert.equal(S.result({ score: 4 }), true); assert.equal(S.result({ score: 5 }), false, 'once'); assert.equal(S.over, true);
  S.progress(9); assert.equal(H.sent.filter(s => s[0] === 'progress').length, 2, 'nothing once reported');
  H.fire('leave', { id: 1 }); assert.deepEqual(S.left, [{ id: 1 }]);
  H.fire('end', { reason: 'time' }); assert.deepEqual(end, { reason: 'time' }); assert.equal(S.playing, false);
  S.dispose(); assert.equal(Object.values(H.fns).flat().length, 0, 'its listeners gone');
});
test('the hub\'s end before a result: no result after it', async () => {
  const H = hub(), S = new HubSession(H); await S.connect(); H.t = 10; H.fire('end', { reason: 'void' });
  assert.equal(S.result({ score: 1 }), false); assert.equal(H.sent.filter(s => s[0] === 'result').length, 0);
});
test('fail() once, and nothing sent after it: no ready, progress, result or second fail; the round over for this copy', async () => {
  const H = hub(), S = new HubSession(H); await S.connect(); H.t = 10;
  assert.equal(S.fail('no WebGL'), true); assert.equal(S.fail('again'), false, 'once');
  assert.deepEqual(H.sent.filter(s => s[0] === 'fail'), [['fail', 'no WebGL']], 'one fail, with its message');
  assert.equal(S.over, true, 'over for this copy (a game holds its world then)');
  S.ready(); S.progress(3, 'RATS 3/24'); assert.equal(S.result({ score: 3 }), false, 'no result after it');
  assert.deepEqual(H.sent.map(s => s[0]), ['connect', 'fail'], 'nothing sent after the fail: ' + H.sent.map(s => s[0]).join());
  // a fail mid-round: what was sent before it stays, nothing after
  const H2 = hub(), S2 = new HubSession(H2); await S2.connect(); S2.ready(); H2.t = 0; S2.progress(1); S2.fail('lost the GPU'); S2.ready(); S2.progress(2); S2.result({ score: 2 }); S2.fail('x');
  assert.deepEqual(H2.sent.map(s => s[0]), ['connect', 'ready', 'progress', 'fail']);
  const H3 = hub(), S3 = new HubSession(H3); await S3.connect(); S3.fail(''); S3.fail(''); S3.ready();
  assert.deepEqual(H3.sent.map(s => s[0]), ['connect', 'fail'], 'once with no message too');
});
test('fail() sends nothing once the hub\'s end has come (the end is a round\'s last message)', async () => {
  const H = hub(), S = new HubSession(H); await S.connect(); S.ready();
  H.fire('end', { reason: 'void' });
  assert.equal(S.fail('x'), false, 'no fail after the end');
  assert.ok(!H.sent.some(s => s[0] === 'fail'), 'none sent: ' + H.sent.map(s => s[0]).join());
});

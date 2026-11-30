// MOTOR's session layer (src/motor/hub/session.js; PLAN-52IN1.md U4, SES-3 to SES-6), on a stand-in for 52in1's client:
// none without an active hub; connect names the online modes; ready once; playing from the hub's clock; progress only
// while the round runs and only a number; one result; time-up, end and leave heard; nothing after the end. And the
// start's guard (SES-6): an error before ready() sends AIHub.fail once, the client's one fail shared with HubSession's.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { engineGlobal } from '../harness.mjs';

engineGlobal();
const { HubSession, hubClient, guardStart } = await import('../../src/motor/hub/session.js');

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

// the start's guard (SES-6, the protocol's Leaving: "AIHub.fail(message): the game cannot run in this browser"): inside a
// session, from the page's start until the round says ready(), an error that stops the game starting tells the hub
/** a stand-in for the engine's game: fail(where, e) reports it and calls onError(e, where), ignoring a throw, as
 *  my-3D2dge's game.fail does */
function stubGame() {
  const G = { errors: [], onError: undefined, fail(where, e) { G.errors.push(where); if (G.onError) try { G.onError(e, where); } catch (e2) { /* the engine's way */ } } };
  return G;
}
/** a stand-in for the browser's window: the client on it, the listeners added, fire(type, event) */
function stubWindow(AIHub) {
  const L = {};
  return { AIHub, L, addEventListener(t, f) { (L[t] ||= []).push(f); }, removeEventListener(t, f) { L[t] = (L[t] || []).filter(x => x !== f); }, fire(t, ev) { for (const f of L[t] || []) f(ev); } };
}
const failsOf = H => H.sent.filter(s => s[0] === 'fail').map(s => s[1]);

test('outside a session the start\'s guard installs nothing: the game and the window as they were', () => {
  for (const W of [stubWindow(undefined), stubWindow({ ...hub(), active: false })]) {
    const G = stubGame();
    assert.equal(guardStart(G, W), null); assert.equal(G.onError, undefined, 'no handler'); assert.deepEqual(W.L, {}, 'no listener');
  }
});
test('an error before ready() (the game can\'t start here): AIHub.fail once, with a short message naming what failed; a second error sends nothing more', () => {
  const H = hub(), G = stubGame(), W = stubWindow(H);
  assert.equal(typeof guardStart(G, W), 'function', 'installed in a session');
  G.fail('boot step "Paving the streets"', new Error('no canvas'));
  assert.deepEqual(failsOf(H), ['could not start: error in boot step "Paving the streets": no canvas']);
  G.fail('update', new Error('again')); W.fire('error', { error: new Error('and again'), message: 'and again' }); W.fire('unhandledrejection', { reason: new Error('once more') });
  assert.equal(failsOf(H).length, 1, 'once: ' + JSON.stringify(H.sent));
  assert.deepEqual(G.errors, ['boot step "Paving the streets"', 'update'], 'the engine reports each, as before');
  const H2 = hub(), G2 = stubGame(); guardStart(G2, stubWindow(H2)); G2.fail('update', new Error('x'.repeat(5000)));
  assert.ok(failsOf(H2)[0].length <= 240, 'short: ' + failsOf(H2)[0].length);
});
test('in a browser, the window\'s uncaught error and unhandled rejection before ready() fail too; an error event that is no script\'s does not', () => {
  for (const [type, ev, said] of [['error', { error: new Error('x is not defined'), message: 'x is not defined' }, 'could not start: script error: x is not defined'],
    ['unhandledrejection', { reason: new Error('no sound') }, 'could not start: unhandled promise rejection: no sound']]) {
    const H = hub(), W = stubWindow(H); guardStart(stubGame(), W); W.fire(type, ev);
    assert.deepEqual(failsOf(H), [said], type);
  }
  const H = hub(), W = stubWindow(H); guardStart(stubGame(), W); W.fire('error', {});
  assert.deepEqual(failsOf(H), [], 'an event with no error or message (as the engine reads it)');
  W.fire('error', { message: 'Script error.' });   // (opaque: another origin's script, an extension's; the game loads none)
  assert.deepEqual(failsOf(H), [], 'an opaque "Script error." is not the game failing to start');
});
test('after ready() an error doesn\'t fail: the engine reports it and the round goes on', async () => {
  const H = hub(), G = stubGame(), W = stubWindow(H); guardStart(G, W);
  const S = new HubSession(H); await S.connect(); S.ready();
  G.fail('update', new Error('a glitch')); W.fire('error', { error: new Error('late'), message: 'late' }); W.fire('unhandledrejection', { reason: 'late' });
  assert.deepEqual(failsOf(H), [], 'no fail once ready'); assert.deepEqual(G.errors, ['update'], 'reported');
  H.t = 0; S.progress(2); assert.equal(S.result({ score: 2 }), true, 'the round goes on');
  assert.deepEqual(H.sent.map(s => s[0]), ['connect', 'ready', 'progress', 'result']);
});
test('one fail per client, shared with HubSession.fail: after the guard\'s, a session sends nothing (no ready, progress, result or fail); after the session\'s, the guard sends none', async () => {
  const H = hub(), G = stubGame(); guardStart(G, stubWindow(H));
  const S = new HubSession(H); await S.connect();
  G.fail('update', new Error('boom'));
  assert.equal(S.over, true, 'over for this copy'); assert.ok(S.failed && /boom/.test(S.failed.message), 'the session knows it');
  assert.equal(S.fail('again'), false, 'no second'); S.ready(); H.t = 0; S.progress(1); assert.equal(S.result({ score: 1 }), false);
  const S2 = new HubSession(H); assert.equal(S2.fail('x'), false, 'nor from a session opened after it'); S2.ready();
  assert.deepEqual(H.sent.map(s => s[0]), ['connect', 'fail'], 'nothing sent after the fail: ' + H.sent.map(s => s[0]).join());
  const H2 = hub(), G2 = stubGame(); guardStart(G2, stubWindow(H2)); const S3 = new HubSession(H2); await S3.connect();
  assert.equal(S3.fail('no moment x'), true); G2.fail('update', new Error('then this'));
  assert.deepEqual(failsOf(H2), ['no moment x'], 'the session\'s, and no second');
});
test('the game\'s own onError still runs, first, even when it throws; no hub after all (connect answered null): nothing; taken away, as it was', () => {
  const H = hub(), G = stubGame(), W = stubWindow(H), seen = [];
  const own = G.onError = (e, where) => { seen.push([where, e.message]); throw new Error('its own bug'); };
  const off = guardStart(G, W); G.fail('draw', new Error('boom'));
  assert.deepEqual(seen, [['draw', 'boom']], 'its handler, with the error and the place'); assert.equal(failsOf(H).length, 1, 'the fail sent all the same');
  off(); assert.equal(G.onError, own, 'its handler back'); assert.deepEqual(Object.values(W.L).flat(), [], 'the listeners gone');
  const H2 = hub(), G2 = stubGame(); guardStart(G2, stubWindow(H2)); H2.active = false;   // (the client standing alone: play on as the game's own page)
  G2.fail('update', new Error('x')); assert.deepEqual(failsOf(H2), []);
});
test('the hub\'s end is the round\'s last message: after it neither the start\'s guard nor a session sends a fail, and an end that came before the session listened is its too', async () => {
  const H = hub(), G = stubGame(), W = stubWindow(H); guardStart(G, W);
  const S = new HubSession(H); await S.connect();
  H.fire('end', { reason: 'sat-out' });   // (a tab hidden while it loads: the hub sits the player out)
  G.fail('update', new Error('the frames came back')); W.fire('error', { error: new Error('late'), message: 'late' });
  assert.deepEqual(failsOf(H), [], 'no fail after the end'); assert.equal(S.fail('x'), false);
  assert.deepEqual(H.sent.map(s => s[0]), ['connect'], 'nothing sent after the end');
  const H2 = hub(), G2 = stubGame(); guardStart(G2, stubWindow(H2));
  H2.fire('end', { reason: 'ended' });   // (before the round's session has listened: the guard heard it)
  G2.fail('hook enter', new Error('broke after the end'));
  assert.deepEqual(failsOf(H2), [], 'the guard: no fail after an end it heard');
  await assert.rejects(new HubSession(H2).connect(), /the round is over/, 'no hello after the end');
  assert.deepEqual(H2.sent, [], 'nothing sent at all');
});
test('after the guard\'s fail a session never connects: no hello, and connect() rejects so the game shows why', async () => {
  const H = hub(), G = stubGame(); guardStart(G, stubWindow(H));
  G.fail('hook enter', new Error('no canvas'));
  const S = new HubSession(H);
  await assert.rejects(S.connect(), /could not run the game: could not start: error in hook enter: no canvas/);
  assert.equal(S.fail('connect: then this'), false, 'the scene\'s own fail is not a second');
  assert.deepEqual(H.sent.map(s => s[0]), ['fail'], 'the one fail, then nothing: ' + H.sent.map(s => s[0]).join());
});
test('an error whose words cannot be read still fails the start, with words of its own', () => {
  const H = hub(), G = stubGame(); guardStart(G, stubWindow(H));
  G.fail('update', Object.create(null));   // (String() of it throws)
  assert.deepEqual(failsOf(H), ['could not start: error in update: an error that cannot be read']);
});

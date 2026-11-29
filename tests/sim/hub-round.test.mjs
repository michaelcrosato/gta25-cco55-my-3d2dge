// 52in1's parallel round, headless (PLAN-52IN1.md U4, SES-3 to SES-7): with the hub's client saying the page is in a
// session (a stand-in AIHub, as the client's first line leaves it), the game goes straight into the round: it connects
// with its online modes, deals the round's job by the round's seed, says ready once with no key press, holds the world
// still until the hub's clock starts it, reports its standing as it goes and its result once (at its job's end, or at
// once at the hub's time-up), and nothing after the hub's end. Two copies on one seed deal the same job and play the
// same world. Without a hub the page is as it was (the title).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGame } from '../harness.mjs';

/** a stand-in for the hub's client in a session: it records what the game says; the test moves its clock and fires
 *  its events. rng(label): the client's own (FNV-1a of the label with the seed, mulberry32) */
function fakeHub({ seed = 777, mode = 'parallel', active = true } = {}) {
  const gen = s => () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const H = {
    active, clock: -Infinity, calls: [], progressed: [], fns: {}, info: null,
    connect(o) { H.calls.push(['connect', o]); H.info = { mode, seed, me: 0, players: [{ id: 0, name: 'P1', color: '#f00' }], round: 1, limitMs: 240000 }; return Promise.resolve(H.info); },
    ready() { H.calls.push(['ready']); },
    time() { return H.clock; },
    rng(label) { let h = 2166136261; for (const c of String(label)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return gen((seed ^ h) >>> 0); },
    on(type, fn) { (H.fns[type] ||= []).push(fn); return () => { H.fns[type] = H.fns[type].filter(f => f !== fn); }; },
    fire(type, e) { for (const f of H.fns[type] || []) f(e); },
    progress(p) { H.progressed.push(p); },
    result(r) { H.calls.push(['result', r]); },
    fail(m) { H.calls.push(['fail', m]); },
    count: k => H.calls.filter(c => c[0] === k).length,
  };
  return H;
}
const tick = () => new Promise(r => setTimeout(r, 0));
async function inRound(H, query = {}) {
  const g = await loadGame({ globals: { AIHub: H }, query });
  await tick(); g.game.advance(.5);   // (the welcome, then the round's job dealt and the play scene entered)
  return g;
}

test('inside a session the game goes straight into a rampage dealt by the round\'s seed, ready once, held until the clock starts it', async () => {
  const H = fakeHub();
  const { game, gtm, snap } = await inRound(H);
  assert.equal(JSON.stringify(H.calls[0]), JSON.stringify(['connect', { mode: ['moments', 'parallel'], seats: [1, 4] }]), 'connects with every online mode it offers (the hub\'s welcome says which)');   // (as JSON: the game's objects are another realm's)
  const C = gtm.career, R = C.R;
  assert.equal(snap().scene, 'play', 'the round\'s: no title, menu or prompt before it');
  assert.ok(/^mayhem_/.test(R.id) && R.stage && R.stage.id === 'rampage', 'a MAYHEM, at its rampage: ' + R.id);
  assert.equal(C.saves.locked, true, 'a round writes no save');
  game.advance(2); assert.equal(H.count('ready'), 1, 'ready once, with no key press');
  const t0 = R.t, h0 = game.stateHash(); game.advance(5);
  assert.equal(R.t, t0, 'the job\'s clock held in the countdown'); assert.equal(JSON.stringify(game.stateHash()), JSON.stringify(h0), 'and the world');
  H.clock = -1500; game.advance(2); assert.equal(R.t, t0, 'still held in the countdown (negative time)');
  const cam0 = [game.cam.x, game.cam.y]; assert.ok(snap().hood, 'the place named in the countdown');
  H.clock = 0; game.advance(3); assert.ok(R.t > t0, 'played once the hub\'s clock starts');
  assert.ok(Math.hypot(game.cam.x - cam0[0], game.cam.y - cam0[1]) < 2, 'the camera was on the player\'s start all through the countdown (the player stood)');
  assert.ok(H.progressed.length > 0 && H.progressed.every(p => Number.isFinite(p.score) && typeof p.label === 'string'), 'its standing as it goes');
  assert.equal(H.count('result'), 0, 'no result while it runs');
  // the hub's time-up: the result at once, and the world still from then on
  H.fire('time-up', { graceMs: 3000 }); assert.equal(H.count('result'), 1, 'the result at once at the time-up');
  const res = H.calls.find(c => c[0] === 'result')[1]; assert.ok(Number.isFinite(res.score) && res.score === (R.data.count || 0), 'its score is its count');
  const n = H.progressed.length, h1 = game.stateHash(); game.advance(3);
  assert.equal(H.count('result'), 1, 'once'); assert.equal(H.progressed.length, n, 'nothing after its result'); assert.equal(JSON.stringify(game.stateHash()), JSON.stringify(h1), 'the world held once it\'s over');
  H.fire('end', { reason: 'time', standings: [] }); game.advance(1); assert.equal(H.count('result'), 1);
  assert.equal(H.count('fail'), 0);
  game.dispose && game.dispose();
});

test('the bot plays a round through: its result is its job\'s end, once, with its count and stats', async () => {
  const H = fakeHub({ seed: 4242 });
  const { game, gtm } = await inRound(H, { bot: '1' });
  const R = gtm.career.R; H.clock = 0;
  for (let t = 0; t < 240 && !H.count('result'); t += .25) game.advance(.25);
  assert.equal(H.count('result'), 1, 'reported when its job ended');
  const res = H.calls.find(c => c[0] === 'result')[1];
  assert.equal(res.score, R.data.count, 'its count'); assert.ok(res.score > 0, 'the bot made some mayhem: ' + res.score);
  assert.ok(res.stats && Object.keys(res.stats).length <= 6 && Object.entries(res.stats).every(([k, v]) => k.length <= 16 && Number.isFinite(v)), JSON.stringify(res.stats));
  game.advance(5); assert.equal(H.count('result'), 1, 'once');
  game.dispose && game.dispose();
});

test('two copies on one seed deal the same job and play the same world; another seed may deal another', async () => {
  const run = async (seed, walk = false, query = {}) => {
    const H = fakeHub({ seed }), { game, gtm } = await inRound(H, query); H.clock = 0;
    if (walk) { game.input.press('KeyD'); game.advance(3); game.input.release('KeyD'); game.advance(3); } else game.advance(6);   // (one player walks east, the other stands)
    const out = { id: gtm.career.R.id, hash: JSON.stringify(game.stateHash()) }; game.dispose && game.dispose(); return out;
  };
  const a = await run(31337), b = await run(31337), c = await run(31337, true);
  assert.equal(a.id, b.id, 'the same job'); assert.equal(a.hash, b.hash, 'the same world, step for step');
  assert.equal(c.id, a.id, 'a player who plays otherwise: the same job');
  const d = await run(31337, false, { seed: '5' }); assert.equal(d.hash, a.hash, 'the world from the round\'s seed, never the page\'s ?seed= (SES-4)'); assert.notEqual(c.hash, a.hash, 'the worlds apart through the player (the rest is the same seed\'s: the job, its set-up, its clock but for the hits it took)');
  const ids = new Set(); for (const s of [1, 2, 3, 4, 5, 6, 7, 8]) { const H = fakeHub({ seed: s }), { game, gtm } = await inRound(H); ids.add(gtm.career.R.id); game.dispose && game.dispose(); }
  assert.ok(ids.size >= 2, 'the deal varies with the seed: ' + [...ids].join());
});

test('without a hub, or with one not active, the page opens on the title as it always did', async () => {
  for (const globals of [{}, { AIHub: fakeHub({ active: false }) }]) {
    const { game, snap } = await loadGame({ globals }); await tick(); game.advance(.5);
    assert.equal(snap().scene, 'title');
    game.dispose && game.dispose();
  }
});

test('moments (U5): straight into the moment the welcome names, set up from the hub\'s stream for it, held till the clock; cleared or failed, reported once { won, time }', async () => {
  // the bot clears it: won, with the hub's time
  const H = fakeHub({ seed: 99, mode: 'moments' }); H.connect = o => { H.calls.push(['connect', o]); return Promise.resolve(H.info = { mode: 'moments', moment: 'boom-gangs', seed: 99, me: 0, players: [], limitMs: 25000 }); };
  const asked = [], rng = H.rng; H.rng = label => { asked.push(label); return rng(label); };
  const { game, gtm, snap } = await inRound(H, { bot: '1' }), R = gtm.career.R;
  assert.equal(JSON.stringify(H.calls[0][1].mode), JSON.stringify(['moments', 'parallel']), 'connects naming both its online modes');
  assert.equal(snap().scene, 'play'); assert.equal(R.id, 'moment_boom_gangs', 'the welcome\'s moment'); assert.ok(asked.includes('boom-gangs'), 'its set-up drew from AIHub.rng(info.moment)');
  game.advance(2); assert.equal(H.count('ready'), 1); const t0 = R.t; game.advance(2); assert.equal(R.t, t0, 'held till the clock');
  let ms = 0; H.time = () => ms; for (let t = 0; t < 30 && !H.count('result'); t += .25) { game.advance(.25); ms += 250; }
  const res = H.calls.find(c => c[0] === 'result'); assert.ok(res, 'reported'); assert.equal(res[1].won, true, 'cleared'); assert.ok(res[1].time > 0 && res[1].time <= 25000, 'with the hub\'s time: ' + res[1].time);
  assert.equal(H.progressed.length, 0, 'a moment sends no progress'); game.advance(3); assert.equal(H.count('result'), 1, 'once');
  game.dispose && game.dispose();
  // a player who does nothing: the hub's time-up comes first (its limit), and it is reported then, not cleared
  const I = fakeHub({ seed: 99, mode: 'moments' }); I.connect = o => { I.calls.push(['connect', o]); return Promise.resolve(I.info = { mode: 'moments', moment: 'boom-gangs', seed: 99, me: 0, players: [], limitMs: 25000 }); };
  const idle = await inRound(I); I.clock = 0; idle.game.advance(10); I.fire('time-up', { graceMs: 3000 });
  const r2 = I.calls.find(c => c[0] === 'result'); assert.ok(r2 && r2[1].won === false, 'failed at the time-up: ' + JSON.stringify(r2));
  idle.game.dispose && idle.game.dispose();
});

test('a round\'s job ends with no card over it: no JOB BLOWN (no retry, no quit) and no JOB DONE; reported once, held (SES-7, SES-8: the round\'s end is the hub\'s)', async () => {
  for (const end of ['fail', 'pass']) {
    const H = fakeHub({ seed: 4242 }), { game, gtm } = await inRound(H), R = gtm.career.R, U = gtm.ui.screens;
    H.clock = 0; game.advance(2); assert.equal(R.state, 'running');
    if (end === 'fail') R.fail('time'); else R.pass();
    game.advance(.5);
    assert.equal(H.count('result'), 1, end + ': reported');
    assert.equal(U.isOpen, false, `${end}: no card over the round (${U.top ? U.top.id : ''})`);
    assert.equal(R.state, end === 'fail' ? 'failed' : 'passed', end + ': nothing to retry or quit');
    game.dispose && game.dispose();
  }
});
test('after the hub\'s end the game takes no input and its sound stops: the screens closed, the audio muted, no pause (SES-5)', async () => {
  const H = fakeHub({ seed: 4242 }), { game, gtm } = await inRound(H), U = gtm.ui.screens;
  H.clock = 0; game.advance(2);
  assert.equal(game.scene.openPause('focus'), true, 'the pause opens while the round runs'); assert.equal(U.isOpen, true);
  H.fire('end', { reason: 'time', standings: [] }); game.advance(.2);
  assert.equal(U.isOpen, false, 'the screens closed at the end'); assert.equal(game.audio.muted, true, 'the game\'s sound off');
  assert.equal(game.scene.pausable, false, 'the engine\'s auto-pause has nothing to open'); assert.equal(game.scene.openPause('focus'), false, 'nor the pause');
  game.dispose && game.dispose();
});

test('a Rampage finished reports its time beside its count (finishers rank first, quickest first); one ended early reports the seconds its clock had left', async () => {
  // finished (the bot, Boom Gangs on this seed): { time, score }, the time the hub's
  const H = fakeHub({ seed: 7 }), { game, gtm } = await inRound(H, { bot: '1' }), R = gtm.career.R;
  let ms = 0; H.time = () => ms; for (let t = 0; t < 150 && !H.count('result'); t += .25) { game.advance(.25); ms += 250; }
  const res = H.calls.find(c => c[0] === 'result')[1];
  assert.equal(R.id, 'mayhem_boom_gangs'); assert.equal(res.score, R.data.need, 'it finished');
  assert.ok(res.time > 0 && res.time <= ms, 'with its time, so the quickest ranks first: ' + JSON.stringify(res));
  game.dispose && game.dispose();
  // the hub's time-up while its clock still runs: no time, and the seconds it had left
  const I = fakeHub({ seed: 7 }), b = await inRound(I); I.clock = 0; b.game.advance(12); I.fire('time-up', { graceMs: 3000 });
  const r2 = I.calls.find(c => c[0] === 'result')[1];
  assert.equal(r2.time, undefined, 'no time: it did not finish'); assert.ok(r2.stats['Seconds left'] > 90, 'the seconds its clock had left: ' + JSON.stringify(r2.stats));
  b.game.dispose && b.game.dispose();
});
test('a Rampage\'s last kill counts when the player goes down in the same step (the job fails before its count is read)', async () => {
  const H = fakeHub({ seed: 1 }), { game, gtm } = await inRound(H), R = gtm.career.R;   // (Zap Rats on this seed)
  H.clock = 0; game.advance(7);
  assert.equal(R.id, 'mayhem_zap_rats'); assert.equal(R.data.count, 0);
  const rat = R.m.tagged('rat').find(a => !a.dead); rat.vitals.health = 0; rat.vitals.dead = true; gtm.crew.ped.vitals.health = 0; gtm.crew.ped.vitals.dead = true;   // (a zap and a hit in one step)
  game.advance(1 / 60);
  assert.equal(R.state, 'failed'); const res = H.calls.find(c => c[0] === 'result');
  assert.ok(res, 'reported'); assert.equal(res[1].score, 1, 'the rat counted: ' + JSON.stringify(res[1]));
  game.dispose && game.dispose();
});

test('a round plays one set of rules on every copy: the player\'s Difficulty doesn\'t reach it, even changed from the pause mid-round', async () => {
  const H = fakeHub({ seed: 7 }), { game, gtm } = await inRound(H); H.clock = 0; game.advance(1);
  assert.ok(game.settings.spec('difficulty'), 'the setting exists'); game.settings.difficulty = 'easy'; game.advance(.5);
  assert.equal(gtm.crew.ped.hurtScale, 1, 'the damage the player takes is the round\'s, not their Easy\'s');
  game.dispose && game.dispose();
});
test('a round never travels: on the step its job ends, a player standing in a bridge\'s gate stays in the round\'s district (SES-3)', async () => {
  const H = fakeHub({ seed: 2 }), { game, gtm, snap } = await inRound(H), R = gtm.career.R;   // (Nail the Scrappers, Ironside: its bridge is open in a new game)
  H.clock = 0; game.advance(2);
  const C = gtm.crossings, T = gtm.city.T, c = C.list.find(q => q.open), g = c.gate, at = [((g[0] + g[2]) / 2 + .5) * T, ((g[1] + g[3]) / 2 + .5) * T];
  assert.ok(C.at(at[0], at[1]), 'a point in a bridge\'s gate'); gtm.teleport(at[0], at[1]); game.advance(.2);
  const d0 = snap().district; R.pass(); game.advance(1);
  assert.equal(H.count('result'), 1); assert.equal(snap().district, d0, 'still in the round\'s district'); assert.equal(gtm.career.R, R, 'still the round\'s career');
  game.dispose && game.dispose();
});

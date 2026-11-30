// 52in1's parallel round, headless (PLAN-52IN1.md U4, SES-3 to SES-7): with the hub's client saying the page is in a
// session (a stand-in AIHub, as the client's first line leaves it), the game goes straight into the round: it connects
// with its online modes, deals the round's job by the round's seed, says ready once with no key press, holds the world
// still until the hub's clock starts it, reports its standing as it goes and its result once (at its job's end, or at
// once at the hub's time-up), and nothing after the hub's end. Two copies on one seed deal the same job and play the
// same world. Without a hub the page is as it was (the title).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGame } from '../harness.mjs';
import { pad } from '../fixtures/pads.mjs';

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
/** a copy of a round: query stands in for the page's address (which a round never reads: SES-4), globals for what the
 *  page's own scripts would have set first (BOT: a test's mission bot for the round, scenes/session.js roundBot), pads
 *  a test's gamepads */
const BOT = { __GTM_ROUND__: { bot: '1' } };
async function inRound(H, query = {}, globals = {}, pads = null) {
  const g = await loadGame({ globals: { AIHub: H, ...globals }, query, pads });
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
  const { game, gtm } = await inRound(H, {}, BOT);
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

// SES-4: a round's world and its player come from the round alone, never the page's address (6950db9 did this for
// ?seed=). Each of the play scene's switches that changes the world or the player, on a copy of a round (seed 1: Zap
// Rats, in Lowtown), leaves it as a copy on a page with no address plays it: the same job, district, clock, weather,
// bridges, crossings, traffic, crew, view and helpers, held and in play, and the same world step for step. Every copy has
// a save in its page's storage (?load=1's), which nothing but ?load reads
const SAVE = { schema: 1, game: 'GrandTheftMoto-5S', slot: '1', district: 'ironside', crewFund: 98765, clock: 12, weather: 'rain', active: 'viv' };
function storage() {
  const m = new Map([['my3d2dge:GrandTheftMoto-5S:save:1', JSON.stringify(SAVE)]]);
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size; } };
}
async function addressed(query) {
  const H = fakeHub({ seed: 1 }), { game, gtm, snap } = await inRound(H, query, { localStorage: storage() }), C = gtm.career;
  const look = () => { const s = snap(); return JSON.parse(JSON.stringify({ job: C.R.id, level: C.R.level, district: s.district, view: s.view, time: s.time, weather: s.weather, hero: s.hero, crew: s.crew, fund: s.fund, traffic: !!gtm.life,
    bridges: gtm.bridges.map(b => Math.round(b.lift * 100)), open: gtm.crossings.list.filter(c => c.open).map(c => c.id), bot: !!C.bot, god: !!C.god, auto: !!gtm.auto })); };   // (as JSON: the game's objects are another realm's)
  game.advance(1); const held = look(); H.clock = 0; const hashes = [];
  for (let i = 0; i < 3; i++) { game.advance(1); hashes.push(JSON.stringify(game.stateHash())); }
  const out = { held, play: look(), hashes }; game.dispose && game.dispose(); return out;
}
let plain = null;
for (const [name, query] of [
  ['?dev=1&district=ironside (the district)', { dev: '1', district: 'ironside' }], ['?dev=1&bridges=open (the crossings the story opens)', { dev: '1', bridges: 'open' }],
  ['?load=1 (a save)', { load: '1' }], ['?time=day (the clock)', { time: 'day' }], ['?weather=storm', { weather: 'storm' }], ['?bridge=up (the drawbridges)', { bridge: 'up' }],
  ['?traffic=0 (the streets emptied)', { traffic: '0' }], ['?tour=1 (the player carried round the tour)', { tour: '1' }], ['?auto=hospital (the AutoPlayer drives)', { auto: 'hospital' }],
  ['?bot=1 (the mission bot plays)', { bot: '1' }], ['?bot=pad', { bot: 'pad' }], ['?god=1 (no harm)', { god: '1' }], ['?level=3 (the job\'s level)', { level: '3' }],
  ['?view=top (the view the round starts in)', { view: 'top' }], ['?seed=5 (Lowtown\'s seed, since 6950db9)', { seed: '5' }],
]) {
  test(`a round never reads the page's address: ${name} (SES-4)`, async () => {
    plain ||= await addressed({});
    const got = await addressed(query);
    assert.deepEqual(got.held, plain.held, 'held, the same round as on a page with no address');
    assert.deepEqual(got.play, plain.play, 'in play too');
    assert.ok(got.hashes.every((h, i) => h === plain.hashes[i]), 'the same world, step for step');
  });
}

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
  const { game, gtm, snap } = await inRound(H, {}, BOT), R = gtm.career.R;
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
test('the pause in a round: nothing opens it before the hub\'s start nor once it\'s over; during play it opens, and the hub\'s clock runs on under it', async () => {
  const H = fakeHub({ seed: 4242 }), { game, gtm } = await inRound(H), R = gtm.career.R, U = gtm.ui.screens;
  // (MOTOR's uiFrame hands the engine's pause to the scene's: the one hook that runs while the engine holds, in a draw,
  // which never runs headless; here by hand, as it does there)
  const handOff = () => { if (game.paused) { const why = game.pauseReason; game.resume(); game.scene.openPause(why); } };
  const tap = code => { game.input.press(code); game.advance(.1); game.input.release(code); game.advance(.1); };
  game.advance(1); assert.equal(H.count('ready'), 1);
  for (const [clock, when] of [[-Infinity, 'before the start (the hub\'s card)'], [-2500, 'in the countdown']]) {
    H.clock = clock; game.advance(.2);
    assert.equal(game.scene.pausable, false, `${when}: the engine's auto-pause has nothing to open`);
    // (the iframe blurred: a click on the hub's own card in its page, or the tab hidden)
    assert.equal(game._autoPause('focus'), false, `${when}: a blur pauses nothing`); handOff();
    assert.equal(game.paused, false, when); assert.equal(U.isOpen, false, `${when}: no pause over the round`);
    assert.equal(game.scene.openPause('focus'), false, `${when}: nor the pause opened from the scene`);
    for (const code of ['Escape', 'KeyM']) { tap(code); assert.equal(U.isOpen, false, `${when}: nor by ${code}`); }
  }
  const t0 = R.t; H.clock = 0; game.advance(2);
  assert.equal(U.isOpen, false, 'the round starts with no pause over it'); assert.equal(game.paused, false); assert.ok(R.t > t0, 'and plays');
  // during play the pause is the player's (PLAN-52IN1.md 3.3: the pause, its settings and its help stay; the hub's clock
  // runs on): it opens, by the pause button or a blur, holds the player's world, and the hub's time-up is reported under it
  tap('Escape'); assert.equal(U.isOpen, true, 'the pause button opens it during play'); U.closeAll(); game.advance(.2);
  assert.equal(game.scene.pausable, true); assert.equal(game._autoPause('focus'), true, 'a blur during play pauses'); handOff();
  assert.equal(U.isOpen, true, 'into the game\'s own pause');
  const t1 = R.t; game.advance(2); assert.equal(R.t, t1, 'the player\'s world held under it');
  H.fire('time-up', { graceMs: 3000 }); assert.equal(H.count('result'), 1, 'the hub\'s clock runs on: its time-up reported at once, under the pause');
  U.closeAll(); game.advance(.2);
  assert.equal(game.scene.pausable, false, 'once it\'s over (reported), the auto-pause has nothing to open over the held world');
  assert.equal(game._autoPause('focus'), false); assert.equal(game.scene.openPause('focus'), false, 'nor the pause');
  game.dispose && game.dispose();
});

test('a Rampage finished reports its time beside its count (finishers rank first, quickest first); one ended early reports the seconds its clock had left', async () => {
  // finished (the bot, Boom Gangs on this seed): { time, score }, the time the hub's
  const H = fakeHub({ seed: 7 }), { game, gtm } = await inRound(H, {}, BOT), R = gtm.career.R;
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

// what a round never shows (SES-3, SES-7): leaving is the hub's own (its PS button), the card is the hub's, and the
// page stays the round's. Each case is played again off the hub, the same job by its deep link with ?dev=1, where
// every one of them shows (QUIT THE JOB, QUIT TO TITLE, DEV MENU, photo mode, the dev menu, a hint): what a round
// lacks, it lacks for being a round
function momentHub(seed, moment) {
  const H = fakeHub({ seed, mode: 'moments' });
  H.connect = o => { H.calls.push(['connect', o]); return Promise.resolve(H.info = { mode: 'moments', moment, seed, me: 0, players: [{ id: 0, name: 'P1', color: '#f00' }], round: 1, limitMs: 25000 }); };
  return H;
}
/** what the player can reach: the pause's BRIEF rows (their line ids), whether Create (B, or a pad's Create tapped)
 *  opens photo mode, whether ` opens the dev menu, and the first-time hints shown so far (each is marked seen as it shows) */
function reach(game, gtm, pads) {
  const U = gtm.ui.screens, out = {};
  game.input.press('Escape'); game.advance(1 / 60); game.input.release('Escape'); game.advance(1 / 60);
  out.pause = U.top ? U.top.id : null;
  out.rows = U.top && U.top.id === 'pause' ? U.top.show('brief').list.items.map(i => (i.label && i.label.line) || String(i.label)) : [];
  U.closeAll(); game.advance(1 / 60);
  game.input.press('KeyB'); game.advance(1 / 30); game.input.release('KeyB'); game.advance(1 / 60);
  out.photoKey = gtm.photo.active; if (gtm.photo.active) gtm.photo.exit(); U.closeAll(); game.advance(1 / 60);
  pads[0] = pad(0, { pressed: [8] }); game.advance(1 / 30); pads[0] = pad(0); game.advance(1 / 30);   // (Create, tapped: it counts as it is let go)
  out.photoPad = gtm.photo.active; if (gtm.photo.active) gtm.photo.exit(); U.closeAll(); game.advance(1 / 60);
  game.input.press('Backquote'); game.advance(1 / 30); game.input.release('Backquote'); game.advance(1 / 60);
  out.dev = U.top ? U.top.id : null; U.closeAll(); game.advance(1 / 60);
  out.hints = game.settings.spec('tipsSeen') ? [...game.settings.tipsSeen] : [];
  return out;
}
const QUITS = ['pause.quit_job', 'pause.quit_title', 'dev.pause.menu'];
test('in a round and in a moment, with ?dev=1: the pause has no QUIT THE JOB or QUIT TO TITLE (nor DEV MENU), Create opens no photo mode, ` no dev menu, and no first-time hint shows (SES-3, SES-7)', async () => {
  for (const [what, H, link] of [['a round', fakeHub({ seed: 4242 }), null], ['a moment', momentHub(99, 'boom-gangs'), '#mission/moment_boom_gangs/moment'],
    ['a moment at the wheel', momentHub(99, 'loop-lap'), '#mission/moment_loop_lap/moment']]) {
    const pads = [pad(0)], { game, gtm } = await inRound(H, { dev: '1' }, {}, pads), R = gtm.career.R;
    assert.equal(!!gtm.crew.ped.seat, /wheel/.test(what), what + ': on foot, or at the wheel (Create is the vehicle controls\' there)');
    const held = reach(game, gtm, pads);   // (in the countdown, the world held)
    H.clock = 0; game.advance(1);
    game.input.press('KeyD'); game.advance(4); game.input.release('KeyD');   // (walking a while: a hint's when, off the hub)
    const live = reach(game, gtm, pads);   // (while it is played)
    assert.equal(held.pause, null, `${what}: in the countdown the pause button opens nothing (the hub's card is on: no menus, ${held.pause})`);
    assert.ok(live.rows.includes('pause.resume'), `${what}: while it runs the pause opens, with RESUME (${live.pause}: ${live.rows})`);
    for (const [when, r] of [['in the countdown', held], ['while it runs', live]]) {
      for (const q of QUITS) assert.ok(!r.rows.includes(q), `${what}, ${when}: no ${q} (the hub's own leave): ${r.rows}`);
      assert.equal(r.photoKey, false, `${what}, ${when}: B opens no photo mode`); assert.equal(r.photoPad, false, `${what}, ${when}: nor the pad's Create`);
      assert.equal(r.dev, null, `${what}, ${when}: \` opens no dev menu`);
      assert.deepEqual(r.hints, [], `${what}, ${when}: no first-time hint`);
    }
    assert.equal(R.state, 'running', what + ': still its job'); assert.equal(H.count('fail'), 0); assert.equal(H.count('ready'), 1);
    const route = link || `#mission/${R.id}/${R.stage.id}`; game.dispose && game.dispose();
    // (the same job off the hub, with ?dev=1: each is there, so the round is what takes them away)
    const P = [pad(0)], off = await loadGame({ hash: route, query: { dev: '1', seed: '1' }, pads: P }); off.game.advance(.5);
    off.game.input.press('KeyD'); off.game.advance(4); off.game.input.release('KeyD');
    const o = reach(off.game, off.gtm, P);
    assert.ok(QUITS.every(q => o.rows.includes(q)), `${what} off the hub: QUIT THE JOB, QUIT TO TITLE and DEV MENU (${o.rows})`);
    assert.equal(o.photoKey, true, what + ' off the hub: B opens photo mode'); assert.equal(o.photoPad, true, 'and the pad\'s Create');
    assert.equal(o.dev, 'dev', what + ' off the hub: ` the dev menu'); assert.ok(o.hints.length > 0, what + ' off the hub: a first-time hint shows');
    off.game.dispose && off.game.dispose();
  }
});

// a round that can't be played here (SES-6): fail() once, and no ready(), so the hub counts the player as left; the
// page stays on the round's own screen (no title, no free roam), and nothing more is sent
test('a welcome naming an unknown moment, one naming an unknown mode, and a connect the hub rejects: fail() once, never ready(), the page kept (SES-6, SES-7)', async () => {
  const welcome = info => H => { H.connect = o => { H.calls.push(['connect', o]); return Promise.resolve(H.info = { seed: 5, me: 0, players: [{ id: 0, name: 'P1', color: '#f00' }], round: 1, limitMs: 25000, ...info }); }; };
  const cases = [['an unknown moment', welcome({ mode: 'moments', moment: 'no-such-moment' })], ['a moments welcome naming none', welcome({ mode: 'moments' })],
    ['an unknown mode', welcome({ mode: 'ghost' })], ['a connect the hub rejects', H => { H.connect = o => { H.calls.push(['connect', o]); return Promise.reject(new Error('refused')); }; }]];
  for (const [what, set] of cases) {
    const H = fakeHub(); set(H);
    const { game, snap } = await inRound(H);
    game.advance(2); H.clock = -2000; game.advance(1); H.clock = 0; game.advance(5); await tick(); game.advance(2);
    H.fire('time-up', { graceMs: 3000 }); game.advance(1); H.fire('end', { reason: 'void', standings: [] }); game.advance(1);
    assert.equal(H.count('connect'), 1, what + ': connected once');
    assert.equal(H.count('fail'), 1, `${what}: fail() once (${JSON.stringify(H.calls)})`);
    assert.equal(typeof H.calls.find(c => c[0] === 'fail')[1], 'string', what + ': with its reason');
    assert.equal(H.count('ready'), 0, what + ': never ready()');
    assert.equal(H.count('result'), 0, what + ': no result'); assert.equal(H.progressed.length, 0, what + ': no progress');
    assert.equal(snap().scene, 'session', what + ': the page stays the round\'s (no title, no free roam)');
    game.dispose && game.dispose();
  }
});

// the game itself can't start here (SES-6, the protocol's Leaving: "AIHub.fail(message): the game cannot run in this
// browser"): an error the engine reports before the round is ready (game.fail: its boot, its steps, its hooks) sends
// fail() once, naming it, and nothing after it; once the round is ready an error is the engine's to report, as on the
// game's own page, and the round goes on. Outside a session nothing is installed
test('an error before the round is ready: fail() once, naming it, and nothing after it; once ready, an error is reported and the round goes on (SES-6)', async () => {
  const H = fakeHub(), { game } = await loadGame({ globals: { AIHub: H } });
  game.hook('enter', name => { if (name === 'play') throw new Error('no road under the start'); });   // (the round's scene breaking as it starts)
  await tick(); game.advance(.5);
  game.fail('draw', new Error('and then this'));   // (a second error before ready)
  game.advance(2); H.clock = 0; game.advance(3); H.fire('time-up', { graceMs: 3000 }); game.advance(1); H.fire('end', { reason: 'void', standings: [] }); game.advance(1);
  const fails = H.calls.filter(c => c[0] === 'fail');
  assert.equal(fails.length, 1, 'fail() once: ' + JSON.stringify(H.calls));
  assert.equal(fails[0][1], 'could not start: error in hook enter: no road under the start', 'naming what failed');
  assert.equal(H.count('ready'), 0, 'never ready()'); assert.equal(H.count('result'), 0, 'no result'); assert.equal(H.progressed.length, 0, 'no progress');
  assert.ok(game.errors.some(e => e.message === 'no road under the start'), 'the engine reported it, as ever');
  game.dispose && game.dispose();
  // once ready: reported, no fail, the round goes on to its result
  const I = fakeHub(), { game: g2 } = await inRound(I); g2.advance(2); assert.equal(I.count('ready'), 1);
  const off = g2.hook('step', () => { throw new Error('a glitch mid-round'); }); I.clock = 0; g2.advance(3); off(); g2.advance(2);
  assert.ok(g2.errors.some(e => e.message === 'a glitch mid-round'), 'reported');
  assert.equal(I.count('fail'), 0, 'no fail once ready'); assert.ok(I.progressed.length > 0, 'its standing as it goes');
  I.fire('time-up', { graceMs: 3000 }); assert.equal(I.count('result'), 1, 'its result');
  g2.dispose && g2.dispose();
  for (const globals of [{}, { AIHub: fakeHub({ active: false }) }]) {
    const { game: g3 } = await loadGame({ globals });
    assert.equal(g3.onError, undefined, 'outside a session: nothing installed'); g3.dispose && g3.dispose();
  }
});

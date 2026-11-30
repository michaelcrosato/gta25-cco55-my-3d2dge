// The hub's own parameters (PLAN-52IN1.md CAT-9; AI Hub Catalogue v1: the game "follows ?lang= and ignores the hub's
// other parameters", aihub and aihub-seed, which are the session client's), headless: outside a session (no AIHub) the page
// opened with ?aihub=1&aihub-seed=12345 opens on the title as without them, ?lang= beside them still followed, and a deep
// link plays the same world with them as without, step for step (where the page's own ?seed= would have moved it); in a
// session the round's seed is the hub's (its welcome's info.seed, its AIHub.rng streams), never aihub-seed: a copy whose
// address says 12345 on a round of 777 plays round 777. Evidence: the game reads neither (8d7f8ff).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGame } from '../harness.mjs';

/** a stand-in for the hub's client in a session (tests/sim/hub-round.test.mjs's): rng(label) the client's own (FNV-1a of
 *  the label with the seed, mulberry32); labels: what the game drew from */
function fakeHub({ seed, mode = 'parallel', moment = null }) {
  const gen = s => () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const H = {
    active: true, clock: -Infinity, calls: [], labels: [], fns: {}, info: null,
    connect(o) { H.calls.push(['connect', o]); H.info = { mode, seed, me: 0, players: [{ id: 0, name: 'P1', color: '#f00' }], round: 1, limitMs: moment ? 25000 : 240000, ...(moment ? { moment } : {}) }; return Promise.resolve(H.info); },
    ready() { H.calls.push(['ready']); }, time() { return H.clock; },
    rng(label) { H.labels.push(label); let h = 2166136261; for (const c of String(label)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return gen((seed ^ h) >>> 0); },
    on(type, fn) { (H.fns[type] ||= []).push(fn); return () => { H.fns[type] = H.fns[type].filter(f => f !== fn); }; },
    progress() {}, result(r) { H.calls.push(['result', r]); }, fail(m) { H.calls.push(['fail', m]); },
  };
  return H;
}
const tick = () => new Promise(r => setTimeout(r, 0));
const AIHUB = { aihub: '1', 'aihub-seed': '12345' };

test('outside a session, ?aihub=1&aihub-seed=12345 opens on the title as without them; ?lang= beside them is followed', async () => {
  const open = async query => { const { game, snap, E } = await loadGame({ query }); await tick(); game.advance(.5); const out = { snap: JSON.parse(JSON.stringify(snap())), lang: E.lang.code }; game.dispose && game.dispose(); return out; };
  const without = await open({}), withThem = await open(AIHUB);
  assert.equal(without.snap.scene, 'title'); assert.deepEqual(withThem, without, 'the same title, as without them');
  const xa = await open({ ...AIHUB, lang: 'en-XA' });
  assert.equal(xa.snap.scene, 'title'); assert.equal(xa.lang, 'en-XA', '?lang= followed beside the hub\'s parameters');
});
test('outside a session a deep link (#play) plays the same world with them as without, step for step', async () => {
  const play = async query => { const { game, snap } = await loadGame({ hash: '#play', query }), hs = []; for (let i = 0; i < 6; i++) { game.advance(1); hs.push(JSON.stringify(game.stateHash())); } const s = snap(); game.dispose && game.dispose(); return { hs, at: [s.scene, s.district, ...s.hero] }; };
  const without = await play({}), withThem = await play(AIHUB), seeded = await play({ seed: '12345' });
  assert.equal(without.at[0], 'play');
  assert.deepEqual(withThem, without, 'the same world, step for step');
  assert.ok(seeded.hs.some((h, i) => h !== without.hs[i]), 'where the page\'s own ?seed=12345 moves it (aihub-seed is not it)');
});
test('in a session the round\'s seed is the hub\'s (info.seed, AIHub.rng), never aihub-seed: a parallel round and a moment', async () => {
  const round = async (seed, query = {}, moment = null) => {
    const H = fakeHub({ seed, mode: moment ? 'moments' : 'parallel', moment }), { game, gtm } = await loadGame({ query, globals: { AIHub: H } });
    await tick(); game.advance(.5); H.clock = 0; const hs = [];
    for (let i = 0; i < 4; i++) { game.advance(1); hs.push(JSON.stringify(game.stateHash())); }
    const out = { job: gtm.career.R.id, hs, labels: [...new Set(H.labels)] }; game.dispose && game.dispose(); return out;
  };
  for (const moment of [null, 'zap-rats']) {
    const what = moment ? 'a moment (' + moment + ')' : 'a parallel round';
    const hub = await round(777, {}, moment), told = await round(777, AIHUB, moment), other = await round(12345, {}, moment);
    assert.deepEqual(told, hub, `${what}: the address's aihub-seed=12345 on the hub's round 777 plays round 777, step for step`);
    assert.ok(other.job !== hub.job || other.hs.some((h, i) => h !== hub.hs[i]), `${what}: round 12345 is another (so aihub-seed was not read)`);
    assert.deepEqual(hub.labels, [moment || 'round'], `${what}: its set-up drew from the hub's stream for it`);
  }
});

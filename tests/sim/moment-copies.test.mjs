// Moments on every copy (PLAN-52IN1.md SES-8; AI Hub Session Protocol v1, *Moments*: a moment is "set up the same on every
// copy", and "no screen after it"), headless in a moments session (the stand-in client of tests/sim/hub-round.test.mjs):
// two copies of a moment on one seed, driven the same, set up and play the same world, the simulation's hash alike at
// every step (on foot and at the wheel); and once a moment ends, cleared, failed by its clock or called by the hub's
// time-up, nothing is drawn over the game: no card (no JOB DONE or JOB BLOWN), no screen, no pop, no text the HUD did not
// draw while it ran; the same moment off the hub, by its deep link, ends on its card (JOB DONE, JOB BLOWN), so the round
// is what takes it away. Evidence: as built (8d7f8ff).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGame } from '../harness.mjs';

function momentHub(seed, moment) {
  const gen = s => () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const H = {
    active: true, clock: -Infinity, calls: [], fns: {}, info: null,
    connect(o) { H.calls.push(['connect', o]); return Promise.resolve(H.info = { mode: 'moments', moment, seed, me: 0, players: [{ id: 0, name: 'P1', color: '#f00' }], round: 1, limitMs: 25000 }); },
    ready() { H.calls.push(['ready']); }, time() { return H.clock; },
    rng(label) { let h = 2166136261; for (const c of String(label)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return gen((seed ^ h) >>> 0); },
    on(type, fn) { (H.fns[type] ||= []).push(fn); return () => { H.fns[type] = H.fns[type].filter(f => f !== fn); }; },
    fire(type, e) { for (const f of H.fns[type] || []) f(e); },
    progress() {}, result(r) { H.calls.push(['result', r]); }, fail(m) { H.calls.push(['fail', m]); },
    count: k => H.calls.filter(c => c[0] === k).length,
  };
  return H;
}
const tick = () => new Promise(r => setTimeout(r, 0));
async function copy(seed, moment, globals = {}) {
  const H = momentHub(seed, moment), g = await loadGame({ globals: { AIHub: H, ...globals } });
  await tick(); g.game.advance(.5);   // (the welcome, the moment set up, the play scene entered)
  return { H, ...g };
}
const hashOf = game => JSON.stringify(game.stateHash());

// the same keys on both copies: a walk or a drive east, then north, a while still, a shot (or the horn), back west
const DRIVE = [['KeyD', 1.5], ['KeyW', 1], [null, .5], ['Mouse0', 1], ['KeyA', 1], [null, 1]];
for (const [moment, how] of [['boom-gangs', 'on foot'], ['loop-lap', 'at the wheel']]) {
  test(`two copies of ${moment} (${how}) on one seed set up and play the same world, step for step`, async () => {
    const runs = [];
    for (let k = 0; k < 2; k++) {
      const { game, gtm, H } = await copy(31337, moment), hs = [hashOf(game)];   // (as set up, held for the hub's start)
      assert.equal(gtm.career.R.id, 'moment_' + moment.replace(/-/g, '_')); assert.equal(!!gtm.crew.ped.seat, how === 'at the wheel', how);
      H.clock = 0;
      for (const [code, secs] of DRIVE) { if (code) game.input.press(code); for (let t = 0; t < secs; t += .25) { game.advance(.25); hs.push(hashOf(game)); } if (code) game.input.release(code); }
      runs.push(hs); game.dispose && game.dispose();
    }
    const [a, b] = runs, at = a.findIndex((h, i) => h !== b[i]);
    assert.equal(a[0], b[0], 'set up the same');
    assert.equal(at, -1, `the same world at every step (first apart at step ${at})`);
    assert.notEqual(a[1], a[a.length - 1], 'and the world moved as it was played');
  });
}

test('once a moment ends (cleared, failed by its clock, or the hub\'s time-up) nothing is drawn over the game: no card, no screen, no pop, no new text', async () => {
  for (const end of ['cleared', 'failed', 'time-up']) {
    const { game, gtm, H } = await copy(99, 'boom-gangs', end === 'cleared' ? { __GTM_ROUND__: { bot: '1' } } : {}), C = gtm.career, R = C.R, U = gtm.ui.screens;
    const app = { ui: gtm.ui, game, bindings: gtm.bindings }, frame = () => { gtm.motor.uiFrame(app, game.scene); return gtm.ui.record(); };
    const norm = s => String(s).replace(/\d/g, '#'), texts = new Set(), rects = new Set();   // (what the HUD drew while it ran, its numbers aside)
    let ms = 0; H.time = () => ms; H.clock = 0;
    for (let t = 0; t < 30 && !H.count('result'); t += .25) {
      game.advance(.25); ms += 250;
      const r = frame(); for (const x of r.texts) texts.add(norm(x.s)); for (const q of r.rects) rects.add(q.kind);
      if (t >= 3 && R.state === 'running' && end === 'failed') R.fail('time');
      if (t >= 3 && !H.count('result') && end === 'time-up') H.fire('time-up', { graceMs: 3000 });
    }
    const res = H.calls.find(c => c[0] === 'result');
    assert.ok(res, end + ': reported'); assert.equal(res[1].won, end === 'cleared', `${end}: ${JSON.stringify(res[1])}`);
    game.advance(3);   // (a while after it)
    const r = frame();
    assert.equal(H.count('result'), 1, end + ': once');
    assert.equal(U.isOpen, false, `${end}: no screen over the game (${U.top ? U.top.id : ''})`); assert.equal(r.screen, null, end + ': none drawn');
    assert.equal(C.card, null, `${end}: no card (no JOB DONE, no JOB BLOWN)`); assert.deepEqual([...C.pops], [], end + ': no pop');
    assert.deepEqual([...r.texts].map(x => x.s).filter(s => !texts.has(norm(s))), [], `${end}: no text but the HUD's own`);
    assert.deepEqual([...r.rects].map(q => q.kind).filter(k => !rects.has(k)), [], `${end}: no panel but the HUD's own`);
    assert.equal(H.count('fail'), 0);
    game.dispose && game.dispose();
  }
  // (off the hub, its deep link: passed or failed, its card is drawn over the game)
  for (const [end, card] of [['passed', 'done'], ['failed', 'blown']]) {
    const { game, gtm } = await loadGame({ hash: '#mission/moment_boom_gangs/moment', query: { seed: '1' } }); game.advance(.5);
    const R = gtm.career.R; game.advance(3); assert.equal(R.state, 'running');
    if (end === 'passed') R.pass(); else R.fail('time');
    game.advance(3); gtm.motor.uiFrame({ ui: gtm.ui, game, bindings: gtm.bindings }, game.scene);
    assert.equal(gtm.career.card && gtm.career.card.id, card, `off the hub, ${end}: its card`); assert.equal(gtm.ui.record().screen, card, 'drawn');
    game.dispose && game.dispose();
  }
});

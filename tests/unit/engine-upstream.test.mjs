// What upstream my-3D2dge does now in place of a retired GTM-PATCH (PLAN-52IN1.md U1, D54): MOTOR's weapon models on the
// engine's own weapon registry (E.Humanoid.weapon, v0.89.0: GTM-PATCH 8) and MOTOR's sounds on the engine's own buses
// (audio.bus, v0.86.0: GTM-PATCH 5). Each test exercises the game's own code over the vendored engine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { ENGINE } from '../../tools/build.mjs';
import { engineGlobal } from '../harness.mjs';

const E = engineGlobal();
const { PedRig } = await import('../../src/motor/actors/ped-rig.js');

/** a stand-in 2D context that logs every call (the rig only fills shapes) */
function logCtx() {
  const log = [], g = new Proxy({ log }, { get: (o, k) => (k in o ? o[k] : (...a) => { log.push(String(k)); return undefined; }), set: (o, k, v) => { o[k] = v; return true; } });
  return g;
}

test('MOTOR\'s weapons are the engine\'s own (E.Humanoid.weapon): its gun\'s and sword\'s poses, MOTOR\'s models drawn', () => {
  const W = E.Humanoid.weapons;
  for (const k of ['gun', 'sword']) {
    const m = W['gtm-' + k]; assert.ok(m && typeof m.draw === 'function', k + ': registered');
    assert.deepEqual(m.rest, W[k].rest, k + ': the built-in kind\'s rest (the pose)'); assert.equal(m.blade, W[k].blade); assert.equal(m.length, W[k].length);
  }
  const builtIn = W.gun.draw; let builtInCalls = 0; W.gun.draw = function (...a) { builtInCalls++; return builtIn.apply(this, a); };
  try {
    for (const style of ['hd', 'classic']) {
      const pr = new PedRig({ style, build: 'heroic' }, { phase: 2 }); pr.hold('pistol');
      assert.equal(pr.rig.o.weapon, 'gtm-gun', style + ': a pistol is held as MOTOR\'s gun');
      let api = null; const own = pr._drawWeapon.bind(pr); pr._drawWeapon = a => { api = a; own(a); };
      pr.rig.update(1 / 60, { x: 0, y: 0, z: 0, facing: 0, point: true }); const g = logCtx(); pr.rig.draw(g, 100, 100, E.VIEWS.iso);
      assert.ok(api && api.J.handR && api.Q.handR && api.u > 0 && api.rig === pr.rig && api.classic === (style === 'classic') && typeof api.push === 'function', style + ': MOTOR\'s model drew, with the api it was written for');
      const p = api.P(api.J.handR); assert.deepEqual(p.map(v => +v.toFixed(6)), api.Q.handR.map(v => +v.toFixed(6)), style + ': P(joint) is the joint on screen');
    }
    assert.equal(builtInCalls, 0, 'the engine\'s own gun is never drawn for MOTOR\'s');
  } finally { W.gun.draw = builtIn; }
  // the depth order: a part pushed far back draws before every limb, one pushed near after them all
  for (const style of ['hd', 'classic']) {
    const rig = new E.Humanoid({ build: 'heroic', style, weapon: 'gtm-gun', seed: 3, gtmDraw(a) { a.push(-1e9, () => g.log.push('BACK')); a.push(1e9, () => g.log.push('FRONT')); } });
    rig.update(1 / 60, { x: 0, y: 0, z: 0, facing: 0, point: true }); const g = logCtx(); rig.draw(g, 100, 100, E.VIEWS.iso);
    assert.equal(g.log.indexOf('BACK'), 0, style + ': far parts first'); assert.equal(g.log.lastIndexOf('FRONT'), g.log.length - 1, style + ': near parts last');
  }
});

test('a PedRig\'s rig draws from a stream seeded by its phase, never Math.random (v0.89.0)', () => {
  const r = Math.random; let draws = 0; Math.random = () => { draws++; return r(); };
  try { const a = new PedRig({}, { phase: 1.25 }), b = new PedRig({}, { phase: 1.25 }); assert.equal(draws, 0, 'no Math.random'); assert.equal(a.rig.t, b.rig.t); }
  finally { Math.random = r; }
});

/** the engine in a context with a stand-in Web Audio: every node records what it connects to */
function engineWithAudio() {
  const nodes = [], node = kind => { const n = { kind, to: [], gain: { value: 1 }, connect(t) { n.to.push(t); return t; }, disconnect() {} }; nodes.push(n); return n; };
  class FakeAC {
    constructor() { this.state = 'running'; this.sampleRate = 8000; this.currentTime = 0; this.destination = node('destination'); }
    createGain() { return node('gain'); }
    createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; }
    resume() { return Promise.resolve(); }
  }
  const win = { AudioContext: FakeAC, addEventListener() {} };
  const ctx = { console: { log() {}, warn() {}, error() {} }, navigator: { getGamepads: () => [] }, window: win, addEventListener() {} };
  vm.createContext(ctx); vm.runInContext(readFileSync(ENGINE, 'utf8'), ctx, { filename: 'my-3d2dge.js' });
  return { E: ctx.My3D2dge || win.My3D2dge, nodes, win };   // (with a window, the engine hangs itself on it)
}
test('the engine\'s own audio.bus (v0.86.0) gives MOTOR the effects, music, voice and master buses it plays through', () => {
  const { E: Ea } = engineWithAudio(), game = new Ea.Game({ headless: true }).start({ update() {}, draw() {} }), A = game.audio;
  game.headless = false; A.failed = null;   // (a headless game has no sound: the stand-in context plays the browser's part)
  const sfx = A.bus('sfx'), music = A.bus('music'), voice = A.bus('voice'), master = A.bus('master');
  assert.ok(sfx && music && voice && master, 'made with the context');
  assert.ok(sfx.to.includes(master) && music.to.includes(master) && voice.to.includes(master), 'each feeds the master');
  A.setVolume(.4); assert.equal(master.gain.value, .4); A.mute(true); assert.equal(master.gain.value, 0, 'mute holds for whatever plays through them');
  A.mute(false); A.musicVolume = .5; A.duck(true); assert.ok(Math.abs(music.gain.value - .5 * .35) < 1e-9, 'the ducking too');
});

test('inside 52in1 (SET-1) the music bus is times its Music volume and the effects and voices are times its Sound effects, again on change', () => {
  const nodes = [], node = kind => { const n = { kind, to: [], gain: { value: 1 }, connect(t) { n.to.push(t); return t; }, disconnect() {} }; nodes.push(n); return n; };
  class FakeAC { constructor() { this.state = 'running'; this.sampleRate = 8000; this.currentTime = 0; this.destination = node('destination'); } createGain() { return node('gain'); } createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; } resume() { return Promise.resolve(); } }
  const fns = [], hub = { music: .5, effects: .25, addEventListener: (type, fn) => { if (type === 'change') fns.push(fn); } };
  const win = { AudioContext: FakeAC, addEventListener() {}, AIHubSettings: hub }, ctx = { console: { log() {}, warn() {}, error() {} }, navigator: { getGamepads: () => [] }, window: win, addEventListener() {} };
  vm.createContext(ctx); vm.runInContext(readFileSync(ENGINE, 'utf8'), ctx, { filename: 'my-3d2dge.js' });
  const Ea = ctx.My3D2dge || win.My3D2dge, game = new Ea.Game({ headless: true }).start({ update() {}, draw() {} }), A = game.audio;
  game.headless = false; A.failed = null; A.musicVolume = .8; A.sfxVolume = 1; A.voiceVolume = 1;
  const music = A.bus('music'), sfx = A.bus('sfx'), voice = A.bus('voice'), near = (a, b) => Math.abs(a - b) < 1e-9; A.applyVolume();
  assert.ok(near(music.gain.value, .8 * .5) && near(sfx.gain.value, .25) && near(voice.gain.value, .25), `music ${music.gain.value}, effects ${sfx.gain.value}, voices ${voice.gain.value}`);
  hub.music = 1; hub.effects = .5; assert.ok(fns.length >= 1, 'it listens for the player\'s changes'); for (const f of fns) f();
  assert.ok(near(music.gain.value, .8) && near(sfx.gain.value, .5), 'again on change');
  assert.equal(A.bus('master').gain.value, A.volume, 'the master volume is the hub\'s to apply, never the game\'s');
});

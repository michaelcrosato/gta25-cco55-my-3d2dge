// The attract loop (PLAN.md 8.20): 10 s of title idle starts the demo; any input from any device returns at once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGame, holdCode } from '../harness.mjs';
import { pad } from '../fixtures/pads.mjs';

test('9.9 s of idle stays on the title; 10.0 s starts the attract mode', async () => {
  const { game, snap } = await loadGame();
  game.advance(.05); const t0 = snap().t;
  game.advance(9.85 - t0 - .05);
  assert.equal(snap().scene, 'title', 'still the title just before 10 s: ' + JSON.stringify(snap()));
  game.advance(.2 + .25);   // the switch starts at 10.0 s; the engine's fade-out (game.fadeTime, .22 s) holds the old scene
  assert.equal(snap().scene, 'attract', JSON.stringify(snap()));
});
for (const [what, act] of [
  ['a bound key (Enter)', g => holdCode(g, 'Enter')],
  ['an unbound key (KeyP)', g => holdCode(g, 'KeyP')],
  ['a mouse button', g => holdCode(g, 'Mouse0')],
]) test(`any input returns to the title: ${what}`, async () => {
  const { game, snap } = await loadGame({ hash: 'attract' });
  game.advance(2);
  assert.equal(snap().scene, 'attract');
  act(game); game.advance(.4);
  assert.equal(snap().scene, 'title', JSON.stringify(snap()));
});
test('a stick nudge alone, on a DualSense that is not pad 0, returns to the title', async () => {
  const pads = [null, pad(1)];
  const { game, snap } = await loadGame({ hash: 'attract', pads });
  game.advance(2);
  assert.equal(snap().scene, 'attract');
  pads[1] = pad(1, { axes: [0, 0, .7, 0] }); game.advance(1 / 60); pads[1] = pad(1); game.advance(.4);
  assert.equal(snap().scene, 'title', JSON.stringify(snap()));
});
test('the title idle timer restarts after the demo, and the demo loops back again', async () => {
  const { game, snap } = await loadGame({ hash: 'attract' });
  game.advance(1); holdCode(game, 'KeyQ'); game.advance(.4);
  assert.equal(snap().scene, 'title');
  game.advance(5); assert.equal(snap().scene, 'title', 'not straight back into the demo');
  game.advance(6); assert.equal(snap().scene, 'attract');
});

// M11 (PLAN.md 8.20, 9.11): every kind of input leaves within one step (in Node the mouse's move and the wheel are the
// activity clock moving, as the page's events move it: tests/e2e/attract.mjs drives the real ones); the title's menus
// go to the demo too, never while a rebind waits; the kiosk; the demo writes nothing and hands back the streams; the
// show itself.
const STEP = 1 / 120;
for (const [what, act, withPads] of [
  ['a key', g => g.input.press('Enter')],
  ['an unbound key', g => g.input.press('KeyP')],
  ['a click', g => g.input.press('Mouse0')],
  ['a mouse move', g => { g.input.raw.activity = g.input.clock; g.input.lastDevice = 'mouse'; }],
  ['the wheel', g => { g.input.raw.activity = g.input.clock; }],
  ['a pad button', (g, P) => { P[0] = pad(0, { pressed: [0] }); }, true],
  ['a stick', (g, P) => { P[0] = pad(0, { axes: [.6, 0, 0, 0] }); }, true],
  ['a trigger', (g, P) => { P[0] = pad(0, { values: { 7: .5 } }); }, true],
]) test(`the demo leaves within one step: ${what}`, async () => {
  const P = withPads ? [pad(0)] : null, { game, snap } = await loadGame({ hash: 'attract', pads: P });
  game.advance(1); assert.equal(snap().scene, 'attract'); assert.equal(snap().leaving, null);
  act(game, P); game.advance(STEP);
  assert.ok(snap().leaving, 'leaving after one step: ' + JSON.stringify(snap()));
  game.advance(.5); assert.equal(snap().scene, 'title');
});

test('a menu opened from the title goes to the demo after 10 s too; a rebind waiting for its button never does', async () => {
  const a = await loadGame(); a.game.advance(.5);
  const app = g => ({ ui: g.gtm.ui, game: g.game, bindings: g.gtm.bindings, views: g.gtm.views });
  a.gtm.ui.screens.open(a.gtm.motor.settingsScreen(app(a))); a.game.advance(10.5);
  assert.equal(a.snap().scene, 'attract', 'from the settings');
  const b = await loadGame(); b.game.advance(5);   // (five seconds idle, then a rebind waiting: its own eight seconds at most)
  const R = b.gtm.motor.rebindScreen(app(b), 'onFoot'); b.gtm.ui.screens.open(R); R.list.current.act(); b.game.advance(1 / 60);
  assert.equal(R.capturing, true, 'waiting for its button'); b.game.advance(6.5);
  assert.equal(R.capturing, true); assert.equal(b.snap().scene, 'title', 'eleven and a half seconds idle, still the title: ' + JSON.stringify(b.snap()));
});

test('the kiosk: taps stay in the demo (the menu button opens its overlay; elsewhere BEST WITH A CONTROLLER, once in 30 s); a pad connecting opens the title', async () => {
  const pads = [], { game, gtm, snap } = await loadGame({ hash: 'attract', query: { kiosk: '1' }, pads });
  game.advance(1); assert.equal(snap().kiosk, true);
  const tap = (x, y) => { gtm.ui.layer.tapAt(x, y); game.input.lastDevice = 'touch'; game.input.raw.activity = game.input.clock; game.advance(STEP * 2); };
  tap(40, 120); assert.equal(snap().note, 'BEST WITH A CONTROLLER'); assert.equal(snap().leaving, null, 'a tap never leaves');
  game.advance(4); tap(60, 140); assert.equal(snap().note, null, 'not again within 30 s');
  const b = gtm.kioskButton(); tap(b[0] + b[2] / 2, b[1] + b[3] / 2);
  assert.equal(snap().menu, 'kiosk', 'the menu button: its overlay'); assert.equal(snap().scene, 'attract');
  game.advance(2); assert.equal(snap().scene, 'attract', 'the demo goes on under it');
  gtm.ui.screens.closeAll(); game.advance(1);
  pads[0] = pad(0); game.advance(STEP * 2);
  assert.equal(snap().leaving, 'pad', 'a controller connecting'); game.advance(.5); assert.equal(snap().scene, 'title');
  const k = await loadGame({ hash: 'attract', query: { kiosk: '1' } }); k.game.advance(1); k.input.press('Space'); k.game.advance(STEP);
  assert.equal(k.snap().leaving, 'key', 'a hardware key');
});

test('the demo writes nothing (no save, autosave or settings), keeps the rumble off, and hands the streams back as a boot leaves them', async () => {
  const { game, gtm, snap } = await loadGame({ hash: 'attract' }), M = gtm.motor; let saves = 0;
  const un = M.BUS.on('save', () => { saves++; });
  game.advance(45); assert.equal(snap().scene, 'attract'); assert.equal(game.input.rumbleScale, 0, 'the rumble off');
  assert.equal(gtm.career.write('1').ok, false, 'the demo\'s career never writes');
  game.input.press('KeyQ'); game.advance(.5);
  assert.equal(snap().scene, 'title'); assert.equal(saves, 0, 'nothing saved'); assert.ok(game.input.rumbleScale > 0, 'the rumble back');
  assert.equal(M.RNG.worldSeed, gtm.seed, 'the world streams from the app\'s seed again'); un();
});

test('the show: the reels in turn with a card between, the camera plan\'s three views and the bank, and no errors (two and a half minutes)', async () => {
  const { game, gtm, ctx } = await loadGame({ hash: 'attract' }), errs = [];
  ctx.console.error = (...a) => errs.push(a.join(' '));
  for (let t = 0; t < 150; t++) game.advance(1);
  const S = gtm.director.stats;
  assert.ok(Object.keys(S.reels).length >= 4, 'reels: ' + JSON.stringify(S.reels)); assert.ok(S.cards >= 1, 'a card');
  assert.deepEqual([...S.views].sort(), ['iso', 'side7', 'top']); assert.equal(S.errors, 0); assert.deepEqual(errs, []);
});

// the attract mode's frames at 1080p, 720p (its UI layer 426 x 240) and HUD size Huge (320 x 180), English and the big
// languages: PRESS ANY BUTTON (blinking: a frame it shows) and each card, a reel's caption, the kiosk's menu button
async function shown(o = {}) {
  const L = await loadGame({ hash: 'attract', query: { ...(o.lang ? { lang: o.lang } : {}), ...(o.kiosk ? { kiosk: '1' } : {}) } }), { game, gtm } = L, M = gtm.motor;
  if (o.p720) gtm.ui.layer._device = () => ({ w: 1280, h: 720, S: 3, dpr: 1 });   // (a 1280 x 720 canvas, the engine's S = 3 there)
  if (o.hud) game.settings.set('hudSize', o.hud);
  game.advance(1); const D = gtm.director, app = { ui: gtm.ui, game, bindings: gtm.bindings };
  const on = () => { for (let i = 0; i < 200 && Math.floor(L.snap().t * 1.4) % 2; i++) game.advance(STEP); };
  const frame = () => { on(); M.uiFrame(app, game.scene); return gtm.ui.record(); };
  const card = id => { D.show.splice(D.i + 1, 0, { kind: 'card', id }); D._next(); game.advance(STEP); return frame(); };
  return { ...L, M, D, frame, card };
}
const SIZES = [['1080p', {}], ['720p', { p720: true }], ['HUD Huge', { p720: true, hud: 2 }]];
const meets = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0;
for (const lang of [null, 'zh-XC', 'ar-XB']) for (const [size, o] of SIZES) {
  test(`the cards and PRESS ANY BUTTON never meet (${lang || 'English'}, ${size}): HOW TO PLAY's rows one block over it`, async () => {
    const S = await shown({ ...o, lang }), press = S.M.str(S.M.line('attract.press'));
    for (const id of ['title', 'howto', 'wanted']) {
      const R = S.card(id), P = R.texts.findLast(t => t.s === press);
      assert.ok(P, `${id}: PRESS ANY BUTTON drawn (${press})`);
      assert.deepEqual([...S.M.auditRecord(R)].filter(b => !/unresolved/.test(b)), [], `${id}: ${size}`);   // (the game's arrays are its own realm's: spread)
      const hit = R.texts.filter(t => t !== P && meets(t, P)); assert.deepEqual([...hit.map(t => t.s)], [], `${id}: nothing meets PRESS ANY BUTTON`);
      if (id === 'howto') assert.ok(R.texts.filter(t => t !== P).every(t => t.y + t.h <= P.y), 'every row over it, none split round it');
    }
  });
}
test('a reel\'s caption stands clear of PRESS ANY BUTTON (720p: PRESS at the foot; HUD Huge: the caption under its line)', async () => {
  for (const [size, o] of SIZES.slice(1)) {
    const S = await shown(o);
    for (let i = 0; i < 400 && !(S.D.caption && S.D.caption.t > .5 && S.D.caption.title); i++) S.game.advance(STEP);
    assert.ok(S.D.caption, size + ': a caption'); const R = S.frame();
    const C = R.texts.find(t => t.scale === 3), P = R.texts.findLast(t => t.s === S.M.str(S.M.line('attract.press')));
    assert.ok(C && P, size); assert.equal(meets(C, P), false, `${size}: "${C.s}" and "${P.s}"`);
  }
});
test('the kiosk\'s menu button inside the safe area at its top right, where its demo draws no weapon', async () => {
  for (const [size, o] of SIZES) {
    const S = await shown({ ...o, kiosk: true }), R = S.frame(), b = S.gtm.kioskButton(), [x0, y0, x1, y1] = R.safe;
    assert.ok(b[0] >= x0 && b[1] >= y0 && b[0] + b[2] <= x1 + .5 && b[1] + b[3] <= y1, `${size}: ${b} in ${R.safe}`);
    const menu = R.texts.find(t => t.x >= b[0] && t.y >= b[1] && t.x + t.w <= b[0] + b[2]); assert.ok(menu, size);
    assert.deepEqual([...R.texts.filter(t => t !== menu && meets(t, { x: b[0], y: b[1], w: b[2], h: b[3] })).map(t => t.s)], [], `${size}: nothing under it (no weapon)`);
  }
});

// CAT-8 (PLAN-52IN1.md 3.5; 52in1's README: PS, and Create + Options, are the hub's): holding PS (button 16) opens the
// hub's bar, and so does holding Create and Options (8 and 9) together. Where MOTOR reads the pads raw (the demo's
// wake, wokeBy; the idle clock, the Activity monitor over the engine's activity clock) neither is the player's input,
// on 52in1 and on the game's own page alike (D55): PS never; Create as the game's own presses read it (held back a
// quarter second: a tap as it is let go, held after that), never with Options, and Options never while Create is held.
// Any other button still wakes the demo
const holdPad = (game, P, steps) => { for (const [s, held] of steps) { P[0] = pad(0, { pressed: held }); game.advance(s); } };
for (const [what, steps, query] of [
  ['PS held', [[1.5, [16]]]],
  ['Create and Options held together', [[1.5, [8, 9]]]],
  ['Create, then Options within its quarter second', [[.1, [8]], [1.5, [8, 9]]]],
  ['Create and Options, Options let go first', [[1.2, [8, 9]], [.4, [8]]]],
  ['PS, then Create and Options with it', [[.3, [16]], [1.2, [16, 8, 9]], [.2, [16]]]],
  ['PS held, on a kiosk', [[1.5, [16]]], { kiosk: '1' }],
]) test(`52in1's buttons leave the demo up and its idle clock as it was (CAT-8): ${what}`, async () => {
  const P = [pad(0)], { game, gtm, snap } = await loadGame({ hash: 'attract', pads: P, query });
  game.advance(1); assert.equal(snap().scene, 'attract'); const last = gtm.activity.last;
  holdPad(game, P, [...steps, [.5, []]]);
  assert.equal(snap().scene, 'attract'); assert.equal(snap().leaving, null, JSON.stringify(snap()));
  assert.equal(gtm.activity.last, last, 'the idle clock never moved'); assert.ok(gtm.activity.idle() > 2, 'idle since the demo began: ' + gtm.activity.idle());
});
test('PS held, or Create and Options, on the title: the attract mode still starts after 10 s idle (CAT-8)', async () => {
  for (const held of [[16], [8, 9]]) {
    const P = [pad(0)], { game, snap } = await loadGame({ pads: P });
    game.advance(.05); P[0] = pad(0, { pressed: held }); game.advance(5);
    assert.equal(snap().scene, 'title'); assert.ok(snap().idle >= 4.9, held + ': idle on the title: ' + snap().idle);
    game.advance(5.5); assert.equal(snap().scene, 'attract', held + ': ' + JSON.stringify(snap()));
  }
});
const pressFor = (n, o = {}) => (game, P) => { P[0] = pad(0, { pressed: [n], ...o }); game.advance(1 / 60); P[0] = pad(0); game.advance(STEP); };
for (const [what, act] of [
  ...[0, 3, 4, 12, 17].map(n => [`button ${n}`, pressFor(n)]),
  ['R2 a little way', pressFor(null, { values: { 7: .3 } })],
  ['Options alone', pressFor(9)],
  ['a tap of Create, as it is let go', (game, P, snap) => {
    P[0] = pad(0, { pressed: [8] }); game.advance(.1); assert.equal(snap().leaving, null, 'held back while it may be the chord');
    P[0] = pad(0); game.advance(STEP);
  }],
  ['Create held, after its quarter second', (game, P, snap) => {
    P[0] = pad(0, { pressed: [8] }); game.advance(.2); assert.equal(snap().leaving, null, 'held back while it may be the chord');
    game.advance(.1);
  }],
]) test(`any other button still wakes the demo (CAT-8): ${what}`, async () => {
  const P = [pad(0)], { game, snap } = await loadGame({ hash: 'attract', pads: P });
  game.advance(1); assert.equal(snap().scene, 'attract');
  act(game, P, snap);
  assert.equal(snap().leaving, 'pad', JSON.stringify(snap()));
  game.advance(.5); assert.equal(snap().scene, 'title');
});

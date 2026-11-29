// MOTOR's render pieces that run without a screen: the floor chunks' bookkeeping (what is baked, kept, asked for), the
// speed zoom, and the box models' drawing order.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { engineGlobal } from '../harness.mjs';

const E = engineGlobal();
const { FloorChunks } = await import('../../src/motor/render/floor-chunks.js');
/** a FloorChunks over a w x h world that records what it painted */
const make = (o = {}) => { const painted = []; const f = new FloorChunks({ w: 2560, h: 2560, paint: (g, x0, y0, x1, y1) => painted.push([x0, y0, x1, y1]), ...o }); return { f, painted }; };
/** a stand-in renderer at a ground point in the iso view */
const rAt = (view, x, y) => { const p = view.p(x, y, 0); return { view, ix: Math.round(p[0] - 241), iy: Math.round(p[1] - 136), W: 480, H: 270, bw: 482, bh: 272 }; };

test('a chunk is painted over its own square plus the apron, in world coordinates', () => {
  const { f, painted } = make();
  f.bake(2, 3);
  assert.deepEqual(painted[0], [2 * 256 - 2, 3 * 256 - 2, 3 * 256 + 2, 4 * 256 + 2]);
  assert.ok(f.ready(2, 3) && !f.ready(3, 3));
});
test('warm bakes everything near a point at once; a miss asks, and pump bakes the nearest first, two a frame', () => {
  const { f } = make();
  f.warm(1300, 1300, 100);
  assert.deepEqual([...f.chunks.values()].map(c => [c.i, c.j]).sort(), [[4, 4], [4, 5], [5, 4], [5, 5]]);
  assert.equal(f.canvas(9, 9), null); assert.equal(f.canvas(0, 0), null); assert.equal(f.canvas(8, 8), null);
  f.pump(2200, 2200);
  assert.ok(f.ready(8, 8) && f.ready(9, 9) && !f.ready(0, 0), 'the two nearest of three');
  f.pump(0, 0); assert.ok(f.ready(0, 0));
  assert.equal(f.canvas(-1, 0), null); assert.equal(f.wanted.size, 0, 'outside the floor is never asked for');
});
test('the LRU keeps cap chunks, dropping those used longest ago', () => {
  const { f } = make({ cap: 4 });
  for (let i = 0; i < 4; i++) { f.frame++; f.bake(i, 0); }
  f.frame++; f.canvas(0, 0);   // chunk 0 used again
  f.frame++; f.bake(5, 0);
  assert.equal(f.chunks.size, 4);
  assert.ok(f.ready(0, 0) && !f.ready(1, 0) && f.ready(5, 0));
});
test('the chunk range under an iso screen covers the screen corners\' ground, at every yaw and the driving zooms', () => {
  const { f } = make();
  for (const yaw of [45, 135, 225, 315]) for (const z of [1, .65]) {
    const view = new E.View('iso', 'Isometric', yaw, 30, Math.SQRT2 * z, 1), r = rAt(view, 1280, 1280), [i0, j0, i1, j1] = f.rangeIso(r);
    for (const [bx, by] of [[0, 0], [482, 0], [0, 272], [482, 272]]) {
      const [x, y] = view.toGround(bx + r.ix, by + r.iy), i = Math.floor(x / 256), j = Math.floor(y / 256);
      assert.ok(i >= i0 && i <= i1 && j >= j0 && j <= j1, `yaw ${yaw} zoom ${z}: corner chunk ${i},${j} in ${[i0, j0, i1, j1]}`);
    }
    assert.ok((i1 - i0 + 1) * (j1 - j0 + 1) <= 25);
  }
});
test('a screen whose chunks and their margin outnumber the cap keeps them all: each baked once while the view holds (a copy\'s 617x777 frame in 52in1\'s harness, S = 1: at the Loop\'s grid 56 chunks, the cap 48)', () => {
  const { f } = make(), view = new E.View('iso', 'Isometric', 45, 30, Math.SQRT2 * .8, 1), ctx = E.mkCanvas(1, 1).getContext('2d');
  const at = (x, y) => { const p = view.p(x, y, 0); return { view, ctx, ix: Math.round(p[0] - 309), iy: Math.round(p[1] - 389), W: 617, H: 777, bw: 619, bh: 779 }; };
  const r = at(1280, 1280), [i0, j0, i1, j1] = f.rangeIso(r, f.size / 2), n = (i1 - i0 + 1) * (j1 - j0 + 1);
  assert.ok(n > f.cap, `the screen and its margin: ${n} chunks, more than the cap's ${f.cap}`);
  for (let k = 0; k < 60; k++) f.drawIso(r);
  assert.equal(f.stats.bakes, n, `${f.stats.bakes} bakes for ${n} chunks: none dropped and baked again`);
  const [v0, w0, v1, w1] = f.rangeIso(r, 0);
  assert.equal(f.chunks.size, n); assert.equal(f.stats.drawn, (v1 - v0 + 1) * (w1 - w0 + 1), 'the screen\'s own chunks drawn baked');
  // (moved on, the chunks it no longer asks for go, down to the cap)
  const far = at(400, 400), [a0, b0, a1, b1] = f.rangeIso(far, f.size / 2);
  for (let k = 0; k < 60; k++) f.drawIso(far);
  assert.equal(f.chunks.size, Math.max(f.cap, (a1 - a0 + 1) * (b1 - b0 + 1)));
});

const { SpeedZoom } = await import('../../src/motor/render/speed-zoom.js');
test('the speed zoom: 1 on foot, .8 driving, .65 fast; it comes back in only well below (hysteresis), never faster than its dwell', () => {
  const z = new SpeedZoom(), run = (s, driving, speed) => { let l; for (let t = 0; t < s; t += 1 / 60) l = z.update(1 / 60, driving, speed); return l; };
  assert.equal(run(1, false, 0), 1);
  assert.equal(run(1, true, 60), .8, 'in a car');
  assert.equal(run(1, true, 200), .65, 'fast');
  assert.equal(run(2, true, 170), .65, 'between the thresholds: it stays out');
  assert.equal(z.update(1 / 60, true, 120), .8, 'slow again: back in');
  assert.equal(z.update(1 / 60, true, 250), .8, 'not straight after a change: it dwells');
  assert.equal(run(1, true, 250), .65);
});

// the box models' drawing order, on a long truck where comparing each part with the model's middle went wrong
const { partOrder } = await import('../../src/motor/render/box-model.js');
const TRUCK = { length: 88, width: 30, height: 34, parts: [
  { id: 'wheel', box: [26, 11, 0, 34, 15, 8], role: 'wheel' },
  { id: 'chassis', box: [-44, -15, 4, 44, -1, 12], role: 'body' }, { id: 'chassis2', box: [-44, -1, 4, 44, 15, 12], role: 'body' },
  { id: 'cab', box: [20, -15, 12, 44, 15, 26], role: 'body' }, { id: 'pump', box: [-44, -15, 12, 18, 15, 34], role: 'body' },
  { id: 'head', box: [44, -12, 6, 45, -6, 10], role: 'light' }, { id: 'tail', box: [-45, -12, 16, -44, -6, 20], role: 'tail' },
  { id: 'lockerNearFar', box: [30, -16, 14, 40, -15, 22], role: 'trim' }, { id: 'lockerFarNear', box: [-40, 15, 14, -30, 16, 30], role: 'trim' },
  { id: 'bar', box: [30, -10, 26, 36, 10, 29], role: 'siren' },
  { id: 'lamp', box: [43, 8, 14, 45.5, 13, 17], role: 'light' },   // (sunk into the cab's nose, poking out of the front)
] };
// a projector whose depth grows along d (an orthographic camera looking that way)
const along = d => ({ depth3: (x, y, z) => x * d[0] + y * d[1] + z * d[2] });
const before = (list, a, b) => list.findIndex(p => p.id === a) < list.findIndex(p => p.id === b);

test('box models: parts are ordered by the plane between them, so the far end, the far flank and the far face draw first', () => {
  const behind = partOrder(along([1, 1, -1]), TRUCK, 0, 0, 0, 0);   // from behind and the left (-x, -y), above
  assert.ok(before(behind, 'head', 'chassis') && before(behind, 'lamp', 'cab'), 'the far end\'s lamps before what they sit on');
  assert.ok(before(behind, 'pump', 'tail'), 'the near end\'s tail lamp after the body it sits on');
  assert.ok(before(behind, 'cab', 'lockerNearFar'), 'a locker on the near flank at the far end after the cab');
  assert.ok(before(behind, 'lockerFarNear', 'pump'), 'a locker on the far flank at the near end before the pump body');
  assert.ok(before(behind, 'cab', 'bar') && before(behind, 'bar', 'pump'), 'the cab\'s bar on its roof, and behind the taller pump body');
  const ahead = partOrder(along([-1, -1, -1]), TRUCK, 0, 0, 0, 0);   // from ahead and the right
  assert.ok(before(ahead, 'chassis', 'head') && before(ahead, 'cab', 'lamp') && before(ahead, 'tail', 'pump'), 'from ahead the other way round');
  assert.ok(before(ahead, 'pump', 'cab'), 'the cab nearer than the pump body');
  // turned round, the same camera sees it from ahead
  const turned = partOrder(along([1, 1, -1]), TRUCK, 0, 0, 0, Math.PI);
  assert.ok(before(turned, 'chassis', 'head') && before(turned, 'tail', 'pump'), 'the heading turns the order with it');
});

test('box models: overlapping core parts keep their roles\' order, and a wreck on its roof draws its wheels last', () => {
  const up = partOrder(along([1, 1, -1]), TRUCK, 0, 0, 0, 0), roof = partOrder(along([1, 1, -1]), TRUCK, 0, 0, 0, 0, { roll: Math.PI });
  assert.ok(before(up, 'wheel', 'chassis2'), 'a wheel inside the body before the body');
  assert.ok(before(roof, 'chassis2', 'wheel') && before(roof, 'bar', 'cab'), 'upside down: the body before its wheels, the bar under the cab');
  // an open door is fitted in: on the far side before the body, on the near side after it
  const far = { id: 'door', box: [10, 15, 6, 22, 16.6, 20], role: 'body', turn: -.9, pivot: [22, 15] }, near = { ...far, box: [10, -16.6, 6, 22, -15, 20], turn: .9, pivot: [22, -15] };   // (swung out)
  assert.ok(before(partOrder(along([1, 1, -1]), TRUCK, 0, 0, 0, 0, { extra: [far] }), 'door', 'chassis2'), 'the far door first');
  assert.ok(before(partOrder(along([1, 1, -1]), TRUCK, 0, 0, 0, 0, { extra: [near] }), 'chassis', 'door'), 'the near door last');
});
test('a glow\'s halo is cut where the wall in front of it tops out (ISO): hidden right behind a block, cut just over its roof, whole in the open (HANDOFF L2)', async () => {
  const { Stage } = await import('../../src/motor/render/stage.js');
  const map = new E.TileMap({ w: 40, h: 40, types: { 1: { h: 48, top: '#666', side: '#555' } } }), T = map.T;
  map.fill(20, 20, 4, 4, 1);   // a block four cells square, 48 u tall
  const view = new E.View('iso', 'ISO', 45, 30, Math.SQRT2, 1);
  const r = { view, ix: 0, iy: 0, w: (x, y, z = 0) => [view.ax * x + view.ay * y, view.bx * x + view.by * y + view.bz * z] };
  const st = Object.create(Stage.prototype); st.world = { map }; st._maxH = null;
  // the camera looks from +x+y (iso's yaw 45): behind the block is toward -x-y; a tail lamp 6 u up, walked back from it
  const c = d => st._frontTop(r, 20 * T - d, 22 * T - d, 6, 24);
  const seen = []; for (let d = 2; d < 30 * T; d += 2) seen.push([d, c(d)]);
  const hid = seen.find(([, v]) => v <= 0), cut = seen.find(([d, v]) => v > 0 && v < 24 && d > hid[0]), clear = seen.find(([d, v]) => v >= 24 && d > cut[0]);
  assert.ok(hid && cut && clear, JSON.stringify(seen.filter((_, i) => i % 8 === 0)));
  assert.ok(seen.filter(([d]) => d > cut[0] && d < clear[0]).every(([, v]) => v > 0), 'past the roof\'s edge it only ever shows more');
  assert.equal(st._frontTop(r, 26 * T, 26 * T, 6, 24), 24, 'in front of the block (toward the camera): nothing cuts it');
  // across the halo's width, column by column: the roof's edge runs aslant on screen, so the cut is not one flat line
  const [px, py] = [20 * T - cut[0], 22 * T - cut[0]], cols = []; for (let dx = -48; dx <= 48; dx += 2) cols.push(st._frontTop(r, px, py, 6, 48, dx));
  assert.ok(Math.abs(cols[24] - cut[1]) < 1e-9, 'its own column: as the point\'s');
  assert.ok(new Set(cols.map(v => Math.round(v))).size > 3, 'the columns either side tops out higher and lower: ' + cols.map(Math.round).join(','));
  assert.equal(st._frontTop(r, px, py, 6, 48, 400), 48, 'a column well off the block: clear');
  // and _hidden (a wet street's reflection asks it) agrees with the point's own column
  for (const [d, v] of [hid, cut, clear]) assert.equal(st._hidden(r, 20 * T - d, 22 * T - d, 6), v <= 0, `at ${d}: hidden ${v <= 0}`);
});
test('the player\'s x-ray in ISO is the hidden part\'s tint alone, no ring round it: my-3D2dge v0.108\'s default r.xrayOutline copied the body five more times a frame, 3% of the ISO gate (U1, D54)', async () => {
  const { Stage } = await import('../../src/motor/render/stage.js');
  const game = new E.Game({ view: 'iso', draw: true, res: 'ps1' });   // (headless, drawn on the engine's stand-in canvases)
  const st = Object.create(Stage.prototype); Object.defineProperty(st, 'depth', { value: null }); st.focus = null;
  const onto = { tint: 0, ring: 0 };
  game.start({ update() {}, draw(r) {
    st.r = r; r._xG.drawImage = () => { onto.tint++; }; r._xoG.drawImage = () => { onto.ring++; };   // (the x-ray's layers: the hidden part's tint, the ring round it)
    const [x, y] = r.view.toGround(r.ix + r.bw / 2, r.iy + r.bh / 2);
    st.actor(x, y, 0, (g, ox, oy) => { g.fillStyle = '#ff0000'; g.fillRect(ox - 4, oy - 20, 8, 20); }, { xray: true });   // (as the play scene draws the player)
  } });
  game.advance(1 / 60);
  assert.ok(onto.tint > 0, 'the x-ray is on: the hidden part is tinted');
  assert.equal(onto.ring, 0, 'and nothing is drawn into the ring\'s layer');
});
test('a sign\'s words are worked out once, not each frame: a Line on a board resolved once for all its draws (U6: a sign is a Line since the builder\'s signs moved; str() before the cache cost ~8 us a sign a frame)', async () => {
  const { drawSign } = await import('../../src/motor/render/city-render.js');
  const L = await import('../../src/motor/text/lines.js');
  const T = L.lines({ lines: { 'test.sign.kwik': 'KWIK-LUX' } }, 'test.sign'); L.loadLinesHeadless();
  const g = E.ctx2d(E.mkCanvas(480, 270)), P = { proj: () => [240, 135, 2] };
  const t0 = E.t; let calls = 0; E.t = (...a) => { calls++; return t0.apply(E, a); };
  try {
    for (let i = 0; i < 100; i++) drawSign(g, P, { x: 0, y: 0, z: 10, text: T('kwik'), color: '#ff5ad8' }, i % 2 === 0);
    assert.ok(calls <= 2, `its words resolved ${calls} times for 100 draws`);
    drawSign(g, { proj: () => [240, 135, .3] }, { x: 0, y: 0, z: 10, text: T('kwik'), color: '#ff5ad8' }, false);   // (seen from far: a stroke its words' width)
    assert.ok(calls <= 2, `and from far: ${calls}`);
  } finally { E.t = t0; }
});
test('a deck\'s railing on a side turned from the camera draws nothing, and its kept image is known blank in ISO while it holds: the deck leaves it out of the queue (half of the Loop\'s railings in sight)', async () => {
  const { Stage } = await import('../../src/motor/render/stage.js');
  const { drawDeckRail } = await import('../../src/motor/render/city-render.js');
  const EDGES = { n: [0, -1, [1, 0], [0, 0]], s: [0, 1, [0, 1], [1, 1]], w: [-1, 0, [0, 0], [0, 1]], e: [1, 0, [1, 1], [1, 0]] };   // (CityRenderer's, in its order)
  const d = { thickness: 6 }, c = { cx: 40, cy: 40, z0: 64, z1: 64, axis: 'x' }, g = E.ctx2d(E.mkCanvas(64, 64));
  const st = Object.create(Stage.prototype); Object.defineProperty(st, 'depth', { value: null }); st._kept = new WeakMap(); st.frameNo = 1;
  const at = yaw => { const view = new E.View('iso', 'Isometric', yaw, 30, Math.SQRT2 * .8, 1); st.r = { view, ix: 0, iy: 0, w: (x, y, z = 0) => [view.ax * x + view.ay * y, view.bx * x + view.by * y + view.bz * z] }; st.isoP = null; return st._isoProj(st.r); };
  // iso's yaw 45 looks from +x+y: the north and west sides face away; from yaw 225 the south and east do
  for (const [yaw, away] of [[45, 'nw'], [225, 'se']]) {
    const P = at(yaw);
    for (const k of 'nswe') assert.equal(drawDeckRail(g, P, d, c, EDGES[k]) === false, away.includes(k), `yaw ${yaw}: the ${k} side's railing ${away.includes(k) ? 'draws nothing' : 'draws'}`);
  }
  const kept = k => ({ key: {}, r: 16, h: 9, d: 7, k });
  const draw = (P, kp) => st._keptShape(g, P, st.r.view, (c.cx + .5) * 16, (c.cy + .5) * 16, 64, (g2, LP) => drawDeckRail(g2, LP, d, c, EDGES[kp.k]), kp);
  let P = at(45); const n = kept('n'), s = kept('s');
  assert.equal(st.keptBlank(n), false, 'never drawn: not known');
  draw(P, n); draw(P, s);
  assert.equal(st.keptBlank(n), true, 'the north railing\'s image: blank'); assert.equal(st.keptBlank(s), false, 'the south one\'s: drawn');
  P = at(225);   // (the view turned: the images would be drawn again)
  assert.equal(st.keptBlank(n), false, 'turned: not known till drawn again');
  draw(P, n); assert.equal(st.keptBlank(n), false, 'from yaw 225 the north railing draws');
});

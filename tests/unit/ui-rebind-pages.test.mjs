// MOTOR's rebind screen (SETTINGS, CONTROLS, a context's REBIND) laid out the same on every frame: its rows a page and
// its page count worked out from the screen's size and the font alone. At HUD size Huge (320 x 180 UI pixels) its
// group's heading was read from the list's page, and the rows a page measureScreen reckoned then depended on whether
// that heading's line was there: ON FOOT with AIM (its 13th row) focused, four rows a page put it on page 4 (CAMERA AND
// MENUS's heading, a line less room: three rows a page), three put it on page 5 (no fifth group, no heading: four rows
// a page), and the count read 4/6 and 5/8 on alternate frames, the rows shown with it; and the first frame's heading was
// read from the six a page the list opened with (IN A VEHICLE's 4th row, BRAKE / REVERSE: under DRIVING on the first frame,
// DOING after). Here every row of every context is focused in turn on a screen just opened, and drawn frame after frame,
// in English and in zh-XC (taller lines), on the keyboard and on a pad, with the capture question open as well: each
// frame draws what the first did, and the rows a page are the same whichever row is focused.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { engineGlobal } from '../harness.mjs';

const E = engineGlobal();
const L = await import('../../src/motor/text/lines.js');
const { rtl } = await import('../../src/motor/text/measure.js');
const { Pen } = await import('../../src/motor/ui/tenfoot.js');
const { rebindScreen, REBIND } = await import('../../src/motor/ui/menus.js');
const { Bindings } = await import('../../src/motor/input/bindings.js');
const { UIRecord } = await import('../../src/motor/ui/record.js');

const lang = code => E.lang.load({ lines: { version: 1, language: 'en', lines: L.linesBlock().lines }, lang: code });
const SIZES = { huge: [320, 180, [16, 9, 304, 171]], large: [384, 216, [19, 11, 365, 205]], '720p': [426, 240, [21, 12, 405, 228]], '1080p': [480, 270, [24, 14, 456, 256]] };
const FRAMES = 4;

/** a context's rebind screen just opened, on the device given: the bindings of the default scheme */
function opened(ctx, device) {
  const input = { raw: null, lastDevice: device, held: new Set(), padStyle: () => 'ps' }, B = new Bindings(input);
  const s = rebindScreen({ ui: { screens: { open() {} } }, bindings: B, game: { input } }, ctx); s.enter();
  return { s, B, input };
}
/** one frame of the screen at a size: what its list showed (its page, the pages, the rows) and every word, where */
function frame(at, { s, B, input }) {
  const [W, H, safe] = SIZES[at], rec = new UIRecord(); rec.begin(W, H, safe, rtl() ? 'rtl' : 'ltr');
  const heading = s.info.map(l => L.str(l.text)).join();   // (the heading as the frame's layout reads it, before it is drawn)
  s.draw(new Pen({ g: E.mkCanvas(W, H).getContext('2d'), rec, W, H, safe, t: 0 }, B, input));
  const R = rec.snapshot(), list = R.lists.find(l => l.id.startsWith('rebind-'));
  return { per: s.list.per, page: list.page, pages: list.pages, heading, shown: list.rows.map(r => r.label), words: [...R.texts, ...R.prompts].map(t => `${t.s} @${Math.round(t.x)},${Math.round(t.y)}`) };
}
/** each row of each context focused in turn, drawn FRAMES frames in a row: the frames that drew other than the first,
 *  and a context whose rows a page differ with the row focused (the room's and the font's alone: one count for all) */
function unsteady(at, { capture = false } = {}) {
  const bad = [];
  for (const device of ['keyboard', 'gamepad']) for (const [ctx] of REBIND) {
    const n = opened(ctx, device).s.list.items.length, per = new Set();
    for (let sel = 0; sel < n; sel++) {
      const o = opened(ctx, device); o.s.list.sel = sel;
      if (capture) { if (o.s.list.current.disabled) continue; o.s.list.current.act(); assert.ok(o.s.capturing, 'set-up: the capture question open'); }
      const frames = Array.from({ length: FRAMES }, () => frame(at, o)), first = JSON.stringify(frames[0]);
      const odd = frames.findIndex(f => JSON.stringify(f) !== first);
      if (odd > 0) bad.push(`${ctx} (${device}) row ${sel + 1}: ${frames.map(f => `${f.page + 1}/${f.pages} (${f.per} a page, ${f.heading || 'no heading'})`).join(', ')}`);
      frames.forEach(f => per.add(f.per));
    }
    if (per.size > 1) bad.push(`${ctx} (${device}): ${[...per].join(' or ')} rows a page, by the row focused`);
  }
  return bad;
}

for (const code of ['en', 'zh-XC']) {
  test(`HUD size Huge (${code}): the rebind screen draws its rows a page and its page count the same on every frame`, () => {
    lang(code);
    const bad = unsteady('huge');
    lang('en');
    assert.deepEqual(bad, [], '\n' + bad.join('\n'));
  });
  test(`HUD size Huge (${code}): with the capture question open, the same on every frame`, () => {
    lang(code);
    const bad = unsteady('huge', { capture: true });
    lang('en');
    assert.deepEqual(bad, [], '\n' + bad.join('\n'));
  });
}

test('every size, English and zh-XC: the rebind screen the same on every frame', () => {
  const bad = [];
  for (const code of ['en', 'zh-XC']) { lang(code); for (const at of ['large', '720p', '1080p']) bad.push(...unsteady(at).map(b => `${code} ${at}: ${b}`)); }
  lang('en');
  assert.deepEqual(bad, [], '\n' + bad.join('\n'));
});

test('the heading over the rows names the focused row\'s group, on every page and at every size', () => {
  for (const code of ['en', 'zh-XC']) {
    lang(code);
    for (const at of Object.keys(SIZES)) for (const [ctx, , groups] of REBIND) {
      const n = opened(ctx, 'keyboard').s.list.items.length;
      for (let sel = 0; sel < n; sel++) {
        const o = opened(ctx, 'keyboard'); o.s.list.sel = sel; frame(at, o);
        const action = o.s.list.current.action, group = groups.find(g => g[1].includes(action));
        assert.deepEqual(o.s.info.map(l => L.str(l.text)), [L.str(group[0])], `${code} ${at} ${ctx}: ${action}'s heading`);
      }
    }
  }
  lang('en');
});

test('English at 1080p and 720p: six rows a page, a group a page, as ever', () => {
  lang('en');
  for (const at of ['720p', '1080p']) for (const [ctx, , groups] of REBIND) {
    const o = opened(ctx, 'keyboard');
    groups.forEach(([name, acts], g) => {
      o.s.list.sel = o.s.list.items.findIndex(r => r.action === acts[0]);
      const f = frame(at, o);
      assert.equal(f.per, 6, `${at} ${ctx}: six a page`); assert.equal(f.page, g, `${at} ${ctx}: ${L.str(name)} on its own page`); assert.equal(f.pages, groups.length);
      assert.deepEqual(o.s.info.map(l => L.str(l.text)), [L.str(name)]);
    });
  }
});

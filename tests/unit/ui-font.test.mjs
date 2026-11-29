// MOTOR's 10-foot kit laid out by the font (U6, P7; AI Hub Languages v1, Drawing text: "Lay text out with
// E.font.lineHeight() and width(), never counted pixels"): in English every measure is the 5 x 7 font's as it always
// was; in a language the device's font draws (zh-XC, ar-XB) rows, tabs, cards and the screen's chrome grow to fit its
// taller lines; in a right-to-left one (ar-XB) a row's label stands at its right and its value at its left, the tabs and
// the cards run from the right, a slider fills from the right, and the audit's direction rule holds it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { engineGlobal } from '../harness.mjs';

const E = engineGlobal();
const L = await import('../../src/motor/text/lines.js');
const { lineStep, lineTall, lineMore, lineDrop, rtl, cutTo } = await import('../../src/motor/text/measure.js');
const { Pen, List, Tabs, Cards, ROW, rowH, cardMore, promptH } = await import('../../src/motor/ui/tenfoot.js');
const { chromeH, measureScreen, drawScreen, Screens } = await import('../../src/motor/ui/screens.js');
const { guideScreen } = await import('../../src/motor/ui/menus.js');
const { drawPrompt } = await import('../../src/motor/input/prompts.js');
const { UIRecord, auditRecord, auditDirection, auditBrackets, auditMarks } = await import('../../src/motor/ui/record.js');

const lang = code => E.lang.load({ lines: { version: 1, language: 'en', lines: L.linesBlock().lines }, lang: code });
const SAFE = [24, 14, 456, 256];
/** a pen on a stand-in canvas (headless), recording what it draws */
function pen(W = 480, H = 270, safe = SAFE) {
  const rec = new UIRecord(); rec.begin(W, H, safe, rtl() ? 'rtl' : 'ltr');
  return new Pen({ g: E.mkCanvas(W, H).getContext('2d'), rec, W, H, safe, t: 0 }, { codes: () => [] }, { lastDevice: 'keyboard' });
}
/** the UI layer's tightest: 320 x 180 (HUD size Huge at 720p) */
const huge = () => pen(320, 180, [16, 9, 304, 171]);
const NAV = ['up', 'down', 'left', 'right', 'confirm', 'back', 'tabPrev', 'tabNext', 'secondary', 'tertiary', 'close'];
const nav = (...on) => Object.fromEntries(NAV.map(k => [k, on.includes(k)]));
const still = { x: null, y: null, moved: false, click: false, wheel: 0 };
const rowsOf = () => [{ label: 'LABEL', right: 'VALUE' }, { kind: 'toggle', label: 'SOUND', get: () => true, set() {} }, { kind: 'info', label: 'NOTE' }];
const drawn = (P, s) => P.rec.texts.find(t => t.s === s);

test('English lays out as it always did: every measure the 5 x 7 font\'s', () => {
  lang('en');
  assert.equal(rtl(), false);
  assert.deepEqual([lineStep(1), lineStep(2), lineStep(3), lineTall(1), lineTall(2), lineMore(1), lineMore(2)], [10, 20, 30, 9, 18, 0, 0]);
  assert.deepEqual([rowH(), cardMore(), promptH(), chromeH(true), chromeH(false)], [ROW, 0, 11, 78, 56]);
  const P = pen(), list = new List({ items: rowsOf() });
  assert.equal(list.draw(P, 40, 60, 400), 3 * ROW, 'three rows of 18');
  assert.deepEqual(list.rows.map(r => r.y), [60, 78, 96]);
  assert.equal(drawn(P, 'LABEL').x, 48, 'a label at its row\'s left'); assert.equal(drawn(P, 'VALUE').x + drawn(P, 'VALUE').w, 432, 'its value at its right');
  assert.deepEqual(auditRecord(P.rec.snapshot()), []);
});

test('a language the device\'s font draws: rows, tabs, cards and a screen\'s chrome grow to fit its lines', () => {
  for (const code of ['zh-XC', 'ar-XB']) {
    lang(code);
    const m = lineMore(1);
    assert.equal(lineStep(1), E.font.lineHeight(), `${code}: a line the font's own`); assert.ok(m >= 5, `${code}: taller than the 5 x 7 font's 10 (${lineStep(1)})`);
    assert.equal(lineTall(2), E.font.height(1, { scale: 2 })); assert.ok(lineMore(2) > 0);
    assert.equal(rowH(), ROW + m); assert.equal(cardMore(), 2 * m + lineMore(2)); assert.equal(promptH(), lineTall(1) + 2);
    assert.equal(chromeH(true), 78 + lineMore(2) + 2 * m);
    const P = pen(), list = new List({ items: rowsOf() }), tabs = new Tabs({ tabs: [{ id: 'a', label: 'ONE' }, { id: 'b', label: 'TWO' }, { id: 'c', label: 'THREE' }] });
    tabs.draw(P, 240, 20);
    assert.equal(list.draw(P, 40, 60, 400), 3 * rowH());
    const cards = new Cards({ cards: [{ title: 'A', value: '1', sub: 'x' }, { title: 'B', value: '2', sub: 'y' }], cols: 2 });
    cards.draw(P, 40, 140, 400, 52);
    assert.equal(cards.boxes[0].h, 52 + cardMore(), 'a card as tall as its three lines');
    const R = P.rec.snapshot(), over = auditRecord(R).filter(b => /over each other/.test(b));
    assert.deepEqual(over, [], `${code}: nothing drawn over anything else`);
  }
  lang('en');
});

test('right to left (ar-XB): a row\'s label at its right and its value at its left, the tabs and cards from the right', () => {
  lang('ar-XB');
  assert.equal(rtl(), true);
  const P = pen(), list = new List({ items: rowsOf() });
  list.draw(P, 40, 60, 400);
  const lab = drawn(P, 'LABEL'), val = drawn(P, 'VALUE'), note = drawn(P, 'NOTE');
  assert.equal(lab.x + lab.w, 432, 'the label ends 8 in from the row\'s right edge'); assert.equal(val.x, 48, 'the value starts 8 in from its left');
  assert.equal(note.x + note.w, 432, 'a line of information from the right too');
  const tabs = new Tabs({ tabs: [{ id: 'a', label: 'ONE' }, { id: 'b', label: 'TWO' }, { id: 'c', label: 'THREE' }] });
  tabs.draw(P, 240, 20);
  assert.ok(tabs.boxes[0].x > tabs.boxes[1].x && tabs.boxes[1].x > tabs.boxes[2].x, 'the first tab at the right');
  const cards = new Cards({ cards: [{ title: 'A', value: '1' }, { title: 'B', value: '2' }, { title: 'C', value: '3' }], cols: 3 });
  cards.draw(P, 40, 140, 400, 52);
  assert.ok(cards.boxes[0].x > cards.boxes[1].x, 'the first card at the right');
  assert.equal(cards.input(nav('left'), still), 'move'); assert.equal(cards.sel, 1, 'left: the next card, the one to the left');
  assert.deepEqual(auditDirection(P.rec.snapshot()), [], 'the direction rule holds');
  // the rule: a label left where English has it, a box's text from the wrong edge, the tabs in English's order
  const R = P.rec.snapshot(), moved = { ...R, texts: R.texts.map(t => (t.s === 'LABEL' ? { ...t, x: 48 } : t)) };
  assert.match(auditDirection(moved).join('\n'), /"LABEL" not at its row's right/);
  assert.match(auditDirection(moved).join('\n'), /"LABEL" not 8 in from its box's right/);
  const flat = { ...R, tabs: R.tabs.map((t, i) => ({ ...t, x: 100 + 40 * i })) };
  assert.match(auditDirection(flat).join('\n'), /the tabs do not run from the right/);
  assert.match(auditDirection({ ...R, dir: 'ltr' }).join('\n'), /not at its row's left/, 'the same frame read left to right: its labels at the wrong side');
  lang('en');
});

test('right to left: a slider fills from the right, and left raises it', () => {
  lang('ar-XB');
  let v = .5;
  const list = new List({ items: [{ kind: 'slider', label: 'VOLUME', get: () => v, set: x => { v = x; }, step: .1 }] });
  list.input(nav('left'), still); assert.equal(v, .6, 'left: more');
  list.input(nav('right'), still); list.input(nav('right'), still); assert.equal(v, .4, 'right: less');
  const P = pen(); list.draw(P, 40, 60, 400);
  const row = list.rows[0]; assert.ok(row.flip && row.bx < 240, 'the bar at the row\'s left');
  list.activate(list.items[0], { ...row, mx: row.bx + row.bw * .25 }); assert.equal(v, .8, 'a click a quarter in from the bar\'s left: three quarters full');
  lang('en');
});

test('two texts over each other are caught; what a panel drawn later hides is not', () => {
  const base = { safe: SAFE, lists: [], focus: [], prompts: [], tabs: [], rects: [] };
  const a = { s: 'AMMO 6 / 30', x: 400, y: 40, w: 50, h: 9, scale: 1, n: 0 }, b = { s: '1/2', x: 410, y: 42, w: 17, h: 9, scale: 1, n: 2 };
  assert.match(auditRecord({ ...base, texts: [a, b] }).join('\n'), /drawn over each other/);
  const panel = { kind: 'screen', x: 40, y: 30, w: 395, h: 200, n: 1 };   // (it hides the first's left part, where the second is drawn)
  assert.deepEqual(auditRecord({ ...base, texts: [a, b], rects: [panel] }), []);
  const narrow = { ...panel, w: 360 };   // (the part it leaves showing still meets the second)
  assert.match(auditRecord({ ...base, texts: [a, b], rects: [narrow] }).join('\n'), /drawn over each other/);
});

test('two words on one line that run into each other by more than a letter are caught, under 30% of the smaller as well', () => {
  const base = { safe: SAFE, lists: [], focus: [], prompts: [], tabs: [], rects: [] }, over = R => auditRecord({ ...base, ...R }).filter(b => /over each other/.test(b));
  // (the stats cards' titles at HUD size Huge: 101 wide, 9 over each other on one line: 8% of either)
  const a = { s: 'ARCADE HIGH SCORES', x: 110, y: 83, w: 101, h: 9, scale: 1, n: 0 }, b = { s: 'UNIQUE STUNT JUMPS', x: 202, y: 83, w: 101, h: 9, scale: 1, n: 1 };
  assert.equal(over({ texts: [a, b] }).length, 1, 'one line, 9 over: caught');
  assert.deepEqual(over({ texts: [a, { ...b, x: 207 }] }), [], 'one line, 4 over (less than a letter: an outline, a space): not');
  // (PRESS ANY BUTTON laid over a table's heading a third of a line down: 11 across, 3 of 9 over)
  const head = { s: 'DONE', x: 195, y: 49, w: 23, h: 9, scale: 1, n: 0 }, press = { s: 'PRESS ANY BUTTON', x: 115, y: 55, w: 91, h: 9, scale: 1, n: 1 };
  assert.equal(over({ texts: [head, press] }).length, 1, 'a third of a line over, more than a letter across: caught');
  assert.deepEqual(over({ texts: [head, { ...press, y: 57 }] }), [], 'two lines touching by a row (a descent): not');
  assert.deepEqual(over({ texts: [a, { ...b, s: a.s }] }), [], 'the same words twice (a shadow, a copy): not');
  const big = { s: 'STATS', x: 100, y: 40, w: 60, h: 18, scale: 2, n: 0 };
  assert.deepEqual(over({ texts: [big, { s: '3/4', x: 156, y: 40, w: 17, h: 9, scale: 1, n: 1 }] }), [], 'a letter at the smaller\'s scale: 4 over, not');
  assert.equal(over({ texts: [big, { s: '3/4', x: 150, y: 40, w: 17, h: 9, scale: 1, n: 1 }] }).length, 1);
});

test('a page count beside a long title: the title clear of it, in the room it leaves, cut there if need be; English centred as ever', () => {
  const items = Array.from({ length: 12 }, (_, i) => ({ label: 'ROW ' + i }));
  const card = title => ({ id: 'job', title, w: 320, list: new List({ items }) });
  const parts = (P, title) => { const R = P.rec.snapshot(), c = R.texts.find(t => /^\D*1\D*\/\D*\d+\D*$/.test(t.s) && t.scale === 1), t = R.texts.find(q => q.scale === 2); return { c, t, R }; };
  lang('en');
  { const P = huge(); drawScreen(P, card('SETTINGS')); const { c, t } = parts(P); assert.ok(c, 'a count'); assert.equal(t.x + t.w / 2, 160, 'English: centred'); assert.equal(t.s, 'SETTINGS'); }
  for (const code of ['zh-XC', 'ar-XB']) {
    lang(code);
    for (const title of ['TWO WHEELS, NO BRAKES', 'TWO WHEELS, NO BRAKES, NO LIGHTS, NO HOPE']) {
      const P = huge(); drawScreen(P, card(title)); const { c, t, R } = parts(P);
      assert.ok(c && t, code); assert.deepEqual(rules(R), [], `${code}: ${title}`);
      const gap = code === 'ar-XB' ? t.x - (c.x + c.w) : c.x - (t.x + t.w); assert.ok(gap >= 5, `${code}: the title a letter clear of the count (${gap})`);
      assert.ok(t.x >= 24 && t.x + t.w <= 296, `${code}: inside the panel`);
      if (title.length > 30) assert.ok(title.startsWith(t.s) && t.s.length < title.length, `${code}: cut at a whole letter: ${t.s}`);
    }
  }
  lang('en');
});

test('right to left: the layout\'s legend writes its page count as one run (1/4, never 4/1); English as ever', async () => {
  const { lines } = L, T = lines({ lines: {} }, 'ui.menu'), { pageCount } = await import('../../src/motor/ui/tenfoot.js');
  lang('en'); assert.equal(L.str(T('legend.more', { page: pageCount(0, 4) })), '{menu:secondary} MORE 1/4   {menu:back} BACK');
  lang('ar-XB'); const s = L.str(T('legend.more', { page: pageCount(0, 4) }));
  assert.match(s, /⁨⁨1⁩\/⁨4⁩⁩/, 'the count isolated whole, its digits in order inside it');
  lang('en');
});

test('a card\'s title wider than its card (the stats at HUD size Huge): on two lines inside it, every card a line taller; one line where it fits', () => {
  const stats = () => new Cards({ id: 'stats', cols: 3, cards: [{ title: 'MAYHEM', value: '0/5' }, { title: 'ARCADE HIGH SCORES', value: '0/1' }, { title: 'UNIQUE STUNT JUMPS', value: '0/11', sub: 'ALL DONE' }] });
  for (const code of ['en', 'zh-XC', 'ar-XB']) {
    lang(code); const P = huge(), C = stats(), h = C.draw(P, 26, 76, 268, 52), R = P.rec.snapshot();
    assert.deepEqual(rules(R), [], code);
    assert.equal(C.titleMore(P, 268), lineStep(1)); assert.equal(h, 52 + cardMore() + lineStep(1), `${code}: a line taller`);
    for (const b of C.boxes) for (const t of R.texts.filter(q => q.y >= b.y && q.y < b.y + b.h && q.x + q.w / 2 >= b.x && q.x + q.w / 2 <= b.x + b.w)) assert.ok(t.x >= b.x + 2 && t.x + t.w <= b.x + b.w - 2, `${code}: "${t.s}" inside its card`);
    if (code === 'en') assert.deepEqual(R.texts.filter(t => t.scale === 1).map(t => t.s), ['MAYHEM', 'ARCADE HIGH', 'SCORES', 'UNIQUE STUNT', 'JUMPS', 'ALL DONE']);
  }
  lang('en'); const P = pen(), C = stats(); assert.equal(C.titleMore(P, 380), 0, 'English at 1080p: room for each title');
  assert.equal(C.draw(P, 50, 76, 380, 52), 52); assert.deepEqual(P.rec.texts.filter(t => t.scale === 1).map(t => t.s), ['MAYHEM', 'ARCADE HIGH SCORES', 'UNIQUE STUNT JUMPS', 'ALL DONE']);
  // (the stats screen: where a row of cards a line taller has no room, a language whose lines are taller at Huge, the
  // titles cut to their cards at a word; the cards clear of the legend either way)
  const screen = () => ({ id: 'stats', title: 'PAUSED', w: 400, tabs: new Tabs({ tabs: [{ id: 'a', label: 'MAP' }, { id: 'b', label: 'STATS' }] }), cards: stats(), cardH: 52, cardsH: 2 * 52 + 8, legend: '{menu:left}{menu:right} MORE   {menu:back} RESUME' });
  for (const code of ['en', 'zh-XC', 'ar-XB']) {
    lang(code); const P = huge(), s = screen(); drawScreen(P, s); const R = P.rec.snapshot(), cards = R.rects.filter(r => r.kind === 'card'), legend = R.prompts.at(-1);
    assert.deepEqual(rules(R), [], code); assert.ok(cards.length && cards.every(r => r.y + r.h <= legend.y), `${code}: the cards clear of the legend`);
    const titles = R.texts.filter(t => t.scale === 1 && t.y >= cards[0].y && t.y < cards[0].y + 30).map(t => t.s);
    if (code === 'en') assert.deepEqual(titles, ['MAYHEM', 'ARCADE HIGH', 'SCORES', 'UNIQUE STUNT', 'JUMPS'], 'English: two lines, room for them');
    else assert.deepEqual([...titles].sort(), ['ARCADE HIGH', 'MAYHEM', 'UNIQUE STUNT'], `${code}: cut at a word, no room for a line more`);
  }
  lang('en');
});

/** the rules but the glyphs' (this pen's bindings have no buttons) */
const rules = R => auditRecord(R).filter(b => !/unresolved/.test(b));

test('a pixel-font letter in a button where the lines are taller: lifted by the drop, a pill as tall as the line', () => {
  lang('en'); assert.equal(lineDrop(1), 0, 'English: where it always was');
  for (const code of ['zh-XC', 'ar-XB']) { lang(code); assert.equal(lineDrop(1), (lineTall(1) - 7) >> 1); assert.ok(lineDrop(1) > 0, code); }
  lang('en');
});

test('right to left: a prompt\'s part with no letters of its own is turned, its brackets too: ( ✚ ), never ) ✚ )', () => {
  const B = { codes: () => ['Pad12'] }, I = { lastDevice: 'keyboard' }, g = E.mkCanvas(200, 20).getContext('2d'), text = E.font.text, seen = [];
  E.font.text = function (gg, t, ...a) { seen.push(String(t)); return text.call(this, gg, t, ...a); };
  try {
    lang('ar-XB'); drawPrompt(g, '({onFoot:phone})', 10, 4, B, I); assert.deepEqual(seen, ['(', ')'], 'drawn from the left: the closing bracket mirrored, then the opening one');
    seen.length = 0; drawPrompt(g, '[12/30]', 10, 4, B, I); assert.deepEqual(seen, ['[12/30]'], 'a number kept whole, its brackets turned with the run');
    seen.length = 0; lang('en'); drawPrompt(g, '({onFoot:phone})', 10, 4, B, I); assert.deepEqual(seen, ['(', ')'], 'English as ever');
  } finally { E.font.text = text; lang('en'); }
});

test('tabs too long for the room at HUD size Huge: the longest cut, the bumpers inside the safe area; English untouched', () => {
  const long = [{ id: 'a', label: 'CONTROLS' }, { id: 'b', label: 'DISPLAY' }, { id: 'c', label: 'AUDIO' }, { id: 'd', label: 'GAMEPLAY AND MORE' }, { id: 'e', label: 'ACCESSIBILITY OPTIONS' }];
  for (const code of ['ar-XB', 'zh-XC']) {
    lang(code); const P = huge(), tabs = new Tabs({ tabs: long }); tabs.draw(P, 160, 40);
    const R = P.rec.snapshot(); assert.deepEqual(rules(R), [], code);
    assert.deepEqual(R.tabs.map(t => t.label), long.map(t => L.str(t.label)), 'the record keeps each tab\'s whole words');
  }
  lang('en'); const P = pen(), tabs = new Tabs({ tabs: long.slice(0, 3) }); tabs.draw(P, 240, 40);
  assert.deepEqual(P.rec.texts.map(t => t.s), ['CONTROLS', 'DISPLAY', 'AUDIO'], 'a strip that fits: whole');
});

test('info the room can\'t hold (a job\'s brief at HUD size Huge, zh-XC): in pages, left and right turn them; English one page', () => {
  const brief = ['THE CHROME SAINTS KEEP PARKING ON NANA\'S LAWN.', 'SMASH EIGHT OF THEIR CARS IN PALM TERRACES WITH A BAT. TWO MINUTES.', '', '$2,500  LAWN GNOMES +15  CHROME SAINTS -5', 'PLAYS AS GUS PILCHARD'];
  const card = () => ({ id: 'job', title: 'LAWN ORDER', w: 320, info: brief, list: new List({ items: [{ label: 'START' }, { label: 'NOT NOW' }] }) });
  lang('en'); { const s = card(), P = huge(); drawScreen(P, s); assert.equal(s.infoPages, 1); assert.deepEqual(rules(P.rec.snapshot()), []); }
  lang('zh-XC');
  const s = card(), P = huge(); drawScreen(P, s); const R = P.rec.snapshot();
  assert.ok(s.infoPages > 1, 'in pages: ' + s.infoPages); assert.deepEqual(rules(R), [], 'each page inside the panel, the row and the focus inside the safe area');
  assert.ok(R.prompts.some(q => q.s.startsWith('{menu:left}{menu:right}')), 'the legend says left and right turn them');
  const all = []; for (let k = 0; k < s.infoPages; k++) { s.infoPage = k; const pg = measureScreen(huge(), s).info; assert.ok(pg[0] !== '' && pg.at(-1) !== '', 'no page starts or ends with a blank line'); all.push(...pg); }
  assert.deepEqual(all.filter(l => l !== '').join(' '), measureScreen(pen(), { ...card(), info: brief }).info.filter(l => l !== '').join(' '), 'every line on one page or another, none twice');
  const taps = new Set(['right']), app = { game: { input: {}, headless: true }, bindings: { setContext() {}, tap: k => taps.has(k) } };
  const U = new Screens({ app, layer: { poll: () => still, reset() {} } }); U.open(s); s.infoPage = 0;
  assert.equal(U.update(1 / 60), 'move'); assert.equal(s.infoPage, 1, 'right: the next page');
  lang('en');
});

test('the field guide: a topic too long for the panel in pages of its own, counted through the guide; English a topic a page', () => {
  const topics = [{ title: 'THE BASICS', lines: ['YOU ARE NEW IN TOWN. WALK, RUN, DRIVE, AND TAKE WHAT YOU LIKE FROM THE STREETS.', 'PRESS THE PHONE BUTTON TO CALL A CAB, READ YOUR TEXTS AND FIND A JOB.', 'THE MAP SHOWS WHERE THE JOBS, SHOPS AND SAFEHOUSES ARE.'] }, { title: 'COPS', lines: ['STARS MEAN COPS.'] }];
  const app = { ui: { screens: { open: x => x } } }, page = () => guideScreen(app, { topics }).list.items[0].act();
  lang('en'); { const scr = page(), P = huge(); scr.draw(P, null, true); assert.deepEqual(scr.paging(), [0, 2]); assert.deepEqual(rules(P.rec.snapshot()), []); }
  lang('zh-XC');
  const scr = page(), P = huge(); scr.draw(P, null, true);
  const [, n] = scr.paging(); assert.ok(n > 2, 'more pages than topics: ' + n); assert.deepEqual(rules(P.rec.snapshot()), []);
  const at = w => (P.rec.texts.find(t => t.s.startsWith(w)) || {}).y;
  assert.equal(at('PRESS THE PHONE') - at('WHAT YOU LIKE'), 2 * lineStep(1), 'two paragraphs that fit together, a blank line between them');
  assert.equal(at('THE MAP SHOWS'), undefined, 'the third, which would not fit with them, on the next page');
  for (let k = 1; k < n; k++) { assert.equal(scr.update(nav('right'), still), 'move'); const Q = huge(); scr.draw(Q, null, true); assert.deepEqual(scr.paging(), [k, n]); assert.deepEqual(rules(Q.rec.snapshot()), [], 'page ' + (k + 1)); }
  scr.update(nav('right'), still); assert.deepEqual(scr.paging(), [0, n], 'round to the first');
  scr.update(nav('left'), still); assert.deepEqual(scr.paging(), [n - 1, n], 'left from the first: the last topic\'s last page');
  lang('en');
});

test('the test languages\' own rules (LNG-5): en-XA\'s brackets across a wrapped line\'s rows, a cut the kit made, a paged paragraph; zh-XC\'s ? and U+FFFD', () => {
  const t = (s, n, o = {}) => ({ s, x: 0, y: n * 10, w: 60, h: 9, scale: 1, font: 'normal', n, ...o }), R = (texts, prompts = []) => ({ texts, prompts });
  const key = s => s === 'ENTER';
  assert.deepEqual(auditBrackets(R([t('[Stáy óñ my wíñg ······]', 0), t('[Stáy óñ', 1), t('my wíñg', 2), t('······]', 3), t('12:30', 4), t('ENTER', 5), t('[[X] bóñús ···]', 6)], [{ s: '{menu:confirm} [SÉLÉÇT ···]', n: 7 }]), key), [], 'whole lines, a line wrapped over three rows, a number alone, a key\'s name, a line with brackets of its own, a prompt\'s words');
  assert.match(auditBrackets(R([t('SCORE', 0)])).join('\n'), /"SCORE": not a line/, 'plain text: a line missing');
  assert.match(auditBrackets(R([t('[Stáy óñ my wí', 0), t('[ÓK ·]', 1)])).join('\n'), /"\[Stáy óñ my wí": a line cut/, 'a [ never closed before the next line starts');
  assert.match(auditBrackets(R([t('[Stáy óñ my wí', 0)])).join('\n'), /a line cut/, 'or by the frame\'s end');
  assert.match(auditBrackets(R([t('wíñg ···]', 0)])).join('\n'), /"wíñg ···\]": a line's end without its \[/, 'a line whose start was cut');
  assert.deepEqual(auditBrackets(R([t('[Stáy óñ my wí', 0, { cut: true }), t('[ÓK ·]', 1)])), [], 'a cut the kit made (cutTo) at its box\'s edge: the screen\'s rule');
  assert.deepEqual(auditBrackets(R([t('my wíñg ···]', 0, { before: true }), t('[ÓK ·]', 1), t('[Stáy óñ', 2, { after: true })])), [], 'a paragraph paged over two pages, each row saying so');
  assert.deepEqual(auditMarks(R([t('的一是？', 0), t('WHO GOES THERE?', 1), t('$12', 2)])), [], 'zh-XC\'s own ？, and English as it is (Latin: en-XA\'s and --latin\'s to find)');
  assert.match(auditMarks(R([t('的一是?', 0)])).join('\n'), /a \? the English lacks/);
  assert.match(auditMarks(R([t('???', 0)])).join('\n'), /a \? the English lacks/, 'what a font without a fallback leaves of a word');
  assert.match(auditMarks(R([t('的�是', 0)])).join('\n'), /U\+FFFD/);
});

test('the pen records a text the kit cut to its box (cutTo) as cut, and a paged paragraph\'s rows as their page leaves them', () => {
  lang('en-XA');
  const P = pen(), s = L.str(L.line('ui.menu.act.switch')), c = cutTo(q => P.width(q), s, P.width(s) - 12);
  assert.ok(c.length < s.length && c.startsWith('['), 'cut: ' + c);
  P.text(c, 40, 40); P.text(s, 40, 60); P.text('[Stáy', 40, 80, undefined, { after: true }); P.text('óñ ··]', 40, 90, undefined, { before: true });
  const R = P.rec.snapshot();
  assert.deepEqual(R.texts.map(q => [q.cut, q.before, q.after]), [[true, undefined, undefined], [undefined, undefined, undefined], [undefined, undefined, true], [undefined, true, undefined]]);
  assert.deepEqual(auditBrackets(R), [], 'the rule lets them be');
  lang('en');
});

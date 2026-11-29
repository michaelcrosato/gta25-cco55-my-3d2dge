// The attract mode's cards (PLAN.md 8.20), shown between the reels over the city held still and dimmed: the title card;
// HOW TO PLAY, a DualSense drawn by code with each button's job beside it in PlayStation glyphs (read from the player's
// bindings: a rebind shows); LOWTOWN'S MOST WANTED, the local records (the save slots by completion, then cash),
// topped up with the city's own legends. Presentation only.
import { E, UI, TUNE, drawGlyph, glyphWidth, actionLabel, lines, str, up, fit, lineKey, lineMore, lineTall, lineStep, cutTo, flipX } from '../../motor/index.js';
import { drawLogo } from '../scenes/title.js';
import { GAME } from '../../about.js';
import LINES from './attract-cards.lines.json' with { type: 'json' };
const T = lines(LINES, 'attract.card');   // (its words: attract-cards.lines.json, U6)

const LEGENDS = [[T('legend.sal'), 87, 412000], [T('legend.duchess'), 71, 268500], [T('legend.noodles'), 54, 97200], [T('legend.lefty'), 33, 41800], [T('legend.static'), 12, 9900]];
// each row: its buttons, and what they do on foot and at the wheel (the bindings' first action on each), or its own words
const LEFT = [{ codes: ['Pad6'] }, { codes: ['Pad4'] }, { codes: ['Pad12'] }, { codes: ['Pad14', 'Pad15'], text: T('weapon') }, { codes: ['Pad13'] }, { codes: ['Pad10'] },
  { codes: ['LS'], text: T('move') }, { codes: ['Pad8'] }];
const RIGHT = [{ codes: ['Pad7'] }, { codes: ['Pad5'] }, { codes: ['Pad3'] }, { codes: ['Pad1'] }, { codes: ['Pad2'] }, { codes: ['Pad0'] }, { codes: ['Pad11'] },
  { codes: ['RS'], text: B => T(B.stickCamera ? 'camera' : 'aim') }, { codes: ['Pad9'] }, { codes: ['Pad17'] }];   // (the scheme's: D49)
// (the card's shorter words for some actions, by the action's id)
const SHORT = Object.fromEntries(['interact', 'wheel', 'throttle', 'brake', 'switch', 'view', 'photo'].map(a => [a, T('short.' + a)]));

// what a pad code does in a context: the first action bound to it there, a tap or a release (its label), or ''
function job(B, ctx, code) {
  const map = B.map[ctx] || {};
  for (const action of Object.keys(map)) if (B.codes(action, ctx).some(c => c === code || c === code + '^')) return SHORT[action] || actionLabel(action);
  return '';
}
// a row's words: its own, or its buttons' jobs on foot and at the wheel (each job once, one per button: a / b), the two
// side by side where they differ
const once = l => l.filter((x, i) => x && l.findIndex(y => lineKey(y) === lineKey(x)) === i);
const either = l => l.reduce((a, b) => (a ? T('or', { a, b }) : b), '');
function label(B, row) {
  if (row.text) return typeof row.text === 'function' ? row.text(B) : row.text;
  const a = either(once(row.codes.map(c => job(B, 'onFoot', c)))), b = either(once(row.codes.map(c => job(B, 'vehicle', c))));
  return !b || lineKey(a) === lineKey(b) ? a || b : !a ? b : T('both', { foot: a, car: b });
}
// the controller: body, grips, touchpad, d-pad, the four face buttons, the sticks, the shoulders
function drawPad(g, cx, cy) {
  const body = '#2c2840', edge = '#6c6490', dark = '#16141f';
  E.px.disc(g, cx - 52, cy + 24, 21, edge); E.px.disc(g, cx + 52, cy + 24, 21, edge); E.px.disc(g, cx - 52, cy + 24, 20, body); E.px.disc(g, cx + 52, cy + 24, 20, body);
  E.px.rect(g, cx - 72, cy - 28, 144, 50, edge); E.px.rect(g, cx - 71, cy - 27, 142, 48, body);
  E.px.rect(g, cx - 68, cy - 36, 28, 7, edge); E.px.rect(g, cx + 40, cy - 36, 28, 7, edge);   // (L1, R1)
  E.px.rect(g, cx - 22, cy - 24, 44, 20, dark); E.px.rect(g, cx - 21, cy - 23, 42, 18, '#221e32');   // (the touchpad)
  for (const [x, y, w, h] of [[-52, -16, 5, 15], [-57, -11, 15, 5]]) E.px.rect(g, cx + x, cy + y, w, h, edge);   // (the d-pad)
  for (const [n, x, y] of [[3, 48, -22], [1, 59, -11], [0, 48, 0], [2, 37, -11]]) drawGlyph(g, 'Pad' + n, cx + x - 4, cy + y - 4);
  for (const x of [-26, 26]) { E.px.disc(g, cx + x, cy + 12, 8, dark); E.px.disc(g, cx + x, cy + 12, 6, '#3a3550'); }
}
// HOW TO PLAY: the pad in the middle, its left buttons' rows at its left and its right ones' at its right, the rows the
// font's lines apart (U6 P7) and kept between the title and the safe area's foot; slid across where one side is
// longer than its room and the other has room to spare. Where even that leaves the safe area (a 320 x 180 HUD size, a
// language's longer words), the rows in two columns across the screen without the pad, its left buttons' first (in a
// right-to-left language at the right), a label cut to its column where still too wide; and where the rows can't all
// stand between the title and the foot, in pages that the card turns through as it shows. o.press: the line PRESS ANY
// BUTTON takes over the card ([x0, y0, x1, y1]), which the columns' rows leave clear; o.t: the card's time
function howTo(P, app, o = {}) {
  const g = P.g, B = app.bindings, cx = Math.round(P.W / 2), top = P.safe[1] + 6, [sx0, , sx1, sy1] = P.safe, m = lineMore(1), lt = lineTall(1);
  P.title(T('howto'), cx, top, { scale: 2, colors: ['#ffe066', '#ff7a2a'], align: 'center' });
  const word = row => str(label(B, row)), gw = row => row.codes.reduce((w, c) => w + glyphWidth(c, 'playstation') + 1, 0);
  const glyphs = (row, x, y) => { for (const c of row.codes) x += drawGlyph(g, c, x, y - 1 + (m >> 1), 'playstation') + 1; return x; };
  // the pad and its rows either side, if they fit
  const cy = Math.round(P.H / 2) + 4, y0 = cy - 52 - 3 * m, step = Math.min(12 + m, Math.floor((sy1 - lt - y0) / (RIGHT.length - 1))), foot = cy + 58 + m;
  const left = Math.min(...LEFT.map(r => cx - 80 - P.width(word(r)) - 5 - gw(r))), right = Math.max(...RIGHT.map(r => cx + 80 + gw(r) + 4 + P.width(word(r))));
  if (step > lt && right - left <= sx1 - sx0 && y0 >= top + lineTall(2) + 2 && foot + lt <= sy1) {
    const dx = left < sx0 ? sx0 - left : right > sx1 ? sx1 - right : 0, px = cx + dx;   // (slid across: the side that needs it)
    drawPad(g, px, cy);
    LEFT.forEach((row, i) => { const y = y0 + i * step, t = word(row), x = px - 80; glyphs(row, x - P.width(t) - 5 - gw(row), y); P.text(t, x, y, UI.ink, { align: 'right' }); });
    RIGHT.forEach((row, i) => { const y = y0 + i * step; P.text(word(row), glyphs(row, px + 80, y) + 4, y, UI.ink); });
    P.text(T('foot_wheel'), px, foot, UI.dim, { align: 'center' });
    return;
  }
  // the rows in two columns, in pages where they need them
  // (the rows 12 apart and the more a line needs, closer where that lets them all stand on one page, never closer than a
  // line is tall)
  const fy = sy1 - lt, ry0 = top + lineStep(2) + 6, ry1 = fy - 4, band = o.press || null;
  const at = st => { const out = []; for (let y = ry0; y + lt <= ry1; y += st) { if (band && y + lt + 1 > band[1] && y - 1 < band[3]) { y = band[3] + 2 - st; continue; } out.push(y); } return out; };   // (PRESS ANY BUTTON's line kept clear)
  let slots = at(12 + m); for (let st = 11 + m; st > lt && slots.length < RIGHT.length; st--) { const q = at(st); if (q.length >= RIGHT.length) slots = q; }
  const n = Math.max(1, slots.length), pages = Math.ceil(RIGHT.length / n), per = Math.ceil(RIGHT.length / pages), page = Math.floor((o.t || 0) / (TUNE.attractCard / pages)) % pages;
  const colW = Math.floor((sx1 - sx0) / 2), all = [sx0, sx1];
  [LEFT, RIGHT].forEach((list, c) => {
    const x0 = flipX(sx0 + c * colW, all, colW), col = [x0, x0 + colW];
    list.slice(page * per, page * per + per).forEach((row, i) => {
      const y = slots[i], w = gw(row), t = cutTo(q => P.width(q), word(row), colW - w - 10);
      glyphs(row, flipX(x0, col, w), y); P.text(t, x0 + w + 4, y, UI.ink, { box: col });
    });
  });
  if (pages > 1) P.pages(page, pages, sx1, top + 4, all);
  P.text(T('foot_wheel'), cx, fy, UI.dim, { align: 'center' });
}
function mostWanted(P, records) {
  const cx = Math.round(P.W / 2), top = P.safe[1] + 6;
  P.title(T('wanted'), cx, top, { scale: 2, colors: ['#ff5a4a', '#d0306a'], align: 'center' });
  const rows = [...records.map(r => [r.name, r.completion, r.cash, true]), ...LEGENDS.map(l => [...l, false])].sort((a, b) => b[1] - a[1] || b[2] - a[2]).slice(0, 6);
  // (the table's lines the font's apart, and in a right-to-left language mirrored: the place at the right: U6 P7)
  // (the rows 15 apart and the more a line needs, closer where the safe area's foot would cut the last off, a HUD size
  // Huge in a language whose lines are taller: never closer than a line is tall)
  const m = lineMore(1), w = Math.min(P.W - 2 * P.safe[0], 300), x0 = cx - w / 2, y0 = top + 34 + lineMore(2), box = [x0, x0 + w];
  const step = Math.max(lineTall(1), Math.min(15 + m, Math.floor((P.safe[3] - lineTall(1) - (y0 + 16 + m)) / Math.max(1, rows.length - 1))));
  P.text(T('name_head'), x0 + 22, y0, UI.dim, { box }); P.text(T('done_head'), x0 + w - 86, y0, UI.dim, { align: 'right', box }); P.text(T('cash_head'), x0 + w, y0, UI.dim, { align: 'right', box });
  rows.forEach(([name, pct, cash, mine], i) => {
    const y = y0 + 16 + m + i * step, c = mine ? UI.accent : UI.ink;
    P.text(String(i + 1), x0, y, i === 0 ? '#ffe066' : UI.dim, { box });
    P.text(fit(up(name), 18), x0 + 22, y, c, { box }); P.text(T('pct', { pct: String(Math.round(pct)) }), x0 + w - 86, y, c, { align: 'right', box }); P.text(T('cash', { cash: Math.round(cash) }), x0 + w, y, c, { align: 'right', box });   // (a name in capitals, 18 letters at most)
  });
}
/** a card over the dimmed city: id 'title' | 'howto' | 'wanted'; o: { app, records: [{ name, completion, cash }], press, t } */
export function drawCard(P, id, o) {
  P.fill(0, 0, P.W, P.H, '#05030c', .86);
  if (id === 'title') { const Lg = drawLogo(P, Math.round(P.H * .2)); P.text(T('tagline'), P.W / 2, Lg.menu + 10, UI.ink, { align: 'center' }); P.text(GAME.id, P.W / 2, Lg.menu + 24 + lineMore(1), UI.mute, { align: 'center' }); }
  else if (id === 'howto') howTo(P, o.app, o);
  else if (id === 'wanted') mostWanted(P, o.records || []);
}

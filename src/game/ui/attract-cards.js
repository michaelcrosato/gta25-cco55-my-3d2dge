// The attract mode's cards (PLAN.md 8.20), shown between the reels over the city held still and dimmed: the title card;
// HOW TO PLAY, a DualSense drawn by code with each button's job beside it in PlayStation glyphs (read from the player's
// bindings: a rebind shows); LOWTOWN'S MOST WANTED, the local records (the save slots by completion, then cash),
// topped up with the city's own legends. Presentation only.
import { E, UI, drawGlyph, glyphWidth, actionLabel, lines, up, fit, lineKey } from '../../motor/index.js';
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
function howTo(P, app) {
  const g = P.g, B = app.bindings, cx = Math.round(P.W / 2), top = P.safe[1] + 6;
  P.title(T('howto'), cx, top, { scale: 2, colors: ['#ffe066', '#ff7a2a'], align: 'center' });
  const cy = Math.round(P.H / 2) + 4; drawPad(g, cx, cy);
  const rows = (list, x, align) => list.forEach((row, i) => {
    const y = cy - 52 + i * 12, text = label(B, row), gw = row.codes.reduce((w, c) => w + glyphWidth(c, 'playstation') + 1, 0);
    let gx = align === 'right' ? x - P.width(text) - 5 - gw : x;
    for (const c of row.codes) gx += drawGlyph(g, c, gx, y - 1, 'playstation') + 1;
    P.text(text, align === 'right' ? x : gx + 4, y, UI.ink, align === 'right' ? { align: 'right' } : {});
  });
  rows(LEFT, cx - 80, 'right'); rows(RIGHT, cx + 80, 'left');
  P.text(T('foot_wheel'), cx, cy + 58, UI.dim, { align: 'center' });
}
function mostWanted(P, records) {
  const cx = Math.round(P.W / 2), top = P.safe[1] + 6;
  P.title(T('wanted'), cx, top, { scale: 2, colors: ['#ff5a4a', '#d0306a'], align: 'center' });
  const rows = [...records.map(r => [r.name, r.completion, r.cash, true]), ...LEGENDS.map(l => [...l, false])].sort((a, b) => b[1] - a[1] || b[2] - a[2]).slice(0, 6);
  const w = Math.min(P.W - 2 * P.safe[0], 300), x0 = cx - w / 2, y0 = top + 34;
  P.text(T('name_head'), x0 + 22, y0, UI.dim); P.text(T('done_head'), x0 + w - 86, y0, UI.dim, { align: 'right' }); P.text(T('cash_head'), x0 + w, y0, UI.dim, { align: 'right' });
  rows.forEach(([name, pct, cash, mine], i) => {
    const y = y0 + 16 + i * 15, c = mine ? UI.accent : UI.ink;
    P.text(String(i + 1), x0, y, i === 0 ? '#ffe066' : UI.dim);
    P.text(fit(up(name), 18), x0 + 22, y, c); P.text(T('pct', { pct: String(Math.round(pct)) }), x0 + w - 86, y, c, { align: 'right' }); P.text(T('cash', { cash: Math.round(cash) }), x0 + w, y, c, { align: 'right' });   // (a name in capitals, 18 letters at most)
  });
}
/** a card over the dimmed city: id 'title' | 'howto' | 'wanted'; o: { app, records: [{ name, completion, cash }] } */
export function drawCard(P, id, o) {
  P.fill(0, 0, P.W, P.H, '#05030c', .86);
  if (id === 'title') { const Lg = drawLogo(P, Math.round(P.H * .2)); P.text(T('tagline'), P.W / 2, Lg.menu + 10, UI.ink, { align: 'center' }); P.text(GAME.id, P.W / 2, Lg.menu + 24, UI.mute, { align: 'center' }); }
  else if (id === 'howto') howTo(P, o.app);
  else if (id === 'wanted') mostWanted(P, o.records || []);
}

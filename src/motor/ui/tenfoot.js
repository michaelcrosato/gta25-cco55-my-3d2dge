// The 10-foot kit (PLAN.md 8.18): what every menu and card is drawn with on the UI layer, so they all read from a sofa
// and obey the same rules. A Pen draws (and records, for the audit) text in the 5 x 7 font at scale 1 or more, prompts
// in the player's own glyphs, panels, the focus frame (2 px, pulsing, lifted a pixel) and a screen's button legend.
// The widgets take a step's navigation (menu context: up/down/left/right, ✕ confirm, ○ back, L1/R1 tabs, △ secondary,
// □ tertiary, Options close) and the mouse (hover focuses, a click confirms, the wheel scrolls), and say what sound
// each did ('move', 'confirm', 'back', 'error'):
//   - List: six rows a page at most (a page count when there are more); a row is an action ({ label, act, right, sub,
//     prompt (a glyph-token string shown at its right), help (the screen's tip while focused), disabled }), a toggle ({ kind: 'toggle', get, set }), a slider ({ kind: 'slider', get, set, min, max, step }), a
//     choice ({ kind: 'choice', get, set, options: [[value, label]] }) or a line of information ({ kind: 'info' });
//   - Tabs: L1/R1 (Q/E) between them, the mouse on their labels;
//   - Cards: big cards in a grid, six a page at most (stats, save slots).
// Laid out by the font (text/measure.js, U6 P7): a row, a tab and a card as tall as their text needs at the font's own
// line height, never less than they always were; and in a right-to-left language mirrored: a row's label at its right
// and its value at its left, the tabs and the cards from the right, a slider filling from the right.
import { E } from '../engine.js';
import { str, up, lines } from '../text/lines.js';
import { lineMore, lineTall, lineStep, rtl, cutTo, markCut, wasCut } from '../text/measure.js';
import { wrapBy } from '../text/wrap.js';
import { drawPrompt, promptWidth, parsePrompt, deviceOf } from '../input/prompts.js';
import LINES from './tenfoot.lines.json' with { type: 'json' };

const T = lines(LINES, 'ui');   // (its words: tenfoot.lines.json, U6)

/** the kit's colours */
export const UI = {
  ink: '#f0ecff', dim: '#c8c0e8', mute: '#8a84a8', off: '#6a6488', accent: '#ffe066', cyan: '#5af0ff', pink: '#ff5ac8',
  green: '#7aff8a', red: '#ff5a4a', panel: ['#1c1a34', '#0e0c1c'], line: '#3a3460', shade: 'rgba(5,3,12,.62)', outline: '#05030c',
};
/** a row's height in UI pixels (in English: rowH() is the font's); the most rows or cards a page shows */
export const ROW = 18, PAGE = 6;
/** a row's height: ROW, and taller by what the language's line needs beyond the 5 x 7 font's */
export const rowH = () => ROW + lineMore(1);
/** what a card needs beyond its English height: its title's and its sub's lines, its value's at scale 2 */
export const cardMore = () => 2 * lineMore(1) + lineMore(2);
/** x as the player's language reads it in a box [x0, x1]: mirrored in a right-to-left one (w: a span's width from x) */
export const flipX = (x, box, w = 0) => (box && rtl() ? box[0] + box[1] - x - w : x);
const FLIP = { right: undefined, left: 'right', undefined: 'right', center: 'center' };

// text as the pixel font draws it, kept by its words and look: the font fills a rectangle a run of each glyph, six times
// over with the outline (a line of the HUD, hundreds of calls a frame), so a text is drawn once into an image of its own
// and put in place with one blit, pixel for pixel (both at whole pixels); the 256 used last are kept
const TEXTS = new Map(), TEXTS_MAX = 256;
function textImage(s, color, o) {
  const key = [s, color, o.outline, o.shadow, o.scale, o.align, o.wrap].join('\u0001');
  let t = TEXTS.get(key);
  if (t) { TEXTS.delete(key); TEXTS.set(key, t); return t; }   // (most recently used last)
  const sc = Math.max(1, Math.round(o.scale || 1)), lines = o.wrap ? E.font.wrap(s, o.wrap, { scale: sc }) : String(s).split('\n');
  const w = Math.max(0, ...lines.map(l => E.font.width(l, { scale: sc }))), h = E.font.height(lines.length, { scale: sc }), pad = 1 + sc;   // (the outline a pixel, the shadow a scaled one)
  const ax = pad + (o.align === 'center' ? Math.round(w / 2) : o.align === 'right' ? w : 0), cv = E.mkCanvas(w + 2 * pad + 1, h + 2 * pad + 1), g = cv.getContext('2d');
  const r = E.font.text(g, s, ax, pad, color, o);
  t = { cv, ax, ay: pad, r };
  TEXTS.set(key, t); if (TEXTS.size > TEXTS_MAX) TEXTS.delete(TEXTS.keys().next().value);
  return t;
}

/** draws on the UI layer, recording what it draws: pen = new Pen(layer, bindings, input) each frame */
export class Pen {
  constructor(layer, bindings, input) { this.L = layer; this.g = layer.g; this.rec = layer.rec; this.B = bindings; this.input = input; this.t = layer.t; }
  get W() { return this.L.W; }
  get H() { return this.L.H; }
  get safe() { return this.L.safe; }
  /** a right-to-left language: what is laid in a box ({ box }) is mirrored in it */
  get rtl() { return rtl(); }
  /** text at (x, y) (its top left; align 'center' or 'right' moves it); o: { scale, align, wrap, outline, shadow, plate
   *  (a dark plate behind it: true, or its colour), box ([x0, x1]: the box it is laid in, x as English reads it; in a
   *  right-to-left language mirrored in it, and its alignment with it: a label at the box's left starts at its right),
   *  before, after (a row of a line paged over two pages: the line began on the page before, goes on over the page) }.
   *  A text the kit cut to its box (cutTo) is recorded as cut; before and after as given (the audit's en-XA rule) */
  text(s, x, y, color = UI.ink, o = {}) {
    s = str(s);   // (a Line in the player's language: U6)
    const flip = !!o.box && this.rtl, align = flip ? FLIP[o.align] : o.align, pad = o.box ? x - o.box[0] : 0; if (flip) x = o.box[0] + o.box[1] - x;
    const scale = o.scale || 1, t = textImage(String(s), color, { outline: o.outline === undefined ? UI.outline : o.outline, shadow: o.shadow, scale, align, wrap: o.wrap }), r = t.r;
    const w = r ? r.w : E.font.width(String(s), { scale }), h = r ? r.h : 7 * scale, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    if (o.plate) { this.g.fillStyle = o.plate === true ? 'rgba(5,3,12,.55)' : o.plate; this.g.fillRect(Math.round(x0) - 3, Math.round(y) - 2, Math.round(w) + 6, Math.round(h) + 4); }
    this.g.drawImage(t.cv, Math.round(x) - t.ax, Math.round(y) - t.ay);
    const at = o.box && (!o.align || o.align === 'left') ? { box: o.box, start: pad } : null, cut = wasCut(s), more = cut || o.before || o.after;
    this.rec.text(String(s), Math.round(x0), y, w, h, scale, 'normal', more ? { ...at, ...(cut && { cut }), ...(o.before && { before: true }), ...(o.after && { after: true }) } : at);
    return { w, h };
  }
  width(s, scale = 1) { return E.font.width(str(s), { scale }); }
  /** big logo letters (E.font.title) */
  title(s, x, y, o = {}) { s = str(s); E.font.title(this.g, s, x, y, o); const sc = o.scale || 2, w = E.font.width(s, { scale: sc }); this.rec.text(s, Math.round(o.align === 'center' ? x - w / 2 : x), y, w, 7 * sc + lineMore(sc), sc, 'title'); }
  /** a prompt with glyph tokens ("{menu:confirm} SELECT"): the player's own buttons (in a right-to-left language from
   *  the right, each kept by its words); o: { align, color, box (as text's) } */
  prompt(s, x, y, o = {}) {
    s = str(s);
    const flip = !!o.box && this.rtl, align = flip ? FLIP[o.align] : o.align; if (flip) x = o.box[0] + o.box[1] - x;
    const w = drawPrompt(this.g, s, x, y, this.B, this.input, { align, color: o.color || UI.dim, shadow: o.shadow });
    const { device } = deviceOf(this.input), parts = parsePrompt(s, this.B, device), bad = parts.filter(p => p.text === '?').length;
    this.rec.prompt(s, Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x), y - 2, w, promptH(), bad);
    return w;
  }
  promptWidth(s) { return promptWidth(str(s), this.B, this.input); }
  /** a prompt with a hold ring before it (after it, at its right, in a right-to-left language): how far a held button
   *  has got (t, 0..1), filling clockwise from the top */
  holdPrompt(s, x, y, t, o = {}) {
    const w = this.promptWidth(s), x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x, cx = Math.round(this.rtl ? x0 + w + 10 : x0 - 10), cy = y + 3 + (lineMore(1) >> 1), g = this.g, f = Math.max(0, Math.min(1, t));
    g.save(); g.lineWidth = 2; g.strokeStyle = UI.line; g.beginPath(); g.arc(cx, cy, 6, 0, Math.PI * 2); g.stroke();
    if (f > 0) { g.strokeStyle = o.color || UI.accent; g.beginPath(); g.arc(cx, cy, 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); g.stroke(); }
    g.restore(); g._c = null; this.rec.rect('ring', cx - 7, cy - 7, 14, 14);
    return this.prompt(s, x, y, o);
  }
  /** a window: the kit's gradient, a border and a shadow */
  panel(x, y, w, h, o = {}) { E.ui.box(this.g, Math.round(x), Math.round(y), Math.round(w), Math.round(h), { bg: o.bg || UI.panel, border: o.border, shadow: o.shadow }); this.rec.rect(o.kind || 'panel', x, y, w, h); }
  /** a filled rectangle (a bar, a swatch); box: as text's (mirrored in it in a right-to-left language) */
  fill(x, y, w, h, color, a = 1, box = null) { if (box && this.rtl) x = box[0] + box[1] - x - w; const g = this.g; g.globalAlpha = a; g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); g.globalAlpha = 1; g._c = null; }
  /** the whole screen dimmed (under a menu over the game) */
  shade(a = .62) { this.fill(0, 0, this.W, this.H, '#05030c', a); }
  /** the focus: a 2 px frame that pulses, round (x, y, w, h) already lifted a pixel by the caller */
  focus(x, y, w, h, color = UI.accent) {
    const g = this.g, a = .7 + .3 * Math.sin(this.t * 6);
    g.globalAlpha = a; g.strokeStyle = color; g.lineWidth = 2; g.strokeRect(Math.round(x) + 1, Math.round(y) + 1, Math.round(w) - 2, Math.round(h) - 2); g.globalAlpha = 1; g._c = null;
    this.rec.focused(x, y, w, h);
  }
  /** the button legend at the foot of a panel (centred); wider than w, on two lines (the first one a line above) */
  legend(s, cx, y, w = Infinity) {
    s = str(s); const o = { align: 'center', color: UI.dim };
    if (this.promptWidth(s) <= w) return this.prompt(s, cx, y, o);
    const [a, b] = splitLegend(this, s); this.prompt(a, cx, y - legendLine(), o); return this.prompt(b, cx, y, o);
  }
  /** "2/4": a list's page and its pages, at a panel's top right (box: the panel's [x0, x1]: its top left in a
   *  right-to-left language) */
  pages(page, pages, x, y, box = null) { if (pages > 1) this.text(pageCount(page, pages), x, y, UI.mute, { align: 'right', box }); }
  /** how wide pages() draws the count (0: one page, none drawn) */
  pagesWidth(page, pages) { return pages > 1 ? this.width(pageCount(page, pages)) : 0; }
}
/** s cut to w at its last whole word where the cut falls inside one and an earlier space leaves some, else cutTo's */
function cutWords(m, s, w) { const c = cutTo(m, s, w), sp = c.lastIndexOf(' '); return c.length < s.length && s[c.length] !== ' ' && sp > 0 ? markCut(c.slice(0, sp)) : c; }
/** "2/4" as a Line (ui.pages): a page and the pages, one run of numbers */
export const pageCount = (page, pages) => T('pages', { page: String(page + 1), pages: String(pages) });   // (a position, as text: not an amount)

/** a list of rows, six a page at most */
export class List {
  /** o: { id, items, per (≤ 6), color (the focus's), sel } */
  constructor(o = {}) { this.id = o.id || 'list'; this.items = o.items || []; this.per = Math.min(PAGE, o.per || PAGE); this.color = o.color || UI.accent; this.sel = Math.max(0, Math.min(this.items.length - 1, o.sel || 0)); this.rows = []; }
  get page() { return Math.floor(this.sel / this.per); }
  get pages() { return Math.max(1, Math.ceil(this.items.length / this.per)); }
  get current() { return this.items[this.sel] || null; }
  set(items) { this.items = items; this.sel = Math.max(0, Math.min(this.items.length - 1, this.sel)); return this; }
  /** a step's input: nav (taps), mouse ({ x, y, click, wheel }); returns the sound it made, or null */
  input(nav, mouse = {}) {
    const n = this.items.length; if (!n) return nav.confirm ? 'error' : null;
    let sound = null;
    const move = d => { const s0 = this.sel; this.sel = (this.sel + d + n) % n; if (this.sel !== s0) sound = 'move'; };
    if (nav.down) move(1); if (nav.up) move(-1);
    if (mouse.wheel) { const s0 = this.sel; this.sel = Math.max(0, Math.min(n - 1, this.sel + mouse.wheel)); if (s0 !== this.sel) sound = 'move'; }
    const hover = mouse.x !== null && mouse.x !== undefined ? this.rows.find(r => mouse.x >= r.x && mouse.x < r.x + r.w && mouse.y >= r.y && mouse.y < r.y + r.h) : null;
    if (hover && hover.i !== this.sel && mouse.moved) { this.sel = hover.i; sound = 'move'; }
    const it = this.items[this.sel];
    if (it && (nav.left || nav.right)) sound = this.adjust(it, (nav.right ? 1 : -1) * (it.kind === 'slider' && rtl() ? -1 : 1)) || sound;   // (a slider fills from the right in a right-to-left language)
    if (nav.confirm || (mouse.click && hover)) {
      if (mouse.click && hover) this.sel = hover.i;
      return this.activate(this.items[this.sel], mouse.click && hover ? { ...hover, mx: mouse.x } : null);
    }
    return sound;
  }
  /** left or right on a row: a slider's step, a choice's next, a toggle flipped */
  adjust(it, d) {
    if (it.disabled) return null;
    if (it.kind === 'slider') { const v = it.get(), st = it.step || .1, nv = Math.max(it.min ?? 0, Math.min(it.max ?? 1, Math.round((v + d * st) / st) * st)); if (nv === v) return 'error'; it.set(+nv.toFixed(4)); return 'move'; }
    if (it.kind === 'choice') { const o = it.options, i = o.findIndex(q => q[0] === it.get()); it.set(o[((i < 0 ? 0 : i) + d + o.length) % o.length][0]); return 'move'; }
    if (it.kind === 'toggle') { it.set(!it.get()); return 'move'; }
    return null;
  }
  /** ✕ (or a click) on a row */
  activate(it, at = null) {
    if (!it || it.kind === 'info') return null;
    if (it.disabled) return 'error';
    if (it.kind === 'toggle') { it.set(!it.get()); return 'confirm'; }
    if (it.kind === 'choice') return this.adjust(it, 1) && 'confirm';
    if (it.kind === 'slider') { if (at) { const f = (at.flip ? at.bx + at.bw - at.mx : at.mx - at.bx) / at.bw; if (f >= 0 && f <= 1) { const st = it.step || .1; it.set(+(Math.round(((it.min ?? 0) + f * ((it.max ?? 1) - (it.min ?? 0))) / st) * st).toFixed(4)); } } return 'confirm'; }
    if (it.act) { it.act(); return 'confirm'; }
    return null;
  }
  /** draw the page shown, rows of rowH() from (x, y), w wide (in a right-to-left language each row mirrored: its label
   *  at its right, its value at its left); returns the height used */
  draw(P, x, y, w, o = {}) {
    const page = this.page, shown = this.items.slice(page * this.per, page * this.per + this.per), RH = rowH(), box = [x, x + w];
    this.rows = [];
    shown.forEach((it, i) => {
      const k = page * this.per + i, on = k === this.sel, ry = y + i * RH - (on ? 1 : 0), col = it.disabled ? UI.off : on ? UI.ink : UI.dim;
      const row = { i: k, x, y: y + i * RH, w, h: RH };
      if (on && o.focus !== false) P.focus(x, ry - 1, w, RH, this.color);
      if (it.kind === 'info') { P.text(it.label, x + 8, ry + 5, it.color || UI.mute, { box }); if (it.right !== undefined) P.text(it.right, x + w - 8, ry + 5, UI.dim, { align: 'right', box }); this.rows.push(row); return; }
      P.text(it.label, x + 8, ry + 5, it.color && !it.disabled ? it.color : col, { box });
      const right = x + w - 8;
      if (it.kind === 'toggle') P.text(it.get() ? T('on') : T('off'), right, ry + 5, it.get() ? UI.green : UI.mute, { align: 'right', box });
      else if (it.kind === 'choice') { const op = it.options.find(q => q[0] === it.get()) || it.options[0], lab = T('choice', { choice: up(op ? op[1] : '') }); P.text(lab, right, ry + 5, on ? UI.accent : UI.dim, { align: 'right', box }); }
      else if (it.kind === 'slider') {
        const v = it.get(), lo = it.min ?? 0, hi = it.max ?? 1, f = (v - lo) / ((hi - lo) || 1), bw = 64, bx = right - bw - 30, by = ry + 6 + (lineMore(1) >> 1);   // (the bar by the middle of its words)
        P.fill(bx, by, bw, 5, UI.line, 1, box); P.fill(bx, by, Math.round(bw * f), 5, on ? UI.accent : UI.cyan, 1, box);
        P.text(it.format ? it.format(v) : T('percent', { n: Math.round(f * 100) }), right, ry + 5, UI.dim, { align: 'right', box });
        row.bx = flipX(bx, box, bw); row.bw = bw; if (P.rtl) row.flip = true;
      } else {
        let rw = 0;
        if (it.prompt) rw = P.prompt(it.prompt, right, ry + 5, { align: 'right', color: it.disabled ? UI.off : UI.accent, box }) + 12;   // (a binding: the button in the player's glyphs)
        else if (it.right !== undefined) { P.text(it.right, right, ry + 5, it.disabled ? UI.off : UI.accent, { align: 'right', box }); rw = P.width(it.right) + 12; }
        if (it.sub) P.text(it.sub, right - rw, ry + 5, UI.mute, { align: 'right', box });
      }
      this.rows.push(row);
    });
    P.rec.list(this.id, shown.length, page, this.pages, this.rows.map(r => ({ label: str(this.items[r.i].label), x: r.x, y: r.y, w: r.w, h: r.h })), o.focus !== false);
    return shown.length * RH;
  }
}

/** tabs along a screen's top: L1/R1 (Q/E), or a click on one */
export class Tabs {
  /** o: { tabs: [{ id, label }], i, color } */
  constructor(o = {}) { this.tabs = o.tabs || []; this.i = o.i || 0; this.color = o.color || UI.accent; this.boxes = []; }
  get current() { return this.tabs[this.i] || null; }
  input(nav, mouse = {}) {
    const n = this.tabs.length; if (!n) return null;
    if (nav.tabNext) { this.i = (this.i + 1) % n; return 'move'; }
    if (nav.tabPrev) { this.i = (this.i - 1 + n) % n; return 'move'; }
    if (mouse.click && mouse.x !== null) { const b = this.boxes.find(q => mouse.x >= q.x && mouse.x < q.x + q.w && mouse.y >= q.y && mouse.y < q.y + q.h); if (b && b.i !== this.i) { this.i = b.i; return 'move'; } }
    return null;
  }
  /** the labels in a row centred on cx at y, the bumpers' glyphs either side (in a right-to-left language the first tab
   *  at the right, and each bumper's glyph on the side its press goes to) */
  draw(P, cx, y) {
    // (the gap closes up, down to 8, where the strip and its L1 / R1 either side would leave the safe area: four tabs at
    // the HUD's biggest size, 320 x 180; and where even that leaves it, a language's longer words there, the longest
    // labels are cut at a whole letter to the one width that lets the strip fit, the shorter ones kept whole)
    const n = Math.max(1, this.tabs.length - 1), m = lineMore(1), back = P.rtl, pw = P.promptWidth ? P.promptWidth('{menu:tabPrev}') : 20;
    const room = P.safe ? P.safe[2] - P.safe[0] - 2 * (pw + 10) : Infinity;
    let labels = this.tabs.map(t => str(t.label)), ws = labels.map(l => P.width(l)), sum = ws.reduce((a, b) => a + b, 0);
    if (sum + 8 * n > room) { const cap = capWidth(ws, room - 8 * n); labels = labels.map((l, i) => (ws[i] > cap ? cutTo(t => P.width(t), l, cap) : l)); ws = labels.map(l => P.width(l)); sum = ws.reduce((a, b) => a + b, 0); }
    const gap = Math.max(8, Math.min(14, Math.floor((room - sum) / n))), total = sum + gap * (this.tabs.length - 1);
    let x = Math.round(cx - total / 2); this.boxes = [];
    const [sx0, , sx1] = P.safe || [-Infinity, 0, Infinity];   // (the bumpers inside the safe area, whatever the strip)
    P.prompt(back ? '{menu:tabNext}' : '{menu:tabPrev}', Math.max(sx0 + pw, x - 8), y, { align: 'right' });
    const order = this.tabs.map((t, i) => i); if (back) order.reverse();
    for (const i of order) {
      const on = i === this.i;
      if (on) { P.fill(x - 4, y - 3, ws[i] + 8, 13 + m, this.color, .22); P.fill(x - 4, y + 10 + m, ws[i] + 8, 2, this.color); }
      P.text(labels[i], x, y, on ? UI.ink : UI.mute);
      this.boxes.push({ i, x: x - 4, y: y - 3, w: ws[i] + 8, h: 15 + m }); x += ws[i] + gap;
    }
    P.prompt(back ? '{menu:tabPrev}' : '{menu:tabNext}', Math.min(sx1 - pw, x - gap + 8), y);
    this.boxes.sort((a, b) => a.i - b.i);   // (in the tabs' order: the record's, the mouse's)
    P.rec.tab(this.boxes.map(b => ({ label: str(this.tabs[b.i].label), x: b.x, y: b.y, w: b.w, h: b.h })));
  }
}

/** the one width the widest of these may keep so that they add up to room at most (the narrower ones whole) */
function capWidth(ws, room) {
  const sorted = [...ws].sort((a, b) => a - b); let left = room;
  for (let i = 0; i < sorted.length; i++) { const k = sorted.length - i; if (sorted[i] * k > left) return Math.max(1, Math.floor(left / k)); left -= sorted[i]; }
  return Infinity;
}

/** big cards in a grid, six a page at most: { title, value, sub, color, act, disabled } */
export class Cards {
  constructor(o = {}) { this.id = o.id || 'cards'; this.cards = o.cards || []; this.cols = o.cols || 3; this.per = Math.min(PAGE, o.per || PAGE); this.sel = 0; this.color = o.color || UI.accent; this.boxes = []; }
  get page() { return Math.floor(this.sel / this.per); }
  get pages() { return Math.max(1, Math.ceil(this.cards.length / this.per)); }
  get current() { return this.cards[this.sel] || null; }
  input(nav, mouse = {}) {
    const n = this.cards.length; if (!n) return null; let sound = null;
    const go = d => { const s0 = this.sel; this.sel = Math.max(0, Math.min(n - 1, this.sel + d)); if (s0 !== this.sel) sound = 'move'; }, r = rtl() ? -1 : 1;   // (right to left: the next card is to the left)
    if (nav.right) go(r); if (nav.left) go(-r); if (nav.down) go(this.cols); if (nav.up) go(-this.cols);
    if (mouse.wheel) go(mouse.wheel * this.cols);
    const hover = mouse.x !== null && mouse.x !== undefined ? this.boxes.find(b => mouse.x >= b.x && mouse.x < b.x + b.w && mouse.y >= b.y && mouse.y < b.y + b.h) : null;
    if (hover && hover.i !== this.sel && mouse.moved) { this.sel = hover.i; sound = 'move'; }
    if (nav.confirm || (mouse.click && hover)) { const c = this.cards[hover && mouse.click ? hover.i : this.sel]; if (!c || !c.act) return sound; if (c.disabled) return 'error'; c.act(); return 'confirm'; }
    return sound;
  }
  /** a card's width in a grid w wide */
  cardW(w) { return Math.floor((w - 8 * (this.cols - 1)) / this.cols); }
  /** what a card needs beyond its height (cardMore()'s) for a title on two lines: a line where a title on any page is
   *  wider than its card (at HUD size Huge, ARCADE HIGH SCORES on a 320 x 180 layer), else 0; every card as tall, on
   *  every page. this.wrap false (the screen has no room for a row of cards that tall: a language whose lines are
   *  taller at HUD size Huge): 0, such a title cut to its card at a whole letter instead */
  titleMore(P, w) { const cw = this.cardW(w); return this.wrap !== false && this.cards.some(c => P.width(c.title) > cw - 8) ? lineStep(1) : 0; }
  /** the page shown in a grid at (x, y), w wide, cards h tall in English (taller by cardMore() where the language's
   *  lines are, and by a line where a title takes two: titleMore(); in a right-to-left language the first card at the
   *  right) */
  draw(P, x, y, w, h = 52, live = true) {
    const page = this.page, shown = this.cards.slice(page * this.per, page * this.per + this.per), gap = 8, cw = this.cardW(w), m = lineMore(1), two = this.titleMore(P, w);
    h += cardMore() + two; this.boxes = [];
    shown.forEach((c, i) => {
      const k = page * this.per + i, on = k === this.sel, cx = flipX(x + (i % this.cols) * (cw + gap), [x, x + w], cw), cy = y + Math.floor(i / this.cols) * (h + gap) - (on ? 1 : 0);
      P.panel(cx, cy, cw, h, { kind: 'card', bg: on ? ['#2a2650', '#141028'] : UI.panel });
      if (on && live) P.focus(cx - 1, cy - 1, cw + 2, h + 2, this.color);
      // (a title wider than its card on two lines, broken at its words, the second cut at a whole letter where even
      // that is too long; the value under them. No room for that: cut to the card, at its last whole word where it has
      // one, else at a whole letter)
      const t = str(c.title), wide = P.width(t) > cw - 8, lines = !wide ? [c.title] : two ? wrapBy(q => P.width(q), t, cw - 8) : [cutWords(q => P.width(q), t, cw - 8)];
      if (lines.length > 2) lines[1] = cutTo(q => P.width(q), t.slice(lines[0].length).trim(), cw - 8);
      lines.slice(0, 2).forEach((l, j) => P.text(l, cx + cw / 2, cy + 6 + j * lineStep(1), c.disabled ? UI.off : UI.mute, { align: 'center' }));
      P.text(c.value, cx + cw / 2, cy + 18 + m + two, c.disabled ? UI.off : c.color || UI.ink, { align: 'center', scale: 2 });
      if (c.sub) P.text(c.sub, cx + cw / 2, cy + h - 12 - m, UI.mute, { align: 'center' });
      this.boxes.push({ i: k, x: cx, y: cy, w: cw, h });
    });
    P.rec.list(this.id, shown.length, page, this.pages, this.boxes.map(b => ({ label: str(this.cards[b.i].title), x: b.x, y: b.y, w: b.w, h: b.h })), live);
    return Math.ceil(shown.length / this.cols) * (h + gap) - gap;
  }
}

/** a legend's line height (in English: legendLine() is the font's), and the legend in two halves as even as its parts
 *  allow (its parts: three spaces apart) */
export const LEGEND_LINE = 11;
/** a prompt's height (its glyphs' 11, or its words' where they are taller), and so a legend's line */
export const promptH = () => Math.max(LEGEND_LINE, lineTall(1) + 2), legendLine = promptH;
export function splitLegend(P, s) {
  const parts = String(s).split('   '); let best = null;
  for (let k = 1; k < parts.length; k++) { const a = parts.slice(0, k).join('   '), b = parts.slice(k).join('   '), m = Math.max(P.promptWidth(a), P.promptWidth(b)); if (!best || m < best.m) best = { a, b, m }; }
  return best ? [best.a, best.b] : [s, ''];
}

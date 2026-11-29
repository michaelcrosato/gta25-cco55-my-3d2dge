// The screens (PLAN.md 8.18): a stack of 10-foot menus over the game (the title's, the pause menu and its tabs, the
// settings, load and save, the map, help, credits) on the UI layer. Each step the top one takes the menu context's
// taps (✕ confirm, ○ back, L1/R1 tabs, △ secondary, □ tertiary, Options close) and the mouse; ○ goes back a screen
// unless the screen takes it, Options closes them all. Every move, confirm, back and refusal has its sound. A screen
// is { id, title, color, w (its panel's width), tabs (a Tabs), list (a List), cards (a Cards), body(P, x, y, w) (what
// it draws above its list: returns the height), info (lines under the title), legend (its buttons, in glyph tokens),
// pause (true: the game under it stands still), full (true: drawn over nothing but itself), over (true: a dialog, drawn
// over the screen it asks about; any other screen is drawn alone over the game), tips (true: the focused
// row's help under the list), paging() ([page, pages] where it pages without a list; info the room can't hold pages by
// itself, infoPage the one shown: measureScreen), top(P, h) (its panel's top, where
// not centred), sticky (true: Options leaves it open), back() (true: handled), update(nav, mouse, dt) (its
// own input first: a sound, true when it took the step's input without one, or null to leave it to the tabs, the cards
// and the list), draw(P) (all of it, its own way), enter(), exit() }.
//   const S = new Screens({ app, layer });  S.open(screen) · S.back() · S.closeAll() · each step S.update(dt) · each frame S.draw(P)
import { BUS } from '../core/bus.js';
import { str, isLine, lines } from '../text/lines.js';
import { wrapBy } from '../text/wrap.js';
/** a line of words: text, or a Line to show in the player's language (U6) */
const isText = l => typeof l === 'string' || isLine(l);
import { UI, rowH, cardMore, legendLine } from './tenfoot.js';
import { lineStep, lineMore, cutTo } from '../text/measure.js';
import LINES from './screens.lines.json' with { type: 'json' };

const T = lines(LINES, 'ui');   // (its words: screens.lines.json, U6)

const SOUND = { move: 'select', confirm: 'confirm', back: 'cancel', error: 'bump' };
const TAPS = ['up', 'down', 'left', 'right', 'confirm', 'back', 'tabPrev', 'tabNext', 'secondary', 'tertiary', 'close'];

export class Screens {
  /** o: { app (bindings, game), layer (the UILayer) } */
  constructor(o) { this.app = o.app; this.L = o.layer; this.stack = []; this.t = 0; this.lastSound = null; this.mouse = { x: null, y: null, moved: false, click: false, wheel: 0 }; }
  get top() { return this.stack[this.stack.length - 1] || null; }
  get isOpen() { return this.stack.length > 0; }
  /** does a screen open hold the game still (the pause menu, the map, settings from it)? */
  get pausing() { return this.stack.some(s => s.pause); }
  open(s) {
    this.stack.push(s); if (s.enter) s.enter();
    const I = this.app.game.input; if (I && I.consumeAll) I.consumeAll(); if (this.L && this.L.reset) this.L.reset();   // (the press that opened it is spent, the pointer's too)
    BUS.emit('uiOpen', { screen: s.id }); return s;
  }
  /** the top screen in place of the one under it (a tab's sub-screen, a confirm) */
  replace(s) { const old = this.stack.pop(); if (old && old.exit) old.exit(); return this.open(s); }
  back() { const s = this.stack.pop(); if (!s) return null; if (s.exit) s.exit(); BUS.emit('uiClose', { screen: s.id }); return s; }
  closeAll() { while (this.stack.length) this.back(); }
  /** Options: every screen closed down to a sticky one (the title's menu, a card: those answer it themselves) */
  closeToSticky() { while (this.stack.length && !this.top.sticky) this.back(); }
  /** a step's taps in the menu context, from the player's bindings */
  nav() { const B = this.app.bindings; B.setContext('menu'); const n = {}; for (const k of TAPS) n[k] = B.tap(k); return n; }
  /** a step: the top screen takes the input; ○ backs out of it, Options closes them all */
  update(dt) {
    this.t += dt; const s = this.top; if (!s) return null;
    const nav = this.nav(), mouse = this.L.poll(); this.mouse = mouse;
    let sound = s.update ? s.update(nav, mouse, dt) : null;
    if (sound === true) return null;   // (the screen took the step's input: a capture, a confirm of its own)
    if (sound === undefined || sound === null) {
      if (s.tabs) sound = s.tabs.input(nav, mouse);
      if (!sound && s.cards) sound = s.cards.input(nav, mouse);
      if (!sound && s.list) sound = s.list.input(nav, mouse);
      if (!sound && s.infoPages > 1) {   // (info in pages: left and right turn them, the wheel too where there is no list)
        const d = nav.right || (!s.list && mouse.wheel > 0) ? 1 : nav.left || (!s.list && mouse.wheel < 0) ? -1 : 0;
        if (d) { s.infoPage = ((s.infoPage || 0) + d + s.infoPages) % s.infoPages; sound = 'move'; }
      }
    }
    if (this.stack.includes(s) && !sound) {
      if (nav.close && !s.sticky) { this.closeToSticky(); sound = 'back'; }
      else if (nav.back) { if (!(s.back && s.back())) this.back(); sound = 'back'; }
    }
    if (sound) this.sound(sound);
    return sound;
  }
  sound(kind) { this.lastSound = kind; const A = this.app.game.audio; if (A && A.sfx && !this.app.game.headless) try { A.sfx(SOUND[kind] || kind); } catch { /* audio not ready */ } }
  /** draw the top screen, and under a dialog (over: true, a question) the screen it asks about, dimmed by it */
  draw(P) {
    const n = this.stack.length; if (!n) return;
    let from = n - 1; while (from > 0 && this.stack[from].over && !this.stack[from].full) from--;
    for (let i = from; i < n; i++) { const s = this.stack[i], live = i === n - 1; if (live) P.rec.screen = s.id; if (s.draw) s.draw(P, this, live); else drawScreen(P, s, live); }
  }
}

/** the standard screen laid out at P: its panel (x, y, w, h), its info's lines on the page shown, its legend, and the
 *  heights between; each laid out by the font's own lines (never less than the 5 x 7 font's: English as it always was),
 *  the panel as tall as they make it. It sets what the room leaves: the list's and the cards' rows a page, the info's
 *  pages (s.infoPages, s.infoPage: info taller than the room leaves it, a language's taller lines at HUD size Huge, in
 *  pages that left and right turn), P.legendExtra */
export function measureScreen(P, s) {
  const [sx0, sy0, sx1, sy1] = P.safe, maxW = sx1 - sx0, w = Math.min(maxW, s.w || 320), x = Math.round(P.W / 2 - w / 2);
  const units = (s.info || []).map(l => (isText(l) ? wrapLines(P, str(l), w - 24) : [l])), lh = l => (isText(l) || !l.scale ? lineStep(1) : lineStep(l.scale) + 4), tall = ls => ls.reduce((a, l) => a + lh(l), 0);
  let info = units.flat(), infoH = tall(info);
  // (the legend wider than the panel: two lines, and the panel a line taller; a body that fills the screen reads
  // P.legendExtra to leave it room)
  let legend = s.legend || (s.list || s.cards ? T('legend.select_back') : T('legend.back')); const legW = w - 16; P.legendExtra = P.promptWidth(legend) > legW ? legendLine() : 0;
  if (s.cards) s.cards.wrap = true;
  let twoH = s.cards ? s.cards.titleMore(P, w - 20) : 0;   // (a card's title on two lines: HUD size Huge)
  let cardsH = s.cards ? (s.cardsH || 120) + Math.ceil((s.cards.per0 ?? s.cards.per) / s.cards.cols) * (cardMore() + twoH) : 0; const bodyH = typeof s.bodyH === 'function' ? s.bodyH(P, w) : s.bodyH || 0;
  // (the focused row's tip: two lines' room; in a language whose lines the device's font draws, as many as its words
  // take where they are more (English keeps its two, as it always had them))
  const tip = s.tips ? str((s.list && s.list.current && s.list.current.help) || '') : null, tipRows = tip ? wrapLines(P, tip, w - 24).slice(0, lineMore(1) ? Infinity : 2) : [];
  let tipH = tip === null ? 0 : Math.max(2, tipRows.length) * lineStep(1) + 4;
  // (short of room, a HUD size Large or Huge at 320 x 180: the list pages fewer rows, and the tip goes before the rows do;
  // the cards page fewer rows of cards)
  let titleH = s.title ? 30 + lineMore(2) : 8; const tabsH = s.tabs ? 22 + lineMore(1) : 0, footH = 26 + lineMore(1), RH = rowH();
  let base = titleH + tabsH + infoH + (info.length ? 6 : 0) + bodyH + cardsH + footH + P.legendExtra; let room = sy1 - sy0;
  // (a screen asked to stand at a top, the title's menu under the logo: in a language whose lines are taller its list
  // pages to keep there, while two rows still fit, rather than the panel rising over what is above it; English as ever)
  if (s.top && s.list && lineMore(1)) { const r = sy1 - Math.max(sy0, s.top(P, 0)); if (r - base - tipH >= 2 * RH || (tipH && r - base >= 2 * RH)) room = r; }
  if (s.cards) {
    const C = s.cards, per0 = C.per0 ?? (C.per0 = C.per), rows0 = Math.ceil(per0 / C.cols);
    // (a row of cards a line taller for their titles where the room holds one; where it doesn't, a language whose lines
    // are taller at HUD size Huge, the titles cut to their cards instead)
    if (twoH && room - (base - cardsH) < (s.cardH || 52) + cardMore() + twoH) { C.wrap = false; cardsH -= rows0 * twoH; base -= rows0 * twoH; twoH = 0; }
    const ch = (s.cardH || 52) + cardMore() + twoH;
    const rows = Math.max(1, Math.min(rows0, Math.floor((room - (base - cardsH) + 8) / (ch + 8))));
    C.per = Math.min(per0, rows * C.cols);
    if (rows < rows0) { base -= cardsH; cardsH = rows * (ch + 8) - 8; base += cardsH; }
  }
  const fit = () => {
    const per0 = s.list.per0 ?? (s.list.per0 = s.list.per); let rows = Math.floor((room - base - tipH) / RH);
    if (tipH && rows < Math.min(3, s.list.items.length)) { tipH = 0; rows = Math.floor((room - base) / RH); }
    s.list.per = Math.max(1, Math.min(per0, rows));
  };
  if (s.list) fit();
  // (a screen without a title whose list pages: its page count on a line of its own over the rows, the title's menu in a
  // language whose rows are taller)
  if (s.list && !s.title && s.list.items.length > s.list.per) { const n = lineStep(1); titleH += n; base += n; fit(); }
  // (info the room can't hold with a row of the list under it, a job's brief or a guide's topic in a language whose lines
  // are taller at HUD size Huge, where it would run into the legend: the foot keeps room over its legend that the lines
  // above may stand into, as English's always could. In pages then, whole lines and paragraphs where they fit, as tall
  // as the tallest page; left and right turn them, and the legend says so where the screen doesn't page itself. Never in
  // English as it was: there it always fitted)
  let pages = 1;
  const need = s.list && s.list.items.length ? RH : 0, slack = footH - 16 - lineMore(1);
  if (base + need > room + slack && info.length > 1) {
    if (!s.paging) { legend = str(T('legend.turn')) + '   ' + str(legend); const more = P.promptWidth(legend) > legW ? legendLine() : 0; base += more - P.legendExtra; P.legendExtra = more; }
    const pg = pageInfo(units, room + slack - (base - infoH) - need, lh, tall);
    if (pg.length > 1) {
      s.infoPage = Math.max(0, Math.min(pg.length - 1, s.infoPage || 0));
      base += Math.max(...pg.map(tall)) - infoH; info = pg[s.infoPage]; pages = pg.length;   // (the panel as tall as the tallest page)
      if (s.list) fit();
    }
  }
  s.infoPages = pages;
  const listH = s.list ? Math.min(s.list.items.length, s.list.per) * RH : 0;
  const h = Math.min(room, base + listH + tipH), y = Math.max(sy0, Math.min(sy1 - h, s.top ? s.top(P, h) : Math.round(P.H / 2 - h / 2)));   // (inside the safe area, wherever it asks to be)
  return { x, y, w, h, info, lh, legend, legW, titleH, tabsH, tip, tipRows, tipH, listH };
}
/** info's lines (each entry's, wrapped) in pages no taller than h: whole entries where they fit, a blank entry between
 *  two on a page (never at a page's top or foot), an entry taller than a page by its lines */
function pageInfo(units, h, lh, tall) {
  const pages = [[]], blank = u => u.length === 1 && isText(u[0]) && str(u[0]) === '';
  let y = 0, gap = null;
  const cur = () => pages[pages.length - 1], put = l => { cur().push(l); y += lh(l); }, turn = () => { if (cur().length) { pages.push([]); y = 0; } };
  for (const u of units) {
    if (blank(u)) { if (cur().length) gap = u; continue; }   // (the blank entry itself: its line is '')
    if (y + (gap ? tall(gap) : 0) + tall(u) > h) turn(); else if (gap) put(gap[0]);
    gap = null;
    for (const l of u) { if (y + lh(l) > h) turn(); put(l); }
  }
  return pages.filter(p => p.length);
}
/** the standard screen: the game dimmed (or not, full), a panel in the middle with the title, the tabs, the screen's
 *  body, its list or cards, the page count and the button legend (measureScreen) */
export function drawScreen(P, s, live = true) {
  if (!s.full && s.shade !== false) P.shade(.62);
  const { x, y, w, h, info, lh, legend, legW, titleH, tabsH, tip, tipRows, tipH, listH } = measureScreen(P, s);
  P.panel(x, y, w, h, { kind: 'screen' });
  const pg = s.paging ? s.paging() : s.infoPages > 1 ? [s.infoPage, s.infoPages] : s.list ? [s.list.page, s.list.pages] : s.cards ? [s.cards.page, s.cards.pages] : null;
  if (s.title) {
    // (the title centred, clear of the page count at its end by a letter; where the count would meet it, a title as wide
    // as the panel in a language whose letters are wider, at HUD size Huge: centred in the room the count leaves, and cut
    // to it at a whole letter where even that is too narrow; English's titles always stood clear)
    const cw = pg ? P.pagesWidth(pg[0], pg[1]) : 0, room = w - 16 - cw - 6, tw = P.width(s.title, 2);
    if (cw && P.W / 2 + tw / 2 > x + w - 8 - cw - 6) {
      const t = tw > room ? cutTo(q => P.width(q, 2), str(s.title), room) : s.title, cx = x + 8 + room / 2;
      P.text(t, P.rtl ? x + w - (cx - x) : cx, y + 8, s.color || UI.accent, { align: 'center', scale: 2 });   // (right to left: the count at the panel's left, the title beside it at the right)
    } else P.text(s.title, P.W / 2, y + 8, s.color || UI.accent, { align: 'center', scale: 2 });
  }
  if (pg) P.pages(pg[0], pg[1], x + w - 8, y + 8, [x, x + w]);
  let yy = y + titleH;
  if (s.tabs) { s.tabs.draw(P, P.W / 2, yy); yy += tabsH; }
  for (const l of info) {   // (a line with glyph tokens shows the player's own buttons; { text, color, scale }: a big one)
    const t = isText(l) ? str(l) : str(l.text), c = isText(l) ? UI.dim : l.color || UI.dim;
    if (TOKEN.test(t)) P.prompt(t, P.W / 2, yy, { align: 'center', color: c }); else P.text(t, P.W / 2, yy, c, { align: 'center', scale: (typeof l === 'object' && l.scale) || 1 });
    yy += lh(l);
  }
  if (info.length) yy += 6;
  if (s.body) yy += s.body(P, x + 8, yy, w - 16) || 0;
  if (s.cards) yy += s.cards.draw(P, x + 10, yy, w - 20, s.cardH || 52, live) + 8;
  if (s.list) { s.list.draw(P, x + 8, yy, w - 16, { focus: live }); yy += listH; }   // (the panel as tall on every page)
  if (tip && tipH) tipRows.forEach((l, i) => P.text(l, P.W / 2, yy + 6 + i * lineStep(1), UI.mute, { align: 'center' }));
  P.legend(legend, P.W / 2, y + h - 14 - lineMore(1), legW);
}
const TOKEN = /\{[a-zA-Z]+(:[a-zA-Z]+)?\}/;
/** the height drawScreen's panel takes round a body that fills it: its title, its tabs (tabs: true) and its legend */
export const chromeH = (tabs = true) => 30 + lineMore(2) + (tabs ? 22 + lineMore(1) : 0) + 26 + lineMore(1);
/** a line split to fit w UI pixels (glyph tokens measured as the buttons they show) */
export function wrapLines(P, s, w) { const m = TOKEN.test(s) ? t => P.promptWidth(t) : t => P.width(t); return m(s) <= w ? [s] : wrapWords(m, s, w); }
const wrapWords = wrapBy;   // (at spaces, and between words in a script written without them: text/wrap.js)

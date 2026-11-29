// What the UI layer drew this frame (PLAN.md 8.18's audit): every text run with its scale, every prompt and whether
// each of its glyph tokens resolved, the focus frame, and each list's items on the page shown. The kit's draw calls
// write it as they draw; tools/ui-audit.mjs reads it back through the console handle (window.__gtm.ui.record()) and
// checks the screen against the rules: the focus visible, six items a page at most, no text under the UI's own
// scale, every glyph resolved, nothing outside the safe area, no two texts over each other, and each row's label at
// its start (its right in a right-to-left language).
export class UIRecord {
  constructor() { this.begin(480, 270, [0, 0, 480, 270]); }
  /** a fresh frame: its size and safe area in UI pixels, and the language's direction ('ltr' | 'rtl') */
  begin(W, H, safe, dir = 'ltr') { this.W = W; this.H = H; this.safe = safe; this.dir = dir; this.screen = null; this.texts = []; this.prompts = []; this.focus = []; this.lists = []; this.rects = []; this.tabs = []; this.n = 0; this.tabRows = 0; }
  /** a text run; o: { box ([x0, x1]: the box it was laid at the start of), start (how far in from the box's start
   *  edge: its left as English reads it, its right in a right-to-left language) } */
  text(s, x, y, w, h, scale, font, o = null) { this.texts.push({ s, x, y, w, h, scale, font, n: this.n++, ...(o || {}) }); }   // (n: its place in the frame's drawing order)
  prompt(s, x, y, w, h, unresolved) { this.prompts.push({ s, x, y, w, h, unresolved, n: this.n++ }); }
  /** a panel or a card: what the safe-area rule checks besides the text */
  rect(kind, x, y, w, h) { this.rects.push({ kind, x, y, w, h, n: this.n++ }); }
  focused(x, y, w, h) { this.focus.push({ x, y, w, h }); }
  /** a list on screen: the items on its page, the page and the pages; rows: each shown item's box and label (the mouse
   *  pass points at them); live: the screen in front's (one under it is drawn without its focus) */
  list(id, shown, page, pages, rows = [], live = true) { this.lists.push({ id, shown, page, pages, rows, live }); }
  /** a row of tabs: each one's label and box, in the tabs' order (row: which row of tabs this frame) */
  tab(boxes) { const row = this.tabRows++; this.tabs.push(...boxes.map(b => ({ ...b, row }))); }
  /** the frame as plain data */
  snapshot() { return { W: this.W, H: this.H, safe: this.safe, dir: this.dir, screen: this.screen, texts: this.texts, prompts: this.prompts, focus: this.focus, lists: this.lists, rects: this.rects, tabs: this.tabs }; }
}

// (what a later panel hides: a hold-up's ring is no panel)
const OPAQUE = r => r.kind !== 'ring';
/** the part of a text's box a panel drawn later leaves showing, where it covers one side of it (null: none shows) */
function showing(t, rects) {
  let x0 = t.x, y0 = t.y, x1 = t.x + t.w, y1 = t.y + t.h;
  for (const r of rects) {
    if (!(r.n > t.n) || !OPAQUE(r)) continue;
    const rx0 = r.x - .5, ry0 = r.y - .5, rx1 = r.x + r.w + .5, ry1 = r.y + r.h + .5;
    if (rx1 <= x0 || rx0 >= x1 || ry1 <= y0 || ry0 >= y1) continue;
    const cx = rx0 <= x0 && rx1 >= x1, cy = ry0 <= y0 && ry1 >= y1;
    if (cx && cy) return null;   // (hidden under it)
    if (cy) { if (rx0 <= x0) x0 = rx1; else if (rx1 >= x1) x1 = rx0; }   // (a side cut off)
    else if (cx) { if (ry0 <= y0) y0 = ry1; else if (ry1 >= y1) y1 = ry0; }
    if (x1 - x0 <= 0 || y1 - y0 <= 0) return null;
  }
  return { ...t, x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** the 10-foot rules on one frame's record (snapshot()): a list of what broke (none: the frame passes). tools/ui-audit.mjs
 *  walks every screen with them; the Proving Ground's UI gallery checks each screen in each glyph set */
export function auditRecord(R) {
  const bad = [], [x0, y0, x1, y1] = R.safe, out = b => b.x < x0 - .5 || b.y < y0 - .5 || b.x + b.w > x1 + .5 || b.y + b.h > y1 + .5, at = b => `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.w)}x${Math.round(b.h)}`;
  if (R.lists.some(l => l.live !== false && l.shown > 0) && !R.focus.length) bad.push('no focus on a screen with a list');
  for (const l of R.lists) if (l.shown > 6) bad.push(`list ${l.id}: ${l.shown} items on a page`);
  for (const t of R.texts) if (!(t.scale >= 1)) bad.push(`"${t.s}" at scale ${t.scale}`);
  for (const q of R.prompts) if (q.unresolved) bad.push(`"${q.s}": ${q.unresolved} glyph token(s) unresolved`);
  for (const t of R.texts) if (/\{[a-zA-Z]+(:[a-zA-Z]+)?\}/.test(t.s)) bad.push(`"${t.s}": a glyph token drawn as text`);
  for (const t of R.texts) if (out(t)) bad.push(`"${t.s}" outside the safe area (${at(t)})`);
  for (const q of R.prompts) if (out(q)) bad.push(`prompt "${q.s}" outside the safe area (${at(q)})`);
  for (const r of R.rects) if (out(r)) bad.push(`${r.kind} outside the safe area (${at(r)})`);
  for (const f of R.focus) if (out(f)) bad.push(`the focus outside the safe area (${at(f)})`);
  // (two words drawn over each other: lines stepped closer than their font is tall, a big language's (AI Hub Languages
  // v1: lay text out by the font's line height, never counted pixels); what a panel drawn later hides is not shown. Over
  // each other: by 30% of the smaller, or, on one line (a third of the shorter's height and more), by more than a letter
  // is wide: two titles side by side run into each other, a word laid over a table's heading, which the area alone let
  // through where the two meet in a strip)
  const T = [...R.texts, ...R.prompts].filter(t => t.w > 0 && t.h > 0).map(t => showing(t, R.rects || [])).filter(Boolean);
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
    const a = T[i], b = T[j], ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (!(ix > 1 && iy > 1) || a.s === b.s) continue;
    const letter = 5 * Math.min(a.scale || 1, b.scale || 1), line = iy >= Math.min(a.h, b.h) / 3 && ix > letter;   // (a letter: the 5 x 7 font's, the narrowest the layer draws)
    if (line || ix * iy > .3 * Math.min(a.w * a.h, b.w * b.h)) bad.push(`"${String(a.s).slice(0, 30)}" and "${String(b.s).slice(0, 30)}" drawn over each other (${at(a)})`);
  }
  bad.push(...auditDirection(R));
  return bad;
}

/** the direction rule (U6, P7; AI Hub Languages v1, right-to-left languages: "in a right-to-left text box, lines start at
 *  the box's right edge"): a row's label starts in its row's start half, the left in English and the right in Arabic
 *  (its first letter there: centred, it is in both); a text laid at its box's start stands as far in from the start edge,
 *  the right one in a right-to-left language; a row of tabs runs from the right in one. A frame's record without its
 *  direction (an older one) is read as left to right */
export function auditDirection(R) {
  const bad = [], back = R.dir === 'rtl', side = back ? 'right' : 'left';
  for (const l of R.lists || []) for (const r of l.rows || []) {
    const t = (R.texts || []).find(q => q.s === r.label && q.x + q.w / 2 >= r.x && q.x + q.w / 2 <= r.x + r.w && q.y + q.h / 2 >= r.y && q.y + q.h / 2 <= r.y + r.h), mid = r.x + r.w / 2;
    if (t && (back ? t.x + t.w <= mid : t.x >= mid)) bad.push(`list ${l.id}: "${String(r.label).slice(0, 30)}" not at its row's ${side}`);
  }
  for (const t of R.texts || []) if (t.box && typeof t.start === 'number' && Math.abs((back ? t.box[1] - (t.x + t.w) : t.x - t.box[0]) - t.start) > 1.5) bad.push(`"${String(t.s).slice(0, 30)}" not ${Math.round(t.start)} in from its box's ${side}`);
  const rows = new Map(); for (const b of R.tabs || []) { if (!rows.has(b.row)) rows.set(b.row, []); rows.get(b.row).push(b); }
  for (const tabs of rows.values()) for (let i = 1; i < tabs.length; i++) if (back ? tabs[i].x > tabs[i - 1].x : tabs[i].x < tabs[i - 1].x) { bad.push(`the tabs do not run from the ${side}: "${String(tabs[i].label).slice(0, 20)}"`); break; }
  return bad;
}

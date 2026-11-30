// MOTOR's standard screens (PLAN.md 8.18), made of the 10-foot kit for any game on MOTOR, each a screen object for the
// app's screen stack (app.ui.screens):
//   - confirmScreen(S, o): a question, NO first (the safe answer under the thumb);
//   - settingsScreen(app, o): the settings in five tabs (ui/settings.js), a page of rows each, CONTROLS with the button
//     layout and each context's bindings, and DEFAULTS on every tab (asked first);
//   - rebindScreen(app, ctx): a context's actions six a page, a group a page (the focused row's group over them): ✕
//     binds the next button pressed on the device in use (Options or Esc cancels; one another action holds is refused,
//     said and sounded), △ puts the context back as it came (asked first);
//   - layoutScreen(app): the controls in the player's glyphs, a tab a context;
//   - slotsScreen(app, o): the save slots as big cards (load; or save, over a used slot asked first);
//   - guideScreen(app, o): a field guide, a page a topic (✕ opens one, left and right turn the pages).
// Their words are lines (menus.lines.json, U6): Lines the pen draws, text only where the kit takes text (a row's tip,
// which the screen wraps at its spaces); a game's words (titles, topics, a question's) may be text or Lines.
import { E } from '../engine.js';
import { UI, List, Tabs, Cards, pageCount } from './tenfoot.js';
import { drawScreen, measureScreen, chromeH } from './screens.js';
import { SETTING_TABS, settingRows, resetSettings } from './settings.js';
import { deviceOf } from '../input/prompts.js';
import { DAMAGED } from '../core/save.js';
import { lines, str, up, num } from '../text/lines.js';
import { wrapBy } from '../text/wrap.js';
import { lineStep, lineMore } from '../text/measure.js';
import LINES from './menus.lines.json' with { type: 'json' };
const T = lines(LINES, 'ui.menu');   // (its words: menus.lines.json, U6)
/** a row's tip: text (the screen wraps it at its spaces), in the player's language */
const tip = l => str(l);

/** each action as a person reads it (a Line each) */
export const ACTION_LABELS = { up: T('act.up'), down: T('act.down'), left: T('act.left'), right: T('act.right'), sprint: T('act.sprint'), jump: T('act.jump'), roll: T('act.roll'),
  interact: T('act.interact'), reload: T('act.reload'), wheel: T('act.wheel'), aim: T('act.aim'), attack: T('act.attack'), crouch: T('act.crouch'), weaponPrev: T('act.weapon_prev'),
  weaponNext: T('act.weapon_next'), view: T('act.view'), turnLeft: T('act.turn_left'), turnRight: T('act.turn_right'), ability: T('act.ability'), phone: T('act.phone'),
  switch: T('act.switch'), map: T('act.map'), pause: T('act.pause'), photo: T('act.photo'), throttle: T('act.throttle'), brake: T('act.brake'), handbrake: T('act.handbrake'),
  nitro: T('act.nitro'), fire: T('act.fire'), horn: T('act.horn'), radioPrev: T('act.radio_prev'), radioNext: T('act.radio_next'), confirm: T('act.confirm'), back: T('act.back'),
  tabPrev: T('act.tab_prev'), tabNext: T('act.tab_next'), secondary: T('act.secondary'), tertiary: T('act.tertiary'), close: T('act.close'), zoomIn: T('act.zoom_in'),
  zoomOut: T('act.zoom_out'), snap: T('act.snap'), look: T('act.look') };
/** an action's label in one context where it differs (a cabinet's ✕ fires, its ○ bombs) */
const CONTEXT_LABELS = { arcade: { fire: T('arcade.fire'), roll: T('arcade.roll'), interact: T('arcade.interact') } };
/** an action's label (a Line; an action no line names: its id, spaced and in capitals) */
export const actionLabel = (a, ctx = null) => (ctx && CONTEXT_LABELS[ctx] && CONTEXT_LABELS[ctx][a]) || ACTION_LABELS[a] || String(a).replace(/([A-Z])/g, ' $1').toUpperCase();
/** the contexts the player rebinds, each in pages of a group (six at most): [context, its name, [[group, actions]]] (the
 *  names Lines) */
export const REBIND = [
  ['onFoot', T('ctx.on_foot'), [[T('group.moving'), ['up', 'down', 'left', 'right', 'sprint', 'jump']], [T('group.doing'), ['roll', 'crouch', 'interact', 'ability', 'switch', 'phone']],
    [T('group.fighting'), ['aim', 'attack', 'reload', 'wheel', 'weaponPrev', 'weaponNext']], [T('group.camera'), ['view', 'turnLeft', 'turnRight', 'map', 'photo', 'pause']]]],
  ['vehicle', T('ctx.vehicle'), [[T('group.driving'), ['left', 'right', 'throttle', 'brake', 'handbrake', 'nitro']], [T('group.doing'), ['fire', 'horn', 'interact', 'radioPrev', 'radioNext', 'ability']],
    [T('group.camera'), ['view', 'turnLeft', 'turnRight', 'phone', 'switch', 'map']], [T('group.more'), ['photo', 'pause']]]],
  ['photo', T('ctx.photo'), [[T('group.framing'), ['up', 'down', 'left', 'right', 'zoomIn', 'zoomOut']], [T('group.shot'), ['view', 'look', 'snap', 'back']]]],
  ['arcade', T('ctx.arcade'), [[T('group.playing'), ['up', 'down', 'left', 'right', 'fire', 'roll']], [T('group.more'), ['interact', 'pause']]]],
];
// each context's REBIND row (its title), tip and question's line, whole (a context with none: its id in the blank)
const REBIND_WORDS = {
  onFoot: { title: T('rebind.on_foot'), help: T('rebind.on_foot.help'), reset: T('rebind.on_foot.reset') },
  vehicle: { title: T('rebind.vehicle'), help: T('rebind.vehicle.help'), reset: T('rebind.vehicle.reset') },
  photo: { title: T('rebind.photo'), help: T('rebind.photo.help'), reset: T('rebind.photo.reset') },
  arcade: { title: T('rebind.arcade'), help: T('rebind.arcade.help'), reset: T('rebind.arcade.reset') },
};
const rebindWords = ctx => REBIND_WORDS[ctx] || { title: T('rebind.any', { name: ctx.toUpperCase() }), help: '', reset: T('rebind.any.reset', { name: ctx.toLowerCase() }) };
// each settings tab's DEFAULTS tip (and its question's line), whole
const DEFAULTS_HELP = { controls: T('defaults.controls'), display: T('defaults.display'), audio: T('defaults.audio'), game: T('defaults.game'), access: T('defaults.access') };
const LOCKED = /^(Escape|Enter|F\d+|Pad9|Pad16|Meta|Control|Alt|KeyP$)/;   // (the bindings' own rule: the menus and the browser keep them)
const PADLIKE = /^(Pad|LS|RS)/, KEYS = /^(Key[A-Z]|Digit\d|Numpad\d|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right)|Tab|Backspace|Backquote|Minus|Equal|Bracket(Left|Right)|Backslash|Semicolon|Quote|Comma|Period|Slash|CapsLock|Mouse[0-4])$/;

/** a question: o { title, lines, yes, no, onYes, onNo, color, id } */
export function confirmScreen(S, o) {
  const items = [{ label: o.no || T('no'), act: () => { S.back(); if (o.onNo) o.onNo(); } }, { label: o.yes || T('yes'), act: () => { S.back(); o.onYes(); } }];
  return { id: o.id || 'confirm', title: o.title, color: o.color || UI.accent, info: o.lines || [], w: o.w || 280, over: true, list: new List({ id: 'confirm', items, color: o.color }) };
}

/** the settings in five tabs; o: { tab (index), full (drawn over nothing: the title's) } */
/** the Language menu (AI Hub Languages v1, Choosing the language; LNG-3): the languages the page has, each in its own
 *  language (E.lang.name: Español latinoamericano, 繁體中文: a name, not a line), the one in use marked; a choice
 *  restarts the game in it (E.lang.choose: kept under lang: and the page's path). The title and SETTINGS, DISPLAY offer
 *  it while E.lang.offer(): two languages or more, and an address that names none (inside 52in1 the hub's own menu
 *  is in charge: it names the language every time it opens the game) */
export function languageScreen(app) {
  const S = app.ui.screens, L = E.lang, here = Math.max(0, L.available.indexOf(L.code));
  const list = new List({ id: 'language', sel: here, items: L.available.map(c => ({ label: L.name(c), right: c === L.code ? '•' : '', act: () => { if (c === L.code) S.back(); else L.choose(c); } })) });
  return { id: 'language', title: T('language'), w: 300, list };
}
/** the Language menu's row (the title's and the settings' DISPLAY tab's), or none while it isn't offered */
export const languageRows = (app, open) => (E.lang && E.lang.offer() ? [{ label: T('language'), right: E.lang.name(E.lang.code), help: tip(T('language.help')), act: open || (() => app.ui.screens.open(languageScreen(app))) }] : []);
export function settingsScreen(app, o = {}) {
  const S = app.ui.screens, game = app.game, tabs = new Tabs({ tabs: SETTING_TABS.map(t => ({ id: t.id, label: t.label })), i: o.tab || 0 });
  const extra = { display: languageRows(app), controls: [{ label: T('layout'), help: tip(T('layout.help')), act: () => S.open(layoutScreen(app)) },
    ...REBIND.map(([ctx]) => ({ label: rebindWords(ctx).title, help: tip(rebindWords(ctx).help), act: () => S.open(rebindScreen(app, ctx)) }))] };
  const lists = SETTING_TABS.map(t => new List({ id: 'settings-' + t.id, items: [...settingRows(game, t.keys), ...(extra[t.id] || []),
    { label: T('defaults'), help: tip(DEFAULTS_HELP[t.id]), act: () => S.open(confirmScreen(S, { title: T('defaults_q'), lines: DEFAULTS_HELP[t.id] ? [DEFAULTS_HELP[t.id]] : [], yes: T('defaults'), onYes: () => resetSettings(game, t.keys) })) }] }));
  return { id: 'settings', title: T('settings'), w: 380, tabs, tips: true, full: !!o.full, get list() { return lists[tabs.i]; } };
}

/** a context's bindings, a group a page; ✕ binds the next button pressed on the device in use */
export function rebindScreen(app, ctx) {
  const S = app.ui.screens, B = app.bindings, I = app.game.input, spec = REBIND.find(r => r[0] === ctx) || [ctx, ctx.toUpperCase(), [['', Object.keys(B.map[ctx] || {})]]], words = rebindWords(ctx);
  let capture = null, said = null;
  const pad = () => deviceOf(I).device === 'gamepad';
  const rows = () => spec[2].flatMap(([group, acts]) => acts.filter(a => B.map[ctx] && B.map[ctx][a]).map(action => {
    const list = B.codes(action, ctx), dev = pad(), i = list.findIndex(c => PADLIKE.test(c) === dev), code = i >= 0 ? list[i] : null;
    const fixed = !code || /[+>^]/.test(code) || LOCKED.test(code);
    return { label: actionLabel(action, ctx), action, group, prompt: code ? `{${ctx}:${action}}` : undefined, right: code ? undefined : T('stick'), sub: fixed && code ? T('fixed') : '', disabled: fixed,
      help: tip(fixed ? T('fixed.help') : T('change.help')), act: () => { capture = { action, slot: i, dev, t: 0, steps: 0 }; said = null; } };
  }));
  const list = new List({ id: 'rebind-' + ctx, items: rows() });
  const scr = {
    id: 'rebind', w: 340, tips: true, list, title: words.title,
    get capturing() { return !!capture; },   // (waiting for the button: the title's idle timer holds off the attract mode)
    // (the focused row's group, a line over the rows on every page: six rows a page are a group's, and where the room
    // holds fewer (HUD size Large or Huge, a language whose lines are taller) a page may hold two groups' rows. Never
    // the group of the list's page: measureScreen reckons the rows a page under this line, so the line came and went
    // with the page those rows put the focus on, and the rows a page and the count with it, frame by frame)
    get info() { const g = list.current && list.current.group; return g ? [{ text: g, color: UI.cyan }] : []; },
    legend: T('legend.rebind'),
    enter() { list.set(rows()); },
    update(nav, mouse, dt) {
      if (said) { said.t -= dt; if (said.t <= 0) said = null; }
      if (!capture) {
        if (scr._dev !== pad()) { scr._dev = pad(); list.set(rows()); }   // (the device changed: its buttons)
        if (nav.secondary) { S.open(confirmScreen(S, { title: T('defaults_q'), lines: [words.reset], yes: T('defaults'), onYes: () => { B.reset(ctx); B.save(); list.set(rows()); } })); return 'confirm'; }
        return null;
      }
      capture.t += dt;
      // (the engine's raw presses come a step after the bindings see them: the first step's are the press that began it)
      const R = I.raw, fresh = capture.steps++ && R && R.pressed ? [...R.pressed] : [];
      for (const c of fresh) {
        if (c === 'Escape' || c === 'Pad9') { capture = null; return 'back'; }
        if (capture.dev ? !/^Pad\d+$/.test(c) : !KEYS.test(c)) continue;
        const r = B.rebind(ctx, capture.action, c, capture.slot < 0 ? null : capture.slot), what = actionLabel(capture.action, ctx);
        capture = null;
        if (r.ok) { B.save(); list.set(rows()); said = { text: T('changed', { action: what }), color: UI.green, t: 1.5 }; return 'confirm'; }
        said = { text: r.reason === 'conflict' ? T('taken', { action: actionLabel(r.with, ctx) }) : T('kept'), color: UI.red, t: 2.2 }; return 'error';
      }
      if (capture.t > 8) { capture = null; return 'back'; }
      return true;   // (waiting for the button: nothing else moves)
    },
    draw(P) {
      drawScreen(P, scr, !capture);
      if (said) P.text(said.text, P.W / 2, P.safe[1] + 4, said.color, { align: 'center' });
      if (capture) {
        const m = lineMore(1), w = 240, h = 52 + 3 * m, x = Math.round(P.W / 2 - w / 2), y = Math.round(P.H / 2 - h / 2);   // (three lines: as tall as the font makes them)
        P.shade(.5); P.panel(x, y, w, h, { kind: 'capture' });
        P.text(T(capture.dev ? 'press_button' : 'press_key'), P.W / 2, y + 8, UI.dim, { align: 'center' });
        P.text(actionLabel(capture.action, ctx), P.W / 2, y + 20 + m, UI.accent, { align: 'center' });
        P.legend(T(capture.dev ? 'legend.cancel_pad' : 'legend.cancel_keys'), P.W / 2, y + h - 13 - m);
        P.focus(x, y, w, h);
      }
    },
  };
  return scr;
}

/** the controls in glyphs: a tab a context, its actions in two columns */
export function layoutScreen(app) {
  const tabs = new Tabs({ tabs: REBIND.map(([id, label]) => ({ id, label })) }), B = app.bindings;
  // (as tall as the screen allows, up to rows 14 apart, two columns; where that leaves rows nearer than 11, as many as
  // fit and the rest on a page more, △ to turn: the glyphs had stood on one another, twelve to a column in 86, on foot;
  // each the font's line and more where its lines are taller)
  let page = 0, pages = 1, ctx0 = null;
  const near = () => 11 + lineMore(1), far = () => 14 + lineMore(1);
  const scr = { id: 'layout', title: T('layout'), w: 400, tabs, bodyH: P => Math.max(60, Math.min(12 * far() + 8, P.safe[3] - P.safe[1] - chromeH(true) - 8 - (P.legendExtra || 0))),
    get legend() { return pages > 1 ? T('legend.more', { page: pageCount(page, pages) }) : T('legend.back'); },   // (the count as the pen writes it, one blank: as two, each isolated, a right-to-left line read 1/4 as 4/1)
    update(nav) { if (nav.secondary && pages > 1) { page = (page + 1) % pages; return 'move'; } return null; },
    body(P, x, y, w) {
      const ctx = tabs.current.id, acts = REBIND.find(r => r[0] === ctx)[2].flatMap(g => g[1]).filter(a => B.map[ctx] && B.map[ctx][a]), h = scr.bodyH(P);
      if (ctx !== ctx0) { ctx0 = ctx; page = 0; }
      const fit = Math.max(1, Math.floor((h - 8) / near())), cap = fit * 2;
      pages = Math.ceil(acts.length / cap); page = Math.min(page, pages - 1);
      const shown = pages > 1 ? acts.slice(page * cap, (page + 1) * cap) : acts, per = pages > 1 ? fit : Math.ceil(acts.length / 2), step = Math.min(far(), Math.floor((h - 8) / per)), colW = Math.floor(w / 2);
      shown.forEach((a, i) => { const cx = x + 8 + Math.floor(i / per) * colW, cy = y + 4 + (i % per) * step; P.prompt(T('layout.row', { button: `{${ctx}:${a}}`, action: actionLabel(a, ctx) }), cx, cy, { color: UI.ink, box: [x, x + w] }); });   // (right to left: the first column at the right)
      return h;
    } };
  return scr;
}

/** the save slots as big cards; o: { mode: 'load' | 'save', saves (a SaveStore), onLoad(slot), onSave(slot), full } */
export function slotsScreen(app, o) {
  const S = app.ui.screens, slots = o.mode === 'save' ? ['1', '2', '3'] : ['1', '2', '3', 'auto'];
  const make = () => {
    const have = new Map(o.saves.list().map(q => [q.slot, q]));
    // (a slot whose save won't read: the store's damaged flag, shown as its line)
    return slots.map(sl => {
      const q = have.get(sl), title = sl === 'auto' ? T('slot.auto') : T('slot', { n: sl });
      const value = !q ? T('slot.empty') : q.damaged ? DAMAGED : Number.isFinite(q.completion) ? T('slot.done', { pct: num(q.completion, { places: 1 }) }) : T('slot.saved');
      const sub = !q ? (o.mode === 'save' ? T('slot.free') : '') : q.damaged ? '' : Number.isFinite(q.day) ? T('slot.time', { time: clock(q.playtime), day: String(q.day + 1) }) : clock(q.playtime);   // (the play time a clock, the day's number a date: text)
      return { slot: sl, title, value, sub, color: q ? UI.ink : UI.mute, disabled: o.mode === 'load' && !q, act: () => pick(sl, q, title) };
    });
  };
  const cards = new Cards({ id: 'slots', cards: make(), cols: 2 });
  function pick(sl, q, title) {
    if (o.mode === 'load') { S.closeAll(); o.onLoad(sl); return; }
    const go = () => { o.onSave(sl); cards.cards = make(); };
    if (q) S.open(confirmScreen(S, { title: T('slot.over_q', { slot: title }), lines: [T('slot.over_lost')], yes: T('slot.over_it'), onYes: go })); else go();
  }
  return { id: 'slots-' + o.mode, title: o.mode === 'load' ? T('load') : T('save'), w: 320, cards, cardH: 56, cardsH: 2 * 56 + 8, full: !!o.full, enter() { cards.cards = make(); } };
}
const clock = s => { s = Math.floor(s || 0); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

/** a field guide: o { id, title, topics: [{ title, lines }], full } */
export function guideScreen(app, o) {
  const S = app.ui.screens;
  const list = new List({ id: 'guide', items: o.topics.map((t, i) => ({ label: up(t.title), act: () => S.open(pageScreen(o, i)) })) });
  return { id: o.id || 'guide', title: o.title || T('help'), w: 300, list, full: !!o.full };
}
function pageScreen(o, i) {
  // (a topic the panel can't hold, a language's taller lines at HUD size Huge: in pages of its own, its lines whole and
  // its paragraphs together where they fit (measureScreen), the guide's pages counted through: each topic's at this
  // size, laid out as the page is drawn; in English a topic a page, as it always was)
  let k = i, sub = 0, counts = null, at = '';
  const n = o.topics.length, info = t => t.lines.flatMap((l, j) => (j ? ['', l] : [l])), legend = T('legend.pages');
  const count = P => {
    const { device, style } = deviceOf(P.input), key = [P.W, P.H, lineStep(1), str(o.topics[0].title), device, style].join(); if (key === at) return; at = key;   // (the size, the language, the buttons its lines show)
    counts = o.topics.map(t => { const q = { id: 'guide-page', w: 380, legend, title: up(t.title), info: info(t), paging: () => [0, n] }; measureScreen(P, q); return q.infoPages; });
  };
  const pages = j => (counts ? counts[j] : 1);
  const scr = {
    id: 'guide-page', w: 380, legend,
    get title() { return up(o.topics[k].title); }, get info() { return info(o.topics[k]); },
    get infoPage() { return sub; }, set infoPage(v) { sub = v; },
    paging: () => [o.topics.slice(0, k).reduce((a, t, j) => a + pages(j), 0) + sub, o.topics.reduce((a, t, j) => a + pages(j), 0)],
    update(nav, mouse) {
      const d = nav.right || mouse.wheel > 0 || mouse.click ? 1 : nav.left || mouse.wheel < 0 ? -1 : 0; if (!d) return null;
      sub += d; if (sub >= pages(k)) { k = (k + 1) % n; sub = 0; } else if (sub < 0) { k = (k - 1 + n) % n; sub = pages(k) - 1; }
      return 'move';
    },
    draw(P, U, live) { count(P); drawScreen(P, scr, live); },
  };
  return scr;
}

/** a document in pages (Credits & About): o { id, title, sections: [{ title, rows: [[label, text]], lines: [text] }] }.
 *  Laid out to the screen as it is drawn (a larger HUD size, more pages); left and right turn them */
export function docScreen(o) {
  let k = 0, laid = null;
  const layout = (P, w, h) => {
    const LH = lineStep(1);   // (a line: the font's)
    if (laid && laid.W === P.W && laid.H === P.H && laid.LH === LH) return laid.pages;
    const lines = [], para = (text, color) => { const ls = wrapText(P, text, w); ls.forEach((l, i) => lines.push({ text: l, color, start: i === 0, end: i === ls.length - 1 })); lines.push({ gap: 3 }); };
    for (const s of o.sections) {
      if (lines.length) lines.push({ gap: 6 });
      lines.push({ text: up(s.title), color: UI.accent, head: true, keep: true });
      for (const [label, text] of s.rows || []) { lines.push({ text: up(label), color: UI.cyan, keep: true }); para(text, UI.ink); }
      for (const t of s.lines || []) para(t, UI.dim);
    }
    const pages = [[]]; let y = 0;
    // a heading or a row's label is kept with the line after it (one that would end a page starts the next), and a
    // paragraph's last line never starts a page alone (the line before it comes too)
    for (const l of lines) {
      const lh = l.gap || LH, cur = pages[pages.length - 1];
      if (y + lh > h && cur.length) {
        if (l.gap) continue;   // (a gap that would end a page is dropped: the next line starts the next page)
        const carry = [], prev = cur[cur.length - 1];
        if (l.end && cur.length > 1 && !prev.keep && !prev.gap) carry.push(cur.pop());
        while (cur.length > 1 && (cur[cur.length - 1].keep || cur[cur.length - 1].gap)) carry.unshift(cur.pop());
        while (carry.length && carry[0].gap) carry.shift();
        pages.push(carry); y = carry.reduce((a, c) => a + (c.gap || LH), 0);
      }
      pages[pages.length - 1].push(l); y += lh;
    }
    laid = { W: P.W, H: P.H, LH, pages }; return pages;
  };
  // (o.tapBack(): taps only, a kiosk's phone: a tap turns the page, and on the last one goes back)
  const last = () => k >= (laid ? laid.pages.length : 1) - 1;
  const scr = {
    id: o.id || 'doc', title: o.title, w: 9999, full: !!o.full,
    get legend() { return o.tapBack ? (last() ? T('legend.tap_back') : T('legend.tap_next')) : T('legend.pages'); },
    paging: () => [k, laid ? laid.pages.length : 1],
    bodyH: P => Math.max(60, P.safe[3] - P.safe[1] - chromeH(false) - 8 - (P.legendExtra || 0)),
    body(P, x, y, w) {
      const h = scr.bodyH(P), pages = layout(P, w - 24, h), box = [x, x + w]; k = Math.min(k, pages.length - 1); let yy = y;
      const rows = pages[k].filter(l => !l.gap), first = rows[0], last = rows[rows.length - 1];   // (a paragraph paged over two pages: its rows say so, for the audit's en-XA rule)
      for (const l of pages[k]) { if (l.gap) { yy += l.gap; continue; } P.text(l.text, x + 12, yy, l.color, { box, before: l === first && l.start === false, after: l === last && l.end === false }); yy += lineStep(1); }   // (in a right-to-left language from the page's right edge)
      return h;
    },
    update(nav, mouse) {
      if (o.tapBack && mouse.click && last()) { o.tapBack(); return 'back'; }
      const n = laid ? laid.pages.length : 1, d = nav.right || mouse.wheel > 0 || mouse.click ? 1 : nav.left || mouse.wheel < 0 ? -1 : 0; if (!d || n < 2) return null; k = (k + d + n) % n; return 'move';
    },
  };
  return scr;
}
// a paragraph (text or a Line) in lines that fit w UI pixels
const wrapText = (P, s, w) => wrapBy(t => P.width(t), str(s), w);   // (text/wrap.js: a script written without spaces breaks between its words)

/** a screen of tabs, each a page (a part of a screen: { list, cards, cardH, cardsH, info, body, bodyH, tips, legend, w,
 *  update(nav, mouse, dt), enter() }): the pause's MAP, BRIEF, STATS, SETTINGS and HELP. o: { id, title, color, tabs:
 *  [{ id, label, page }], tab (index), pause, legend (added to every page's), back() } */
export function tabbedScreen(o) {
  const tabs = new Tabs({ tabs: o.tabs.map(t => ({ id: t.id, label: t.label })), i: o.tab || 0, color: o.color }), pg = () => o.tabs[tabs.i].page;
  let seen = -1;
  const scr = {
    id: o.id, title: o.title, color: o.color, pause: !!o.pause, tabs, back: o.back,
    get w() { return pg().w || o.w || 380; }, get list() { return pg().list || null; }, get cards() { return pg().cards || null; }, get cardH() { return pg().cardH; }, get cardsH() { return pg().cardsH; },
    get info() { return pg().info || []; }, get body() { const p = pg(); return p.body ? (P, x, y, w) => p.body(P, x, y, w) : null; }, get bodyH() { return pg().bodyH || 0; }, get tips() { return !!pg().tips; },
    // (the page's legend, then the screen's: each a whole line, side by side as a legend's parts are, three spaces apart)
    get legend() { const ls = [pg().legend || (pg().list || pg().cards ? T('legend.select') : ''), o.legend].filter(Boolean); return ls.length > 1 ? ls.map(str).join('   ') : ls[0] || ''; },
    get tab() { return tabs.current.id; },
    show(id) { const i = o.tabs.findIndex(t => t.id === id); if (i >= 0) tabs.i = i; return scr; },
    enter() { seen = -1; },
    update(nav, mouse, dt) {
      if (tabs.i !== seen) { seen = tabs.i; const p = pg(); if (p.enter) p.enter(); }
      const p = pg(); return p.update ? p.update(nav, mouse, dt) : null;
    },
  };
  return scr;
}

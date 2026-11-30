// The pause (PLAN.md 8.18): MAP, BRIEF, STATS, SETTINGS and HELP in tabs over the game, which stands still under it
// (MOTOR's own pause: the screens hold the scene in the step). ○ resumes, Options closes everything, and QUIT asks
// first. The MAP is the first tab, and the map button (the touchpad, M, Tab) opens the pause on it.
import { all, List, Cards, UI, tabbedScreen, mapPage, settingsScreen, guideScreen, confirmScreen, SETTING_TABS, completion, lines, str, up, num } from '../../motor/index.js';
import { GUIDE } from './guide.js';
import LINES from './pause.lines.json' with { type: 'json' };
const T = lines(LINES, 'pause');   // (its words: pause.lines.json, U6)
import DEV from './pause.dev.lines.json' with { type: 'json' };
const D = lines(DEV, 'dev.pause');   // (the dev menu's row, with ?dev=1: developer text, dev. ids the translation passes by)

/** where the map's blips come from, by kind (the □ filter's order) */
export const MAP_FILTERS = ['all', 'jobs', 'activities', 'shops', 'property', 'services'].map(c => [c, T('filter.' + c)]);
const SERVICES = { safehouse: ['square', '#7af0ff'], hospital: ['circle', '#ff5a5a'], police: ['triangle', '#5a9aff'] };
const clock = s => { s = Math.floor(s || 0); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`; };   // (the play time as a clock reads it, 12:05: text)

/** every blip on the big map: the career's (jobs, activities, a running job's markers), the shops, the properties, the
 *  safehouse, the hospital, the precinct and the bridges to the other districts; each with its kind for the filter */
export function mapBlips(city, career) {
  const out = [];
  for (const b of career.blips({ waypoint: false })) out.push({ ...b, cat: b.shape === 'flag' ? 'activities' : 'jobs' });
  for (const s of all('shops')) { const q = city.poi(s.poi); if (q) out.push({ x: q.x, y: q.y, shape: 'square', color: s.color, cat: 'shops', label: s.name }); }
  for (const p of all('properties')) { const q = city.poi(p.poi); if (q) out.push({ x: q.x, y: q.y, shape: 'diamond', color: career.econ.owned(p.id) ? '#5aff8a' : '#2a8a4a', cat: 'property', label: p.name }); }
  for (const q of city.pois) { const s = SERVICES[q.kind]; if (s) out.push({ x: q.x, y: q.y, shape: s[0], color: s[1], cat: 'services', label: q.label }); }
  // the bridges to the other districts (EXPANSION.md 2.1): a closed one greyed and said so
  for (const c of (city.spec && city.spec.crossings) || []) {
    const open = !c.opens || career.save.missions.done.includes(c.opens), tile = city.T, g = c.gate;
    out.push({ x: (g[0] + g[2] + 1) / 2 * tile, y: (g[1] + g[3] + 1) / 2 * tile, shape: 'square', color: open ? '#f0e8d0' : '#6a6a72', cat: 'services', label: open ? c.label : T('map.closed', { bridge: c.label }) });
  }
  return out;
}
/** the map's legend: each kind of blip as it looks */
export function mapLegend() {
  return [{ shape: 'diamond', color: '#5af0ff', label: T('key.saints') }, { shape: 'triangle', color: '#ffd23a', label: T('key.rats') }, { shape: 'circle', color: '#ff8ac8', label: T('key.gnomes') },
    { shape: 'square', color: '#ffe066', label: T('key.crew') }, { shape: 'flag', color: '#5af0ff', label: T('key.activity') }, { shape: 'square', color: '#ffa23a', label: T('key.shop') },
    { shape: 'diamond', color: '#5aff8a', label: T('key.property') }, { shape: 'square', color: '#7af0ff', label: T('key.safehouse') }, { shape: 'square', color: '#f0e8d0', label: T('key.bridge') }];
}

/** w: the play scene's game, as the pause reads it: { city, turf, career, crew, save, player() ({ x, y, facing }),
 *  quitToTitle() }; o: { tab ('map' ...), reason (the engine's: 'controller' when one was unplugged) } */
export function pauseScreen(app, w, o = {}) {
  const S = app.ui.screens, C = w.career;
  // (the map's filters and legend, and the tabs' legends, as text: MOTOR's map writes a filter after SHOWING and
  // capitalises its legend, and the tabbed screen joins its legends; each str() as the pause opens)
  const map = mapPage(app, { city: w.city, turf: w.turf, blips: () => mapBlips(w.city, C), player: w.player, waypoint: () => C.waypoint, onWaypoint: at => { C.waypoint = at; },
    filters: MAP_FILTERS.map(([c, l]) => [c, str(l)]), legend: mapLegend().map(k => ({ ...k, label: str(k.label) })) });
  const briefItems = () => [
    { label: T('resume'), act: () => S.closeAll() },
    ...(C.R.active && !w.session ? [{ label: T('quit_job'), act: () => S.open(confirmScreen(S, { title: T('quit_job.q'), lines: [T('quit_job.line')], yes: T('quit_job.yes'), onYes: () => { S.closeAll(); C.R.quit('player'); } })) }] : []),
    ...(w.session ? [] : [{ label: T('quit_title'), act: () => S.open(confirmScreen(S, { title: T('quit_title.q'), lines: [T('quit_title.line')], yes: T('quit_title.yes'), onYes: () => w.quitToTitle() })) }]),   // (a 52in1 round: the hub's PS button leaves it, PLAN-52IN1.md U4)
    ...(w.dev ? [{ label: D('menu'), color: UI.pink, help: D('menu.help'), act: () => w.dev() }] : []),   // (developer text: dev. lines)
  ];
  const brief = {
    w: 380, list: new List({ id: 'brief', items: briefItems() }), enter() { brief.list.set(briefItems()); },
    get info() {
      const R = C.R;
      if (R.active && R.spec) return [{ text: up(R.spec.title || ''), color: UI.accent }, ...(R.spec.brief || []).slice(0, 4), { text: T('brief.now', { objective: R.objective ? R.objective.text : '...' }), color: UI.cyan }];
      const n = C.available().length;
      return [{ text: T('brief.free'), color: UI.accent }, T('brief.jobs', { count: n }), T('brief.completion', { pct: num(completion(w.save).pct, { places: 1 }) })];
    },
  };
  const statCards = () => {
    const c = completion(w.save);
    return [{ title: T('completion'), value: T('pct', { pct: num(c.pct, { places: 1 }) }), color: UI.accent }, { title: T('cash'), value: T('cash_value', { cash: w.crew.fund }), color: UI.green }, { title: T('play_time'), value: clock(w.save.playtime) },
      ...c.items.map(q => ({ title: up(q.label), value: T('of', { done: q.done, of: q.of }), color: q.of && q.done >= q.of ? UI.green : UI.ink, sub: q.of && q.done >= q.of ? T('all_done') : '' }))];
  };
  const stats = { w: 400, cards: new Cards({ id: 'stats', cols: 3 }), cardH: 52, cardsH: 2 * 52 + 8, legend: str(T('more')), enter() { stats.cards.cards = statCards(); } };
  const settings = { w: 300, list: new List({ id: 'pause-settings', items: SETTING_TABS.map((t, i) => ({ label: t.label, act: () => S.open(settingsScreen(app, { tab: i })) })) }) };
  const help = { w: 300, list: guideScreen(app, { topics: GUIDE }).list };
  const scr = tabbedScreen({ id: 'pause', title: T(o.reason === 'controller' ? 'unplugged' : 'paused'), pause: true, legend: str(T('legend')),
    tabs: [{ id: 'map', label: T('map'), page: map }, { id: 'brief', label: T('brief'), page: brief }, { id: 'stats', label: T('stats'), page: stats }, { id: 'settings', label: T('settings'), page: settings }, { id: 'help', label: T('help'), page: help }] });
  return o.tab ? scr.show(o.tab) : scr;
}

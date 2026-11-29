// The dev menu (PLAN.md 8.23's dev tools; ?dev=1): a 10-foot screen of four tabs, opened from the pause's DEV tab or
// with the backquote key (`):
//   - TUNING: every knob by its section (the tuning pages), a slider each, live as it moves; SAVE keeps the changed ones
//     in this browser, apart from the save game; DEFAULTS puts every one back;
//   - OVERLAYS: what the simulation thinks, drawn over the world (debug/overlays.js): lanes, junctions, the sidewalks,
//     the minds, the boxes, the perf readout;
//   - WORLD: the hour, the weather, the wanted stars, a teleport to any point of interest, any vehicle at your side;
//   - GO: any mission at any stage, any activity at a level, any Proving Ground zone, any district the career plays.
// MOTOR knows no game: o hands it what to show and how to act. o: { overlays (an Overlays), world: { hour(), setHour(h),
// weather(), weathers, setWeather(s), stars(), setStars(n), pois: [ids], teleport(id), vehicles: [ids], spawn(id) },
// go: { missions: [{ id, title, stages: [ids] }], activities: [{ id, title, levels }], start(id, { stage, level,
// activity }), zones: [ids], zone(id), districts: [{ id, name, go() }] }, toast(line) }
// Its words are developer lines (dev.lines.json, U6: dev. ids, which translation skips); the tuning pages show the knobs'
// own lines (core/tune.js registers them from their declarations); a row's tip is text, as the kit takes it.
import { List, UI } from './tenfoot.js';
import { tabbedScreen, confirmScreen } from './menus.js';
import { TUNE, tuneSet, knobs, sections, sectionLine, tuneReset, tuneSave } from '../core/tune.js';
import { OVERLAY_KINDS } from '../debug/overlays.js';
import { lines, str, up } from '../text/lines.js';
import LINES from './dev.lines.json' with { type: 'json' };

const T = lines(LINES, 'dev.menu');   // (its words: dev.lines.json, U6)
/** a row's tip: text (the screen wraps it at its spaces), in the player's language */
const tip = l => str(l);
const OVERLAY_LABELS = { lanes: T('overlay.lanes'), junctions: T('overlay.junctions'), walks: T('overlay.walks'), minds: T('overlay.minds'), boxes: T('overlay.boxes'), perf: T('overlay.perf') };
const OVERLAY_HELP = { lanes: T('overlay.lanes_tip'), junctions: T('overlay.junctions_tip'), walks: T('overlay.walks_tip'), minds: T('overlay.minds_tip'), boxes: T('overlay.boxes_tip'), perf: T('overlay.perf_tip') };
// a knob's value as it reads best: whole numbers as they are, small ones to two places
const fmt = (k) => v => (k.step >= 1 || Number.isInteger(k.def) && Number.isInteger(v) ? String(Math.round(v)) : (+v).toFixed(v < 10 ? 2 : 1));

/** one section's knobs, a slider each (its about as the tip) */
export function knobScreen(app, section) {
  const items = knobs(section).filter(k => typeof k.def === 'number').map(k => ({ kind: 'slider', label: up(k.line.label), help: k.line.about ? tip(k.line.about) : k.id, min: k.min, max: k.max,
    step: k.step || +((k.max - k.min) / 100).toPrecision(2), get: () => TUNE[k.id], set: v => tuneSet(k.id, v), format: fmt(k) }));
  return { id: 'dev-knobs', title: up(sectionLine(section).name), color: UI.pink, w: 440, tips: true, list: new List({ id: 'dev-knobs-' + section, items, color: UI.pink }) };
}

export function devScreen(app, o) {
  const S = app.ui.screens, W = o.world || {}, G = o.go || {}, say = s => { if (o.toast) o.toast(s); };
  const tuning = new List({ id: 'dev-tuning', color: UI.pink, items: [
    ...sections().map(sec => ({ label: up(sectionLine(sec).name), right: String(knobs(sec).length), help: tip(sectionLine(sec).about), act: () => S.open(knobScreen(app, sec)) })),
    { label: T('tuning.save'), help: tip(T('tuning.save_tip')), act: () => { const n = Object.keys(tuneSave()).length; say(n ? T('tuning.saved', { count: n }) : T('tuning.nothing')); } },
    { label: T('tuning.defaults'), help: tip(T('tuning.defaults_tip')), act: () => S.open(confirmScreen(S, { title: T('tuning.defaults_q'), yes: T('tuning.defaults_yes'), onYes: () => { tuneReset(); say(T('tuning.defaults_done')); } })) }] });
  const overlays = new List({ id: 'dev-overlays', color: UI.pink, items: OVERLAY_KINDS.map(k => ({ kind: 'toggle', label: OVERLAY_LABELS[k], help: tip(OVERLAY_HELP[k]), get: () => !!o.overlays.flags[k], set: v => { o.overlays.flags[k] = !!v; } })) });
  let poi = 0, veh = 0;
  const world = new List({ id: 'dev-world', color: UI.pink, items: [
    W.hour && { kind: 'slider', label: T('world.hour'), help: tip(T('world.hour_tip')), min: 0, max: 23, step: 1, get: () => Math.floor(W.hour()), set: v => W.setHour(v), format: v => T('world.hour_at', { hour: String(v).padStart(2, '0') }) },
    W.weathers && { kind: 'choice', label: T('world.weather'), help: tip(T('world.weather_tip')), get: () => W.weather(), set: v => W.setWeather(v), options: W.weathers.map(s => [s, s]) },
    W.stars && { kind: 'slider', label: T('world.wanted'), help: tip(T('world.wanted_tip')), min: 0, max: 5, step: 1, get: () => W.stars(), set: v => W.setStars(v), format: v => (v ? T('world.stars', { count: v }) : T('world.stars_none')) },
    W.pois && W.pois.length && { kind: 'choice', label: T('world.place'), help: tip(T('world.place_tip')), get: () => poi, set: v => { poi = v; }, options: W.pois.map((p, i) => [i, p]) },
    W.pois && W.pois.length && { label: T('world.teleport'), help: tip(T('world.teleport_tip')), act: () => { S.closeAll(); W.teleport(W.pois[poi]); } },
    W.vehicles && W.vehicles.length && { kind: 'choice', label: T('world.vehicle'), help: tip(T('world.vehicle_tip')), get: () => veh, set: v => { veh = v; }, options: W.vehicles.map((d, i) => [i, d]) },
    W.vehicles && W.vehicles.length && { label: T('world.spawn'), help: tip(T('world.spawn_tip')), act: () => { S.closeAll(); W.spawn(W.vehicles[veh]); } },
  ].filter(Boolean) });
  let mi = 0, st = 0, ai = 0, lv = 1, zi = 0;
  const M = G.missions || [], A = G.activities || [], Z = G.zones || [], stages = () => (M[mi] ? M[mi].stages : []);
  const go = new List({ id: 'dev-go', color: UI.pink, items: [
    M.length && { kind: 'choice', label: T('go.mission'), help: tip(T('go.mission_tip')), get: () => mi, set: v => { mi = v; st = 0; }, options: M.map((m, i) => [i, m.title]) },
    M.length && { kind: 'choice', label: T('go.stage'), help: tip(T('go.stage_tip')), get: () => st, set: v => { st = v; }, get options() { return stages().map((s, i) => [i, s]); } },
    M.length && { label: T('go.start_mission'), act: () => { S.closeAll(); G.start(M[mi].id, { stage: stages()[st] || null }); } },
    A.length && { kind: 'choice', label: T('go.activity'), get: () => ai, set: v => { ai = v; lv = 1; }, options: A.map((a, i) => [i, a.title]) },
    A.length && { kind: 'choice', label: T('go.level'), get: () => lv, set: v => { lv = v; }, get options() { return Array.from({ length: (A[ai] && A[ai].levels) || 1 }, (_, i) => [i + 1, String(i + 1)]); } },
    A.length && { label: T('go.start_activity'), act: () => { S.closeAll(); G.start(A[ai].id, { activity: true, level: lv }); } },
    Z.length && { kind: 'choice', label: T('go.zone'), help: tip(T('go.zone_tip')), get: () => zi, set: v => { zi = v; }, options: Z.map((z, i) => [i, z]) },
    Z.length && { label: T('go.zone_go'), act: () => { S.closeAll(); G.zone(Z[zi]); } },
    ...(G.districts || []).map(d => ({ label: T('go.district', { district: d.name }), help: tip(T('go.district_tip')), act: () => { S.closeAll(); d.go(); } })),
  ].filter(Boolean) });
  return tabbedScreen({ id: 'dev', title: T('title'), color: UI.pink, w: 420, back: o.back, tabs: [
    { id: 'tuning', label: T('tab.tuning'), page: { list: tuning, tips: true } },
    { id: 'overlays', label: T('tab.overlays'), page: { list: overlays, tips: true } },
    { id: 'world', label: T('tab.world'), page: { list: world, tips: true } },
    { id: 'go', label: T('tab.go'), page: { list: go, tips: true } }] });
}

// The player's settings (PLAN.md 8.18): the engine's own store (game.settings: saved under the game's id, apart from the
// save and the tuning, and applied as they load) with MOTOR's added to it. The settings screen shows them in five tabs:
//   CONTROLS: the stick's dead zone, invert, vibration, a DualSense's haptics, the button symbols, then the layout and each context's bindings;
//   DISPLAY: the default view, Auto-rail, Sharp MODE 7, the HUD size, subtitles, colourblind markers, and the engine's
//            screen shake, flashes and reduced motion;
//   AUDIO: the engine's sound, master volume, music and effects, and the radio's volume and its DJ chatter;
//   GAME: difficulty, aim assist, autosave;
//   ACCESS: hold or toggle for sprint, aim, crouch and the wheels (the HumanController latches a toggled one).
// Presentation and comfort only, but for difficulty and aim assist, which the player chooses for the simulation they
// play (a bot's runs and the tests keep the defaults).
import { tuneSet } from '../core/tune.js';
import { PROMPTS } from '../input/prompts.js';
import { SCHEMES, startingScheme } from '../input/bindings.js';
import { MARKERS } from './radar.js';
import { lines, str, up } from '../text/lines.js';
import LINES from './settings.lines.json' with { type: 'json' };
const T = lines(LINES, 'settings');   // (its words: settings.lines.json, U6)

/** the tabs, each one's label a Line (it becomes text where it is drawn) */
export const SETTING_TABS = [
  { id: 'controls', label: T('tab.controls'), keys: ['controlScheme', 'deadzone', 'invertY', 'rumble', 'haptics', 'promptStyle'] },
  { id: 'display', label: T('tab.display'), keys: ['defaultView', 'quality', 'freeCamera', 'autoRail', 'sharpSide7', 'hudSize', 'subtitles', 'colorblind', 'speedometer', 'shake', 'flashes', 'motion'] },
  { id: 'audio', label: T('tab.audio'), keys: ['sound', 'volume', 'music', 'radio', 'effects', 'djChatter'] },
  { id: 'game', label: T('tab.game'), keys: ['difficulty', 'aimAssist', 'autosave'] },
  { id: 'access', label: T('tab.access'), keys: ['holdSprint', 'holdAim', 'holdCrouch', 'holdWheel'] },
];
/** the damage the player takes, by difficulty */
export const DIFFICULTY = { easy: .7, normal: 1, hard: 1.35 };
/** the actions a toggle setting latches (ACCESS) */
/** the Graphics setting's knobs: [knob, Full, Fast]. Full is the look as made; Fast trades the light's grain, the crowd's
 *  animation rate and the rain's density for frame time (drawing only: the simulation is the same either way) */
export const QUALITY = [['lightRes', 2, 3], ['depthLightRes', 4, 6], ['crowdEvery', 4, 6], ['rainDrops', 1, .5]];
export const HOLDS = { holdSprint: ['sprint'], holdAim: ['aim'], holdCrouch: ['crouch'], holdWheel: ['wheel', 'switch'] };
// the engine's settings as the 10-foot screen names them, and their tips (the screen's words, MOTOR's lines)
const LABELS = { deadzone: T('deadzone'), invertY: T('invert_y'), rumble: T('rumble'), volume: T('volume'), sound: T('sound'), music: T('music'), effects: T('effects'), shake: T('shake'), flashes: T('flashes'), motion: T('motion') };
const TIPS = { deadzone: T('deadzone.help'), invertY: T('invert_y.help'), rumble: T('rumble.help'), volume: T('volume.help'), sound: T('sound.help'), music: T('music.help'), effects: T('effects.help'),
  shake: T('shake.help'), flashes: T('flashes.help'), motion: T('motion.help') };
// the control schemes' names (bindings.js's SCHEMES; one not named here shows its own label)
const SCHEME_NAMES = { modern: T('control_scheme.modern'), original: T('control_scheme.original') };

/** add MOTOR's settings to the game's store (once; their saved values load and apply). Their labels, tips and choices'
 *  names are Lines: the store keeps them, the settings screen shows them (settingRows) */
export function defineSettings(game) {
  const S = game.settings; if (!S || !S.define) return null;
  const def = sp => { if (!S.spec(sp.key)) S.define(sp); };
  def({ key: 'controlScheme', group: 'Controller', label: T('control_scheme'), type: 'select', value: startingScheme(), options: Object.entries(SCHEMES).map(([id, s]) => [id, SCHEME_NAMES[id] || s.label]),
    help: T('control_scheme.help'), apply: (g, v) => { if (g.bindings) g.bindings.setScheme(v); } });
  def({ key: 'promptStyle', group: 'Controller', label: T('prompt_style'), type: 'select', value: 'auto',
    options: [['auto', T('prompt_style.auto')], ['playstation', T('prompt_style.playstation')], ['xbox', T('prompt_style.xbox')], ['nintendo', T('prompt_style.nintendo')], ['keyboard', T('prompt_style.keyboard')]],
    help: T('prompt_style.help'), apply: (g, v) => { PROMPTS.keys = v === 'keyboard'; if (g.input) g.input.glyphs = v === 'keyboard' ? 'auto' : v; } });
  def({ key: 'haptics', group: 'Controller', label: T('haptics'), type: 'toggle', value: true, help: T('haptics.help'),
    apply: (g, v) => { const H = g.haptics; if (!H) return; if (v) H.connect(true); else H.close(); } });   // (a key or a click grants the browser's prompt; a pad's button can't)
  def({ key: 'defaultView', group: 'Display', label: T('default_view'), type: 'select', value: 'iso', options: [['iso', T('default_view.iso')], ['top', T('default_view.top')], ['side7', T('default_view.side7')], ['chase', T('default_view.chase')]], help: T('default_view.help') });
  def({ key: 'freeCamera', group: 'Display', label: T('free_camera'), type: 'toggle', value: false, help: T('free_camera.help'),
    apply: (g, v) => tuneSet('freeCam', v ? 1 : 0) });
  def({ key: 'autoRail', group: 'Display', label: T('auto_rail'), type: 'toggle', value: true, help: T('auto_rail.help'), apply: (g, v) => tuneSet('autoRail', v ? 1 : 0) });
  def({ key: 'quality', group: 'Display', label: T('quality'), type: 'select', value: 'full', options: [['full', T('quality.full')], ['fast', T('quality.fast')]], help: T('quality.help'), apply: (g, v) => { for (const [k, full, fast] of QUALITY) tuneSet(k, v === 'fast' ? fast : full); } });
  def({ key: 'sharpSide7', group: 'Display', label: T('sharp_side7'), type: 'toggle', value: false, help: T('sharp_side7.help') });
  def({ key: 'hudSize', group: 'Display', label: T('hud_size'), type: 'select', value: 0, options: [[0, T('hud_size.standard')], [1, T('hud_size.large')], [2, T('hud_size.huge')]], help: T('hud_size.help') });
  def({ key: 'subtitles', group: 'Display', label: T('subtitles'), type: 'toggle', value: true, help: T('subtitles.help') });
  def({ key: 'speedometer', group: 'Display', label: T('speedometer'), type: 'toggle', value: false, help: T('speedometer.help') });
  def({ key: 'colorblind', group: 'Display', label: T('colorblind'), type: 'toggle', value: false, help: T('colorblind.help'), apply: (g, v) => { MARKERS.cvd = !!v; } });
  def({ key: 'radio', group: 'Sound', label: T('radio'), type: 'slider', value: .8, help: T('radio.help') });
  def({ key: 'djChatter', group: 'Sound', label: T('dj_chatter'), type: 'toggle', value: true, help: T('dj_chatter.help') });
  def({ key: 'difficulty', group: 'Game', label: T('difficulty'), type: 'select', value: 'normal', options: [['easy', T('difficulty.easy')], ['normal', T('difficulty.normal')], ['hard', T('difficulty.hard')]], help: T('difficulty.help') });
  def({ key: 'aimAssist', group: 'Game', label: T('aim_assist'), type: 'select', value: 'standard', options: [['off', T('aim_assist.off')], ['low', T('aim_assist.low')], ['standard', T('aim_assist.standard')]], help: T('aim_assist.help') });
  def({ key: 'autosave', group: 'Game', label: T('autosave'), type: 'toggle', value: true, help: T('autosave.help') });
  const holds = [['hold', T('hold')], ['toggle', T('toggle')]];
  for (const [k, label, help, v] of [['holdSprint', T('hold_sprint'), T('hold_sprint.help'), 'hold'], ['holdAim', T('hold_aim'), T('hold_aim.help'), 'hold'], ['holdCrouch', T('hold_crouch'), T('hold_crouch.help'), 'toggle'],
    ['holdWheel', T('hold_wheel'), T('hold_wheel.help'), 'hold']]) def({ key: k, group: 'Access', label, type: 'select', value: v, options: holds, help });
  return S;
}
/** a setting's value, or its fallback where the store or the setting is missing (headless, a test) */
export function setting(game, key, fallback) { const S = game && game.settings; if (!S || !S.spec || !S.spec(key)) return fallback; const v = S[key]; return v === undefined ? fallback : v; }
/** how strong a full-screen flash may be (0..1): the engine's SCREEN FLASHES, softer again with REDUCE MOTION (as the
 *  engine's own game.flash does); MOTOR's own flashes, lightning and the photo shutter, are drawn at this */
export function flashScale(game) { const k = Math.max(0, Math.min(1, +setting(game, 'flashes', 1) || 0)); return game && game.reduceMotion ? k * .4 : k; }
/** the actions a toggle latches now (the ACCESS tab) */
export function toggled(game) { const out = new Set(); for (const [k, acts] of Object.entries(HOLDS)) if (setting(game, k, k === 'holdCrouch' ? 'toggle' : 'hold') === 'toggle') for (const a of acts) out.add(a); return out; }
/** the List rows for settings by key (those the store has): a toggle, a slider or a left-right choice each, with its tip.
 *  A spec's words may be text or Lines (MOTOR's, the engine's, a game's): the label and the choices' names in capitals
 *  (up), the tip as text (the screen wraps it at its spaces), each in the player's language as the screen is made */
export function settingRows(game, keys) {
  const S = game.settings, out = [];
  for (const key of keys) {
    const sp = S && S.spec && S.spec(key); if (!sp) continue;
    const label = up(LABELS[key] || sp.label || key), help = str(TIPS[key] || sp.help || ''), get = () => S[key], set = v => S.set(key, v);
    if (sp.type === 'toggle') out.push({ kind: 'toggle', key, label, help, get, set });
    else if (sp.type === 'slider') { const min = sp.min ?? 0, max = sp.max ?? 1; out.push({ kind: 'slider', key, label, help, get, set, min, max, step: sp.step || (max - min) / 20, format: max <= 1 ? v => T('percent', { n: Math.round(v * 100) }) : v => String(+v.toFixed(2)) + str(sp.unit || '') }); }
    else if (sp.type === 'select') out.push({ kind: 'choice', key, label, help, get, set, options: (sp.options || []).map(o => (Array.isArray(o) ? [o[0], up(o[1])] : [o, up(String(o))])) });
  }
  return out;
}
/** every setting of the tabs back to its default */
export function resetSettings(game, keys) { const S = game.settings; if (!S || !S.spec) return; for (const k of keys) if (S.spec(k)) S.set(k, S.default(k)); }

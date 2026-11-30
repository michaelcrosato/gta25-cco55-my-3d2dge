// The Proving Ground's UI gallery and jukebox (PLAN.md 8.23): every 10-foot screen the game shows, opened one at a time
// over the Proving Ground's town (the play scene's own, its HUD under them), in each glyph set (PlayStation, Xbox,
// Nintendo, the keyboard's keys); and the jukebox: every station, every song and every effect, to hear.
//   - the gallery is a screen of its own: SCREENS (GLYPHS picks the set; a row each opens its screen, back returns),
//     STATIONS, SONGS and EFFECTS (confirm plays one; the same again stops it);
//   - ?selftest=1 opens every screen in every glyph set and checks each drawn frame against the 10-foot rules
//     (auditRecord: tools/ui-audit.mjs's), then has every station's segments laid out, every song composed with notes
//     in it, and every effect defined and played.
// Its words are developer lines (ui-zone.lines.json, U6: dev.proving.ui. ids): each stop's name in the gallery a Line (a
// settings tab's or a context's own words inside it), the stop's key in the self-test's report its own; the stations'
// and songs' words are the content's.
import { all, get, handle, List, UI, tabbedScreen, settingsScreen, layoutScreen, rebindScreen, slotsScreen, guideScreen, confirmScreen, devScreen, knobScreen, sections, Overlays,
  REBIND, SETTING_TABS, PROMPTS, auditRecord, stationTimeline, parseSong, compose, Sequencer, SOUNDS, WEATHERS, lines, str, up } from '../../motor/index.js';
import { labZone } from './lab-zones.js';
import { creditsScreen } from '../ui/credits.js';
import { GUIDE } from '../ui/guide.js';
import LINES from './ui-zone.lines.json' with { type: 'json' };

const T = lines(LINES, 'dev.proving.ui');   // (its words: ui-zone.lines.json, U6)
const STYLES = [['playstation', T('glyph.playstation')], ['xbox', T('glyph.xbox')], ['nintendo', T('glyph.nintendo')], ['keyboard', T('glyph.keyboard')]];
const PAUSE = { map: T('stop.pause_map'), brief: T('stop.pause_brief'), stats: T('stop.pause_stats'), settings: T('stop.pause_settings'), help: T('stop.pause_help') };
// a jukebox song's notes: one written by hand as it is, one of a station's composed as the radio composes it
const songOf = q => parseSong(q.spec || compose(q.st.genre, (q.st.seed || 1) * 7919 + 104729 + q.i * 31, q.title));
// every screen: [its key (the self-test's report's), its name (a Line), how to open it] (over the gallery: back comes home)
function stops(app, play) {
  const S = app.ui.screens, C = handle.career, p = () => handle.crew.ped;
  return [
    ['the HUD', T('stop.hud'), null],
    ...SETTING_TABS.map((t, i) => ['settings: ' + t.id, T('stop.settings', { tab: t.label }), () => S.open(settingsScreen(app, { tab: i }))]),
    ['button layout', T('stop.layout'), () => S.open(layoutScreen(app))],
    ...REBIND.map(([ctx, name]) => ['rebind ' + ctx, T('stop.rebind', { name }), () => S.open(rebindScreen(app, ctx))]),
    ['save slots', T('stop.save'), () => C.saveScreen()],
    ['load slots', T('stop.load'), () => S.open(slotsScreen(app, { mode: 'load', saves: C.saves, onLoad: () => S.back() }))],
    ['how to play', T('stop.guide'), () => S.open(guideScreen(app, { id: 'help', title: T('guide'), topics: GUIDE }))],
    ['a help page', T('stop.guide_page'), () => { S.open(guideScreen(app, { id: 'help', title: T('guide'), topics: GUIDE })); S.top.list.items[0].act(); }],
    ['credits & about', T('stop.credits'), () => S.open(creditsScreen())],
    ['a question', T('stop.question'), () => S.open(confirmScreen(S, { title: T('question.q'), lines: [T('question.lost')], yes: T('question.yes'), onYes: () => S.back() }))],
    ...['map', 'brief', 'stats', 'settings', 'help'].map(t => ['pause: ' + t, PAUSE[t], () => S.open(play.pauseScreen(t))]),
    ['phone', T('stop.phone'), () => C.phone()], ['phone: contacts', T('stop.phone_contacts'), () => C._contacts()], ['phone: cabs', T('stop.phone_cabs'), () => C._cabs()],
    ['phone: texts', T('stop.phone_texts'), () => C._texts()], ['phone: jobs', T('stop.phone_jobs'), () => C._jobs()],
    ['a job\'s card', T('stop.job_card'), () => C._jobCard(all('missions')[0])], ...(all('activities').length ? [['an activity\'s card', T('stop.activity_card'), () => C._activityCard(all('activities')[0])]] : []),
    ['a shop', T('stop.shop'), () => C._shopCard(get('shops', 'lead-farm') || all('shops')[0], { ped: p() })],
    ['the dev menu', T('stop.dev'), () => S.open(devScreen(app, { overlays: new Overlays(), world: { hour: () => 12, setHour: () => {}, weather: () => 'clear', weathers: WEATHERS, setWeather: () => {}, stars: () => 0, setStars: () => {} }, go: { zones: all('provingZones').map(z => z.id), zone: () => {} } }))],
    ['a tuning page', T('stop.tuning'), () => S.open(knobScreen(app, sections()[0]))],
  ];
}
// the symbols: a pad family (shown as if a pad were in use), or the keys
function glyphs(app, style) { const I = app.game.input; PROMPTS.keys = style === 'keyboard'; if (style !== 'keyboard') { I.glyphs = style; I.lastDevice = 'gamepad'; } else I.lastDevice = 'keyboard'; }

labZone('ui', T('title'), {
  hold: { trafficCars: 8, crowdDensity: .5 },
  enter: (app, play) => {
    const S = app.ui.screens, I = app.game.input, Z = { style: 'playstation', kept: { keys: PROMPTS.keys, glyphs: I.glyphs, dev: I.lastDevice }, seq: null, playing: null, results: [], self: app.links.query.get('selftest') === '1' };
    const list = stops(app, play);
    const songs = [...all('stations').flatMap(st => (st.songs || []).map((q, i) => ({ st, i, title: q.title, artist: q.artist }))),
      ...all('songs').map(q => ({ st: get('stations', q.station) || { id: q.station, name: q.station }, i: q.id, title: q.title, artist: q.artist, spec: q }))];   // (the composer's, then def('songs')'s: written by hand)
    const A = () => { const a = app.game.audio; if (a && a.bus && !a.ctx && !a.failed) a.bus('sfx'); return a && a.ready && a.ctx ? a : null; };   // (the context made at a key or a tap)
    const stop = () => { if (Z.playing) { Z.playing.q.stop(); Z.playing = null; } };
    const playSong = (key, song) => { const a = A(); if (!a) return; if (Z.playing && Z.playing.key === key) return stop(); stop(); Z.seq ||= new Sequencer(a.ctx, a.bus('music')); Z.playing = { key, q: Z.seq.play(song, { loop: true }) }; };
    const sfx = name => { const a = A(); if (!a) return; for (const [k, v] of Object.entries(SOUNDS)) if (!a.presets || !a.presets[k]) a.define(k, v); a.sfx(name); };
    const effects = [...Object.keys(app.game.audio && app.game.audio.presets || {}), ...Object.keys(SOUNDS)].filter((k, i, a) => a.indexOf(k) === i);
    Z.stops = list; Z.effects = effects; Z.songs = songs;
    const screens = new List({ id: 'gallery', color: UI.pink, items: [
      { kind: 'choice', label: T('glyphs'), help: str(T('glyphs_tip')), get: () => Z.style, set: v => { Z.style = v; glyphs(app, v); }, options: STYLES.map(([v, l]) => [v, up(l)]) },   // (a choice's names and a row's tip: text, as the kit takes them)
      ...list.map(([, name, open]) => ({ label: name, act: () => { if (open) open(); else { Z.hudT = 5; S.closeAll(); } } }))] });   // (the HUD: five seconds with nothing over it)
    const stations = new List({ id: 'jukebox-stations', color: UI.pink, items: all('stations').map(st => ({ label: st.name, right: st.freq || '', help: str(st.about || st.genre), act: () => { const tl = stationTimeline(st); playSong('station:' + st.id, tl.segs[0].song); } })) });
    const songList = new List({ id: 'jukebox-songs', color: UI.pink, items: songs.map(q => ({ label: up(q.title), right: q.st.name, help: str(q.artist || ''), act: () => playSong('song:' + q.st.id + q.i, songOf(q)) })) });
    const fx = new List({ id: 'jukebox-effects', color: UI.pink, items: effects.map(k => ({ label: k.replace(/([A-Z])/g, ' $1').toUpperCase(), act: () => sfx(k) })) });   // (an effect: its id, spaced)
    Z.gallery = () => Object.assign(tabbedScreen({ id: 'gallery', title: T('gallery'), color: UI.pink, w: 400, back: () => true,
      tabs: [{ id: 'screens', label: T('tab.screens'), page: { list: screens, tips: true } }, { id: 'stations', label: T('tab.stations'), page: { list: stations } }, { id: 'songs', label: T('tab.songs'), page: { list: songList } }, { id: 'effects', label: T('tab.effects'), page: { list: fx } }] }), { sticky: true });   // (the zone is the gallery: back and Options leave it up)
    Z.home = () => { S.closeAll(); if (handle.career) handle.career.card = null; if (!Z.self) S.open(Z.gallery()); };
    Z.stopMusic = stop;
    glyphs(app, Z.style); Z.home();
    return Z;
  },
  update: (dt, app, play, Z) => {
    if (Z.style !== 'keyboard') app.game.input.lastDevice = 'gamepad';   // (the pad's symbols while the gallery shows them, whatever was pressed)
    if (Z.seq) Z.seq.tick();
    if (Z.hudT > 0) Z.hudT -= dt; else if (!Z.self && !app.ui.screens.isOpen) Z.home();   // (the gallery is always under what it opened)
  },
  exit: (app, play, Z) => { Z.stopMusic(); const I = app.game.input; PROMPTS.keys = Z.kept.keys; I.glyphs = Z.kept.glyphs; I.lastDevice = Z.kept.dev; },
  hud: (app, play, Z) => [T('hud', { glyphs: Z.style.toUpperCase(), screens: String(Z.stops.length), stations: String(all('stations').length), songs: String(Z.songs.length), effects: String(Z.effects.length) }),   // (the glyph set and what plays: their ids)
    ...(Z.playing ? [T('playing', { what: Z.playing.key.toUpperCase() })] : [])],
  snapshot: (app, play, Z) => ({ ui: Z.results.length, failed: Z.results.filter(r => r.bad.length).map(r => r.name) }),
  // ?selftest=1: each screen opened in each glyph set, its frame audited three frames on; then the jukebox's songs and
  // effects
  selftest: (st, app, play, Z) => {
    const S = app.ui.screens, Q = Z.T || (Z.T = { k: -1, wait: 0, order: STYLES.flatMap(([style]) => Z.stops.map(([name, , open]) => ({ style, name, open }))) });
    if (Q.k >= 0 && Q.k < Q.order.length) {
      if (++Q.wait < 4) return null;
      const s = Q.order[Q.k], R = app.ui.record(), bad = s.threw ? ['it threw: ' + s.threw] : auditRecord(R);
      if (s.open && !R.screen && !s.threw) bad.unshift('nothing open');
      Z.results.push({ name: `${s.style} ${s.name}`, screen: R.screen, bad });
    }
    if (++Q.k < Q.order.length) {
      const s = Q.order[Q.k]; S.closeAll(); if (handle.career) handle.career.card = null; glyphs(app, s.style); Z.style = s.style;
      try { if (s.open) s.open(); } catch (e) { s.threw = e.message; }
      Q.wait = 0; return null;
    }
    S.closeAll();
    // the jukebox: every station laid out (a segment at least, every song with notes), every effect defined and played
    let segs = 0, empty = [], fx = 0, fxBad = [];
    for (const stn of all('stations')) { const tl = stationTimeline(stn); segs += tl.segs.length; for (const q of tl.segs) if (!q.song || !q.song.length) empty.push(`${stn.id}: ${q.kind}`); }
    const a = app.game.audio;
    for (const k of Z.effects) { try { if (SOUNDS[k] && a && a.define) a.define(k, SOUNDS[k]); if (a && a.sfx) a.sfx(k, { vol: 0 }); fx++; } catch (e) { fxBad.push(k); } }
    const failed = Z.results.filter(r => r.bad.length);
    const checks = [{ check: `${Z.stops.length} screens x ${STYLES.length} glyph sets audited`, value: `${Z.results.length - failed.length}/${Z.results.length} clean`, ok: !failed.length && Z.results.length === Q.order.length },
      ...failed.map(r => ({ check: r.name, value: r.bad.slice(0, 2).join('; '), ok: false })),
      { check: 'stations laid out, every segment with music', value: `${all('stations').length} stations, ${segs} segments`, ok: !empty.length && segs > 0 },
      { check: 'songs composed', value: Z.songs.length, ok: Z.songs.every(q => songOf(q).length > 0) },
      { check: 'effects played', value: `${fx}/${Z.effects.length}`, ok: !fxBad.length }];
    return { ok: checks.every(c => c.ok), checks };
  },
});

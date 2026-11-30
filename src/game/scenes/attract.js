// The attract mode (PLAN.md 8.20, 9.11): after TUNE.attractIdle seconds without input on the title or a menu opened from
// it (and at once on a kiosk), the game plays itself. Each reel in a fresh city, its district's (Lowtown's; Ironside's
// for CROP DUSTER, EXPANSION.md X4; Glass Heights' for THE STRIP, X7): the play scene in its demo mode (the attract seed
// plus the reel's count, its own state objects, a blank save never written, no stats or records kept), the rumble off,
// sound only if the browser already let it play. MOTOR's Director runs the show: the reels (src/game/reels/) played by
// the mission bot, a card every two or three (the title card, HOW TO PLAY, LOWTOWN'S MOST WANTED:
// src/game/ui/attract-cards.js), the camera plan and its captions, the watchdog. Over it: the logo's bug with its DEMO
// badge, PRESS ANY BUTTON blinking.
//   Out: any input from any device (a key, bound or not; the mouse moved, a click, the wheel; a pad's button, stick or
// trigger) is consumed, and the title follows in the same step (a .15 s fade); what woke it does nothing there, and
// the title's idle clock starts again. On a kiosk (?kiosk=1, or a phone or tablet: a coarse pointer and nothing else) a
// tap stays in the demo: the menu button (top right) opens a small overlay (sound, volume, the view, About), anywhere
// else says BEST WITH A CONTROLLER (at most every TUNE.attractTapNote s); a key or a controller (pressed, or newly
// connected) opens the title and normal play. #attract starts here; #attract/<reel> plays that one reel over and over
// (no cards: the reels' tests and tools/record-attract.mjs).
import { E, def, all, get, expose, TUNE, knob, RNG, resetActorIds, Director, wokeBy, List, UI, settingRows, hudLayout, lines, str, up, lineMore, lineTall } from '../../motor/index.js';
import { PLAY } from './play.js';
import { drawCard } from '../ui/attract-cards.js';
import { creditsScreen } from '../ui/credits.js';
import { makeSaves } from '../save.js';
import LINES from './attract.lines.json' with { type: 'json' };
const T = lines(LINES, 'attract');   // (its words: attract.lines.json, U6)

knob('Attract', 'attractSeed', 'The demo\'s first seed', 2600, 1, 999999, 1, 'The first reel\'s world (each after it: plus one; ?seed= gives another)');
knob('Attract', 'attractTapNote', 'A kiosk\'s note at most every', 30, 5, 120, 1, 'Seconds between BEST WITH A CONTROLLER notes when the screen is tapped');
const CARDS = ['title', 'howto', 'wanted'], FADE = .35, KIOSK_LEFT = 45, VIEWS = ['auto', 'iso', 'top', 'side7'];

/** LOWTOWN'S MOST WANTED's records from the save store's list: each slot's place (its label), or its slot, with its
 *  completion and cash (the card writes the name in capitals, 18 letters at most); a slot that won't read, (DAMAGED) */
export const wantedRecords = list => list.map(r => ({ name: r.damaged ? T('damaged') : r.label || (r.slot === 'auto' ? T('autosave') : T('slot', { slot: String(r.slot) })), completion: r.completion || 0, cash: r.cash || 0 }));

def('scenes', 'attract', {
  make(app) {
    const { game, activity, links, views } = app, U = app.ui.screens, L = app.ui.layer;
    let seed = 1, D = null, t = 0, t0 = 0, pads0 = 0, rumble = .6, leaving = null, built = false, card = null, fade = 0;
    let note = null, noteT = -1e9, viewStyle = 'auto', records = [];
    const play = PLAY.make(app, { seed: () => seed, view: v => host.view(v) });   // (view: a reel's m.view() through the show's VIEW choice)
    const host = {
      startReel(id, s) {
        seed = s; if (built) play.exit();
        play.enter({ district: (get('reels', id) || {}).district }); built = true; card = null; fade = FADE; exposeAll();   // (in the reel's district: Ironside's in Ironside)
        if (viewStyle !== 'auto') game.setView(viewStyle);
        play.career.startReel(id);
      },
      stopReel() { if (built && play.career) play.career.stopReel(); },
      card(id) { card = id; if (id === 'wanted') records = mostWanted(); },
      runtime: () => play.career.R,
      focus: () => play.focus(),
      view: v => { if (viewStyle === 'auto' && game.views.includes(v)) game.setView(v); },
      viewNow: () => views.active,
      inside: () => play.inside(),
      stars: () => play.stars(),
    };
    // the local records: each save slot's completion and cash (its label, or its slot: the card writes it in capitals,
    // 18 letters at most)
    function mostWanted() { try { return wantedRecords(makeSaves().list()); } catch { return []; } }
    // the kiosk's overlay: sound, volume, the view, About (over the demo, which goes on). (A choice's options and a row's
    // help as text, str() as the menu opens: MOTOR's choice row capitalises its option, and a tip is wrapped by its words)
    function kioskMenu() {
      const list = new List({ id: 'kiosk', items: [...settingRows(game, ['sound', 'volume']),
        { kind: 'choice', key: 'view', label: T('view'), help: str(T('view.help')), get: () => viewStyle, set: v => { viewStyle = v; if (v !== 'auto') game.setView(v); }, options: VIEWS.map(v => [v, str(T('view.' + v))]) },
        { label: T('about'), help: str(T('about.help')), act: () => U.open(creditsScreen({ tapBack: () => U.back() })) },   // (a phone's taps: the page, then back)
        { label: T('back'), act: () => U.back() }] });
      return { id: 'kiosk', title: T('menu'), w: 260, list, tips: true, legend: T('legend') };
    }
    // the kiosk's menu button, top right inside the safe area, where the HUD's weapon would be (a kiosk's demo draws none:
    // the margin over it, where the button had stood, is outside the safe area, and has no room for it where its word's
    // line is taller, a HUD size Huge or a language whose lines the device's font draws: it stood over the weapon):
    // [x, y, w, h] in UI pixels (its hit box a little larger)
    function menuRect() { const w = E.font.width(str(T('menu'))) + 18, s = L.safe, m = lineMore(1); return [L.W - s[0] - w, s[1], w, 13 + m]; }   // (as tall as its word: U6 P7)
    function leave(by) { leaving = by; U.closeAll(); game.input.consumeAll(); app.ui.layer.reset(); game.timeScale = 1; game.go('title', null, { fade: .15 }); }   // (timeScale: a reel's slow motion would stretch the fade out)
    function exposeAll() {
      expose('snapshot', () => ({ scene: 'attract', t: +t.toFixed(2), kiosk: !!app.kiosk, leaving, card, reel: D && D.now && D.now.kind === 'reel' ? D.now.id : null, seed, view: views.active,
        stage: built && play.career && play.career.R.stage ? play.career.R.stage.id : null, caption: D && D.caption ? str(D.caption.text) : null, note: note ? str(note.text) : null, menu: U.top ? U.top.id : null }));
      expose('director', D); expose('kioskButton', menuRect);
    }
    return {
      view: 'iso',
      get pausable() { return false; },   // (never paused: any input leaves it)
      enter(data) {
        const only = data && data.route && data.route[0] === 'attract' ? data.route[1] : null;
        t = 0; leaving = null; built = false; card = null; fade = 0; note = null; noteT = -1e9; viewStyle = 'auto'; records = [];
        activity.reset(); t0 = data && data.asked !== undefined ? Math.min(data.asked, game.input.clock) : game.input.clock; pads0 = null;   // (from when the title asked for it: an input during the fade leaves at once; the pads counted at the first step: the engine polls them in its tick)
        rumble = game.input.rumbleScale; game.input.rumbleScale = 0;   // (the rumble off)
        seed = links.query.get('seed') ? app.seed : TUNE.attractSeed;
        D = new Director({ reels: only ? [only] : all('reels').map(r => r.id), cards: only ? [] : CARDS, seed, host });
        exposeAll();
      },
      exit() {
        if (built) play.exit(); built = false;
        if (D) { D.dispose(); D = null; }
        game.input.rumbleScale = rumble; game.timeScale = 1;
        RNG.seed(app.seed); resetActorIds();   // (the streams and the actor ids as a boot leaves them: the demo never shapes a game)
      },
      update(dt) {
        t += dt; if (leaving) return;
        if (pads0 === null) pads0 = game.input.raw ? game.input.raw.pads.length : 0;
        const by = wokeBy(game.input, t0, pads0);
        if (by && (!app.kiosk || by === 'key' || by === 'pad')) { leave(by); return; }   // (a kiosk's taps stay in the demo)
        if (app.kiosk && app.ui.took && activity.idle() > KIOSK_LEFT) U.closeAll();   // (the kiosk left with its menu open: back to the bare demo)
        if (app.kiosk && !app.ui.took) {
          const p = L.poll(), b = menuRect();
          if (p.click && p.x !== null) {
            if (p.x >= b[0] - 4 && p.x <= b[0] + b[2] + 4 && p.y >= b[1] - 4 && p.y <= b[1] + b[3] + 4) U.open(kioskMenu());
            else if (t - noteT >= TUNE.attractTapNote) { note = { text: T('note'), t: 0 }; noteT = t; }
          }
        }
        if (note) { note.t += dt; if (note.t > 3) note = null; }
        if (fade > 0) fade = Math.max(0, fade - dt);
        D.update(dt);
        if (built && !card) play.update(dt);   // (a card holds the city still under it)
      },
      draw(r) { if (built) play.draw(r); },
      hud(P) {
        if (built && !card) play.hud(P);
        const cx = Math.round(P.W / 2), x0 = P.safe[0], y0 = P.safe[1], y1 = P.safe[3], g = P.g;
        // PRESS ANY BUTTON (drawn last) at the foot of the screen: under a card in the middle, the card laid out above it;
        // over a reel between the HUD's bars and a car's panel, in the middle where it fits there and as near it as the
        // room lets it stand where it doesn't (720p); on a screen whose foot has no room for it (a HUD size Huge, a phone
        // held upright), over the radar. A kiosk's note goes a line over it. band: the lines they take, which a card and
        // a reel's caption leave clear
        const press = T(app.kiosk ? 'press_kiosk' : 'press'), H = hudLayout(P), pw = P.width(press), lo = H.sx0 + 100, hi = H.sx1 - 152;
        let px = cx, py = y1 - 10 - H.m;
        if (!card && (cx - pw / 2 < lo || cx + pw / 2 > hi)) { if (hi - lo >= pw) px = Math.round(Math.max(lo + pw / 2, Math.min(hi - pw / 2, cx))); else py = H.radar[1] - H.R - 16 - H.m; }
        const ny = py - 16 - H.m, half = Math.max(pw, app.kiosk ? P.width(T('note')) : 0) / 2, band = [px - half, app.kiosk ? ny : py, px + half, py + lineTall(1)];
        if (card) drawCard(P, card, { app, records, t: D && D.now ? D.now.t : 0, press: band });
        if (fade > 0) P.fill(0, 0, P.W, P.H, '#05030c', fade / FADE);
        // the bug: the logo small and the DEMO badge, top left where the HUD's place and time would be (a card has its own)
        if (!card) {
          const tw = P.width(T('bug')), dw = Math.max(31, P.width(T('demo')) + 8), bw = tw + 13 + dw, m = lineMore(1);   // (as tall and wide as their words: U6 P7)
          P.fill(x0 - 3, y0 - 3, bw, 14 + m, '#05030c', .6);
          P.text(T('bug'), x0, y0, '#ffe066'); P.fill(x0 + tw + 6, y0 - 2, dw, 12 + m, '#ff3a30'); P.text(T('demo'), x0 + tw + 6 + Math.ceil(dw / 2), y0, '#ffffff', { align: 'center' });
        }
        // the caption: a reel's title (and what it shows), then each stage's
        const C = D && D.caption;
        if (C && !card) {   // (on a band of its own: over a lit sign it had blurred into the scene; under PRESS ANY BUTTON's line where it would meet it)
          const a = Math.min(1, C.t * 3, Math.max(0, (C.title ? 3.2 : 3.6) - C.t) * 2), sc = C.title ? 3 : 2, sub = C.sub ? up(C.sub) : '';
          if (a > 0) {
            const ms = lineMore(sc), w = Math.max(P.width(C.text, sc), sub ? P.width(sub) : 0) + 20, h = 7 * sc + ms + (sub ? 20 + lineMore(1) : 0) + 10;   // (as tall as the font makes its lines: U6 P7)
            let y = Math.round(P.H * .3); if (y - 7 < band[3] && y - 5 + h + 2 > band[1] && cx - w / 2 < band[2] && cx + w / 2 > band[0]) y = Math.ceil(band[3]) + 7;
            P.fill(cx - w / 2, y - 5, w, h, '#05030c', .72 * a);   // (dark enough that a billboard's neon behind it doesn't read through)
            g.globalAlpha = a; P.text(C.text, cx, y, C.title ? '#ffe066' : UI.ink, { align: 'center', scale: sc }); if (sub) P.text(sub, cx, y + 7 * sc + ms + 6, UI.dim, { align: 'center' }); g.globalAlpha = 1;
          }
        }
        if (Math.floor(t * 1.4) % 2 === 0) P.text(press, px, py, '#ffffff', { align: 'center' });
        if (note) P.text(note.text, px, ny, UI.cyan, { align: 'center' });
        if (app.kiosk) {   // (the menu button, top right)
          const [x, y, w, h] = menuRect();
          const b = y + (lineMore(1) >> 1); P.fill(x, y, w, h, '#1c1a34', .9); P.fill(x + 3, b + 3, 7, 1, UI.ink); P.fill(x + 3, b + 6, 7, 1, UI.ink); P.fill(x + 3, b + 9, 7, 1, UI.ink); P.text(T('menu'), x + 13, y + 3, UI.ink);   // (its bars by the middle of its word)
        }
      },
    };
  },
});

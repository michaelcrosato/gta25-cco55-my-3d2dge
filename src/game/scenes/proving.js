// The Proving Ground (PLAN.md 8.23): developer zones reached by deep link, #proving/<zone>, each a registered
// provingZones module (src/game/proving/). M1 brought 'scale' (spike S2), 'views' (S1, now the view lab) and 'pad'
// (S3); M3 the combat 'range'; the rest arrive with the systems they test. A perf readout shows on screen; ?perf=1
// records every frame's update and draw times for tools/perf.mjs. ?selftest=1 runs the zone's self-test (zone.selftest,
// called after each drawn frame with its own state until it returns { ok, checks }), published as __gtm.selftest for
// the e2e suite (tests/e2e/selftest.mjs). The title's EXTRAS opens the zone list (provingMenu); over a zone, Options, Esc,
// P or a browser back opens it again, with RESUME and BACK TO TITLE, the zone standing still under it.
// Its words, and the zones', are developer lines (proving.lines.json and each zone's beside it, U6: dev.proving. ids);
// a zone's hud() gives its readout's Lines, shown in the player's language where the box draws them.
import { E, def, get, all, expose, List, lines, str, up } from '../../motor/index.js';
import LINES from './proving.lines.json' with { type: 'json' };

const T = lines(LINES, 'dev.proving');   // (its words: proving.lines.json, U6)

/** PLAN.md 8.23's eight zones, in its order */
export const ZONES = ['handling', 'traffic', 'range', 'wanted', 'views', 'ui', 'bench', 'stress'];
/** the Proving Ground's menu: its zones (here: the zone it is opened over, with RESUME first and BACK TO TITLE last) */
export function provingMenu(app, o = {}) {
  const { game } = app, U = app.ui.screens, here = o.here || null;
  const leave = (scene, data) => { U.closeAll(); game.input.consumeAll(); game.go(scene, data); };
  const items = ZONES.filter(id => get('provingZones', id)).map(id => ({ label: up(get('provingZones', id).title), sub: id === here ? T('menu.here') : '', act: () => (id === here ? U.back() : leave('proving', { route: ['proving', id] })) }));
  if (here) { items.unshift({ label: T('menu.resume'), act: () => U.back() }); items.push({ label: T('menu.title'), act: () => leave('title') }); }
  return { id: 'proving', title: T('menu.head'), w: 260, list: new List({ id: 'proving', items }), pause: !!here, legend: here ? T('menu.legend_resume') : T('menu.legend_back') };
}

def('scenes', 'proving', {
  make(app) {
    const { game, views, links, stage } = app, U = app.ui.screens, B = app.bindings;
    const zones = new Map();
    let zone, id, rec, hud, selftest = null;
    const perfOn = links.query.get('perf') === '1';
    const openPause = () => { if (U.isOpen) return false; U.open(provingMenu(app, { here: id })); return true; };
    return {
      get pausable() { return !U.isOpen && !game.input.pressed('pause'); },   // (the engine's own pause only when the page goes away: ours, handed over in uiFrame)
      openPause: () => openPause(),
      back() { if (U.isOpen) { U.back(); return true; } return openPause(); },   // (a browser back: the menu)
      enter(data) {
        const want = data && data.route && data.route[1];
        id = get('provingZones', want) ? want : 'scale';
        if (!zones.has(id)) zones.set(id, get('provingZones', id).make(app));
        zone = zones.get(id);
        const world = zone.enter();
        rec = perfOn ? { update: [], render: [], frames: 0 } : null; hud = { draw: 0, update: 0 };
        expose('snapshot', () => ({ scene: 'proving', zone: id, view: views.active, ...zone.snapshot() }));
        expose('perf', () => ({ ...rec, ...zone.perf(), depth: stage.depth ? { ...stage.depth.stats } : null }));
        expose('yard', zone.handle ? zone.handle() : world);
        expose('zones', all('provingZones').map(z => z.id));
        game.stateHash = () => zone.stateHash();
        selftest = links.query.get('selftest') === '1' && zone.selftest ? { zone: id, frame: 0, result: null } : null;
        expose('selftest', selftest ? () => selftest.result : () => ({ zone: id, ok: null, note: 'no self-test asked (?selftest=1)' }));
      },
      exit() { if (zone && zone.exit) zone.exit(); },   // (a city zone puts its knobs back, its play scene away)
      update(dt) {
        if (!app.ui.took && (B.tap('pause', 'onFoot') || game.input.pressed('pause')) && openPause()) return;   // (Options, Esc, P)
        zone.update(dt);
      },
      hud(P) { if (zone && zone.uiHud) zone.uiHud(P); },   // (a zone's HUD on the UI layer)
      draw(r) {
        const st = game.stats; hud.draw += (st.renderMs - hud.draw) * .1; hud.update += (st.updateMs - hud.update) * .1;
        if (rec) { rec.update.push(+st.updateMs.toFixed(3)); rec.render.push(+st.renderMs.toFixed(3)); rec.frames++; }
        zone.draw(r);
        const d = stage.depth, said = [
          T('hud.head', { zone: up(get('provingZones', id).title), view: String(views.active).toUpperCase() }),
          zone.uiHud ? T('hud.perf_box', { draw: hud.draw.toFixed(1), update: hud.update.toFixed(1), items: String(d ? d.stats.items : st.items) })   // (the city zones' box is narrower)
            : d ? T('hud.perf_quads', { draw: hud.draw.toFixed(1), update: hud.update.toFixed(2), quads: String(d.stats.quads), items: String(d.stats.items) })
              : T('hud.perf', { draw: hud.draw.toFixed(1), update: hud.update.toFixed(2), items: String(st.items) }),
          ...zone.hud()];
        if (selftest && !selftest.result) { selftest.result = zone.selftest(selftest) || null; selftest.frame++; }
        if (selftest) said.push(selftest.result ? (selftest.result.ok ? T('hud.self_passed') : T('hud.self_failed')) : T('hud.self_running', { frame: String(selftest.frame) }));
        const shown = said.map(str);   // (the readout in the player's language, where it is drawn)
        // (the box sized to its lines; a zone with the play scene's HUD has it low in the middle, between the radar and the
        // vehicle's panel, its lines wrapped to fit: clear of the HUD's corners, its banner and the player)
        const side = !!zone.uiHud, maxW = side ? Math.round(r.bw * .44) : r.bw - 8, rows = side ? shown.flatMap((s, i) => E.font.wrap(s, maxW - 8, {}).map(t => [t, i])) : shown.map((s, i) => [s, i]);
        const bw = Math.min(maxW, Math.max(side ? 120 : 220, ...rows.map(([s]) => E.font.width(s) + 8))), bh = rows.length * 9 + 6, bx = side ? Math.round((r.bw - bw) / 2) : 4, by = side ? r.bh - bh - Math.round(r.bh * .13) : 4;
        r.overlay(g => { E.ui.box(g, bx, by, bw, bh, { alpha: .75 }); rows.forEach(([s, i], k) => E.font.text(g, s, bx + 4, by + 4 + k * 9, i ? '#d8e4f0' : '#ffe066')); });
      },
    };
  },
});

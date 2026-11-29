// The map screen (PLAN.md 8.18): the district as one big map on the UI layer, the pause's first tab. Pan with the left
// stick (the arrows or WASD, a mouse drag), zoom with L2/R2 (- and =, the wheel), △ the legend, ✕ a waypoint at the
// cross (a click: where it lands; ✕ on the waypoint takes it away), □ the blips by kind. The city is the radar's
// picture (a pixel a tile) drawn whole-pixel at each zoom; the blips keep their shapes and colours, and the name of the
// neighbourhood under the cross shows at the foot. A page for a screen with tabs (the pause) or a screen of its own.
//   mapPage(app, { city, turf, blips, player, waypoint, onWaypoint, filters, legend }) -> { body, bodyH, update, legend }
import { E } from '../engine.js';
import { UI } from './tenfoot.js';
import { cityImage, drawBlip } from './radar.js';
import { str, up, lines } from '../text/lines.js';
import { lineMore, lineStep, lineTall, cutTo } from '../text/measure.js';
import { chromeH } from './screens.js';
import LINES from './map.lines.json' with { type: 'json' };

const T = lines(LINES, 'map');   // (its words: map.lines.json, U6)

const ZOOMS = [1, 1.5, 2, 3, 4], PAN = 220;   // (zoom: times the whole map's fit; pan: UI pixels a second)

/** o: { city, turf, blips: () => [{ x, y, shape, color, label, cat }], player: () => ({ x, y, facing }),
 *  waypoint: () => [x, y] | null, onWaypoint([x, y] | null), filters: [[cat | 'all', label]], legend: [{ shape, color, label }] } */
export function mapPage(app, o) {
  const C = o.city, TS = C.T, B = app.bindings, filters = o.filters || [['all', T('all')]];
  const st = { cx: null, cy: null, z: 0, legend: false, filter: 0, drag: null, box: null, mouse: false, mx: 0, my: 0 };
  const view = () => { const b = st.box; if (!b) return null; const k = Math.min(b.w / C.w, b.h / C.h) * ZOOMS[st.z]; return { k, ox: b.x + b.w / 2 - st.cx / TS * k, oy: b.y + b.h / 2 - st.cy / TS * k }; };
  const toWorld = (sx, sy) => { const v = view(); return v ? [(sx - v.ox) / v.k * TS, (sy - v.oy) / v.k * TS] : null; };
  // the centre kept so the map fills the box where it can (a zoomed-out map sits in the middle)
  const clampCentre = () => {
    const b = st.box; if (!b) return; const k = Math.min(b.w / C.w, b.h / C.h) * ZOOMS[st.z], hw = b.w / 2 / k * TS, hh = b.h / 2 / k * TS, W = C.w * TS, H = C.h * TS;
    st.cx = hw * 2 >= W ? W / 2 : E.clamp(st.cx, hw, W - hw); st.cy = hh * 2 >= H ? H / 2 : E.clamp(st.cy, hh, H - hh);
  };
  const zoom = (d, at) => {
    const z = E.clamp(st.z + d, 0, ZOOMS.length - 1); if (z === st.z) return 'error';
    const before = at && toWorld(at[0], at[1]); st.z = z;
    if (before) { const v = view(); st.cx += (before[0] - ((at[0] - v.ox) / v.k * TS)); st.cy += (before[1] - ((at[1] - v.oy) / v.k * TS)); }   // (the point under the mouse stays put)
    clampCentre(); return 'move';
  };
  const target = () => st.mouse && st.box ? toWorld(st.mx, st.my) : [st.cx, st.cy];
  const setWaypoint = at => {
    const w = o.waypoint && o.waypoint(), v = view();
    if (w && v && Math.hypot((w[0] - at[0]) / TS * v.k, (w[1] - at[1]) / TS * v.k) < 8) { o.onWaypoint(null); return 'back'; }   // (✕ on the waypoint: gone)
    o.onWaypoint([Math.round(at[0]), Math.round(at[1])]); return 'confirm';
  };
  const shown = () => { const f = filters[st.filter][0]; return (o.blips ? o.blips() : []).filter(b => f === 'all' || b.cat === f); };
  const page = {
    id: 'map', w: 9999,
    get legend() { return str(T('legend')); },   // (as text: a screen with tabs joins its page's legend to its own)
    enter() { const p = o.player && o.player(); st.cx = p ? p.x : C.w * TS / 2; st.cy = p ? p.y : C.h * TS / 2; st.mouse = false; },
    // (the screen's legend on two lines: a line less; never under 80, or in a language whose lines are taller the room
    // its chrome leaves at HUD size Huge, never under its two lines of words: the panel's legend clear of the map's foot)
    bodyH: P => Math.max(lineMore(1) ? 2 * lineStep(1) + 4 : 80, P.safe[3] - P.safe[1] - chromeH(true) - 8 - (P.legendExtra || 0)),
    update(nav, mouse, dt) {
      if (st.cx === null) page.enter();
      let sound = null;
      const [dx, dy] = B.direction('menu'), k = view() ? view().k : 1;
      if (dx || dy) { st.cx += dx * PAN * dt / k * TS; st.cy += dy * PAN * dt / k * TS; st.mouse = false; clampCentre(); }
      if (B.tap('zoomIn', 'menu')) sound = zoom(1); if (B.tap('zoomOut', 'menu')) sound = zoom(-1);
      if (nav.secondary) { st.legend = !st.legend; sound = 'move'; }
      if (nav.tertiary) { st.filter = (st.filter + 1) % filters.length; sound = 'move'; }
      if (nav.confirm) sound = setWaypoint(target());
      // the mouse: over the map it is the cross; the wheel zooms where it points; a drag pans; a click (no drag) sets the waypoint
      const b = st.box, over = b && mouse.x !== null && mouse.x >= b.x && mouse.x < b.x + b.w && mouse.y >= b.y && mouse.y < b.y + b.h;
      if (over && mouse.moved) { st.mouse = true; st.mx = mouse.x; st.my = mouse.y; }
      if (over && mouse.wheel) sound = zoom(mouse.wheel < 0 ? 1 : -1, [mouse.x, mouse.y]);
      if (over && mouse.click) st.drag = { x: mouse.x, y: mouse.y, moved: 0 };
      if (st.drag && mouse.down && mouse.x !== null) { const ddx = mouse.x - st.drag.x, ddy = mouse.y - st.drag.y; st.drag.moved += Math.abs(ddx) + Math.abs(ddy); st.cx -= ddx / k * TS; st.cy -= ddy / k * TS; st.drag.x = mouse.x; st.drag.y = mouse.y; clampCentre(); }
      if (st.drag && mouse.up) { if (st.drag.moved < 3 && over) sound = setWaypoint(toWorld(mouse.x, mouse.y)); st.drag = null; }
      return sound;
    },
    body(P, x, y, w) {
      const h = page.bodyH(P), g = P.g, first = !st.box; st.box = { x, y, w, h };
      if (st.cx === null) page.enter(); if (first) clampCentre();
      const v = view(), img = cityImage(C, o.turf || []);
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      P.fill(x, y, w, h, '#0b1a30');
      g.imageSmoothingEnabled = false; g.drawImage(img, Math.round(v.ox), Math.round(v.oy), Math.round(C.w * v.k), Math.round(C.h * v.k));
      const at = (wx, wy) => [v.ox + wx / TS * v.k, v.oy + wy / TS * v.k];
      for (const bl of shown()) { const [sx, sy] = at(bl.x, bl.y); if (sx > x - 6 && sx < x + w + 6 && sy > y - 6 && sy < y + h + 6) drawBlip(g, sx, sy, bl.shape || 'square', bl.color || UI.accent); }
      const wp = o.waypoint && o.waypoint();
      if (wp) { const [sx, sy] = at(wp[0], wp[1]); drawBlip(g, sx, sy, 'flag', UI.cyan); }
      const p = o.player && o.player();
      if (p) { const [sx, sy] = at(p.x, p.y), a = p.facing || 0, c = Math.cos(a), s = Math.sin(a); E.px.poly(g, [[sx + c * 6, sy + s * 6], [sx - c * 4 - s * 4, sy - s * 4 + c * 4], [sx - c * 4 + s * 4, sy - s * 4 - c * 4]], '#05030c'); E.px.poly(g, [[sx + c * 5, sy + s * 5], [sx - c * 3 - s * 3, sy - s * 3 + c * 3], [sx - c * 3 + s * 3, sy - s * 3 - c * 3]], '#f0ecff'); }
      // the cross: the middle, or where the mouse points
      const [cx, cy] = st.mouse ? [Math.round(st.mx), Math.round(st.my)] : [Math.round(x + w / 2), Math.round(y + h / 2)];
      P.fill(cx - 6, cy, 4, 1, UI.accent); P.fill(cx + 3, cy, 4, 1, UI.accent); P.fill(cx, cy - 6, 1, 4, UI.accent); P.fill(cx, cy + 3, 1, 4, UI.accent);
      g.restore(); E.px.reset(g);
      P.rec.rect('map', x, y, w, h);
      const wc = toWorld(cx, cy), hood = wc && C.hoodAtPoint ? C.hoodAtPoint(wc[0], wc[1]) : null;
      // (the map's words in its corners, mirrored in a right-to-left language: the hood's name at the foot's start, what it
      // shows at the top's end, the legend at the top's start)
      const m = lineMore(1), box = [x, x + w], showing = T('showing', { filter: filters[st.filter][1], zoom: Math.round(ZOOMS[st.z] * 100) }), sw = P.width(showing);
      P.text(up(hood ? hood.name : T('lowtown')), x + 6, y + h - 12 - m, UI.ink, { box });
      // (a map too short for the legend in one column, at HUD size Huge: in two or more, clear of the hood's name; a row the
      // font's line, never under 12; in a language whose lines the device's font draws, a legend so wide it would reach
      // what the map shows: under that line, where it still fits across the map, or else that line to the foot's end
      // (English as it always was))
      const RS = Math.max(12, lineStep(1) + 2), rows = st.legend && o.legend ? o.legend.slice(0, 8) : [], widest = Math.max(0, ...rows.map(r => P.width(up(r.label))));
      const lay = top => { const per = Math.max(1, Math.min(rows.length, Math.floor((h - 30 - 2 * m - top) / RS))), cols = Math.ceil(rows.length / per), cw = cols > 1 || m ? 28 + widest : 128; return { per, cols, cw, lw: cw * cols }; };
      let Lg = lay(0), ly = y + 6, sy = y + 4, rs = RS, cut = Infinity;
      if (rows.length && m && Lg.lw + sw + 18 > w) { const top = lineStep(1) + 2, under = lay(top); if (under.lw <= w - 12) { Lg = under; ly += top; } else sy = y + h - 12 - m; }
      // (and where even that is wider than the map, a map at HUD size Huge too short for its rows: as many columns as fit
      // across it, rows a line of the font apart, a label cut to its column where still too wide; in the map where they
      // fit, or else a box over the whole page while it is open, the tabs above the map and the map's own words under it)
      let lh = null;
      if (rows.length && m && Lg.lw > w - 12) {
        const top = y - 26 - m, tall = y + h - 2 - top - 10; rs = lineTall(1) + 1;
        let cols = Math.max(1, Math.min(rows.length, Math.floor((w - 12) / (28 + widest)))), per = Math.ceil(rows.length / cols);
        while (per * rs > tall && cols < rows.length) per = Math.ceil(rows.length / ++cols);
        const cw = Math.min(28 + widest, Math.floor((w - 12) / cols)); Lg = { per, cols, cw, lw: cw * cols }; cut = cw - 28;
        if (per * rs + 10 > h - 12) { ly = top; lh = y + h - 2 - top; }
      }
      P.text(showing, x + w - 6, sy, UI.dim, { align: 'right', box });
      if (rows.length) {
        const { per, cw, lw } = Lg, lx = P.rtl ? x + w - 6 - lw : x + 6; lh = lh || Math.min(rows.length, per) * rs + 10;
        P.panel(lx, ly, lw, lh, { kind: 'legend' });
        rows.forEach((r, i) => {   // (right to left: the first column at the right, each blip at its row's right)
          const c = Math.floor(i / per), cx = P.rtl ? lx + lw - (c + 1) * cw : lx + c * cw, cy = ly + (i % per) * rs, col = [cx, cx + cw], label = up(r.label);
          drawBlip(g, P.rtl ? cx + cw - 10 : cx + 10, cy + 10 + (m >> 1), r.shape, r.color); P.text(cut < Infinity ? cutTo(t => P.width(t), str(label), cut) : label, cx + 20, cy + 7, UI.ink, { box: col });
        });
        E.px.reset(g);
      }
      return h;
    },
  };
  return page;
}

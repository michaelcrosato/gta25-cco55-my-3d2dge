// Boats (EXPANSION.md 6, 7, X6): Glass Heights' fleet afloat at its moorings (the Club's Regatta along its pier, the
// marina's Splashes between theirs, the Gull alongside the Club's pier), and the AutoPlayer sailing a boat home round
// what lies moored in its way (the cells under it the shore's, to its course): the Regatta in from the open sea past
// the Gull, never pushing at it, to its berth. The Heights Regatta clearing its course of what was left standing on it
// (the moorings beside it kept) and lining a boat up bow south on its line.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGame } from '../harness.mjs';

const T = 16, Q = { seed: '1', time: 'day', weather: 'clear', dev: '1', district: 'glass-heights' };

test('Glass Heights\' boats afloat at their moorings; the AutoPlayer sails the Regatta round the moored Gull to its berth', async () => {
  const g = await loadGame({ hash: '#play', query: Q }); g.game.advance(.5);
  const { game, gtm } = g, M = gtm.motor, F = gtm.fleet, C = gtm.city, wet = v => ['water', 'deep'].includes(C.surfaceAt(Math.floor(v.x / T), Math.floor(v.y / T)));
  const of = id => F.vehicles.filter(v => v.def.id === id);
  assert.equal(of('splash').length, 2, 'the marina\'s two Splashes'); assert.ok(of('splash').every(wet), 'afloat');
  const reg = of('regatta')[0], gull = of('gull')[0];
  assert.ok(reg && wet(reg) && gull && wet(gull), 'the Club\'s Regatta and the Gull afloat');
  const berth = [reg.x, reg.y], g0 = [gull.x, gull.y];
  // (the Regatta out in the open sea off the Heights' south-east point, the player at its wheel)
  const p = gtm.crew.ped; reg.body.x = 122 * T; reg.body.y = 100 * T; reg.body.heading = Math.PI / 2; reg.sit(p, 0); p.place(reg.x, reg.y, 0); F.wake(reg);
  const A = new M.AutoPlayer({ city: C, roads: M.roadsOf(C), fleet: F, junctions: gtm.life.junctions });
  A.goto(berth[0], berth[1], { stay: true, radius: 40 }); gtm.pilot((dt, q) => A.update(dt, q, {}));
  game.advance(1 / 120);
  const cell = v => Math.floor(v.y / T) * C.w + Math.floor(v.x / T);
  assert.ok(A.moored && A.moored.set.has(cell(gull)) && !A.moored.set.has(cell(reg)), 'the course counts the Gull\'s cells as the shore, never its own');
  let s = 0; for (; s < 90 * 120 && A.state !== 'arrived'; s++) game.advance(1 / 120);
  gtm.pilot(null);
  assert.equal(A.state, 'arrived', `home at its berth (${(s / 120).toFixed(0)} s)`);
  assert.ok(Math.hypot(gull.x - g0[0], gull.y - g0[1]) < 6, `the Gull never pushed (${Math.hypot(gull.x - g0[0], gull.y - g0[1]).toFixed(1)} u)`);
  assert.ok(!reg.wrecked && !reg.damage.burning, 'the Regatta whole');
  assert.equal((game.errors || []).length, 0, JSON.stringify(game.errors));
});

test('the Heights Regatta clears its course of what was left standing on it, and lines a boat up bow south on its line', async () => {
  const g = await loadGame({ hash: '#play', query: Q }); g.game.advance(.5);
  const { game, gtm } = g, F = gtm.fleet;
  // (a Gull set down across the south shore's line, as The Gull and House Edge leave it; the Club's own at its moorings)
  const afloat = F.vehicles.filter(v => ['boat', 'plane'].includes(v.cls)), left = F.spawn('gull', 668, 1752, -Math.PI / 2, { owner: 'world' });
  gtm.career.startMission('race_heights_regatta', { activity: true, level: 1 }); game.advance(.5);
  assert.equal(gtm.career.R.state, 'running');
  assert.ok(!F.vehicles.includes(left), 'the Gull left on the course is gone');
  assert.ok(afloat.length >= 4 && afloat.every(v => F.vehicles.includes(v)), 'the boats and the Gull at their moorings stay: ' + afloat.filter(v => !F.vehicles.includes(v)).map(v => v.def.id).join());
  const b = gtm.crew.ped.seat && gtm.crew.ped.seat.vehicle;
  assert.ok(b && b.cls === 'boat' && Math.abs(Math.atan2(Math.sin(b.heading - Math.PI / 2), Math.cos(b.heading - Math.PI / 2))) < .1, 'at the helm on the line, bow south');
});

// a boat at its moorings is boarded from the pier beside it, as a player boards it (walked up to the edge by a door, △)
// and as the bots do (the AutoPlayer from the walk nearest it): the boarding's walk to the door goes no further than the
// ground does, so a door more than a stride off the edge is out of everyone's reach. The marina's two Splashes, moored
// mid-gap between their piers with both doors 12 u out over the water, had been boarded by nobody but a bot that hopped
// (airborne past the edge, within reach): the campaign's Heights Regatta found no boat it could get into, three tries.
test('Glass Heights\' boats and its seaplane at their moorings are boarded from the pier beside them: a player\'s △ at the edge, and the AutoPlayer', async () => {
  const g = await loadGame({ hash: '#play', query: Q }); g.game.advance(.5);
  const { game, gtm } = g, M = gtm.motor, F = gtm.fleet, C = gtm.city, p = gtm.crew.ped, idle = M.makeIntent(), roads = M.roadsOf(C);
  const boats = F.vehicles.filter(v => v.cls === 'boat' || !!(v.def.handling && v.def.handling.water));   // (the boats, and the Gull: a seaplane moored at the Club's pier)
  assert.deepEqual(Array.from(boats, v => v.def.id).sort(), ['gull', 'regatta', 'splash', 'splash']);
  const doorAt = (v, d) => { const c = Math.cos(v.heading), s = Math.sin(v.heading); return [v.x + d.x * c - d.y * s, v.y + d.x * s + d.y * c]; };
  const ground = (x, y) => { let best = null, bd = 1e9; const cx = Math.floor(x / T), cy = Math.floor(y / T);   // (the walkable cell's middle nearest a point)
    for (let j = cy - 4; j <= cy + 4; j++) for (let i = cx - 4; i <= cx + 4; i++) { if (!C.walkable(i, j)) continue; const q = [(i + .5) * T, (j + .5) * T], d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; best = q; } }
    return best; };
  const off = () => { if (p.seat) p.seat.vehicle.unseat(p); p.boarding = null; if (gtm.career.card) gtm.career.close(); };   // (and a card a △ opened shut: the Marina berth's BUY, on the walk above the gap)
  const aboard = (v, secs) => { for (let t = 0; t < secs; t += 1 / 30) { game.advance(1 / 30); if (p.seat && p.seat.vehicle === v) return true; } return false; };
  const missed = [];
  for (const v of boats) {
    // a player: on the pier by each door in turn, walked at it till the edge stops them (2 s), then △
    let ok = false;
    for (const d of v.model.doors) {
      if (ok) break; off();
      const door = doorAt(v, d), at = ground(...door); gtm.teleport(at[0], at[1]); game.advance(.3); p.place(at[0], at[1], 0);
      let s = 0, pressed = false; gtm.pilot(dt => { const I = M.clearIntent(idle), dx = door[0] - p.x, dy = door[1] - p.y, l = Math.hypot(dx, dy) || 1; s += dt;
        if (pressed) return I; if (s < 2 && l > 3) { I.move[0] = dx / l; I.move[1] = dy / l; } else { pressed = true; I.tap.interact = true; I.down.interact = true; } return I; });
      ok = aboard(v, 7); gtm.pilot(null);
    }
    if (!ok) missed.push(`${v.def.id}#${v.id} at ${Math.round(v.x)},${Math.round(v.y)}: no door a player at the edge gets in by`);
    // the AutoPlayer, from the walk nearest it (the campaign's and the mission bot's way aboard)
    off(); const node = roads.walks.nearestNode(v.x, v.y, 400); gtm.teleport(node.x, node.y); game.advance(.3);
    const A = new M.AutoPlayer({ city: C, roads, fleet: F, junctions: gtm.life.junctions }); A.board(v); gtm.pilot((dt, q) => A.update(dt, q, {}));
    if (!aboard(v, 30)) missed.push(`${v.def.id}#${v.id}: the AutoPlayer not aboard in 30 s (at ${Math.round(p.x)},${Math.round(p.y)})`);
    gtm.pilot(null);
  }
  off();
  assert.deepEqual(missed, []);
  assert.equal((game.errors || []).length, 0, JSON.stringify(game.errors));
});

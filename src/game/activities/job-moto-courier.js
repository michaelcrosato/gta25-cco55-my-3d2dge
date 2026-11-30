// Moto Courier (PLAN.md 9.5): the first of the three jobs. On any bike, the phone's JOBS offer Lowtown Express's
// parcels: a run of drops across the four neighbourhoods, each against its own clock (the road's time to it from the
// last, m.eta, stretched by the level). Level 1 is three drops at an easy pace; level 2 four, quicker; level 3 five,
// tight. Ride up to each drop's marker and slow down to hand the parcel over. Started on foot (a deep link, or a retry
// after the bike went down), Lowtown Express lends a Sparrow at the nearest lane. Proves: a repeatable job by level,
// timers, bikes.
import { defActivity, lines } from '../../motor/index.js';
import LINES from './job-moto-courier.lines.json' with { type: 'json' };
const T = lines(LINES, 'act.moto_courier');   // (its words: job-moto-courier.lines.json, U6)

const BOSS = { name: T('boss'), color: '#ffb03a' };
// the drops: points of interest with a lane close by (the marker goes on that lane, outside the door)
const DROPS = [
  ['palm-park', T('place.palm_park')], ['safehouse', T('place.safehouse')], ['greasy-spoke', T('place.greasy_spoke')], ['gnomes-hq', T('place.gnomes_hq')],
  ['threads', T('place.threads')], ['kwik-lux-palm', T('place.kwik_lux_palm')], ['hotel-marquee', T('place.hotel_marquee')], ['lead-farm', T('place.lead_farm')],
  ['pixel-palace', T('place.pixel_palace')], ['bank-door', T('place.bank_door')], ['precinct', T('place.precinct')], ['kwik-lux-neon', T('place.kwik_lux_neon')],
  ['container-ramp', T('place.container_ramp')], ['spray-pray', T('place.spray_pray')], ['car-wash', T('place.car_wash')], ['kwik-lux-harbor', T('place.kwik_lux_harbor')],
].map(([id, name]) => ({ id, name }));
const MAX = 5;   // (level 3's drops; level n rides n + 2)
const count = m => Math.min(MAX, 2 + m.level);
// the clock for a drop: the road's time there from where the bike stands (m.eta: the quickest way at the streets'
// limits, one-way streets and all) stretched by the level's factor (a moped is slower than an avenue's limit, and the
// lights and the traffic cost time), and a grace for the start
const SLACK = [0, 2.6, 2.3, 2.0], GRACE = [0, 25, 20, 22];   // (level 3's grace: one red light's wait; its stretch the tightest)
function clock(m, at) {
  const eta = m.eta(at) ?? m.dist(at) * 1.4 / 150;
  return Math.round(GRACE[m.level] + eta * SLACK[m.level]);
}
const R = 36;   // (how near the marker a parcel is handed over)

const onBike = m => !!m.vehicle && m.vehicle.cls === 'bike' && m.vehicle.driver === m.player;
const spot = (m, id) => { const q = m.lane(id); return [Math.round(q.x), Math.round(q.y)]; };
// drop k, picked as its stage comes (kept for a retry): from where the bike stands, an address not used yet that is a
// fair ride by the road (m.eta: ETA[0] to ETA[1] s at the streets' limits; an address round a one-way block is a long
// way however near it looks), else the nearest past the low end
const ETA = [5, 12];
function dropFor(m, k) {
  const D = m.data.drops || (m.data.drops = []); if (D[k]) return D[k];
  const used = new Set(D.filter(Boolean)), left = DROPS.filter(d => !used.has(d.id)).map(d => ({ d, t: m.eta(spot(m, d.id)) ?? 1e9 }));
  let pool = left.filter(q => q.t >= ETA[0] && q.t <= ETA[1]);
  if (!pool.length) pool = left.filter(q => q.t >= ETA[0]).sort((a, b) => a.t - b.t).slice(0, 3);
  if (!pool.length) pool = left;
  return (D[k] = pool[Math.floor(m.rng.next() * pool.length) % pool.length].d.id);
}
// a ground lane's point near p with no vehicle on it
function freeLane(m, p) {
  for (const k of [0, 1, -1, 2, -2, 3]) {
    const q = m.lane([p[0] + k * 40, p[1] + k * 24]);
    if ((q.z || 0) < 4 && !m.fleet.near(q.x, q.y, 40).some(v => !v.wrecked && Math.hypot(v.x - q.x, v.y - q.y) < 36)) return q;
  }
  return m.lane(p);
}
// the bike: the one the player rides (their own, the phone's start: on the job's list as 'ride', so a hint can name
// it), else Lowtown Express's Sparrow on the nearest lane (one still about and near: back on it), the player on it
function ride(m) {
  if (onBike(m)) {
    const b = m.one('ride'); if (b === m.vehicle) return b;
    if (b) m.remove(b);   // (another bike now: that one's the job's)
    return m.adopt(m.vehicle, 'ride');
  }
  let b = m.one('ride');
  if (!b || m.dist(b) > 200) { if (b) m.remove(b); const q = freeLane(m, [m.player.x, m.player.y]); b = m.ensure.vehicle('ride', 'sparrow', q, { heading: q.heading, color: '#ffb03a' }); }
  m.place('player', { in: b });
  return b;
}
// on the job the gangs leave the courier alone: a parcel van's rider is nobody's business (the other jobs' truce, till
// the job ends however it ends)
const neutral = m => { for (const g of ['saints', 'rats', 'gnomes']) m.truce(g); };
// ride up to the drop on a bike (any: the job's or another), slow enough to hand the parcel over
function drop(m, at, text) {
  return Object.assign(m.waitUntil(mm => onBike(mm) && Math.hypot(mm.mover.x - at[0], mm.mover.y - at[1]) < R && mm.mover.speed < 30), {
    nav: () => at,
    start: mm => { mm.objective(text, { hint: { kind: 'goto', at, radius: R, vehicle: mm.one('ride') ? 'ride' : null } }); mm.marker(at, { color: '#ffb03a', r: 24 }); },
  });
}
// drop k (0-based): from the last drop (or wherever the player is, for the first)
const dropStage = k => ({
  id: 'drop' + (k + 1),
  setup(m) {
    if (k >= count(m)) return;   // (past the level's drops: nothing to do)
    neutral(m); ride(m);
    dropFor(m, k);
    m.failIf(mm => !onBike(mm) && !mm.one('ride'), T('fail.wreck'));
  },
  *run(m) {
    if (k >= count(m)) return;
    const d = DROPS.find(q => q.id === m.data.drops[k]), at = spot(m, d.id), n = count(m);
    const tm = m.timer(clock(m, at), { label: T('clock') });
    yield drop(m, at, T('obj.parcel', { k: String(k + 1), n: String(n), place: d.name }));   // (k of n: which one, a position, as text)
    m.data.spare = Math.min(m.data.spare ?? 1e9, tm.left); tm.stop();
    if (k < n - 1) yield m.say([[T('say.next.1'), T('say.next.2'), T('say.next.3'), T('say.next.4')][k % 4]], BOSS);
    else yield m.say([T('say.done')], BOSS);
  },
});

defActivity('job_moto_courier', {
  title: T('title'), kind: 'job', levels: 3, start: { vehicle: ['bike'] },
  brief: [T('brief.1'), T('brief.2')],
  rewardsFor: level => ({ cash: [0, 450, 900, 1500][level] || 450 }),
  bonus: [{ id: 'spare', text: T('bonus.spare'), check: m => (m.data.spare ?? 0) >= 10 }],
  stages: [
    { id: 'call', setup(m) { neutral(m); ride(m); }, *run(m) { yield m.say([T('say.box', { count: count(m) }), T('say.go')], BOSS); } },
    ...Array.from({ length: MAX }, (_, k) => dropStage(k)),
  ],
});

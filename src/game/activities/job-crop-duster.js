// Crop Duster (EXPANSION.md 5, X4): Ironside's job, and the one flown in a plane. In the Duster on its apron at the
// Airstrip, the phone's JOBS put the player on the Allotment Society's books: dust the beans before the rain comes,
// through the rings hung low over the rows and round the runway, in order, against the clock. Level 1 is one and a half
// times round the field (twelve rings), level 2 twice (sixteen), level 3 three times (24), the clock tighter each level. A
// ring is flown through within its reach across and its height; the field's round keeps south of the Flyover's End,
// east of the Flyover and west of the pylons. Started on foot (a deep link, a retry after the Duster went down), the
// Society lends theirs on the apron, the player at the stick. Proves: the player's plane, flown through points in the
// air, low and round and round.
import { defActivity, lines } from '../../motor/index.js';
import LINES from './job-crop-duster.lines.json' with { type: 'json' };
const T = lines(LINES, 'act.crop_duster');   // (its words: job-crop-duster.lines.json, U6)

const SOC = { name: T('society'), color: '#7aff8a' };
const TILE = 16, C = (x, y, z) => [x * TILE + 8, y * TILE + 8, z];
// once round the field: west along the runway, north over Crusher Lane, up the allotments' rows and round east, south
// over Crusher Lane again and round over the runway's east end. Each ring is flown at with nothing tall on in front
// (the Flyover west, the pylons east): the bot's lookout, and a player's, climbs for what stands ahead
const LAP = [C(86, 91, 60), C(76, 91, 60), C(76, 81, 65), C(77, 72, 60), C(84, 66, 60), C(88, 74, 60), C(90, 84, 65), C(97, 89, 70)];   // (none under 60: a street lamp stands 44)
const COUNT = [0, 12, 16, 24], SECS = [0, 30, 38, 52];
const R = 50, H = 30, DUST = 130;   // (a ring flown through: within R across of its middle, within H of its height; DUST: the pace the field is flown at, its turns tight enough for the rings)
const PAD = [1624, 1480];   // (the Duster's apron by the hangar, its nose down the runway)

const inDuster = m => !!m.vehicle && m.vehicle.def.id === 'duster' && m.vehicle.driver === m.player;
// the Duster: the one the player flies ('ride'), else the Society's own on the apron, the player at the stick
function ride(m) {
  if (inDuster(m)) {
    const b = m.one('ride'); if (b === m.vehicle) return b;
    if (b) m.remove(b);
    return m.adopt(m.vehicle, 'ride');
  }
  let b = m.one('ride');
  if (!b || m.dist(b) > 240) { if (b) m.remove(b); m.clearSpot(PAD, 40); b = m.ensure.vehicle('ride', 'duster', PAD, { heading: Math.PI }); }
  m.place('player', { in: b });
  return b;
}
const ringAt = k => LAP[k % LAP.length];
const through = (m, q) => inDuster(m) && Math.hypot(m.vehicle.x - q[0], m.vehicle.y - q[1]) < R && Math.abs((m.vehicle.z || 0) - q[2]) < H;

defActivity('job_crop_duster', {
  title: T('title'), kind: 'job', levels: 3, district: 'ironside', start: { vehicle: ['duster'] },
  brief: [T('brief.1'), T('brief.2')],
  rewardsFor: level => ({ cash: [0, 700, 1400, 2300][level] || 700 }),
  bonus: [{ id: 'spare', text: T('bonus.spare'), check: m => (m.data.left ?? 0) >= 10 }],
  stages: [
    { id: 'brief', setup(m) { ride(m); }, *run(m) { yield m.say([T('say.rings', { count: COUNT[m.level] }), T('say.mind')], SOC); } },
    {
      id: 'dust',
      setup(m) { ride(m); m.failIf(mm => !inDuster(mm) && !mm.one('ride'), T('fail.down')); },
      *run(m) {
        const n = COUNT[m.level], clock = m.timer(SECS[m.level], { label: T('rings', { done: 0, n }), reason: T('fail.rain') });
        for (let k = 0; k < n; k++) {
          const q = ringAt(k), p = k ? ringAt(k - 1) : PAD, h = Math.atan2(q[1] - p[1], q[0] - p[0]);
          m.objective(T('obj.ring', { k: String(k + 1), n: String(n) }), { hint: { kind: 'goto', at: q, radius: 30, vehicle: 'ride', speed: DUST } });
          const mk = m.marker(q, { color: '#7aff8a', r: 34, hoop: { h }, ring: false });
          yield m.waitUntil(mm => through(mm, q));
          mk.remove(); clock.label = T('rings', { done: k + 1, n });   // (the rings passed: a count; the objective's ring k of n, a position, as text)
        }
        m.data.left = clock.left; clock.stop();
        yield m.say([['', T('say.done.1'), T('say.done.2'), T('say.done.3')][m.level]], SOC);
      },
    },
  ],
});

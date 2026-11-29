// 52in1's sessions (AI Hub Session Protocol v1; PLAN-52IN1.md U4, SES-3 to SES-7): the game's side of a round. The hub's
// client (vendor/52in1-hub/session.js, pasted first in the page by the build) is window.AIHub; this is MOTOR's thin layer
// over it, generic (no city or job of the game's in it): it connects with the online modes the game offers, hands the
// game the round's welcome (its mode, its moment, its seed), says whether play has begun (the hub's clock: negative in
// the countdown), and reports through the client, which sends progress about once a second and one result, and nothing
// after the end, nor after a fail (once: this browser can't run the game). Outside a session (no AIHub, AIHub.active
// false, or connect() answering null) none of this runs, and the game is as it was.
//   const S = HubSession.open({ modes: ['parallel', 'moments'], seats: [1, 4] });
//   if (S && await S.connect()) { RNG.seed(S.seed); ...set the round up...; S.ready(); each step: if (S.playing) ...; S.progress(n, 'label'); S.result({ score }) }

import { declare } from '../core/registry.js';
import { shape } from '../core/schema.js';

/** the hub's client when this page is in a 52in1 session, else null (from the page's first line: the client says) */
export function hubClient(g = globalThis) { const h = g.AIHub; return h && h.active ? h : null; }

export class HubSession {
  /** hub: the client (window.AIHub); o: { modes (the online modes the game offers), seats ([min, max]) } */
  constructor(hub, o = {}) {
    this.hub = hub; this.modes = o.modes || ['parallel']; this.seats = o.seats || [1, 4];
    this.info = null; this.timeUp = null; this.ended = null; this.left = []; this.reported = null; this.failed = null; this._ready = false; this._off = [];
    /** called on the hub's time-up ({ graceMs }) and its end ({ reason, standings }): the game's to set */
    this.onTimeUp = null; this.onEnd = null;
  }
  /** a session when the page is in one, else null */
  static open(o, g = globalThis) { const h = hubClient(g); return h ? new HubSession(h, o) : null; }
  /** connect with every online mode the game offers: the round's welcome ({ mode, moment, seed, players, me, limitMs,
   *  ... }), or null when there is no hub after all (the game then runs as it does on its own) */
  async connect() {
    const info = await this.hub.connect({ mode: this.modes.length === 1 ? this.modes[0] : this.modes, seats: this.seats });
    if (!info) return null;
    this.info = info;
    this._off.push(this.hub.on('time-up', e => { this.timeUp = e || {}; if (this.onTimeUp) this.onTimeUp(this.timeUp); }));
    this._off.push(this.hub.on('end', e => { this.ended = e || {}; if (this.onEnd) this.onEnd(this.ended); }));
    this._off.push(this.hub.on('leave', e => { this.left.push(e); }));
    return info;
  }
  get mode() { return (this.info && this.info.mode) || null; }
  /** the moment the round plays (moments mode), by its id */
  get moment() { return (this.info && this.info.moment) || null; }
  /** the round's seed, the same on every copy (never the device's) */
  get seed() { return ((this.info && this.info.seed) >>> 0) || 1; }
  /** a generator of numbers in [0, 1), the same on every copy for the same label (a moment's set-up draws from it) */
  rng(label) { return this.hub.rng(label); }
  /** the game has loaded and the round can start: once, with no key press (the players answer the hub's card); never
   *  after a fail */
  ready() { if (!this._ready && !this.failed) { this._ready = true; this.hub.ready(); } }
  /** milliseconds since play began: negative in the countdown, -Infinity before the start */
  time() { return this.hub.time(); }
  /** play has begun and the round isn't over: the world steps only then */
  get playing() { return this.time() >= 0 && !this.ended; }
  /** the round is over for this copy: reported, ended by the hub, or failed (this browser can't run it) */
  get over() { return !!this.reported || !!this.ended || !!this.failed; }
  /** the player's standing (higher is ahead), with a short label for the hub's scoreboard */
  progress(score, label) { if (!this.over && Number.isFinite(score)) this.hub.progress(label == null ? { score } : { score, label: String(label) }); }
  /** the player's round is over: once ({ score } or { time }, or { won, time } in a moment; stats, awards) */
  result(o) { if (this.over) return false; this.reported = o; this.hub.result(o); return true; }
  /** this browser can't run the game: once (the hub counts it as the player leaving, or voids a shared world's round),
   *  and nothing is sent after it; nothing once the hub's end has come either (the end is a round's last message) */
  fail(message) { if (this.failed || this.ended) return false; this.failed = { message: String(message) }; this.hub.fail(this.failed.message); return true; }
  dispose() { for (const f of this._off) if (typeof f === 'function') f(); this._off = []; }
}

/** a round 52in1 plays in parallel mode (PLAN-52IN1.md 3.3), the same start on every copy: pick(rng) -> { route, level }
 *  (the game's job to start, at its stage: the play scene's #mission route, dealt by the round's seed), progress(R) ->
 *  { score, label } (its standing now, from the job's runtime R: higher is ahead), result(R, { timeUp, time }) -> what
 *  AIHub.result is sent once ({ score, stats }: stats up to six, names of 16 letters at most). A moment's round has the
 *  same face (moments.js momentRound: no progress, { won, time }). The card's words are the page's own tags */
declare('rounds', shape({ mode: { type: 'string', def: 'parallel', oneOf: ['parallel'] }, pick: { type: 'function', req: true },
  progress: { type: 'function', req: true }, result: { type: 'function', req: true } }));

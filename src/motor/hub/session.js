// 52in1's sessions (AI Hub Session Protocol v1; PLAN-52IN1.md U4, SES-3 to SES-7): the game's side of a round. The hub's
// client (vendor/52in1-hub/session.js, pasted first in the page by the build) is window.AIHub; this is MOTOR's thin layer
// over it, generic (no city or job of the game's in it): it connects with the online modes the game offers, hands the
// game the round's welcome (its mode, its moment, its seed), says whether play has begun (the hub's clock: negative in
// the countdown), and reports through the client, which sends progress about once a second and one result, and nothing
// after the end, nor after a fail (once for the client: this browser can't run the game). Until the round has said
// ready(), the start's guard (guardStart, from the page's start) sends that fail when an error stops the game starting.
// Outside a session (no AIHub, AIHub.active false, or connect() answering null) none of this runs, and the game is as it was.
//   guardStart(game);   // (before game.start)
//   const S = HubSession.open({ modes: ['parallel', 'moments'], seats: [1, 4] });
//   if (S && await S.connect()) { RNG.seed(S.seed); ...set the round up...; S.ready(); each step: if (S.playing) ...; S.progress(n, 'label'); S.result({ score }) }

import { declare } from '../core/registry.js';
import { shape } from '../core/schema.js';

/** the hub's client when this page is in a 52in1 session, else null (from the page's first line: the client says) */
export function hubClient(g = globalThis) { const h = g.AIHub; return h && h.active ? h : null; }

/* what this page and its client have said, one record per client: the fail ({ message }: once, from a HubSession or the
   start's guard, and nothing sent after it), whether the round has said ready() (the start's guard stands down then)
   and the hub's end (the round's last message: nothing is sent after it either), heard by whichever listened first */
const TOLD = new WeakMap();
const told = hub => { let t = TOLD.get(hub); if (!t) TOLD.set(hub, t = { failed: null, ready: false, end: null }); return t; };
/** this browser can't run the game: AIHub.fail, once for the client, never after the hub's end (false when not sent) */
function failOnce(hub, message) { const t = told(hub); if (t.failed || t.end) return false; t.failed = { message: String(message) }; hub.fail(t.failed.message); return true; }

/** 52in1 waits for a game that never starts (SES-6, the protocol's Leaving: "AIHub.fail(message): the game cannot run in
 *  this browser"). Inside a session, from the page's start until the round says ready(), an error that stops the game
 *  starting sends AIHub.fail once, with a short message naming what failed: one the engine reports (game.fail: its boot
 *  steps, its update and draw, its hooks and callbacks; heard through game.onError, after the handler it had) and, in a
 *  browser, the window's uncaught error and unhandled rejection. After ready() an error is the engine's to report and the
 *  game carries on, as on its own page; after a fail nothing more is sent (HubSession.fail shares the client's once).
 *  Outside a session (or once connect() has answered null) it does nothing: it returns null, or else a function that
 *  takes it away. Installed before game.start, so the boot and the round's first scene are covered:
 *    guardStart(game); game.start({ ... }); */
export function guardStart(game, g = globalThis) {
  const hub = hubClient(g); if (!hub) return null;
  const t = told(hub), said = e => { try { return String((e && e.message) || e).slice(0, 200); } catch (e2) { return 'an error that cannot be read'; } };
  const cannot = (what, e) => { if (!t.ready && !t.failed && !t.end && hub.active) failOnce(hub, 'could not start: ' + what + ': ' + said(e)); };
  const offEnd = hub.on('end', e => { t.end = t.end || e || {}; });   // (an end before the round's session listens is its too: connect() reads it)
  const had = game.onError;
  const onError = game.onError = function (e, where) { try { if (typeof had === 'function') had.call(this, e, where); } finally { cannot('error in ' + where, e); } };
  // (the engine's own reading of the event, but for an opaque "Script error.": another origin's script, never the game's,
  // which loads nothing from other sites: an extension's error is not the game failing to start)
  const onScript = ev => { if (ev && (ev.error || (ev.message && ev.message !== 'Script error.'))) cannot('script error', ev.error || ev.message); };
  const onReject = ev => cannot('unhandled promise rejection', ev && ev.reason);
  const win = typeof g.addEventListener === 'function';
  if (win) { g.addEventListener('error', onScript); g.addEventListener('unhandledrejection', onReject); }
  return () => { if (game.onError === onError) game.onError = had; if (typeof offEnd === 'function') offEnd(); if (win) { g.removeEventListener('error', onScript); g.removeEventListener('unhandledrejection', onReject); } };
}

export class HubSession {
  /** hub: the client (window.AIHub); o: { modes (the online modes the game offers), seats ([min, max]) } */
  constructor(hub, o = {}) {
    this.hub = hub; this.modes = o.modes || ['parallel']; this.seats = o.seats || [1, 4];
    this.info = null; this.timeUp = null; this.ended = null; this.left = []; this.reported = null; this._ready = false; this._off = [];
    /** called on the hub's time-up ({ graceMs }) and its end ({ reason, standings }): the game's to set */
    this.onTimeUp = null; this.onEnd = null;
  }
  /** a session when the page is in one, else null */
  static open(o, g = globalThis) { const h = hubClient(g); return h ? new HubSession(h, o) : null; }
  /** connect with every online mode the game offers: the round's welcome ({ mode, moment, seed, players, me, limitMs,
   *  ... }), or null when there is no hub after all (the game then runs as it does on its own) */
  async connect() {
    const t = told(this.hub);   // (nothing is sent after the client's fail or the hub's end: no hello either; the game shows why)
    if (t.failed || t.end) throw new Error(t.failed ? 'this browser could not run the game: ' + t.failed.message : 'the round is over');
    const info = await this.hub.connect({ mode: this.modes.length === 1 ? this.modes[0] : this.modes, seats: this.seats });
    if (!info) return null;
    this.info = info;
    this._off.push(this.hub.on('time-up', e => { this.timeUp = e || {}; if (this.onTimeUp) this.onTimeUp(this.timeUp); }));
    this._off.push(this.hub.on('end', e => { this.ended = e || {}; t.end = t.end || this.ended; if (this.onEnd) this.onEnd(this.ended); }));
    if (t.end && !this.ended) this.ended = t.end;   // (the end came before this session listened: the start's guard heard it)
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
  ready() { if (!this._ready && !this.failed) { this._ready = true; told(this.hub).ready = true; this.hub.ready(); } }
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
  /** this browser can't run the game: once for the client, this session's or the start's guard's (the hub counts it as
   *  the player leaving, or voids a shared world's round), and nothing is sent after it; nothing once the hub's end has
   *  come either (the end is a round's last message) */
  fail(message) { if (this.failed || this.ended) return false; return failOnce(this.hub, message); }
  /** the fail sent ({ message }), by this session or the start's guard, else null */
  get failed() { return told(this.hub).failed; }
  dispose() { for (const f of this._off) if (typeof f === 'function') f(); this._off = []; }
}

/** a round 52in1 plays in parallel mode (PLAN-52IN1.md 3.3), the same start on every copy: pick(rng) -> { route, level }
 *  (the game's job to start, at its stage: the play scene's #mission route, dealt by the round's seed), progress(R) ->
 *  { score, label } (its standing now, from the job's runtime R: higher is ahead), result(R, { timeUp, time }) -> what
 *  AIHub.result is sent once ({ score, stats }: stats up to six, names of 16 letters at most). A moment's round has the
 *  same face (moments.js momentRound: no progress, { won, time }). The card's words are the page's own tags */
declare('rounds', shape({ mode: { type: 'string', def: 'parallel', oneOf: ['parallel'] }, pick: { type: 'function', req: true },
  progress: { type: 'function', req: true }, result: { type: 'function', req: true } }));

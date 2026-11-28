// A DualSense's extras inside 52in1 (AI Hub Catalogue v1, *Settings and the DualSense*; PLAN-52IN1.md U3, SET-3). There
// the hub holds the controller and the game's frame has no WebHID, so the light bar and the adaptive triggers go through
// the hub's own channel, window.AIHubSettings.dualsense, each only while the player's 52in1 settings allow it (its
// lightbar and triggers flags). HubDualSense wears DualSenseHID's face (connected, connect, trigger, light, players,
// flush, rest, close), so Haptics drives either. It has no motors: the rumble goes by the Gamepad API, which the hub
// scales by the player's vibration setting. The player lights are the hub's (the seat).
//   const H = dualSenseFor(game);  H.trigger('right', { mode: 'weapon', from: 3, to: 6, k: 6 }); H.light(255, 90, 74); H.flush()
import { OFF, DualSenseHID } from './dualsense-hid.js';

const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, '0')).join('');

/** MOTOR's trigger effect (Sony's zones: from 0..9, to, strength k 1..8, hz) as the hub's ({ kind, from, to, strength,
 *  frequency }, travel and force 0..1), or null to let the trigger go */
export function hubTrigger(e) {
  const k = e ? Math.max(0, Math.min(8, e.k | 0)) : 0; if (!e || e.mode === 'off' || !k) return null;
  const at = z => Math.max(0, Math.min(1, (z | 0) / 9)), strength = k / 8;
  if (e.mode === 'feedback') return { kind: 'resist', from: at(e.from), strength };
  if (e.mode === 'weapon') return { kind: 'weapon', from: at(e.from), to: at(e.to), strength };
  if (e.mode === 'vibration' && e.hz > 0) return { kind: 'vibrate', from: at(e.from), strength, frequency: Math.max(1, Math.min(255, e.hz | 0)) };
  return null;
}

export class HubDualSense {
  /** settings: window.AIHubSettings (its dualsense: { connected, lightbar, triggers, light(color), trigger(which, effect) }) */
  constructor(settings) { this.settings = settings; this.want = false; this.s = { left: OFF, right: OFF, light: null }; this._sent = {}; }
  /** true inside 52in1: the page was given the hub's settings (from its first script on) */
  static here(g = globalThis) { const h = g.AIHubSettings; return !!(h && h.dualsense); }
  get ds() { return (this.settings && this.settings.dualsense) || null; }
  get connected() { const d = this.ds; return this.want && !!(d && d.connected); }
  /** no motors here: the rumble goes by the Gamepad API (rumble.js) */
  get hasMotors() { return false; }
  /** the player's setting turned on: no prompt (the hub holds the pad); true while a DualSense is there for games */
  async connect() { this.want = true; return this.connected; }
  motors() { return false; }
  trigger(side, e = OFF) { if (side === 'right' || side === 'left') this.s[side] = e; }
  light(r, g, b) { this.s.light = hex(r, g, b); }
  players() { /* the hub's: the seat */ }
  /** send what changed since the last flush, each extra only while the player allows it (else let go: the hub's) */
  flush() {
    const d = this.ds; if (!this.want || !d || !d.connected) return false;
    for (const side of ['left', 'right']) {
      const t = d.triggers ? hubTrigger(this.s[side]) : null, key = JSON.stringify(t);
      if (key !== this._sent[side]) { this._sent[side] = key; try { d.trigger(side, t); } catch (e) { /* the hub's channel */ } }
    }
    const L = d.lightbar ? this.s.light : null;
    if (L !== this._sent.light) { this._sent.light = L; try { d.light(L); } catch (e) { /* the hub's channel */ } }
    return true;
  }
  rest() { this.trigger('right', OFF); this.trigger('left', OFF); return this.flush(); }
  /** the player's setting turned off: the triggers let go and the light bar given back to the hub */
  async close() {
    const d = this.ds; if (d && d.connected) { try { d.trigger('both', null); d.light(null); } catch (e) { /* the hub's channel */ } }
    this.want = false; this._sent = {};
  }
}

/** the DualSense's extras for this page: through 52in1's channel inside the hub (never WebHID there: SET-3), by WebHID
 *  on a page of its own where the browser has it, else none (and none headless) */
export function dualSenseFor(game, g = globalThis) {
  if (game.headless) return null;
  if (HubDualSense.here(g)) return new HubDualSense(g.AIHubSettings);
  return DualSenseHID.supported(g.navigator) ? new DualSenseHID(g.navigator.hid) : null;
}

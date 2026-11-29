// The activity monitor (PLAN.md 8.1, 8.20): how long since the player last did anything with any device. It reads
// GTM-PATCH(4)'s input.raw.activity (keys bound or not, mouse moves, clicks, the wheel, touches, any pad button, a
// stick past the dead zone, a trigger), so an unbound key or a stick nudge counts, which anyPressed() misses (ENG:904).
// The host's buttons never count (AI Hub Catalogue v1, CAT-8): PS (16) opens 52in1's bar, and so do Create and Options
// held together, so neither wakes the attract mode or moves its idle clock, on 52in1 and on the game's own page alike
// (D55); the engine's raw.pads[i].used says which pads have input that does.
export class Activity {
  constructor(input) { this.input = input; this.mark = 0; }
  /** restart the idle clock now (a scene's enter) */
  reset() { this.mark = this.input.clock; return this; }
  /** the input clock at the last activity, or the mark if that is later */
  get last() { return Math.max(this.input.raw ? this.input.raw.activity : -1, this.mark); }
  /** seconds since the last activity */
  idle() { return this.input.clock - this.last; }
  /** did anything happen since the input clock read t? */
  since(t) { return (this.input.raw ? this.input.raw.activity : -1) > t; }
}

/** what woke a scene since the input clock read t (null: nothing): 'key' (any key, bound or not), 'pad' (a button, a
 *  stick, a trigger, or a pad newly connected: pads, the count the scene saw), 'mouse' (a click, a move, the wheel) or
 *  'touch'. The kiosk tells a tap from a player who wants to play (PLAN.md 8.20) */
export function wokeBy(input, t, pads = null) {
  const R = input.raw; if (!R) return null;
  for (const c of R.pressed) { if (c.startsWith('Pad')) return 'pad'; if (!c.startsWith('Mouse')) return 'key'; }
  if (R.keys.size) return 'key';
  if (pads !== null && R.pads.length > pads) return 'pad';
  if (R.pads.some(q => q.used)) return 'pad';   // (a button, a stick, a trigger, as the activity clock counts them: never the host's, CAT-8)
  if (!(R.activity > t)) return null;
  return input.lastDevice === 'touch' ? 'touch' : 'mouse';
}

/** kiosk mode (PLAN.md 8.20): ?kiosk=1, or a touch-first device (a coarse pointer and no fine one) */
export function kioskWanted(links) {
  if (links && links.query && links.query.get('kiosk') === '1') return true;
  if (typeof matchMedia !== 'function') return false;
  try { return matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches; } catch { return false; }
}

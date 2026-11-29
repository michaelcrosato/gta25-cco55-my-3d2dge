// Prompts with glyph tokens (PLAN.md 8.18): "{interact} Steal" shows the interact action's button for the device in
// use (a DualSense △, an Xbox Y, the E key), in the live context or the one named: "{vehicle:handbrake} Drift".
import { E } from '../engine.js';
import { drawGlyph, glyphWidth } from './glyphs.js';
import { rtl, lineMore } from '../text/measure.js';

/** the code to show for an action on a device family: 'pad' codes for a gamepad, keys and mouse otherwise */
export function codeFor(bindings, action, device, ctx) {
  const codes = bindings.codes(action, ctx), pad = device === 'gamepad';
  return codes.find(c => pad ? /^(Pad|LS|RS)/.test(c) : !/^(Pad|LS|RS)/.test(c)) || codes[0] || null;
}
/** split a prompt into text and glyph parts */
export function parsePrompt(text, bindings, device) {
  const out = [];
  for (const part of String(text).split(/(\{[^}]+\})/)) {
    if (!part) continue;
    const m = /^\{(?:([a-zA-Z]+):)?([a-zA-Z]+)\}$/.exec(part);
    if (m) { const code = codeFor(bindings, m[2], device, m[1] || undefined); out.push(code ? { code } : { text: '?' }); }
    else out.push({ text: part });
  }
  return out;
}
/** the player's choice of symbols beyond the engine's pad families: keys: true shows the keyboard's even on a pad
 *  (Settings, Controls, Button symbols: Keyboard) */
export const PROMPTS = { keys: false };
/** the device whose glyphs to show, and its pad family */
export function deviceOf(input) { return { device: input.lastDevice === 'gamepad' && !PROMPTS.keys ? 'gamepad' : 'keyboard', style: input.padStyle ? input.padStyle() : 'xbox' }; }
/** the width of a prompt at scale 1 */
export function promptWidth(text, bindings, input) {
  const { device, style } = deviceOf(input);
  return parsePrompt(text, bindings, device).reduce((w, p) => w + (p.code ? glyphWidth(p.code, style, input) + 1 : E.font.width(p.text)), 0);
}
/** draw a prompt at (x, y); align 'left' | 'center' | 'right'; returns its width. In a right-to-left language its parts
 *  run from the right (U6, P7: "{menu:confirm} SELECT" reads ✕ then its word, the button kept by the words it goes with) */
export function drawPrompt(g, text, x, y, bindings, input, o = {}) {
  const { device, style } = deviceOf(input), parts = parsePrompt(text, bindings, device);
  const w = promptWidth(text, bindings, input);
  let cx = o.align === 'center' ? Math.round(x - w / 2) : o.align === 'right' ? x - w : x;
  const back = rtl(); if (back) parts.reverse();
  const gy = y - 1 + (lineMore(1) >> 1);   // (a button by the middle of its words, where the font's are taller)
  for (const p of parts) {
    if (p.code) cx += drawGlyph(g, p.code, cx, gy, style, input) + 1;
    else { E.font.text(g, back ? mirrored(p.text) : p.text, cx, y, o.color || '#ffffff', { shadow: o.shadow === undefined ? '#000' : o.shadow }); cx += E.font.width(p.text); }
  }
  return w;
}
// (right to left, a part with no letters of its own, the ')' a line kept after its button: the pixel font draws it left
// to right, so it is laid as a right-to-left run lays it, from the right (a number kept whole) and its brackets turned:
// '( ✚ )', never ') ✚ )'; a part with letters is the engine's to lay)
const PAIRS = { '(': ')', ')': '(', '[': ']', ']': '[', '<': '>', '>': '<' };
const mirrored = t => (/\p{L}/u.test(t) ? t : (t.match(/[$#+-]?\d+(?:[.,:/]\d+)*%?|[^]/gu) || []).reverse().map(c => PAIRS[c] || c).join(''));

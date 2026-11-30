// MOTOR's measures of text (U6, P7; AI Hub Languages v1, Drawing text: "Lay text out with E.font.lineHeight() and
// width(), never counted pixels"). The kit, the HUD and the game's own UI step and size what holds text by these: the
// font's own line at a scale, never under what the 5 x 7 font takes (10 a line a scale, 9 its letters and their
// descent), so English lays out to the pixel as it always did, and a language whose text the device's font draws
// (E.lang.big: Chinese, Arabic; a line about 15 px tall at scale 1, 27 at scale 2) grows to fit it. And the direction:
// in a right-to-left language (Arabic, Hebrew ...) text that starts at its box's left edge starts at its right edge, a
// row's two ends swap, centred text stays centred (D59: text boxes, menus, prompts, subtitles, the phone and the map
// legend mirror; the world and the HUD's places never do).
import { E } from '../engine.js';

/** pixels from one line to the next at scale sc: the font's own, never under the 5 x 7 font's 10 a scale */
export const lineStep = (sc = 1) => Math.max(10 * sc, E.font.lineHeight({ scale: sc }));
/** a line's height at scale sc: the font's own, never under the 5 x 7 font's 9 a scale */
export const lineTall = (sc = 1) => Math.max(9 * sc, E.font.height(1, { scale: sc }));
/** what a line at scale sc needs beyond the 5 x 7 font's (0 in English): what a layout counted in pixels for a line of
 *  text grows by */
export const lineMore = (sc = 1) => lineStep(sc) - 10 * sc;
/** how much lower the pixel font's letters sit in a line at scale sc than its 5 x 7 rows (0 in English): the engine
 *  draws them at the taller line's ascent, so a letter in a box or disc the 5 x 7 font fills (a button's) goes this much
 *  higher to stay in it */
export const lineDrop = (sc = 1) => (lineMore(sc) ? (lineTall(sc) - 7 * sc) >> 1 : 0);
/** s cut at a whole letter to no wider than w by m (a width in UI pixels for a string): a label the room can't hold */
export function cutTo(m, s, w) {
  s = String(s); if (m(s) <= w) return s;
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter((E.lang && E.lang.code) || undefined, { granularity: 'grapheme' }).segment(s)].map(g => g.segment) : [...s];
  let k = seg.length - 1; while (k > 1 && m(seg.slice(0, k).join('')) > w) k--;
  return markCut(seg.slice(0, k).join('').trimEnd());
}
// the texts the kit cut to their box (U6, LNG-5): the pen records a text drawn as one of them as cut, the screen's own
// rule where the room can't hold a line, so en-XA's audit lets it end without its ] (record.js, auditBrackets); the
// last 256, as each frame cuts them again
const CUTS = new Set();
/** s, kept as a text cut at its box's edge (cutTo's, and a cut of the kit's own made from it); returns s */
export function markCut(s) { if (CUTS.size >= 256) CUTS.clear(); CUTS.add(s); return s; }
/** true when s is a text the kit cut to its box (markCut) */
export const wasCut = s => CUTS.has(String(s));
/** true in a right-to-left language (the engine's E.lang.dir, read once its lines have loaded) */
export function rtl() {
  const L = E.lang; if (!L) return false;
  if (L.has) L.has('ui');   // (the lines loaded: the first E.t does it)
  return L.dir === 'rtl';
}

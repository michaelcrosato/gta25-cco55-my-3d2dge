// MOTOR's line breaking (U6; AI Hub Languages v1, Drawing text): text split into lines that fit a width by a measure
// (the pen's: its button tokens measured as the buttons they show). At spaces, as English always was; and in the
// scripts written without spaces (Chinese, Japanese, Thai, Lao, Khmer, Myanmar) between their words too (Intl.Segmenter
// in the player's language), punctuation kept with the word before it and {tags} whole, as the engine's own
// E.font.wrap does; such a piece, or a word in any script, still wider than the width alone is cut at a whole letter.
import { E } from '../engine.js';

const NOSPACE = /[฀-໿က-႟ក-៿぀-ヿ㐀-䶿一-鿿豈-﫿＀-￯]/;
const TAG = /^\{[^{}]*\}$/;
const segmenter = granularity => { try { return typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter((E.lang && E.lang.code) || undefined, { granularity }) : null; } catch (e) { return null; } };
/** a word's pieces where its script lets a line break: itself, or (written without spaces) its words, tags whole */
function pieces(word) {
  if (!NOSPACE.test(word)) return [word];
  const out = [], seg = segmenter('word');
  for (const part of word.split(/(\{[^{}]*\})/)) {
    if (!part) continue;
    if (TAG.test(part)) { out.push(part); continue; }
    for (const s of seg ? Array.from(seg.segment(part)) : Array.from(part, c => ({ segment: c, isWordLike: true }))) {
      const last = out.length - 1;
      if (!s.isWordLike && last >= 0 && !TAG.test(out[last]) && !/^[([{“‘「『（《]/.test(s.segment)) out[last] += s.segment; else out.push(s.segment);
    }
  }
  return out;
}
/** text in lines no wider than w by m (a width in UI pixels for a string) */
export function wrapBy(m, s, w) {
  const out = []; let line = '';
  for (const word of String(s).split(' ')) {
    pieces(word).forEach((p, i) => {
      const t = line ? line + (i === 0 ? ' ' : '') + p : p;
      if (m(t) > w && line) { out.push(line); line = p; } else line = t;
      // (one piece still too wide, in any script: a word wider than the line alone (a hash, an address) cut at whole
      // letters, as many lines as it takes)
      while (m(line) > w && !/\{/.test(line)) {
        const g = segmenter('grapheme'), cs = g ? Array.from(g.segment(line), x => x.segment) : Array.from(line);
        if (cs.length < 2) break;
        let k = cs.length - 1; while (k > 1 && m(cs.slice(0, k).join('')) > w) k--;
        out.push(cs.slice(0, k).join('')); line = cs.slice(k).join('');
      }
    });
  }
  if (line) out.push(line);
  return out;
}

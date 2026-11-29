// The radio's subtitles (U6, D59): every station's timeline played through its whole loop, headless, and each subtitle
// it shows read as the player reads it (who says it, and what), in order; and each of a station's DJ lines as the radio
// shows it (a loop of three songs plays only some of them). Held to tests/fixtures/lines/radio-subtitles.json, recorded
// before LOWDOWN TALK's calls and the DJs' "WHEELZ: ..." lines became lines ({ who, say }: MOTOR's radio), so the
// English reads exactly as it did. In ar-XB every subtitle is in Arabic: a Latin letter is a word that never went
// through E.t (a caller's "CALLER: ..." read from text). A change to the record is made on purpose:
// RADIO_SUBTITLES_WRITE=1 node --test tests/sim/radio-subtitles.test.mjs, its cause named.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { loadGame } from '../harness.mjs';

const FILE = new URL('../fixtures/lines/radio-subtitles.json', import.meta.url);
/** { loop: { station: [[kind, who, what]] } at the middle of each line of each segment in turn, djLines: { station:
 *  [[who, what]] } each DJ line on a station of one song and that line alone } */
async function subtitles(lang = null) {
  const { game, gtm } = await loadGame({ hash: 'play', query: lang ? { lang } : {} });
  game.advance(.3);
  const R = gtm.radio, M = gtm.motor, loop = {}, djLines = {};
  for (const [id, T] of R.timelines) {
    const shown = loop[id] = [];
    for (const s of T.segs) {
      const lines = s.kind === 'ad' ? R.ads[s.ad].lines : s.lines;
      if (!lines || !lines.length) { assert.equal(R.line(id, s.t0 + s.dur / 2), null, `${id}: a ${s.kind} shows no words`); continue; }
      for (let i = 0; i < lines.length; i++) { const ln = R.line(id, s.t0 + (i + .5) * s.dur / lines.length); shown.push([ln.kind, M.str(ln.name), M.str(ln.text)]); }
    }
  }
  for (const st of M.all('stations')) {
    const one = [...(st.djLines || [])].map((d, k) => ({ ...st, id: st.id + '_dj' + k, genre: st.genre === 'talk' ? 'boom-bap' : st.genre, talk: [], songs: [{ title: 'x' }], djLines: [d], ads: [] }));   // (an array of this realm: the game's are its context's)
    const R1 = new M.Radio({ stations: one, seed: 1 });
    djLines[st.id] = one.map(q => { const dj = R1.timelines.get(q.id).segs.find(s => s.kind === 'dj'), ln = R1.line(q.id, dj.t0 + 1); return [M.str(ln.name), M.str(ln.text)]; });
  }
  game.dispose && game.dispose();
  return { loop, djLines };
}

test('every station\'s subtitles over its whole loop, and each DJ line, in English as recorded', async () => {
  const now = await subtitles();
  if (process.env.RADIO_SUBTITLES_WRITE === '1') { writeFileSync(FILE, JSON.stringify(now, null, 1) + '\n'); return; }
  assert.ok(existsSync(FILE), 'no record: RADIO_SUBTITLES_WRITE=1');
  assert.deepEqual(now, JSON.parse(readFileSync(FILE, 'utf8')), 'the radio\'s English is not as recorded');
  assert.equal(now.loop.lowdown.filter(q => q[0] === 'talk').length, 17, 'LOWDOWN TALK\'s 17 calls');
});
test('in ar-XB every subtitle, who says it and what, is in Arabic: no Latin letter', async () => {
  const now = await subtitles('ar-XB'), latin = [];
  for (const [id, shown] of Object.entries(now.loop)) for (const [kind, who, what] of shown) if (/[A-Za-z]/.test(who + what)) latin.push(`${id} ${kind}: ${who}: ${what}`);
  for (const [id, shown] of Object.entries(now.djLines)) for (const [who, what] of shown) if (/[A-Za-z]/.test(who + what)) latin.push(`${id} dj: ${who}: ${what}`);
  assert.deepEqual(latin, [], 'subtitles drawn in Latin letters');
});

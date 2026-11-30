// Saving and loading (PLAN.md 7.8, 8.19): one JSON document per slot, stored the way E.store stores (localStorage under
// the engine's 'my3d2dge:' prefix) as <game>:save:<slot>, apart from settings and tuning. A game gives the schema: its
// version, a blank save, normalize (check every field, fill defaults) and MIGRATIONS[n] (version n -> n + 1). Reading
// migrates up and normalizes; a save that won't parse is kept as <key>:bak and reported, never thrown. While locked
// (the attract mode, the Proving Ground) nothing is written.
//   const saves = new SaveStore({ game: 'GrandTheftMoto-5S', schema: 1, blank, normalize, migrations });
//   saves.write('1', data) -> { ok } · saves.read('1') -> { data, error, migrated } · saves.list() · saves.locked = true
// Each write is stamped afresh (savedAt) and numbered (seq: one more than any stored), so the newest is known.
// A slot that won't read is listed with a flag (damaged: true), never words; a screen shows it as DAMAGED, the line here.
import { lines } from '../text/lines.js';
import LINES from './save.lines.json' with { type: 'json' };
const T = lines(LINES, 'ui.save');   // (its words: save.lines.json, U6)
/** what a screen shows for a slot the store lists as damaged (a Line) */
export const DAMAGED = T('damaged');
const PREFIX = 'my3d2dge:';
/** the browser's storage, as E.store keeps it (headless: nothing is stored) */
function localBackend() {
  const ls = (() => { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch (e) { return null; } })();
  return { get: k => (ls ? ls.getItem(PREFIX + k) : null), set: (k, v) => { if (!ls) return false; try { ls.setItem(PREFIX + k, v); return true; } catch (e) { return false; } }, remove: k => { if (ls) try { ls.removeItem(PREFIX + k); } catch (e) { /* blocked */ } } };
}
/** a Map standing in for storage (tests, headless runs) */
export function memoryBackend(map = new Map()) { return { map, get: k => (map.has(k) ? map.get(k) : null), set: (k, v) => { map.set(k, v); return true; }, remove: k => map.delete(k) }; }

export class SaveStore {
  /** o: { game, schema (the current version), blank() (a new save), normalize(data) (fills and checks every field),
   *  migrations ({ n: data -> data at n + 1 }), slots (default ['1', '2', '3', 'auto']), backend (default: the
   *  browser's storage), summary(data) (what list() adds for the load screen) } */
  constructor(o) {
    Object.assign(this, { slots: ['1', '2', '3', 'auto'], migrations: {}, normalize: d => d, locked: false }, o);
    this.backend = o.backend || localBackend(); this.writes = 0;
  }
  key(slot) { return `${this.game}:save:${slot}`; }
  /** write a save; refused while locked or for an unknown slot. Returns { ok, reason } */
  write(slot, data) {
    if (this.locked) return { ok: false, reason: 'locked' };
    if (!this.slots.includes(String(slot))) return { ok: false, reason: 'slot' };
    // (stamped afresh, and numbered: two writes in one millisecond, or a clock gone back, still order by the later)
    const seq = 1 + Math.max(0, ...this.list().map(q => q.seq || 0));
    // eslint-disable-next-line no-restricted-globals -- a save's wall-clock stamp is for the load menu, never the simulation
    const doc = { ...data, schema: this.schema, game: this.game, slot: String(slot), savedAt: Date.now(), seq };
    const ok = this.backend.set(this.key(slot), JSON.stringify(doc)); if (ok) this.writes++;
    return ok ? { ok } : { ok, reason: 'storage' };
  }
  /** read a save: { data (normalized, migrated) or null, error ('corrupt' | 'game' | 'future' | null), migrated (the
   *  version it came from, when it was older) }. A corrupt one is moved to <key>:bak */
  read(slot) {
    const k = this.key(slot), raw = this.backend.get(k); if (raw === null || raw === undefined) return { data: null, error: null };
    let d; try { d = JSON.parse(raw); } catch (e) { d = undefined; }
    if (!d || typeof d !== 'object' || Array.isArray(d)) { this.backend.set(k + ':bak', raw); this.backend.remove(k); return { data: null, error: 'corrupt' }; }
    if (d.game && d.game !== this.game) return { data: null, error: 'game' };
    const sv = typeof d.schema === 'string' && d.schema.trim() !== '' ? Number(d.schema) : d.schema;   // (a hand edit's "1" is the v1 it says)
    let v = Number.isInteger(sv) ? sv : 0, from = v;
    if (v > this.schema) return { data: null, error: 'future' };
    while (v < this.schema) { const m = this.migrations[v]; if (!m) { this.backend.set(k + ':bak', raw); return { data: null, error: 'corrupt' }; } d = m(d); v++; }
    return { data: this.normalize({ ...d, schema: this.schema, game: this.game }), error: null, migrated: from < this.schema ? from : undefined };
  }
  /** the slots that hold a save: [{ slot, label, savedAt, playtime, ...summary(data) }] (o.summary: what the load
   *  screen's cards show besides, the game's own); one that won't read: { slot, label: '', damaged: true } (shown: DAMAGED) */
  list() {
    const out = [];
    for (const s of this.slots) {
      const r = this.backend.get(this.key(s)); if (r === null || r === undefined) continue;
      let d; try { d = JSON.parse(r); } catch (e) { d = null; }
      if (!d || typeof d !== 'object' || Array.isArray(d)) { out.push({ slot: s, label: '', savedAt: 0, seq: 0, playtime: 0, damaged: true }); continue; }   // (CONTINUE and LOAD pass it by, and say so)
      out.push({ slot: s, label: d.label || '', savedAt: d.savedAt || 0, seq: d.seq || 0, playtime: d.playtime || 0, ...(this.summary ? this.summary(d) : {}) });
    }
    return out;
  }
  clear(slot) { if (!this.locked) this.backend.remove(this.key(slot)); }
}

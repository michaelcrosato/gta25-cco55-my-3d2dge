// 52in1's moments (AI Hub Session Protocol v1, *Moments*; PLAN-52IN1.md U5, SES-8): short stretches of the game that a
// round of three plays one after another, each loaded afresh and opened straight into. A moment is a content kind,
// generic here (no city or job of the game's in it). It names a stretch the game already has, a stage of an activity
// or a mission at a level, and plays that stage as it is (its setup puts the world as it wants it: the player placed,
// the kit, the targets; its run gives the objectives, and the bot's hints with them), with on top:
//   - its own set-up after the stage's (setup(m, rng)): what it draws comes from the hub's stream for the moment in a
//     session (the same on every copy), else from a stream of the world's seed and the moment's id;
//   - its own clock: the stage's countdown held to the moment's seconds (or one of its own while the stage has none),
//     so the HUD shows the moment's time; run out, the moment fails, or clears when it's won by lasting (lasts);
//   - cleared(m): it clears when that holds, and by it alone (by default, when the stage's run is done); failed(m) fails it;
//     label(m): the countdown's words while it runs (else the verb's line, moment.verb.<verb>); objective (text, or
//     m => text): the stage's objective in the moment's words (its hint kept); during(m): after each of the stage's
//     steps (what the HUD reads, set to the moment's measure); the stage's spoken lines passed by, nested ones too (it
//     opens straight in), unless lines: true.
// Each registers an activity of the kind 'moment' (never on the map, the phone or the completion; reached by its deep
// link, #mission/moment_<id>/moment, and by the hub's welcome), which the mission bot plays from the stage's hints like
// any job. The build writes one hub:moment tag for each (tools/build.mjs).
//   defMoment('zap-rats', { verb: 'defeat', seconds: 30, goal: 'Zap six Harbor Rats on the Fish Market quay',
//     from: ['mayhem_zap_rats', 'rampage'], cleared: m => count(m) >= 6, label: m => `RATS ${count(m)}/6` })
import { declare, def, get } from '../core/registry.js';
import { shape } from '../core/schema.js';
import { RNG, hash32 } from '../core/rng.js';
import { E } from '../engine.js';
import { isOp, op, FAILED } from '../mission/runtime.js';
import { lines } from '../text/lines.js';
import LINES from './moments.lines.json' with { type: 'json' };
const T = lines(LINES, 'moment.verb');   // (its words: moments.lines.json, U6: the countdown's label, a verb's own)

/** what a player does in a moment: the protocol's verbs (the hub shows it in the player's language) */
export const VERBS = ['aim', 'balance', 'block', 'build', 'catch', 'climb', 'collect', 'defeat', 'defend', 'destroy', 'dodge', 'drift', 'escape', 'find', 'fly', 'hide', 'hit', 'jump', 'land',
  'park', 'race', 'reach', 'score', 'shoot', 'sneak', 'solve', 'steer', 'stop', 'survive', 'throw'];
/** the activity a moment plays as */
export const momentActivity = id => 'moment_' + id.replace(/-/g, '_');

const momentShape = shape({
  verb: { type: 'string', req: true, oneOf: VERBS }, seconds: { type: 'number', req: true, min: 3, max: 60 }, goal: { type: 'string', req: true },
  from: { type: 'array', req: true }, setup: { type: 'function', def: () => {} }, cleared: { type: 'function' }, failed: { type: 'function' },
  label: { type: 'function' }, during: { type: 'function' }, lasts: { type: 'boolean', def: false }, lines: { type: 'boolean', def: false }, objective: { type: 'any', def: null },
});
/** a moment's problems, as strings (the registry warns them; a content test fails on any) */
export const checkMoment = (spec, id) => {
  const out = momentShape(spec, id);
  if (!/^[a-z0-9]([a-z0-9-]{0,22}[a-z0-9])?$/.test(id)) out.push('an id of lowercase letters, digits and hyphens, at most 24');
  if (typeof spec.goal === 'string' && spec.goal.length > 60) out.push(`a goal of at most 60 characters (${spec.goal.length})`);
  if (!Number.isInteger(spec.seconds)) out.push('seconds a whole number');
  if (spec.lasts && !spec.failed && spec.verb !== 'survive') out.push('a moment won by lasting says what fails it (failed), or is a survive');
  if (!Array.isArray(spec.from) || typeof spec.from[0] !== 'string' || typeof spec.from[1] !== 'string') out.push('from: [the activity or mission, its stage, a level]');
  return out;
};
declare('moments', checkMoment);

/** the moment's set-up draws: the hub's stream for it in a session, else the world's; a fresh generator each call, so a
 *  set-up run twice (a retry) draws the same */
let hubRng = null;
/** the session's AIHub.rng (label => generator), or null off the hub */
export function momentRngFrom(f) { hubRng = typeof f === 'function' ? f : null; }
export const momentRng = id => (hubRng ? hubRng(id) : E.rng(hash32(RNG.worldSeed, 'moment', id)));

/** a stage's run (a generator of ops) as one op, so it can run beside others in first(): each op it yields started,
 *  stepped and ended as the runtime does its own (its objective and markers made as it starts go when it ends; a plain
 *  value yielded is given straight back). o.skip(op): an op passed by (a moment's: its stretch's spoken lines); o.each(m):
 *  after each start and step (a moment's: its objective's words) */
export function stretchOp(gen, o = {}) {
  let cur = null, done = false, value;
  const endCur = m => {
    const c = cur, R = m.R; cur = null; if (!c) return;
    if (c.end) c.end(m);
    if (R.objective && R.objective.op === c) R.objective = null;
    for (const mk of R.markers) if (mk.op === c) mk.gone = true;
    R.markers = R.markers.filter(mk => !mk.gone);
  };
  const resume = (m, v) => {
    for (let guard = 0; guard < 1000; guard++) {
      const r = gen.next(v); if (r.done) { done = true; value = r.value; return; }
      if (!isOp(r.value)) { v = r.value; continue; }
      if (o.skip && o.skip(r.value)) { v = true; continue; }
      cur = r.value; const R = m.R, was = R._starting; R._starting = cur; if (cur.start) cur.start(m); R._starting = was;
      if (o.each) o.each(m);
      const now = cur.step(m, 0); if (!now) return; endCur(m); v = now.value;
    }
    throw new Error('MOTOR: a moment\'s stretch yields without waiting');
  };
  return {
    start: m => resume(m, undefined),
    step(m, dt) {
      if (!done && cur) { const r = cur.step(m, dt); if (r) { endCur(m); resume(m, r.value); } }
      if (o.each) o.each(m);
      return done ? { value } : undefined;
    },
    end: m => endCur(m),
    nav: m => (cur && cur.nav ? cur.nav(m) : null),
  };
}

/** register a moment, and the activity it plays as (after its stretch: the moment is played in the stretch's district) */
export function defMoment(id, spec) {
  def('moments', id, spec);
  const [of, stage, level = 1] = spec.from || [], src = get('activities', of) || get('missions', of), st = src && src.stages.find(s => s.id === stage);
  if (!st) throw new Error(`moment ${id}: no stage "${stage}" in ${of} (define the moment after its stretch)`);
  def('activities', momentActivity(id), {
    title: spec.goal, kind: 'moment', district: src.district || 'lowtown', levels: 1,
    stages: [{
      id: 'moment',
      setup(m) {
        // (opened straight in: every line the stretch would speak, nested in its ops too (a race's GO!, a call's
        // dispatch), done at once and marked lines; the top-level ones passed by without starting)
        if (!spec.lines) m.say = () => op(() => ({ value: true }), { lines: true });
        m.level = level; m.data.moment = id; st.setup(m); spec.setup(m, momentRng(id));
        if (spec.failed) m.failIf(mm => spec.failed(mm), FAILED);
      },
      *run(m) {
        const t0 = m.R.t, left = () => spec.seconds - (m.R.t - t0), own = { label: () => (spec.label ? spec.label(m) : T(spec.verb)) };
        // the clock: the stage's held to the moment's seconds, else the moment's own (run out: it fails, or clears when it lasts)
        const clock = Object.assign(m.waitUntil(mm => {
          const tm = mm.R.timer;
          if (!tm) mm.timer(Math.max(0, left()), { label: own.label(), fail: !spec.lasts, reason: 'time' });
          else { if (tm.left > left()) tm.left = Math.max(0, left()); if (spec.label) tm.label = own.label(); if (spec.lasts) tm.fail = false; }
          return spec.lasts && left() <= 0;
        }), { nav: () => null });
        const done = spec.cleared ? m.waitUntil(mm => spec.cleared(mm)) : m.waitUntil(() => false);
        // (its stretch's spoken lines passed by unless it keeps them, its objective in the moment's words when it has its own)
        const each = mm => {
          if (spec.objective && mm.R.objective) mm.R.objective.text = typeof spec.objective === 'function' ? spec.objective(mm) : spec.objective;
          if (spec.during) spec.during(mm);
        };
        const r = yield m.first([stretchOp(st.run(m), { skip: spec.lines ? null : q => !!q.lines, each }), done, clock]);
        // (a moment with its own cleared clears by it alone: its stage's run over first, it waits on, on the same clock)
        if (r && r.index === 0 && spec.cleared && !spec.cleared(m)) yield m.first([m.waitUntil(mm => spec.cleared(mm)), clock]);
        if (m.R.timer) m.R.timer.stop();
      },
    }],
  });
}

/** the round 52in1 plays a moment as (moments mode), reported once: { won, time } (won: cleared; at the hub's time-up,
 *  cleared when it's won by lasting and still going) */
export function momentRound(id) {
  const mo = get('moments', id);
  return mo ? { mode: 'moments', moment: id, route: ['mission', momentActivity(id), 'moment'], level: 1,
    // (passed: its result says so, the state may have moved on to idle as the career takes the job back)
    result: (R, o = {}) => ({ won: R.state === 'passed' || !!(R.result && R.result.passed) || (!!o.timeUp && mo.lasts && R.state === 'running'), time: Math.max(1, Math.round(o.time || 0)) }) } : null;
}

// The moment kind (src/motor/hub/moments.js; PLAN-52IN1.md U5, SES-8), generic: a moment's checks (the protocol's
// verbs, 3-60 whole seconds, a goal of 60 characters at most, an id of 24), the activity it plays as (the kind
// 'moment', in its stretch's district), its set-up's stream (the hub's in a session, the world's off it, the same draws
// for a set-up run twice), and what a moments round reports. A moment played in the game: tests/sim/moments.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { engineGlobal } from '../harness.mjs';

engineGlobal();
const { def, get } = await import('../../src/motor/core/registry.js');
await import('../../src/motor/mission/dsl.js');
const { RNG } = await import('../../src/motor/core/rng.js');
const { defMoment, checkMoment, momentRound, momentRng, momentRngFrom, momentActivity, VERBS } = await import('../../src/motor/hub/moments.js');

const stage = { id: 'go', setup() {}, *run() {} };
def('activities', 'job_test', { title: 'A test job', kind: 'job', district: 'ironside', stages: [stage] });
const good = () => ({ verb: 'reach', seconds: 30, goal: 'Get there before time runs out', from: ['job_test', 'go'], cleared: () => true });

test('a moment\'s checks: the protocol\'s verbs, 3 to 60 whole seconds, a goal of 60 characters at most, an id of 24', () => {
  const md = readFileSync(new URL('../../vendor/52in1-hub/README.md', import.meta.url), 'utf8'), bullet = md.slice(md.indexOf('- `VERB`'), md.indexOf('- `SECONDS`'));
  assert.deepEqual([...VERBS].sort(), [...bullet.matchAll(/`([a-z]+)`/g)].map(m => m[1]).sort(), 'the protocol\'s own list (vendor/52in1-hub/README.md)');
  assert.deepEqual(checkMoment(good(), 'get-there'), []);
  assert.ok(checkMoment({ ...good(), verb: 'run' }, 'a').some(p => /verb/.test(p)));
  for (const s of [2, 61]) assert.ok(checkMoment({ ...good(), seconds: s }, 'a').some(p => /seconds/.test(p)), String(s));
  assert.ok(checkMoment({ ...good(), seconds: 12.5 }, 'a').some(p => /whole/.test(p)));
  assert.ok(checkMoment({ ...good(), goal: 'x'.repeat(61) }, 'a').some(p => /60 characters/.test(p)));
  for (const id of ['Big', 'a_b', 'x'.repeat(25), '-a', 'a-']) assert.ok(checkMoment(good(), id).some(p => /lowercase/.test(p)), id);
  assert.deepEqual(checkMoment(good(), 'x'.repeat(24)), []);
  assert.ok(checkMoment({ ...good(), from: ['job_test'] }, 'a').some(p => /from/.test(p)));
  assert.ok(checkMoment({ ...good(), lasts: true, verb: 'reach' }, 'a').some(p => /lasting/.test(p)), 'won by lasting: what fails it');
});
test('a moment plays as an activity of the kind moment, in its stretch\'s district; a stretch it can\'t find is an error', () => {
  defMoment('get-there', good());
  const a = get('activities', momentActivity('get-there'));
  assert.equal(momentActivity('get-there'), 'moment_get_there');
  assert.equal(a.kind, 'moment'); assert.equal(a.district, 'ironside'); assert.equal(a.stages.length, 1); assert.equal(a.stages[0].id, 'moment');
  assert.equal(a.start && a.start.at, undefined, 'never offered on the map (no start)');
  assert.throws(() => defMoment('nowhere', { ...good(), from: ['job_test', 'nope'] }), /no stage "nope"/);
});
test('its set-up draws: the hub\'s stream for the moment in a session, the world\'s off it; a set-up run twice draws the same', () => {
  RNG.seed(7); const a = momentRng('get-there'), b = momentRng('get-there');
  assert.equal(a(), b(), 'the same draws again'); RNG.seed(8); assert.notEqual(momentRng('get-there')(), momentRng('other')(), 'by its id');
  const asked = []; momentRngFrom(label => { asked.push(label); return () => .25; });
  assert.equal(momentRng('get-there')(), .25); assert.deepEqual(asked, ['get-there'], 'the hub\'s rng(info.moment)');
  momentRngFrom(null); RNG.seed(7); assert.equal(momentRng('get-there')(), (RNG.seed(7), momentRng('get-there')()));
});
test('a moments round reports once { won, time }: cleared or not; at the hub\'s time-up, cleared only when it lasts', () => {
  defMoment('hold-on', { ...good(), verb: 'survive', lasts: true, cleared: null });
  const r = momentRound('get-there'), L = momentRound('hold-on');
  assert.deepEqual(r.route, ['mission', 'moment_get_there', 'moment']); assert.equal(r.mode, 'moments'); assert.equal(momentRound('none'), null);
  assert.deepEqual(r.result({ state: 'passed' }, { time: 12345.6 }), { won: true, time: 12346 });
  assert.deepEqual(r.result({ state: 'failed' }, { time: 800 }), { won: false, time: 800 });
  assert.deepEqual(r.result({ state: 'running' }, { timeUp: true, time: 30000 }), { won: false, time: 30000 }, 'not cleared by the time-up');
  assert.deepEqual(L.result({ state: 'running' }, { timeUp: true, time: 30000 }), { won: true, time: 30000 }, 'a survive lasted');
  assert.equal(r.result({ state: 'passed' }, { time: -5 }).time, 1, 'a time is more than 0');
});

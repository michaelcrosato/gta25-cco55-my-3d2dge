// The test gate's runner run in parts (tools/test-run.mjs --from, --to, --list): a stretch of the steps picked by name,
// both ends included, and the list printed without running anything (D61, amended: test:full runs longer than a
// background command may here, so it is run in parts on one tree).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const run = (...a) => spawnSync(process.execPath, ['tools/test-run.mjs', ...a], { encoding: 'utf8' });
const list = (...a) => { const r = run(...a, '--list'); assert.equal(r.status, 0, r.stderr); return r.stdout.trim().split('\n'); };

test('--list names npm test\'s steps in order, and test:full\'s after them, running none', () => {
  const quick = list(), all = list('--full');
  assert.equal(quick[0], 'lint'); assert.equal(quick.at(-1), 'engine check (bank)');
  assert.deepEqual(all.slice(0, quick.length), quick);
  assert.equal(all.at(-1), 'bot campaign (100%)');
  assert.ok(all.length > quick.length);
});

test('--from and --to pick the steps between two names, both included', () => {
  assert.deepEqual(list('--full', '--from', 'screenshot matrix', '--to', 'bot gym through a pad'),
    ['screenshot matrix', 'mission bot (seeds 1-3)', 'mission bot through a pad', 'bot gym (seeds 1-3)', 'bot gym through a pad']);
  assert.deepEqual(list('--full', '--from', 'bot campaign (100%)'), ['bot campaign (100%)']);
  const all = list('--full');
  assert.deepEqual([...list('--full', '--to', 'perf gates'), ...list('--full', '--from', 'city soak (10 min)')], all);
});

test('a name that is not a step: exit 2, the steps listed, nothing run', () => {
  const r = run('--full', '--from', 'no such step', '--list');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /no step named "no such step"/);
  assert.match(r.stderr, /bot campaign \(100%\)/);
});

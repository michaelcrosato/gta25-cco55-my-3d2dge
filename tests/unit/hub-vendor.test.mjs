// 52in1's hub files as vendored (PLAN-52IN1.md U0; D53, re-vendored by D60): `vendor/52in1-hub/` is `lib/hub/` at the
// commit DECISIONS records last, the one `tools/hub-sync.mjs` expects by default; its files are hub-sync's list; the
// protocols are the versions this phase builds to; and the pages read as at that commit (AI Hub Languages v1's
// *Checks*: a translation is made once and never reviewed, 52in1 8ceb5a9). `tools/vendor-check.mjs` holds each file
// to its hash. A newer hub is vendored with `tools/hub-sync.mjs --expect <sha>`, and this pin, hub-sync's default and
// DECISIONS move with it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const V = JSON.parse(read('vendor/52in1-hub/VERSION.json')), SYNC = read('tools/hub-sync.mjs');
const HUB_COMMIT = '40dc02bf48f89004b900b96532e83e0b37d87521';   // michaelcrosato/52in1's main on 2026-11-29 (D60)

test('the hub is vendored at the commit D60 records, the one tools/hub-sync.mjs expects', () => {
  assert.equal(V.commit, HUB_COMMIT, 'VERSION.json');
  assert.equal(/const SHA = '([0-9a-f]{40})'/.exec(SYNC)[1], V.commit, 'hub-sync\'s default --expect');
  const d = read('docs/DECISIONS.md'), short = '`' + V.commit.slice(0, 7) + '`';
  assert.ok(d.indexOf('## D60 ') > 0 && d.slice(d.indexOf('## D60 ')).includes(short), 'D60 names the commit');
  assert.ok(d.slice(d.indexOf('## D53 '), d.indexOf('## D54 ')).includes(short), 'D53\'s versions, amended');
});

test('the files are hub-sync\'s list, each from lib/hub/ under its own name', () => {
  const FILES = JSON.parse(/export const FILES = (\[[^\]]*\])/.exec(SYNC)[1].replace(/'/g, '"'));
  assert.deepEqual(Object.keys(V.files), FILES);
  for (const [f, info] of Object.entries(V.files)) assert.equal(info.from, 'lib/hub/' + f);
});

test('the protocols this phase builds to: Session Protocol v1 with client 1.4.0, Catalogue v1, Languages v1', () => {
  assert.deepEqual(V.protocols, { session: 'AI Hub Session Protocol v1', client: '1.4.0', catalogue: 'AI Hub Catalogue v1', languages: 'AI Hub Languages v1' });
  assert.match(read('vendor/52in1-hub/session.js'), /^\/\*! aihub-session 1\.4\.0 — AI Hub Session Protocol v1 client\./);
  for (const [f, title] of [['README.md', V.protocols.session], ['catalogue.md', V.protocols.catalogue], ['languages.md', V.protocols.languages]])
    assert.ok(read('vendor/52in1-hub/' + f).startsWith('# ' + title + '\n'), f + ' is ' + title);
});

test('Languages v1\'s Checks as at that commit: a translation made once, its quality never reviewed, no back-translation', () => {
  const md = read('vendor/52in1-hub/languages.md'), checks = md.slice(md.indexOf('\n## Checks\n'), md.indexOf('\n## Languages\n'));
  assert.ok(checks.includes('These are noted, not rejected, and nobody reviews them:'), 'length, names and missing lines noted only');
  assert.ok(checks.includes('A translation is made once.'));
  assert.ok(!/back-translation/i.test(md), 'the step no longer reads a translation back into English');
});

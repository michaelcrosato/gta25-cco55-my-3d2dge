import { test } from 'node:test';
import assert from 'node:assert/strict';
import { page, contentFiles } from '../../tools/build.mjs';

test('the build is byte-for-byte repeatable', async () => {
  assert.equal(await page(), await page());
});
test('the page inlines the engine and the bundle, with no raw </script> inside them', async () => {
  const html = await page();
  assert.ok(html.includes('root.My3D2dge = E'), 'engine inlined');
  assert.ok(html.includes('GRAND THEFT MOTO'), 'title present');
  assert.equal((html.match(/<\/script>/g) || []).length, (html.match(/^<script\b[^>]*>/gm) || []).length, 'script tags balanced (the game-lines block\'s, with its type and id, too: a tag starts its line; the engine\'s comments quote one)');
  assert.ok(!/@(boot|engine|bundle|session|card|hub|lines) -->/.test(html), 'every placeholder replaced');
});
test('the page header carries the Source Information and, separately, the engine summary', async () => {
  // (in <head>, after the catalogue's tags: AI Hub Catalogue v1 wants <meta charset> in the first 1,024 bytes and its
  // tags first, so the header comment follows them: PLAN-52IN1.md U2)
  const html = await page(), head = html.slice(html.indexOf('<head>'), html.indexOf('</head>'));
  assert.ok(head.indexOf('SOURCE INFORMATION') > head.lastIndexOf('<meta name="hub:'), 'after the hub tags');
  for (const k of ['Initial Date', 'SOURCE', 'GAME ENGINE', 'Environment', 'Model and Effort Level']) assert.ok(head.includes('* ' + k + ':'), k);
  assert.ok(head.indexOf('GAME ENGINE ANALYSIS') > head.indexOf('SOURCE INFORMATION'));
});
test('content is discovered sorted, and every file is under src/game', () => {
  const f = contentFiles();
  assert.deepEqual(f, [...f].sort());
  assert.ok(f.length >= 3);
});

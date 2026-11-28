// GTM-PATCH 9 (PLAN-52IN1.md CAT-6, D54): the engine's session recorder keeps this page's own storage only, and a replay
// removes just those keys before restoring them. In 52in1 every game shares one storage: another game's saves, another
// my-3D2dge game's and the hub's own (ai-hub:) must come through a recording and a replay untouched. In the built page,
// whose first script names the game's keys (tools/build.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const PAGE = pathToFileURL(resolve('dist/index.html')).href;
const OURS = 'my3d2dge:GrandTheftMoto-5S:tune', THEIRS = { 'other-game:save': 'theirs', 'ai-hub:settings': 'hub', 'my3d2dge:Another-Game:save': 'another' };

test('a recording keeps the game\'s own keys only; a replay restores them and leaves every other key alone', async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const ctx = await browser.newContext(), page = await ctx.newPage();
    await page.goto(PAGE + '#title');
    await page.evaluate(([ours, theirs]) => { localStorage.clear(); for (const [k, v] of Object.entries(theirs)) localStorage.setItem(k, v); localStorage.setItem(ours, '{"a":1}'); }, [OURS, THEIRS]);
    await page.goto(PAGE + '?record=1#title');
    await page.waitForFunction(() => window.My3D2dge && window.My3D2dge.session && window.My3D2dge.session.recording && window.My3D2dge.session.data, null, { timeout: 30000 });
    const rec = await page.evaluate(() => JSON.parse(JSON.stringify(window.My3D2dge.session.data)));
    assert.deepEqual(rec.storage.map(([k]) => k), [OURS], 'the recording carries the game\'s own key alone');
    // a replay of a recording that (by an older engine, or by hand) carries other keys too
    rec.storage = [[OURS, '{"a":2}'], ['other-game:save', 'forged'], ['ai-hub:settings', 'forged']];
    const replay = await ctx.newPage();
    await replay.addInitScript(r => { window.__my3d2dgeReplay = r; }, rec);
    await replay.goto(PAGE + '#title');
    await replay.waitForFunction(() => window.My3D2dge && window.My3D2dge.session && window.My3D2dge.session.replaying, null, { timeout: 30000 });
    const store = await replay.evaluate(() => Object.fromEntries(Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).map(k => [k, localStorage.getItem(k)])));
    for (const [k, v] of Object.entries(THEIRS)) assert.equal(store[k], v, k + ' untouched by the replay');
    assert.equal(store[OURS], '{"a":2}', 'the game\'s own key restored from the recording');
  } finally { await browser.close(); }
});

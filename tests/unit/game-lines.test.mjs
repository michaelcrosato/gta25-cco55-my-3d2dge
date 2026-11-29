// The page's game-lines block (AI Hub Languages v1; PLAN-52IN1.md 3.4, LNG-1): written into the page's head at build
// time, after the session client; every lines file's lines (src/**/*.lines.json, and the arcade kit's beside its slice)
// with the engine's own, sorted; good by 52in1's own check (vendor/my-3d2dge/tools/lines.mjs --check). The cabinet's
// game (the engine's shooter kit) speaks through E.t: without its lines in the page it drew its ids ("shooter.radio.sighted").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page, gameLines, bundle, registered } from '../../tools/build.mjs';
import { readBlock, check } from '../../vendor/my-3d2dge/tools/lines.mjs';
import { engineGlobal } from '../harness.mjs';

const html = await page(), block = readBlock(html), inside = registered(await bundle()), kit = JSON.parse(readFileSync(new URL('../../vendor/my-3d2dge/reference/starter-30-shooter.lines.json', import.meta.url), 'utf8'));

test('the page has its game-lines block in the head, after the session client, good by 52in1\'s check', () => {
  assert.ok(block, 'a game-lines block'); const at = html.indexOf('id="game-lines"');
  assert.ok(at > html.indexOf('aihub-session') && at > html.lastIndexOf('<meta name="hub:', html.indexOf('</head>')) && at < html.indexOf('</head>'), 'in the head, after the session client and the hub tags');
  assert.deepEqual(check(html).errors, []); assert.equal(block.version, 1); assert.equal(block.language, 'en');
  assert.deepEqual(Object.keys(block.lines), Object.keys(block.lines).slice().sort(), 'sorted: a rebuild is byte-identical');
  assert.deepEqual(block, gameLines(inside.engineLines)); assert.ok(Array.isArray(block.names), 'names a list (52in1\'s check wants one)'); assert.ok(block.brief, 'a brief');
});
test('the arcade cabinet\'s lines are in it, and E.t shows them in English, not their ids', () => {
  for (const [id, v] of Object.entries(kit.lines)) assert.deepEqual(block.lines[id], v, id);
  const engine = Object.keys(block.lines).filter(id => id.startsWith('engine.'));
  assert.deepEqual(engine, Object.keys(inside.engineLines).sort(), 'and exactly the page\'s engine\'s own: its core\'s and the arcade module\'s, no module it doesn\'t load');
  const E = engineGlobal(); E.lang.load({ lines: block, lang: 'en' });   // (the block, as the page gives it)
  assert.equal(E.t('shooter.radio.sighted'), kit.lines['shooter.radio.sighted']);
});
test('every lines file is registered by the module it serves, and headless the engine shows them: in English, and in a test language when the address asks', async () => {
  const { loadGame } = await import('../harness.mjs');
  const { gtm, game } = await loadGame({ hash: '#title' }), M = gtm.motor;
  const reg = new Set(M.lineIds()), files = Object.keys(block.lines).filter(id => !id.startsWith('engine.'));
  assert.deepEqual(files.filter(id => !reg.has(id)), [], 'a lines file no module registers (an orphan)');
  assert.deepEqual([...reg].filter(id => !(id in block.lines)), [], 'a registered line not in the page\'s block');
  const t = id => gtm.motor.E.t(id);
  assert.equal(t('shooter.radio.sighted'), kit.lines['shooter.radio.sighted'], 'headless, the line, not its id');
  game.dispose && game.dispose();
  const xa = await loadGame({ hash: '#title', query: { lang: 'en-XA' } }), s = xa.gtm.motor.E.t('shooter.radio.sighted');
  assert.ok(s.startsWith('[') && s.endsWith(']') && s !== kit.lines['shooter.radio.sighted'], 'en-XA asked by ?lang=: ' + s);
  xa.game.dispose && xa.game.dispose();
  xa.gtm.motor.E.lang.load({ lines: block, lang: 'en' });   // (E.lang is the engine's: back to English for what runs after)
});
test('the game\'s short lines say what they are (AI Hub Languages v1: a line of one or two words gets a note: a button, a stat, an order or a thing)', () => {
  const words = v => (typeof v === 'string' ? v : v.other).replace(/\{[^{}]*\}/g, ' ').trim().split(/\s+/).filter(Boolean).length;
  const own = id => !/^(engine|dev|shooter)\./.test(id);   // (the engine's own and its kit's are theirs: FEEDBACK-FOR-ENGINE; dev text is never translated)
  const bare = Object.entries(block.lines).filter(([id, v]) => own(id) && words(v) <= 2 && !(block.notes && block.notes[id])).map(([id, v]) => `${id} = ${JSON.stringify(v)}`);
  assert.deepEqual(bare, [], 'short lines without a note');
});
test('the game\'s own words that one place keeps: the title\'s tagline is src/about.js\'s, in capitals; the radar\'s north is a line', async () => {
  const { GAME } = await import('../../src/about.js');
  assert.equal(block.lines['title.tagline'], GAME.tagline.toUpperCase(), 'the logo\'s tagline as 52in1\'s card has it (HUB.tagline)');
  assert.equal(block.lines['hud.north'], 'N', 'the radar\'s compass mark');
  assert.equal(block.lines['ui.scheme.modern'], 'MODERN', 'the control schemes, named once (bindings.js), in the capitals they show in');
  assert.ok(!('settings.control_scheme.modern' in block.lines), 'and nowhere else');
});

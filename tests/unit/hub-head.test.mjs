// The page's head on 52in1's terms (PLAN-52IN1.md U2: CAT-1, CAT-2; AI Hub Catalogue v1, *The head*): the opening the
// catalogue gives, <meta charset> in the first 1,024 bytes, the tags before every script and style but the session
// client, all in the first 512 KB, only the hub: tags the catalogue names, and src/about.js's values within its limits
// and lists (read from the vendored catalogue.md). 52in1's own checker runs on the page too (tools/catalogue-gate.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page } from '../../tools/build.mjs';
import { HUB } from '../../src/about.js';
import { engineGlobal } from '../harness.mjs';

const html = await page(), cat = readFileSync(new URL('../../vendor/52in1-hub/catalogue.md', import.meta.url), 'utf8');
const ticks = s => [...s.matchAll(/`([^`]+)`/g)].map(m => m[1]);
const GENRES = ticks(cat.slice(cat.indexOf('**Genres.**'), cat.indexOf('- `Life Sim`')));
const TAGS = [...cat.slice(cat.indexOf('**Tags.**'), cat.indexOf('### Controls')).matchAll(/^\| (Look|View|Play|Setting|Together|Input) \| (.*) \|$/gm)].flatMap(m => ticks(m[2]));
const NAMED = ['catalogue', 'type', 'genre', 'tags', 'controls', 'model', 'effort', 'harness', 'session', 'source', 'series', 'players', 'multiplayer', 'webgpu', 'dualsense', 'name', 'tagline', 'moment',
  'session-players', 'session-mode', 'session-goal', 'session-howto', 'session-minutes'];   // (and the per-mode -goal-WORD, -howto-WORD, -minutes-WORD)
const tags = [...html.slice(0, 512 * 1024).matchAll(/<meta name="hub:([a-z-]+)" content="([^"]*)">/g)].map(m => [m[1], m[2]]);
const tag = n => (tags.find(([k]) => k === n) || [])[1];

test('the page opens as the catalogue gives it, <meta charset> in the first 1,024 bytes', () => {
  assert.ok(html.startsWith('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'), html.slice(0, 80));
  assert.ok(html.indexOf('<meta charset="utf-8">') < 1024);
});
test('the hub tags come before every script and style but the session client, and only the ones the catalogue names', () => {
  const lastTag = html.lastIndexOf('<meta name="hub:', 512 * 1024), head = html.slice(0, lastTag);
  const scripts = [...head.matchAll(/<script\b[^>]*>/g)];
  assert.ok(scripts.every(m => html.slice(m.index, m.index + 80).includes('aihub-session')), 'only the session client is a script before the tags');
  assert.ok(!/<style\b/.test(head), 'no style before the tags');
  for (const [k] of tags) assert.ok(NAMED.includes(k) || /^session-(goal|howto|minutes)-[a-z-]+$/.test(k), 'a hub tag the catalogue names: hub:' + k);
  assert.equal(new Set(tags.filter(([k]) => k !== 'moment').map(([k]) => k)).size, tags.filter(([k]) => k !== 'moment').length, 'each tag once (hub:moment aside)');
});
test('the card\'s values are within the catalogue\'s limits and lists', () => {
  const title = /<title>([^<]*)<\/title>/.exec(html)[1], [name, tagline] = title.split(' — ');
  assert.equal(name, HUB.name); assert.ok(name.length <= 40 && tagline.length <= 60, title);
  const desc = /<meta name="description" content="([^"]*)">/.exec(html)[1]; assert.ok(desc.length <= 200 && desc === HUB.description);
  assert.match(/<meta name="theme-color" content="([^"]*)">/.exec(html)[1], /^#[0-9a-f]{6}$/i);
  const icon = /<link rel="icon"[^>]*href="(data:image\/[^"]+)"/.exec(html); assert.ok(icon && icon[1].length <= 32 * 1024, 'an inline icon of at most 32 KB');
  assert.equal(tag('catalogue'), '1'); assert.ok(['Game', 'Tech demo', 'Tool'].includes(tag('type')));
  assert.ok(GENRES.length === 16 && GENRES.includes(tag('genre')), 'a genre from the list: ' + tag('genre'));
  const t = tag('tags').split(', '); assert.ok(t.length >= 2 && t.length <= 5 && t.every(x => TAGS.includes(x)), 'two to five tags from the list: ' + t);
  assert.ok(tag('controls').length <= 160 && tag('controls').split('; ').every(c => / to /.test(c)), 'KEYS to ACTION; ...');
  for (const n of ['harness', 'source', 'series']) assert.ok(tag(n) && tag(n).length <= 60, 'hub:' + n);
});
test('52in1\'s client is pasted byte for byte as the first script, right after <meta charset> (SES-1: the hub replaces only an unmodified copy)', () => {
  const client = readFileSync(new URL('../../vendor/52in1-hub/session.js', import.meta.url), 'utf8');
  const open = '<meta charset="utf-8">\n<script>\n', at = html.indexOf(open);
  assert.equal(at, html.indexOf('<meta charset="utf-8">'), 'the first thing after <meta charset>');
  assert.equal(html.indexOf('<script'), at + '<meta charset="utf-8">\n'.length, 'the first script');
  const body = html.slice(at + open.length, html.indexOf('\n</script>', at + open.length));
  assert.ok(body === client, 'unmodified: ' + body.length + ' of ' + client.length + ' bytes alike');
});
test('the card and the controls name the pad\'s aim as the default scheme binds it (a session starts on the defaults: its storage is empty)', async () => {
  engineGlobal(); const { SCHEMES, DEFAULT_SCHEME } = await import('../../src/motor/input/bindings.js');
  const S = SCHEMES[DEFAULT_SCHEME], held = S.stickAim && S.stickAim.onFoot, NAMES = ['Cross', 'Circle', 'Square', 'Triangle', 'L1', 'R1', 'L2', 'R2'];
  const pad = held ? S.map.onFoot[held].find(c => /^Pad\d+$/.test(c)) : null, button = pad ? NAMES[+pad.slice(3)] : null;
  for (const [what, text] of [['hub:session-howto', HUB.session.howto], ['hub:controls', HUB.controls]]) {
    if (button) assert.ok(text.includes(button + '+right stick to aim'), `${what}: the right stick aims only with ${button} held: "${text}"`);
    else assert.ok(text.includes('right stick to aim'), what);
  }
});

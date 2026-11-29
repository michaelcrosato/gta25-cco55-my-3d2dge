// The 52in1 package's rules (tools/package.mjs; PLAN-52IN1.md U7, CAT-2, CAT-3; D3): hub:model and hub:effort stamped
// into the packaged page alone, where the catalogue puts them; a model named as its maker names it, never an id; the
// covers read as baseline JPEGs of their size; the slug as the wall makes it from the file's name.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stamp, checkModel, jpegInfo, slugOf, COVERS, EFFORTS } from '../../tools/package.mjs';

const page = readFileSync(new URL('../../dist/index.html', import.meta.url), 'utf8');
test('the repository\'s page carries no hub:model or hub:effort (D3); the package\'s carries both, after hub:controls', () => {
  assert.ok(!/<meta name="hub:(model|effort)"/.test(page), 'dist/index.html: no model tag');
  const s = stamp(page, { model: 'Claude Opus 5.5', effort: 'xhigh' });
  const tags = [...s.matchAll(/<meta name="(hub:[a-z-]+)"/g)].map(m => m[1]);
  const at = tags.indexOf('hub:controls');
  assert.deepEqual(tags.slice(at, at + 4), ['hub:controls', 'hub:model', 'hub:effort', 'hub:harness'], 'in the catalogue\'s order');
  assert.ok(s.includes('<meta name="hub:model" content="Claude Opus 5.5">') && s.includes('<meta name="hub:effort" content="xhigh">'));
  assert.equal(s.length - page.length, '<meta name="hub:model" content="Claude Opus 5.5">\n<meta name="hub:effort" content="xhigh">\n'.length, 'nothing else changed');
  assert.ok(!/hub:effort/.test(stamp(page, { model: 'Claude Opus 5.5', effort: 'none' })), 'effort none: the tag left out');
  assert.throws(() => stamp(s, { model: 'X 1', effort: 'low' }), /already/, 'never stamped twice');
  assert.ok(stamp(page, { model: 'A "B" <c>', effort: 'low' }).includes('content="A &quot;B&quot; &lt;c&gt;"'), 'the value escaped');
  assert.deepEqual(EFFORTS, ['low', 'medium', 'high', 'xhigh', 'max', 'ultra'], 'the catalogue\'s efforts');
});
test('a model as its maker names it, with its version, at most 40 characters; an identifier refused', () => {
  assert.equal(checkModel('Claude Opus 5.5'), null);
  assert.match(checkModel('claude-opus-5-5'), /identifier/);
  assert.match(checkModel('x'.repeat(41)), /at most 40/);
  assert.match(checkModel(null), /no --model/);
});
test('a JPEG\'s size and frame read from its markers: baseline (SOF0) or progressive (SOF2)', () => {
  const jpeg = sof => Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, sof, 0, 11, 8, 0x05, 0xa0, 0x07, 0x80, 3, 0, 0, 0, 0xff, 0xd9]);
  assert.deepEqual(jpegInfo(jpeg(0xc0)), { baseline: true, height: 1440, width: 1920 });
  assert.equal(jpegInfo(jpeg(0xc2)).baseline, false);
  assert.equal(jpegInfo(Buffer.from('not a jpeg')), null);
});
test('the slug as the wall makes it: the version at the end left off, so -v2 is a new build of gta25-index', () => {
  assert.equal(slugOf('gta25-index-v2'), 'gta25-index');
  assert.equal(slugOf('Grand-Théft--Moto-1.2'), 'grand-theft-moto');
  assert.equal(slugOf('grand-theft-moto'), 'grand-theft-moto');
  assert.equal(COVERS.length, 3, 'three covers: the title, then two moments of play');
  assert.ok(!COVERS[0].q.includes('lang') && COVERS.every(c => !/lang=|session|hub/.test(c.q)), 'in English, outside a session');
});
test('the checker read as the catalogue asks: an error fails, a warning fails unless answered, a note is only told', async () => {
  const { verdicts } = await import('../../tools/package.mjs');
  const v = verdicts([
    { level: 'note', text: 'gta25-index is on the wall as Grand Theft Moto: this is its build 2' },
    { level: 'warning', text: 'the page opens a controller itself (navigator.hid): in the hub it cannot' },
    { level: 'warning', text: 'something not looked at' },
    { level: 'error', text: 'no screenshots: covers/x/0.jpg' },
  ]);
  assert.deepEqual(v.notes, ['gta25-index is on the wall as Grand Theft Moto: this is its build 2']);
  assert.equal(v.answered.length, 1, 'the WebHID warning, answered (U3)');
  assert.deepEqual(v.bad, ['warning: something not looked at', 'error: no screenshots: covers/x/0.jpg']);
});

// What reads a Line reads it as text (U6, D59): the content's words are Lines since U6 P9-P11, and where a tool or the
// debug snapshot gives one out, it gives the text the player reads, never the Line's data ({ line, vars }, which a
// report prints as [object Object]); a line that counts a thing has plural forms on {count}.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGame } from '../harness.mjs';
import { checklist } from '../../tools/bot-campaign.mjs';

test('the Lead Farm\'s ammo counts its rounds: plural forms on {count}, its English as before', async () => {
  const { gtm, game } = await loadGame({ hash: '#title' }), M = gtm.motor;
  const en = M.english('game.economy.ammo');
  assert.ok(en && typeof en === 'object' && en.one && en.other, 'plural forms: ' + JSON.stringify(en));
  const items = [...M.get('shops', 'lead-farm').items].filter(q => q.kind === 'ammo');
  assert.deepEqual(items.map(q => M.str(q.name)), ['Snub .38 ammo x36', 'Buzzsaw ammo x90', 'Persuader ammo x24', 'Nail Gun ammo x120', 'Flare Gun ammo x12']);
  assert.ok(items.every(q => q.name.vars.count === q.amount), 'the box\'s rounds, the count');
  game.dispose && game.dispose();
});
test('the bot campaign\'s completion checklist: each row\'s label as text, its English as the report printed it', async () => {
  const { game, gtm } = await loadGame({ hash: '#play', query: { seed: '1' } });
  game.advance(.3);
  const items = [...checklist(gtm.motor, gtm.career.save)];   // (what the campaign gives back: its items)
  assert.deepEqual(items.map(q => q.label), ['Missions', 'Jobs at level 3', 'Street races', 'MAYHEM', 'Arcade high scores', 'Unique stunt jumps', 'Moto Tokens', 'Properties']);
  assert.ok(items.every(q => typeof q.label === 'string' && q.of > 0), 'text, never a Line; each row counted');
  game.dispose && game.dispose();
});
test('the attract mode\'s snapshot gives a reel stage\'s caption as text, as it gives the objective', async () => {
  const { game, gtm, snap } = await loadGame({ hash: 'attract', query: { seed: '3' } }), M = gtm.motor;
  for (let t = 0; t < 20 && !(gtm.director && gtm.director.caption && M.isLine(gtm.director.caption.text)); t += .5) game.advance(.5);
  const C = gtm.director.caption;
  assert.ok(C && M.isLine(C.text), 'a stage\'s caption, a Line');
  assert.equal(snap().caption, M.str(C.text)); assert.equal(typeof snap().caption, 'string');
  game.dispose && game.dispose();
});

// The bot campaign buys a property through the career's BUY question (PLAN.md 15.4; U6): the question's buttons are
// Lines since U6 P5 (career.no, career.buy_it), and the campaign found its BUY button by its English
// (/^BUY/.test(q.label)), which a Line never matches: the button was not found and the campaign threw, at the first
// property it bought, in test:full's campaign to 100%. It finds the button by its line's id now, in any language.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { campaign } from '../../tools/bot-campaign.mjs';

test('the campaign buys the Palm Car Wash through its BUY question', async () => {
  const r = await campaign({ seed: 1, hours: .2, out: () => {}, only: ['car-wash'],
    prep: (gtm, S) => { S.missions.done = gtm.motor.all('missions').map(m => m.id); gtm.crew.fund = 20000; } });
  const step = r.steps.find(s => s.what === 'property' && s.id === 'car-wash');
  assert.ok(step, 'the car wash was tried: ' + JSON.stringify(r.steps.map(s => s.what + ' ' + s.id)));
  assert.ok(step.ok, 'bought: ' + JSON.stringify(step));
  assert.deepEqual(r.errors, [], 'no errors');
});

// The simulation in every language (PLAN-52IN1.md U6: text is presentation): the hash ledger's scenarios the mission bot
// plays (it keys its state on what the objective shows) run in the three test languages, the page's ?lang= (en-XA:
// brackets and accents; zh-XC: Chinese characters; ar-XB: Arabic, right to left), each step's state the same as the
// English one recorded in tests/fixtures/lines/hash-ledger.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SCENARIOS, series } from './hash-scenarios.mjs';

const was = JSON.parse(readFileSync(new URL('../fixtures/lines/hash-ledger.json', import.meta.url), 'utf8'));
for (const id of ['holy-rollers', 'lcourier', 'round']) for (const lang of ['en-XA', 'zh-XC', 'ar-XB']) {
  test(`${id} in ${lang}: the simulation as in English, step for step`, async () => {
    const sc = SCENARIOS.find(s => s.id === id);
    assert.deepEqual(await series({ ...sc, query: { ...sc.query, lang } }), was[id]);
  });
}

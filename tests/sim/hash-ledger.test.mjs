// The hash ledger (PLAN-52IN1.md U6): the simulation's state (game.stateHash()) every two seconds through five
// scenarios, held to tests/fixtures/lines/hash-ledger.json, so moving the game's words into lines (U6) is proved to leave
// the simulation as it was: free roam in the traffic and the crowd, a mission and a job played by the mission bot (the
// bot keys its state on what the objective shows), the attract mode's reels and a 52in1 round played by the bot. A
// change to it is made on purpose: HASH_LEDGER_WRITE=1 node --test tests/sim/hash-ledger.test.mjs, its cause named.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { SCENARIOS, SECS, EVERY, series } from './hash-scenarios.mjs';

const FILE = new URL('../fixtures/lines/hash-ledger.json', import.meta.url);
const write = process.env.HASH_LEDGER_WRITE === '1', was = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {}, now = {};
for (const sc of SCENARIOS) {
  test(`the simulation as recorded: ${sc.id} (${SECS} s, its state every ${EVERY} s)`, async () => {
    now[sc.id] = await series(sc);
    if (write) { writeFileSync(FILE, JSON.stringify({ ...was, ...now }, null, 1) + '\n'); return; }
    assert.ok(was[sc.id], `no ledger for ${sc.id}: record it (HASH_LEDGER_WRITE=1)`);
    assert.deepEqual(now[sc.id], was[sc.id], `${sc.id}: the simulation is not as recorded`);
  });
}

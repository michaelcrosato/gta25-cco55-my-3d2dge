// A save keeps ids and numbers, never sentences (PLAN-52IN1.md LNG-6; AI Hub Languages v1, *Building*: "saves keep ids
// and numbers"), headless: the save the game writes after some play (on foot, a mission passed with its medal, a job's
// level, a car stashed, a property bought, a Moto Token found, a stunt jump landed) holds no word, each string in it, key
// or value, an id; and an older or hand-edited save carrying words (the label older builds wrote, a sentence where an id
// or a list of ids belongs) loses them when read, keeping its ids and numbers, and loads.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGame, engineGlobal } from '../harness.mjs';

const ID = /^[a-z0-9][a-zA-Z0-9_.-]*$/, COLOR = /^#[0-9a-f]{3,8}$/i;
/** every string in a save that is not an id (an id: no spaces, a registry's id pattern, a colour, or a known key such as
 *  the game's own id), keys and values, as "path = value" */
function words(x, known, path = 'save', out = []) {
  if (typeof x === 'string') { if (!(known.has(x) || ID.test(x) || COLOR.test(x))) out.push(`${path} = ${JSON.stringify(x)}`); }
  else if (Array.isArray(x)) x.forEach((y, i) => words(y, known, `${path}[${i}]`, out));
  else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) { if (!ID.test(k)) out.push(`${path} has the key ${JSON.stringify(k)}`); words(y, known, `${path}.${k}`, out); }
  return out;
}
const plain = x => JSON.parse(JSON.stringify(x));   // (the game's objects are another realm's)
async function career() {
  const g = await loadGame({ hash: '#play/safehouse', query: { seed: '1999', time: 'day', weather: 'clear' } }); g.game.advance(1);
  const M = g.gtm.motor, C = g.gtm.career; C.saves.backend = M.memoryBackend();
  const run = (secs, until) => { for (let t = 0; t < secs && !until(); t += .25) g.game.advance(.25); };
  return { ...g, M, C, run, known: new Set([C.saves.game]) };
}

test('the save the game writes after some play holds ids and numbers, no word (evidence: LNG-6 as built)', async () => {
  const { game, gtm, M, C, run, known } = await career(), p = gtm.crew.ped;
  game.input.press('KeyD'); game.advance(2); game.input.release('KeyD'); game.advance(.5);   // (a walk)
  // a mission passed (its medal by its bonus) and a job's level, each with its title, brief and bonus in words
  M.defMission('fx_words', { title: 'Fixture: the words stay home', brief: ['A sentence the save never keeps.'], rewards: { cash: 900, respect: { saints: 5 } },
    bonus: [{ id: 'quick', text: 'Done in five seconds', check: m => m.elapsed < 5 }], stages: [{ id: 'go', setup() {}, *run(m) { yield m.wait(.5); } }] });
  C.startMission('fx_words'); run(4, () => C.R.state !== 'running'); assert.equal(C.R.result.passed, true); C.close(); game.advance(.5);
  M.def('activities', 'fx_words_job', { title: 'Fixture job: level by level', kind: 'job', levels: 3, district: 'lowtown', rewards: { cash: 100 }, stages: [{ id: 'go', setup() {}, *run(m) { yield m.wait(.5); } }] });
  C.startMission('fx_words_job', { activity: true, level: 2 }); run(4, () => C.R.state !== 'running'); assert.equal(C.R.result.passed, true); C.close(); game.advance(.5);
  // a car stashed in the garage (a mission's), a property bought, a Moto Token walked over, a stunt jump landed
  const v = gtm.fleet.vehicles.find(q => !q.wrecked && q.def.palette); C.stash(v, 'getaway');
  gtm.crew.fund = 500000; const pr = M.all('properties').find(q => !C.econ.owned(q.id)); assert.ok(C.econ.buyProperty(pr.id, pr).ok, 'bought ' + pr.id);
  const tok = gtm.combat.pickups.list.find(k => k.kind === 'token' && !k.z); assert.ok(tok, 'a Moto Token laid out on the street'); p.place(tok.x, tok.y); game.advance(.3);
  const jump = M.all('stunts').find(s => s.district === 'lowtown'), b = { x: jump.takeoff[0], y: jump.takeoff[1], z: 10, airborne: true, rollA: 0, flipped: false }, car = { body: b, wrecked: false };
  for (let t = 0; t < 1; t += .1) { b.x += 25; C.stunts.update(.1, car); } b.airborne = false; assert.ok(C.stunts.update(.1, car), 'the jump counted');
  assert.equal(C.write('1').ok, true);
  const saved = JSON.parse(C.saves.backend.get(C.saves.key('1')));
  assert.ok(saved.missions.done.includes('fx_words') && saved.missions.medals.fx_words, 'the mission and its medal kept');
  assert.equal(saved.activities.fx_words_job, 2, 'the job\'s level'); assert.equal(saved.garage[0].id, 'getaway'); assert.ok(saved.properties.some(q => q.id === pr.id));
  assert.ok(saved.collectibles.includes(tok.id) && saved.stunts.includes(jump.id), 'the token and the jump');
  assert.deepEqual(words(saved, known), [], 'no word in the save');
  assert.equal((game.errors || []).length, 0, JSON.stringify(game.errors));
  game.dispose && game.dispose();
});

// an older or hand-edited save: the label older builds wrote ("Lowtown"), and words wherever a string is kept
const OLD = {
  schema: 1, game: 'GrandTheftMoto-5S', slot: '2', label: 'Lowtown', place: 'The Greasy Spoke, Lowtown', district: 'Lowtown Docks', weather: 'Light rain', active: 'viv', crewFund: 4321,
  protagonists: { viv: { map: 'Lowtown', weapons: ['fists', 'snub38', 'Snub .38 revolver'], current: 'Snub .38 revolver', ammo: { snub38: 18, 'Snub .38 rounds': 6 }, health: 80, name: 'Viv' } },
  missions: { done: ['saints_holy_rollers', 'Holy Rollers'], medals: { saints_holy_rollers: 'gold', 'Holy Rollers': 'Gold medal' }, titles: ['Holy Rollers'] },
  activities: { job_lcourier: 2, 'L Courier': 'Level 2 of 3', job_cabbie: 'Third time lucky' },
  collectibles: ['mt-hill-park', 'The token by the park'], stunts: ['garage-roof', 'The Car Park Roof'],
  properties: [{ id: 'car-wash', till: 120, name: 'Sudz Car Wash' }, 'Sudz Car Wash', { id: 'The Car Wash', till: 5 }],
  garage: [{ id: 'getaway', def: 'cruiser', color: '#1a2440', mods: { armor: true, nitro: 2, bomb: 'remote', note: 'Fitted by Lefty' }, at: [1200, 1400, 1.571], name: 'Lefty\'s getaway car' },
    { id: 'A car by the bridge', def: 'cruiser', at: [10, 10, 0] }],
};
test('an older save\'s words are lost as it is read: its label and every sentence where an id belongs; its ids and numbers kept, and it loads', async () => {
  const { game, gtm, C, known } = await career(), S = C.saves;
  S.backend.set(S.key('2'), JSON.stringify(OLD));
  const r = S.read('2'), d = plain(r.data);
  assert.equal(r.error, null);
  assert.deepEqual(words(d, known), [], 'no word left in the save as read');
  assert.equal(d.label, undefined, 'the label older builds wrote'); assert.equal(d.place, undefined);
  assert.equal(d.district, 'lowtown', 'a district that is no id: Lowtown\'s, as the play scene would choose'); assert.equal(d.weather, 'clear');
  const viv = d.protagonists.viv;
  assert.deepEqual(viv.weapons, ['fists', 'snub38']); assert.equal(viv.current, 'fists'); assert.deepEqual(viv.ammo, { snub38: 18 }); assert.equal(viv.map, 'lowtown'); assert.equal(viv.health, 80);
  assert.deepEqual(d.missions, { done: ['saints_holy_rollers'], medals: { saints_holy_rollers: 'gold' } });
  assert.deepEqual(d.activities, { job_lcourier: 2 });
  assert.deepEqual(d.collectibles, ['mt-hill-park']); assert.deepEqual(d.stunts, ['garage-roof']);
  assert.deepEqual(d.properties, [{ id: 'car-wash', till: 120 }]);
  assert.deepEqual(d.garage, [{ id: 'getaway', def: 'cruiser', color: '#1a2440', mods: { armor: true, nitro: 2, bomb: 'remote' }, at: [1200, 1400, 1.571] }]);
  assert.equal(d.crewFund, 4321); assert.equal(d.active, 'viv');
  // (the load screen's card: its district's name, from the id it keeps, never the label it carried)
  const card = S.list().find(q => q.slot === '2'); assert.notEqual(gtm.motor.str(card.label), 'Lowtown Docks'); assert.equal(gtm.motor.str(card.label), gtm.motor.str(gtm.motor.get('districts', 'lowtown').name));
  // and it loads: the stashed car where it was left, the property owned, the mission done
  game.go('play', { load: '2' }); game.advance(1);
  const C2 = gtm.career; assert.notEqual(C2, C);
  assert.ok(C2.garaged('getaway'), 'the stashed car'); assert.ok(C2.econ.owned('car-wash'), 'the property'); assert.ok(C2.save.missions.done.includes('saints_holy_rollers'));
  assert.equal(gtm.crew.active, 'viv'); assert.equal(gtm.crew.fund, 4321);
  assert.equal((game.errors || []).length, 0, JSON.stringify(game.errors));
  game.dispose && game.dispose();
});

test('every id a save can keep has the form a save keeps (or a save would drop it as it loads): each registry kind\'s ids, the Moto Tokens\' spots and the ids missions stash cars under', async () => {
  const g = await loadGame({ hash: '#title' }), M = g.gtm.motor; engineGlobal();
  const { SAVE_ID } = await import('../../src/game/save.js');
  const bad = [], seen = { kinds: 0, ids: 0, spots: 0, stashes: 0 };
  for (const k of M.kinds()) {
    seen.kinds++;
    for (const d of M.all(k)) {
      if (d && typeof d.id === 'string') { seen.ids++; if (!SAVE_ID.test(d.id)) bad.push(`${k}: ${d.id}`); }
      for (const s of (d && Array.isArray(d.spots) ? d.spots : [])) if (s && typeof s.id === 'string') { seen.spots++; if (!SAVE_ID.test(s.id)) bad.push(`${k} ${d.id}'s spot: ${s.id}`); }
    }
  }
  const { readFileSync, readdirSync } = await import('node:fs'), { join } = await import('node:path');
  const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.js') ? [join(dir, e.name)] : []));
  for (const f of walk('src/game')) for (const [, at] of readFileSync(f, 'utf8').matchAll(/\.stash\([^,()]+(?:\([^()]*\))?[^,()]*,\s*'([^']+)'/g)) { seen.stashes++; if (!SAVE_ID.test(at)) bad.push(`${f}: stash '${at}'`); }
  assert.ok(seen.kinds > 20 && seen.ids > 300 && seen.spots >= 25 && seen.stashes >= 3, 'the walk found the game\'s ids: ' + JSON.stringify(seen));
  assert.deepEqual(bad, [], 'ids a save would drop');
});


// Inside 52in1 (PLAN-52IN1.md U3, SET-2, SET-3): a DualSense's light bar and adaptive triggers go through the hub's own
// channel (window.AIHubSettings.dualsense), each only while the player's settings allow it; WebHID is never touched there;
// the rumble goes by the Gamepad API, which the hub scales. On a page of its own, WebHID as L7 built it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { engineGlobal } from '../harness.mjs';

engineGlobal();
const { HubDualSense, hubTrigger, dualSenseFor } = await import('../../src/motor/input/hub-dualsense.js');
const { DualSenseHID } = await import('../../src/motor/input/dualsense-hid.js');
const { Rumble } = await import('../../src/motor/input/rumble.js');

/** a stand-in for 52in1's settings: its DualSense channel records every call */
const hubWith = (flags = {}) => { const calls = []; return { calls, dualsense: { connected: true, lightbar: true, triggers: true, ...flags, light: c => calls.push(['light', c]), trigger: (w, e) => calls.push(['trigger', w, e]) } }; };

test('MOTOR\'s trigger effects as the hub\'s: resist, weapon, vibrate, travel and force 0..1', () => {
  assert.deepEqual(hubTrigger({ mode: 'feedback', from: 3, k: 4 }), { kind: 'resist', from: 3 / 9, strength: .5 });
  assert.deepEqual(hubTrigger({ mode: 'weapon', from: 2, to: 6, k: 8 }), { kind: 'weapon', from: 2 / 9, to: 6 / 9, strength: 1 });
  assert.deepEqual(hubTrigger({ mode: 'vibration', from: 0, k: 2, hz: 30 }), { kind: 'vibrate', from: 0, strength: .25, frequency: 30 });
  assert.equal(hubTrigger({ mode: 'off' }), null); assert.equal(hubTrigger({ mode: 'feedback', from: 3, k: 0 }), null); assert.equal(hubTrigger(null), null);
});
test('the hub\'s channel gets what changed, once; a flag the player turned off lets that extra go', async () => {
  const S = hubWith(), H = new HubDualSense(S);
  assert.equal(H.connected, false, 'not before the setting opens it'); await H.connect(); assert.equal(H.connected, true);
  H.trigger('right', { mode: 'weapon', from: 2, to: 6, k: 8 }); H.light(255, 90, 74); H.flush();
  assert.deepEqual(S.calls, [['trigger', 'left', null], ['trigger', 'right', { kind: 'weapon', from: 2 / 9, to: 6 / 9, strength: 1 }], ['light', '#ff5a4a']]);
  S.calls.length = 0; H.trigger('right', { mode: 'weapon', from: 2, to: 6, k: 8 }); H.light(255, 90, 74); H.flush(); assert.deepEqual(S.calls, [], 'nothing again when nothing changed');
  S.dualsense.triggers = false; S.dualsense.lightbar = false; H.flush();
  assert.deepEqual(S.calls, [['trigger', 'right', null], ['light', null]], 'triggers let go and the light given back');
  S.calls.length = 0; await H.close(); assert.deepEqual(S.calls, [['trigger', 'both', null], ['light', null]]); assert.equal(H.connected, false);
  S.dualsense.connected = false; await H.connect(); S.calls.length = 0; H.flush(); assert.deepEqual(S.calls, [], 'nothing without a DualSense');
});
test('inside 52in1 the page never opens WebHID; on its own page it does, where the browser has it', () => {
  const touched = [], nav = { get hid() { touched.push('hid'); return { getDevices() {} }; } };
  const inside = dualSenseFor({ headless: false }, { AIHubSettings: hubWith(), navigator: nav });
  assert.ok(inside instanceof HubDualSense); assert.deepEqual(touched, [], 'navigator.hid never read in the hub');
  assert.ok(dualSenseFor({ headless: false }, { navigator: nav }) instanceof DualSenseHID);
  assert.equal(dualSenseFor({ headless: false }, { navigator: {} }), null); assert.equal(dualSenseFor({ headless: true }, { AIHubSettings: hubWith() }), null);
});
test('the rumble goes by the Gamepad API with the hub\'s channel open (the hub scales it), by WebHID\'s report otherwise', async () => {
  const pads = [], motors = [], input = { rumble: (k, s) => { pads.push([k, s]); return true; }, rumbleScale: .6 };
  const hub = new HubDualSense(hubWith()); await hub.connect();
  new Rumble({ headless: false, input, haptics: hub }).shake(.5, .2);
  assert.deepEqual(pads, [[.5, .2]], 'by the Gamepad API');
  const hid = { connected: true, motors: (a, b, s) => { motors.push([a, b, s]); return true; } };
  new Rumble({ headless: false, input, haptics: hid }).shake(.5, .2);
  assert.equal(motors.length, 1, 'by the DualSense\'s own report on a page of its own'); assert.equal(pads.length, 1);
});

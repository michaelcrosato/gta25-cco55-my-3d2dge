// Reel: JOYRIDE (PLAN.md 9.11). A carjack on Gnome Row, north through the traffic at a racer's pace, right up the
// Loop's north-west ramp and south along its west leg, right into the Loop Gap and off its open end in slow motion: TOP,
// then MODE 7 on the deck and for the jump. Played by the mission bot from its hints (the jump's run-up: full
// throttle on a heading), in a fresh world each time.
import { defReel, lines } from '../../motor/index.js';
import LINES from './joyride.lines.json' with { type: 'json' };
const TXT = lines(LINES, 'reel.joyride');   // (its words: joyride.lines.json, U6; T is the tile size here)

const T = 16, C = (x, y, z) => (z === undefined ? [x * T + 8, y * T + 8] : [x * T + 8, y * T + 8, z]);
const JACK = C(6, 100);                                             // (Gnome Row, northbound)
const STREET = [C(6, 82)];                                          // (north up Gnome Row to Loop Avenue)
const DECK = [C(30, 80, 64), C(32, 86, 64)], GAP_IN = C(26, 91, 64);   // (up the north-west ramp, south on the west leg, right into the Gap)

defReel('joyride', {
  title: TXT('title'), shows: TXT('shows'), views: ['top', 'side7'], time: 80,
  stages: [
    { id: 'jack', view: 'top', caption: TXT('caption.jack'),
      setup(m) {
        m.as('dex'); m.time(17.5); m.weather('clear');
        const q = m.lane(JACK, -Math.PI / 2);
        m.spawn.vehicle('zephyr', [q.x, q.y], { tag: 'ride', heading: q.heading, driver: 'office', color: '#d23a3a' });
        const side = q.heading + Math.PI / 2; m.place('player', [q.x + Math.cos(side) * 26, q.y + Math.sin(side) * 26]);
      },
      *run(m) { yield m.enter('ride', { text: TXT('obj.car') }); } },
    { id: 'weave', view: 'top', caption: TXT('caption.weave'),
      setup(m) { m.as('dex'); },
      *run(m) { yield m.race(STREET, { text: TXT('obj.go'), radius: 60 }); } },
    { id: 'deck', view: 'side7', caption: TXT('caption.deck'),
      setup(m) { m.as('dex'); m.view('side7', { heading: 'south' }); },   // (MODE 7's rail down the west leg)
      *run(m) { yield m.race(DECK, { text: TXT('obj.loop'), radius: 50 }); yield m.race([GAP_IN], { text: TXT('obj.gap'), radius: 40 }); } },
    { id: 'jump', view: 'side7', caption: TXT('caption.jump'),
      setup(m) { m.as('dex'); m.view('side7', { heading: 'west' }); },   // (the rail along the Gap: the flight across the frame's depth)
      *run(m) {
        m.objective(TXT('obj.floor'), { hint: { kind: 'drive', heading: Math.PI, nitro: true } });
        let air = false;
        yield m.waitUntil(mm => {   // (slow motion while it flies)
          const b = mm.vehicle && mm.vehicle.body;
          if (b && b.airborne) { air = true; mm.slowmo(.3); return false; }
          if (air) { mm.slowmo(1); return true; }
          return mm.stageTime > 12;
        });
        m.objective('', {});
        yield m.wait(1.5);
      } },
  ],
});

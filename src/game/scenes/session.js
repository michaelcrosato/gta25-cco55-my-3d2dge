// 52in1's round (PLAN-52IN1.md U4, SES-3 to SES-7): the page's first scene when 52in1 opened it for a session (the
// hub's client says so from the page's first line: AIHub.active). No title, menu or prompt before the round (the hub's
// card is the card): it connects with the online modes the game offers, takes the round's seed (the same world on
// every copy), deals the round's job by that seed and goes straight into it, the play scene holding the world still
// until the hub's clock starts it (src/game/scenes/play.js). With no hub after all (connect() answering null), the
// title, as on the game's own page. Outside a session main.js never opens it.
import { def, all, HubSession, UI } from '../../motor/index.js';
import { drawLogo } from './title.js';

/** the online modes the game offers, from its rounds (each a rounds entry: src/game/rounds/) */
export const sessionModes = () => [...new Set(all('rounds').map(r => r.mode))].sort();

def('scenes', 'session', {
  make(app) {
    const { game } = app;
    let S = null, note = 'GETTING THE ROUND READY', t = 0;
    function start(info) {
      const round = all('rounds').filter(r => r.mode === info.mode).sort((a, b) => (a.id < b.id ? -1 : 1))[0];
      if (!round) { note = 'THIS MODE ISN\'T THE GAME\'S'; S.fail('no round for the mode ' + info.mode); return; }
      app.seed = S.seed;   // (the world, its streams and the radio from the round's seed: the same on every copy)
      const pick = round.pick(S.rng('round'));
      game.go('play', { route: pick.route, level: pick.level, session: S, round });
    }
    return {
      view: 'iso',
      enter() {
        t = 0; note = 'GETTING THE ROUND READY'; if (S) S.dispose();
        S = HubSession.open({ modes: sessionModes(), seats: [1, 4] });
        if (!S) { game.go('title'); return; }
        S.connect().then(info => { if (!info) game.go('title'); else start(info); },
          e => { note = 'THIS ROUND COULD NOT START'; S.fail('connect: ' + ((e && e.message) || e)); });
      },
      update(dt) { t += dt; },
      hud(P) {
        P.fill(0, 0, P.W, P.H, '#05030c', 1);
        const Lg = drawLogo(P, Math.max(P.safe[1] + 4, P.H / 2 - 60)), dots = '.'.repeat(1 + Math.floor(t * 2) % 3);
        P.text(note + (note === 'GETTING THE ROUND READY' ? dots : ''), P.W / 2, Lg.menu + 6, UI.dim, { align: 'center' });
      },
    };
  },
});

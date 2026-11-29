// 52in1's round (PLAN-52IN1.md U4, SES-3 to SES-7): the page's first scene when 52in1 opened it for a session (the
// hub's client says so from the page's first line: AIHub.active). No title, menu or prompt before the round (the hub's
// card is the card): it connects with the online modes the game offers, takes the round's seed (the same world on
// every copy), deals the round's job by that seed (in moments, the moment the welcome names) and goes straight into it,
// the play scene holding the world still until the hub's clock starts it (src/game/scenes/play.js). With no hub after
// all (connect() answering null), the title, as on the game's own page. Outside a session main.js never opens it.
import { def, all, HubSession, momentRound, momentRngFrom, UI, lines } from '../../motor/index.js';
import { drawLogo } from './title.js';
import LINES from './session.lines.json' with { type: 'json' };
const T = lines(LINES, 'session');   // (its words: session.lines.json, U6)

/** the online modes the game offers: its rounds' (src/game/rounds/), and moments once it has five (the protocol's least
 *  for a new game; src/game/moments/) */
export const sessionModes = () => [...new Set([...all('rounds').map(r => r.mode), ...(all('moments').length >= 5 ? ['moments'] : [])])].sort();
/** a test's or a tool's mission bot for the round ('pad': its wishes kept for a pad), from __GTM_ROUND__ = { bot: '1' |
 *  'pad' } set on the page before its scripts run, as the hub's client is; never from the page's address, which a round
 *  never reads (PLAN-52IN1.md SES-4: ?bot= is the deep links' switch, play.js) */
export const roundBot = (g = globalThis) => { const b = g.__GTM_ROUND__ ? String(g.__GTM_ROUND__.bot || '') : ''; return b === 'pad' ? 'pad' : b === '1'; };

def('scenes', 'session', {
  make(app) {
    const { game } = app;
    let S = null, note = null, t = 0;   // (note: why the round could not start, a Line; null while it is being got ready)
    function start(info) {
      app.seed = S.seed;   // (the world, its streams and the radio from the round's seed: the same on every copy)
      if (info.mode === 'moments') {   // the moment the welcome names, its set-up's draws from the hub's stream for it
        const round = momentRound(info.moment);
        if (!round) { note = T('no_moment'); S.fail('no moment ' + info.moment); return; }
        momentRngFrom(label => S.rng(label));
        game.go('play', { route: round.route, level: round.level, session: S, round, bot: roundBot() });
        return;
      }
      const round = all('rounds').filter(r => r.mode === info.mode).sort((a, b) => (a.id < b.id ? -1 : 1))[0];
      if (!round) { note = T('no_mode'); S.fail('no round for the mode ' + info.mode); return; }
      const pick = round.pick(S.rng('round'));
      game.go('play', { route: pick.route, level: pick.level, session: S, round, bot: roundBot() });
    }
    return {
      view: 'iso',
      enter() {
        t = 0; note = null; if (S) S.dispose();
        S = HubSession.open({ modes: sessionModes(), seats: [1, 4] });
        if (!S) { game.go('title'); return; }
        S.connect().then(info => { if (!info) game.go('title'); else start(info); },
          e => { note = T('failed'); S.fail('connect: ' + ((e && e.message) || e)); });
      },
      update(dt) { t += dt; },
      hud(P) {
        P.fill(0, 0, P.W, P.H, '#05030c', 1);
        const Lg = drawLogo(P, Math.max(P.safe[1] + 4, P.H / 2 - 60)), dots = '.'.repeat(1 + Math.floor(t * 2) % 3);
        P.text(note || T('ready', { dots }), P.W / 2, Lg.menu + 6, UI.dim, { align: 'center' });
      },
    };
  },
});

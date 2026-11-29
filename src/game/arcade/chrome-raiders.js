// CHROME RAIDERS (PLAN.md 19's backlog, HANDOFF L4): the arcade cabinet in Club Chrome's VIP lounge. It runs the
// engine's own shooter starter kit (vendor/my-3d2dge/reference/starter-30-shooter.js, the slice verbatim: a tate
// shoot-'em-up over a valley to a flying fortress) in the Saints' cabinet; the Pixel Palace's HIGH SCORE is played on
// it (activities/high-score.js). The stick flies, ✕ fires (held: autofire), ○ bombs.
import { def, lines } from '../../motor/index.js';
import SHOOTER from 'virtual:kit/starter-30-shooter';
import SHOOTER_LINES from 'virtual:kit/starter-30-shooter.lines';
import LINES from './chrome-raiders.lines.json' with { type: 'json' };
const T = lines(LINES, 'arcade.chrome_raiders');   // (its words: chrome-raiders.lines.json, U6)

lines(SHOOTER_LINES, 'shooter', 'the shooter kit');   // (its words: E.t('shooter.*') in the slice, U6)

def('arcadeKits', 'shooter', { title: T('title'), source: SHOOTER, scene: 'shooter', res: [240, 320], color: '#5af0ff' });

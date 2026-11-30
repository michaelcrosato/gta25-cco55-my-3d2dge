// The test gate. npm test: lint and checks, a current dist, unit and sim tests, the content recipes, the browser
// smoke test and the engine's checker on the build (about 1-6 minutes as the game grows). npm run test:full adds the
// heavy suites as they land.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const full = process.argv.includes('--full');
const env = { ...process.env, PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: '1' };
if (!env.CHROMIUM_PATH && existsSync('/opt/pw-browsers/chromium')) env.CHROMIUM_PATH = '/opt/pw-browsers/chromium';
const STEPS = [
  ['lint', 'npx', ['eslint', '.']],
  ['boundary', 'node', ['tools/boundary-check.mjs']],
  ['vendor', 'node', ['tools/vendor-check.mjs']],
  ['goal-sync', 'node', ['tools/goal-sync.mjs']],
  ['dist current', 'node', ['tools/build.mjs', '--check']],
  ['tuning current', 'node', ['tools/tuning-doc.mjs', '--check']],   // (docs/TUNING.md is the knob list's)
  ['lines check (52in1)', 'node', ['vendor/my-3d2dge/tools/lines.mjs', 'dist/index.html', '--check']],   // (PLAN-52IN1.md 3.4: the page's game-lines block as the hub checks it)
  ['catalogue (52in1)', 'node', ['tools/catalogue-gate.mjs']],   // (PLAN-52IN1.md U2: 52in1's checker on the page; each problem left is owed by a later milestone)
  ['unit + sim', 'node', ['--test', 'tests/unit/**/*.test.mjs', 'tests/sim/**/*.test.mjs']],
  ['recipes', 'node', ['--test', 'tests/recipes/*.test.mjs']],   // (PLAN.md M12: each docs/CONTENT-GUIDE.md recipe followed to the letter, about a minute)
  ['review', 'node', ['--expose-gc', '--test', 'tests/review/**/*.test.mjs']],   // (PLAN.md M13: FAN-OUT B's findings, each a test that failed until it was fixed)
  ['e2e smoke', 'node', ['tests/e2e/smoke.mjs']],
  ['e2e replay', 'node', ['tests/e2e/replay.mjs']],
  ['e2e selftests', 'node', ['tests/e2e/selftest.mjs']],
  ['e2e audio', 'node', ['tests/e2e/audio.mjs']],
  ['e2e attract', 'node', ['tests/e2e/attract.mjs']],
  ['e2e photo', 'node', ['tests/e2e/photo.mjs']],
  ['e2e dev', 'node', ['tests/e2e/dev.mjs']],
  ['e2e cross-runtime', 'node', ['tests/e2e/cross-runtime.mjs']],   // (D33: one seed, the same game headless and in Chromium)
  ['e2e window', 'node', ['tests/e2e/window.mjs']],   // (PLAN-52IN1.md U2, CAT-4: the picture reaches every edge at every shape)
  ['e2e sharp mode 7 resize', 'node', ['tests/e2e/sharp-resize.mjs']],   // (CAT-4: Sharp MODE 7's scale follows a resize, as a fresh page at each shape)
  ['e2e 52in1 harness', 'node', ['tests/e2e/hub-harness.mjs']],   // (PLAN-52IN1.md U4, SES-9: the hub's own conformance run, as its hub-check plays the game)
  ['e2e en ledger', 'node', ['tests/e2e/en-ledger.mjs']],   // (PLAN-52IN1.md U6: the English drawn at every stop of the UI audit's pad walk, as recorded; and that walk's own rules at 720p by pad, the attract mode's cards with them: SET-4)
  ['e2e view names (52in1 languages)', 'node', ['tests/e2e/view-names.mjs']],   // (U6, LNG-1: the HUD names the view in the player's language: ar-XB, four views; LNG-3: its <html lang>)
  ['e2e L stations (52in1 languages)', 'node', ['tests/e2e/l-stations.mjs']],   // (U6, D59: the L's prompts name each station by its line, never its English identity: ar-XB)
  ['engine check', 'node', ['vendor/my-3d2dge/tools/check.mjs', 'dist/index.html', '--seconds', '3', '--out', 'check-output']],
  ['engine check (bank)', 'node', ['vendor/my-3d2dge/tools/check.mjs', 'dist/index.html#interior/bank', '--seconds', '3', '--out', 'check-output/bank']],
];
const FULL = [   // heavy suites join here milestone by milestone (PLAN.md 6.3)
  ['perf gates', 'node', ['tools/perf.mjs', '--gate', '--rounds', '5']],   // (D10's budgets, each view read against M2's build as D20 says, the median of five rounds: D35; first, on a quiet machine)
  ['city soak (10 min)', 'node', ['tests/full/city-soak.mjs', '--secs', '600']],
  ['audio soak (10 min)', 'node', ['tests/e2e/audio.mjs', '--secs', '600']],
  ['attract soak (30 min x the shipped page and seeds 1-3)', 'node', ['--expose-gc', 'tools/attract-soak.mjs']],   // (PLAN.md 8.20: headless)
  ['attract soak in Chromium (5 min, drawn)', 'node', ['tools/attract-soak.mjs', '--chromium']],
  ['gang sim (5 min)', 'node', ['tests/full/gang-soak.mjs', '--secs', '300']],
  ['cross-runtime (10 min x 3 scenarios)', 'node', ['tests/e2e/cross-runtime.mjs', '--secs', '600']],
  ['ui audit (pad, keys, mouse at 1080p and 720p)', 'node', ['tools/ui-audit.mjs']],   // (PLAN.md 8.18: every screen by each device alone)
  ['ui audit (HUD size Huge, by pad: 320 x 180)', 'node', ['tools/ui-audit.mjs', '--hud', '2', '--sizes', '1280x720', '--passes', 'pad']],   // (the tightest the layer gets: FAN-OUT B)
  ['ui audit (21:9 and upright, by pad)', 'node', ['tools/ui-audit.mjs', '--sizes', '2560x1080,1080x1920', '--passes', 'pad']],   // (PLAN-52IN1.md U2, CAT-4: every screen at the shapes the wall opens it in)
  // (PLAN-52IN1.md 3.4, LNG-5 and DoD 2: the language walks, every screen by pad in each of AI Hub Languages v1's test
  // languages, the 10-foot rules and each one's own: en-XA, no plain text and no cut bracket; zh-XC, no ? the English
  // lacks and no U+FFFD; ar-XB, right to left, and no Latin letter that is not a line or a key's own name)
  ['ui audit in en-XA (by pad)', 'node', ['tools/ui-audit.mjs', '--lang', 'en-XA', '--passes', 'pad', '--sizes', '1920x1080,1280x720']],
  ['ui audit in zh-XC (by pad)', 'node', ['tools/ui-audit.mjs', '--lang', 'zh-XC', '--passes', 'pad', '--sizes', '1920x1080,1280x720']],
  ['ui audit in ar-XB (by pad, --latin)', 'node', ['tools/ui-audit.mjs', '--lang', 'ar-XB', '--latin', '--passes', 'pad', '--sizes', '1920x1080,1280x720']],
  ['52in1 harness (3 and 4 players)', 'node', ['tests/e2e/hub-harness.mjs', '--players', '3,4']],   // (PLAN-52IN1.md 3.3: test:full adds the counts hub-check plays beyond npm test's)
  ['52in1 harness (every moment once)', 'node', ['tests/e2e/hub-harness.mjs', '--each-moment']],   // (PLAN-52IN1.md 3.3: each moment by &moment=, three to a round)
  ['screenshot matrix', 'node', ['tools/shot-matrix.mjs', '--views', 'iso,top,side7', '--out', 'check-output/shots']],   // (PLAN.md 10: each neighbourhood, time and view drawn without an error)
  ['mission bot (seeds 1-3)', 'node', ['tools/bot.mjs', '--all', '--seeds', '1,2,3', '--par', '3']],   // (PLAN.md 8.15: every mission and activity level through the bot)
  ['mission bot through a pad', 'node', ['tools/bot.mjs', '--all', '--pad', '--seeds', '1', '--par', '3']],   // (the scripted human-style pass)
  ['bot gym (seeds 1-3)', 'node', ['tools/botgym.mjs', '--seeds', '1,2,3']],   // (one fixture per hint kind and per known limit, D34)
  ['bot gym through a pad', 'node', ['tools/botgym.mjs', '--pad', '--seeds', '1']],
  ['bot campaign (100%)', 'node', ['tools/bot-campaign.mjs', '--seed', '1']],   // (PLAN.md 15.4: a new game played to 100% completion)
];
// A run in parts: --from NAME and --to NAME pick a stretch of the steps by name, both ends included, and --list prints the
// steps a run would take without running them. (A background command in this project's cloud sessions stops at two
// hours, and test:full takes longer: D61, amended.)
const ALL = full ? [...STEPS, ...FULL] : STEPS, NAMES = ALL.map(s => s[0]);
const end = (flag, d) => {
  const i = process.argv.indexOf(flag); if (i < 0) return d;
  const at = NAMES.indexOf(process.argv[i + 1]);
  if (at < 0) { console.error(`test-run: no step named "${process.argv[i + 1]}" for ${flag}; the steps are:\n  ${NAMES.join('\n  ')}`); process.exit(2); }
  return at;
};
const from = end('--from', 0), to = end('--to', ALL.length - 1), RUN = ALL.slice(from, to + 1);
if (process.argv.includes('--list')) { for (const [name] of RUN) console.log(name); process.exit(0); }
let failed = 0;
for (const [name, cmd, args] of RUN) {
  const t = Date.now(), r = spawnSync(cmd, args, { stdio: 'inherit', env, shell: false });
  const s = ((Date.now() - t) / 1000).toFixed(1);
  console.log(`${r.status === 0 ? 'PASS' : 'FAIL'} ${name} (${s}s)`);
  if (r.status !== 0) { failed++; if (!process.argv.includes('--keep-going')) break; }
}
console.log(failed ? `\n${failed} step(s) failed` : RUN.length < ALL.length ? `\nall steps passed: ${from + 1} to ${to + 1} of ${ALL.length}` : '\nall steps passed');
process.exit(failed ? 1 : 0);

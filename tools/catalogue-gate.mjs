// npm test's catalogue step (PLAN-52IN1.md U2, CAT-11): 52in1's own checker (vendor/52in1-hub/catalogue-check.mjs,
// offline) on a package made from dist/index.html, failing on any problem but those a later milestone owes. Each owed
// one names its milestone; one that is no longer reported fails too, so the list shrinks as the milestones close and
// never hides a fixed problem. The package's covers and hub:model come with tools/package.mjs (U7).
//   node tools/catalogue-gate.mjs
import { mkdtempSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { ROOT } from './build.mjs';

/** what a later milestone owes, by the checker's words: [pattern, level, milestone and why] */
export const OWED = [
  [/^no hub:model:/, 'error', 'U7: stamped into the package by tools/package.mjs (D3: no model identifier in the repository)'],
  [/^no hub:effort:/, 'warning', 'U7: stamped with hub:model'],
  [/^no screenshots:/, 'error', 'U7: the package\'s covers'],
];
/** a warning looked at and kept, with its answer (AI Hub Catalogue v1: every ! looked at) */
export const ANSWERED = [
  [/opens a controller itself \(navigator\.hid\)/, 'warning', 'U3: WebHID only on the game\'s own page; inside 52in1 never (src/motor/input/hub-dualsense.js: the hub\'s channel)'],
];

if (import.meta.url === pathToFileURL(process.argv[1]).href) {   // (tools/package.mjs reads its answers)
  const tmp = mkdtempSync(join(tmpdir(), 'gtm-catalogue-'));
  try {
    mkdirSync(join(tmp, 'games')); copyFileSync(join(ROOT, 'dist/index.html'), join(tmp, 'games', 'gta25-index-v2.html'));
    const r = spawnSync(process.execPath, [join(ROOT, 'vendor/52in1-hub/catalogue-check.mjs'), tmp, '--offline', '--json'], { encoding: 'utf8' });
    let report; try { report = JSON.parse(r.stdout); } catch (e) { console.error('catalogue-gate: the checker gave no JSON\n' + r.stdout + r.stderr); process.exit(1); }
    const problems = [...(report.problems || []), ...(report.games || []).flatMap(g => g.problems || [])];
    const bad = [], seen = new Set(), answered = new Set();
    for (const p of problems) {
      const i = OWED.findIndex(([re, level]) => re.test(p.text) && level === p.level), j = ANSWERED.findIndex(([re, level]) => re.test(p.text) && level === p.level);
      if (i >= 0) seen.add(i); else if (j >= 0) answered.add(j); else bad.push(`${p.level}: ${p.text}`);
    }
    const stale = OWED.filter((_, i) => !seen.has(i)).map(([re, , why]) => `${re} (${why}) is no longer reported: take it off OWED`);
    stale.push(...ANSWERED.filter((_, j) => !answered.has(j)).map(([re]) => `${re} (answered) is no longer reported: take it off ANSWERED`));
    for (const i of seen) console.log(`owed  ${OWED[i][1].padEnd(7)} ${OWED[i][2]}`);
    for (const j of answered) console.log(`kept  ${ANSWERED[j][1].padEnd(7)} ${ANSWERED[j][2]}`);
    if (bad.length || stale.length) { console.error('catalogue-gate:\n  ' + [...bad, ...stale].join('\n  ')); process.exit(1); }
    console.log(`catalogue-gate: 52in1's checker on dist/index.html: ${problems.length} problem(s), each owed by a later milestone or answered`);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

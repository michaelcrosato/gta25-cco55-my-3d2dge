// The English ledger (PLAN-52IN1.md U6, LNG-1: the game's words move into lines, and English stays as it was): the UI
// audit's walk by pad at 1280 x 720 (every screen from the title, and play's: the HUD, the pause, the phone, a job's
// cards), each stop's words with their widths and scales (digits as #), held to tests/fixtures/lines/en-ledger.json.
// A change to it is made on purpose, with --write, its cause named in the commit. The walk is the audit's, and so are its
// rules: a stop the audit fails (the 10-foot rules, the safe area, two texts drawn over each other, the direction, the
// page's errors; SET-4, the whole game by pad) fails this too, printed as the audit printed it, and --write writes no
// ledger from a walk that failed (one that stopped part way would drop its stops).
//   node tests/e2e/en-ledger.mjs [--write]
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { ROOT } from '../../tools/build.mjs';

const FILE = join(ROOT, 'tests/fixtures/lines/en-ledger.json'), dir = mkdtempSync(join(tmpdir(), 'gtm-ledger-')), out = join(dir, 'ledger.json');
try {
  const r = spawnSync(process.execPath, [join(ROOT, 'tools/ui-audit.mjs'), '--sizes', '1280x720', '--passes', 'pad', '--ledger', out], { encoding: 'utf8', env: process.env });
  const told = (r.stdout || '').split('\n').filter(l => /^(FAIL|==|ui-audit:) /.test(l));   // (the audit's failing stops and its counts, as it prints them)
  const audit = r.status === 0 ? null : `en-ledger: the UI audit failed (exit ${r.status ?? r.signal}) at 1280 x 720 by pad:\n  ` + (told.some(l => l.startsWith('FAIL')) ? told : (r.stdout + r.stderr).split('\n').slice(-12)).join('\n  ');
  if (!existsSync(out)) { console.error('en-ledger: the audit wrote no ledger\n' + r.stdout + r.stderr); process.exit(1); }
  const now = JSON.parse(readFileSync(out, 'utf8'));
  if (!Object.keys(now).length) { console.error(`en-ledger: the audit walked no screen (exit ${r.status}): its own words\n` + (r.stdout + r.stderr).split('\n').slice(-12).join('\n')); process.exit(1); }   // (a walk that never ran is no English changed)
  if (audit) console.error(audit);
  if (process.argv.includes('--write')) { if (audit) { console.error('en-ledger: no ledger written from a walk the audit failed'); process.exit(1); } writeFileSync(FILE, JSON.stringify(now, null, 1) + '\n'); console.log(`en-ledger: wrote ${Object.keys(now).length} stops`); process.exit(0); }
  const was = JSON.parse(readFileSync(FILE, 'utf8')), diff = [];
  for (const k of new Set([...Object.keys(was), ...Object.keys(now)])) {
    const a = new Set(was[k] || []), b = new Set(now[k] || []);
    const gone = [...a].filter(s => !b.has(s)), came = [...b].filter(s => !a.has(s));
    if (gone.length || came.length) diff.push(`${k}:\n    - ${gone.join('\n    - ')}\n    + ${came.join('\n    + ')}`);
  }
  if (diff.length) { console.error('en-ledger: the English drawn changed at ' + diff.length + ' stop(s)\n  ' + diff.join('\n  ')); process.exit(1); }
  if (audit) process.exit(1);
  console.log(`en-ledger: ${Object.keys(now).length} stops, the English as recorded; ${told.find(l => l.startsWith('ui-audit:')) || 'the audit passed'}`);
} finally { rmSync(dir, { recursive: true, force: true }); }

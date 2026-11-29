// Vendor 52in1's hub files (PLAN-52IN1.md U0): the session client the build pastes into the page, the harness the
// gate plays the page in, the catalogue's checker, and the three protocol pages they follow, copied from a checkout of
// michaelcrosato/52in1 (lib/hub/) into vendor/52in1-hub/, with where they came from and their sha256 in VERSION.json.
// Usage: node tools/hub-sync.mjs <52in1-checkout> [--expect <full sha>]
// The checkout must be clean and at the expected commit. Nothing here is ever patched: tools/vendor-check.mjs holds
// every file to its hash, and the hub replaces only an unmodified copy of its client in a page.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const SHA = '40dc02bf48f89004b900b96532e83e0b37d87521';   // D53, amended by D60
const args = process.argv.slice(2), src = args.find(a => !a.startsWith('--'));
const expect = args.includes('--expect') ? args[args.indexOf('--expect') + 1] : SHA;
if (!src) { console.error('Usage: node tools/hub-sync.mjs <52in1-checkout> [--expect <sha>]'); process.exit(2); }
const head = execFileSync('git', ['-C', src, 'rev-parse', 'HEAD']).toString().trim();
if (head !== expect) { console.error(`52in1 checkout is at ${head}, expected ${expect}`); process.exit(1); }
if (execFileSync('git', ['-C', src, 'status', '--porcelain', '--', 'lib/hub']).toString().trim()) { console.error('52in1 checkout\'s lib/hub is not clean'); process.exit(1); }

/** the files under lib/hub/ (each lands at the same name in vendor/52in1-hub/) */
export const FILES = ['session.js', 'harness.html', 'bridge.js', 'round.js', 'catalogue-check.mjs', 'README.md', 'catalogue.md', 'languages.md', 'LICENSE'];
const out = resolve(dirname(new URL(import.meta.url).pathname), '../vendor/52in1-hub');
mkdirSync(out, { recursive: true });
const sha256 = p => createHash('sha256').update(readFileSync(p)).digest('hex'), files = {};
for (const f of FILES) { copyFileSync(join(src, 'lib/hub', f), join(out, f)); files[f] = { from: 'lib/hub/' + f, sha256: sha256(join(out, f)) }; }
const client = (/aihub-session (\d+\.\d+\.\d+)/.exec(readFileSync(join(out, 'session.js'), 'utf8')) || [])[1];
const date = execFileSync('git', ['-C', src, 'log', '-1', '--format=%cI']).toString().trim();
writeFileSync(join(out, 'VERSION.json'), JSON.stringify({
  upstream: 'https://github.com/michaelcrosato/52in1 (lib/hub/; published at https://52in1.com/lib/hub/)', commit: head, date,
  protocols: { session: 'AI Hub Session Protocol v1', client, catalogue: 'AI Hub Catalogue v1', languages: 'AI Hub Languages v1' },
  license: 'MIT (lib/hub/LICENSE)', note: 'Never patched: tools/vendor-check.mjs holds each file to its hash. The build pastes session.js into the page unmodified.', files,
}, null, 2) + '\n');
console.log(`vendored 52in1's hub @ ${head.slice(0, 7)} (client ${client}): ${FILES.length} files into vendor/52in1-hub`);

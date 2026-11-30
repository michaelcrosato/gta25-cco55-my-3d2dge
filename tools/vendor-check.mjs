// The vendored engine stays honest: every file matches its pristine upstream hash (VERSION.json) or the patched hash in
// PATCHES.json, and every GTM-PATCH(n) marker in a vendored file is listed in PATCHES.json (and vice versa).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { ROOT } from './build.mjs';

const V = join(ROOT, 'vendor/my-3d2dge');
const version = JSON.parse(readFileSync(join(V, 'VERSION.json'), 'utf8'));
const patches = JSON.parse(readFileSync(join(V, 'PATCHES.json'), 'utf8'));
const problems = [], seen = new Set();
for (const [file, info] of Object.entries(version.files)) {
  const text = readFileSync(join(V, file)), hash = createHash('sha256').update(text).digest('hex');
  const patched = patches.files[file];
  if (hash !== info.sha256 && (!patched || patched.sha256 !== hash)) problems.push(`${file}: changed without a PATCHES.json entry (run the patch tests, then record its sha256)`);
  for (const m of text.toString().matchAll(/GTM-PATCH\((\d+)\)/g)) seen.add(+m[1]);
}
const listed = new Set(patches.patches.map(p => p.n));
for (const n of seen) if (!listed.has(n)) problems.push(`GTM-PATCH(${n}) is in the code but not in PATCHES.json`);
for (const n of listed) if (!seen.has(n)) problems.push(`GTM-PATCH(${n}) is listed but no marker is in the code`);
// 52in1's hub files (PLAN-52IN1.md U0, tools/hub-sync.mjs) are never patched: each is held to its hash
const H = join(ROOT, 'vendor/52in1-hub'), hub = JSON.parse(readFileSync(join(H, 'VERSION.json'), 'utf8'));
for (const [file, info] of Object.entries(hub.files)) {
  const hash = createHash('sha256').update(readFileSync(join(H, file))).digest('hex');
  if (hash !== info.sha256) problems.push(`vendor/52in1-hub/${file}: changed (the hub's files are never patched: run tools/hub-sync.mjs again)`);
}
if (problems.length) { console.error('vendor-check:\n  ' + problems.join('\n  ')); process.exit(1); }
console.log(`vendor-check: my-3D2dge ${version.version} @ ${version.commit.slice(0, 7)}, ${Object.keys(version.files).length} files, ${listed.size} patch(es); 52in1's hub @ ${hub.commit.slice(0, 7)} (client ${hub.protocols.client}), ${Object.keys(hub.files).length} files`);

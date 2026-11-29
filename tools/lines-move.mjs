// Move a content file's words into lines (PLAN-52IN1.md U6 P8, D59): each literal a player reads (tools/lines-classify.mjs)
// goes into the file's own <name>.lines.json under an id by place (<prefix>.<where><n>: mission.h1.say3), and the code
// shows it as T('<where><n>'), T being the file's lines registered under its prefix. A template whose holes are plain
// names or fields becomes a line with {blanks} (T('done1', { n, need })); a literal capitalised where it is used
// ('x'.toUpperCase()) becomes up(T(...)). What a person must word whole (a sentence glued from pieces, a template with
// a computed hole, a word capitalised elsewhere) is listed and left as it was. The English shows exactly as before: the
// English ledger and the hash ledger hold it. Re-running on a moved file moves only what is left.
//   node tools/lines-move.mjs <src/game/...js> [...] [--prefix mission.h1] [--dry]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative, basename, dirname } from 'node:path';
import * as acorn from 'acorn';
import { ROOT } from './build.mjs';
import { area, contextOf, classify } from './lines-classify.mjs';

/** the prefix for a file: its folder's word and its name's code (missions/h1-getaway.js: mission.h1) */
export function prefixOf(rel) {
  const r = rel.replace(/^src\/game\//, ''), dir = r.split('/')[0], base = basename(r, '.js');
  const WORD = { missions: 'mission', activities: 'act', events: 'event', reels: 'reel', moments: 'moment', ui: 'ui', scenes: 'scene', rounds: 'round', vehicles: 'vehicle', weapons: 'weapon', radio: 'radio', interiors: 'interior', peds: 'ped', characters: 'crew', stunts: 'stunt', collectibles: 'token', arcade: 'arcade', districts: 'district' };
  const code = /^[a-z]{1,2}\d+[a-z]?-/.test(base) ? base.split('-')[0] : base.replace(/^(job|race)-/, '').replace(/-/g, '_');
  const w = WORD[dir] || (r.includes('/') ? dir.replace(/-/g, '_') : 'game');
  return dir === 'districts' ? `district.${r.split('/')[1].replace(/-/g, '_')}.${base.replace(/-/g, '_')}` : `${w}.${code}`;
}
/** where a literal is, as a short word for its id */
function whereOf(r) {
  const c = r.ctx;
  if (c.startsWith('key:')) return c.slice(4).replace(/[^a-zA-Z0-9]/g, '').toLowerCase().slice(0, 12) || 'text';
  if (c.startsWith('call:')) { const f = c.slice(5).split('.').pop().toLowerCase(); return { objective: 'obj', failif: 'fail', say: 'say' }[f] || f.replace(/[^a-z0-9]/g, '').slice(0, 10) || 'text'; }
  if (c.startsWith('var:')) return c.slice(4).replace(/[^a-zA-Z0-9]/g, '').toLowerCase().slice(0, 12) || 'text';
  return 'text';
}
const blankOf = e => (e.type === 'Identifier' ? e.name : e.type === 'MemberExpression' && !e.computed && e.property.type === 'Identifier' ? e.property.name : null);

export function move(file, o = {}) {
  const abs = file.startsWith('/') ? file : join(ROOT, file), rel = relative(ROOT, abs), src = readFileSync(abs, 'utf8'), prefix = o.prefix || prefixOf(rel);
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', locations: true, ranges: true });
  const found = [], hand = [];
  (function visit(n, parents) {
    if (!n || typeof n.type !== 'string') return;
    const par = parents[parents.length - 1];
    let rec = null;
    if (n.type === 'Literal' && typeof n.value === 'string' && !(par && par.type === 'Property' && par.key === n && !par.computed) && !(par && /Import|Export/.test(par.type))) rec = { node: n, text: n.value, tpl: false };
    else if (n.type === 'TemplateLiteral' && !(par && par.type === 'TaggedTemplateExpression')) rec = { node: n, text: n.quasis.map(q => q.value.cooked).join('{}'), tpl: true };
    if (rec) {
      Object.assign(rec, contextOf(n, parents), { file: rel, line: n.loc.start.line, area: area(rel) });
      rec.cls = classify(rec); rec.parents = parents;
      if (rec.cls === 'visible') found.push(rec);
    }
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && ['T', 'up', 'line'].includes(n.callee.name)) return;   // (moved already)
    for (const k in n) {
      if (k === 'type' || k === 'start' || k === 'end' || k === 'loc' || k === 'range') continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach(x => x && typeof x.type === 'string' && visit(x, [...parents, n]));
      else if (v && typeof v.type === 'string') visit(v, [...parents, n]);
    }
  })(ast, []);
  // a literal inside a template or a '+' join is part of a glued sentence: by hand (the template as a whole is moved)
  const inner = r => r.parents.some(p => p.type === 'TemplateLiteral' || (p.type === 'BinaryExpression' && p.operator === '+'));
  const linesFile = join(dirname(abs), basename(abs, '.js') + '.lines.json');
  const was = existsSync(linesFile) ? JSON.parse(readFileSync(linesFile, 'utf8')) : { lines: {} };
  const byText = new Map(Object.entries(was.lines || {}).map(([id, v]) => [JSON.stringify(v), id]));
  const used = new Set(Object.keys(was.lines || {})), edits = [], lines = { ...(was.lines || {}) };
  const count = {};
  for (const r of found) count[whereOf(r)] = (count[whereOf(r)] || 0) + 1;
  const next = {}, idFor = (where, text) => {
    const key = JSON.stringify(text); if (byText.has(key)) return byText.get(key);
    let id; do { next[where] = (next[where] || 0) + 1; id = `${prefix}.${where}${count[where] > 1 || used.has(`${prefix}.${where}`) ? next[where] : ''}`; } while (used.has(id));
    used.add(id); byText.set(key, id); return id;
  };
  for (const r of found) {
    const n = r.node;
    if (inner(r)) { hand.push(`${rel}:${r.line} glued (a piece of a sentence joined with others): ${JSON.stringify(r.text)}`); continue; }
    let text = r.text, vars = '';
    if (r.tpl) {
      const names = [], seen = new Set();
      for (const e of n.expressions) { let b = blankOf(e); if (!b) { names.push(null); continue; } let k = b, i = 2; while (seen.has(k)) k = b + i++; seen.add(k); names.push(k); }
      if (names.includes(null)) { hand.push(`${rel}:${r.line} a template with a computed hole: ${JSON.stringify(r.text)}`); continue; }
      text = n.quasis.map((q, i) => q.value.cooked + (i < names.length ? `{${names[i]}}` : '')).join('');
      vars = ', { ' + names.map((k, i) => { const e = src.slice(n.expressions[i].start, n.expressions[i].end); return k === e ? k : `${k}: ${e}`; }).join(', ') + ' }';
    }
    if (!text.trim()) continue;
    const id = idFor(whereOf(r), text), local = id.slice(prefix.length + 1), call = `T('${local}'${vars})`;
    lines[id] = text;
    // ('x'.toUpperCase(): the call as a whole; the capitals in the player's language)
    const par = r.parents[r.parents.length - 1], gp = r.parents[r.parents.length - 2];
    if (r.upper && par && par.type === 'MemberExpression' && par.object === n && gp && gp.type === 'CallExpression') edits.push([gp.start, gp.end, `up(${call})`]);
    else if (r.upper) { hand.push(`${rel}:${r.line} capitalised where it is used, not here: ${JSON.stringify(r.text)} (moved; up() at that use)`); edits.push([n.start, n.end, call]); }
    else edits.push([n.start, n.end, call]);
  }
  if (!edits.length) return { rel, prefix, moved: 0, hand };
  let out = src;
  for (const [a, b, s] of edits.sort((x, y) => y[0] - x[0])) out = out.slice(0, a) + s + out.slice(b);
  // the lines file imported and registered under its prefix; lines (and up) from MOTOR's index
  const needUp = edits.some(e => e[2].startsWith('up(')), motor = /import \{([^}]*)\} from '((?:\.\.\/)+motor\/index\.js)';/.exec(out);
  if (motor) {
    const names = motor[1].split(',').map(s => s.trim()).filter(Boolean);
    for (const k of ['lines', ...(needUp ? ['up'] : [])]) if (!names.includes(k)) names.push(k);
    out = out.replace(motor[0], `import { ${names.join(', ')} } from '${motor[2]}';`);
  } else {
    const depth = rel.split('/').length - 2, up_ = '../'.repeat(depth);
    out = `import { lines${needUp ? ', up' : ''} } from '${up_}motor/index.js';\n` + out;
  }
  if (!/^const T = lines\(/m.test(out)) {
    const L = `import LINES from './${basename(linesFile)}' with { type: 'json' };\nconst T = lines(LINES, '${prefix}');   // (its words: ${basename(linesFile)}, U6)\n`;
    const imports = [...out.matchAll(/^import [^\n]*\n/gm)], at = imports.length ? imports[imports.length - 1].index + imports[imports.length - 1][0].length : 0;
    out = out.slice(0, at) + L + out.slice(at);
  }
  const block = { lines: Object.fromEntries(Object.keys(lines).sort().map(k => [k, lines[k]])) };
  for (const k of ['notes', 'max', 'names', 'brief']) if (was[k]) block[k] = was[k];
  if (!o.dry) { writeFileSync(abs, out); writeFileSync(linesFile, JSON.stringify(block, null, 2) + '\n'); }
  return { rel, prefix, moved: edits.length, hand, out, block };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2), files = args.filter(a => !a.startsWith('--') && !args[args.indexOf(a) - 1]?.startsWith('--prefix')), pi = args.indexOf('--prefix');
  let n = 0;
  for (const f of files) {
    const r = move(f, { prefix: pi >= 0 ? args[pi + 1] : null, dry: args.includes('--dry') });
    n += r.moved; console.log(`${r.rel}: ${r.moved} moved under ${r.prefix}${r.hand.length ? `, ${r.hand.length} by hand:\n  ` + r.hand.join('\n  ') : ''}`);
  }
  console.log(`lines-move: ${n} literal(s) moved`);
}

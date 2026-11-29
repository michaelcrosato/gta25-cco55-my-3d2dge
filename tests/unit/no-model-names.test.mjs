// D3: no model's name or id in the repository's files. Every file git tracks is read (vendor/ and dist/ left out: the
// engine's and the hub's files as they come, and the build; binary files too) and none may name a model of the AI labs'
// families: Claude's Opus, Sonnet, Haiku or Fable with a version (or the version before the family, as older names
// have it), their ids (claude-<family>-N), GPT-N and gpt-N, Gemini N. Claude Code (the tool) and claude.ai's links are
// not a model's name. The patterns are tried on examples first; each example is written in two pieces, so this file
// names no model itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const FAMILY = '(?:opus|sonnet|haiku|fable)';
/** what names a model, each with what it is */
const MODEL = [
  ['a family with its version (and its id, claude-<family>-N)', new RegExp(`\\b${FAMILY}[ _-]v?\\d`, 'i')],
  ['the version before the family (and its id)', new RegExp(`\\bclaude[ _-]\\d+(?:[._-]\\d+)*[ _-]${FAMILY}\\b`, 'i')],
  ['GPT-N or gpt-N', /\bgpt[ -]\d/i],
  ['Gemini N', /\bgemini[ -]\d/i],
];
const named = s => MODEL.find(([, re]) => re.test(s))?.[0] || null;

test('the patterns: a model\'s name or id is caught; the tool, its links and the neutral example are not', () => {
  const models = ['Claude Opus ' + '5.5', 'Opus ' + '5.5', 'Sonnet ' + '4.5', 'Haiku ' + '4.5', 'Fable ' + '1', 'claude-opus-' + '5-5',
    'claude-sonnet-' + '4-5-20250929', 'claude-haiku-' + '4-5', 'claude-fable-' + '1', 'us.anthropic.claude-opus-' + '4-1-v1:0',
    'Claude ' + '3.5 Sonnet', 'claude-' + '3-5-haiku', 'GPT-' + '6.2', 'gpt-' + '4o-mini', 'Gemini ' + '2.5 Pro', 'gemini-' + '2.5-flash'];
  for (const m of models) assert.ok(named(m), `caught: ${m}`);
  const not = ['Claude Code', 'Claude Code 2.1.311', 'Claude Code (2.1.302 when the run began)', 'https://claude.ai/code/session_01CP',
    'claude.ai/code remote sessions', 'claude/bold-lamport-9qcz4q', '/tmp/claude-0/-home-user', 'the Claude desktop app',
    'Maker Model 1.0', 'maker-model-1-0', 'a haiku of the city', 'sha512-CTLKqLItRCEixEAewD3/j9DB3/o96gpTPD4eJ1v', 'AI lab: Anthropic'];
  for (const s of not) assert.equal(named(s), null, `not a model: ${s}`);
});

test('no file git tracks names a model (D3; vendor/ and dist/ left out)', () => {
  const files = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(f => f && !/^(vendor|dist)\//.test(f));
  assert.ok(files.length > 100, `git ls-files: ${files.length} files`);
  const found = [];
  let read = 0;
  for (const f of files) {
    const path = join(ROOT, f);
    if (!existsSync(path) || !statSync(path).isFile()) continue;
    const buf = readFileSync(path);
    if (buf.subarray(0, 8000).includes(0)) continue;   // (binary, as git tells it)
    read++;
    buf.toString('utf8').split('\n').forEach((line, i) => { const what = named(line); if (what) found.push(`${f}:${i + 1}: ${what}: ${line.trim().slice(0, 120)}`); });
  }
  assert.ok(read > 100, `${read} files read`);
  assert.deepEqual(found, [], 'a model named in a repository file (D3: a model goes in the chat report, and hub:model in the package only)');
});

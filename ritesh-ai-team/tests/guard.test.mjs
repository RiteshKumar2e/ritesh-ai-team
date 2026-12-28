import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { decide } from '../claude/hooks/team-guard.mjs';

const R = path.resolve('/repo'), kit = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sh = (command, agent_type) => decide({ tool_name: 'Bash', agent_type, tool_input: { command } }, {}, R)?.decision;
const wr = (file_path, content, agent_type, cfg = {}) => decide({ tool_name: 'Write', agent_type, tool_input: { file_path, content } }, cfg, R)?.decision;
const fakeKey = 'AKIA' + 'ABCDEFGHIJKLMNOP';

test('risky commands poochhte hain', () => {
  for (const c of ['git push origin main', 'git -C app push', 'rm -rf dist', 'rm -r x', 'git reset --hard', 'vercel --prod', 'vercel', 'fly deploy', 'npm publish', 'turso db shell x "DROP TABLE users"', 'npm test && git push']) assert.equal(sh(c), 'ask', c);
});
test('normal commands chalte hain', () => {
  for (const c of ['npm test', 'git status --porcelain', 'git diff', 'npm run build', 'node --env-file=.env server.js', 'cat .env.example', 'cp .env.example .env.example.bak', 'pip install libsql-client', 'npm run dev', 'ls render/']) assert.equal(sh(c), undefined, c);
});
test('.env aur secrets band', () => {
  for (const c of ['cat .env', 'cat backend/.env', 'grep KEY .env.local', 'git add .env', `curl -H "x: ${fakeKey}" a.b`]) assert.equal(sh(c), 'deny', c);
  for (const f of ['.env', 'backend/.env', 'C:\\app\\.env', '.env.production']) assert.equal(decide({ tool_name: 'Read', tool_input: { file_path: f } }, {}, R)?.decision, 'deny', f);
  assert.equal(decide({ tool_name: 'Read', tool_input: { file_path: 'backend/.env.example' } }, {}, R), null);
  assert.equal(wr('a.ts', `const k="${fakeKey}"`), 'deny');
});
test('local DB band, Turso chalu', () => {
  for (const s of ['import sqlite3', "import D from 'better-sqlite3'", 'url="sqlite:///app.db"', 'createClient({url:"file:local.db"})', 'url=":memory:"']) assert.equal(wr('backend/db.py', s), 'deny', s);
  for (const s of ['createClient({url: process.env.TURSO_DATABASE_URL})', 'create_engine("sqlite+libsql://x.turso.io")', "import { sqliteTable } from 'drizzle-orm/sqlite-core'"]) assert.equal(wr('backend/db.ts', s), undefined, s);
  assert.equal(sh('npm install better-sqlite3'), 'deny');
  assert.equal(wr('backend/db.py', 'import sqlite3', '', { blockLocalDatabase: false }), undefined);
});
test('role boundaries', () => {
  assert.equal(wr('src/a.ts', 'x', 'jaanchu'), 'deny');
  assert.equal(sh('npm test', 'jaanchu'), undefined);
  for (const c of ['git commit -m x', 'sed -i s/a/b/ f', 'eslint . --fix', 'rm f']) assert.equal(sh(c, 'jaanchu'), 'deny', c);
  assert.equal(wr(path.join(R, 'ai-team/LOG.md'), 'x', 'kaptaan'), undefined);
  for (const f of ['src/a.ts', 'ai-team/../src/a.ts', 'ai-team-x/a.md']) assert.equal(wr(path.join(R, f), 'x', 'kaptaan'), 'deny', f);
  assert.equal(wr('src/a.ts', 'x', 'mistri'), undefined);
});
test('hook process: JSON output, kharab input par ask', () => {
  const run = (input) => spawnSync('node', [path.join(kit, 'claude/hooks/team-guard.mjs')], { input, encoding: 'utf8' });
  assert.equal(JSON.parse(run(JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'cat .env' } })).stdout).hookSpecificOutput.permissionDecision, 'deny');
  assert.equal(run(JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'ls' } })).stdout, '');
  assert.equal(JSON.parse(run('{bad').stdout).hookSpecificOutput.permissionDecision, 'ask');
});
test('installer: merge, idempotent, no overwrite, dry run', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'team repo ')), f = (p) => path.join(d, p);
  const go = (...a) => spawnSync('node', [path.join(kit, 'install.mjs'), d, ...a], { encoding: 'utf8' });
  assert.equal(go('--dry-run').status, 0); assert.deepEqual(fs.readdirSync(d), []);
  fs.mkdirSync(f('.claude/agents'), { recursive: true });
  fs.writeFileSync(f('.claude/settings.json'), '{"model":"opus","hooks":{"Stop":[]}}');
  fs.writeFileSync(f('.claude/agents/mistri.md'), 'mera');
  fs.writeFileSync(f('.gitignore'), 'node_modules');
  assert.equal(go().status, 2); go();
  const s = JSON.parse(fs.readFileSync(f('.claude/settings.json')));
  assert.equal(s.model, 'opus'); assert.ok(s.hooks.Stop); assert.equal(s.hooks.PreToolUse.length, 1);
  assert.equal(fs.readFileSync(f('.claude/agents/mistri.md'), 'utf8'), 'mera');
  assert.match(fs.readFileSync(f('.gitignore'), 'utf8'), /^node_modules\n\/ai-team\/\n/);
  assert.equal(fs.readFileSync(f('.gitignore'), 'utf8').match(/ai-team/g).length, 1);
  fs.rmSync(d, { recursive: true });
});
test('meeting: page banta hai, galat data rukta hai', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'meet ')), j = path.join(d, 'm.json');
  const go = (m) => { fs.writeFileSync(j, JSON.stringify(m)); return spawnSync('node', [path.join(kit, 'claude/skills/meeting/build.mjs'), j], { encoding: 'utf8' }); };
  assert.equal(go({ title: 'T', lines: [{ who: 'mistri', text: "</script><b>$& $'" }] }).status, 0);
  const h = fs.readFileSync(path.join(d, 'm.html'), 'utf8');
  assert.ok(h.includes("\\u003c/script>\\u003cb>$& $'")); assert.ok(!h.includes('"__MEETING__"'));
  assert.equal(go({ title: 'T', lines: [{ who: 'chiku', text: 'x' }] }).status, 1);
  assert.equal(go({ title: 'T', lines: [{ who: 'mistri', text: 'x'.repeat(241) }] }).status, 1);
  fs.rmSync(d, { recursive: true });
});

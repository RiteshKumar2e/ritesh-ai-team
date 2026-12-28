#!/usr/bin/env node
// Usage: node install.mjs <repo-path> [--dry-run]
// Purani files overwrite nahi hoti. settings.json merge hota hai, backup ke saath.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const dry = args.includes('--dry-run');
const dest = args.find((a) => !a.startsWith('--'));
const fail = (m) => { console.error('ERROR: ' + m); process.exit(1); };
if (!dest) fail('Repo ka path do. Example: node install.mjs ../rover');
const root = path.resolve(dest);
const src = path.dirname(fileURLToPath(import.meta.url));
if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) fail(`Folder nahi mila: ${root}`);
if (root === src) fail('Kit ke folder mein nahi, apne project repo mein install karo.');

const settingsPath = path.join(root, '.claude', 'settings.json');
let settings = {};
if (fs.existsSync(settingsPath)) {
  try { settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8')); } catch { fail('.claude/settings.json valid JSON nahi hai. Kuch install nahi hua.'); }
}

const same = [], added = [], conflicts = [];
function copy(from, to) {
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name), rel = path.relative(root, b);
    if (e.isDirectory()) { copy(a, b); continue; }
    if (fs.existsSync(b)) { (fs.readFileSync(a).equals(fs.readFileSync(b)) ? same : conflicts).push(rel); continue; }
    if (!dry) { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b); }
    added.push(rel);
  }
}
copy(path.join(src, 'claude'), path.join(root, '.claude'));
copy(path.join(src, 'ai-team'), path.join(root, 'ai-team'));

settings.hooks ??= {};
settings.hooks.PreToolUse ??= [];
if (!JSON.stringify(settings.hooks.PreToolUse).includes('team-guard.mjs')) {
  settings.hooks.PreToolUse.push({
    matcher: 'Bash|PowerShell|Read|Write|Edit|MultiEdit|NotebookEdit',
    hooks: [{ type: 'command', command: 'node', args: ['${CLAUDE_PROJECT_DIR}/.claude/hooks/team-guard.mjs'], timeout: 15 }],
  });
  if (!dry) {
    if (fs.existsSync(settingsPath)) fs.copyFileSync(settingsPath, `${settingsPath}.backup-${Date.now()}`);
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2) + '\n');
  }
  added.push(path.join('.claude', 'settings.json') + ' (guard hook)');
}

const gi = path.join(root, '.gitignore');
const old = fs.existsSync(gi) ? fs.readFileSync(gi, 'utf8') : '';
if (!old.split(/\r?\n/).some((l) => /^\/?ai-team\/?$/.test(l.trim()))) {
  if (!dry) fs.writeFileSync(gi, old + (old && !old.endsWith('\n') ? '\n' : '') + '/ai-team/\n.claude/settings.json.backup-*\n');
  added.push('.gitignore (/ai-team/)');
}

console.log(`${dry ? 'DRY RUN: ye add hoga' : 'Install ho gaya'}: ${root}`);
added.forEach((f) => console.log('  + ' + f));
if (same.length) console.log(`  ${same.length} files pehle se same hain`);
if (conflicts.length) {
  console.log('\nYe files pehle se alag hain, chhedi nahi gayi. Khud compare karo:');
  conflicts.forEach((f) => console.log('  ! ' + f));
  if (conflicts.some((f) => f.includes('.claude'))) process.exitCode = 2;
}

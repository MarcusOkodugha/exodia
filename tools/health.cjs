// Writes public/health.json at ship time: which automatic checks passed for this version, for the Health card in
// Admin (Marcus, 1 Dec: "give health status on the app"). Run after the checks: CORE=<core flows passed> node tools/health.cjs
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const run = (cmd) => { try { return { ok: true, out: execSync(cmd, { cwd: root, encoding: 'utf8' }).trim().split('\n').at(-1) }; } catch (error) { return { ok: false, out: String(error.stdout || error.message).trim().split('\n')[0] }; } };
const version = Number((fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8').match(/exodia-v(\d+)/) || [])[1]);
const checks = [
  { name: 'Every lift on the right muscles', ...run('node tools/muscle-check.cjs') },
  { name: 'Bodyweight in a note', ...run('node tools/note-check.cjs') },
  { name: 'No name defined twice', ...run('node tools/dupes.cjs') },
  { name: 'Logging, Quick add, Import, /admin in Chrome', ok: Number(process.env.CORE) > 0, out: process.env.CORE ? `All ${process.env.CORE} core flow checks passed` : 'not run' },
  { name: 'No lag on a 3-year log at phone speed', ok: /passed/.test(process.env.LAG || ''), out: (process.env.LAG || 'not run').split('\n')[0] },
];
fs.writeFileSync(path.join(root, 'public/health.json'), `${JSON.stringify({ version, at: new Date().toISOString(), checks }, null, 1)}\n`);
console.log(`health.json: v${version}, ${checks.filter((check) => check.ok).length} of ${checks.length} checks passed`);
if (checks.some((check) => !check.ok)) process.exit(1);

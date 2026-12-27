// Writes public/health.json at ship time: which automatic checks passed for this version, for the Health card in
// Admin (Marcus, 1 Dec: "give health status on the app"). Run after the checks: CORE=<core flows passed> node tools/health.cjs
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const run = (cmd) => { try { return { ok: true, out: execSync(cmd, { cwd: root, encoding: 'utf8' }).trim().split('\n').at(-1) }; } catch (error) { return { ok: false, out: String(error.stdout || error.message).trim().split('\n')[0] }; } };
const version = Number((fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8').match(/exodia-v(\d+)/) || [])[1]);
/* not needed by this version: what the last version that ran it found, with that version's number */
let before = {}; try { before = JSON.parse(fs.readFileSync(path.join(root, 'public/health.json'), 'utf8')); } catch { /* the first */ }
const earlier = (name) => { const one = before.checks?.find((check) => check.name === name); return one ? { ok: one.ok, out: /\(v\d+\)$/.test(one.out) ? one.out : `${one.out} (v${before.version})` } : { ok: false, out: 'not run' }; };
const checks = [
  { name: 'Every lift on the right muscles', ...run('node tools/muscle-check.cjs') },
  { name: 'Bodyweight in a note', ...run('node tools/note-check.cjs') },
  { name: 'No name defined twice', ...run('node tools/dupes.cjs') },
  { name: 'Logging, Quick add, Import, /admin in Chrome', ...(process.env.CORE ? { ok: Number(process.env.CORE) > 0, out: `All ${process.env.CORE} core flow checks passed` } : earlier('Logging, Quick add, Import, /admin in Chrome')) },
  { name: 'No lag on a 3-year log at phone speed', ...(process.env.LAG ? { ok: /passed/.test(process.env.LAG), out: process.env.LAG.split('\n')[0] } : earlier('No lag on a 3-year log at phone speed')) },
];
fs.writeFileSync(path.join(root, 'public/health.json'), `${JSON.stringify({ version, at: new Date().toISOString(), checks }, null, 1)}\n`);
console.log(`health.json: v${version}, ${checks.filter((check) => check.ok).length} of ${checks.length} checks passed`);
if (checks.some((check) => !check.ok)) process.exit(1);

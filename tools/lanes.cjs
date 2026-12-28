// Two lanes (Marcus, 28 Dec: "It's taking far too long to get stuff out there … a test can run later at night").
//   everyone: the last version that passed the checks it needs (tools/passed.json). It stands at the address itself.
//   Marcus:   the newest version, after the quick checks alone (tools/quick.json). It stands in /fast/, and only his devices get it:
//             the Worker gives them another /sw.js (src/worker.js, laneWorker).
// Every deploy holds both whole sets (live/, made by seal.cjs, not in git), so nobody's app can meet half of the other one.
// The server and the database are shared: a quick version may never change them (quick.cjs refuses it).
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const { fingerprint, passed, refused } = require('./passed.cjs');
const root = path.join(__dirname, '..'), QUICK = path.join(__dirname, 'quick.json'), SHARED = ['src', 'migrations', 'wrangler.jsonc', 'package.json'];
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1e9, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const quick = () => { try { return JSON.parse(fs.readFileSync(QUICK, 'utf8')); } catch { return {}; } };
/* the same service worker, taking its files from /fast */
const fastWorker = (text) => {
  const next = text.replace(/^const FROM = '';/m, "const FROM = '/fast';");
  if (next === text) throw new Error('public/sw.js lost its line "const FROM = \'\';"');
  return next;
};
/* the files of an older version, in a folder of their own */
const filesOf = (ref) => {
  if (!/^[0-9a-f]{7,40}$/.test(ref || '')) throw new Error('no version for everyone is named');
  try { git('cat-file', '-e', `${ref}^{commit}`); } catch { git('fetch', '-q', '--depth=1', 'origin', ref); } /* the deploy only has the newest */
  const at = fs.mkdtempSync(path.join(os.tmpdir(), 'exodia-steady-'));
  execFileSync('tar', ['-x', '-C', at], { input: execFileSync('git', ['archive', ref, 'public', 'src'], { cwd: root, maxBuffer: 1e9 }) });
  if (JSON.parse(git('show', `${ref}:tools/passed.json`)).files !== fingerprint(at)) throw new Error(`${ref} didn't pass the checks, so it can't be everyone's version`);
  return at;
};
/* what goes out now: { root, fast }, two folders like public/, or { wrong } */
const lanes = () => {
  const wrong = refused(); if (!wrong) return { root: path.join(root, 'public'), fast: path.join(root, 'public') };
  const mark = quick(), now = fingerprint();
  if (mark.files !== now) return { wrong: `${wrong}, and not the quick ones either` };
  let steady; try { steady = filesOf(mark.steady); } catch (error) { return { wrong: `passed the quick checks, but everyone's version can't be put beside it: ${error.message}` }; }
  if (fingerprint(steady, ['src']) !== fingerprint(root, ['src'])) return { wrong: 'changed the server, which everyone shares, after the quick checks alone' };
  return { root: path.join(steady, 'public'), fast: path.join(root, 'public') };
};
module.exports = { QUICK, SHARED, quick, passed, fastWorker, filesOf, lanes };

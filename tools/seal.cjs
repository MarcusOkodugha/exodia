// Runs by itself at every deploy ("build" in wrangler.jsonc): puts the two versions that go out in live/ (everyone's, and Marcus's in
// live/fast, see lanes.cjs) and writes files.json in each: a fingerprint of every file a version is made of, so phones download only
// what changed and never mix two versions (public/sw.js). Not in git.
// Before that it stops a version that passed neither the checks it needs (sh tools/check.sh) nor the quick ones (ship.cjs --fast): what
// is live stays live.      node tools/seal.cjs <folder>   only writes files.json in that folder
const { createHash } = require('crypto');
const fs = require('fs');
const path = require('path');

const print = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 24);
const seal = (root) => {
  const { CACHE, SHELL } = new Function('self', `${fs.readFileSync(path.join(root, 'sw.js'), 'utf8')}\nreturn { CACHE, SHELL };`)({ addEventListener() {} });
  const files = {};
  for (const name of SHELL) if (name !== '/manifest.webmanifest') files[name] = print(path.join(root, name === '/' ? 'index.html' : name)); // the Worker writes the manifest for each person
  /* the 3D models, big and seldom new: a phone keeps each one under this fingerprint and takes a changed one by itself */
  const models = Object.fromEntries(fs.readdirSync(path.join(root, 'models')).sort().map((name) => [`/models/${name}`, print(path.join(root, 'models', name))]));
  fs.writeFileSync(path.join(root, 'files.json'), JSON.stringify({ version: CACHE, files, models }));
  console.log(`Sealed ${CACHE}: ${Object.keys(files).length} files`);
};
if (process.argv[2]) { seal(path.resolve(process.argv[2])); return; }

const { lanes, fastWorker } = require('./lanes.cjs'), here = path.join(__dirname, '../public'), out = path.join(__dirname, '../live');
const deploying = process.env.WORKERS_CI || process.env.WRANGLER_COMMAND === 'deploy'; /* on your own computer it only says so */
const found = lanes(), problems = [...(found.wrong ? [`This version has ${found.wrong}. Run node tools/ship.cjs --fast, or sh tools/check.sh, and commit its mark.`] : []), ...require('./asked.cjs').problems()]; /* what changed without Marcus asking never goes live (26 Dec) */
if (problems.length) { console.log(problems.join('\n')); if (deploying) process.exit(1); }
const everyone = found.root || here, fast = found.fast || here;
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(everyone, out, { recursive: true }); seal(out);
fs.copyFileSync(path.join(here, 'TODO.md'), path.join(out, 'TODO.md')); /* the open list in Admin is always the newest */
fs.cpSync(fast, path.join(out, 'fast'), { recursive: true });
fs.writeFileSync(path.join(out, 'fast/sw.js'), fastWorker(fs.readFileSync(path.join(out, 'fast/sw.js'), 'utf8')));
seal(path.join(out, 'fast'));
console.log(everyone === fast ? 'The same version for everyone' : 'Marcus gets the newest, everyone else the last one that passed all its checks');

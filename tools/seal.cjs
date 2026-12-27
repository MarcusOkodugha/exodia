// Runs by itself at every deploy ("build" in wrangler.jsonc): writes public/files.json, a fingerprint of every file a version
// is made of, so phones download only what changed and never mix two versions (public/sw.js). Not in git.
// Before that it stops a version that didn't pass the checks it needs (sh tools/check.sh): the one before stays live.
const { createHash } = require('crypto');
const fs = require('fs');
const path = require('path');

const root = path.resolve(process.argv[2] || path.join(__dirname, '../public'));
const { CACHE, SHELL } = new Function('self', `${fs.readFileSync(path.join(root, 'sw.js'), 'utf8')}\nreturn { CACHE, SHELL };`)({ addEventListener() {} });
if (!process.argv[2]) {
  const wrong = require('./passed.cjs').refused();
  if (wrong) {
    console.log(`${CACHE} has ${wrong}: run sh tools/check.sh and commit tools/passed.json.`);
    if (process.env.WORKERS_CI || process.env.WRANGLER_COMMAND === 'deploy') process.exit(1); /* on your own computer it only says so */
  }
  const unasked = require('./asked.cjs').problems(); /* what changed without Marcus asking never goes live (26 Dec) */
  if (unasked.length) { console.log(unasked.join('\n')); if (process.env.WORKERS_CI || process.env.WRANGLER_COMMAND === 'deploy') process.exit(1); }
}
const files = {};
for (const name of SHELL) {
  if (name === '/manifest.webmanifest') continue; // the Worker writes it for each person
  files[name] = createHash('sha256').update(fs.readFileSync(path.join(root, name === '/' ? 'index.html' : name))).digest('hex').slice(0, 24);
}
/* the 3D models, big and seldom new: a phone keeps each one under this fingerprint and takes a changed one by itself */
const models = Object.fromEntries(fs.readdirSync(path.join(root, 'models')).sort().map((name) => [`/models/${name}`, createHash('sha256').update(fs.readFileSync(path.join(root, 'models', name))).digest('hex').slice(0, 24)]));
fs.writeFileSync(path.join(root, 'files.json'), JSON.stringify({ version: CACHE, files, models }));
console.log(`Sealed ${CACHE}: ${Object.keys(files).length} files`);

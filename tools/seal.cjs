// Runs by itself at every deploy ("build" in wrangler.jsonc): writes public/files.json, a fingerprint of every file a version
// is made of, so phones download only what changed and never mix two versions (public/sw.js). Not in git.
const { createHash } = require('crypto');
const fs = require('fs');
const path = require('path');

const root = path.resolve(process.argv[2] || path.join(__dirname, '../public'));
const { CACHE, SHELL } = new Function('self', `${fs.readFileSync(path.join(root, 'sw.js'), 'utf8')}\nreturn { CACHE, SHELL };`)({ addEventListener() {} });
const files = {};
for (const name of SHELL) {
  if (name === '/manifest.webmanifest') continue; // the Worker writes it for each person
  files[name] = createHash('sha256').update(fs.readFileSync(path.join(root, name === '/' ? 'index.html' : name))).digest('hex').slice(0, 24);
}
fs.writeFileSync(path.join(root, 'files.json'), JSON.stringify({ version: CACHE, files }));
console.log(`Sealed ${CACHE}: ${Object.keys(files).length} files`);

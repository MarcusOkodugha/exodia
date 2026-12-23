// The mark that a version passed every check. check.cjs writes tools/passed.json when all checks passed on exactly these files; the
// deploy (seal.cjs) looks for it and stops when it is missing or for other files, so the version before stays live (Marcus, 23 Dec:
// "We cannot break anything"). The version number, its bullets and the Health card don't count, so an older version that passed
// can always be put back under a new number.
const { createHash } = require('crypto');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), FILE = path.join(__dirname, 'passed.json');
const SKIP = new Set(['public/files.json', 'public/health.json', 'public/changes.json', 'public/TODO.md']);
const filesIn = (folder) => fs.readdirSync(path.join(root, folder), { withFileTypes: true }).flatMap((one) => (one.isDirectory() ? filesIn(`${folder}/${one.name}`) : one.name.startsWith('.') ? [] : [`${folder}/${one.name}`]));
const fingerprint = () => {
  const all = createHash('sha256');
  for (const name of [...filesIn('public'), ...filesIn('src')].filter((one) => !SKIP.has(one)).sort()) {
    let data = fs.readFileSync(path.join(root, name));
    if (name === 'public/sw.js') data = data.toString().replace(/^const (CACHE|BUILT) = .*$/gm, '');
    all.update(`${name}\0`).update(data).update('\0');
  }
  return all.digest('hex').slice(0, 24);
};
const passed = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return {}; } };
module.exports = { FILE, fingerprint, passed };

// The mark that a version passed the checks it needs. check.cjs writes tools/passed.json for exactly these files: what ran, what was
// skipped, since which version, and what else was thought of (Marcus, 26 Dec). The deploy (seal.cjs) looks for it and stops when it is
// missing, for other files, or without the checks every version needs, so everyone keeps the version before (a quick version for Marcus's
// devices alone has a mark of its own: lanes.cjs) (Marcus, 23 Dec: "We cannot break
// anything"). The version number, its bullets and the Health card don't count, so an older version can always be put back under a new number.
const { createHash } = require('crypto');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), FILE = path.join(__dirname, 'passed.json');
const SKIP = new Set(['public/files.json', 'public/health.json', 'public/changes.json', 'public/TODO.md']);
const filesIn = (root, folder) => fs.readdirSync(path.join(root, folder), { withFileTypes: true }).flatMap((one) => (one.isDirectory() ? filesIn(root, `${folder}/${one.name}`) : one.name.startsWith('.') ? [] : [`${folder}/${one.name}`]));
const fingerprint = (from = root, folders = ['public', 'src']) => {
  const all = createHash('sha256');
  for (const name of folders.flatMap((one) => filesIn(from, one)).filter((one) => !SKIP.has(one)).sort()) {
    let data = fs.readFileSync(path.join(from, name));
    if (name === 'public/sw.js') data = data.toString().replace(/^const (CACHE|BUILT) = .*$/gm, '');
    all.update(`${name}\0`).update(data).update('\0');
  }
  return all.digest('hex').slice(0, 24);
};
const passed = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return {}; } };
/* what's wrong with the mark for these files, or '' */
const ALWAYS = ['rules', 'core', 'twice'];
const refused = () => {
  const last = passed(), now = fingerprint();
  if (last.files !== now) return `not passed the checks (files ${now}, last passed ${last.files || 'never'})`;
  if (!Array.isArray(last.ran)) return ''; /* before 26 Dec every mark meant all checks */
  const missing = ALWAYS.filter((name) => !last.ran.includes(name));
  if (missing.length) return `passed without ${missing.join(', ')}`;
  return last.full || (last.since && last.thought) ? '' : 'a partial check without its thinking round';
};
module.exports = { ALWAYS, refused, FILE, fingerprint, passed };

// What a check already proved stays proved until a line it runs changes (Marcus, 26 Dec: "why does a check take 40 minutes ... my usage
// gets drained"; 27 Dec: "obviously don't want to break anything, but ..."). A version that passed doesn't start over because another one
// went out first, or because one thing in it was put right: check.cjs runs a check again only when BOTH are true:
//   · the version needs it: it runs lines that differ from what is live (tools/pick.cjs, as always)
//   · since it last passed, lines it runs have changed, or the check itself has
// and a third, for two versions that never met: what changed since is a function that new lines of the version call (or the other way round);
// then the checks of those lines run again too.
// So after a merge only what both versions touch runs again. rules, core and twice run every time anything changed.
// Kept in .git/exodia-checks.json (never pushed), each pass with a copy of the files it passed on (a git tree); after a new machine the
// tools/passed.json files you committed on your branch count instead. A check that failed has to pass anew, whatever it proved before.
const { execFileSync } = require('child_process');
const { createHash } = require('crypto');
const fs = require('fs'), os = require('os'), path = require('path');
const { fingerprint, ALWAYS } = require('./passed.cjs');
const root = path.join(__dirname, '..');
const git = (args, env = {}) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1e9, stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, ...env } }).trim();
const quietly = (work, other = null) => { try { return work(); } catch { return other; } };
const FILE = path.resolve(root, git(['rev-parse', '--git-common-dir']), 'exodia-checks.json');
const load = () => quietly(() => JSON.parse(fs.readFileSync(FILE, 'utf8')), {});
const save = (all) => { fs.writeFileSync(`${FILE}.new`, JSON.stringify(all)); fs.renameSync(`${FILE}.new`, FILE); };

/* the files as they stand now, committed or not, as something git can compare with later */
const snapshot = () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'exodia-tree-')), env = { GIT_INDEX_FILE: path.join(folder, 'index') };
  try { git(['read-tree', 'HEAD'], env); git(['add', '-A', 'public', 'src', 'tools'], env); return git(['write-tree'], env); } finally { fs.rmSync(folder, { recursive: true, force: true }); }
};
/* the check's own script and its signed-off list, now or in an older version */
const script = ([, , command, settings = {}], ref = null) => {
  const file = `tools/${path.basename(command.at(-1))}`, list = file.replace(/-check\.cjs$/, '-signed-off.json');
  const read = (name) => (ref ? quietly(() => execFileSync('git', ['show', `${ref}:${name}`], { cwd: root, maxBuffer: 1e9, stdio: ['ignore', 'pipe', 'ignore'] }), '') : fs.existsSync(path.join(root, name)) ? fs.readFileSync(path.join(root, name)) : '');
  return createHash('sha256').update(read(file)).update(settings.SWEEP !== '0' && list !== file ? read(list) : '').digest('hex').slice(0, 12);
};
const passedNow = (name, one) => { const all = load(); all[name] = [{ ...one, at: Date.now() }, ...(all[name] || []).filter((old) => old.tree !== one.tree || (old.pages && one.pages && old.pages.some((page) => !one.pages.includes(page))))].slice(0, 12); save(all); };
const forget = (name) => { const all = load(); all[name] = []; all.failed = { ...all.failed, [name]: Date.now() }; save(all); };
/* what your own branch passed with, from the passed.json files committed on it */
const fromBranch = (checks, refs) => {
  const all = {}, failed = load().failed || {};
  for (const ref of refs) { const mark = quietly(() => JSON.parse(git(['show', `${ref}:tools/passed.json`])), {}); for (const check of checks) if ([...(mark.ran || []), ...(mark.kept || [])].includes(check[0]) && !(failed[check[0]] > Date.parse(mark.at))) (all[check[0]] ||= []).push({ tree: ref, by: script(check, ref), files: mark.files, pages: null, said: '', at: Date.parse(mark.at) }); }
  return all;
};
const covers = (had, want) => !had || Boolean(want && want.every((one) => had.includes(one)));

/* What still holds. checks: the list in check.cjs; needs: their names; pages: which pages the version needs of taps and screens (null = all);
   pick: tools/pick.cjs; refs: versions of your branch that passed. Gives { held: { name: { at, said } }, pages: { taps: [the ones left] } } */
/* the checks of new lines in `one` that mention something `other` changed */
const meeting = (one, other) => { const at = new Set(Object.entries(one.uses).filter(([place, words]) => [...other.changedNames].some((name) => words.has(name) && !place.startsWith(`${name} (`))).map(([place]) => place)); return Object.keys(one.why).filter((name) => one.why[name].some((place) => at.has(place))); };
const holding = ({ checks, needs, pages = {}, found: mine = null, pick, refs = [] }) => {
  const own = load(), branch = fromBranch(checks, refs), files = fingerprint(), seen = {}, held = {}, left = {};
  const since = (tree) => (seen[tree] ||= quietly(() => pick(tree)) || 'gone');
  for (const check of checks) {
    const name = check[0], by = script(check), want = pages[name] || null; if (!needs.has(name)) continue;
    const list = [...(own[name] || []), ...(branch[name] || [])].filter((one) => one.by === by && covers(one.pages, want));
    const same = list.find((one) => one.files === files); if (same) { held[name] = { ...same, exact: true }; continue; }
    if (ALWAYS.includes(name)) continue;
    for (const one of list.slice(0, 3)) {
      const found = since(one.tree); if (found === 'gone') continue;
      if (mine && [...meeting(mine, found), ...meeting(found, mine)].includes(name)) continue;
      if (!found.names.includes(name)) { held[name] = one; break; }
      const touched = name in pages ? (name === 'taps' ? found.pages : found.screens) : null;
      if (!touched) continue;
      const rest = want ? want.filter((page) => touched.includes(page)) : touched;
      if (!rest.length) { held[name] = one; break; }
      if (!left[name] || rest.length < left[name].length) left[name] = rest;
    }
  }
  return { held, pages: left };
};
module.exports = { snapshot, script, passedNow, forget, holding };

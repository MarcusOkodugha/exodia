// Only the checks a change needs (Marcus, 26 Dec: "we don't want to do useless checks ... if this feature touches these components, we
// should check those, and then do one reasoning round if there's anything else"). Compares the files with the last version that passed
// and looks up in tools/touches.json (measured by touches.cjs, not kept by hand) which checks run the lines that changed.
//   A line few checks run: those checks. A line most of them run (render, the tap handler, a shared colour): the WIDE ones, and the checks
//   that know that file best. The tap test and the pictures open only the pages that run the line.
// Look without running anything: node tools/pick.cjs [the version before] [the version after]       (git refs)
// What uses a piece:             node tools/pick.cjs --who noteTick
const { execFileSync, execSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const { read, linesOf } = require('./touches.cjs'), { fingerprint, ALWAYS } = require('./passed.cjs');
const root = path.join(__dirname, '..');
const WIDE = ['taps', 'clumsy', 'safari', 'speed', 'lag', 'screens'], QUICK = ['percent', 'names'], FEW = 7, NOT_STYLE = ['clumsy', 'lag', 'percent', 'names', 'plan']; /* QUICK: a few seconds, so they come along with any line they run; NOT_STYLE: about what is counted and kept, which a style can't change */
const git = (...args) => { try { return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1e9, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (error) { return args[0] === 'diff' && error.status === 1 ? error.stdout : null; } };
const whole = (name) => name.split(':')[0];

/* versions in the history of `from` that passed, newest first: what was refused on the way is still in the comparison */
const passedIn = (from, most = 1) => {
  const found = [];
  for (const ref of (git('log', '--format=%h', '-40', ...from, '--', 'tools/passed.json') || '').split('\n').filter(Boolean)) {
    const at = fs.mkdtempSync(path.join(os.tmpdir(), 'exodia-passed-'));
    try { execSync(`git archive ${ref} public src | tar -x -C ${at}`, { cwd: root, stdio: 'pipe' }); if (JSON.parse(git('show', `${ref}:tools/passed.json`)).files === fingerprint(at)) found.push(ref); } catch { /* not that one */ } finally { fs.rmSync(at, { recursive: true, force: true }); }
    if (found.length >= most) break;
  }
  return found;
};
/* What is live, when it is merged in here: everything of yours is compared with that, also what passed on your branch before (tools/kept.cjs) */
const lastPassed = () => (git('merge-base', '--is-ancestor', 'origin/main', 'HEAD') !== null && passedIn(['origin/main'])[0]) || passedIn(['HEAD'])[0] || null;
/* the versions of your own branch that passed and aren't live */
const ownPassed = () => (git('rev-parse', '-q', '--verify', 'origin/main') ? passedIn(['HEAD', '^origin/main'], 2) : []);
const hunks = (from, to) => [...(git('diff', '--no-color', '--no-index', '-U0', from, to) || '').matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)].map(([, a, b = 1, c, d = 1]) => [a, b, c, d].map(Number));
/* where a line of the newer text stood in the older one; 0 = it wasn't there */
const back = (list, line) => { let shift = 0; for (const [a, b, c, d] of list) { if (line < c + (d ? 0 : 1)) break; if (d && line < c + d) return b ? Math.min(a + line - c, a + b - 1) : 0; shift = a + b - (c + d) + (b ? 0 : 1) - (d ? 0 : 1); } return line + shift; };
/* where each line of a file stood in an older copy of it (a git blob), 0 = it wasn't there; for touches.cjs */
const movedLines = (blob, now) => { const text = git('cat-file', 'blob', blob); if (text === null) return () => 0; const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'exodia-moved-')), file = path.join(folder, 'old'); fs.writeFileSync(file, text); const list = hunks(file, now); fs.rmSync(folder, { recursive: true, force: true }); return (line) => back(list, line); };
const quiet = (line) => !line.trim() || /^\s*(\/\/|\/\*|\*|[)\]}]+[;,]?\s*$)/.test(line);

const pick = (base, after = null) => {
  const map = read(), work = fs.mkdtempSync(path.join(os.tmpdir(), 'exodia-pick-')), memo = {};
  const temp = (name, text) => { const file = path.join(work, name); fs.writeFileSync(file, text); return file; };
  const texts = (name) => (after ? git('show', `${after}:${name}`) : fs.existsSync(path.join(root, name)) ? fs.readFileSync(path.join(root, name), 'utf8') : null);
  const setsOf = (file) => (memo[file] ||= linesOf(map, file));
  const why = {}, source = {}, parts = { taps: new Set(), screens: new Set() }, blind = [], wide = [], names = new Set(), uses = {}; /* what the change is in, and what its new lines mention, place by place */
  const add = (name, reason) => { if (/\.css\)?$/.test(reason) && NOT_STYLE.includes(name)) return; (why[whole(name)] ||= new Set()).add(reason); };
  /* the checks that run lines of this file hardly anything else runs */
  const best = (file) => { const own = {}; for (const set of setsOf(file)) { const names = new Set(set.map(whole)); if (names.size && names.size <= 3) for (const one of names) own[one] = (own[one] || 0) + 1; } const all = setsOf(file).length; return Object.entries(own).filter(([name, count]) => !WIDE.includes(name) && count >= Math.max(5, all * 0.04)).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([name]) => name); };
  const take = (set, file, where) => {
    const names = [...new Set(set.map(whole))], few = names.length <= FEW;
    for (const name of few ? names : [...[...WIDE, ...QUICK].filter((one) => names.includes(one) || one === 'safari'), ...best(file)]) add(name, where);
    if (!few && !wide.includes(where)) wide.push(where);
    for (const one of set) if (parts[whole(one)] && one.includes(':')) parts[whole(one)].add(one.slice(one.indexOf(':') + 1));
  };
  const everywhere = (where) => { for (const name of WIDE) add(name, where); parts.taps.add('*'); parts.screens.add('*'); wide.push(where); };
  const lists = [`git diff --name-only ${base} ${after || ''} -- public src tools`, after ? '' : 'git ls-files -o --exclude-standard public src tools'].filter(Boolean);
  const changed = [...new Set(lists.flatMap((command) => execSync(command, { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean)))];
  /* what a class or a colour's name is used by, for a style that is new */
  let texted; const said = () => { if (!texted) { texted = new Map(); for (const file of Object.keys(map.files)) textOf(file).forEach((line, index) => { if (line.trim().length > 12 && setsOf(file)[index]) texted.set(line.trim(), [...new Set([...(texted.get(line.trim()) || []), ...setsOf(file)[index]])]); }); } return texted; };
  const textOf = (file) => (source[file] ||= git('cat-file', 'blob', map.files[file].blob)?.split('\n') || []);
  const users = (word, own = '') => { const all = new Set(), is = new RegExp(`(?<![\\w$-])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w$-])`); let lines = 0; for (const file of Object.keys(map.files)) { textOf(file).forEach((line, index) => { if (!is.test(line) || new RegExp(`^(const|let) ${own || '\\0'} `).test(line)) return; lines += 1; for (const one of setsOf(file)[index] || []) all.add(one); }); } return { lines, set: [...all] }; };
  /* of the names in a new style the rarest says what it is about: .lockBtn, not html.night */
  const rarest = (words) => [...new Set(words)].map((word) => users(word)).filter((one) => one.set.length).sort((a, b) => a.lines - b.lines)[0]?.set;
  /* what a style is about: its classes, or the colour, length or movement it gives a name to */
  const namesIn = (line) => { const named = [...line.matchAll(/(?:^|[;{\s])(--[\w-]+)\s*:|@property\s+(--[\w-]+)|@keyframes\s+([\w-]+)/g)].map((one) => one[1] || one[2] || one[3]), classes = (line.split('{')[0].match(/\.[a-zA-Z][\w-]+/g) || []).map((word) => word.slice(1)); return classes.length ? classes : named; };
  const { TOGETHER, ALONE } = require('./check.cjs'), scripts = [...TOGETHER, ...ALONE].map(([name, , command]) => [name, path.basename(command.at(-1))]);
  /* never measured: either it needs no browser (or Safari's), or it is new and runs until it has been measured */
  const unseen = scripts.filter(([name]) => !map.checks.some((one) => whole(one) === name)), browser = (own) => /require\('playwright'\)/.test(fs.readFileSync(path.join(__dirname, own), 'utf8'));
  const plain = unseen.filter(([, own]) => !browser(own)), fresher = unseen.filter(([, own]) => browser(own)).map(([name]) => name);
  for (const name of fresher) add(name, 'a new check, not measured yet');
  for (const name of changed) {
    const file = name.replace(/^public\//, '');
    if (/^public\/(files\.json|health\.json|changes\.json|TODO\.md)$/.test(name)) continue;
    if (name.startsWith('tools/')) { if (name === 'tools/seal.cjs' || name === 'tools/lanes.cjs') add('updates', name); const script = path.basename(name).replace('-signed-off.json', '-check.cjs'); for (const [check, own] of scripts) if (own === script) { add(check, `${path.basename(name)} itself changed`); parts[check]?.add('*'); } continue; }
    if (name === 'src/worker.js') { for (const check of ['plan', 'core']) add(check, 'the server'); blind.push('src/worker.js: only the plans and /admin are checked on the server; read the rest of the change yourself'); continue; }
    const old = git('show', `${base}:${name}`), now = texts(name);
    if (name === 'public/sw.js') { const bare = (text) => (text || '').replace(/^const (CACHE|BUILT) = .*$/gm, '').replace(/const SHELL = \[[^\]]*\]/, ''); if (bare(old) !== bare(now)) add('updates', 'sw.js'); continue; }
    if (old === null && /\.(js|css|html)$/.test(name)) { everywhere(`${file} is new`); continue; }
    if (!/\.(js|css|html)$/.test(name)) { add('screens', file); parts.screens.add('*'); if (/models|body|brain/.test(name)) for (const check of best('brain3d.js')) add(check, file); continue; }
    if (now === null || file.endsWith('.html')) { everywhere(file); continue; }
    const from = temp('old', old), to = temp('new', now), a = old.split('\n'), b = now.split('\n'), known = map.files[file];
    /* a file that was split or renamed since the measuring: its lines are looked up by what they say */
    const sets = known ? setsOf(file) : a.map((line) => said().get(line.trim()));
    const measured = known ? git('cat-file', 'blob', known.blob) : old;
    if (measured === null) { everywhere(`${file} (the measured one isn't in git here)`); continue; }
    if (!known && !sets.some((set) => set?.length)) { everywhere(`${file} (not measured yet)`); continue; }
    const moved = measured === old ? [] : hunks(temp('measured', measured), from);
    /* a line written since the measuring counts as the measured line above it */
    const setAt = (line) => { for (let at = line; at > Math.max(0, line - 60); at -= 1) { const was = back(moved, at); if (was && sets[was - 1]) return sets[was - 1]; } return []; };
    const topOf = (lines, at) => lines.slice(0, at).reverse().find((line) => /^[A-Za-z(.@:#*[]/.test(line)) || '';
    const place = (lines, at) => { const top = topOf(lines, at); return `${/^(?:const|let|async function|function|class)\s+([\w$]+)/.exec(top)?.[1] || top.slice(0, 40).trim()} (${file})`; };
    for (const [check, own] of plain) if (fs.readFileSync(path.join(__dirname, own), 'utf8').includes(path.basename(file))) add(check, file); /* no browser in it: it reads the file itself */
    if (file.endsWith('.css')) { add('dark', file); if (/^(brain|notes|earth)/.test(path.basename(file))) for (const check of best(file)) add(check, file); }
    for (const [x, gone, y, came] of hunks(from, to)) {
      const wereAt = gone ? Array.from({ length: gone }, (_, i) => x + i) : [x, x + 1], fresh = b.slice(y - 1, y - 1 + came).filter((line) => !quiet(line)), left = a.slice(x - 1, x - 1 + gone).filter((line) => !quiet(line));
      if (!fresh.length && !left.length) continue; /* only comments */
      const where = place(b, came ? y : y + 1);
      if (file.endsWith('.js')) { for (const [lines, at] of [[b, came ? y : y + 1], [a, x]]) { const name = /^([\w$]+) \(/.exec(place(lines, at))?.[1]; if (name) names.add(name); } for (const line of [...fresh, ...left]) { const name = /^(?:const|let|async function|function|class)\s+([\w$]+)/.exec(line)?.[1]; if (name) names.add(name); } for (const word of fresh.join('\n').match(/[A-Za-z_$][\w$]+/g) || []) (uses[where] ||= new Set()).add(word); }
      let found = wereAt.filter((line) => !gone || !quiet(a[line - 1] || '')).map(setAt).filter((set) => set?.length);
      if (!gone) found = found.sort((one, two) => new Set(one.map(whole)).size - new Set(two.map(whole)).size).slice(0, 1); /* put in between two lines: the one that says most */
      if (file.endsWith('.css') && (!found.length || !gone)) found = (fresh.length ? fresh : left).map((line) => rarest(namesIn(line))).filter(Boolean);
      if (file.endsWith('.css') && !found.length && [...fresh, ...left].some((line) => /^\s*(@|:root|html\b|body\b|\*)/.test(line) && !namesIn(line).length)) { everywhere(where); continue; }
      /* a list or a text at the top of a file is read by every page: what counts is who uses it */
      const list = file.endsWith('.js') && topOf(b, came ? y : y + 1);
      if (list && /^(const|let)\s/.test(list) && !/=>|function/.test(list)) { const name = /^(?:const|let)\s+([\w$]+)/.exec(list)?.[1], set = name && users(name, name).set; if (set?.length) found = [set]; }
      if (!found.length) { blind.push(`${where}: ${(fresh[0] || left[0]).trim().slice(0, 90)}`); continue; }
      for (const set of found) take(set, file, where);
    }
  }
  for (const name of ALWAYS) add(name, 'always');
  fs.rmSync(work, { recursive: true, force: true });
  const every = (kind) => map.checks.filter((one) => one.startsWith(`${kind}:`)).map((one) => one.slice(kind.length + 1));
  const some = (kind) => { const all = every(kind), these = [...parts[kind]]; return !these.length || these.includes('*') || these.length > all.length * 0.8 ? null : these; };
  return { base, names: Object.keys(why), why: Object.fromEntries(Object.entries(why).map(([name, set]) => [name, [...set]])), pages: some('taps'), screens: some('screens'), blind: [...new Set(blind)], wide: [...new Set(wide)], unmeasured: fresher, changedNames: names, uses, old: after ? [] : outdated(map) };
};
/* files of the app that are new, or for more than a fifth rewritten, since the measuring */
const outdated = (map) => fs.readdirSync(path.join(root, 'public'), { recursive: true }).filter((file) => /\.(js|css)$/.test(file) && !/^(sw\.js|lab\/|.*worker)/.test(file)).filter((file) => {
  if (!map.files[file]) return Object.keys(map.files).some((one) => path.dirname(one) === path.dirname(file)) && !(map.never || []).includes(file);
  const text = fs.readFileSync(path.join(root, 'public', file), 'utf8').split('\n'), had = new Set((git('cat-file', 'blob', map.files[file].blob) || '').split('\n')); return text.filter((line) => !had.has(line)).length > text.length / 5;
});
const say = (found) => {
  const short = (list, most = 3) => `${list.slice(0, most).join(', ')}${list.length > most ? ` and ${list.length - most} more` : ''}`, by = {};
  for (const name of found.names) (by[short(found.why[name])] ||= []).push(name === 'taps' && found.pages ? `taps (${found.pages.length} pages)` : name === 'screens' && found.screens ? `screens (${found.screens.length})` : name);
  console.log(`Changed since ${found.base}. ${found.names.length} checks run those lines:`);
  for (const [reason, names] of Object.entries(by)) console.log(`  ${names.join(' ')}: ${reason}`);
  if (found.wide.length) console.log(`Used nearly everywhere, so the wide checks come along: ${short(found.wide, 6)}`);
  if (found.old.length) console.log(`New or rewritten since the measuring, so more checks run than needed: ${short(found.old, 6)}. After this version: node tools/touches.cjs (about 14 minutes, commit tools/touches.json).`);
  if (found.blind.length) console.log(`No check runs these, look at them yourself:\n${found.blind.slice(0, 12).map((one) => `  ${one}`).join('\n')}${found.blind.length > 12 ? `\n  and ${found.blind.length - 12} more` : ''}`);
};
const who = (word) => {
  const map = read(), used = {}, checks = new Set(), is = new RegExp(`(?<![\\w$-])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w$-])`);
  for (const file of fs.readdirSync(path.join(root, 'public'), { recursive: true }).filter((one) => /\.(js|css)$/.test(one)).sort()) {
    const sets = linesOf(map, file); let top = '';
    fs.readFileSync(path.join(root, 'public', file), 'utf8').split('\n').forEach((line, index) => {
      if (/^[A-Za-z(.@:#*[]/.test(line)) top = /^(?:const|let|async function|function|class)\s+([\w$]+)/.exec(line)?.[1] || line.slice(0, 50).trim();
      if (!is.test(line) || quiet(line)) return;
      (used[file] ||= new Set()).add(top); if (top === word || file.endsWith('.css')) (sets[index + 1] || sets[index] || []).forEach((one) => checks.add(whole(one)));
    });
  }
  for (const [file, tops] of Object.entries(used)) console.log(`${file}: ${[...tops].join(', ')}`);
  console.log(checks.size ? `Checks that run it: ${[...checks].join(' ')}` : 'No check runs it.');
};
module.exports = { movedLines, pick, say, lastPassed, ownPassed, ALWAYS };
if (require.main === module) { const [one, two] = process.argv.slice(2); if (one === '--who') who(two); else { const base = one || lastPassed(); if (!base) console.log('No version that passed in the history here: a full system check.'); else say(pick(base, two)); } }

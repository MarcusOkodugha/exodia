// Which check runs which line of public/: measured by Chrome while the checks run, never kept by hand. Writes tools/touches.json, which
// tools/pick.cjs reads to choose the checks a change needs. About ten minutes; a full system check does it afterwards by itself. After a
// new check: node tools/touches.cjs its-name (only that one is measured again).
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const root = path.join(__dirname, '..'), FILE = path.join(__dirname, 'touches.json');
const LONG = ['taps', 'anatomy', 'speed', 'screens'];
const read = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return { checks: [], sets: [], files: {} }; } };
/* the sets of checks, line by line, of one file */
const linesOf = (map, name) => (map.files[name]?.lines || '').split(' ').filter(Boolean).flatMap((part) => { const [set, count = 1] = part.split('x'); return Array(Number(count)).fill(Number(set)); }).map((set) => map.sets[set].map((one) => map.checks[one]));
const sizeOf = (name) => fs.readFileSync(path.join(root, 'public', name), 'utf8').split('\n').length;
const blob = (name) => execFileSync('git', ['hash-object', path.join(root, 'public', name)], { cwd: root, encoding: 'utf8' }).trim();
module.exports = { read, linesOf };

const measure = async (names) => {
  const { TOGETHER, ALONE } = require('./check.cjs'), all = [...TOGETHER, ...ALONE], old = read(), lines = {};
  all.push(['screens', '', ['node', 'tools/same-screens.cjs', 'HEAD', path.join(os.tmpdir(), 'exodia-touch-screens')]]);
  /* a part of a check has a name of its own: taps:Marcus home, screens:trends */
  const known = all.map(([name]) => name), whole = (name) => name.split(':')[0], todo = all.filter(([name]) => !names.length || names.includes(name)).sort((a, b) => LONG.includes(b[0]) - LONG.includes(a[0]));
  const add = (name, file, index) => ((lines[file] ||= [])[index] ||= new Set()).add(name);
  /* what is measured again starts empty; the rest stays */
  const { movedLines } = require('./pick.cjs');
  for (const file of Object.keys(old.files)) if (names.length && fs.existsSync(path.join(root, 'public', file))) {
    const had = linesOf(old, file), was = old.files[file].blob === blob(file) ? (line) => line : movedLines(old.files[file].blob, path.join(root, 'public', file));
    /* a line written since counts as the one above it, as in pick.cjs. (Until 27 Dec a file changed since was emptied here, so measuring one new check made pick forget what all others run.) */
    for (let index = 0; index < sizeOf(file); index += 1) { let set = null; for (let line = index + 1; !set && line > Math.max(0, index - 59); line -= 1) { const at = was(line); if (at && had[at - 1]) set = had[at - 1]; } for (const name of set || []) if (known.includes(whole(name)) && !names.includes(whole(name))) add(name, file, index); }
  }
  let next = 0; const work = fs.mkdtempSync(path.join(os.tmpdir(), 'exodia-touch-'));
  await Promise.all(Array.from({ length: Number(process.env.LANES || 4) }, async () => {
    while (next < todo.length) {
      const [name, , [command, ...args], settings = {}] = todo[next++], out = path.join(work, name), at = Date.now(); fs.mkdirSync(out);
      await new Promise((done) => { const child = spawn(command, args, { cwd: root, stdio: 'ignore', env: { ...process.env, ...settings, TOUCH_OUT: out, NODE_OPTIONS: `--require ${path.join(__dirname, 'touch-hook.cjs')}` } }); const stop = setTimeout(() => child.kill(), 900000); child.on('close', (code) => { clearTimeout(stop); if (code) console.log(`${name}: failed while it was measured`); done(); }); });
      let count = 0; for (const file of fs.readdirSync(out)) for (const [part, touched] of Object.entries(JSON.parse(fs.readFileSync(path.join(out, file), 'utf8')))) for (const [one, list] of Object.entries(touched)) for (const index of list) { add(part ? `${name}:${part}` : name, one, index); count += 1; }
      console.log(`${name}: ${count} lines (${Math.round((Date.now() - at) / 1000)} s)`);
    }
  }));
  const parts = [...new Set(Object.values(lines).flatMap((list) => list.flatMap((set) => [...(set || [])])))].sort((a, b) => known.indexOf(whole(a)) - known.indexOf(whole(b)) || (a < b ? -1 : 1));
  const sets = [], where = new Map(), files = {};
  for (const file of Object.keys(lines).sort()) {
    const runs = [];
    for (let index = 0; index < sizeOf(file); index += 1) {
      const set = [...(lines[file][index] || [])].map((name) => parts.indexOf(name)).sort((a, b) => a - b), key = set.join();
      if (!where.has(key)) { where.set(key, sets.length); sets.push(set); }
      if (runs.length && runs.at(-1)[0] === where.get(key)) runs.at(-1)[1] += 1; else runs.push([where.get(key), 1]);
    }
    files[file] = { blob: blob(file), lines: runs.map(([set, count]) => (count > 1 ? `${set}x${count}` : set)).join(' ') };
  }
  fs.writeFileSync(FILE, `{\n "at": ${JSON.stringify(new Date().toISOString())},\n "checks": ${JSON.stringify(parts)},\n "never": ${JSON.stringify(fs.readdirSync(path.join(root, 'public'), { recursive: true }).filter((file) => /\.(js|css)$/.test(file) && !files[file]).sort())},\n "sets": ${JSON.stringify(sets)},\n "files": {\n${Object.entries(files).map(([name, one]) => `  ${JSON.stringify(name)}: ${JSON.stringify(one)}`).join(',\n')}\n }\n}\n`);
  fs.rmSync(work, { recursive: true, force: true });
};
if (require.main === module) measure(process.argv.slice(2));

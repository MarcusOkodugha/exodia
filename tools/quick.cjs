// The quick checks: about a minute, for a version that goes to Marcus's devices alone (node tools/ship.cjs --fast). They hold what must
// never break: it opens, taps answer, a set is logged and saved, numbers count as he decided, no training is lost, no key goes public.
// Everything else (looks, speed, the brain, the map) is checked at night over the whole day, before anyone else gets it (night.cjs).
// Passed: tools/quick.json, for exactly these files, with the version everyone keeps meanwhile.
const { execFileSync, spawn, spawnSync } = require('child_process');
const fs = require('fs'), path = require('path');
const { QUICK, SHARED, filesOf } = require('./lanes.cjs'), { fingerprint } = require('./passed.cjs'), { lastPassed } = require('./pick.cjs');
const root = path.join(__dirname, '..'), OUT = '/tmp/exodia-quick', TOOLS = '/tmp/exodia-tools', LIMIT = 100000;
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1e9 }).trim();
const page = (file) => ['sh', 'tools/with-server.sh', 'node', `tools/${file}.cjs`], plain = (file) => ['node', `tools/${file}.cjs`];
/* the longest first; three at a time: with four, plus misses its beat */
const CHECKS = [
  ['quick', page('quick-check')],
  ['taps', page('taps-check'), { SPEED: '0', ONLY: 'Marcus home' }],
  ['plus', page('plus-check')],
  ['core', plain('core-flows')],
  ['last', page('last-check')],
  ['rules', page('rules-check')],
  ['names', plain('names-check')],
  ['shows', page('shows-check')],
  ['smear', page('smear-check'), { QUICK: '1' }],
  ['percent', page('percent-check')],
  ['center', page('center-check'), { ONLY: '^(home|trends|typing|friends)$' }],
  ['line', page('line-check'), { SIZES: '1440x900' }],
  ['training', page('training-check')],
  ['notes', plain('note-check')],
  ['muscles', plain('muscle-check')],
  ['twice', plain('dupes')],
  ['css', plain('css-check')]
];
/* keys that must never be in a public repo, in what this version adds */
const SECRET = /AIza[\w-]{30}|sk-ant-[\w-]{20}|gh[pousr]_\w{30}|github_pat_\w{30}|\/me\/[a-f0-9]{32}/;
const problems = (steady) => {
  const found = [], shared = git('diff', '--name-only', steady, '--', ...SHARED);
  if (shared) found.push(`${shared.split('\n').join(', ')}: the server and the database are everyone's. This goes the whole way: THOUGHT="…" node tools/ship.cjs`);
  const said = spawnSync('sh', ['-c', 'ls public/js/*.js public/*.js tools/*.cjs | xargs -P 4 -I {} node --check {}'], { cwd: root, encoding: 'utf8' });
  if (said.status !== 0) found.push(`a file can't be read: ${said.stderr.trim().split('\n').slice(0, 5).join('\n    ')}`);
  if (SECRET.test(git('diff', steady).split('\n').filter((line) => line.startsWith('+')).join('\n'))) found.push('a key or a private link is in this change: take it out (this repo is public)');
  return [...found, ...require('./asked.cjs').problems()];
};
/* Once more because another version went out first (ship.cjs goes round again): both passed all of these by themselves. The same files: nothing runs again
   (2 Jan: a line in the open list cost a whole round). Other files: only whether the two together open, answer, log and count. */
const MEET = ['quick', 'taps', 'core', 'rules', 'twice', 'css']; let before = null;
const quickChecks = async () => {
  const began = Date.now(); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  execFileSync('node', ['tools/css-join.cjs'], { cwd: root });
  const steady = lastPassed(); if (!steady) return ['no version that passed all its checks in the history here (git fetch --deepen=300 origin main)'];
  const wrong = problems(steady), files = fingerprint(); if (wrong.length) return wrong;
  /* a cloud session has Playwright and Chrome; what is missing is fetched once */
  const env = { ...process.env, THREE_DIR: process.env.THREE_DIR || `${TOOLS}/node_modules/three` };
  let own = true; try { execFileSync('node', ['-e', "require('playwright')"], { cwd: root, stdio: 'ignore' }); } catch { own = false; env.NODE_PATH = `${TOOLS}/node_modules`; }
  const missing = [...(own || fs.existsSync(`${TOOLS}/node_modules/playwright`) ? [] : ['playwright']), ...(fs.existsSync(env.THREE_DIR) ? [] : ['three@0.170.0'])];
  if (missing.length) { execFileSync('npm', ['i', '--no-save', '--silent', '--prefix', TOOLS, ...missing], { stdio: 'ignore' }); if (missing.includes('playwright')) execFileSync('npx', ['playwright', 'install', 'chromium'], { cwd: TOOLS, stdio: 'ignore' }); }
  const everyone = filesOf(steady); env.STEADY = path.join(everyone, 'public');
  const run = ([name, [command, ...args], more = {}]) => new Promise((done) => {
    const at = Date.now(), log = path.join(OUT, `${name}.txt`), out = fs.openSync(log, 'w'), child = spawn(command, args, { cwd: root, env: { ...env, ...more }, detached: true, stdio: ['ignore', out, out] });
    const stop = setTimeout(() => { try { process.kill(-child.pid, 'SIGTERM'); } catch { /* gone */ } }, LIMIT);
    child.on('close', (code) => { clearTimeout(stop); fs.closeSync(out); const text = fs.readFileSync(log, 'utf8'), ok = code === 0 && !/check skipped/i.test(text); console.log(`${ok ? 'ok  ' : '... '} ${name} (${Math.round((Date.now() - at) / 1000)} s)`); done(ok ? null : name); });
  });
  const now = !before ? CHECKS : before === files ? [] : CHECKS.filter(([name]) => MEET.includes(name)), queue = [...now], shaky = [];
  await Promise.all([0, 1, 2].map(async () => { while (queue.length) { const bad = await run(queue.shift()); if (bad) shaky.push(bad); } }));
  const failed = []; for (const name of shaky) if (await run(CHECKS.find((one) => one[0] === name))) failed.push(name); /* a busy computer fails once, a broken button twice */
  fs.rmSync(everyone, { recursive: true, force: true });
  if (failed.length) return failed.map((name) => { const text = fs.readFileSync(path.join(OUT, `${name}.txt`), 'utf8').trim().split('\n'), lines = text.filter((line) => /FAIL|rror|wrong|skipped/.test(line)); return `${name} failed: ${(lines.length ? lines : text.slice(-4)).slice(0, 5).join('\n    ').slice(0, 900)}\n    all of it: ${OUT}/${name}.txt`; });
  if (fingerprint() !== files) return ['files changed while the checks ran: run it again'];
  before = files;
  fs.writeFileSync(QUICK, `${JSON.stringify({ files, at: new Date().toISOString(), seconds: Math.round((Date.now() - began) / 1000), ran: CHECKS.map(([name]) => name), steady: git('rev-parse', steady) }, null, 1)}\n`);
  return [];
};
module.exports = { quickChecks };
if (require.main === module) quickChecks().then((wrong) => { console.log(wrong.length ? wrong.map((one) => `FAIL ${one}`).join('\n') : 'The quick checks passed'); process.exit(wrong.length ? 1 : 0); });

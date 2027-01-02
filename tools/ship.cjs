// Puts a finished version live by itself, in one go, so nobody has to sit and watch, merge and start checks over (Marcus, 27 Dec: "If
// you're wasting all our usage, then we are gonna have a worse app anyway"). Commit your version, then in the background:
//   THOUGHT="what else could break, checked how" node tools/ship.cjs + any extra checks
// It merges what went out meanwhile, takes the next free version number, checks (only what both versions touch runs again, tools/kept.cjs),
// commits the mark and pushes to main. If another version was quicker it goes round again, at most five times. It never forces a push and
// never settles a clash in the app itself: then it stops, names the files and leaves the merge open for you. Only the files that every
// version writes (its number, its lines in changes.json and asked.json, the open list, the marks) it puts together by itself.
// A screen that looks different from what is live stops it too, until you have looked at the pictures: then SEEN="393-home 1440-home" with it.
//   node tools/ship.cjs --try       everything but the push
// THE FAST LANE (Marcus, 28 Dec: "I want to just say, hey, get this out there. That should take like 5 minutes, or even 1"):
//   node tools/ship.cjs --fast      the quick checks (a minute), then live on Marcus's devices alone; it waits until it is. Everyone else
//                                   gets it after the full checks at night (night.cjs). How the two stand apart: tools/lanes.cjs.
//   node tools/ship.cjs --back      one step back: the version before this one, under a new number, the same way (--back 915: that one).
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const root = path.join(__dirname, '..'), at = (name) => path.join(root, name), text = (name) => fs.readFileSync(at(name), 'utf8');
const args = process.argv.slice(2), trial = args.includes('--try'), back = args.includes('--back'), fast = args.includes('--fast') || back, extra = args.filter((one) => !/^--/.test(one) && one !== '+');
const git = (...list) => execFileSync('git', list, { cwd: root, encoding: 'utf8', maxBuffer: 1e9, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const maybe = (...list) => { try { return git(...list); } catch { return null; } };
const stop = (why) => { console.log(`NOT SHIPPED: ${why}`); process.exit(1); };
const say = (line) => console.log(`${new Date().toLocaleTimeString('sv-SE', { timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit' })} ${line}`);
const commit = (message) => git('-c', 'user.name=Marcus Okodugha', '-c', 'user.email=marcus.okodugha247@gmail.com', 'commit', '-q', '--no-verify', '-m', message);
const MARKS = ['tools/passed.json', 'public/health.json', 'tools/touches.json', 'tools/quick.json'] /* main's; a new check of yours is measured again by itself */, WRITTEN = ['public/sw.js', 'public/changes.json', 'tools/asked.json', 'public/TODO.md', 'public/styles.css', ...MARKS];
const numberIn = (sw) => Number(/exodia-v(\d+)/.exec(sw)?.[1]);
const listOf = (name, ref) => { const all = JSON.parse(git('show', `${ref}:${name}`)); return name === 'tools/asked.json' ? all.versions : all; };
/* the lines of your own versions: what stands in yours and not, or differently, where the two parted */
const ownKeys = (name, ref, from) => { const mine = listOf(name, ref), was = listOf(name, from); return Object.keys(mine).filter((key) => JSON.stringify(mine[key]) !== JSON.stringify(was[key])).map(Number).sort((a, b) => a - b); };
/* one more version in a file of versions, the rest of the file untouched: newest first in changes.json, last in asked.json */
const put = (name, key, value) => {
  const now = text(name), top = name === 'public/changes.json', space = top ? '  ' : ' ', block = `${space}${top ? '' : ' '}"${key}": ${JSON.stringify(value, null, top ? 2 : 1).split('\n').join(`\n${space}${top ? '' : ' '}`)}`;
  const next = top ? now.replace(/^\{\n/, () => `{\n${block},\n`) : now.replace(/\n \}\n\}\s*$/, () => `,\n${block}\n }\n}\n`);
  if (JSON.stringify((top ? JSON.parse(next) : JSON.parse(next).versions)[key]) !== JSON.stringify(value)) stop(`couldn't add v${key} to ${name}`);
  fs.writeFileSync(at(name), next);
};

const mergeMain = () => {
  if (maybe('merge-base', '--is-ancestor', 'origin/main', 'HEAD') !== null) return;
  if (!maybe('merge-base', 'HEAD', 'origin/main')) { maybe('fetch', '-q', '--deepen=300', 'origin'); if (!maybe('merge-base', 'HEAD', 'origin/main')) stop('git finds nothing in common with main here'); }
  const mine = git('rev-parse', 'HEAD'), from = git('merge-base', 'HEAD', 'origin/main'), live = numberIn(git('show', 'origin/main:public/sw.js')), swOf = (ref) => git('show', `${ref}:public/sw.js`);
  const own = [...new Set(['public/changes.json', 'tools/asked.json'].flatMap((name) => ownKeys(name, mine, from)))].sort((a, b) => a - b), bumped = numberIn(swOf(mine)) !== numberIn(swOf(from));
  const clash = (maybe('merge', '--no-commit', '--no-ff', 'origin/main') === null ? git('diff', '--name-only', '--diff-filter=U').split('\n').filter(Boolean) : []);
  const real = clash.filter((name) => !WRITTEN.includes(name) || (name === 'public/sw.js' && swOf(mine).replace(/^const (CACHE|BUILT) = .*$/gm, '') !== swOf(from).replace(/^const (CACHE|BUILT) = .*$/gm, '')));
  if (real.length) stop(`${real.join(', ')} changed in both versions. Put them together yourself (git status), commit, start this again.`);
  if (clash.includes('public/TODO.md')) { /* both lists, whole */
    const work = fs.mkdtempSync(path.join(os.tmpdir(), 'exodia-ship-')), side = (name, ref) => { const file = path.join(work, name); fs.writeFileSync(file, `${git('show', `${ref}:public/TODO.md`)}\n`); return file; };
    fs.writeFileSync(at('public/TODO.md'), execFileSync('git', ['merge-file', '--union', '-p', side('a', mine), side('b', from), side('c', 'origin/main')], { encoding: 'utf8', maxBuffer: 1e9 })); fs.rmSync(work, { recursive: true, force: true });
  }
  for (const name of MARKS) git('checkout', 'origin/main', '--', name);
  if (bumped) {
    if (clash.includes('public/sw.js')) git('checkout', 'origin/main', '--', 'public/sw.js');
    /* your numbers go on from the one that is live */
    const moves = own.filter((key) => key > numberIn(swOf(from))), old = own.filter((key) => !moves.includes(key)), first = Math.max(live + 1, moves[0] || 0), to = Object.fromEntries(moves.map((key, index) => [key, moves[0] > live ? key : first + index]));
    if (old.length) stop(`v${old.join(', v')} was live already and its line in changes.json or asked.json is changed here: put that together yourself.`);
    for (const name of ['public/changes.json', 'tools/asked.json']) { git('checkout', 'origin/main', '--', name); for (const key of ownKeys(name, mine, from)) put(name, to[key], listOf(name, mine)[key]); }
    const next = Math.max(...Object.values(to), numberIn(swOf(mine)) > live ? numberIn(swOf(mine)) : live + 1);
    fs.writeFileSync(at('public/sw.js'), text('public/sw.js').replace(/exodia-v\d+/, `exodia-v${next}`));
    if (next !== numberIn(swOf(mine))) say(`v${numberIn(swOf(mine))} is now v${next}: look for the old number in what you write to Marcus`);
  }
  spawnSync('node', ['tools/css-join.cjs'], { cwd: root });
  const marks = maybe('grep', '-lE', '^(<<<<<<<|>>>>>>>) ', '--', 'public', 'src', 'tools', 'styles', 'CLAUDE.md'); if (marks) stop(`conflict markers left in ${marks.split('\n').join(', ')}`);
  git('add', '-A', '--', 'public', 'src', 'styles', 'tools', 'CLAUDE.md'); commit(`v${numberIn(text('public/sw.js'))} on top of v${live}`); say(`merged v${live}, which went out first`);
};

/* One step back: the app as it was in an older version, under the next number. One that had passed everything goes to everyone, with its server. */
const stepBack = () => {
  git('fetch', '-q', 'origin', 'main'); if (git('rev-parse', 'HEAD') !== git('rev-parse', 'origin/main')) stop('stand on what is live first: git checkout --detach origin/main');
  const now = numberIn(text('public/sw.js')), found = {}; for (const ref of git('log', '--first-parent', '--format=%h', '-80', 'origin/main', '--', 'public/sw.js').split('\n')) found[numberIn(git('show', `${ref}:public/sw.js`))] ||= ref;
  const which = Number(extra[0]) || Math.max(...Object.keys(found).map(Number).filter((one) => one < now)), last = found[which]; if (!last) stop(`v${which} isn't in the last versions here`);
  /* the last commit that still had it: with its mark */
  const ref = git('log', '--first-parent', '--format=%h', '-80', 'origin/main').split('\n').find((one) => numberIn(git('show', `${one}:public/sw.js`)) === which) || last;
  let whole = true; try { fs.rmSync(require('./lanes.cjs').filesOf(git('rev-parse', ref)), { recursive: true, force: true }); } catch { whole = false; }
  const keep = Object.fromEntries(['public/changes.json', 'public/TODO.md', 'tools/asked.json'].map((name) => [name, text(name)]));
  git('rm', '-rq', '--', 'public', 'styles'); git('checkout', ref, '--', 'public', 'styles', ...(whole ? ['src', 'tools/passed.json'] : []));
  for (const [name, was] of Object.entries(keep)) fs.writeFileSync(at(name), was);
  fs.writeFileSync(at('public/sw.js'), text('public/sw.js').replace(/exodia-v\d+/, `exodia-v${now + 1}`));
  const day = new Date().toLocaleDateString('en-GB', { timeZone: 'Europe/Stockholm', day: 'numeric', month: 'short' });
  put('public/changes.json', now + 1, [`Back to how it was in v${which}, while something in v${now} is put right`]);
  put('tools/asked.json', now + 1, { asked: `The one step back he asked for (28 Dec): v${which} again, ${day}`, also: [] });
  git('add', '-A', '--', 'public', 'styles', 'src', 'tools'); commit(`v${now + 1}: back to v${which}`); say(`v${now + 1} is v${which} again${whole ? ', for everyone' : ", on Marcus's devices"}`);
};
/* until it is really there: what his devices are handed, and what everyone gets */
const waitLive = async (version) => {
  const get = (name) => { try { return execFileSync('curl', ['-s', '-m', '10', `https://exodia.marcusokodugha.workers.dev${name}`], { encoding: 'utf8' }); } catch { return ''; } };
  /* a cloud session can't open the site: there GitHub says how Cloudflare's build went (2 Jan: it waited four minutes for nothing and called it not shipped) */
  const built = () => { try { return execFileSync('gh', ['api', `repos/marcusokodugha/exodia/commits/${git('rev-parse', 'HEAD')}/check-runs`, '--jq', '.check_runs[] | select(.name == "Workers Builds: exodia") | .conclusion // ""'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
  const shut = !get('/sw.js');
  for (const until = Date.now() + 240000; Date.now() < until;) {
    if (shut) { const how = built(); if (how === 'success') return require('./passed.cjs').refused() ? numberIn(git('show', `${JSON.parse(text('tools/quick.json')).steady}:public/sw.js`)) : version; if (how) return 0; await new Promise((done) => setTimeout(done, 8000)); continue; }
    if (numberIn(get('/fast/sw.js')) >= version && get('/fast/files.json').includes(`exodia-v${version}`)) return numberIn(get('/sw.js')); await new Promise((done) => setTimeout(done, 4000)); }
  return 0;
};

(async () => {
  const began = Date.now();
  if (git('status', '--porcelain')) stop('commit your version first (git status)');
  if (back) stepBack();
  if (!fast && (process.env.THOUGHT || '').trim().length < 20) stop('think first (CLAUDE.md, step 4), then THOUGHT="what else could break, checked how" node tools/ship.cjs');
  const name = git('rev-parse', '--abbrev-ref', 'HEAD');
  for (let round = 1; round <= 5; round += 1) {
    git('fetch', '-q', 'origin', 'main'); mergeMain();
    /* the night's checks change nothing in the app: then it stays the very same version, and no phone takes it again */
    if (fast || git('diff', '--name-only', 'origin/main', '--', 'public', 'src')) fs.writeFileSync(at('public/sw.js'), text('public/sw.js').replace(/^(const BUILT = )(['"]).*?\2/m, (_, start, quote) => `${start}${quote}${new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm' }).slice(0, 16).replace(' ', 'T')}${quote}`));
    const version = numberIn(text('public/sw.js')); say(`checking v${version}`);
    if (fast && require('./passed.cjs').refused()) { const wrong = await require('./quick.cjs').quickChecks(); if (wrong.length) { git('checkout', '--', '.'); stop(`v${version}: ${wrong.join('\n  ')}`); } }
    if (!fast && spawnSync('sh', ['tools/check.sh', '+', ...extra], { cwd: root, stdio: 'inherit' }).status !== 0) { git('checkout', '--', '.'); stop(`v${version} failed a check, see above. Put it right, commit, start this again: what passed isn't run again.`); }
    const { wrong } = require('./lanes.cjs').lanes(); if (wrong) stop(`v${version} has ${wrong}`);
    const differ = fast ? [] : (require('./passed.cjs').passed().differ || []).filter((one) => !(process.env.SEEN || '').split(/[\s,]+/).includes(one));
    if (differ.length) { git('checkout', '--', '.'); stop(`these screens look different now: ${differ.join(' ')}. Look at the pictures in ${process.env.SCREENS || '/tmp/same-screens'}. Only what Marcus asked for may differ; then the same command with SEEN="${differ.join(' ')}" in front (nothing runs twice).`); }
    git('add', '-A', '--', 'public', 'tools'); if (git('status', '--porcelain')) commit(`v${version}: ${fast ? 'the quick checks, for Marcus first' : 'the check that passed'}`);
    if (trial) return say(`v${version} is ready. Nothing was pushed (--try).`);
    if (maybe('push', '-q', 'origin', 'HEAD:main') !== null) { if (name !== 'HEAD' && name !== 'main') maybe('push', '-q', 'origin', name);
      if (fast) { say(`v${version} is pushed, on its way`); const everyone = await waitLive(version), took = ((Date.now() - began) / 60000).toFixed(1); return everyone ? say(`v${version} is live on Marcus's devices, ${took} minutes after you started. Everyone else has v${everyone}.`) : stop(`v${version} is pushed but not live after 4 minutes: look at the check "Workers Builds: exodia" on ${git('rev-parse', '--short', 'HEAD')}`); }
      return say(`v${version} is pushed. Live when the check "Workers Builds: exodia" on ${git('rev-parse', '--short', 'HEAD')} is green.`); }
    const before = git('rev-parse', 'origin/main'); git('fetch', '-q', 'origin', 'main');
    if (before === git('rev-parse', 'origin/main')) stop('main refused the push, and nothing new is on it: push by hand and read what it says');
    say('another version went out first: once more, only what both touch');
  }
  stop('five versions went out first. Start this again.');
})();

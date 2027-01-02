// The checks of a version, only those its change needs (Marcus, 26 Dec: "we don't want to do useless checks"). One line a check, details
// only for what failed (all of it in /tmp/exodia-check). What passed isn't run again until a line it runs changes, also not after a merge
// with a version that went out first (tools/kept.cjs). Merging, checking and shipping in one go: node tools/ship.cjs
//   node tools/pick.cjs                                      what this change needs, and why (nothing runs)
//   THOUGHT="what else could break, checked how" sh tools/check.sh + dark tick      those, and the ones you thought of after +
//   sh tools/check.sh all                                    the full system check: only when Marcus asks for it
//   sh tools/check.sh taps plus                              only these, while you work; never writes passed.json
// When they pass it writes tools/passed.json with what ran, what didn't and your thought: commit it, or Cloudflare refuses the version.
const { spawn, spawnSync } = require('child_process');
const fs = require('fs'), path = require('path');
const { FILE, fingerprint, passed } = require('./passed.cjs');
const OUT = '/tmp/exodia-check', LIMIT = 420000, LONG = { wrap: 900000, strong: 1300000 }; /* strong plays it eleven ways, three of them as someone who is not Marcus (30 Dec); the Wrap plays to its end, over three minutes, before anything after it can be looked at */
const page = (file) => ['sh', 'tools/with-server.sh', 'node', `tools/${file}.cjs`], plain = (file) => ['node', `tools/${file}.cjs`];
/* [name, what it proves, command, extra settings]; the first group runs three at a time, the second alone: those measure time or draw 3D. PAIR: 3D, but nothing timed, so three at a time; DELICATE: these fail when a third runs beside them (measured 28 Dec), so two */
/* the longest first, so that none is left running alone at the end (measured 28 Dec) */
const LONGEST = ['updates', 'taps', 'flesh', 'leave', 'mind', 'whole', 'away', 'moment', 'guide', 'decide', 'tick', 'beside', 'brief', 'dark', 'same', 'icons'], longestFirst = (list) => { const at = ([name]) => (LONGEST.indexOf(name) + 1 || 99); return [...list].sort((a, b) => at(a) - at(b)); };
const DELICATE = ['flesh', 'spin', 'look', 'air', 'moment'], PAIR = ['graphics', 'inside', 'hover', 'memory', 'look', 'zones', 'tick', 'clear', 'whole', 'flesh', 'guide', 'brief', 'leave', 'cross', 'away', 'tree', 'grab', 'same', 'map', 'air', 'moment', 'colours', 'decide', 'links', 'mind', 'spin'];
const TOGETHER = [
  ['rules', 'the %, PRs, Exodia, recovery, levels and typed lines count as Marcus decided', page('rules-check')],
  ['taps', 'every button on every page answers one finger tap and does what it did', page('taps-check'), { SPEED: '0' }],
  ['clumsy', 'clumsy taps: a note landing mid-number, the app closing mid-note, double taps', plain('clumsy-check')],
  ['even', 'Bold Text on an iPhone never thickens a word; without it nothing is added', page('even-check')],
  ['safari', 'the most used taps in Safari\'s engine', page('safari-check')],
  ['core', 'logging, Quick add, Import, /admin', plain('core-flows')],
  ['plus', '+ on a set: every fast tap counts, nothing leaves the finger', page('plus-check')],
  ['said', 'your old words, tapped: Copy, Edit, Put in box, Do it again; nothing moves, once is once', page('said-check')],
  ['last', 'last time\'s sets in grey: only the next one, a tap on its numbers logs it', page('last-check')],
  ['together', 'Train together: its row, normal and full screen', page('together-check')],
  ['plan', 'Train together: who, when, what; one tap adds a friend, Undo tells nobody', page('plan-check')],
  ['song', 'Aura\'s song comes in the pieces an iPhone asks for', plain('song-check')],
  ['later-sets', 'Train together: later sets of a friend are added once', page('later-sets-check')],
  ['names', 'one lift is one row whatever it was called', plain('names-check')],
  ['turn', 'the phone sideways fills the screen', page('turn-check')],
  ['muscles', 'every lift on the right muscles', plain('muscle-check')],
  ['notes', 'bodyweight in a note is read', plain('note-check')],
  ['files', 'pictures and files in a note, on another device, never a locked note\'s', page('files-check')],
  ['write', 'writing in a note works as in Apple\'s Notes, phone and computer', page('write-check')],
  ['dates', 'a note with a date in it is on that date everywhere, a to-do stays for now', page('dates-check')],
  ['day-note', 'a training day\'s note is written like any other note', page('daynote-check')],
  ['dark', 'the dark page: every icon, word and surface you see in the light is there in the dark', page('dark-check')],
  ['training', 'the box is for training, a note waits for a tap on Mind, three numbers are sets, reps, kg', page('training-check')],
  ['workout-note', 'a note you ask for on a day you trained goes to that workout, and the box says so first', page('workout-note-check')],
  ['ideas', 'a long text of ideas becomes whole notes: every word once, seen before saved, one tap, one Undo', page('ideas-check')],
  ['percent', 'the % beside a set is of your heaviest real single', page('percent-check')],
  ['beside', 'the computer: Trends beside Home, details on the right, × brings Trends back where it stood', page('beside-check')],
  ['shows', 'the mouse shows what a click shows, and every kind of tap says what it is', page('shows-check')],
  ['stay', 'what you read, unfold or write stays where it is when the page is drawn again by itself', page('stay-check')],
  ['line', 'on the computer the box stands right under the head, the day and the globe, also while the head turns', page('line-check')],
  ['center', 'every letter, number and icon stands in the middle of its circle, square or button, measured as drawn', page('center-check')],
  ['icons', 'every icon on every page says what it does: resting the mouse, holding a finger', page('icons-check')],
  ['css', 'the stylesheets: every bracket closed, every setting in one place', plain('css-check')],
  ['twice', 'no name defined twice', plain('dupes')],
  ['updates', 'an older version takes this one, and shows it only out of sight', plain('update-check')]
];
const ALONE = [
  ['speed', 'no tap 0.05 s slower than in v780', page('taps-check'), { SWEEP: '0' }],
  ['lag', 'a 3-year log at phone speed', page('lag-check')],
  ['anatomy', 'the anatomy\'s controls as Marcus signed them off', page('anatomy-check')],
  ['open', 'the brain on Home when Exodia opens: never an empty card, never turning back, also after the graphics were taken away', page('open-check')],
  ['graphics', 'the phone takes the graphics away', page('graphics-check')],
  ['letgo', 'the body let go carefully stands still until a flick', page('letgo-check')],
  ['spin', 'the brain and the whole body in the mind turn all the way round, never to and fro', page('spin-check')],
  ['tons', 'what was lifted but never logged counts in tonnes only, once, and goes with its letter', page('tons-check')],
  ['metal', 'Elite is metal from the first frame to the last, never flat yellow while something moves', page('metal-check')],
  ['colours', 'every muscle on the body has the colour its list says, the list stands still, no reload in sight', page('colours-check')],
  ['still', 'the quick way to draw the body looks the same to the pixel', page('still-check')],
  ['inside', 'inside the brain a tap on a part picks it', page('inside-check')],
  ['hover', 'the brain with a mouse: parts unfold, you fly there', page('hover-check')],
  ['clear', 'Mind: the part you are at is outlined, nothing is said twice, no icon lies on another, every icon says what it does', page('clear-check')],
  ['memory', 'an old picture comes back in Mind, never a locked one', page('memory-check')],
  ['look', 'inside the brain a swipe looks around, hold and push walks, Memories is seen and tapped', page('look-check')],
  ['travel', 'a linked note: you go along the line from wherever you tap it, outside, inside and from a page; a tap on the way is never late', page('travel-check')],
  ['links', 'only notes about the same thing are linked, never just the same category, project or person', page('links-check')],
  ['air', 'reading in Mind: nothing dark behind the words, whole notes in a zone, more of a note the closer you come', page('air-check')],
  ['whole', 'inside the brain a swipe shows every part whole, the words stand still', page('whole-check')],
  ['zones', 'the brain: every kind of note in one direction, Projects straight ahead, one button back there', page('zones-check')],
  ['flesh', 'Anatomy and CNS go on and off by themselves in the whole body in the mind, no nerve runs outside the leg', page('flesh-check')],
  ['guide', 'the guide in the mind says what the app has, empty zones are dim with nothing made up in them', page('guide-check')],
  ['bright', 'the brain is never duller than the look Marcus chose', page('bright-check')],
  ['mind', 'notes live in the brain, written one way everywhere, the place suggested and yours', page('mind-check')],
  ['smear', 'body and brain are never drawn less sharp, also on a phone that lags, and nothing is cut off or smeared', page('smear-check')],
  ['wrapfriends', 'your friends\' Wrapped at the end of yours: only what they share, nobody ranked', page('wrap-friends-check')],
  ['area', 'the area you train in: only a yes sends it, only friends get it, never an address', page('area-check')],
  ['wrap', 'the Wrap: your year, counted as the calendar counts it, never a locked note, Marcus only', page('wrap-check')],
  ['share', 'the Wrap as a video to post: whole, with sound, no friend, note, place or name in it, nothing sent', page('share-check')],
  ['brief', 'the brief: one icon, through the real places with your own things, stops where you tap, never a locked note', page('brief-check')],
  ['wrapcontrols', 'the Wrapped\'s controls: taps, holding, pausing, leaving and going on, the chapters by hand, keys and mouse', page('wrap-controls-check')],
  ['wrapleave', 'every way out of the Wrapped stops all of it: Back, another page, Escape, the cross, a click beside it', page('wrap-leave-check')],
  ['wrapcolours', 'the body in the Wrapped: every muscle in a real level from the start, only ever up, at the end the anatomy page\'s own', page('wrap-colours-check')],
  ['strong', 'his own song in the Wrap: PRs on its bars, its drop on the first level up, the Wrap\'s song before and after', page('strong-check')],
  ['music', 'the sand hears the song, Spotify in one tap each, nothing moves, your own songs stay on the device', page('music-check')],
  ['smoke', 'the smoke into Mind and out is really drawn, from every page, also after the graphics were taken away', page('smoke-check')],
  ['boxup', 'the box comes up by a swipe wherever it is out of sight, stays, goes, and Home in it goes home', page('box-up-check')],
  ['cross', 'the way out of Mind is always there and works; orange only for what is on', page('cross-check')],
  ['keyboard', 'the box stands on the iPhone\'s keyboard while you type in it', page('keyboard-check')],
  ['leave', 'out of Mind by any way: nothing of it stays, the page stands where it was', page('leave-check')],
  ['away', 'a whole note is deleted from any of its lines and comes back whole', page('away-check')],
  ['tree', 'a tree in a picture becomes branches under its note, nothing of yours is lost', page('tree-check')],
  ['decide', 'a decision tree you use: his old note becomes the tree, a decision is typed, dragged and moves on when answered', page('decide-check')],
  ['grab', 'the one line to drag for more or less text: follows the finger, stays where you left it', page('grab-check')],
  ['same', 'what looks the same is the same: every piece of the notes in Mind, outside and inside the brain; the dots; the Mind card under the mouse', page('same-check')],
  ['graph', 'a finger or the mouse along a lift\'s graph reads each day, dots on both lines, nothing moves', page('graph-check')],
  ['next', 'the kg a muscle needs of each lift really take it to the next level, and a tap on a lift opens its trend', page('next-check')],
  ['news', 'the wide Exodia 2.0 pill opens the latest changes, and nothing beside it moves', page('news-check')],
  ['missed', 'a box you missed flies into Notifications, waits there once and comes back with a tap', page('missed-check')],
  ['moment', 'a level-up or PR opens your anatomy and stays until you tap Done, on the phone and the computer', page('moment-check')],
  ['steps', 'a bigger to-do stands on top with its steps under it, once, on the phone and the computer', page('steps-check')],
  ['projects', 'a name your notes share is a project with them under it, Songs with every song, closed, moved and renamed by hand', page('projects-check')],
  ['login', 'logging in with Google or an email and a code: a name opens nobody\'s log, who is in stays in, nothing moves', page('login-check')],
  ['tick', 'every to-do has the one checkbox: same look, same tap, nothing moves', page('tick-check')],
  ['timeline', 'the one timeline: closed until you tap it, the same day in the log, Mind and on the Earth, and it scrolls evenly', page('timeline-check')],
  ['find', 'find anything from the box: "/" anywhere, misspelled, opens where it lives, never a note by it', page('find-check')],
  ['read', 'read in the middle, a new note flies, hover shows what a click shows, boxes and calendar under the timeline, the box on the map', page('read-check')],
  ['map', 'the map: words beside the globe on the computer, a trip with its sun, everything with a place on it, always a way back', page('map-check')],
  ['hand', 'turning by hand glides', page('hand-check')]
];
module.exports = { TOGETHER, ALONE };
if (require.main !== module) return; /* only the list was asked for */
fs.mkdirSync(OUT, { recursive: true });
/* one at a time: two runs side by side slow each other down until both fail */
const LOCK = path.join(OUT, 'running'); try { const pid = Number(fs.readFileSync(LOCK, 'utf8')); process.kill(pid, 0); if (/check\.cjs/.test(fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8'))) { console.log('The checks are already running here: wait for them.'); process.exit(1); } } catch { /* nobody */ }
fs.writeFileSync(LOCK, String(process.pid)); process.on('exit', () => fs.rmSync(LOCK, { force: true }));
const { pick, say, lastPassed, ownPassed } = require('./pick.cjs'), { snapshot, script, passedNow, forget, holding } = require('./kept.cjs');
const args = process.argv.slice(2), full = args[0] === 'all', plus = args.indexOf('+'), wanted = full || plus === 0 ? [] : args, extra = plus === 0 ? args.slice(1) : [], known = [...TOGETHER, ...ALONE].map(([name]) => name);
for (const name of [...wanted, ...extra].filter((one) => one !== 'screens')) if (!known.includes(name)) { console.log(`No check called ${name}. There are: ${known.join(' ')}`); process.exit(1); }
/* the list pick.cjs looks in must know what nearly every check runs: from 26 to 27 Dec it had forgotten most, and the versions of that day ran too few checks */
{ const { read, linesOf } = require('./touches.cjs'), seen = new Set(linesOf(read(), 'js/14-render.js').flat().map((one) => one.split(':')[0])); if (!full && !wanted.length && seen.size < known.length * 0.6) { console.log(`tools/touches.json only knows ${seen.size} of ${known.length} checks: take the one on main (git checkout origin/main -- tools/touches.json). If that is the same one: node tools/touches.cjs`); process.exit(1); } }
const files = fingerprint(), thought = (process.env.THOUGHT || '').trim();
/* which checks: all, the ones named, or the ones the change needs */
const base = full || wanted.length ? null : lastPassed(), found = base && pick(base);
if (found) { say(found); console.log(''); }
if (found && thought.length < 20) { console.log('One round of thinking first (Marcus, 26 Dec): what else could this break that the list misses? Then:\n  THOUGHT="what else could break, checked how" sh tools/check.sh + any other checks'); process.exit(1); }
const partial = Boolean(found), needs = new Set(found ? [...found.names.filter((name) => name === 'screens' || known.includes(name)), ...extra] /* one that is gone since the measuring has nothing left to look at */ : wanted.length ? wanted : [...known, 'screens']);
/* Marcus can say that a version goes out before every check is done (30 Dec: "Put it out for everybody … Just get it out there"). Only with his own words in
   LETGO, and the checks in LEFT stand in the mark as not finished, never as passed: they still have to run */
const letgo = (process.env.LETGO || '').trim(), unfinished = letgo ? (process.env.LEFT || '').split(/[\s,]+/).filter((name) => needs.delete(name)) : [];
const pages = extra.includes('taps') ? null : found?.pages, shots = extra.includes('screens') ? null : found?.screens;
/* what still stands: passed on these files, or on older ones and nothing it runs has changed since. A full check only counts these files. */
const everyCheck = [...TOGETHER, ...ALONE], SCREENS = ['screens', '', ['node', 'tools/same-screens.cjs']], tree = snapshot(), done = { ok: {} }, kept = {};
const still = holding({ checks: [...everyCheck, SCREENS], needs: partial ? needs : new Set([...needs].filter((name) => name !== 'screens')), pages: { taps: pages, screens: shots }, found, pick: partial ? pick : () => null, refs: partial ? ownPassed() : [] });
for (const [name, one] of Object.entries(still.held)) if (one.exact || partial) { done.ok[name] = one.said || 'passed'; kept[name] = one; }
const tapsLeft = (partial && still.pages.taps) || pages, shotsLeft = (partial && still.pages.screens) || shots;
const clock = (at) => new Date(at).toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
/* taps a little slower than in v780, too little to stop a version: one line on the open list, written anew each time (Marcus, 27 Dec) */
const slowerTaps = (text) => {
  const file = path.join(__dirname, '../public/TODO.md'), head = '- **Taps a little slower than in v780**', list = [...text.matchAll(/^SLOWER (.+)$/gm)].map((one) => one[1]);
  const rest = fs.readFileSync(file, 'utf8').split('\n').filter((line) => !line.startsWith(head)), at = rest.indexOf('## To do (Claude)');
  if (list.length && at >= 0) rest.splice(at + 2, 0, `${head} (measured by itself, stops a version from 50 ms): ${list.join(', ')}.`);
  fs.writeFileSync(file, rest.join('\n')); if (list.length) console.log(`     a little slower than in v780, on the open list: ${list.join(', ')}`);
};
const failed = [], shaky = [], started = Date.now();
const run = (check, last = false) => new Promise((finish) => {
  const [name, proves, [command, ...args], settings = {}] = check, by = script(check);
  if (done.ok[name]) { if (kept[name]) console.log(`ok   ${name} (passed ${clock(kept[name].at)}, ${kept[name].exact ? 'on these files' : 'nothing it runs has changed since'})`); return finish(); }
  const at = Date.now(), log = path.join(OUT, `${name}.txt`), out = fs.createWriteStream(log);
  const child = spawn(command, args, { cwd: path.join(__dirname, '..'), env: { ...process.env, ...settings, ...(base ? { SINCE: base } : {}) /* strong: all its ways only when the songs changed */, ...(name === 'taps' && tapsLeft ? { PAGES: tapsLeft.join(';') } : {}) }, detached: true });
  child.stdout.pipe(out, { end: false }); child.stderr.pipe(out, { end: false });
  const stop = setTimeout(() => { out.write('\nFAIL took too long\n'); try { process.kill(-child.pid, 'SIGTERM'); } catch { /* gone */ } }, LONG[name] || LIMIT);
  child.on('close', (code) => {
    clearTimeout(stop);
    out.end(() => {
      const text = fs.readFileSync(log, 'utf8'), skipped = /check skipped/i.test(text), ok = code === 0 && !skipped, seconds = Math.round((Date.now() - at) / 1000);
      if (ok) { done.ok[name] = text.trim().split('\n').at(-1).slice(0, 200); if (!process.env.ONLY && !process.env.PAGES) passedNow(name, { tree, files, by, said: done.ok[name], pages: name === 'taps' ? pages : null }); if (name === 'speed') slowerTaps(text); console.log(`ok   ${name}: ${proves} (${seconds} s)`); return finish(); }
      if (!last) { shaky.push(name); console.log(`...  ${name}: failed, tried once more on its own at the end`); return finish(); }
      failed.push(name); forget(name);
      const lines = text.split('\n').filter((line) => /FAIL|too slow|rror|skipped/.test(line)), shown = (lines.length ? lines : text.trim().split('\n').slice(-6)).slice(0, 8).map((line) => `       ${line.trim().slice(0, 260)}`);
      console.log(`FAIL ${name}: ${proves} (${seconds} s)\n${shown.join('\n')}${lines.length > 8 ? `\n       and ${lines.length - 8} more` : ''}\n       all of it: ${log}`);
      finish();
    });
  });
});
(async () => {
  const chosen = (list) => list.filter(([name]) => needs.has(name)), first = longestFirst(chosen(TOGETHER));
  let next = 0; await Promise.all([0, 1, 2].map(async () => { while (next < first.length) await run(first[next++]); }));
  const two = longestFirst(chosen(ALONE).filter(([name]) => PAIR.includes(name))); const side = async (list, lanes) => { let after = 0; await Promise.all(Array.from({ length: lanes }, async () => { while (after < list.length) await run(list[after++]); })); };
  await side(two.filter(([name]) => !DELICATE.includes(name)), 3); await side(two.filter(([name]) => DELICATE.includes(name)), 2);
  for (const one of chosen(ALONE)) if (!PAIR.includes(one[0])) await run(one);
  for (const one of [...TOGETHER, ...ALONE].filter(([name]) => shaky.includes(name))) await run(one, true); /* a busy computer fails once, a broken button twice */
  const minutes = ((Date.now() - started) / 60000).toFixed(1);
  if (failed.length) { console.log(`\n${failed.length} failed (${minutes} min): ${failed.join(', ')}. Fix, then: sh tools/check.sh ${failed.join(' ')}`); process.exit(1); }
  if (fingerprint() !== files) { console.log('\nFiles changed while the checks ran: run them again.'); process.exit(1); }
  const left = [...(partial ? needs : known)].filter((name) => name !== 'screens' && !done.ok[name]), ran = known.filter((name) => done.ok[name] && needs.has(name));
  if (wanted.length || left.length) { console.log(`\nPassed (${minutes} min). Before it can go live: THOUGHT="…" sh tools/check.sh`); return; }
  let differ = needs.has('screens') && kept.screens ? (kept.screens.said || '').split(' ').filter(Boolean) : []; /* the screens that look different: ship.cjs wants them looked at */
  if (needs.has('screens') && kept.screens) console.log(`ok   screens (drawn ${clock(kept.screens.at)}, nothing they show has changed since)${differ.length ? `. Different then: ${differ.join(' ')}` : ''}`);
  else if (needs.has('screens')) {
    const seen = spawnSync('node', ['tools/same-screens.cjs', base || lastPassed() || 'HEAD', process.env.SCREENS || '/tmp/same-screens'], { cwd: path.join(__dirname, '..'), encoding: 'utf8', env: { ...process.env, ...(shotsLeft ? { PARTS: shotsLeft.join(';') } : {}) } });
    if (seen.status !== 0) { console.log(`FAIL screens: ${seen.stderr.slice(-300)}`); process.exit(1); }
    console.log(seen.stdout.split('\n').filter((line) => line && !line.startsWith('SAME')).join('\n')); differ = [...seen.stdout.matchAll(/^DIFF (\S+?):/gm)].map((one) => one[1]); passedNow('screens', { tree, files, by: script(SCREENS), said: differ.join(' '), pages: shots });
  }
  const old = ran.filter((name) => kept[name] && !kept[name].exact), fresh = ran.filter((name) => !old.includes(name));
  const mark = { files, at: new Date().toISOString(), full: !partial, ran: fresh.map((name) => (name === 'taps' && pages ? `taps (${pages.length} pages)` : name)), ...(old.length ? { kept: old } : {}), ...(differ.length ? { differ } : {}), skipped: known.filter((name) => !ran.includes(name)), ...(unfinished.length ? { unfinished, letgo } : {}), ...(partial ? { since: base, thought } : {}) };
  if (!(passed().files === files && passed().full)) fs.writeFileSync(FILE, `${JSON.stringify(mark, null, 1)}\n`);
  spawnSync('node', ['tools/health.cjs'], { cwd: path.join(__dirname, '..'), env: { ...process.env, CORE: (/All (\d+)/.exec(done.ok.core) || [])[1] || '', LAG: fresh.includes('lag') ? done.ok.lag : '' } }); /* the Health card in Admin */
  if (full) { console.log('Measuring anew which check runs which line…'); spawnSync('node', ['tools/touches.cjs'], { cwd: path.join(__dirname, '..'), stdio: 'inherit' }); }
  else if (found?.unmeasured.length && !letgo) spawnSync('node', ['tools/touches.cjs', ...found.unmeasured], { cwd: path.join(__dirname, '..'), stdio: 'inherit' }); /* a new check: which lines it runs */
  if (unfinished.length) console.log(`\nNOT FINISHED, let go by Marcus: ${unfinished.join(', ')}`);
  console.log(`\n${partial ? `${ran.length} of ${known.length} checks passed, the ones this change needs${old.length ? ` (${old.length} of them earlier, nothing they run has changed since)` : ''}` : `All ${known.length} checks passed`} (${((Date.now() - started) / 60000).toFixed(1)} min). Commit tools/passed.json and public/health.json${full || found?.unmeasured.length ? ' and tools/touches.json' : ''} with the version.`);
})();

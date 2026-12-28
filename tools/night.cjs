// What went out to Marcus's devices since the last version that passed everything, for the checks at night (28 Dec: "a test can run later
// at night … and then fix it"). Nothing: it says so, and there is nothing to do.
//   node tools/night.cjs            what waits, and what his words for it were
// Then: THOUGHT="…" node tools/ship.cjs    all the checks that need to run over the whole day at once; passed, everyone gets it.
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1e9 }).trim();
if (!require('./passed.cjs').refused()) { console.log('NOTHING WAITS: everyone has the newest version, and it passed all its checks.'); process.exit(0); }
const steady = require('./pick.cjs').lastPassed(), number = (text) => Number(/exodia-v(\d+)/.exec(text)?.[1]), from = number(git('show', `${steady}:public/sw.js`)), to = number(fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8'));
const { versions } = JSON.parse(fs.readFileSync(path.join(__dirname, 'asked.json'), 'utf8'));
console.log(`WAITING: v${from + 1} to v${to}. Everyone has v${from}.`);
for (let one = from + 1; one <= to; one += 1) if (versions[one]) console.log(`v${one}: ${versions[one].asked}${versions[one].also.length ? `\n  also: ${versions[one].also.map((more) => more.what).join('; ')}` : ''}`);
console.log(`Only what these asked for may look different.`);

// Out to everyone now, on Marcus's own words, without the whole check (30 Dec: "Put it out for everybody. Just do it"). Commit your version, then:
//   LETGO="Marcus, 30 Dec: his words" THOUGHT="what else could break, and how you looked" node tools/now.cjs + wrap      (behind the + : checks that know your change)
// It runs the checks below that your change needs and ships; every other one it needs stands in tools/passed.json as unfinished, never as passed.
// Never without his words. The way back: node tools/ship.cjs --back 1107 (the number of the version before).
const { spawnSync } = require('child_process');
const KEEP = ['core', 'rules', 'plus', 'names', 'percent', 'training', 'clumsy', 'shows', 'css', 'twice', 'notes', 'missed']; /* logging, saving, no training lost: two or three minutes */
if ((process.env.LETGO || '').trim().length < 20) { console.log('Only with his own words: LETGO="Marcus, date: …"'); process.exit(1); }
const { pick, lastPassed } = require('./pick.cjs'), more = process.argv.slice(2).filter((one) => one !== '+'), run = new Set([...KEEP, ...more]);
const left = [...pick(lastPassed()).names].filter((name) => !run.has(name));
console.log(`Not run: ${left.join(' ')}`);
process.exit(spawnSync('node', ['tools/ship.cjs', '+', ...more], { stdio: 'inherit', env: { ...process.env, LEFT: left.join(' ') } }).status);

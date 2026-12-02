// Bodyweight said in a note, checked without a browser (1 Dec: "deadlift 250 bw 99" logged "deadlift 25 0").
// Run: node tools/note-check.cjs. Exits 1 on any problem. tools/check.sh runs it.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../public/js/15-logging.js'), 'utf8');
const block = src.slice(src.indexOf('// <bodyweight>'), src.indexOf('// </bodyweight>'));
const bodyweightIn = new Function(`${block}; return bodyweightIn;`)();
// [what's typed, bodyweight it saves (or null), what's left to log]
const CASES = [
  ['deadlift 250 bw 99', 99, 'deadlift 250'], ['Deadlift 250 1 bw 99', 99, 'Deadlift 250 1'], ['deadlift 250 1, bw 99', 99, 'deadlift 250 1'],
  ['bench 100x5 bw 98.5', 98.5, 'bench 100x5'], ['PR 240 kg and bw 93', 93, 'PR 240 kg'], ['bw 93', 93, ''], ['vikt 91', 91, ''],
  ['yesterday bw 99', 99, 'yesterday'], ['Yesterday, log 99 kg body weight', 99, 'Yesterday'], ['12 jun bw 88', 88, '12 jun'],
  ['93 kg bw', 93, ''], ['my bodyweight 97', 97, ''], ['deadlift 240 1, bodyweight 92.5 kg', 92.5, 'deadlift 240 1'],
  ['incline dumbbell press 34 for 8 and my body weight is 94', 94, 'incline dumbbell press 34 for 8'], ['I weigh 95', 95, ''], ['squat 180 5, bodyweight was 96', 96, 'squat 180 5'],
  ['knäböj 3x5 vikt 100', null, ''], ['rodd 3x10, vikt 60', null, ''], ['marklyft, vikt 180 5 reps', null, ''], ['bw 40 pushups', null, ''], ['min vikt 91', 91, ''], ['kroppsvikt 92', 92, ''], ['bw 93 yesterday', 93, 'yesterday'],
  ['dips bw 12', null, ''], ['squat bw 40', null, ''], ['sit ups bw 50', null, ''], ['pull ups bw 10', null, ''], ['bench 100 5', null, ''],
];
const problems = [];
for (const [text, kg, rest] of CASES) {
  const found = bodyweightIn(text);
  if ((found?.kg ?? null) !== kg) problems.push(`"${text}": bodyweight ${found?.kg ?? 'none'}, should be ${kg ?? 'none'}`);
  else if (found && found.rest !== rest) problems.push(`"${text}": leaves "${found.rest}" to log, should leave "${rest}"`);
}
if (problems.length) { console.log(`Note check: ${problems.length} problem(s)\n  ${problems.join('\n  ')}`); process.exit(1); }
console.log(`Note check passed: ${CASES.length} ways of saying bodyweight.`);

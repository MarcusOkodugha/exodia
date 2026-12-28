// What Marcus wrote for Exodia in his own notes, for the open list (28 Dec: "when I put something in a project in Exodia, you should also
// add what I said there to this to-do list that you have in GitHub"). It only reads; `wishes` in src/worker.js says which notes.
//   node tools/wishes.cjs                 the ones that are new, or whose words changed since they were put on the list
//   node tools/wishes.cjs --seen id id    those are on the list now (or were already): they don't come again
// This repo is public: only the wish itself goes in public/TODO.md, in plain words, without names, places or anything private. A wish on
// the list is not a go to build it. The key and what was seen are outside the repo, in the project's private folder.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), { createHash } = require('crypto');
const folder = process.env.WISHES || '/mnt/project-files/private/wishes', site = process.env.SITE || 'https://exodia.marcusokodugha.workers.dev';
const read = (name) => { try { return fs.readFileSync(path.join(folder, name), 'utf8').trim(); } catch { return ''; } };
const key = read('key'), seen = JSON.parse(read('seen.json') || '{}');
if (!key) { console.log('NO KEY: the private folder is not here, so the wishes stay where they are.'); process.exit(1); }
/* the key goes in by a file handle, never on the command line */
const answer = execFileSync('curl', ['-sS', '-m', '20', '-H', '@-', `${site}/api/wishes`], { input: `x-exodia-wishes: ${key}\n`, encoding: 'utf8' });
let all; try { all = JSON.parse(answer).wishes; } catch { /* said below */ }
if (!Array.isArray(all)) { console.log(`NOT READ: ${answer.slice(0, 200)}`); process.exit(1); }
const print = (one) => createHash('sha256').update(JSON.stringify([one.text, one.lines])).digest('hex').slice(0, 16);
if (process.argv[2] === '--seen') {
  const ids = process.argv.slice(3), now = all.filter((one) => ids.includes(one.id));
  for (const one of now) seen[one.id] = print(one);
  fs.writeFileSync(path.join(folder, 'seen.json'), `${JSON.stringify(seen, null, 1)}\n`);
  console.log(`${now.length} kept as seen.`);
} else {
  const fresh = all.filter((one) => !one.done && seen[one.id] !== print(one));
  if (!fresh.length) console.log('NO NEW WISHES.');
  for (const one of fresh) console.log(`${seen[one.id] ? 'CHANGED' : 'NEW'} ${one.id} ${new Date(one.at).toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm' })}${one.under ? ` (under ${one.under})` : ''}\n  ${[one.text, ...one.lines].join('\n  ')}`);
}

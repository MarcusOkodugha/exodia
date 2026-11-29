// Every file in public/js shares one scope: a name defined at the top level of two files breaks the app on load.
// Lists top-level const/let/function names that appear in more than one file (or twice in one).
const fs = require('fs'); const path = require('path');
const dir = path.join(__dirname, '../public/js'); const seen = new Map(); let bad = 0;
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort()) {
  for (const [, name] of fs.readFileSync(path.join(dir, file), 'utf8').matchAll(/^(?:const|let|var|function|async function|class)\s+([A-Za-z_$][\w$]*)/gm)) {
    if (seen.has(name)) { console.log(`Defined twice: ${name} (${seen.get(name)} and ${file})`); bad = 1; } else seen.set(name, file);
  }
}
if (bad) process.exit(1); console.log('No name defined twice');

// What a piece is used by, so you know what a change to it can break.
// Use: node tools/used.cjs noteTick .toast     where each is made, used and styled
//      node tools/used.cjs --list              writes "What a change can break" under Shared pieces in public/TODO.md again
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../public'), list = (folder, end) => fs.readdirSync(path.join(root, folder)).filter((file) => file.endsWith(end)).sort().map((file) => [path.join(folder, file), fs.readFileSync(path.join(root, folder, file), 'utf8')]);
const code = [...list('js', '.js').filter(([file]) => !file.endsWith('notes-words.js')), ...list('', '.js')], styles = [...list('', '.css').filter(([file]) => file !== 'styles.css'), ...list('../styles', '.css').map(([file, text]) => [file.replace('../', ''), text])];
const short = (file) => path.basename(file).replace(/^(\d+\w?)-.*/, '$1').replace(/\.(js|css)$/, '');
const used = (name) => {
  const word = name.replace(/^\./, ''), css = name[0] === '.', whole = new RegExp(`(?<![\\w$-])${word}(?![\\w$-])`);
  const made = css ? [] : code.filter(([, text]) => new RegExp(`^(const|let|function|async function) ${word}\\b`, 'm').test(text)).map(([file]) => short(file));
  return { made, by: code.filter(([, text]) => whole.test(text)).map(([file]) => short(file)).filter((file) => !made.includes(file)), styled: css ? styles.filter(([, text]) => new RegExp(`\\.${word}(?![\\w-])`).test(text)).map(([file]) => file) : [] };
};
const asked = process.argv.slice(2);
if (asked[0] === '--list') {
  const file = path.join(root, 'TODO.md'), text = fs.readFileSync(file, 'utf8'), from = text.indexOf('## Shared pieces'), to = text.indexOf('\n## ', from + 5), part = text.slice(from, to), old = part.indexOf('### What a change can break');
  const pieces = old < 0 ? part : part.slice(0, old), rows = new Map();
  for (const [, name] of pieces.matchAll(/`(\.?[A-Za-z]\w+)`/g)) { const { made, by, styled } = used(name); if (!made.length && !styled.length) continue; if (by.length) rows.set(name, by.length > 7 ? 'everywhere' : by.join(' ')); }
  const groups = new Map(); for (const [name, by] of rows) groups.set(by, [...(groups.get(by) || []), name]);
  const all = [...groups].sort((one, two) => (one[0] === 'everywhere' ? -1 : two[0] === 'everywhere' ? 1 : one[0].localeCompare(two[0])));
  const block = `### What a change can break\nWhich files use a piece besides the one that makes it. Written by \`node tools/used.cjs --list\`; one piece, with its stylesheet: \`node tools/used.cjs noteTick .toast\`.\n${all.map(([by, names]) => `${by}: ${names.map((name) => `\`${name}\``).join(' ')}`).join(' · ')}\n`;
  fs.writeFileSync(file, `${text.slice(0, from)}${pieces.trimEnd()}\n\n${block}${text.slice(to)}`); console.log(block);
} else for (const name of asked) { const { made, by, styled } = used(name); console.log(`${name}: ${made.length ? `made in ${made.join(' ')} · ` : ''}used in ${by.join(' ') || 'nothing else'}${styled.length ? ` · styled in ${styled.join(', ')}` : ''}`); }

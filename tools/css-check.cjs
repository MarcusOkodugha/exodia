// The stylesheets stay easy to change (Marcus, 26 Dec: "really clean stuff up"). Three things that went wrong in the old styles.css:
//   1. a } too many: the browser then skips the whole next rule and says nothing (30 Nov to 26 Dec, the title strip's rules).
//   2. the same setting for the same selector in two places: the later one wins, so changing the first does nothing.
//   3. public/styles.css changed by hand: it is made of the files in styles/ (tools/css-join.cjs).
// Use: node tools/css-check.cjs
const fs = require('fs'), path = require('path');
const { ORDER, joined } = require('./css-join.cjs');
const root = path.join(__dirname, '..'), own = ORDER.map((name) => `styles/${name}.css`);
let bad = 0; const fail = (what) => { bad += 1; console.log(`FAIL ${what}`); };
for (const file of fs.readdirSync(path.join(root, 'styles'))) if (!own.includes(`styles/${file}`)) fail(`styles/${file} is not in ORDER in tools/css-join.cjs, so the app never gets it`);
if (ORDER.at(-1) !== 'last') fail('styles/last.css must come last');
if (fs.readFileSync(path.join(root, 'public/styles.css'), 'utf8') !== joined()) fail('public/styles.css is not what styles/ says: change it in styles/, then node tools/css-join.cjs');
const seen = new Map();
for (const file of [...own, ...fs.readdirSync(path.join(root, 'public')).filter((name) => name.endsWith('.css') && name !== 'styles.css').map((name) => `public/${name}`)]) {
  const css = fs.readFileSync(path.join(root, file), 'utf8').replace(/\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, (words) => (words[0] === '/' ? words.replace(/[^\n]/g, ' ') : words.replace(/[{};]/g, '_')));
  const open = []; let start = 0, line = 1;
  for (let at = 0; at < css.length; at += 1) {
    if (css[at] === '\n') line += 1;
    else if (css[at] === ';') start = at + 1;
    else if (css[at] === '{') { open.push({ name: css.slice(start, at).trim().replace(/\s+/g, ' '), from: at + 1, line }); start = at + 1; }
    else if (css[at] === '}') {
      const rule = open.pop(); start = at + 1;
      if (!rule) { fail(`${file}:${line} a } too many: the browser skips the rule after it`); break; }
      if (!file.startsWith('styles/') || rule.name.startsWith('@') || open.some((one) => /^@(-webkit-)?keyframes/.test(one.name))) continue;
      const screen = open.map((one) => one.name).join(' '), mine = new Set();
      for (const setting of css.slice(rule.from, at).split(';')) {
        const name = setting.slice(0, setting.indexOf(':')).trim(); if (!name || mine.has(name)) continue; /* twice in one rule: a fallback */
        mine.add(name); const key = `${screen}|${rule.name}|${name}`;
        if (seen.has(key)) fail(`${file}:${rule.line} ${rule.name} sets ${name}, and so does ${seen.get(key)}: keep one`); else seen.set(key, `${file}:${rule.line}`);
      }
    }
  }
  if (open.length) fail(`${file}:${open[0].line} "${open[0].name.slice(0, 60)}" is never closed`);
}
if (bad) process.exit(1);
console.log(`ok   css: ${own.length} files, every bracket closed, every setting in one place`);

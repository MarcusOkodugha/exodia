// The styles are written in styles/, one file per feature. The app gets them as one file, public/styles.css: Chrome looks through every
// stylesheet for every element, so fifteen of them made some taps 15 ms and more slower (measured 26 Dec).
// Use: node tools/css-join.cjs           writes public/styles.css (check.sh does it by itself)
//      node tools/css-join.cjs --watch   again at every save, while you work
const fs = require('fs'), path = require('path');
const from = path.join(__dirname, '../styles'), to = path.join(__dirname, '../public/styles.css');
/* the order counts: of two rules that weigh the same the later one wins */
const ORDER = ['base', 'trends', 'exodia', 'strength', 'day', 'shell', 'box', 'calendar', 'onboarding', 'admin', 'settings', 'login', 'friends', 'together', 'body', 'timeline', 'menus', 'last'];
const joined = () => `/* Never change this file: it is made of the files in styles/ by tools/css-join.cjs. */\n\n${ORDER.map((name) => fs.readFileSync(path.join(from, `${name}.css`), 'utf8')).join('\n')}`;
module.exports = { ORDER, joined };
if (require.main === module) {
  const write = () => { const now = joined(); if (!fs.existsSync(to) || fs.readFileSync(to, 'utf8') !== now) fs.writeFileSync(to, now); };
  write();
  if (process.argv.includes('--watch')) { let soon; fs.watch(from, () => { clearTimeout(soon); soon = setTimeout(() => { try { write(); } catch (error) { console.log(error.message); } }, 60); }); console.log('styles/ is watched. Ctrl+C stops it.'); }
}

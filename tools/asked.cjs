// Nothing changes without Marcus knowing (26 Dec: "stuff becoming worse and changed for no reason without my knowledge").
// Every version says in tools/asked.json what he asked for, and what else now works, looks or counts differently because of it.
// Something else needs his own yes, or it is taken out. A version without its line fails the checks and Cloudflare refuses it (seal.cjs).
//   "815": { "asked": "his words, 27 Dec", "also": [] }
//   "816": { "asked": "his words, 27 Dec", "also": [{ "what": "e1RM is shown in whole kg", "yes": "his words, 27 Dec" }] }
// Never make up, stretch or guess his words. The rules in `keep` must stay in CLAUDE.md word for word: on 28 Nov a tidy-up of that
// file threw out "never change how something looks unless Marcus asked for exactly that", and nobody noticed for a month.
const fs = require('fs'), path = require('path');
const FROM = 815; /* versions from here on */
const root = path.join(__dirname, '..');
const problems = () => {
  const out = [], version = Number(/exodia-v(\d+)/.exec(fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8'))?.[1]);
  let list; try { list = JSON.parse(fs.readFileSync(path.join(__dirname, 'asked.json'), 'utf8')); } catch (error) { return [`tools/asked.json can't be read: ${error.message}`]; }
  const guide = fs.readFileSync(path.join(root, 'CLAUDE.md'), 'utf8');
  for (const rule of list.keep || []) if (!guide.includes(rule)) out.push(`CLAUDE.md lost a rule of his: "${rule.slice(0, 90)}…". Put it back.`);
  if (!(list.keep || []).length) out.push('tools/asked.json lost its list of rules to keep.');
  if (!version) out.push('no version number in public/sw.js');
  const words = (text) => typeof text === 'string' && text.trim().length > 11 && /\d/.test(text);
  if (version >= FROM) {
    const one = list.versions?.[version];
    if (!one) out.push(`v${version} doesn't say what Marcus asked for: add it to tools/asked.json (how: top of tools/asked.cjs).`);
    else {
      if (!words(one.asked)) out.push(`v${version}: "asked" must be his words with the date.`);
      if (!Array.isArray(one.also)) out.push(`v${version}: "also" is missing. List everything else that now works, looks or counts differently, or [] when you looked and there is nothing.`);
      else for (const more of one.also) if (!more?.what || !words(more.yes)) out.push(`v${version} also changes "${more?.what || '?'}" without his yes: ask him, or take it out.`);
    }
  }
  return out;
};
module.exports = { problems };
if (require.main === module) { const found = problems(); for (const one of found) console.log(`FAIL ${one}`); if (found.length) process.exit(1); console.log('ok   asked: the version says what Marcus asked for, and nothing else changed without his yes'); }

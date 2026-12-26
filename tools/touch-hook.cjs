// Loaded into a check by tools/touches.cjs (NODE_OPTIONS=--require): writes down which lines of public/ ran, or which styles were used,
// in the pages that check opened. Chrome counts it; the check itself doesn't notice. Never loaded in a normal run.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../public'), out = process.env.TOUCH_OUT;
if (out && /-check\.cjs$|(core-flows|same-screens)\.cjs$/.test(process.argv[1] || '')) {
  const seen = {}, sources = new Map(), open = new Set();
  const source = (name) => { if (!sources.has(name)) { try { sources.set(name, fs.readFileSync(path.join(root, name), 'utf8')); } catch { sources.set(name, null); } } return sources.get(name); };
  const nameOf = (url) => { try { return decodeURIComponent(new URL(url).pathname).replace(/^\//, ''); } catch { return ''; } };
  /* only files that are this version's own: a check may open an old version beside it */
  const lines = (part, name, text, mark) => { const mine = source(name); if (!mine || !text.endsWith(mine)) return; const front = text.length - mine.length, ran = mark(text).subarray(front), /* update-check puts a line of its own in front */ list = (seen[part] ||= {})[name] ||= []; let at = 0; mine.split('\n').forEach((line, index) => { const made = /^(?:const|let)\s+[\w$]+ = (?:async )?(?:\(|[\w$]+ =>)|^(?:async )?function/.test(line) && /=>|function/.test(line); /* making a function isn't running it: then its last letter counts */
    if (made) { if (ran[at + line.replace(/\s*\/\*.*\*\/\s*$/, '').replace(/[;\s]+$/, '').length - 1]) list[index] = 1; } else for (let i = at; i < at + line.length; i += 1) if (ran[i] && line.charCodeAt(i - at) > 32) { list[index] = 1; break; }
     at += line.length + 1; }); };
  const js = (part) => (entry) => lines(part, nameOf(entry.url), entry.source, (text) => { const ran = new Uint8Array(text.length); for (const one of entry.functions) for (const range of one.ranges) ran.fill(range.count ? 1 : 0, range.startOffset, range.endOffset); return ran; });
  const css = (part) => (entry) => lines(part, nameOf(entry.url), entry.text, (text) => { const ran = new Uint8Array(text.length); for (const range of entry.ranges) ran.fill(1, range.start, range.end); return ran; });
  const save = () => fs.writeFileSync(path.join(out, `${process.pid}-${Math.random().toString(36).slice(2)}.json`), JSON.stringify(Object.fromEntries(Object.entries(seen).map(([part, files]) => [part, Object.fromEntries(Object.entries(files).map(([name, list]) => [name, Object.keys(list).map(Number)]))]))));
  const late = (promise) => Promise.race([promise, new Promise((done) => setTimeout(done, 20000))]).catch(() => {});
  const take = async (page) => { if (!open.delete(page)) return; const part = page.context().touchPart || ''; await late(page.coverage.stopJSCoverage().then((list) => list.forEach(js(part)))); await late(page.coverage.stopCSSCoverage().then((list) => list.forEach(css(part)))); };
  const start = async (page) => { if (open.has(page)) return; await page.coverage.startJSCoverage({ resetOnNavigation: false }); await page.coverage.startCSSCoverage({ resetOnNavigation: false }); open.add(page); };
  const takeAll = async (list) => { for (const page of list) await take(page); };
  const wrapPage = (page) => {
    const proto = Object.getPrototypeOf(page); if (proto.touched) return; proto.touched = true;
    const close = proto.close; proto.close = async function (...args) { await take(this); return close.apply(this, args); };
    /* styles are forgotten when the page goes elsewhere */
    for (const name of ['goto', 'reload']) { const go = proto[name]; proto[name] = async function (...args) { if (open.has(this) && this.url() !== 'about:blank') { await take(this); await start(this).catch(() => {}); } return go.apply(this, args); }; }
  };
  const wrapContext = (context) => {
    const proto = Object.getPrototypeOf(context); if (proto.touched) return; proto.touched = true;
    const make = proto.newPage; proto.newPage = async function (...args) { const page = await make.apply(this, args); wrapPage(page); await start(page).catch((error) => console.log(`touch: ${error.message}`)); return page; };
    const close = proto.close; proto.close = async function (...args) { await takeAll(this.pages()); return close.apply(this, args); };
  };
  const { chromium } = require('playwright');
  const launch = chromium.launch.bind(chromium), keep = chromium.launchPersistentContext.bind(chromium);
  chromium.launch = async (...args) => {
    const browser = await launch(...args), proto = Object.getPrototypeOf(browser);
    if (!proto.touched) {
      proto.touched = true;
      const context = proto.newContext; proto.newContext = async function (...more) { const made = await context.apply(this, more); wrapContext(made); return made; };
      const page = proto.newPage; proto.newPage = async function (options) { const made = await this.newContext(options), one = await made.newPage(); one.once('close', () => made.close().catch(() => {})); return one; };
      const close = proto.close; proto.close = async function (...more) { await takeAll([...open]); return close.apply(this, more); };
    }
    return browser;
  };
  chromium.launchPersistentContext = async (...args) => { const context = await keep(...args); wrapContext(context); for (const page of context.pages()) { wrapPage(page); await start(page).catch(() => {}); } return context; };
  const exit = process.exit.bind(process); let leaving = false;
  process.exit = (code) => { if (leaving) return; leaving = true; takeAll([...open]).then(() => { save(); exit(code); }); };
  process.on('beforeExit', () => { if (!leaving) process.exit(process.exitCode); });
}

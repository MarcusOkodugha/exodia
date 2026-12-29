// Marcus's year out of his live log, counted by the app itself (29 Dec: "connect so you can read my live log"): what is logged, the
// accessories, the days from before October, and whether his Wrapped says the same. It only reads (`myLog` in src/worker.js).
//   sh tools/with-server.sh node tools/my-log.cjs          FILE=copy.json reads a copy instead of the live log
// This repo is public: the key is outside it, in the project's private folder, and nothing of the log may ever be written in here.
const fs = require('fs'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const live = () => { const key = fs.readFileSync(process.env.LOG_KEY_FILE || '/mnt/project-files/private/my-log/key', 'utf8').trim(); /* by a file handle, never on the command line */
  const answer = execFileSync('curl', ['-sS', '-m', '20', '-H', '@-', `${process.env.SITE || 'https://exodia.marcusokodugha.workers.dev'}/api/my-log`], { input: `x-exodia-log: ${key}\n`, encoding: 'utf8', maxBuffer: 5e7 });
  let log; try { log = JSON.parse(answer); } catch { log = null; } if (!Array.isArray(log?.sessions)) { console.log(`NOT READ: ${answer.slice(0, 120)}`); process.exit(1); } return log; };
(async () => {
  const { sessions, visits = {}, bests = {}, tons = null } = process.env.FILE ? JSON.parse(fs.readFileSync(process.env.FILE, 'utf8')) : live();
  const browser = await chromium.launch(), context = await browser.newContext({ viewport: { width: 393, height: 852 }, serviceWorkers: 'block', timezoneId: 'Europe/Stockholm' });
  await context.addInitScript((data) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, JSON.stringify({ version: 1, deviceId: 'my-log', name: 'Log', started: true, bests, log: [], sessions, visits, body: { kg: 80, cm: 180, sex: 'male' } }));
  await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
  await context.route('**/api/**', (route) => { const url = route.request().url(); return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/letter/.test(url) ? { letters: tons ? [{ id: 'tons', tons }] : [] } : /features/.test(url) ? { launched: [] } : { admin: true, cursor: 1, sessions: [], meta: null }) }); });
  const page = await context.newPage(); await page.goto(`${process.env.BASE}/#/`); await page.waitForFunction('window.__exodiaBooted'); await page.waitForFunction('view.isAdmin', null, { timeout: 20000 }); await page.waitForTimeout(4500);
  const got = await page.evaluate(() => { const year = todayIso().slice(0, 4), box = document.createElement('div'), wrap = wrapYear(); box.innerHTML = tonsWhy();
    return { last: state.sessions.map(({ date }) => date).sort().at(-1), rows: [...box.querySelectorAll('.sumRow')].map((row) => [row.querySelector('span').firstChild.textContent, row.querySelector('small').textContent, row.querySelector('b').textContent]), all: Math.round(liftedBetween(`${year}-01-01`, todayIso())), wrap: wrap?.from && Math.round(liftedBetween(wrap.from, wrap.to)), days: wrap?.from && wrapDays(wrap).length }; });
  console.log(`Last day in the log: ${got.last}. Weights of the accessories: ${tons ? 'his letter' : 'his own sets'}.`);
  for (const [name, said, kg] of got.rows) console.log(`  ${name}: ${kg}${said ? ` (${said})` : ''}`);
  console.log(`  Wrapped: ${got.wrap ? `${tonnesOf(got.wrap)}, ${got.days} days. ${got.wrap === got.all ? 'The same.' : `NOT THE SAME as ${tonnesOf(got.all)}.`}` : 'not open'}`);
  await browser.close();
})();
const tonnesOf = (kg) => `${(kg / 1000).toFixed(1)} t`;

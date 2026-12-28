// What you read, unfold or write stays where it is when the page is drawn again by itself (Marcus, 28 Dec: reading what is new in
// Settings, "I scroll a little bit and oof, something reloads and it snaps up again. I think we have that in multiple places").
// On every page, on a phone and a computer: every box that scrolls is scrolled, the page too, then a sync draws everything new.
//   sh tools/with-server.sh node tools/stay-check.cjs      (SAY=1 says every box)
const pw = require('playwright');
const fails = [], day = (ago) => new Date(Date.now() - ago * 864e5).toISOString().slice(0, 10), iso = (ago) => new Date(Date.now() - ago * 864e5).toISOString();
const LIFTS = ['Bench Press', 'Squat', 'Deadlift', 'Barbell Curl', 'Dips', 'Overhead Press', 'Leg Press', 'Lat Pulldown', 'Hack Squat', 'Cable Fly'];
const sessions = Array.from({ length: 40 }, (_, at) => ({ date: day(1 + at * 2), note: '', exercises: LIFTS.slice(at % 6, at % 6 + 4).map((name) => ({ name, sets: [{ kg: '100', reps: '5' }, { kg: '100', reps: '5' }] })) }));
const LOG = JSON.stringify({ version: 1, deviceId: 'stay-check', name: 'Stay', started: true, sessions, bests: {}, log: [], body: { kg: 90, cm: 185, sex: 'male', birth: 1995 } });
const friends = Array.from({ length: 14 }, (_, at) => ({ id: `f${at}`, code: `f${at}`, name: `Friend ${at}`, sessions, body: { kg: 80, cm: 180, sex: 'male' }, updated: iso(at) }));
let seen = 0;
const run = async (engine, desk) => {
  const browser = await pw[engine].launch(), who = `${engine} ${desk ? 'computer' : 'phone'}`;
  const context = await browser.newContext({ viewport: desk ? { width: 1440, height: 800 } : { width: 393, height: 760 }, hasTouch: !desk, ...(engine === 'chromium' ? { isMobile: !desk } : {}), serviceWorkers: 'block', reducedMotion: 'reduce' }), page = await context.newPage();
  page.on('pageerror', (error) => fails.push(`${who}: error: ${error.message}`));
  await context.addInitScript((log) => { if (!localStorage.getItem('exodia.v1')) localStorage.setItem('exodia.v1', log); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, LOG);
  await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ admin: true, cursor: 1, sessions: [], meta: null, friends }) }));
  await context.route('**/me/*', async (route) => route.fulfill({ response: await route.fetch({ url: `${process.env.BASE}/` }) })); /* the address your own log has: the same page */
  const ready = () => page.waitForFunction('window.__exodiaBooted && typeof state !== "undefined" && document.querySelector("#app .page")');
  await page.goto(`${process.env.BASE}/#/`); await ready();
  page.setDefaultTimeout(15000);
  /* a sync that draws the whole page new, no tap behind it; `above`: with something new at the top of the page */
  const redraw = (above = '') => page.evaluate((text) => new Promise((done, fail) => setTimeout(() => { try {
    const app = document.getElementById('app'), html = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
    lastPageHtml = ' '; shownCards = null; if (text) Object.defineProperty(app, 'innerHTML', { configurable: true, get() { return html.get.call(app); }, set(words) { html.set.call(app, words.replace(/(<main class="page[^>]*>)/, `$1${text}`)); } });
    render(); delete app.innerHTML; requestAnimationFrame(() => requestAnimationFrame(done)); } catch (error) { fail(error); } }, 0)), above);
  for (const hash of ['', 'trends', 'you', 'friends', 'together', 'log', 'help', 'feedback', 'notifications', 'admin']) {
    await page.evaluate((to) => { location.hash = `#/${to}`; }, hash); await page.waitForTimeout(500);
    const before = await page.evaluate(async () => {
      window.boxes = () => [scroller(), ...document.querySelectorAll('#app *')].filter((node, at) => !at || (/(auto|scroll)/.test(getComputedStyle(node).overflowY + getComputedStyle(node).overflowX) && !node.matches('textarea, input') && (node.scrollHeight > node.clientHeight + 40 || node.scrollWidth > node.clientWidth + 40)));
      window.at = () => boxes().map((node) => `${node.className || node.tagName} ${Math.round(node.scrollTop)} ${Math.round(node.scrollLeft)}`);
      for (const one of document.querySelectorAll('#app details')) one.open = true;
      const all = boxes(); for (const node of [...all.slice(1), all[0]]) { node.scrollTop = Math.min(700, (node.scrollHeight - node.clientHeight) * 0.6); if (!node.matches('.calScroll, .right')) node.scrollLeft = 30; await new Promise((done) => setTimeout(done, 30)); }
      await new Promise((done) => setTimeout(done, 250)); return { at: at(), open: document.querySelectorAll('#app details[open]').length };
    });
    await redraw(); await redraw(); const after = await page.evaluate(() => ({ at: at(), open: document.querySelectorAll('#app details[open]').length }));
    seen += before.at.length; if (process.env.SAY) console.log(who, hash || 'home', JSON.stringify(before.at));
    before.at.forEach((one, index) => { if (after.at[index] !== one) fails.push(`${who}, ${hash || 'home'}: "${one}" became "${after.at[index]}"`); });
    if (before.open !== after.open) fails.push(`${who}, ${hash}: ${before.open} unfolded parts became ${after.open}`);
    /* something new above what you read: the line you read stays under your eye */
    if (await page.evaluate(() => scroller().scrollTop > 200)) {
      await page.evaluate(() => { const line = [...document.querySelectorAll('.page *')].find((node) => node.textContent.trim() && !node.children.length && node.getBoundingClientRect().top > 200 && node.getBoundingClientRect().height); window.all = (words) => [...document.querySelectorAll('.page *')].filter((node) => !node.children.length && node.textContent === words); window.line = { words: line.textContent, nth: all(line.textContent).indexOf(line), top: line.getBoundingClientRect().top }; });
      await redraw('<p class="note stayNew">New<br>New<br>New</p>');
      const moved = await page.evaluate(() => { const now = all(line.words)[line.nth]; return !document.querySelector('.stayNew') ? 'nothing: nothing new was put in' : now ? Math.round(now.getBoundingClientRect().top - line.top) : 'gone'; });
      if (Math.abs(moved) > 1 || typeof moved !== 'number') fails.push(`${who}, ${hash || 'home'}: something new above it moved what you read by ${moved}`); seen++;
    }
  }
  /* the mouse over the lifts, Total among them: the chart above them stays where it is (28 Dec) */
  if (desk) for (const hash of ['', 'trends']) {
    await page.evaluate((to) => { location.hash = `#/${to}`; }, hash); await page.waitForTimeout(400); const saw = [];
    for (let at = 0, many = await page.locator('.liftItem').count(); at < Math.min(many, 7); at++) { await page.locator('.liftItem').nth(at).hover(); await page.waitForTimeout(260); saw.push(await page.evaluate(() => { const card = document.querySelector('[data-trend].open'); return ['.chartHead', '.liftHead'].map((what) => Math.round(card.querySelector(what).getBoundingClientRect().top - card.getBoundingClientRect().top)).join(); })); }
    if (saw.length < 3 || new Set(saw).size > 1) fails.push(`${who}, ${hash || 'home'}: the chart moves as the mouse goes over the lifts: ${saw.join(' ')}`); seen++;
  }
  /* what you write, in the field without a way of its own */
  await page.evaluate(() => { location.hash = '#/you'; }); await page.waitForTimeout(400);
  const typed = await page.evaluate(() => { const field = document.getElementById('join-link'); field.focus({ preventScroll: true }); field.value = 'half a link'; field.setSelectionRange(4, 6); return Boolean(field); });
  await redraw(); const kept = await page.evaluate(() => { const field = document.activeElement; return [field.id, field.value, field.selectionStart, field.selectionEnd].join('|'); });
  if (!typed || kept !== 'join-link|half a link|4|6') fails.push(`${who}: what you write in Settings became "${kept}"`);
  await page.evaluate(() => document.activeElement.blur());
  /* a new version: the same list, on the same line, in the first frame it is there */
  const loaded = page.waitForEvent('load'), list = await page.evaluate(async () => { document.querySelector('.whatsNew').scrollIntoView({ block: 'center', behavior: 'instant' }); const box = document.querySelector('.whatsNew'); box.scrollTop = 900; await new Promise((done) => setTimeout(done, 300)); const was = [Math.round(scroller().scrollTop), Math.round(box.scrollTop)]; setTimeout(() => reloadInPlace(), 0); return was; });
  await loaded; await ready(); await page.waitForSelector('.whatsNewItem', { state: 'attached' }).catch(async () => fails.push(`${who}: What's new is not there: ${await page.evaluate(() => `${location.hash} ${view.route} ${Boolean(view.changes)} ${document.querySelector('.whatsNew')?.textContent}`)}`)); await page.waitForTimeout(300);
  const back = await page.evaluate(() => [Math.round(scroller().scrollTop), Math.round(document.querySelector('.whatsNew').scrollTop)]);
  if (Math.abs(back[0] - list[0]) > 1 || Math.abs(back[1] - list[1]) > 1) fails.push(`${who}: a new version brought What's new back at ${back}, was ${list}`);
  seen += 2; await browser.close();
};
(async () => {
  await Promise.all([run('chromium', false), run('chromium', true)]);
  if (require('fs').existsSync(pw.webkit.executablePath())) await run('webkit', false);
  if (fails.length) { console.log(`Stay check failed:\n  FAIL ${fails.join('\n  FAIL ')}`); process.exit(1); }
  console.log(`Stay check passed: ${seen} places stand still through a redraw and a new version.`);
})().catch((error) => { console.log(`Stay check failed: ${error.message}`); process.exit(1); });

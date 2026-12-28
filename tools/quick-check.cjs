// The quick look at a version before it goes to Marcus's devices alone (28 Dec; ship.cjs --fast). On a phone and a computer, as Marcus
// with his betas: it opens, every main page draws, nothing errors, a set and a typed line are saved and still there after a reload.
// And no training is lost between the two lanes: everyone's version opens what this one saved, adds a set of its own, and back.
//   STEADY=<folder with everyone's version> sh tools/with-server.sh node tools/quick-check.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { BASE, STEADY, THREE_DIR: THREE } = process.env;
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : String(more).slice(0, 400)); };
const day = (ago) => new Date(Date.now() - ago * 864e5).toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });
const LIFTS = [['Bench Press', 100], ['Squat', 140], ['Deadlift', 180], ['Dips', 20], ['Barbell Curl', 40]];
const LOG = JSON.stringify({ version: 1, deviceId: 'quick-check', name: 'Quick', started: true, bests: {}, log: [], body: { kg: 90, cm: 185, sex: 'male', birth: 1995 },
  sessions: Array.from({ length: 30 }, (_, at) => ({ date: day(1 + at * 3), cardio: 0, exercises: LIFTS.slice(at % 3, at % 3 + 3).map(([name, kg]) => ({ name, sets: [5, 5, 8].map((reps) => ({ kg: String(kg - at), reps: String(reps) })) })) })) });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
/* one device: a page of either version, at the same address, so its storage is the same one; what it sends to the server is kept */
const device = async (browser, desk) => {
  const context = await browser.newContext({ viewport: desk ? { width: 1440, height: 900 } : { width: 393, height: 852 }, hasTouch: !desk, isMobile: !desk, serviceWorkers: 'block', reducedMotion: 'reduce', timezoneId: 'Europe/Stockholm' }), page = await context.newPage();
  const it = { page, errors: [], sent: [], steady: false };
  page.on('pageerror', (error) => it.errors.push(`${it.steady ? 'everyone\'s version: ' : ''}${error.message}`));
  await context.addInitScript((data) => { if (!localStorage.getItem('exodia.v1')) { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); localStorage.setItem('exodia.guideSeen', '1'); } }, LOG);
  await context.route((url) => !url.href.startsWith(BASE), (route) => { const url = route.request().url(); return THREE && url.includes('three@0.170.0/') ? route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, url.split('three@0.170.0/')[1])) }) : route.abort(); });
  await context.route((url) => url.href.startsWith(BASE) && !url.pathname.startsWith('/api/'), (route) => { if (!it.steady) return route.continue(); const { pathname } = new URL(route.request().url()), file = path.join(STEADY, pathname === '/' ? 'index.html' : pathname); return fs.existsSync(file) ? route.fulfill({ status: 200, contentType: TYPES[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) }) : route.fulfill({ status: 404, body: '' }); });
  await context.route('**/api/**', (route) => { const url = route.request().url(); if (/\/api\/sync/.test(url)) it.sent.push(route.request().postDataJSON()); route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d'] } : /letter/.test(url) ? { letters: [] } : { admin: true, cursor: 1, sessions: [], meta: null }) }); });
  it.open = async (steady) => { it.steady = steady; await page.goto(`${BASE}/${steady ? '?steady' : '?fast'}#/`); await page.waitForFunction('window.__exodiaBooted && typeof state !== "undefined" && document.querySelector(".dock")', null, { timeout: 20000 }); await page.waitForTimeout(500); };
  it.days = () => page.evaluate(() => { writeLocal(); return JSON.parse(localStorage.getItem('exodia.v1')).sessions.map((one) => [one.date, one.exercises.map((lift) => [lift.name, lift.sets.map((set) => `${set.kg}x${set.reps}`)])]).sort((a, b) => (a[0] < b[0] ? 1 : -1)); });
  it.type = async (text) => { await page.evaluate(() => { location.hash = '#/'; }); await page.waitForTimeout(300); await page.evaluate((words) => { view.draft = words; view.noteForce = null; view.focusDraft = false; render(); }, text); await page.evaluate(() => send()); await page.waitForTimeout(900); };
  return it;
};
const setsOn = (days, date, name) => days.find((one) => one[0] === date)?.[1].find((lift) => lift[0] === name)?.[1] || [];
const run = async (desk) => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), it = await device(browser, desk), { page } = it, who = desk ? 'computer' : 'phone', today = day(0);
  try {
    await it.open(false); const before = await it.days();
    say(before.length === 30, `${who}: it opens with the whole log`, before.length);
    await it.type('bench 102.5x5'); let now = await it.days();
    say(setsOn(now, today, 'Bench Press').join() === '102.5x5', `${who}: a typed set is logged`, JSON.stringify(now[0]));
    say(JSON.stringify(now.slice(1)) === JSON.stringify(before), `${who}: the older days are untouched`);
    const blank = [];
    for (const hash of ['trends', 'settings', 'friends', 'together', 'log', '']) { await page.evaluate((to) => { location.hash = `#/${to}`; }, hash); await page.waitForTimeout(350); if (await page.evaluate(() => (document.querySelector('main') || document.body).innerText.trim().length) < 20) blank.push(hash || 'home'); }
    say(!blank.length, `${who}: every main page draws`, blank.join());
    if (await page.waitForFunction('typeof brainOn === "function" && brainOn() && body3d?.brainState?.().ready', null, { timeout: 25000 }).then(() => true, () => false)) {
      await page.evaluate(() => mindGo()); const into = await page.waitForFunction('view.brain && !veilBusy', null, { timeout: 9000 }).then(() => true, () => false); await page.evaluate(() => brainClose()); const out = await page.waitForFunction('!view.brain && !veilBusy', null, { timeout: 9000 }).then(() => true, () => false);
      say(into && out, `${who}: into Mind and out again`, JSON.stringify([into, out]));
    } else say(false, `${who}: the 3D body and brain start`);
    /* between the lanes */
    await it.open(true); say(JSON.stringify(await it.days()) === JSON.stringify(now), `${who}: everyone's version reads all of it, nothing lost or changed`);
    await it.type('squat 150x3'); const theirs = await it.days();
    say(setsOn(theirs, today, 'Squat').join() === '150x3' && setsOn(theirs, today, 'Bench Press').join() === '102.5x5', `${who}: and logs beside it`, JSON.stringify(theirs[0]));
    await it.open(false); now = await it.days();
    say(JSON.stringify(now) === JSON.stringify(theirs), `${who}: back in this version it is all there after a reload`, JSON.stringify(now[0]));
    say(it.sent.some((one) => JSON.stringify(one).includes('102.5')), `${who}: the set was sent to your other devices`);
  } catch (error) { say(false, `${who}: went all the way`, error.message); }
  say(!it.errors.length, `${who}: no errors`, it.errors.slice(0, 3).join(' | '));
  await browser.close();
};
if (!STEADY || !fs.existsSync(path.join(STEADY, 'index.html'))) { console.log('FAIL set STEADY to everyone\'s version (tools/quick.cjs does)'); process.exit(1); }
Promise.all([run(true), run(false)]).then(() => { console.log(fails ? `${fails} wrong` : 'Quick check passed: opens, logs, saves, and both lanes read each other\'s log'); process.exit(fails ? 1 : 0); });

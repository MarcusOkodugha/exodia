// The wide Exodia 2.0 pill opens the latest changes (Marcus, 28 Dec: "when it's expanded, click to see the latest changes with the orange
// thing again"): with the time in it and an arrow, a tap brings the orange card, also when you read it before; a tap on it, or beside, takes
// it away. The very first tap, and one that comes just as the word does, only look. No button beside the pill moves.
// Use: sh tools/with-server.sh node tools/news-check.cjs      (SHOTS=<folder> keeps pictures)
const { chromium } = require('playwright');
let fails = 0; const say = (ok, what, got = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : ` (${JSON.stringify(got)})`}`); };
const log = JSON.stringify({ version: 1, deviceId: 'news', name: 'Olle', started: true, bests: {}, sessions: [{ date: '2026-12-20', cardio: 0, exercises: [{ name: 'Squat', sets: [{ kg: '100', reps: '5' }] }] }], log: [] });
(async () => {
  const browser = await chromium.launch();
  await Promise.all([[430, true], [393, true], [360, true], [393, false], [1440, true]].map(async ([width, admin]) => {
    const who = `${width}${admin ? '' : ' friend'}`, touch = width < 1000;
    const context = await browser.newContext({ viewport: { width, height: 852 }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block', deviceScaleFactor: 2 });
    await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ cursor: 1, sessions: [], meta: null, admin, launched: ['friends', 'body3d'], name: 'Olle' }) }));
    await context.addInitScript((text) => { localStorage.setItem('exodia.v1', text); localStorage.setItem('exodia.highlightsSeen', 'x'); }, log);
    const page = await context.newPage(); page.on('pageerror', (error) => say(false, `${who}: no page error`, error.message));
    await page.goto(`${process.env.BASE}/#/`); await page.waitForSelector('.dock .modelTag'); await page.waitForTimeout(1500);
    await page.evaluate(() => { view.appVersion ||= installedVersion() || Number(Object.keys(view.changes || {}).at(-1)) || 940; view.appBuilt = `${todayIso()}T13:57`; localStorage.setItem('exodia.logSeen', String(view.appVersion)); render(); });
    const tap = () => (touch ? page.tap('.dock .modelTag') : page.click('.dock .modelTag')), card = () => page.evaluate(() => [...document.querySelectorAll('.dock .newsLog:not(.pillAway) .newsItem')].length);
    const spots = () => page.evaluate(() => ['.dock .modelTag', '.dock .promptButtons', '.dock .plusBtn'].map((sel) => { const at = document.querySelector(sel).getBoundingClientRect(); return Math.round(at.left); }).join());
    const stood = await spots(), rest = await page.evaluate(() => Math.round(document.querySelector('.dock .promptButtons').getBoundingClientRect().left - document.querySelector('.dock .modelTag').getBoundingClientRect().right)); /* at 360 with three icons it is under them at rest already */
    await tap(); await page.waitForTimeout(300); say(await card() === 0, `${who}: the first tap only looks`);
    await page.evaluate(() => updateSay('Newest', 60000)); await tap(); await page.waitForTimeout(200); say(await card() === 0, `${who}: a tap just as the word comes only looks`);
    await page.evaluate(() => updateSay('Newest', 60000)); await page.waitForTimeout(700);
    const pill = await page.evaluate(() => { const at = document.querySelector('.dock .modelTag'), end = document.querySelector('.dock .promptButtons').getBoundingClientRect().left; return { says: at.dataset.says, label: at.getAttribute('aria-label'), opens: 'opens' in at.dataset, free: Math.round(end - at.getBoundingClientRect().right) }; });
    say(pill.opens && /13:57/.test(pill.says) && pill.free >= Math.min(0, rest), `${who}: the time and the arrow, clear of the buttons`, pill); console.log(`     ${who}: ${pill.says}`);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/pill-${who.replace(' ', '-')}.png`, clip: { x: width > 1000 ? 420 : 0, y: 652, width: Math.min(width, 640), height: 200 } });
    await tap(); await page.waitForFunction(() => document.querySelector('.dock .newsLog .newsItem'), null, { timeout: 5000 }).catch(() => {});
    const many = await card(); say(many >= 5 && many <= 10, `${who}: a tap on it opens the latest changes`, many);
    say(await spots() === stood, `${who}: nothing moved`, [stood, await spots()]);
    if (process.env.SHOTS) { await page.waitForTimeout(2300); await page.screenshot({ path: `${process.env.SHOTS}/card-${who.replace(' ', '-')}.png` }); }
    await page.evaluate(() => updateSay('Newest', 60000)); await page.waitForTimeout(700); await tap(); await page.waitForTimeout(500); say(await card() === 0, `${who}: the same tap closes it`);
    await page.evaluate(() => updateSay('Newest', 60000)); await page.waitForTimeout(700); await tap(); await page.waitForTimeout(500); say(await card() > 0, `${who}: and opens it again, read or not`);
    if (touch) await page.touchscreen.tap(200, 70); else await page.mouse.click(600, 40); await page.waitForTimeout(500); say(await card() === 0, `${who}: a tap beside closes it`, await page.evaluate(() => [Boolean(view.changeLog), location.hash]));
    await context.close();
  }));
  await browser.close(); console.log(fails ? `${fails} failed` : 'all ok'); process.exit(fails ? 1 : 0);
})();

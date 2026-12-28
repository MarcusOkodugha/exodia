// The wide Exodia 2.0 pill opens the latest changes (Marcus, 28 Dec: "when it's expanded, click to see the latest changes with the orange
// thing again"): with the time in it and an arrow, a tap brings the orange card, also when you read it before; a tap on it, or beside, takes
// it away. The very first tap, and one that comes just as the word does, only look. No button beside the pill moves.
// Use: sh tools/with-server.sh node tools/news-check.cjs      (SHOTS=<folder> keeps pictures, ONLY=Earth one place)
// And from everywhere (Marcus, 28 Dec: "It only works on home screen"): every page, over the open panel, the timeline, in Mind and on the Earth it
// lies on top, exactly as wide as the box ("could be the same width as the prompt box"). Mind, timeline and Earth need three.js in THREE_DIR.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR || '/tmp/exodia-tools/node_modules/three', deep = fs.existsSync(THREE);
let fails = 0; const say = (ok, what, got = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : ` (${JSON.stringify(got)})`}`); };
const log = JSON.stringify({ version: 1, deviceId: 'news', name: 'Olle', started: true, bests: {}, sessions: [{ date: '2026-12-20', cardio: 0, exercises: [{ name: 'Squat', sets: [{ kg: '100', reps: '5' }] }] }], log: [] });
(async () => {
  const browser = await chromium.launch();
  await Promise.all((process.env.ONLY ? [] : [[430, true], [393, true], [360, true], [393, false], [1440, true]]).map(async ([width, admin]) => {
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
  /* the card and the box, and whether a finger on the card's corners and middle meets the card */
  const seen = (page) => page.evaluate(() => {
    const card = document.querySelector('.dock .newsLog'), box = document.querySelector('.dock .prompt').getBoundingClientRect(); if (!card) return 'no card';
    const at = card.getBoundingClientRect(), off = [at.left - box.left, at.right - box.right].map(Math.round), gap = Math.round(box.top - at.bottom);
    if (off.some(Boolean)) return `not the box's width: ${off}`; if (gap < 8 || gap > 60) return `${gap} px over the box`; if (at.top < 0) return 'cut off at the top';
    const hidden = [[0.5, 0.5], [0.03, 0.2], [0.97, 0.2], [0.97, 0.8], [0.5, 0.95]].map(([x, y]) => document.elementFromPoint(at.left + at.width * x, at.top + at.height * y)).find((one) => !card.contains(one)); return hidden ? `under ${hidden.className || hidden.tagName}` : 'ok';
  });
  const places = [['Trends', '#/trends'], ['the log', '#/log'], ['Settings', '#/you'], ['Help', '#/help'], ['Friends', '#/friends'], ['Admin', '#/admin'], ['the open panel on Home', '#/', () => { view.composer = true; render(); }], ['the open panel in Trends', '#/trends', () => { view.composer = true; render(); }], ['Quick add', '#/', () => document.querySelector('[data-action="open-quick"]').click()]];
  const far = !deep ? [] : [['Mind', '#/', () => mindGo(), 'view.brain && !veilBusy'], ['the timeline on Home', '#/', () => timeOpen(), 'document.documentElement.classList.contains("timeDock")'], ['the timeline in Mind', '#/', () => { mindGo(); const wait = setInterval(() => { if (view.brain && !veilBusy) { clearInterval(wait); timeOpen(); } }, 100); }, 'view.brain && time'], ['the Earth', '#/', () => earthOpen(), 'earth && !veilBusy && document.documentElement.classList.contains("onMap")']];
  if (!deep) console.log('     Mind, the timeline and the Earth skipped: no three.js in THREE_DIR');
  const body = JSON.stringify({ ...JSON.parse(log), body: { kg: 84, cm: 182, sex: 'male', birth: 1992 }, sessions: [2, 5, 9, 14].map((back) => ({ date: new Date(Date.now() - back * 86400000).toISOString().slice(0, 10), exercises: [{ name: 'Squat', sets: [{ kg: String(120 - back), reps: '5' }] }] })) });
  const gl = deep && await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const jobs = [...[1440, 393].flatMap((width) => far.map((one) => [gl, width, one])), ...[1440, 393].flatMap((width) => places.map((one) => [browser, width, one]))].filter(([, width, [name]]) => !process.env.ONLY || `${width} ${name}`.includes(process.env.ONLY));
  const visit = async (host, width, [name, hash, go, there]) => {
    const who = `${width} ${name}`, touch = width < 1000, context = await host.newContext({ viewport: { width, height: 852 }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
    await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
    if (there) await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
    await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ cursor: 1, sessions: [], meta: null, admin: true, launched: ['friends', 'body3d'], name: 'Olle' }) }));
    await context.addInitScript((text) => { localStorage.setItem('exodia.v1', text); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyPill', 'done'); }, body);
    const page = await context.newPage();
    try {
      await page.goto(`${process.env.BASE}/${hash}`); await page.waitForFunction(there ? 'window.__exodiaBooted && view.isAdmin && doorsOn() && body3d?.brainState?.().ready' : 'window.__exodiaBooted && view.isAdmin', null, { timeout: 60000 }); await page.waitForTimeout(500);
      if (go) { await page.evaluate(go); if (there) await page.waitForFunction(there, null, { timeout: 40000 }); await page.waitForTimeout(there ? 1500 : 700); }
      await page.evaluate(() => { view.appVersion ||= installedVersion() || 940; view.appBuilt = `${todayIso()}T13:57`; localStorage.setItem('exodia.logSeen', String(view.appVersion)); updateSay('Newest', 60000); }); await page.waitForTimeout(700);
      const spot = await page.evaluate(() => { const at = document.querySelector('.dock .modelTag').getBoundingClientRect(); return [at.left + at.width / 2, at.top + at.height / 2]; });
      if (touch) await page.touchscreen.tap(...spot); else await page.mouse.click(...spot);
      await page.waitForFunction('document.querySelector(".dock .newsLog .newsItem")', null, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(700);
      const got = await seen(page); say(got === 'ok', `${who}: the card is on top, as wide as the box`, got);
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${who.replace(/ /g, '-')}.png` });
    } catch (error) { say(false, `${who}: got there`, error.message.slice(0, 160)); }
    await context.close();
  };
  await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await visit(...jobs.shift()); })); await gl?.close?.();
  await browser.close(); console.log(fails ? `${fails} failed` : 'all ok'); process.exit(fails ? 1 : 0);
})();

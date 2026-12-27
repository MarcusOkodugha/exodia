// The computer shows the phone side by side (Marcus, 26 Dec): menu, Home, Trends. A muscle or a note you tap takes the right
// side, its × brings Trends back exactly where it stood, a lift shows its trend there without leaving Home, a training day in
// the calendar opens in the middle, and a reload brings all of it back. The phone has none of it.
// Use: sh tools/with-server.sh node tools/beside-check.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const day = (back) => { const at = new Date(Date.now() - back * 86400000); return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`; };
const LIFTS = [['Bench Press', 80], ['Squat', 110], ['Deadlift', 140], ['Overhead Press', 50], ['Barbell Row', 70], ['Barbell Curl', 35]];
const sessions = []; for (let back = 0; back <= 60; back += 2) sessions.push({ date: day(back), cardio: 0, exercises: LIFTS.filter((_, at) => (at + back / 2) % 2 === 0).map(([name, kg]) => ({ name, sets: [8, 6, 5].map((reps) => ({ kg: String(Math.round(kg * (1.6 - back / 100))), reps: String(reps), edited: true })) })) });
const LOG = JSON.stringify({ version: 1, deviceId: 'beside', name: 'Beside test', started: true, bests: {}, body: { kg: 90, sex: 'male', cm: 185, age: 30 }, sessions, log: [] });
let fails = 0; const say = (ok, what, got = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : ` (${JSON.stringify(got)})`}`); };
/* The body on the right has its hand and its 3D view on every page, not only beside Home (Marcus, 26 Dec: in Settings a click on
   the hand did nothing). A real click on each, on a made-up camera; the hand tracker comes from the network, so a stand-in that is ready at once. */
const steers = async (browser, admin) => {
  const who = admin ? 'Marcus' : 'a friend', context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block', reducedMotion: 'reduce', permissions: ['camera'] }), page = await context.newPage();
  page.on('pageerror', (error) => say(false, `${who}: no page error`, error.message));
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ cursor: 1, sessions: [], meta: null, admin, launched: ['friends', 'body3d'], name: 'Beside test' }) }));
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(process.env.THREE_DIR, route.request().url().split('three@0.170.0/')[1])) }));
  await context.route('**/hands-worker.js', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: "onmessage = ({ data }) => { if (data.type === 'start') postMessage({ type: 'ready' }); }" }));
  await context.addInitScript((log) => localStorage.setItem('exodia.v1', log), LOG);
  await page.goto(`${process.env.BASE}/#/you`); await page.waitForSelector('.right [data-action="hands-toggle"]', { timeout: 20000 }).catch(() => {});
  for (const route of ['', ...(admin ? ['admin'] : []), 'you', 'log', 'friends', 'notifications', 'feedback', 'import', 'help', 'trends']) {
    await page.evaluate((to) => { location.hash = `#/${to}`; }, route); await page.waitForTimeout(200);
    for (const [tool, name, on] of [['hands-toggle', 'the hand', 'Boolean(hands?.live)'], ['look-toggle', 'the 3D view', 'Boolean(lookMode)']]) {
      const button = page.locator(`[data-action="${tool}"]:visible`).last(), where = `${who}, ${route || 'home'}`;
      if (!await button.count()) { say(false, `${where}: ${name} is there`); continue; }
      await button.click(); await page.waitForFunction(on, null, { timeout: 2500 }).catch(() => {}); await page.evaluate(() => render()); await page.waitForTimeout(150);
      say(await page.evaluate(on), `${where}: a click on ${name} switches it on and it stays on`);
      if (process.env.SHOTS && route === 'you' && tool === 'hands-toggle') { await page.waitForTimeout(500); await page.screenshot({ path: `${process.env.SHOTS}/${admin ? 'marcus' : 'friend'}-hand.png` }); }
      if (await page.evaluate(on)) await button.click();
      say(!await page.evaluate(on), `${where}: another click switches it off`);
    }
  }
  await context.close();
};
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  for (const admin of [true, false]) {
    const who = admin ? 'Marcus' : 'a friend', context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block', reducedMotion: 'reduce' }), page = await context.newPage();
    page.on('pageerror', (error) => say(false, `${who}: no page error`, error.message));
    await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ cursor: 1, sessions: [], meta: null, admin, launched: ['friends'], name: 'Beside test' }) }));
    await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(process.env.THREE_DIR, route.request().url().split('three@0.170.0/')[1])) }));
    await context.addInitScript((log) => { try { if (!localStorage.getItem('exodia.v1')) localStorage.setItem('exodia.v1', log); } catch { /* the empty page */ } }, LOG);
    const open = async () => { await page.goto('about:blank'); await page.goto(`${process.env.BASE}/#/`); await page.waitForSelector('.right .title'); await page.waitForTimeout(1500); };
    const at = () => page.evaluate(() => ({ route: view.route, title: document.querySelector('.right .title')?.textContent, top: Math.round(document.querySelector('.right').scrollTop), aside: view.aside?.key || null }));
    const chest = '.right .muscleRow[data-muscle="chest"]', scroll = (top) => page.evaluate((to) => { document.querySelector('.right').scrollTop = to; }, top);
    await open(); let now = await at();
    say(now.route === 'home' && now.title === 'Trends', `${who}: Trends stands beside Home`, now);
    const level = await page.evaluate(() => { const [one, two] = ['.homePage .title', '.right .title'].map((sel) => { const box = document.querySelector(sel).getBoundingClientRect(); return (box.top + box.bottom) / 2; }); return Math.abs(one - two); });
    say(level <= 4, `${who}: both titles on one line`, level);
    await page.locator(chest).scrollIntoViewIfNeeded(); const stood = (await at()).top;
    await page.click(chest); now = await at(); say(now.title === 'Chest' && now.top === 0, `${who}: a muscle shows its details on the right`, now);
    await page.evaluate(() => render()); say((await at()).title === 'Chest', `${who}: a redraw keeps them`);
    await page.click('.homePage .title'); say((await at()).title === 'Chest', `${who}: a tap elsewhere keeps them`);
    /* as reloadInPlace keeps it, without its reload */
    const reload = async () => { await page.evaluate(() => { const code = reloadInPlace.toString().replace('location.reload()', ''); view.reloading = false; (0, eval)(`(${code})()`); }); await open(); };
    await reload(); now = await at(); say(now.title === 'Chest', `${who}: a reload brings them back`, now);
    await page.click('.asideClose'); now = await at(); say(now.title === 'Trends' && now.top === stood, `${who}: × brings Trends back where it stood`, { ...now, stood });
    await reload(); now = await at(); say(now.title === 'Trends' && now.top === stood, `${who}: a reload keeps Trends where it stood`, { ...now, stood });
    await page.click(chest); await page.keyboard.press('Escape'); now = await at(); say(now.title === 'Trends' && now.top === stood, `${who}: Escape does the same`, now);
    await page.evaluate(() => { view.open.add(todayIso()); render(); }); const lift = page.locator('.homePage .exName').nth(1), name = (await lift.textContent()).trim();
    await lift.click(); now = { ...await at(), lift: await page.evaluate(() => view.trendOpen) }; say(now.route === 'home' && now.lift === name && now.top === 0, `${who}: a lift shows its trend there, Home stays`, now);
    const past = day(20); await page.evaluate((date) => document.querySelector(`.right .calDay[data-date="${date}"]`).scrollIntoView({ block: 'center' }), past);
    await page.click(`.right .calDay[data-date="${past}"]`); await page.waitForTimeout(600);
    now = await page.evaluate((date) => { const card = document.querySelectorAll(`[id="session-${date}"]`), box = card[0]?.getBoundingClientRect(); return { cards: card.length, seen: Boolean(box && box.top < innerHeight && box.bottom > 0), home: Boolean(card[0]?.closest('.homePage')) }; }, past);
    say(now.cards === 1 && now.seen && now.home, `${who}: a training day in the calendar opens in the middle, once`, now);
    if (admin) {
      /* your head on the Mind card and your whole body beside it (Marcus, 26 Dec: "scroll down to see yourself in the right sidebar") */
      await page.evaluate(() => { if (view.aside) asideGone(); }); await page.waitForFunction(() => bodyBeside && document.querySelector('.right [data-beside] canvas'), null, { timeout: 60000 }).catch(() => {});
      const both = () => page.evaluate(() => ({ head: Boolean(document.querySelector('.brainCard canvas')), body: Boolean(document.querySelector('.right [data-beside] canvas')), open: Boolean(view.body3dOpen), way: Boolean(view.besideOpen), title: document.querySelector('.right .title')?.textContent }));
      now = await both(); say(now.head && now.body, 'Marcus: the head on the card, the whole body on the right', now);
      await page.locator('.right [data-beside]').scrollIntoViewIfNeeded(); const stands = await page.evaluate(() => { bodyBeside.stance({ angle: 2, speed: 0, rest: true }); return document.querySelector('.right').scrollTop; });
      now = await page.evaluate(() => { const head = body3d.angleNow(); steered().steer(1); const box = steered() === bodyBeside, turned = bodyBeside.angleNow(); steered().letGo(); return { box, turned, head: Math.abs(body3d.angleNow() - head) }; });
      say(now.box && Math.abs(now.turned - 1) < 0.01 && now.head < 0.01, 'Marcus: the hand turns the body on the right, not the head', now);
      await page.click('[data-beside] [data-action="grow-open"]'); await page.waitForTimeout(1500);
      now = await page.evaluate(() => { const was = body3dSig; growHere(() => timeShow(growDays()[0])); return { strip: Boolean(time?.figure), over: Boolean(document.querySelector('.body3dOver.on canvas')), way: Boolean(view.besideOpen), old: was !== body3dSig }; }); say(now.strip && now.over && now.way && now.old, 'Marcus: its clock opens it with the timeline, and it shows an earlier day', now);
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/beside-time.png` });
      await page.evaluate(() => timeClose()); await page.waitForFunction(() => !view.besideOpen, null, { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(300);
      now = { ...await both(), today: await page.evaluate(() => { const today = JSON.stringify([body3dPerson('me', state.name || '', state.body?.cm, strengthColour, strengthLabel)]); return besideSig[1] === today && body3dSig === today; }) }; say(now.head && now.body && !now.open && !now.way && now.today, 'Marcus: the timeline closed, both stand there as you are today', now);
      await page.locator('.right [data-beside]').scrollIntoViewIfNeeded(); await page.evaluate(() => bodyBeside.stance({ angle: 2, speed: 0, rest: true }));
      await page.evaluate(() => render()); await page.evaluate(() => bodyBeside.stance({ angle: 2, speed: 0, rest: true }));
      await page.click('[data-action="beside-open"]'); await page.waitForTimeout(1500); now = { ...await both(), over: await page.evaluate(() => Boolean(document.querySelector('.body3dOver.on canvas'))) }; say(now.open && now.over, 'Marcus: its arrow opens it full screen', now);
      await page.keyboard.press('Escape'); await page.waitForFunction(() => !view.besideOpen, null, { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(300);
      now = { ...await both(), top: await page.evaluate(() => document.querySelector('.right').scrollTop), angle: await page.evaluate(() => bodyBeside.stance().angle) }; say(now.head && now.body && !now.open && !now.way && now.top === stands && Math.abs(now.angle - 2) < 0.3, 'Marcus: closed, both stand where they stood', { ...now, stands });
      await page.click('.right .muscleRow[data-muscle="chest"]'); now = await both(); say(now.title === 'Chest' && now.body && now.head, 'Marcus: a picked muscle brings the body along', now); await page.click('.asideClose');
      await page.evaluate(() => { openNotes(); Object.assign(addNote('Buy chalk', { forced: 'todo', onDay: false }), { id: 'chalk' }); saveNotes(); render(); scrollTo(0, 0); });
      await scroll(300); const note = '.brainCard [data-brain-note="chalk"]';
      await page.click(note); now = { ...await at(), brain: await page.evaluate(() => Boolean(view.brain)) }; say(now.aside === 'chalk' && !now.brain, 'Marcus: a note on the card opens on the right', now);
      await page.click('.right .noteText'); await page.keyboard.press('End'); await page.keyboard.type(' today'); await page.click('.asideClose'); await page.waitForTimeout(100);
      now = { ...await at(), text: await page.evaluate(() => notes.find((one) => one.id === 'chalk').text) }; say(now.title === 'Trends' && now.top === 300 && now.text === 'Buy chalk today', 'Marcus: you write in it there, and × brings Trends back', now);
      await page.click(note); await page.evaluate(() => noteAction('note-undo', { dataset: { id: 'chalk' } })); now = await at(); say(now.title === 'Trends', 'Marcus: deleted, Trends is back', now);
    }
    await page.setViewportSize({ width: 393, height: 852 }); await page.waitForTimeout(300);
    say(await page.evaluate(() => !document.querySelector('.right')), `${who}: a narrow window is the phone, one page at a time`);
    await context.close();
  }
  await Promise.all([true, false].map((admin) => steers(browser, admin)));
  await browser.close(); console.log(fails ? `${fails} failed` : 'Beside Home: all fine'); process.exit(fails ? 1 : 0);
})();

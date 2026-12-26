// The morning brief (32-brief.js): one tap opens it, what is on it, nothing in it moves, it runs evenly, only where the beta is
// on, and it works like every other page: the scroll, the swipe, the rows and the Map button are the app's own. Run: sh tools/with-server.sh node tools/brief-check.cjs. Exits 1 on any problem. tools/check.sh runs it.
const { chromium } = require('playwright');
const base = process.env.BASE;
const problems = [], says = (name, right, found) => { console.log(`${right ? 'ok  ' : 'FAIL'} ${name}${right ? '' : ` ${JSON.stringify(found)?.slice(0, 400)}`}`); if (!right) problems.push(name); };
(async () => {
  const browser = await chromium.launch(), errors = [], sent = [];
  const open = async (admin, viewport) => {
    const context = await browser.newContext({ viewport, hasTouch: viewport.width < 900, isMobile: viewport.width < 900, serviceWorkers: 'block' }), page = await context.newPage();
    page.on('pageerror', (error) => errors.push(error.message));
    await context.route('**/api/**', (route) => { sent.push(new URL(route.request().url()).pathname); return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ admin, launched: ['friends', 'body3d'], cursor: 1, sessions: [], meta: null }) }); });
    await context.route((url) => !url.href.startsWith(base), (route) => route.abort());
    await page.addInitScript(() => { if (location.protocol === 'about:' || localStorage.getItem('exodia.v1')) return; const day = (back) => { const at = new Date(Date.now() - back * 86400000); return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`; }; localStorage.setItem('exodia.v1', JSON.stringify({ version: 1, deviceId: 'brief', name: 'Somebody', started: true, bests: {}, body: { kg: 90, sex: 'male', cm: 185 }, sessions: [200, 150, 100, 3].map((back) => ({ date: day(back), cardio: 0, exercises: [{ name: 'Squat', sets: [{ kg: String(300 - back), reps: '5' }] }] })), log: [] })); localStorage.setItem('exodia.bodyAsked', '1'); localStorage.setItem('exodia.tips', '["log","edit","top"]'); });
    await page.goto(`${base}/#/`);
    await page.waitForFunction((want) => window.__exodiaBooted && Boolean(view.isAdmin) === want && syncState?.profile, admin, { timeout: 20000 });
    return page;
  };
  const friend = await open(false, { width: 393, height: 852 });
  says('a friend has no button and no way in', await friend.evaluate(() => { location.hash = '#/brief'; route(); return !document.querySelector('.briefBtn, .briefPage, .briefSand') && view.route === 'home'; }));
  await friend.context().close();

  const page = await open(true, { width: 393, height: 852 }), until = (test, arg) => page.waitForFunction(test, arg, { timeout: 12000 }).then(() => true, () => false);
  const words = () => page.evaluate(() => document.querySelector('.briefPage')?.innerText || '');
  await page.evaluate(() => {
    const now = Date.now(), noon = new Date().setHours(12, 0, 0, 0); openNotes(); view.unlocked = true;
    notes = [{ id: 't1', place: 'todo', text: 'Ring the plumber tomorrow at 12', at: now - DAY, due: noon, timed: true }, { id: 't2', place: 'todo', text: 'Buy chalk', at: now - 2 * DAY }, { id: 't3', place: 'todo', text: 'Secret errand', at: now, locked: true }, { id: 't4', place: 'todo', text: 'Done before', at: now, done: true }, { id: 't5', place: 'todo', text: 'Not until later', at: now, due: noon + 5 * DAY }, { id: 'm1', place: 'thoughts', text: 'Secret memory', at: now - 400 * DAY, locked: true }, { id: 'm2', place: 'thoughts', text: 'Fresh thought', at: now - DAY }];
    saveNotes(); render();
  });
  const opened = () => until(() => view.route === 'brief' && document.querySelector('.briefPage') && !veilBusy), home = () => until(() => view.route === 'home' && document.querySelector('.homePage') && !veilBusy && !document.querySelector('.briefSand') && !document.documentElement.matches('.sandy, .night'));
  await page.locator('.briefBtn').tap();
  says('one tap opens it', await opened());
  let said = await words();
  says('today: dated by the hour, then the rest; not what is done, later or locked', /Ring the plumber[\s\S]*12:00[\s\S]*Buy chalk/.test(said) && !/Secret|Done before|Not until/.test(said), said);
  says('no old note: a day you trained', /Memory[\s\S]*Squat \d+ × 5/.test(said) && !/Fresh/.test(said), said);
  says('the sand draws', await until(() => document.querySelector('.briefSand.on')));
  says('it is a page like the others: top bar, box, rows of Notes, the page\'s own scroll', await page.evaluate(() => document.querySelectorAll('.briefPage > .noteRow').length === 2 && Boolean(document.querySelector('.topbar a[href="#/"]')) && Boolean(document.querySelector('.dock #draft, .dock .prompt')) && ![...document.querySelectorAll('.briefPage, .briefPage *')].some((one) => /auto|scroll/.test(getComputedStyle(one).overflowY))));
  const spots = () => page.evaluate(() => [...document.querySelectorAll('.briefPage :is(h1, h2, button, p, span)')].map((one) => { const { x, y, width, height } = one.getBoundingClientRect(); return [x, y, width, height].map(Math.round).join(' '); }).join('|'));
  const tick = () => page.locator('.briefPage [data-action="note-done"][data-id="t2"]').tap(), before = await spots(), stood = await page.evaluate(() => Math.round(document.getElementById('note-t2').getBoundingClientRect().top));
  await tick(); await page.waitForTimeout(700);
  says('a to-do ticked is done and stays where it is', await page.evaluate(() => notes.find((note) => note.id === 't2').done === true && Boolean(document.querySelector('.briefPage #note-t2.done'))) && (await spots()).split('|')[0] === before.split('|')[0] && await page.evaluate(() => Math.round(document.getElementById('note-t2').getBoundingClientRect().top)) === stood, await spots());
  await tick();
  says('and back with another tap', await page.evaluate(() => !notes.find((note) => note.id === 't2').done && !document.querySelector('.briefPage .noteRow.done')) && await spots() === before);
  /* evenly at a phone's speed: the sand must never hold the page up */
  const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  /* twice: the sync every fifteen seconds also takes a moment (with or without the sand), and lands in one of them at most */
  const quiet = () => page.evaluate(() => new Promise((done) => { const long = []; const eye = new PerformanceObserver((list) => long.push(...list.getEntries().map((one) => Math.round(one.duration)))); eye.observe({ entryTypes: ['longtask'] }); setTimeout(() => { eye.disconnect(); done(long); }, 2500); }));
  let busy = await quiet(); if (busy.length) busy = await quiet();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  says('the sand never holds the page up', busy.length === 0, busy);
  await tick();
  await page.evaluate(() => { try { reloadInPlace(); } catch { /* loading */ } }); await page.waitForTimeout(300);
  await page.goto('about:blank'); await page.goto(`${base}/#/brief`); /* a reload comes back empty here */
  says('an update brings it back as it was, also what you ticked', await until(() => window.__exodiaBooted && document.querySelector('.briefPage .briefDay') && document.querySelector('.briefPage #note-t2.done') && document.documentElement.matches('.sandy.night')) && (await words()).split('Memory')[1] === said.split('Memory')[1], await words());
  await page.waitForFunction(() => view.isAdmin);
  /* the swipe of Trends */
  const drag = async (from, to, look) => {
    const y = 600, /* the empty room under the rows: Good afternoon takes a line more than Good morning, so from noon a dotted word stood under 330, and a swipe that begins on one does not start (public/TODO.md) */ touch = (type, x) => cdp2.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await touch('touchStart', from); for (let step = 1; step <= 8; step++) { await touch('touchMove', from + (to - from) * step / 8); await page.waitForTimeout(16); }
    const seen = await page.evaluate(look); await touch('touchEnd'); return seen;
  };
  const cdp2 = await page.context().newCDPSession(page), follows = () => new DOMMatrix(getComputedStyle(document.querySelector('.briefPage')).transform).e;
  const slid = await drag(60, 120, follows); await page.waitForTimeout(500);
  says('the page follows the finger, and a short swipe springs back', Math.abs(slid - 60) < 3 && await page.evaluate(follows) === 0 && await page.evaluate(() => view.route) === 'brief', slid);
  await drag(60, 300, follows);
  says('a swipe right goes back to Home, as from Trends', await home(), await page.evaluate(() => [view.route, document.documentElement.className]));
  await page.locator('.briefBtn').tap(); await opened(); await page.locator('.topbar a.iconBtn[href="#/"]').tap();
  says('Home in the top bar goes back too', await home());
  await page.evaluate(() => { notes.push({ id: 'm3', place: 'thoughts', text: 'By the lake, summer 2019', at: Date.now() - 3 * DAY }); saveNotes(); });
  await page.locator('.briefBtn').tap(); await opened();
  said = await words(); says('a note about an old day is a memory', /Memory\s+\d+ years ago\s+By the lake/.test(said), said);
  await page.locator('#note-m3 .noteText').tap();
  says('a tap on its words writes, as in Notes', await until(() => document.activeElement?.closest?.('#note-m3 .noteText') && document.querySelector('#note-m3 .noteOpened')));
  await page.evaluate(() => document.activeElement.blur());
  /* a trip that comes back has the Map button it has everywhere (Marcus, 26 Dec: it was missing) */
  await page.evaluate(async () => { await worldLoad(); location.hash = '#/'; notes = notes.filter((note) => note.id !== 'm3'); const trip = addNote('Flight Stockholm to Gdansk 5 Sep 2025, back 9 Sep', { onDay: false }); trip.at = Date.now() - 90 * DAY; saveNotes(); tripsRead(); });
  await until(() => view.route === 'home' && allTrips().list.length); await page.locator('.briefBtn').tap(); await opened();
  says('a trip in Memory has its Map button', await until(() => document.querySelector('.briefPage .noteRow:last-of-type .earthSpot[data-trip]')?.textContent === 'Map'), await words());
  await page.locator('.briefPage .earthSpot[data-trip]').tap();
  says('it opens the map on that trip', await until(() => earth?.pick && !veilBusy && /Gda/.test(document.querySelector('.earthTrip h2').textContent)));
  await page.locator('.earthClose').tap();
  says('and closing the map brings the brief back', await until(() => !earth && !veilBusy && document.querySelector('.briefPage') && document.documentElement.matches('.sandy.night')));
  await page.evaluate(() => { try { brainEnter(); } catch { /* no 3D body in this check */ } }); says('Mind from the brief stands on Home, where your figure is', await page.evaluate(() => view.route === 'home' && !document.querySelector('.briefSand')));
  says('no AI is asked for it', !sent.some((path) => /note-change|note-picture|parse|add|search/.test(path)), sent);
  const wide = await open(true, { width: 1440, height: 900 });
  await wide.locator('.briefBtn').click(); await wide.waitForFunction(() => document.querySelector('.briefPage') && !veilBusy);
  says('on a computer it stands in the middle, between the menu and the figure', await wide.evaluate(() => Boolean(document.querySelector('.desk .center > .briefPage')) && Boolean(document.querySelector('.briefSand'))));
  await wide.locator('.sideBrand').click();
  says('Exodia goes back to Home', await wide.waitForFunction(() => document.querySelector('.homePage') && !document.querySelector('.briefSand'), null, { timeout: 8000 }).then(() => true, () => false));
  says('no errors', !errors.length, errors);
  await browser.close();
  console.log(problems.length ? `Brief check: ${problems.length} problem(s)` : 'Brief check passed: it looks and works like the rest of Exodia.');
  process.exit(problems.length ? 1 : 0);
})().catch((error) => { console.log(`FAIL ${error.message.slice(0, 400)}`); process.exit(1); });

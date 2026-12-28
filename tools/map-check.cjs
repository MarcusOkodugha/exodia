// The map is easy to use (Marcus, 26 Dec: the bottom part "is too big and it darkens everything", "you can't find yourself back", "I have to
// click X to see the sun"): on the computer the words stand beside the globe, a trip and its sun are both there, on the phone one scroll
// apart; everything with a place is on the map and in the list Places; every jump and every wander has a way back to exactly where you stood.
//   sh tools/with-server.sh node tools/map-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright'), path = require('path');
const T0 = Date.parse('2026-12-26T12:00:00Z'), DAY = 86400000, { SHOTS } = process.env;
const NOTES = [['Flight Stockholm to Gdansk 14 Nov 2026, back 17 Nov', 'finds', 45], ['Flight Stockholm to Rome 6 Sep 2026, back 10 Sep', 'finds', 120], ['Dumplings were the best food this year', 'finds', 41], ['Was in Berlin 3 May 2026', 'thoughts', 230], ['Good ramen at Odenplan', 'finds', 30, [59.3428, 18.0496]], ['Sara likes tulips', 'people', 12, [59.315, 18.072]], ['Buy chalk', 'todo', 3, [59.3326, 18.0649]], ['Restaurant in Lisbon called Taberna', 'finds', 60], ['Training felt light today', 'training', 1, [59.33, 18.03]]];
const LOG = JSON.stringify({ version: 1, deviceId: 'map', name: 'Alex', started: true, bests: {}, log: [], body: { kg: 84, cm: 182, sex: 'male', birth: 1992 }, sessions: Array.from({ length: 60 }, (_, at) => ({ date: new Date(T0 - (at * 2 + 1) * DAY).toISOString().slice(0, 10), exercises: [{ name: 'Bench Press', sets: [{ kg: '100', reps: '5' }] }] })) });
const failed = [], hold = (name, ok, more = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${!ok && more !== '' ? `: ${JSON.stringify(more)}` : ''}`); if (!ok) failed.push(name); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const open = async (wide, tall) => {
    const context = await browser.newContext({ viewport: { width: wide, height: tall }, hasTouch: wide < 1000, isMobile: wide < 1000, serviceWorkers: 'block', timezoneId: 'Europe/Stockholm' }), page = await context.newPage();
    page.errors = []; page.on('pageerror', (error) => page.errors.push(error.message));
    await page.clock.setFixedTime(new Date(T0));
    await context.addInitScript((log) => { localStorage.setItem('exodia.v1', log); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, LOG);
    await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
    await context.route('**/api/**', (route) => { const url = route.request().url(); route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d'] } : /letter/.test(url) ? { letters: [] } : { admin: true, cursor: 1, sessions: [], meta: null }) }); });
    await page.goto(`${process.env.BASE}/#/`);
    await page.waitForFunction('window.__exodiaBooted && view.isAdmin && notesOn() && earthOn()', null, { timeout: 60000 });
    await page.evaluate((list) => { openNotes(); notes = list.map(([text, place, back, spot], at) => { const note = wholeNote({ id: `m${at}`, text, place, at: Date.now() - back * DAY, moved: true }); if (place !== 'todo') dateNote(note); if (spot) note.spot = { name: 'Stockholm', land: 'Sweden', lat: spot[0], lon: spot[1], m: 20, by: 'phone', address: `Street ${at}` }; return note; }); saveNotes(); tripsRead(); }, NOTES);
    await page.waitForFunction("notes.find((note) => note.id === 'm0').trip && !tripsBusy", null, { timeout: 20000 });
    await page.evaluate('earthOpen()'); await page.waitForFunction('earth && !veilBusy && earth.globe && !earth.intro', null, { timeout: 30000 });
    return page;
  };
  const rest = (page) => page.waitForFunction('!earth.aim && !earth.slide', null, { timeout: 10000 }).then(() => page.waitForTimeout(350));
  const cam = (page) => page.evaluate(() => ({ ...earth.cam })), near = (one, two) => ['lat', 'lon', 's'].every((key) => Math.abs(one[key] - two[key]) < 0.01);
  const seen = (page, what) => page.evaluate((name) => { const one = document.querySelector(name), box = one.getBoundingClientRect(), hit = document.elementFromPoint(box.left + 20, box.top + box.height / 2); return Boolean(box.width && hit && one.contains(hit)); }, what);
  const shot = (page, name) => SHOTS && page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
  const row = async (page, name) => { await page.locator('.earthPlaces .weekGo', { hasText: name }).first().click(); await rest(page); };

  const computer = async () => {
    const page = await open(1440, 900);
    const laid = await page.evaluate(() => { const box = (name) => document.querySelector(name).getBoundingClientRect().toJSON(); return { stage: box('.earthStage'), foot: box('.earthFoot'), side: box('.earthSide'), globe: earth.stage[0], box: box('.dock .prompt').left + box('.dock .prompt').width / 2, dark: getComputedStyle(earth.box, '::after').opacity }; });
    hold('computer: the globe in the middle over the box, the sun and the places at the right (Marcus, 28 Dec), nothing dark over the globe', Math.abs(laid.globe - laid.box) < 3 && laid.side.left >= laid.foot.right && laid.side.width < 1440 / 3 && laid.stage.height > 330 && laid.dark === '0', laid);
    hold('the cross out of the map is in reach', await seen(page, '.earthClose'));
    const lost = await page.evaluate(() => { const on = [...earth.places, ...ground.points.map((point) => ({ ...point, name: point.town }))]; return notes.filter((note) => whereOfNote(note)).filter((note) => { const { spot } = whereOfNote(note); return !on.some((one) => earthApart(one, spot) < 25); }).map((note) => note.text); });
    hold('everything with a place is on the map', !lost.length && await page.evaluate(() => notes.filter((note) => whereOfNote(note)).length >= 8), lost);
    const list = await page.locator('.earthPlaces b').allInnerTexts();
    hold('and in the list, newest first: every trip, town and address (Marcus, 28 Dec: "I have more for sure")', list.join() === 'Stockholm,Street 8,Street 6,Street 5,Street 4,Stockholm to Gdańsk,Gdańsk,Lisbon,Stockholm to Rome,Rome,Berlin', list);
    await row(page, 'Gdańsk'); await shot(page, 'computer-trip');
    hold('a trip and the sun of its day are both there', await seen(page, '.tripList .tripFlight') && await seen(page, '.earthDays') && /14 November/.test(await page.textContent('.earthSays h2')));
    const trip = await cam(page), at = await page.evaluate(() => { const spot = earthPut(earthBall(earth.places.find((one) => one.name === 'Berlin'))); return [spot.x, spot.y]; });
    await page.mouse.move(...at); hold('the mouse shows what you can click', await page.evaluate(() => earth.box.classList.contains('over')));
    await page.mouse.click(...at); await rest(page);
    hold('a click on another place goes there', await page.innerText('.tripHead h2') === 'Berlin, Germany', await page.innerText('.tripHead h2'));
    const rome = await cam(page);
    await page.mouse.move(800, 60); await page.mouse.down(); await page.mouse.move(500, 160, { steps: 6 }); await page.mouse.up(); await rest(page); await page.mouse.wheel(0, 200); await page.waitForTimeout(300);
    hold('you wandered off', !near(await cam(page), rome));
    await page.click('.earthBack'); await rest(page); hold('Back: where you were before you wandered', near(await cam(page), rome) && await page.innerText('.tripHead h2') === 'Berlin, Germany');
    hold('the way back says where to', await page.innerText('.earthBack') === 'Stockholm to Gdańsk', await page.innerText('.earthBack'));
    const kept = await page.evaluate(() => JSON.parse(JSON.stringify(earthKept()))); await page.evaluate((one) => { earthGone(); earthBack(one); }, kept); await rest(page);
    hold('a reload keeps the place and the way back', near(await cam(page), rome) && await page.innerText('.tripHead h2') === 'Berlin, Germany' && await page.innerText('.earthBack') === 'Stockholm to Gdańsk');
    await page.click('.earthBack'); await rest(page); hold('Back: the trip you came from, on its day', near(await cam(page), trip) && await page.innerText('.tripHead h2') === 'Stockholm to Gdańsk' && /14 November/.test(await page.textContent('.earthSays h2')));
    await page.click('.tripClose'); await page.waitForTimeout(500); hold('the cross closes the words and you stay where you are', near(await cam(page), trip) && await seen(page, '.earthPlaces'));
    await page.click('.earthFar'); await rest(page); hold('Whole Earth starts over', (await cam(page)).s === 0 && await page.evaluate(() => !earth.steps.length && !earth.pick));
    await page.click('.earthNow'); await page.waitForTimeout(500); await page.click('.earthWeek'); await rest(page); await page.click('[data-week="-7"]'); await rest(page); await page.click('.earthBack'); await rest(page);
    hold('back from another week', await page.innerText('.tripHead h2') === 'This week');
    await page.setViewportSize({ width: 1024, height: 768 }); await page.waitForTimeout(400); hold('a small computer window: every word fits', await page.evaluate(() => [...document.querySelectorAll('.earthSays > *')].every((one) => one.getBoundingClientRect().right <= innerWidth - 20))); await page.setViewportSize({ width: 1440, height: 900 }); await page.waitForTimeout(400);
    await page.keyboard.press('Escape'); await rest(page); hold('Escape goes the same way back', await page.evaluate(() => !earth.pick && earth.cam.s === 0 && earth.live));
    const tall = async () => (await page.evaluate(() => document.querySelector('.earthStage').getBoundingClientRect().height)), high = await tall(); await page.click('.dock [data-time="open"]'); await page.waitForTimeout(600);
    hold('the timeline stands in the words and closing it never moves the globe', await tall() === high && await seen(page, '.earthPlaces .weekGo'));
    hold('computer: no errors', !page.errors.length, page.errors);
  };
  const phone = async () => {
    const page = await open(393, 852), stage = () => page.evaluate(() => document.querySelector('.earthStage').getBoundingClientRect().toJSON()), was = await stage();
    await page.tap('.earthAll'); await page.waitForTimeout(900); hold('phone: Places brings up the list', await seen(page, '.earthPlaces .weekGo')); await shot(page, 'phone-places');
    await page.locator('.earthPlaces .weekGo', { hasText: 'Stockholm to Gdańsk' }).tap(); await rest(page); await shot(page, 'phone-trip');
    hold('phone: the globe keeps its room when a trip opens', JSON.stringify(await stage()) === JSON.stringify(was));
    hold('phone: the trip is on top', await seen(page, '.tripList .tripWhen'));
    const roll = await page.evaluate(() => { const one = document.querySelector('.earthRoll'); return [one.scrollHeight - one.clientHeight, getComputedStyle(one).touchAction]; });
    const day = await page.textContent('[data-earth-say="date"]'), touch = await page.context().newCDPSession(page), swipe = async (from, to) => { await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from[0], y: from[1] }] }); for (let step = 1; step <= 8; step += 1) { await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from[0] + (to[0] - from[0]) * step / 8, y: from[1] + (to[1] - from[1]) * step / 8 }] }); await page.waitForTimeout(16); } await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(700); };
    await swipe([200, 710], [200, 440]); await shot(page, 'phone-sun');
    hold('phone: one scroll down is the sun of that day, the trip still open', roll[0] > 100 && await seen(page, '.earth .timeStrip') && await page.textContent('[data-earth-say="date"]') === day && await page.evaluate(() => Boolean(earth.pick)), [roll, day]);
    const year = await page.evaluate(() => { const box = document.querySelector('.earthDays').getBoundingClientRect(); return [box.left + box.width * 0.7, box.top + 130]; });
    await swipe(year, [year[0], year[1] + 90]); hold('phone: scrolling over the timeline never changes the day', await page.textContent('[data-earth-say="date"]') === day, await page.textContent('[data-earth-say="date"]'));
    const again = await page.evaluate(() => { const box = document.querySelector('.earthDays').getBoundingClientRect(); return [box.left + box.width * 0.7, box.top + 130]; });
    await swipe(again, [again[0] - 120, again[1]]); hold('phone: a finger along the timeline still does', await page.textContent('[data-earth-say="date"]') !== day);
    await page.tap('.earthBack'); await rest(page); hold('phone: back to the whole Earth, now', await page.evaluate(() => !earth.pick && earth.cam.s === 0 && earth.live) && JSON.stringify(await stage()) === JSON.stringify(was));
    hold('phone: no errors', !page.errors.length, page.errors);
  };
  await Promise.all([computer(), phone()]);
  await browser.close();
  console.log(failed.length ? `\n${failed.length} failed` : '\nThe map holds'); process.exit(failed.length ? 1 : 0);
})();

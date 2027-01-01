// The one timeline (public/js/35-timeline.js; Marcus, 26 Dec: "I can see the sun, the chart, the strength level going up and down. It
// needs to work the same", closed until you tap the calendar icon in the box; on the Earth it stands from the first frame, in the place of the
// sun's own year, and the clock by any body opens it: "it's all different ... should be the same", 26 Dec). Holds: never open by itself, one icon as big and as light
// as the other two in the log, Mind and on the Earth, the same day in all three, what is above it follows, closing leaves the page as it
// was, and it scrolls evenly at a phone's speed. Run: THREE_DIR=… sh tools/with-server.sh node tools/timeline-check.cjs
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR || '/tmp/exodia-tools/node_modules/three';
if (!fs.existsSync(THREE)) { console.log('Timeline check skipped: no three.js in THREE_DIR'); process.exit(0); }
const T0 = Date.parse('2026-12-26T12:00:00Z'), iso = (back, from = T0) => new Date(from - back * 86400000).toISOString().slice(0, 10);
const LIFTS = [['Bench Press', 80], ['Squat', 110], ['Deadlift', 140], ['Overhead Press', 50], ['Barbell Row', 70], ['Leg Press', 150], ['Barbell Curl', 35], ['Lat Pulldown', 60], ['Triceps Pushdown', 30], ['Seated Leg Curl', 40]];
const logOf = (days, from = T0) => { const sessions = []; for (let back = 1; back <= days; back += 2) { const grown = 1 + (1 - back / days) * 0.5; sessions.push({ date: iso(back, from), exercises: LIFTS.filter((_, at) => (at + (back >> 1)) % 3 === 0).map(([name, kg]) => ({ name, sets: [8, 6, 5].map((reps) => ({ kg: String(Math.round(kg * grown)), reps: String(reps) })) })) }); } return JSON.stringify({ version: 1, deviceId: 'time', name: 'Alex', started: true, bests: {}, log: [], sessions, body: { kg: 84, cm: 182, sex: 'male', birth: 1992 } }); };
const SPOT = { name: 'Stockholm', land: 'SE', lat: 59.343, lon: 18.0497, m: 12, by: 'phone', address: 'Odengatan 60' }; /* made up */
const NOTES = [['Sick, fever and no training 2-7 Nov', 'training', 40], ['Flight Stockholm to Rome 6 Sep 2026, back 10 Sep', 'finds', 120], ['Good ramen at Odenplan', 'finds', 30], ['Sara likes tulips', 'people', 12], ['Buy chalk', 'todo', 3], ['The bakery with the green door', 'thoughts', 75, SPOT], ['A lamp made of maps', 'ideas', 61, SPOT]];
const failed = [], hold = (name, ok, more = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${!ok && more !== '' ? `: ${typeof more === 'string' ? more : JSON.stringify(more)}` : ''}`); if (!ok) failed.push(name); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const open = async ({ admin = true, days = 300, notes = NOTES, figure = true, wide = 393, tall = 852, clock = true } = {}) => {
    const context = await browser.newContext({ viewport: { width: wide, height: tall }, hasTouch: wide < 1000, isMobile: wide < 1000, serviceWorkers: 'block', timezoneId: 'Europe/Stockholm' }), page = await context.newPage();
    page.errors = []; page.on('pageerror', (error) => page.errors.push(error.message));
    if (clock) await page.clock.setFixedTime(new Date(T0));
    await context.addInitScript((log) => { if (localStorage.getItem('exodia.v1')) return; localStorage.setItem('exodia.v1', log); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, logOf(days, clock ? T0 : Date.now()));
    await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
    if (figure) await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
    await context.route('**/api/**', (route) => { const url = route.request().url(); route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d'] } : /letter/.test(url) ? { letters: [] } : { admin, cursor: 1, sessions: [], meta: null }) }); });
    await page.goto(`${process.env.BASE}/#/`);
    if (admin) await page.waitForFunction("window.__exodiaBooted && view.isAdmin && notesOn() && doorsOn()", null, { timeout: 60000 }); else await page.waitForFunction('window.__exodiaBooted');
    if (admin && figure) await page.waitForFunction('body3d?.brainState?.().ready', null, { timeout: 60000 });
    if (admin) await page.evaluate((list) => { openNotes(); notes = list.map(([text, place, back, spot], at) => { const note = wholeNote({ id: `m${at}`, text, place, at: Date.now() - back * DAY, moved: true, ...(spot ? { spot } : {}) }); if (place !== 'todo') dateNote(note); return note; }); saveNotes(); beadsNow(); render(); }, notes);
    return page;
  };
  const icons = (page) => page.evaluate(() => [...document.querySelectorAll('.dock .door')].map((one) => { const box = one.querySelector('svg').getBoundingClientRect(); return [Math.round(box.width), Math.round(box.height), Math.round(box.top), getComputedStyle(one).color].join(); }));
  /* Marcus, 1 Jan: "always home is like the most important thing. We can't have calendar then home or calendar then brain then home" */
  const order = (page) => page.evaluate(() => [...document.querySelectorAll('.dock .door')].map((one) => one.dataset.door === 'log' ? 'home' : one.dataset.door || 'calendar').join(' '));
  const stands = async (page, where, want) => { const is = await order(page); hold(`${where}: the icons stand as ${want}`, is === want, is); };
  const tap = async (page, what, wait = 900) => { await page.click(`.dock ${what}`); await page.waitForTimeout(wait); };
  const to = async (page, day, wait = 1400) => { await page.evaluate((iso) => { time.scroll.scrollLeft = daysBetween(time.from, iso) * time.per + 1; }, day); await page.waitForTimeout(wait); };

  const everyone = async () => {
    const page = await open({ admin: false, figure: false });
    hold('a friend has no timeline', await page.evaluate(() => !document.querySelector('[data-time]') && !time));
    await page.context().close();
  };
  const phone = async () => {
    const page = await open();
    hold('it is never open by itself', await page.evaluate(() => !time && !document.querySelector('.timeline')));
    let look = await icons(page); hold('the log: three icons, same size, height and colour', look.length === 3 && new Set(look).size === 1, look); await stands(page, 'the log', 'calendar brain earth');
    await page.evaluate(() => { location.hash = '#/trends'; }); await page.waitForTimeout(1200); await page.click('.body3dExpand'); await page.waitForTimeout(900);
    hold('the big body opens without it', await page.evaluate(() => view.body3dOpen && !time)); await page.click('.body3dClose'); await page.waitForTimeout(900);
    const was = await page.evaluate(() => { scrollPage(120); return [document.querySelector('.dock .prompt').getBoundingClientRect().bottom, scroller().scrollTop, body3dSig]; });
    await tap(page, '[data-time="open"]');
    hold('the icon opens it on today, your body above it and the box in reach', await page.evaluate(() => time?.host === 'log' && time.body && view.time === todayIso() && document.elementFromPoint(60, document.querySelector('.dock .prompt').getBoundingClientRect().top + 20).closest('.dock') !== null));
    hold('the box did not move', await page.evaluate((top) => document.querySelector('.dock .prompt').getBoundingClientRect().bottom === top, was[0]), await page.evaluate((top) => [top, document.querySelector('.dock .prompt').getBoundingClientRect().bottom], was[0]));
    await to(page, '2026-11-05');
    let said = await page.evaluate(() => ({ day: time.says.day.innerText.trim(), note: time.says.more.querySelector('.timeNote').innerText.trim(), sun: time.says.sun.innerText, kg: time.says.kg.innerText, level: time.says.level.innerText, bands: time.bands.map((one) => one.word).join(), sig: body3dSig }));
    hold('5 Nov: the day, the sick note, the sun, the lift and the level', /5 Nov/.test(said.day) && /^Sick/.test(said.note) && /^Sun 8 h/.test(said.sun) && /^Bench \d+ kg$/.test(said.kg) && /\d\.\d$/.test(said.level), said);
    hold('sick days and the trip lie over it', said.bands === 'Rome,Sick', said.bands);
    hold('the body is the one of that day', said.sig !== was[2]);
    await page.evaluate(() => render()); await page.waitForTimeout(400);
    hold('a redraw leaves it as it is', await page.evaluate((sig) => view.time === '2026-11-05' && body3dSig === sig && document.querySelectorAll('.timeline').length === 1, said.sig));
    await page.click('.timeKg'); hold('a tap changes the lift', /^Squat/.test(await page.innerText('.timeKg')));
    await tap(page, '[data-time="open"]', 1400);
    await page.waitForFunction("!document.querySelector('.body3dOver.on')", null, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(200);
    hold('the same icon closes it, and the page is as it was', await page.evaluate(([top, scroll]) => !time && !view.body3dOpen && !document.querySelector('.timeline, .body3dOver.on') && !/time(On|Body|Dock)/.test(document.documentElement.className) && document.querySelector('.dock .prompt').getBoundingClientRect().bottom === top && scroller().scrollTop === scroll, was), [was.slice(0, 2), await page.evaluate(() => [document.documentElement.className, Boolean(time), view.body3dOpen, document.querySelector('.dock .prompt').getBoundingClientRect().bottom, scroller().scrollTop])]);
    hold('today\'s body is back', await page.evaluate((sig) => body3dSig === sig, was[2]));
    await tap(page, '[data-time="open"]'); await page.click('.body3dClose'); await page.waitForTimeout(1200);
    hold('the cross of the body closes both', await page.evaluate(() => !time && !view.body3dOpen && !document.querySelector('.timeline')));
    await tap(page, '[data-time="open"]'); await page.click('.timeDay', { timeout: 1500 }).catch(() => {}); await to(page, '2026-12-23'); { const strip = await page.evaluate(() => { const box = document.querySelector('.timeStrip').getBoundingClientRect(); return { x: box.left + box.width / 2 + 30, y: box.top + box.height * 0.45 }; }); await page.mouse.click(strip.x, strip.y); } await page.waitForTimeout(1500); /* anywhere on the bar of the day (Marcus, 28 Dec) */
    hold('a tap on the day opens that day', await page.evaluate(() => !time && view.route === 'trends' && view.visitOpen === '2026-12-23'));
    await page.evaluate(() => { location.hash = '#/'; }); await page.waitForTimeout(800); await tap(page, '[data-time="open"]'); await to(page, '2026-11-05');
    await page.evaluate(() => { window.before = true; history.replaceState(null, '', '/#/'); reloadInPlace(); }).catch(() => {}); await page.waitForTimeout(1500); await page.waitForFunction('!window.before && window.__exodiaBooted', null, { timeout: 30000 }); await page.waitForFunction("typeof time !== 'undefined' && time?.body", null, { timeout: 30000 }).catch(() => {});
    hold('a new version loading leaves it open on the same day', await page.evaluate(() => Boolean(time?.body) && view.time === '2026-11-05' && time.x > 0 && timeAt() === '2026-11-05'), await page.evaluate(() => [view.time, Boolean(time?.body)]));
    await tap(page, '[data-time="open"]', 1500); await tap(page, '[data-time="open"]'); await page.evaluate(() => { location.hash = '#/you'; }); await page.waitForTimeout(1200);
    hold('another page closes it', await page.evaluate(() => !time && !view.time && !document.querySelector('.timeline, .body3dOver.on')));
    hold('no errors in the log', !page.errors.length, page.errors);
    await page.context().close();
  };
  // The clock by the body (See how you grew) opens the same strip: on Trends, in full screen, on a friend's page, in the dark. The Earth has it by itself.
  const clocks = async () => {
    const page = await open(), clock = async (wait = 1000) => { await page.evaluate(() => document.querySelector('.b3dTools.openTools [data-action="grow-open"], [data-action="grow-open"]').click()); await page.waitForTimeout(wait); };
    await page.evaluate(() => { location.hash = '#/trends'; }); await page.waitForTimeout(1200);
    await clock(); hold('the clock on Trends opens the timeline, never a strip of its own', await page.evaluate(() => time?.body && !document.querySelector('.grow .growStrip')));
    await tap(page, '[data-time="open"]', 1200); hold('and the icon closes it, the page is back', await page.evaluate(() => !time && !view.body3dOpen));
    await page.waitForFunction("!document.querySelector('.body3dOver.on')", null, { timeout: 8000 }).catch(() => {});
    await page.click('.body3dExpand'); await page.waitForTimeout(900); await clock(); hold('full screen: it opens under the body', await page.evaluate(() => time?.body && time.full));
    await tap(page, '[data-time="open"]'); hold('and closing leaves the body in full screen, the box put away', await page.evaluate(() => !time && view.body3dOpen && !document.documentElement.classList.contains('timeDock'))); await page.click('.body3dClose'); await page.waitForTimeout(1000);
    const friend = { handle: 'bbbbbbbbbbbbbbbb', name: 'Friend', shares: { recovery: true, strength: true, workouts: true }, body: { kg: 75, sex: 'male', cm: 180, exact: true }, sessions: [], tops: [], climbs: Array.from({ length: 60 }, (_, at) => ({ name: ['Bench Press', 'Squat', 'Deadlift'][at % 3], date: iso(300 - at * 4), set: { kg: 50 + at, reps: 5 } })) };
    await page.evaluate((one) => { keepSocial({ me: { name: 'T', handle: 'aaaaaaaaaaaaaaaa', shares: {} }, friends: [one], requests: [], asked: [], plans: [], notices: [] }); location.hash = `#/friend/${one.handle}`; }, friend); await page.waitForTimeout(1500);
    await clock(1400); await to(page, iso(100)); const said = await page.evaluate(() => ({ body: time?.figure, notes: time?.dots.length, bands: time?.bands.length, day: time?.says.day.disabled, kg: time?.says.kg.innerText, mine: Math.round(timePoints(timeLift()).filter(([day]) => day <= view.time).at(-1)[1]) }));
    hold("a friend's page: their days and body, none of your notes, no door to your day", said.body && !said.notes && !said.bands && said.day && !said.kg.includes(String(said.mine)), said);
    await page.evaluate(() => timeClose()); await page.waitForTimeout(900); await page.evaluate(() => { location.hash = '#/'; }); await page.waitForTimeout(800);
    await page.evaluate(() => mindGo()); await page.waitForFunction('view.brain && !veilBusy'); await page.waitForTimeout(600); await page.evaluate(() => brainBody()); await page.waitForTimeout(700);
    await clock(); hold('the whole body in the dark: the same strip', await page.evaluate(() => time?.host === 'body' && time.figure && document.documentElement.classList.contains('timeBody')));
    await clock(); hold('and the clock closes it', await page.evaluate(() => !time && view.brain?.body && view.body3dOpen)); await page.evaluate(() => brainBack()); await page.waitForTimeout(500);
    await page.evaluate(() => doorGo('earth')); await page.waitForFunction('earth && !veilBusy', null, { timeout: 20000 }); await page.waitForTimeout(900);
    hold('the Earth: the timeline stands there by itself, on its day', await page.evaluate(() => time?.host === 'earth' && view.time === todayIso() && !document.querySelector('.earthYear')));
    hold('the Earth: every word fits', await page.evaluate(() => [...document.querySelectorAll('.earthSays > *')].every((one) => one.getBoundingClientRect().right <= innerWidth - 12)));
    const day = await page.evaluate(() => { earthMove(earthMoment('2029-06-21', 720)); return new Promise((done) => setTimeout(() => done([view.time, timeAt()]), 500)); }); hold('years ahead the strip goes along', day.every((one) => one === '2029-06-21'), day);
    await page.evaluate(() => earthClose()); await page.waitForFunction('!earth && !veilBusy', null, { timeout: 20000 }); await page.waitForTimeout(500);
    hold('back in Mind it is closed: you never opened it there', await page.evaluate(() => !time && !view.time));
    hold('no errors by the clocks', !page.errors.length, page.errors);
    await page.context().close();
  };
  // Mind with the strip open, then the whole body (Marcus, 28 Dec: "It got squished and became narrow"): the picture is never stretched
  // into its new room, and the strip goes along at once, on the same day, on the phone and on the computer.
  const whole = () => Promise.all([[393, 852], [1440, 900]].map(async ([wide, tall]) => {
    const page = await open({ wide, tall }), drawn = () => page.evaluate(() => { const one = document.querySelector('.body3dOver canvas'), box = one.getBoundingClientRect(); return (box.width / box.height) / (one.width / one.height); });
    const even = async (name) => { const by = await drawn(); hold(`${wide}: ${name}, never stretched`, Math.abs(by - 1) < 0.01, by.toFixed(3)); };
    await page.evaluate(() => mindGo()); await page.waitForFunction('view.brain && !veilBusy'); await page.waitForTimeout(600);
    await tap(page, '[data-time="open"]'); await to(page, '2026-11-05'); await even('the brain above the strip');
    await page.evaluate(() => brainBody()); await page.waitForTimeout(600); await even('the whole body above it');
    hold(`${wide}: the strip went along, the body is the one of that day`, await page.evaluate(() => time?.host === 'body' && time.figure && view.time === '2026-11-05'), await page.evaluate(() => [time?.host, view.time]));
    await page.evaluate(() => brainBack()); await page.waitForTimeout(900); await even('back at the brain');
    hold(`${wide}: and still that day`, await page.evaluate(() => time?.host === 'brain' && view.time === '2026-11-05'), await page.evaluate(() => [time?.host, view.time]));
    hold(`${wide}: no errors`, !page.errors.length, page.errors); await page.context().close();
  }));
  const places = async () => {
    const page = await open();
    await page.evaluate(() => mindGo()); await page.waitForFunction('view.brain && !veilBusy'); await page.waitForTimeout(900);
    let look = await icons(page); hold('Mind: three icons, all the same', look.length === 3 && new Set(look).size === 1, look); await stands(page, 'Mind', 'home calendar earth');
    await tap(page, '[data-time="open"]');
    hold('Mind: every note is still there when it opens', await page.evaluate(() => time?.host === 'brain' && beadList().length === brainNotes().length));
    await to(page, '2026-11-05'); hold('Mind: the notes you had by that day', await page.evaluate(() => beadList().map(({ id }) => id).sort().join() === 'm0,m1,m5,m6'), await page.evaluate(() => beadList()));
    await tap(page, '[data-door="earth"]', 0); await page.waitForFunction('earth && !veilBusy', null, { timeout: 20000 }); await page.waitForTimeout(1200);
    hold('it goes along to the Earth, on the same day', await page.evaluate(() => time?.host === 'earth' && view.time === '2026-11-05' && earthClock(earth.at).iso === '2026-11-05'), await page.evaluate(() => [view.time, earthClock(earth.at).iso]));
    look = await icons(page); hold('the Earth: three icons, all the same', look.length === 3 && new Set(look).size === 1, look); await stands(page, 'the Earth', 'home calendar brain');
    await to(page, '2026-06-21'); hold('the Earth turns to the day you scroll to', await page.evaluate(() => earthClock(earth.at).iso === '2026-06-21'));
    await page.click('.earthNow'); await page.waitForTimeout(600); hold('Back to now takes the strip along', await page.evaluate(() => view.time === todayIso() && timeAt() === todayIso()), await page.evaluate(() => [view.time, timeAt()]));
    await tap(page, '[data-time="open"]'); hold('the Earth: closed, the date stands by the sun again', await page.evaluate(() => !time && getComputedStyle(document.querySelector('.earthSays h2')).visibility === 'visible'));
    await tap(page, '[data-time="open"]'); await to(page, '2026-11-05'); await page.click('.timeNote'); await page.waitForFunction('!earth && !veilBusy', null, { timeout: 20000 }); await page.waitForTimeout(900);
    hold('a tap on the note opens it in Mind', await page.evaluate(() => !time && view.brain?.note === 'm0'), await page.evaluate(() => view.brain));
    hold('no errors in Mind or on the Earth', !page.errors.length, page.errors);
    await page.context().close();
  };
  // Marcus, 28 Dec: "show straight under, like everything ... Open the day, open that note", "Scrolling it back and forth around should also move the
  // brain around", "Earth and the map ... moving to whatever you were when you did that", "You can get from anywhere to anywhere".
  const connected = async () => {
    const page = await open(), look = () => page.evaluate(() => ({ day: view.time, rows: [...document.querySelectorAll('.timeline .timeLift, .timeline .timeRow')].map((one) => one.innerText.replace(/\s+/g, ' ').trim()), high: time?.says.more.offsetHeight, top: Math.round(time?.box.getBoundingClientRect().top) }));
    await tap(page, '[data-time="open"]'); await to(page, '2026-12-23'); const full = await look(), order = await page.evaluate(() => timeLifted(sessionFor(view.time)).map((one) => Boolean(one.pr)));
    hold('the day stands under it: every lift, a PR first, and its note', full.rows.length === order.length + 1 && / PR /.test(full.rows[0]) && order.join() === [...order].sort((a, b) => b - a).join() && full.rows.some((one) => /Buy chalk/.test(one)), full.rows);
    hold('a to-do there has its own checkbox', await page.evaluate(() => Boolean(document.querySelector('.timeline .noteTick[data-tick="m4"]'))));
    await to(page, '2026-12-24'); const rest = await look(); hold('nothing that day: the nearest day before and after', rest.rows.length === 2, rest.rows);
    hold('nothing moves whatever a day holds', rest.high === full.high && rest.top === full.top, [full.high, rest.high, full.top, rest.top]);
    await page.click('.timeMore [data-time="go"]'); await page.waitForTimeout(900); hold('and a tap goes there', (await look()).day === '2026-12-23', (await look()).day);
    const line = await page.evaluate(() => { const at = document.querySelector('.timeline .grabber').getBoundingClientRect(); return [at.left + at.width / 2, at.top + 14]; }), stage = () => page.evaluate(() => document.documentElement.style.getPropertyValue('--timeH')), before = await stage();
    await page.mouse.move(...line); await page.mouse.down(); for (let up = 0; up <= 40; up += 8) await page.mouse.move(line[0], line[1] - up); await page.waitForTimeout(250); await page.mouse.up(); await page.waitForTimeout(400);
    hold('the line drags the day higher, the body stays as it was', (await look()).high > full.high + 20 && await stage() === before, [full.high, (await look()).high, before, await stage()]);
    await page.evaluate(() => { view.sheetDragged = 0; }); /* the clock stands still here */ await page.click('.timeline .grabber'); await page.waitForTimeout(600); hold('a tap on the line puts it back', (await look()).high === full.high, (await look()).high);
    await tap(page, '[data-time="open"]', 1400);
    await page.evaluate(() => mindGo()); await page.waitForFunction('view.brain && !veilBusy'); await page.waitForTimeout(700); await tap(page, '[data-time="open"]');
    await page.evaluate(() => { window.looks = []; const { brainLook } = body3d; body3d.brainLook = (part) => { looks.push(BRAIN_PARTS[part].id); brainLook(part); }; });
    await to(page, '2026-10-14', 500); await to(page, '2026-10-28', 500); hold('Mind: the brain turns to what was added last, also between two notes', (await page.evaluate(() => looks.join())) === 'thoughts,ideas', await page.evaluate(() => looks.join()));
    await page.evaluate(() => brainTap({ note: 'm4' })); await page.waitForTimeout(300); const gone = await page.evaluate(() => { brainTap({ note: 'm5' }); return Boolean(time); }); await page.waitForTimeout(1200);
    hold("Mind: a note's dot brings its day under the strip", gone && (await look()).day === '2026-10-12' && await page.evaluate(() => /bakery/.test(document.querySelector('.timeline .timeRow.on')?.innerText)), await look());
    await tap(page, '[data-time="open"]'); await page.evaluate(() => mindNote(brainNotes().find((one) => one.id === 'm5'))); await page.waitForTimeout(1200);
    await page.evaluate(() => { const button = document.createElement('button'); button.dataset.dayGo = '2026-10-12'; button.dataset.note = 'm5'; document.body.append(button); button.click(); button.remove(); }); await page.waitForTimeout(900);
    hold('Mind: See the day under a note opens the strip there, you stay in Mind', await page.evaluate(() => Boolean(view.brain) && time?.host === 'brain' && view.time === '2026-10-12'));
    await page.click('.timeline .timePlace'); await page.waitForFunction('earth && !veilBusy', null, { timeout: 20000 }); await page.waitForTimeout(700);
    hold('the place of a note opens the map there, on its day', await page.evaluate(() => time?.host === 'earth' && view.time === '2026-10-12' && earthApart(earth.cam, { lat: 59.343, lon: 18.0497 }) < 0.05 && earth.cam.s > 8), await page.evaluate(() => [view.time, earth.cam]));
    await page.evaluate(() => { const hit = ground.taps.find(({ group }) => group.all.some((at) => ground.points[at].spot)); groundTap([hit.x, hit.y]); }); await page.waitForTimeout(700);
    hold('a tap on a place says every time you were there', await page.evaluate(() => [...document.querySelectorAll('.placeTime')].map((one) => one.dataset.tripDay).join()) === '2026-10-26,2026-10-12', await page.evaluate(() => [...document.querySelectorAll('.placeTime')].map((one) => one.innerText)));
    await page.click('.placeTime[data-trip-day="2026-10-26"]'); await page.waitForTimeout(1300);
    hold('and a tap on one brings its day, with what you wrote', await page.evaluate(() => view.time === '2026-10-26' && earthClock(earth.at).iso === view.time && document.querySelector('.placeTime.on')?.dataset.tripDay === view.time && /lamp/.test(document.querySelector('.timeMore').innerText)), await look());
    await page.evaluate(() => earthWhole()); await page.waitForTimeout(1700); await to(page, '2026-09-07', 2200);
    hold('the map goes to where you were that day', await page.evaluate(() => Math.abs(earth.cam.lat - 41.9) < 0.5 && Math.abs(earth.cam.lon - 12.5) < 0.5 && earth.cam.s > 1), await page.evaluate(() => earth.cam));
    const was = await page.evaluate(() => JSON.stringify(earth.cam)); await to(page, '2026-07-07', 1300); hold('a day without a place leaves the map where it is', await page.evaluate(() => JSON.stringify(earth.cam)) === was);
    hold('no errors on the way', !page.errors.length, page.errors);
    await page.context().close();
  };
  // A 3-year log and 300 notes at a phone's speed (4x slower), without the figure: its drawing is the graphics' work on a phone.
  const even = async () => {
    const page = await open({ days: 1100, figure: false, clock: false, notes: Array.from({ length: 300 }, (_, at) => [`A thought about day ${at}`, ['thoughts', 'finds', 'people', 'ideas'][at % 4], 1 + at * 3.4]) });
    await page.waitForFunction('prWarmAt > 0', null, { timeout: 20000 }).catch(() => {}); await page.waitForFunction('prWarmAt < 0', null, { timeout: 30000 }); await page.waitForTimeout(1500); /* Home has worked out the PRs in its quiet moments, as it does for Trends */
    const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const opened = await page.evaluate(() => { const from = performance.now(); timeOpen(); void time.box.offsetHeight; return performance.now() - from; });
    await page.waitForTimeout(2500);
    /* Without a graphics card here every frame is painted by the processor, so frames are only counted beside See how you grew, which runs well on his phone. What the page itself does is measured as it is. */
    const run = (what, where = page) => where.evaluate((name) => new Promise((done) => {
      const long = [], eye = new PerformanceObserver((list) => long.push(...list.getEntries().map((one) => Math.round(one.duration)))); eye.observe({ entryTypes: ['longtask'] });
      const scroll = document.querySelector(name); let from = 0, frames = 0;
      const step = (now) => { from ||= now; frames += 1; if (now - from > 4000) { eye.disconnect(); done({ long, frames }); return; } scroll.scrollLeft -= 9; requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }), what);
    const strip = await run('.timeScroll');
    await page.context().close();
    /* the old strip is still there for friends without the betas: their page, the same log, the same speed */
    const old = await open({ admin: false, days: 1100, figure: false, clock: false }); await old.evaluate(() => { location.hash = '#/trends'; }); await old.waitForTimeout(4000);
    await (await old.context().newCDPSession(old)).send('Emulation.setCPUThrottlingRate', { rate: 4 }); await old.evaluate(() => { view.muscleMode = 'strength'; view.growOpen = growKey(); render(); }); await old.waitForTimeout(1500);
    const grow = await run('.growScroll', old);
    console.log(`     opens in ${Math.round(opened)} ms; ${strip.frames} frames in 4 s, See how you grew ${grow.frames}`);
    hold('it opens at once on a slow phone', opened < 300, Math.round(opened));
    const held = (one) => one.long.reduce((sum, ms) => sum + ms, 0); hold('it never keeps the page busier than See how you grew does', held(strip) <= held(grow), [held(strip), held(grow)]);
    hold('it runs at least as evenly as See how you grew', strip.frames >= grow.frames * 0.9, [strip.frames, grow.frames]);
    await old.context().close();
  };
  const wanted = process.argv.slice(2), jobs = { everyone, phone, places, clocks, whole, connected, even };
  for (const [name, job] of Object.entries(jobs)) if (!wanted.length || wanted.includes(name)) await job().catch((error) => hold(name, false, error.message.split('\n').slice(0, 3).join(' ')));
  await browser.close();
  console.log(failed.length ? `Timeline check: ${failed.length} failed` : 'Timeline check passed'); process.exit(failed.length ? 1 : 0);
})();

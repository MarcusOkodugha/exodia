// What was lifted but never logged (tonsRule in public/js/02-history.js): on Marcus's user only, by his own weights until its letter is there, and only tonnes and the
// calendar's shades change, each accessory counts once, days from before the log come to the share asked for, and nobody else has it.
//   sh tools/with-server.sh node tools/tons-check.cjs      Every number here is made up.
const { chromium } = require('playwright');
let fails = 0; const say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : JSON.stringify(more).slice(0, 500)); };
(async () => {
  const lift = (name, kg, reps, sets = 1) => ({ name, sets: Array.from({ length: sets }, () => ({ kg: String(kg), reps: String(reps) })) });
  const sessions = [
    { date: '2025-05-01', exercises: [lift('Bench Press', 100, 10)] },
    { date: '2026-02-02', exercises: [], cardio: 40 },
    { date: '2026-11-03', exercises: [lift('Bench Press', 100, 10)], accessories: 30 },
    { date: '2026-11-05', exercises: [lift('Hammer Curl', 10, 10), lift('Leg Curl', 50, 10), lift('T-Bar Row', 50, 10)], accessories: 60 },
    { date: '2026-12-01', exercises: [lift('Squat', 100, 10, 2)], accessories: 0 }];
  const visits = { '2025-06-01': { place: 'Gym', minutes: 60 }, '2026-01-10': { place: 'Gym', title: 'Chest', level: 'light' }, '2026-01-12': { place: 'Gym', title: 'Legs', level: 'medium' }, '2026-01-14': { place: 'Gym', title: 'Back', level: 'heavy' }, '2026-01-16': 'Gym', '2026-01-18': { place: 'Lake', title: 'Cycling', level: 'heavy' }, '2026-02-02': 'Gym', '2026-03-01': { place: 'Gym', removed: true }, '2026-10-20': 'Gym' };
  const log = JSON.stringify({ version: 1, deviceId: 'tons-check', name: 'Tons test', started: true, bests: {}, log: [], sessions, visits, body: { kg: 80, cm: 180, sex: 'male' } });
  const rule = { from: '2026-01-01', before: '2026-10-01', like: ['2026-11-01', '2026-12-31'], parts: { triceps: 100, biceps: 200, side: 300, back: 400 }, share: [0.5, 0.7, 0.8] };
  let letters = [], down = false, admin = false; const browser = await chromium.launch(), sent = [], errors = [];
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, serviceWorkers: 'block', timezoneId: 'Europe/Stockholm' });
  await context.clock.install({ time: new Date('2026-12-29T12:00:00+01:00') }); await context.clock.resume();
  await context.addInitScript((data) => { if (!localStorage.getItem('exodia.v1')) { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); } }, log);
  await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
  await context.route('**/api/**', (route) => { const url = route.request().url(); sent.push(url);
    if (/letter/.test(url)) return down ? route.fulfill({ status: 404, contentType: 'application/json', body: '{"error":"Not found"}' }) : route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ letters }) });
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: [] } : { admin, cursor: 1, sessions: [], meta: null }) }); });
  let page = null; const open = async () => { await page?.close(); page = await context.newPage(); page.on('pageerror', (error) => errors.push(error.message)); await page.goto(`${process.env.BASE}/#/`); await page.waitForFunction('window.__exodiaBooted'); await page.waitForTimeout(4500); };
  const look = () => page.evaluate(() => ({ year: liftedBetween('2026-01-01', '2026-12-31'), last: liftedBetween('2025-01-01', '2025-12-31'), days: Object.fromEntries([...calendarDays().all].map(([date, { volume }]) => [date, volume])), own: calendarDays().days.size, unlogged: Object.fromEntries(unloggedDays()),
    log: JSON.stringify([state.sessions, state.visits, state.bests]), rest: JSON.stringify([state.sessions.map((session) => session.exercises.map(({ name }) => [hasPr(session, name), topEstimate(session.exercises.find((one) => one.name === name))])), muscleLevels(), muscleLoad(), exodiaHistory().days, growDays()]), head: dayTonnes(sessionFor('2026-11-03')), notes: notesOn() ? (openNotes(), notes.length) : 0 }));
  await open(); const before = await look();
  say(before.year === 4100 && before.head === '1.0 t' && !Object.keys(before.unlogged).length, 'for anyone else only what is logged counts', before);
  say(await page.evaluate(() => { const box = document.createElement('div'); box.innerHTML = renderCalendar(); return !box.querySelector('.tonsSum, .tonsWhy'); }), 'nobody else has the sum');
  admin = true; await open(); say(await page.evaluate(() => { location.hash = '#/trends'; return true; }) && await page.waitForSelector('.trendsPage .tonsSum').then((one) => one.textContent()) !== '4.1 t in 2026', 'an app that hears only now that it is his shows the whole total at once'); await page.evaluate(() => { location.hash = '#/'; });
  letters = [{ id: 'made-up-0001', tons: rule }]; await open(); const after = await look();
  /* 3 Nov: 1000 + all 1000. 5 Nov: 1100 + (100 + 300) × 2. 1 Dec: 2000. An average of 1967 */
  say(after.days['2026-11-03'] === 2000 && after.days['2026-11-05'] === 1900 && after.days['2026-12-01'] === 2000, 'accessories count by their minutes, and one that is logged counts once', after.days);
  const got = after.unlogged, list = Object.values(got), average = (2000 + 1900 + 2000) / 3;
  say(Object.keys(got).join() === '2026-01-10,2026-01-12,2026-01-14,2026-01-16', 'only training days from before the log without lifts: no cycling, no cardio day, none taken out, no other year', got);
  say(Math.abs(list.reduce((sum, kg) => sum + kg, 0) / list.length / average - 0.7) < 0.01 && list.every((kg) => kg >= average * 0.5 - 1 && kg <= average * 0.8 + 1), 'they come to 70% of an average day, each between 50 and 80%', [got, average]);
  say(Math.abs(got['2026-01-16'] / average - 0.05 - got['2026-01-12'] / 1950) < 0.002, 'a day that says what it was counts as that kind of day does now', got);
  say(got['2026-01-10'] < got['2026-01-12'] && got['2026-01-12'] < got['2026-01-14'], 'a harder day weighs more', got);
  say(Math.abs(after.year - 5900 - list.reduce((sum, kg) => sum + kg, 0)) < 1 && after.last === before.last, 'the year is the sum of its days, another year is as it was', [after.year, after.last]);
  say(after.head === '2.0 t', 'a day shows its tonnes without a ~, also when some of it was not logged', after.head);
  say(after.log === before.log && after.rest === before.rest && after.own === before.own && after.notes === before.notes, 'the log, PRs, e1RM, levels, recovery, Exodia and notes are untouched', [before.notes, after.notes]);
  say(await page.evaluate(() => asPerson({ ...state }, () => liftedBetween('2026-01-01', '2026-12-31'))) === 4100, 'nothing of it on a friend');
  say(sent.some((url) => /got=made-up-0001/.test(url)), 'the letter is told that it arrived');
  await page.evaluate(() => { location.hash = '#/trends'; }); await page.waitForSelector('.calDay[data-date="2026-01-14"]', { state: 'attached' });
  const cell = await page.evaluate(() => ['2026-01-10', '2026-01-14'].map((date) => { const one = document.querySelector(`.calDay[data-date="${date}"]`); return [Number(/shade(\d)/.exec(one.className)[1]), one.title]; }));
  say(cell[0][0] < cell[1][0] && cell.every(([, title]) => /· \d/.test(title) && !title.includes('~')), 'the calendar shades them by their tonnes and says so', cell);
  /* the Wrap's hours: 2 Feb has 40 minutes of cardio and a visit without a time, so the average (60), as the others; 5 Dec only 25 minutes of cardio */
  const spent = await page.evaluate(() => { state.sessions.push({ date: '2026-12-05', exercises: [], cardio: 25 }); lastSaved = localJson(); growCache = {}; const one = wrapHours({ from: '2026-01-01', to: '2026-12-31' }); return [one.minutes, one.count, one.hours, wrapDays({ from: '2026-01-01', to: '2026-12-31' }).length]; });
  say(spent[1] === spent[3] && spent[0] === (spent[1] - 1) * 60 + 25 && spent[2] === Math.round(spent[0] / 60), 'the hours: a day\'s own time, else your average', spent);
  await page.evaluate(() => { location.hash = '#/trends'; }); await page.waitForSelector('.trendsPage .tonsSum');
  const said = async () => page.evaluate(() => { const [line, box] = ['.tonsSum', '.tonsWhy'].map((one) => document.querySelector(`.trendsPage ${one}`)); return { line: line.textContent, high: Math.round(box.getBoundingClientRect().height), rows: [...box.querySelectorAll('.sumRow b')].map((one) => parseFloat(one.textContent)), at: Math.round(line.getBoundingClientRect().top) }; });
  await page.evaluate(() => document.querySelector('.trendsPage .tonsSum').scrollIntoView({ block: 'center' })); await page.waitForTimeout(300);
  const shut = await said(); await page.click('.trendsPage .tonsSum'); await page.waitForTimeout(500); const wide = await said();
  say(!shut.high && wide.high > 60 && shut.at === wide.at && Math.abs(wide.rows[0] + wide.rows[1] + wide.rows[2] - wide.rows[3]) < 0.16 && wide.line === `${wide.rows[3].toFixed(1)} t in 2026`, 'a tap on the total shows where it comes from, and it adds up', [shut, wide]);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/tons-why.png` });
  down = true; await open(); say((await look()).year === after.year, 'offline or refused, it stays');
  down = false; letters = []; await open(); const gone = await look(); say(gone.unlogged['2026-01-14'] > 0 && gone.days['2026-11-03'] === 2800 && gone.rest === before.rest && gone.log === before.log, 'without the letter, on his user, his own weights say how heavy an accessory is', gone.days);
  say(!errors.length, 'no errors', errors); await browser.close(); console.log(fails ? `${fails} failed` : 'Tons: all good'); process.exit(fails ? 1 : 0);
})();

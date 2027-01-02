// A date you name is the day of the note, everywhere (Marcus, 26 Dec: "Default is when I added it. If I tell you the date, it's that
// date"): what the words say, the calendar, Mind, the time beside it. A to-do stays something for now. Nothing moves while you look.
// Use: sh tools/with-server.sh node tools/dates-check.cjs
const { chromium } = require('playwright');
let fails = 0; const say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : JSON.stringify(more)); };
/* written on Saturday 26 December 2026, 15:00 */
const SAID = [
  ['Flight Stockholm to Rome 5 Sep 2025, back 9 Sep', '2025-09-05', '2025-09-09'], ['Flight Stockholm to Rome 5 Sep', '2026-09-05'], ['Flew ARN-GDN 14 Nov 2025', '2025-11-14'],
  ['Sick 20 Dec', '2026-12-20'], ['I was sick on 12 december', '2026-12-12'], ['Sick 3-5 Dec', '2026-12-03', '2026-12-05'], ['Sick 30 Dec to 2 Jan', '2026-12-30', '2027-01-02'], ['Sjuk igår', '2026-12-25'], ['Was sick yesterday', '2026-12-25'], ['Sick 3 days ago', '2026-12-23'],
  ['Had a fever last Monday', '2026-12-21'], ['Slept badly on Tuesday', '2026-12-22'], ['Ran 5 km with Sara last Friday', '2026-12-25'], ['Var sjuk i måndags', '2026-12-21'], ['2026-12-01 first snow', '2026-12-01'],
  ['Concert 14 June', '2027-06-14'], ['Dinner with Sara 4 Jan', '2027-01-04'], ['Dinner with Sara tomorrow at 19', '2026-12-27'], ['Dinner with Sara 20 Dec was lovely', '2026-12-20'],
  ['Good ramen at Odenplan', '2026-12-26'], ['Sara likes tulips', '2026-12-26'], ['Tax papers must be in by 5 Jan', '2026-12-26'], ['My knee has hurt since 5 Dec', '2026-12-26'], ['Read chapter 12 and 14', '2026-12-26'], ["Yesterday's soup is in the fridge", '2026-12-26'], ['Sara was born 14 March 1990', '2026-12-26'],
  [`${'A long thought about how things are going and what I want to do with it. '.repeat(4)}It started 5 Sep 2025.`, '2026-12-26']
];
(async () => {
  const browser = await chromium.launch(), context = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, timezoneId: 'Europe/Stockholm', serviceWorkers: 'block' }), page = await context.newPage(), errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.clock.install({ time: new Date('2026-12-26T15:00:00+01:00') });
  await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : /letter/.test(route.request().url()) ? { letters: [] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  await context.addInitScript(() => { if (localStorage.getItem('exodia.v1')) return; localStorage.setItem('exodia.v1', JSON.stringify({ version: 1, deviceId: 'dates-check', name: 'Dates test', started: true, bests: {}, log: [], sessions: [{ date: '2026-12-10', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } })); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); });
  await page.goto(`${process.env.BASE}/#/`);
  await page.waitForFunction('window.__exodiaBooted && view.isAdmin && notesOn() && brainOn()', null, { timeout: 60000 });
  const got = await page.evaluate((said) => { openNotes(); return said.map(([text]) => { const note = addNote(text, { onDay: false, forced: 'thoughts' }), { iso, to } = noteOn(note); return [iso, to, note.due ? isoOf(note.due) : '']; }); }, SAID);
  SAID.forEach(([text, iso, to = iso], index) => say(got[index][0] === iso && got[index][1] === to, `"${text.slice(0, 60)}" is on ${iso}${to === iso ? '' : ` to ${to}`}`, got[index]));
  say(got.every(([iso, , due], index) => iso >= '2026-12-26' || !due || SAID[index][0].includes('born')), 'what has been is never also coming up', got);
  /* everywhere: the calendar, the lists, the words beside it */
  const seen = await page.evaluate(() => {
    const at = Date.now(), one = (id, text, back, more = {}) => { const note = wholeNote({ id, at: at - back * 3600000, text, place: 'thoughts', moved: true, ...more }); if (!more.due) dateNote(note); return note; };
    notes = [one('now', 'Good coffee today', 0), one('sick', 'Sick 20 Dec', 1), one('trip', 'Flight Stockholm to Rome 5 Sep 2025', 2, { place: 'finds' }), one('todo', 'Buy a gift 4 Jan', 3, { place: 'todo' }), one('soon', 'Dinner with Sara 4 Jan', 4), one('old', 'Wrote this on Thursday', 48), one('hand', 'Sick 20 Dec', 5, { due: new Date('2026-12-18T00:00').getTime(), dueOk: '20 Dec' }), one('wrong', 'Fever 19 Dec', 6, { due: new Date('2027-12-19T00:00').getTime(), dated: true })];
    saveNotes();
    const on = (iso) => [...(dayNotes().get(iso) || [])].map(({ id }) => id).sort().join(), find = (id) => notes.find((note) => note.id === id);
    view.brain = { sel: null, note: null }; const first = byDay(mindNewest()).map(({ id }) => id).join(); find('now').text = 'Good coffee 1 Dec'; const fresh = addNote('Fever 2 Dec', { onDay: false, forced: 'thoughts' }), then = byDay(mindNewest()).map(({ id }) => (id === fresh.id ? 'fresh' : id)).join(); view.brain = null; orderHere.clear(); const after = byDay(mindNewest()).map(({ id }) => (id === fresh.id ? 'fresh' : id)).join();
    return { today: on('2026-12-26'), sick: on('2026-12-20'), hand: on('2026-12-18'), trip: on('2025-09-05'), jan: on('2027-01-04'), wrong: [on('2026-12-19'), on('2027-12-19'), find('wrong').due || 0], first, then, after, said: ['sick', 'trip', 'todo', 'soon', 'old'].map((id) => noteWhen(find(id))), go: noteActs(find('trip')).match(/data-day-go="([^"]+)"/)[1] };
  });
  say(seen.today === 'todo', 'today holds only what you wrote about today, and the to-do', seen); /* 'now' became 1 Dec above */
  say(seen.sick === 'sick' && seen.hand === 'hand' && seen.trip === 'trip', 'each on its day in the calendar, by hand too', seen);
  say(seen.jan === 'soon,todo', 'a to-do is also on its day', seen.jan);
  say(seen.wrong[0] === 'wrong' && !seen.wrong[1] && !seen.wrong[2], 'one read as next year before is put right', seen.wrong);
  say(seen.first === 'now,todo,soon,old,sick,wrong,hand,trip', 'a part and Home go by the day; what is coming waits where it was written', seen.first);
  /* Newest itself goes by when you last touched a note (Marcus, 26 Dec): tools/mind-check.cjs */
  say(seen.then === `fresh,${seen.first}`, 'nothing moves while you are in Mind', seen.then);
  say(seen.after === 'todo,soon,old,sick,wrong,hand,fresh,now,trip', 'the next time each stands on its day', seen.after);
  say(seen.said.join() === '20 Dec,5 Sept 2025,4 Jan,4 Jan,Thu 24 Dec' && seen.go === '2025-09-05', 'beside a note stands its day, and See the day goes there', [seen.said, seen.go]);
  await page.evaluate(() => dayGo('2025-09-05', 'trip')); await page.waitForTimeout(100); await page.clock.runFor(1500);
  say(await page.evaluate(() => { const day = document.querySelector('.calDay.picked'), card = document.querySelector('.dayAll'); return Boolean(day && card?.textContent.includes('Rome')); }), 'and the calendar opens on that day with the note under it');
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/dates-day.png` });
  /* New Year has passed (Marcus, 2 Jan 2027): a time that began in December is that December, and recent days stand without their year */
  await page.clock.setSystemTime(new Date('2027-01-01T15:00:00+01:00'));
  const turned = await page.evaluate(() => ({ spans: ['Sick 28 Dec to 2 Jan', 'Flight Stockholm to Rome 20 Feb, back 24 Feb', 'Away 20 Dec to 3 Jan 2028', 'Skiing 3 Jan to 8 Jan'].map((text) => { const note = addNote(text, { onDay: false, forced: 'thoughts' }), { iso, to } = noteOn(note); return [iso, to, note.due ? isoOf(note.due) : ''].join(' '); }), days: ['2026-12-25', '2026-07-06', '2026-06-30', '2027-01-04'].map(dayLabel) }));
  say(turned.spans[0] === '2026-12-28 2027-01-02 2026-12-28' && turned.spans[1] === '2027-02-20 2027-02-24 2027-02-20' && turned.spans[3] === '2027-01-03 2027-01-08 2027-01-03', 'a time over New Year, written on 1 January, began last year', turned.spans);
  say(turned.days.join() === 'Fri 25 Dec,Mon 6 Jul,Tue 30 Jun 2026,Mon 4 Jan', 'the last half year has no year on its days, what is older does', turned.days);
  say(!errors.length, 'no errors', errors);
  await browser.close(); console.log(fails ? `${fails} failed` : 'Dates check passed'); process.exit(fails ? 1 : 0);
})();

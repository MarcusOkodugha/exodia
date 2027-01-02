// A note you ask for on a day you trained goes to that day's workout, the box says so before you send it, and what clearly
// belongs somewhere else still goes there (Marcus, 28 Dec: "It should be clear that it's going to be added to that").
//   sh tools/with-server.sh node tools/workout-note-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const iso = (back) => new Date(Date.now() - back * 864e5).toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });
const run = async (desk, trained) => {
  const day = iso(trained ? 0 : 9), LOG = JSON.stringify({ version: 1, deviceId: 'workout-note', name: 'Test', started: true, bests: {}, log: [], body: { kg: 90, sex: 'male', cm: 185 }, sessions: [{ date: day, cardio: 0, note: 'First words', exercises: [{ name: 'Deadlift', sets: [{ kg: '100', reps: '5' }] }] }] });
  const browser = await chromium.launch(), context = await browser.newContext({ timezoneId: 'Europe/Stockholm', serviceWorkers: 'block', deviceScaleFactor: process.env.SHOTS ? 2 : 1, ...(desk ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true }) }), page = await context.newPage(), errors = [];
  const ok = (what, right, found) => { if (!right) fails += 1; console.log(`${right ? 'ok  ' : 'FAIL'} ${desk ? 'computer' : 'phone'}${trained ? '' : ', no training today'}: ${what}${right ? '' : ` ${JSON.stringify(found)?.slice(0, 400)}`}`); };
  page.on('pageerror', (error) => errors.push(error.message));
  await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/letter/.test(route.request().url()) ? { letters: [] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  await context.addInitScript((data) => { if (!localStorage.getItem('exodia.v1')) localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.bodyAsked', '1'); localStorage.setItem('exodia.highlightsSeen', 'hands,instant,paste,seethrough'); }, LOG);
  await page.goto(`${process.env.BASE}/#/`);
  await page.waitForFunction("typeof noteSyncOn === 'function' && noteSyncOn()", null, { timeout: 20000 }); await page.waitForTimeout(700);
  const press = (where) => (desk ? page.locator(where).first().click({ timeout: 8000 }) : page.locator(where).first().tap({ timeout: 8000 }));
  const type = async (words) => { await press('#draft'); await page.keyboard.type(words, { delay: 10 }); await page.waitForTimeout(350); };
  const pill = () => page.evaluate(() => document.querySelector('.dock .destTag')?.textContent.trim() || ''), shot = (name) => process.env.SHOTS && page.screenshot({ path: path.join(process.env.SHOTS, `${name}${trained ? '' : '-rest'}-${desk ? 1440 : 393}.png`) });
  const last = () => page.evaluate((one) => ({ text: notes[0]?.text, place: notes[0]?.place, onDay: notes[0]?.onDay || '', day: sessionFor(one).note || '', row: document.querySelector('.noteMini.justIn .searchLine')?.textContent || '' }), day);
  const send = async () => { await page.keyboard.press('Enter'); await page.waitForTimeout(500); return last(); };
  const wipe = async () => { await page.evaluate(() => { closeComposer(); view.afterNote = null; render(); }); await page.waitForTimeout(200); };
  let said, is;
  await type('/note '); said = await pill();
  if (trained) ok('/note says where it goes at once', said === 'Today’s workout', said);
  await page.keyboard.type('hockgrip zzorp left', { delay: 10 }); await page.waitForTimeout(350); said = await pill(); await shot('typed');
  const spill = await page.evaluate(() => { const bar = document.querySelector('.promptBar'), box = bar.getBoundingClientRect(), kids = [...bar.querySelectorAll('button')].filter((one) => one.offsetWidth).map((one) => one.getBoundingClientRect()).sort((a, b) => a.left - b.left); return kids.some((one, at) => one.right > box.right + 1 || (kids[at + 1] && one.right > kids[at + 1].left + 1)) && kids.map((one) => [Math.round(one.left), Math.round(one.right)]); });
  ok('every button of the box has its room', !spill, spill);
  is = await send(); await shot('sent');
  if (!trained) { ok('it goes where it always went', said !== 'Today’s workout' && !is.onDay && is.day === 'First words', [said, is]); await browser.close(); return; }
  ok('words Exodia does not know go to the workout, under what stood there', said === 'Today’s workout' && is.onDay === day && is.day === `First words\n${is.text}` && /hockgrip zzorp/i.test(is.text), [said, is]);
  ok('its row says so', is.row.startsWith('Added to today’s workout'), is.row);
  await press('.noteMini.justIn [data-action="note-undo"]'); await page.waitForTimeout(300); is = await last(); ok('Undo takes it off the workout', is.day === 'First words', is); await page.evaluate(() => { view.draft = ''; render(); }); await wipe();
  for (const [words, place] of [['/note call mum', 'todo'], ['/note slept 5 hours', 'training']]) { await type(words); said = await pill(); is = await send(); ok(`"${words}" goes where it belongs`, said !== 'Today’s workout' && is.place === place && !is.onDay && is.day === 'First words', [said, is]); await wipe(); }
  await type('n '); await page.keyboard.type('felt good', { delay: 10 }); await page.waitForTimeout(300); said = await pill(); is = await send(); ok('N and a space the same', said === 'Today’s workout' && is.day.endsWith('\nFelt good'), [said, is]); await wipe();
  await type('zzorp was here'); said = await pill(); await press('.dock .toMind'); await page.waitForTimeout(400); is = await send(); /* the box is for training: a note goes to Mind by a tap (Marcus, 30 Dec) */ ok('a line you never called a note is as before', said !== 'Today’s workout' && !is.onDay, [said, is]); await wipe();
  await type('zzorp again now'); await press('.dock .toMind'); await page.waitForTimeout(900); await page.evaluate(() => { if (!view.placeOpen) document.querySelector('.dock [data-action="note-pick-open"]').click(); }); await page.waitForTimeout(400); await shot('places'); await press('.placePicks [data-place="day"]'); await page.waitForTimeout(300); said = await pill(); is = await send(); ok('one tap puts any note on the workout', said === 'Today’s workout' && is.onDay === day && is.day.endsWith('\nZzorp again now'), [said, is]); await wipe();
  await type('/note zzorp idle'); await page.evaluate(() => { if (!view.placeOpen) document.querySelector('.dock [data-action="note-pick-open"]').click(); }); await page.waitForTimeout(400); await press('.placePicks [data-place="people"]'); await page.waitForTimeout(300); said = await pill(); is = await send(); ok('and one tap takes it somewhere else', said === 'People' && is.place === 'people' && !is.onDay, [said, is]); await wipe();
  await type('/note deadlift bar was slow'); await page.evaluate(() => { if (!view.placeOpen) document.querySelector('.dock [data-action="note-pick-open"]').click(); }); await page.waitForTimeout(400); await press('.placePicks [data-place="training"]'); await page.waitForTimeout(300); said = await pill(); is = await send(); ok('about training and Movement picked: on the workout as always, and the box says so', said === 'Today’s workout' && is.onDay === day, [said, is]); await wipe();
  await type('/lock zzorp secret'); said = await pill(); is = await send(); ok('a locked note never goes there', said !== 'Today’s workout' && !is.onDay && !/secret/.test(is.day), [said, is]); await wipe();
  await page.evaluate((one) => { view.open.add(one); render(); document.getElementById(`session-${one}`).scrollIntoView({ block: 'center' }); }, day); await page.waitForTimeout(400); await shot('day');
  ok('no errors', !errors.length, errors);
  await browser.close();
};
(async () => { await Promise.all([[false, true], [true, true], [false, false]].map((one) => run(...one))); })().then(() => { console.log(fails ? `Workout note check: ${fails} problem(s)` : 'Workout note check passed.'); process.exit(fails ? 1 : 0); }, (error) => { console.log(`FAIL ${error.message.slice(0, 500)}`); process.exit(1); });

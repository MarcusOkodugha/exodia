// The note on a training day is written where it stands, with the same box and buttons as any other note (17h-write.js), its words
// stay the same as its note in the mind, and + puts a picture in it. In the brain a note moves and is put right without leaving.
//   sh tools/with-server.sh node tools/daynote-check.cjs
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const iso = (back) => new Date(Date.now() - back * 864e5).toISOString().slice(0, 10), TODAY = iso(0), OLD = iso(3);
const lifts = [{ name: 'Bench Press', sets: [{ kg: '100', reps: '5' }] }];
const LOG = JSON.stringify({ version: 1, deviceId: 'daynote', name: 'Test', started: true, bests: {}, log: [], body: { kg: 90, sex: 'male', cm: 185 }, sessions: [{ date: TODAY, cardio: 0, note: 'Felt strong today and slept well', exercises: lifts }, { date: OLD, cardio: 0, exercises: lifts }] });
const run = async (desk, beta) => {
  const browser = await chromium.launch(), context = await browser.newContext(desk ? { viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' } : { viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), page = await context.newPage(), errors = [];
  const ok = (what, right, found) => { if (!right) fails += 1; if (!right || process.env.SAY) console.log(`${right ? 'ok  ' : 'FAIL'} ${desk ? 'desk' : 'phone'}${beta ? '' : ' friend'}: ${what}${right ? '' : ` ${JSON.stringify(found)?.slice(0, 400)}`}`); };
  page.on('pageerror', (error) => errors.push(error.message));
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/letter/.test(route.request().url()) ? { letters: [] } : { admin: beta, cursor: 1, sessions: [], meta: null }) }));
  await context.route('https://cdn.jsdelivr.net/**', (route) => route.abort());
  await context.addInitScript((data) => { if (!localStorage.getItem('exodia.v1')) localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.bodyAsked', '1'); localStorage.setItem('exodia.highlightsSeen', 'hands,instant,paste,seethrough'); }, LOG);
  await page.goto(`${process.env.BASE}/#/`);
  await page.waitForFunction(beta ? "typeof noteSyncOn === 'function' && noteSyncOn()" : "typeof render === 'function' && document.querySelector('.dock')", null, { timeout: 20000 });
  await page.waitForTimeout(700);
  const words = (date) => `.dayWords[data-day="${date}"]`, day = (date) => page.evaluate((one) => { const { note, noteLook } = sessionFor(one) || {}; return { note, noteLook }; }, date);
  const show = (date) => page.evaluate((one) => { view.open.add(one); render(); document.getElementById(`session-${one}`).scrollIntoView({ block: 'center' }); }, date);
  const press = async (target) => { await page.evaluate((one) => document.querySelector(one).scrollIntoView({ block: 'center' }), target); await page.waitForTimeout(80); const { x, y, width, height } = await page.locator(target).first().boundingBox(); if (desk) { await page.mouse.move(x + width / 2, y + height / 2); await page.mouse.down(); await page.waitForTimeout(90); await page.mouse.up(); } else await page.touchscreen.tap(x + width / 2, y + height / 2); await page.waitForTimeout(250); };
  const leave = async () => { await page.click('.dock .writeDone'); await page.waitForTimeout(200); };
  await show(TODAY);
  /* the cursor lands at the letter you tap and nothing moves */
  await page.evaluate((one) => document.querySelector(one).scrollIntoView({ block: 'center' }), words(TODAY)); await page.waitForTimeout(100);
  const spot = await page.evaluate((one) => { const box = document.querySelector(one), range = document.createRange(); range.setStart(box.firstChild, 11); range.collapse(true); const { left, top, height } = range.getClientRects()[0]; return { x: left + 0.5, y: top + height / 2, top: box.getBoundingClientRect().top }; }, words(TODAY));
  if (desk) await page.mouse.click(spot.x, spot.y); else await page.touchscreen.tap(spot.x, spot.y);
  await page.waitForTimeout(250);
  let is = await page.evaluate((one) => { const box = writingIn(); return { at: box && picked(box, boxRead(box))[0], top: document.querySelector(one).getBoundingClientRect().top, chip: document.querySelector('.dock .noteNow')?.textContent, tools: document.querySelectorAll('.dock [data-write]').length }; }, words(TODAY));
  ok('a tap puts the cursor at that letter, the words stay', is.at === 11 && Math.abs(is.top - spot.top) < 1, [spot, is]);
  ok('the box says what you are in, with the same buttons', /Editing.*Note · Today/.test(is.chip) && is.tools === 4, is);
  await page.keyboard.type(' really'); await page.keyboard.press('End'); await page.keyboard.press('Enter'); await page.keyboard.type('- wide grip'); await page.keyboard.press('Enter'); await page.keyboard.type('belt');
  await page.waitForTimeout(1100); ok('saved while you write', (await day(TODAY)).note.endsWith('- belt'), await day(TODAY));
  await page.click('.dock [data-write="bold"]'); await page.keyboard.type(' on'); await leave();
  is = await day(TODAY); ok('new lines, a list and bold are kept', is.note === 'Felt strong really today and slept well\n- wide grip\n- belt on' && is.noteLook?.b?.length === 1, is);
  ok('drawn so', await page.evaluate((one) => document.querySelector(one).querySelector('b')?.textContent === ' on' && !writingIn(), words(TODAY)));
  await press(words(TODAY)); await page.click('.dock .noteNow .contextX'); await page.waitForTimeout(150); ok('the × in the box leaves it', await page.evaluate(() => !writingIn() && !document.querySelector('.noteNow')));
  /* in dark mode every button of the row can be read (B stood white on white, 26 Dec) */
  await press(words(TODAY)); is = await page.evaluate(() => { const root = document.documentElement, was = root.classList.contains('night'); root.classList.add('night'); const looks = [...document.querySelectorAll('.dock [data-write="big"], .dock [data-write="bold"]')].map((one) => { const { backgroundColor, color } = getComputedStyle(one); return [backgroundColor, color]; }); root.classList.toggle('night', was); return looks; });
  ok('Aa and B look the same in the dark', is.length === 2 && String(is[0]) === String(is[1]) && is[1][0] !== is[1][1], is); await leave();
  /* a button elsewhere on the day still works in one press while you write */
  await press(words(TODAY)); await page.keyboard.type('Z'); await press(`#session-${TODAY} .editBtn`); ok('the pencil works in one press while you write', await page.evaluate((one) => view.editDay === one, TODAY) && (await day(TODAY)).note.includes('Z'), await day(TODAY));
  await press(`#session-${TODAY} .editBtn`);
  /* a new one */
  await show(OLD); await press(`#session-${OLD} .editBtn`); await press(`#session-${OLD} [data-action="add-note"]`);
  ok('+ Note: the cursor is in the day\'s note', await page.evaluate((one) => writingIn()?.dataset.day === one, OLD)); await page.keyboard.type('Knee was quiet'); await leave(); ok('it is kept', (await day(OLD)).note === 'Knee was quiet', await day(OLD));
  await press(words(OLD)); await page.keyboard.press('Control+a'); await page.keyboard.press('Backspace'); await leave(); ok('emptied: gone', !(await day(OLD)).note && !await page.locator(words(OLD)).count(), await day(OLD));
  await page.evaluate(() => undoStep()); await page.waitForTimeout(300); ok('and back with Undo', (await day(OLD)).note === 'Knee was quiet', await day(OLD));
  if (beta) {
    await page.evaluate((one) => { view.editDay = null; view.editContext = null; view.open.add(one); render(); }, OLD);
    await press(words(OLD)); const [chooser] = await Promise.all([page.waitForEvent('filechooser', { timeout: 4000 }), page.click('.dock .plusBtn')]); await chooser.setFiles(path.join(__dirname, '../public/icon-192.png')); await page.waitForTimeout(700);
    is = await page.evaluate((one) => ({ seen: document.querySelectorAll(`#session-${one} .noteFiles note-pic`).length, notes: notes.filter((note) => note.onDay === one).map((note) => [note.text, note.files?.length, note.place]) }), OLD);
    ok('+ puts the picture in the day\'s note', is.seen === 1 && JSON.stringify(is.notes) === '[["Knee was quiet",1,"training"]]', is);
    await page.evaluate(() => document.activeElement.blur()); await page.waitForTimeout(250); await press(words(OLD)); await page.keyboard.press('End'); await page.keyboard.type(' today'); await leave();
    ok('its note in the mind says the same', await page.evaluate((one) => notes.find((note) => note.onDay === one).text, OLD) === 'Knee was quiet today');
    await page.evaluate(() => { location.hash = '#/notes'; }); await page.waitForTimeout(500);
    const id = await page.evaluate((one) => notes.find((note) => note.onDay === one).id, OLD); await press(`#note-${id} .noteBody .noteText`); await page.keyboard.press('Control+End'); await page.keyboard.type(' again'); await leave();
    ok('and the day follows the note', (await day(OLD)).note === 'Knee was quiet today again', await day(OLD));
  }
  ok('no errors', !errors.length, errors);
  await browser.close();
};
Promise.all([run(true, true), run(false, true), run(false, false)]).then(() => { console.log(fails ? `Day note check: ${fails} problem(s)` : 'Day note check passed: a training day\'s note is written like any other note.'); process.exit(fails ? 1 : 0); }, (error) => { console.log(`FAIL ${error.message.slice(0, 500)}`); process.exit(1); });

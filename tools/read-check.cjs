// What Marcus asked for on 28 Dec: what you open in the brain opens in the list and nowhere else (29 Dec: "We don't need to see the same thing in the middle"), a new note flies to its
// place and only its title stays, the same box on the map and all your places there, boxes and a calendar under the timeline ("on the same
// line"), hovering shows what a click shows ("Hover and click should be the same"), CNS twice goes into the Mind, and the place of a note by
// resting on the pill. Nothing under the mouse or finger moves. Run: THREE_DIR=… sh tools/with-server.sh node tools/read-check.cjs
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR || '/tmp/exodia-tools/node_modules/three';
if (!fs.existsSync(THREE)) { console.log('Read check skipped: no three.js in THREE_DIR'); process.exit(0); }
const T0 = Date.parse('2026-12-28T09:36:00Z'), iso = (back) => new Date(T0 - back * 86400000).toISOString().slice(0, 10);
const LIFTS = [['Bench Press', 80], ['Squat', 110], ['Deadlift', 140], ['Overhead Press', 50], ['Barbell Row', 70], ['Barbell Curl', 35]];
const LOG = JSON.stringify({ version: 1, deviceId: 'read', name: 'Alex', started: true, bests: {}, log: [], sessions: Array.from({ length: 150 }, (_, at) => ({ date: iso(1 + at * 2), exercises: LIFTS.filter((one, i) => (i + at) % 3 === 0).map(([name, kg]) => ({ name, sets: [{ kg: String(Math.round(kg * (1.5 - at / 300))), reps: '5' }] })) })), body: { kg: 84, cm: 182, sex: 'male', birth: 1992 } });
const spot = (address, lat) => ({ name: 'Stockholm', land: 'SE', lat, lon: 18.05, m: 12, by: 'phone', address }); /* made up */
const NOTES = [['Exodia songs Take you there', 'work', 0.1], ['Connect Exodia to a bike trainer', 'work', 1], ['Stronger as one of the morning songs, so it can wake you up with music and show you your day', 'work', 2], ['Good ramen at the corner', 'finds', 30, spot('Odengatan 60', 59.343)], ['Sara likes tulips', 'people', 12, spot('Götgatan 40', 59.315)], ['Flight Stockholm to Rome 6 Sep 2026, back 10 Sep', 'finds', 120], ['Pizza in Berlin near the station', 'finds', 200], ['Buy chalk', 'todo', 3]];
let bad = 0; const hold = (name, ok, more = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${!ok && more !== '' ? `: ${JSON.stringify(more)}` : ''}`); if (!ok) bad += 1; };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const run = async (wide, tall) => {
    const desk = wide > 1000, who = desk ? 'computer' : 'phone', context = await browser.newContext({ viewport: { width: wide, height: tall }, hasTouch: !desk, isMobile: !desk, serviceWorkers: 'block', timezoneId: 'Europe/Stockholm' }), page = await context.newPage(), errors = [];
    page.on('pageerror', (error) => errors.push(error.message)); await page.clock.setFixedTime(new Date(T0));
    await context.addInitScript((log) => { if (localStorage.getItem('exodia.v1')) return; localStorage.setItem('exodia.v1', log); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, LOG);
    await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
    await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
    await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : /letter/.test(route.request().url()) ? { letters: [] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
    await page.goto(`${process.env.BASE}/#/`);
    await page.waitForFunction('window.__exodiaBooted && view.isAdmin && notesOn() && doorsOn() && body3d?.brainState?.().ready', null, { timeout: 90000 });
    await page.evaluate((list) => { openNotes(); notes = list.map(([text, place, back, at], i) => { const note = wholeNote({ id: `m${i}`, text, place, at: Date.now() - back * DAY, moved: true, ...(at ? { spot: at } : {}) }); if (place !== 'todo') dateNote(note); return note; }); saveNotes(); beadsNow(); render(); }, NOTES);
    const see = (what, more) => page.evaluate(what, more), wait = (ms) => page.waitForTimeout(ms), at = (what) => see((one) => { const box = document.querySelector(one)?.getBoundingClientRect(); return box && [box.left, box.top, box.width, box.height].map(Math.round); }, what), same = (one, two) => JSON.stringify(one) === JSON.stringify(two);
    hold(`${who}: notes that say Exodia are tied by themselves`, await see(() => notePairs().some((pair) => pair.includes('m0') && pair.includes('m1'))));
    if (desk) {
      await see(() => { location.hash = '#/trends'; }); await wait(3000);
      const row = '.muscleRow[data-muscle="chest"]'; await page.locator(row).first().scrollIntoViewIfNeeded(); await wait(300);
      const stood = await at(row); await page.hover(row); await wait(700);
      hold('resting on a muscle lights it, opens nothing and moves no row', same(stood, await at(row)) && await see((one) => document.querySelector(one).classList.contains('rests') && !view.musclePick && !document.querySelector('.b3dWhy.on') && !view.aside, row));
      await page.mouse.move(5, 5); await wait(1000) /* it waits 0.6 s: you may be on your way over to its details at the right */; hold('away from it, all is as it was', await see(() => !document.querySelector('.muscleRow.rests, .muscles.picking')));
      await page.click('.muscleRow[data-muscle="brain"]'); await wait(700); hold('CNS once: on, you are still on the page', await see(() => view.musclePick === 'brain' && !view.brain));
      await page.click('.muscleRow[data-muscle="brain"]'); await page.waitForFunction('view.brain && !veilBusy', null, { timeout: 20000 }).catch(() => {}); hold('CNS again: into the Mind', await see(() => Boolean(view.brain)));
    } else { await see(() => mindGo({ sel: null, note: null })); await page.waitForFunction('view.brain && !veilBusy'); }
    await wait(1500);
    if (desk) {
      const shown = () => see(() => [names?.list.map((one) => one.id).join(), names?.sel, body3d.brainState().sel]);
      await page.hover('.brainList [data-brain-part="0"]'); await wait(1200); const rests = await shown(); await page.click('.brainList [data-brain-part="0"]'); await wait(1200);
      hold('Projects under the mouse shows what a click shows: the same part, names and lines', rests[1] === 0 && same(rests, await shown()), [rests, await shown()]);
      const open = () => see(() => { const rows = [...document.querySelectorAll('.bnNote.on')], one = rows[0]; return { rows: rows.length, id: one?.dataset.line, list: Boolean(one?.closest('.b3dList')), whole: Boolean(one?.innerText.includes('show you your day')), could: Boolean(one?.querySelector('.tieCould')), tools: one?.querySelectorAll('.bnTools button').length || 0, words: one?.innerText, picked: view.brain.note, lists: document.querySelectorAll('.brainList').length }; });
      const right = (one) => one.rows === 1 && one.lists === 1 && one.id === 'm2' && one.list && one.whole && one.could && one.tools > 5;
      await see(() => brainGo({ sel: 0, note: 'm2' })); await wait(900); const read = await open(); hold('a note you open opens in the list, whole, with what it could go with and what you can do; nothing in the middle', right(read), read);
      await page.keyboard.press('Escape'); await wait(500); hold('Escape closes it, you stay in the Mind', await see(() => !document.querySelector('.bnNote.on, .bnTools') && !view.brain.note && Boolean(view.brain)));
      await see(() => { brainGo({ sel: null, note: null }); dotShow('m2'); }); await wait(700); const over = await open(); hold('the mouse on its dot opens the same in the list, nothing is picked', right(over) && !over.picked && over.words === read.words, over);
      await see(() => dotShow(null)); await wait(300); hold('away from it, it is closed', await see(() => !document.querySelector('.bnNote.on, .bnTools, .tieCould')));
      const shut = await see(async () => { const was = localStorage.getItem(GROUPS_KEY), out = []; localStorage.setItem(GROUPS_KEY, JSON.stringify(Object.fromEntries([...projTree().groups.keys()].map((key) => [key, false])))); for (const sel of [null, 0]) { brainGo({ sel, note: null }); dotShow('m2'); await new Promise((done) => setTimeout(done, 500)); out.push(document.querySelector('.bnNote.on')?.dataset.line); dotShow(null); await new Promise((done) => setTimeout(done, 200)); out.push(document.querySelectorAll('.bnNote.on').length); } if (was) localStorage.setItem(GROUPS_KEY, was); else localStorage.removeItem(GROUPS_KEY); brainGo({ sel: null, note: null }); return out.join(); });
      hold('also a note in a closed group', shut === 'm2,0,m2,0', shut);
      await see(() => brainGo({ sel: 0, note: 'm2' })); await wait(900); await page.hover('.tieCould [data-tie]'); await wait(400); const could = await at('.tieCould [data-tie]'); await page.click('.tieCould [data-tie]'); await wait(300);
      hold('one click ties it, and the row stays under the mouse', same(could, await at('.tieCould [data-tie]')) && await see(() => document.querySelector('.tieCould [data-tie]').getAttribute('aria-pressed') === 'true' && notes.some((one) => one.ties)));
      await page.click('.tieCould [data-tie]'); hold('one more takes it away', await see(() => !notes.some((one) => one.ties)));
      await page.mouse.move(60, 700); await wait(600); await see(() => brainGo({ sel: null, note: null })); await wait(300);
    }
    await see(() => brainGo({ sel: null, note: null })); await wait(500);
    const many = await see(() => notes.length); await page.click('#draft'); await page.keyboard.type('Remember the green door at the bakery');
    if (desk) {
      await page.hover('.destTag'); await wait(500); const box = await at('.dock .prompt');
      hold('resting on the pill shows every place, the box stands still', await see(() => document.querySelectorAll('.placePicks .chip:not([data-place="day"])').length === PLACES.length + 1) /* and the workout it can go to (28 Dec) */ && same(box, await at('.dock .prompt')));
      await page.hover('.placePicks .chip[data-place="people"]'); await wait(900); hold('resting on a place lights its part', await see(() => body3d.brainState().sel === partOf('people')));
      await page.click('.placePicks .chip[data-place="people"]'); await wait(400); hold('one click and it goes there, your words and the cursor stay', await see(() => view.notePick === 'people' && document.activeElement.id === 'draft' && document.getElementById('draft').value.startsWith('Remember')));
    }
    await page.keyboard.press('Enter'); await page.waitForSelector('.noteFly', { state: 'attached', timeout: 4000 }).catch(() => {}); const flew = await see(() => Boolean(document.querySelector('.noteFly')));
    hold('a new note is saved at once and flies to its place', flew && await see((was) => notes.length === was + 1, many)); await wait(3500);
    hold('and nothing of the way is left', await see(() => !document.querySelector('.noteFly') && !document.documentElement.classList.contains('noteFlying')));
    /* training notes are a group in Movement (Marcus, 28 Dec), also older ones that had landed elsewhere, never one placed by hand */
    const groups = await see(() => {
      const kept = [...notes], one = (id, place, text, more = {}) => wholeNote({ id, place, text, at: Date.now() - Number(id.slice(1)) * 6e4, ...more });
      notes.splice(0, notes.length, one('g1', 'training', 'Slept 5 hours', { moved: true }), one('g2', 'thoughts', 'Bench calibration with Erik'), one('g3', 'thoughts', 'Deadlift grip slips at the top', { moved: true }), one('g4', 'training', 'Squat belt one hole tighter', { moved: true }), one('g5', 'people', 'Erik likes tulips'));
      saveNotes(); localStorage.removeItem(`exodia.notes.training.${syncState?.profile || 'new'}`); notesToTraining(); saveNotes(); brainGo({ sel: partOf('training'), note: null });
      const said = [...document.querySelectorAll('.brainList :is(.noteGroup, .bnNote)')].map((row) => row.dataset.line || row.textContent).join('|'), where = ['g3', 'g5'].map((id) => notes.find((note) => note.id === id).place).join(), sorted = sortNote('Bench calibration with Erik').place;
      notes.splice(0, notes.length, ...kept); saveNotes(); beadsNow(); brainGo({ sel: null, note: null }); return { said, where, sorted };
    });
    hold(`${who}: training notes stand together in Movement, by themselves`, groups.said === 'Training notes|g2|g4|Sleep, food and how it feels|g1' && groups.where === 'thoughts,people' && groups.sorted === 'training', groups);
    const weeks = async (where) => {
      if (!(await see(() => Boolean(time)))) await page.click('.dock [data-time="open"]'); await wait(1000);
      hold(`${who}, ${where}: it says that there is more`, await see(() => { const hint = document.querySelector('.timeHint').getBoundingClientRect(), box = document.querySelector('.dock .prompt').getBoundingClientRect(); return hint.height > 20 && hint.top > 0 && hint.top + 20 < box.top; }), await at('.timeHint'));
      await page.click('.timeHint'); await wait(1000);
      if (where === 'Mind') { /* what stands above it is whole, never cut off, and what you see is switched at the top right (Marcus, 28 Dec) */
        const whole = await see(() => { const now = document.querySelector('.body3dOver .body3dCanvas'), tool = [...document.querySelectorAll('.openTools button')].filter((one) => one.offsetWidth)[0].getBoundingClientRect(); return { scale: Number(getComputedStyle(now).scale) || 1, seen: Number(getComputedStyle(now).opacity), floor: time.box.getBoundingClientRect().top + 56, usual: innerHeight - parseFloat(document.documentElement.style.getPropertyValue('--timeH')), top: tool.top, right: innerWidth - tool.right, tools: getComputedStyle(document.querySelector('.openTools')).opacity }; });
        hold(`${who}: with the calendar open the brain above it is whole or gone, never cut off`, whole.seen === 0 || whole.usual * whole.scale <= whole.floor + 1, whole);
        if (desk) hold('and what you see is still switched at the top right', whole.top < 70 && whole.right < 30 && whole.tools === '1', whole);
      }
      const box = await at('.timeWeeks'), day = await see(() => { /* a day in the boxes stands under the same day of the strip */
        const iso = addDays(todayIso(), -21), canvas = document.querySelector('.timeWeeks').getBoundingClientRect(), strip = document.querySelector('.timeStrip').getBoundingClientRect(), step = time.per * 7, first = weekStart(iso);
        return { iso, x: strip.left + timeX(first) + 3 * time.per - time.x + time.half, y: canvas.top + (daysBetween(first, iso) + 0.5) * step }; });
      await page.mouse.click(day.x, day.y); await wait(1200);
      hold(`${who}, ${where}: a tap on a box under its week goes to that day, and the boxes stand still`, await see(() => view.time) === day.iso && Math.abs((await at('.timeWeeks'))[1] - box[1]) < 2, [day, await see(() => view.time), box, await at('.timeWeeks')]);
      hold(`${who}, ${where}: and further down the month, with that day marked`, await see((one) => document.querySelector('.timeDate.on')?.dataset.iso === one, day.iso));
      /* sideways on the boxes and on the months, by dragging and by the wheel, moves the same day everywhere (Marcus, 28 Dec) */
      for (const part of ['.timeWeeks', '.timeMonths']) {
        await see((one) => { document.querySelector(one).scrollIntoView({ block: 'nearest' }); }, part); await wait(200);
        const spot = await see((one) => { const now = document.querySelector(one).getBoundingClientRect(), roll = timeRoll().getBoundingClientRect(), top = Math.max(now.top, roll.top) + 30; return { x: now.left + now.width * 0.6, y: Math.min(top + 60, roll.bottom - 40) }; }, part);
        await page.mouse.move(spot.x, spot.y); await page.mouse.down(); await page.mouse.move(spot.x + 50, spot.y, { steps: 5 }); await wait(150); await page.mouse.move(spot.x + 70, spot.y, { steps: 3 }); await wait(150); await page.mouse.up(); await wait(400);
        const back = await see(() => ({ day: view.time, on: document.querySelector('.timeDate.on')?.dataset.iso, strip: timeAt() }));
        hold(`${who}, ${where}: a drag to the side on ${part} moves the days, never a tap`, back.day < day.iso && back.day === back.on && back.day === back.strip, [day.iso, back]);
        if (desk) { await page.mouse.wheel(60, 0); await wait(400); hold(`${where}: and so does scrolling sideways on ${part}`, await see((was) => view.time > was, back.day)); }
        await see((iso) => { timeTo(iso); timeShow(iso); time.put = undefined; }, day.iso); await wait(300);
      }
      await see(() => { timeRoll().scrollTop = 9999; }); await wait(400); const to = await see((one) => addDays(one, 1), day.iso); await page.click(`.timeDate[data-iso="${to}"]`); await wait(1000); hold(`${who}, ${where}: a day in it too`, await see(() => view.time) === to);
      await see(() => { timeRoll().scrollTop = 0; }); await wait(200); if (await see(() => document.querySelector('.timeHint').getAttribute('aria-expanded') === 'true' && timeRoll() === time.says.more)) await page.click('.timeHint'); await wait(700);
    };
    await weeks('Mind');
    /* the corner at the top left: that day's notes (on the computer) and pictures, the small Earth on a day you traveled, nothing on an empty day (Marcus, 28 Dec) */
    const kept = await see(async () => {
      const was = JSON.stringify(notes), day = addDays(todayIso(), -100), rome = { name: 'Rome', land: 'IT', lat: 41.9, lon: 12.5 }, home = { name: EARTH_PLACE.name, land: 'SE', lat: EARTH_PLACE.lat, lon: EARTH_PLACE.lon }, bytes = new Uint8Array([1]).buffer;
      await filePut({ id: 'cornerPic', type: 'image/jpeg', name: 'one.jpg', bytes, small: bytes });
      const note = wholeNote({ id: 'corner1', place: 'finds', text: 'The old walls at night', at: earthMoment(day, 1200), moved: true }); note.files = [{ id: 'cornerPic', type: 'image/jpeg', name: 'one.jpg', size: 1, w: 4, h: 3 }];
      note.trip = { said: noteTripWords(note), from: day, to: day, legs: [{ a: home, b: rome, iso: day }], stops: [rome] };
      notes.push(note); saveNotes(); beadsNow(); timeSync(); timeVisit(day); return was;
    });
    await wait(2500);
    const corner = await see(() => { const box = document.querySelector('.timeCorner').getBoundingClientRect(), strip = document.querySelector('.timeStrip').getBoundingClientRect(), door = document.querySelector('.cornerEarth'); return { left: Math.round(box.left - strip.left), top: box.top, earth: door.offsetHeight, says: door.textContent, words: document.querySelector('.cornerDay').innerText, pics: document.querySelectorAll('.cornerDay .notePic').length, under: document.querySelector('.timeHere').innerText.includes('old walls'), drawn: Boolean(corner?.art && corner.canvas.width > 50), rests: !corner?.frame }; });
    hold(`${who}: at the top left the day's pictures and the small Earth${desk ? ' and its notes, said once' : ', its notes under the strip'}`, Math.abs(corner.left) < 2 && corner.top < 60 && corner.earth > 50 && /Rome/.test(corner.says) && corner.pics === 1 && corner.drawn && corner.rests && corner.words.includes('old walls') === desk && corner.under !== desk, corner);
    await page.click('.cornerEarth'); await page.waitForFunction('earth && !veilBusy', null, { timeout: 30000 }); await wait(800); hold(`${who}: a tap on the small Earth opens the map on that trip`, await see(() => earth.pick?.trips?.[0]?.id === 'corner1' && !corner));
    await see(() => earthClose()); await page.waitForFunction('!earth && !veilBusy', null, { timeout: 30000 }); await wait(800);
    await see((was) => { notes.splice(0, notes.length, ...JSON.parse(was)); saveNotes(); beadsNow(); if (!time) timeOpen(); timeVisit(addDays(todayIso(), -97)); }, kept); await wait(1500);
    hold(`${who}: a day with nothing leaves it empty`, await see(() => !document.querySelector('.cornerEarth').offsetHeight && !document.querySelector('.cornerDay').innerHTML));
    await page.click('.dock [data-time="open"]'); await wait(900);
    /* the figure over the open calendar is small there alone: closed in any way it is its own size again on Home (Marcus, 28 Dec: "that broke the head") */
    if (desk) {
      const own = () => see(() => [...document.querySelectorAll('.body3dCanvas')].map((one) => { const { scale, opacity } = getComputedStyle(one); return `${one.closest('.body3dOver') ? 'over' : 'page'} ${scale} ${one.closest('.brainCard') ? '' : opacity}`.trim(); }).filter((said) => !/^(page|over) (none|1 1$)/.test(said)));
      await see(() => { brainClose(); }); await page.waitForFunction('!view.brain && !veilBusy', null, { timeout: 20000 }); await see(() => { location.hash = '#/'; }); await wait(1200);
      for (const way of ['the icon', 'the cross', 'another page', 'a lower window']) {
        await page.click('.dock [data-time="open"]'); await wait(1600); await see(() => { if (!timeWide()) timeWider(); }); await wait(900);
        const small = Number(await see(() => getComputedStyle(document.querySelector('.body3dOver .body3dCanvas')).scale));
        if (way === 'the cross') await page.click('.body3dClose'); else if (way === 'another page') await see(() => { location.hash = '#/trends'; });
        else {
          if (way === 'a lower window') { await page.setViewportSize({ width: 1100, height: 700 }); await wait(700); hold('a lower window: the timeline stays under the cross', await see(() => time.box.querySelector('.timeIn').getBoundingClientRect().top >= 60 && Number(getComputedStyle(document.querySelector('.body3dOver .body3dCanvas')).scale) >= 0), await at('.timeIn')); }
          await see(() => timeClose());
        }
        await wait(2500); const after = await own(); await see(() => { location.hash = '#/'; }); await page.setViewportSize({ width: wide, height: tall }); await wait(1200);
        hold(`the calendar closed by ${way}: every figure on the page has its own size`, small < 1 && !after.length && !(await own()).length, [small, after, await own()]);
      }
      /* the mouse passing by changes no size and moves nothing; dragged low, the page behind stays out of sight */
      await page.click('.dock [data-time="open"]'); await wait(1600); const stand = () => see(() => ['.body3dOver .body3dCanvas', '.timeStrip', '.timeWeeks', '.timeMonths'].map((one) => { const { top, left, width, height } = document.querySelector(one).getBoundingClientRect(); return [top, left, width, height].map(Math.round).join(); }));
      hold('the timeline goes from edge to edge, no word in it is cut, and Today stands there once', await see(() => { const strip = document.querySelector('.timeStrip').getBoundingClientRect(), whole = [...document.querySelectorAll('.timeHead > *, .timeFoot > *')].every((one) => { const words = document.createRange(); words.selectNodeContents(one); return words.getBoundingClientRect().width <= one.getBoundingClientRect().width + 1; }); return strip.left < 60 && innerWidth - strip.right < 60 && whole && (view.time === todayIso() || (timeTo(todayIso()), timeShow(todayIso()), true)) && getComputedStyle(document.querySelector('.timeNow')).visibility === 'hidden'; }), await at('.timeStrip'));
      for (const open of [false, true]) {
        if (open) { await see(() => timeWider()); await wait(900); }
        const was = await stand(), moved = new Set(); const line = await at('.timeline .grabber'), strip = await at('.timeStrip');
        for (const [x, y] of [[line[0] + 20, line[1] + 8], [line[0] + 60, line[1] + 12], ...Array.from({ length: 8 }, (_, step) => [strip[0] + 90 + step * strip[2] / 9, strip[1] + 40 + step * 45])]) { await page.mouse.move(x, y, { steps: 3 }); await wait(330); if (JSON.stringify(await stand()) !== JSON.stringify(was)) moved.add(`${Math.round(x)},${Math.round(y)}`); }
        hold(`the mouse over the line and the days, calendar ${open ? 'open' : 'closed'}: nothing changes size or place`, !moved.size, [...moved, was, await stand()]);
      }
      await see(() => { const grab = timeGrab(); grab.set(grab.usual, false); grab.set(grab.least, false); }); await wait(300);
      hold('dragged low, nothing of the page behind shows', await see(() => { const under = document.querySelector('.body3dOver').getBoundingClientRect().bottom, box = time.box.getBoundingClientRect(); return box.bottom - parseFloat(getComputedStyle(time.box, '::before').height) <= under + 1; }));
      await see(() => { timeGrab().set(timeGrab().usual, false); timeClose(); brainOpen(); }); await page.waitForFunction('view.brain && !veilBusy', null, { timeout: 20000 }); await wait(900);
    }
    const stands = await at('.dock .prompt'); await page.click('.dock [data-door="earth"]'); await page.waitForFunction('earth && !veilBusy', null, { timeout: 30000 }); await wait(3500);
    hold(`${who}: the same box on the map, in the same place`, same(stands, await at('.dock .prompt')) && await see(() => { const box = document.querySelector('.dock .prompt').getBoundingClientRect(); return Boolean(document.elementFromPoint(box.left + 40, box.top + 20)?.closest('.dock')); }), [stands, await at('.dock .prompt')]);
    await weeks('the map');
    if (desk) { const mid = await see(() => [earth.stage[0], document.querySelector('.dock .prompt').getBoundingClientRect()].map((one) => one.left ? one.left + one.width / 2 : one)); hold('the globe stands in the middle, over the box', Math.abs(mid[0] - mid[1]) < 3, mid); }
    const before = await see(() => notes.length); await page.click('#draft'); await page.keyboard.type('The cafe by the water is good'); await page.keyboard.press('Enter'); await wait(1200); hold(`${who}: a note written on the map lands, and you stay there`, await see((was) => notes.length === was + 1 && Boolean(earth), before));
    if (!desk) { await page.click('.earth [data-earth="places"], .earth .earthThings button >> nth=-1').catch(() => {}); await wait(700); }
    hold(`${who}: every place you have is there to go to`, await see(() => { const said = document.querySelector('.earth').innerText; return ['Odengatan 60', 'Götgatan 40', 'Berlin', 'Rome'].every((one) => said.includes(one)); }), await see(() => document.querySelector('.earth').innerText.slice(0, 600)));
    hold(`${who}: no errors`, !errors.length, errors); await context.close();
  };
  await run(1440, 900); await run(393, 852); await browser.close();
  if (bad) { console.log(`${bad} failed`); process.exit(1); } console.log('Read, fly, hover, weeks and the map hold.');
})().catch((error) => { console.log(`FAIL ${error.message}`); process.exit(1); });

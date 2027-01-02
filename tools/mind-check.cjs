// Notes live in one place, the brain (Marcus, 26 Dec: the Notes page is gone, "all those to work the same way"). What that page
// could do is in the brain, every way in leads there, a note is written the same everywhere, and where it goes is suggested and
// yours to change, typed or said.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/mind-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Mind check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const DAY = '2026-01-05', LOG = JSON.stringify({ version: 1, deviceId: 'mind-check', name: 'Mind test', started: true, bests: {}, log: [], sessions: [{ date: DAY, note: 'Bench felt heavy', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
const run = async (desk) => {
  const at = desk ? 'computer' : 'phone', say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${at}, ${what}`, ok ? '' : JSON.stringify(more)?.slice(0, 400)); };
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: desk ? SHOTS ? { width: 1440, height: 900 } : { width: 1100, height: 760 } : { width: 393, height: 852 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: !desk, isMobile: !desk, serviceWorkers: 'block' }), page = await context.newPage(), errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await context.addInitScript((data) => { if (localStorage.getItem('exodia.v1')) return; localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, LOG);
  await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  await context.route('**/api/**', (route) => { const url = route.request().url(); route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d'] } : /letter/.test(url) ? { letters: [] } : { admin: true, cursor: 1, sessions: [], meta: null }) }); });
  await page.goto(`${process.env.BASE}/#/`);
  await page.waitForFunction("window.__exodiaBooted && view.isAdmin && notesOn() && brainOn() && typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 60000 });
  const ev = (what, arg) => page.evaluate(what, arg), calm = async (ms = 500) => { await page.waitForTimeout(150); await page.waitForFunction('!veilBusy', null, { timeout: 30000 }); await page.waitForTimeout(ms); };
  const until = (what) => page.waitForFunction(what, null, { timeout: 15000 }).then(() => true, () => false), shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}-${desk ? 1440 : 393}.png`) }); };
  const press = (where) => (desk ? page.locator(where).first().click({ timeout: 8000 }) : page.locator(where).first().tap({ timeout: 8000 }));
  const type = async (words) => { await press('#draft'); await page.keyboard.type(words, { delay: 10 }); await page.waitForTimeout(400); };
  await ev(() => {
    const now = Date.now(), one = (id, place, text, back, more = {}) => wholeNote({ id, place, text, at: now - back * 3600000, moved: true, ...more });
    openNotes(); notes = [one('a', 'people', 'Sara likes tulips, not roses', 1), one('b', 'todo', 'Buy flowers for Sara', 2), one('c', 'people', 'Dinner with Sara at Hornstull', 30), one('d', 'finds', 'Podcast about sleep and light', 50, { lines: [{ at: now - 1e6, text: 'Mornings matter most' }] }), one('e', 'todo', 'Renew the passport', 400, { done: true }), one('s', 'thoughts', 'A locked thing about Sara', 3, { locked: true }), ...Array.from({ length: 60 }, (_, index) => one(`z${index}`, 'thoughts', `Small thought number ${index}`, 100 + index))];
    saveNotes(); beadsNow(); render();
  });
  /* the ways in */
  await ev(() => { location.hash = '#/notes'; }); await until('view.brain && !veilBusy'); await calm();
  say(await ev(() => Boolean(view.brain) && location.hash === '#/' && view.brain.sel === null), 'the address of the old Notes page opens the brain', await ev(() => [view.brain, location.hash]));
  say(!(await ev(() => Boolean(document.querySelector('.notesPage, .noteMap')))), 'no page or map of its own is left');
  await ev(() => brainClose()); await until('!view.brain && !veilBusy'); await calm();
  if (!desk) await press('[data-action="open-menu"]'); await page.waitForTimeout(400); await press('.navItem[data-door="brain"]'); await until('view.brain && !veilBusy'); await calm();
  say(await ev(() => Boolean(view.brain) && !view.menu), 'Mind in the menu opens it and the menu is gone'); await shot('newest');
  /* every note, a page at a time */
  if (desk) { await press('[data-mind="all"]'); await calm(); }
  const lines = () => ev(() => document.querySelectorAll('.brainList .bnNote[data-line]').length), before = await lines();
  for (let step = 0; step < 12; step += 1) { await ev(() => (document.querySelector('.bnPage') || document.querySelector('.brainList')).scrollBy(0, 900)); await page.waitForTimeout(80); }
  const after = await lines(); say(before <= 52 && after >= 60 && after > before, 'Newest goes on as you scroll, to the oldest', [before, after]);
  say(!(await ev(() => document.querySelector('.brainList').textContent.includes('locked thing'))), 'a locked note stays out of the list');
  /* going through all of them: by when you last touched them, the head follows calmly, its part lit, the rest still read (Marcus, 26 Dec) */
  const again = async () => { await ev(() => brainGo({ sel: 2, note: null })); await calm(200); await ev((wide) => brainGo({ sel: null, note: null, all: wide }), desk); await calm(300); };
  const order = () => ev(() => mindList().map((note) => note.id));
  const were = await order(); await ev(() => { const note = notes.find((one) => one.id === 'z20'); note.text += ' more'; note.edited = Date.now(); saveNotes(); });
  say((await order()).join() === were.join(), 'a note you change stays where it is while you look'); await again();
  say((await order())[0] === 'z20' && (await order())[1] === 'd', 'and is on top the next time, before the one you added a line to', (await order()).slice(0, 3));
  await ev(() => { const places = ['work', 'people', 'finds', 'training']; notes.filter((note) => note.id[0] === 'z').forEach((note, index) => { note.place = places[index % 4]; }); delete notes.find((note) => note.id === 'z20').edited; saveNotes(); }); await again();
  say(await ev(() => !frontId && body3d.brainState().tour === null), 'nothing is picked until you scroll');
  if (desk) { const box = await page.locator('.brainList').boundingBox(); await page.mouse.move(box.x + 90, box.y + 330); await page.mouse.wheel(0, 40); }
  const tour = await ev(async (desk) => {
    const list = document.querySelector(desk ? '.brainList' : '.bnPage'), wait = () => new Promise((done) => requestAnimationFrame(done)); frontHand = true;
    let most = 0, near = 0, far = 99, was = body3d.brainState(); const parts = new Set(), look = () => { const now = body3d.brainState(); most = Math.max(most, Math.abs(now.turnV)); near = Math.max(near, now.zoom); far = Math.min(far, now.zoom); if (now.tour !== null) parts.add(now.tour); was = now; };
    for (let step = 0; step < 5; step += 1) { list.scrollTop += 90; const from = performance.now(); let seen = 0; while (performance.now() - from < 1400 || (seen < 16 && performance.now() - from < 6000)) { await wait(); look(); seen += 1; } } /* a slow computer draws 5 pictures a second: the head needs its pictures to get there, not only the time */
    const mark = document.querySelector('.bnNote.here'), other = [...document.querySelectorAll('.brainList .bnNote:not(.here)')].find((line) => line.offsetHeight), shown = [mark, other].map((line) => line && Number(getComputedStyle(line.querySelector('.bnWords')).opacity));
    const lit = was.tour === partOf(notes.find((note) => note.id === frontId)?.place), first = parts.size;
    for (let step = 0; step < 90 && (list.scrollTop + list.clientHeight < list.scrollHeight - 2 || mindShown < mindList().length); step += 1) { list.scrollTop += 700; await wait(); look(); }
    await new Promise((done) => setTimeout(done, 400)); look();
    return { most, near, far, first, lit, shown, last: [...document.querySelectorAll('.brainList :is(.bnPage, .mindAll) .bnNote')].at(-1).dataset.line, end: mindList().at(-1).id, front: frontId };
  }, desk);
  say(tour.first >= 2 && tour.lit, 'the head goes from part to part with the note you are at, and that part is lit', tour);
  say(tour.most > 0.2 && tour.most <= 2.11, 'however fast you scroll, it never turns faster than a third of a turn a second', tour.most);
  say(tour.near / tour.far > 1.04 && tour.near / tour.far < 1.3, 'it comes a little closer and back', [tour.far, tour.near]);
  say(tour.shown[0] === 1 && tour.shown[1] >= 0.7 && tour.shown[1] < 0.9, 'the note you are at is clear, the others still read', tour.shown);
  say(tour.last === tour.end && (desk || tour.front === tour.end), 'down to the very last note', tour); await shot('tour');
  await ev(() => { const kinds = notes.filter((note) => note.id[0] === 'z'); kinds.forEach((note) => { note.place = 'thoughts'; }); saveNotes(); });
  /* watch them grow: the brief does it since 26 Dec (Marcus: no play button, one thing called brief) */
  await ev(() => brainGo({ sel: null, note: null, all: innerWidth > 1000 })); await calm(300); await ev(() => { mindGrow(); }); await page.waitForTimeout(1500);
  say(/^\d+ \w+$/.test(await ev(() => growing?.said || '')), 'the notes grow, with the day', await ev(() => growing?.said)); await shot('grow');
  await ev(() => mindGrowEnd()); say(await ev(() => !growing && beadList().length === brainNotes().length), 'and ended half way, all of them are back');
  /* a note opened, all about Sara */
  await ev(() => mindNote(notes.find((note) => note.id === 'a'))); await calm(700); await press('.bnNote.on [data-mind="about"]'); await calm(600);
  const about = await ev(() => [view.brain.find?.query, [...document.querySelectorAll('.brainList .bnPage .bnNote, .brainList .mindAll .bnNote')].map((line) => line.dataset.line).sort().join(), beadList().length]);
  say(about[0] === 'Sara' && about[1] === 'a,b,c' && about[2] === 3, 'everything about Sara, in the list and in the brain', about); await shot('about');
  /* the same words under a note as in the calendar */
  await press('.brainList [data-line="a"] .bnText'); await page.waitForTimeout(700);
  const mine = await ev(() => [...document.querySelectorAll('.bnNote .bnTools > :is(button, a)')].map((one) => one.textContent)); await shot('write');
  const theirs = await ev(() => { const box = document.createElement('div'); box.innerHTML = noteActs(notes.find((note) => note.id === 'a')); box.querySelectorAll('.earthSpot').forEach((one) => one.remove()); return [...box.children].map((one) => one.textContent); });
  say(mine.length > 5 && mine.join() === theirs.join(), 'under a note stands the same in every list', [mine, theirs]);
  await ev(() => document.activeElement.blur()); await page.waitForTimeout(300); await press('[data-mind="clear"]'); await calm(300); say(await ev(() => !view.brain.find), 'the cross brings all of them back');
  /* where it goes: suggested, and yours */
  await type('Sara wants to see the new flat'); const said = await ev(() => [document.querySelector('.destTag').textContent, placeGoes(view.draft)]);
  say(said[0] === placeName(said[1]), 'the pill says where it goes while you write', said);
  await ev(() => { if (!view.placeOpen) document.querySelector('.dock [data-action="note-pick-open"]').click(); }); await page.waitForTimeout(400); say(await ev(() => document.querySelectorAll('.placePicks .chip').length) === 9, 'a tap on it shows every place'); await shot('places');
  await press('.placePicks [data-place="ideas"]'); await page.waitForTimeout(300); await page.keyboard.type(' again'); await page.waitForTimeout(400);
  say(await ev(() => document.querySelector('.destTag').textContent === 'Ideas' && document.activeElement.id === 'draft'), 'what you pick stays while you write on, the cursor too');
  await press('.dock [data-action="send"]'); await calm(700); let last = await ev(() => [notes[0].text, notes[0].place, notes[0].moved, view.notePick]);
  say(last[0] === 'Sara wants to see the new flat again' && last[1] === 'ideas' && last[2] && !last[3], 'it lands there, and the next one starts afresh', last);
  await type('find sleep'); await press('.dock [data-action="send"]'); await calm(600); say(await ev(() => view.brain?.find?.query === 'sleep' && beadList().some((one) => one.id === 'd')), 'a question is answered in the brain', await ev(() => view.brain));
  await ev(() => { notes = notes.filter((note) => note.id !== 'd2'); brainGo({ sel: partOf('todo'), note: null }); }); await calm(500);
  say(await ev(() => [...document.querySelectorAll('.brainList .bnNote')].pop().dataset.line === 'e' && !document.querySelector('.brainList .topicHead')), 'what is done stands at the end of its part, nothing to unfold'); await shot('done');
  await ev(() => brainGo({ sel: partOf('thoughts'), note: null })); await calm(400); const some = await ev(() => document.querySelectorAll('.brainList .bnNote').length);
  for (let step = 0; step < 12; step += 1) { await ev(() => (document.querySelector('.bnPage') || document.querySelector('.brainList')).scrollBy(0, 900)); await page.waitForTimeout(80); }
  const rest = await ev(() => [document.querySelectorAll('.brainList .bnNote').length, new Set([...document.querySelectorAll('.brainList .bnNote')].map((one) => one.dataset.line)).size, mindPart(partOf('thoughts')).length]); say(some < rest[2] && rest[0] === rest[2] && rest[1] === rest[2], 'a part goes on as you scroll, to its last note, each once', [some, rest]);
  await ev(() => brainGo({ sel: partOf('todo'), note: null })); await calm(400);
  /* out to the day, and the same pill on Home */
  await press('.brainList [data-line="b"] .bnText'); await page.waitForTimeout(500); await press('.bnTools [data-day-go]'); await until("time?.host === 'brain'"); await calm();
  say(await ev(() => Boolean(view.brain) && document.querySelector('.timeline .timeRow.on .timeNote')?.dataset.id === 'b'), 'See the day brings the day to you in Mind, with the note'); /* Marcus, 28 Dec: "You find the thought, and you find out where you were, what time" */
  await press('.timeDay'); await until("view.route === 'trends' && !view.brain && !veilBusy"); await calm();
  say(await ev(() => view.route === 'trends' && Boolean(document.querySelector('.dayAll #note-b'))), 'and the day over the strip opens the full day', await ev(() => [view.route, view.visitOpen]));
  await ev(() => { location.hash = '#/'; }); await page.waitForTimeout(600); await type('Sara wants a lamp'); await press('.dock .toMind'); await page.waitForTimeout(900); await ev(() => { if (!view.placeOpen) document.querySelector('.dock [data-action="note-pick-open"]').click(); }); await page.waitForTimeout(400); await press('.placePicks [data-place="memories"]'); await page.waitForTimeout(300); if (!(await ev(() => Boolean(document.querySelector('.placePicks'))))) await ev(() => { if (!view.placeOpen) document.querySelector('.dock [data-action="note-pick-open"]').click(); }); await page.waitForTimeout(300); say(await ev(() => { const row = document.querySelector('.placePicks').getBoundingClientRect(), one = document.querySelector('.placePicks [aria-pressed="true"]'), at = one.getBoundingClientRect(); return one.dataset.place === 'memories' && at.left >= row.left && at.right <= row.right; }), 'opened again, the place it is in stands in sight'); await press('.placePicks [data-place="work"]'); await page.waitForTimeout(300); await press('.dock [data-action="send"]'); await page.waitForTimeout(600);
  last = await ev(() => [notes[0].text, notes[0].place]); say(last.join() === 'Sara wants a lamp,work', 'on Home the same pill does the same', last);
  await ev(() => { closeComposer(); render(); }); await type('Legs were fine'); await press('.dock .toMind'); await page.waitForTimeout(900); await ev(() => { if (!view.placeOpen) document.querySelector('.dock [data-action="note-pick-open"]').click(); }); await page.waitForTimeout(300); await press('.placePicks [data-place="log"]'); await page.waitForTimeout(300); say(await ev(() => destination() === null && view.noteForce === 'training'), 'the training log is a place to pick too');
  /* said out loud */
  await ev(() => { closeComposer(); view.noteForce = null; view.listening = true; view.listeningAt = Date.now(); recording = { recorder: { state: 'inactive' }, chunks: [] }; render(); }); await page.waitForTimeout(300);
  const ends = () => ev(() => [...document.querySelectorAll('.dock :is([data-action="cancel-mic"], [data-action="stop-mic"], [data-action="send"])')].map((one) => { const { x, y } = one.getBoundingClientRect(); return `${Math.round(x)} ${Math.round(y)}`; }).join()), stood = await ends(), auto = await ev(() => document.querySelector('.destTag')?.textContent);
  await ev(() => { view.heardSoFar = 'remember to buy milk for Sara'; syncDock(); }); await page.waitForTimeout(200); const heard = await ev(() => document.querySelector('.destTag')?.textContent);
  say(auto === 'Training' && heard === 'Training', 'while you speak on Home it stays with training until you tap (2 Jan)', [auto, heard]); say(stood === await ends() && stood.split(',').length === 3, 'and no button moves', [stood, await ends()]); await shot('speak');
  await ev(() => { if (!view.placeOpen) document.querySelector('.dock [data-action="note-pick-open"]').click(); }); await page.waitForTimeout(300); await press('.placePicks [data-place="people"]'); await page.waitForTimeout(200); await ev(() => { recording = null; view.listening = false; sendSpoken('remember to buy milk for Sara'); }); last = await ev(() => notes[0].place); say(last === 'people', 'the place you tapped wins over what was heard', last);
  /* the note on a training day is in the brain too */
  await ev((day) => { closeComposer(); view.open.add(day); location.hash = '#/'; render(); }, DAY); await page.waitForTimeout(400);
  await press(`.dayWords[data-day="${DAY}"]`); await page.keyboard.press('Control+End'); await page.keyboard.type(' but good'); await ev(() => document.activeElement.blur()); await page.waitForTimeout(500);
  last = await ev((day) => notes.filter((note) => note.onDay === day).map((note) => [note.text, note.place, isoOf(note.at)]), DAY); say(JSON.stringify(last) === JSON.stringify([['Bench felt heavy but good', 'training', DAY]]), 'a training day\'s note is in the brain, once', last);
  await press(`.dayWords[data-day="${DAY}"]`); await page.keyboard.press('Control+a'); await page.keyboard.press('Backspace'); await ev(() => document.activeElement.blur()); await page.waitForTimeout(400); const gone = await ev((day) => notes.some((note) => note.onDay === day), DAY);
  await ev(() => { undoStep(); render(); }); await page.waitForTimeout(400); say(!gone && await ev((day) => notes.some((note) => note.onDay === day) && /^Bench felt heavy/.test(sessionFor(day).note) && notes.find((note) => note.onDay === day).text === sessionFor(day).note, DAY), 'taken away it goes from both, and Undo brings both back');
  /* a note half written when Exodia closes */
  if (desk) { await ev(() => mindGo({ sel: partOf('ideas'), note: null })); await until('view.brain && !veilBusy'); await calm(); await ev(() => localStorage.setItem(HALF_KEY(), JSON.stringify({ text: 'Half a thought', b: [], h: [], at: Date.now() }))); await page.goto(`${process.env.BASE}/?again#/notes`); say(await until("typeof notes !== 'undefined' && notes.filter((one) => one.text === 'Half a thought').length === 1"), 'closed in the middle of a new note: kept once'); say(await until('view.brain && !veilBusy'), 'and the old address opens the brain from the start too'); }
  say(!errors.length, 'no errors', errors);
  await browser.close();
  function placeName(id) { return { todo: 'To do', finds: 'Finds', work: 'Projects', people: 'People', ideas: 'Ideas', thoughts: 'Thoughts', memories: 'Memories', training: 'Movement' }[id]; }
};
Promise.all([run(true), run(false)]).then(() => { console.log(fails ? `Mind check: ${fails} problem(s)` : 'Mind check passed: notes live in the brain, one way everywhere.'); process.exit(fails ? 1 : 0); }, (error) => { console.log(`FAIL ${error.message.slice(0, 500)}`); process.exit(1); });

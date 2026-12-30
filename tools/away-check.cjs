// A whole note is easy to delete, from any of its lines, and comes back whole (Marcus, 26 Dec: "I want to delete the whole thing. There's
// no easy way to do that"). Delete stands in the box while you write in a note, however long it is. A note that came in one go has one time.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/away-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Away check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : JSON.stringify(more)?.slice(0, 500)); };
const STEPS = ['Is it broken?', 'Yes: can you fix it in an hour?', 'Yes: fix it today', 'No: ask for a price', 'No: do you use it every week?', 'Yes: keep it', 'No: give it away'];
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  for (const only of (process.env.ONLY || 'Newest,Finds').split(',')) await Promise.all([[393, false], [1440, true]].map(async ([wide, dark]) => { /* two at a time: more of them starve each other here */
    const phone = wide === 393, at = phone ? 'phone' : 'computer';
    const context = await browser.newContext({ viewport: { width: wide, height: phone ? 852 : 900 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: phone, isMobile: phone, serviceWorkers: 'block', colorScheme: dark ? 'dark' : 'light' }), page = await context.newPage();
    page.setDefaultTimeout(15000); page.on('pageerror', (error) => say(false, `${at}, error: ${error.message}`));
    await context.addInitScript((data) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, JSON.stringify({ version: 1, deviceId: 'away-check', name: 'Away test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', note: 'Slow and steady', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } }));
    await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
    await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
    await context.route('**/api/**', (route) => { const url = route.request().url(); route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d'] } : /letter/.test(url) ? { letters: [] } : { admin: true, cursor: 1, sessions: [], meta: null }) }); });
    const ev = (what, arg) => page.evaluate(what, arg), rest = (ms) => page.waitForTimeout(ms), shot = async (name) => { if (SHOTS) await ev(() => clearTimeout(view.toastTimer)); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `away-${name}-${wide}.png`) }); };
    const calm = async () => { await rest(200); await page.waitForFunction('!veilBusy', null, { timeout: 40000 }); await rest(900); };
    const row = '.brainList [data-line="tree"]', whole = () => ev(() => notes.map((note) => JSON.stringify(Object.entries(note).filter(([name]) => name !== 'tripNo').sort())).join('\n')), kept = () => ev(() => JSON.parse(localStorage.getItem(NOTES_KEY())).map((note) => note.id).join());
    const deletes = () => ev(() => [...document.querySelectorAll('button')].filter((one) => /^Delete/.test(one.textContent.trim() || one.getAttribute('aria-label') || '') /* a trash can since 29 Dec */ && !one.matches('.swipeDel') && one.checkVisibility({ visibilityProperty: true })).map((one) => (one.closest('.dock') ? 'box' : one.parentElement.className)).join()); /* where Delete stands */
    const press = async (spot) => { await ev(() => clearTimeout(view.toastTimer)); /* drawn slowly here: Undo waits for the test */ await (phone ? page.tap(spot) : page.click(spot)); };
    try {
      await page.goto(`${process.env.BASE}/#/`);
      await page.waitForFunction("window.__exodiaBooted && view.isAdmin && notesOn() && brainOn() && typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 60000 });
      await ev((steps) => {
        const old = Date.now() - 50 * 3600000, one = (id, place, text, more = {}) => wholeNote({ id, place, text, at: old, moved: true, ...more });
        openNotes();
        notes = [one('first', 'finds', 'Lamp shop on the corner', { lines: [{ at: old + 60000, text: 'Open until six' }, { at: old + 3600000, text: 'Asked for the price' }] }), one('tree', 'finds', 'Decision tree: keep it or give it away', { lines: steps.map((text, index) => ({ at: old + index + 1, text })) }), one('last', 'finds', 'Ramen near the station'), one('day', 'training', 'Slow and steady', { onDay: '2026-01-05' })];
        saveNotes(); beadsNow();
      }, STEPS);
      const before = await whole();
      for (const [name, where] of [['Finds', { place: 'finds' }], ['Newest', { all: true }]].filter(([name]) => name === only)) {
        await ev((where) => mindGo({ sel: where.place ? partOf(where.place) : null, all: Boolean(where.all), note: null }), where); await page.waitForFunction('view.brain'); await calm();
        const times = await ev(() => ['tree', 'first'].map((id) => document.querySelectorAll(`.brainList [data-line="${id}"] .noteLineRow .noteTime`).length));
        say(times.join() === '0,2', `${at}, ${name}: a note that came in one go has no time on each line, lines written one by one keep theirs`, times); await shot(`${name}-closed`);
        if (!phone) { /* the keyboard's Delete takes the note with the line beside it (Marcus, 29 Dec) */
          const box = await page.locator('.brainList [data-line="last"]').boundingBox(); await page.mouse.move(5, 5); await page.mouse.move(box.x + 60, box.y + 12); await page.mouse.move(box.x + 64, box.y + 13); await rest(700); await shot(`${name}-rest`);
          await page.keyboard.press('Delete'); await ev(() => new Promise((done) => setTimeout(() => { clearTimeout(view.toastTimer); done(); }, 60))); await rest(600); await shot(`${name}-key`);
          say(await kept() === 'first,tree,day', `${at}, ${name}: Delete on the keyboard takes the note under the mouse`, await kept());
          await page.keyboard.press('Control+z'); await rest(700); say(await whole() === before && await page.locator('.brainList [data-line="last"]').count() === 1, `${at}, ${name}: Ctrl Z brings it back whole, in its place`);
        }
        const line = `${row} .noteLineRow:nth-child(2) .noteText`, top = () => ev((spot) => Math.round(document.querySelector(spot).getBoundingClientRect().top), line);
        await ev((spot) => document.querySelector(spot).scrollIntoView({ block: 'center' }), line) /* at once: a list redrawn in between failed it for nothing */; await rest(200); const was = await top(); await press(line); await rest(600);
        say(await page.locator(`${row} .bnTools [data-note-lock]`).count() === 1, `${at}, ${name}: a tap on a line under a note shows what you can do with the note`);
        if (!phone) say(Math.abs(await top() - was) < 2, `${at}, ${name}: the line you tapped stays where it is`, [was, await top()]);
        const seen = await ev(() => { const box = document.querySelector('.dock [data-write="delete"]')?.getBoundingClientRect(), hit = box && document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2); return Boolean(hit?.closest('[data-write="delete"]')); });
        say(seen, `${at}, ${name}: Delete stands in the box, in sight`); await shot(`${name}-line`);
        await press('.dock [data-write="delete"]'); await ev(() => new Promise((done) => setTimeout(() => { clearTimeout(view.toastTimer); done(); }, 200))); await rest(700);
        say(await kept() === 'first,last,day' && await page.locator(row).count() === 0, `${at}, ${name}: one tap and the whole note is gone`, await kept()); await shot(`${name}-gone`);
        await press('.toast [data-action="undo-change"]'); await rest(700);
        say(await whole() === before && await page.locator(row).count() === 1, `${at}, ${name}: Undo brings all of it back, in its place`, (await whole()).split('\n').filter((one) => !before.includes(one)));
        /* it has one place (Marcus, 27 Dec: "super inconsistent. Where is to delete?") */
        await press(`${row} .bnText`); await rest(600); say(await deletes() === 'box', `${at}, ${name}: one Delete, in the box and nowhere else`, await deletes());
      }
      if (only === 'Newest') { await context.close(); return; }
      /* on the computer a note opens beside Home too */
      if (!phone) {
        await ev(() => { leaveBrain(); }); await page.waitForFunction('!view.brain && !veilBusy'); await rest(900); const card = '.brainCard [data-brain-note]', id = await ev((spot) => document.querySelector(spot).dataset.brainNote, card);
        await press(card); await rest(700); say(await deletes() === 'box' && await ev((id) => writingIn()?.dataset.id === id, id), `${at}, beside Home: a note you open has its Delete in the box`, await deletes()); await shot('beside');
        await press('.dock [data-write="delete"]'); await rest(600); const out = await kept(); await press('.toast [data-action="undo-change"]'); await rest(500); say(!out.split(',').includes(id) && await whole() === before, `${at}, beside Home: deleted, and Undo`, out);
      }
      /* a note's words also stand on its training day: both go, both come back */
      await ev(() => mindGo({ sel: partOf('training'), note: null })); await calm();
      const day = () => ev(() => sessionFor('2026-01-05').note || '');
      await press('.brainList [data-line="day"] .bnText'); await rest(500); await press('.dock [data-write="delete"]'); await ev(() => new Promise((done) => setTimeout(() => { clearTimeout(view.toastTimer); done(); }, 200))); await rest(600); const off = await day(); await press('.toast [data-action="undo-change"]'); await rest(600);
      say(off === '' && await day() === 'Slow and steady', `${at}: a training day's note goes from the day too, and Undo brings it back there`, [off, await day()]);
      /* all the words taken out of a note: it goes the same way */
      await ev(() => mindGo({ sel: partOf('finds'), note: null })); await calm(); await press('.brainList [data-line="last"] .bnText'); await rest(500);
      await ev(() => { writingIn().textContent = ''; writingIn().blur(); setTimeout(() => clearTimeout(view.toastTimer), 300); }); await rest(700); const emptied = await kept(); await press('.toast [data-action="undo-change"]'); await rest(500);
      say(emptied === 'first,tree,day' && await whole() === before, `${at}: a note left without words is deleted, and Undo brings its words back`, emptied);
      /* the same button in the calendar and on a training day */
      await ev(() => { leaveBrain(); }); await rest(1500); await ev(() => dayGo(noteOn(notes.find((note) => note.id === 'tree')).iso, 'tree')); await rest(1500);
      if (await page.locator('#note-tree .noteText').count()) {
        await press('#note-tree .noteText'); await rest(500); say(await deletes() === 'box', `${at}, calendar: one Delete, in the box and nowhere else`, await deletes());
        await page.locator('.dock [data-write="done"]').click({ trial: true }); await rest(400); /* the box has risen and stands still, as when a finger gets there */
        await press('.dock [data-write="done"]'); await rest(500); say(await page.locator('#note-tree .noteActs').count() === 0, `${at}, calendar: Done closes the note, as in the mind`);
        await press('#note-tree .noteMeta'); await rest(600); say(await deletes() === 'box' && await page.locator('#note-tree .noteActs').count() === 1, `${at}, calendar: opened by the line under it, Delete stands in the box too`, await deletes());
        await press('.dock [data-write="delete"]'); await rest(600); const out = await kept(); await press('.toast [data-action="undo-change"]'); await rest(500);
        say(out === 'first,last,day' && await whole() === before, `${at}, calendar: Delete in the box, and Undo`, out); await shot('calendar');
      } else say(false, `${at}, calendar: the note is there`);
      await ev(() => { location.hash = '#/'; }); await rest(900); await ev(() => { homeDay('2026-01-05'); render(); }); await rest(600); const words = '.dayWords[data-day="2026-01-05"]';
      if (await page.locator(words).count()) {
        await page.locator(words).scrollIntoViewIfNeeded(); await press(words); await rest(500); await press('.dock [data-write="delete"]'); await rest(700); const left = await day(); await press('.toast [data-action="undo-change"]'); await rest(700);
        say(left === '' && await day() === 'Slow and steady', `${at}, a training day: Delete in the box, and Undo`, [left, await day()]);
      } else say(false, `${at}: the day's note is on Home`);
    } catch (error) { say(false, `${at}: ${error.message.split('\n').slice(0, 9).join(' ')}`); await shot('failed'); }
    await context.close();
  }));
  await browser.close();
  console.log(fails ? `${fails} failed` : 'All good'); process.exit(fails ? 1 : 0);
})();

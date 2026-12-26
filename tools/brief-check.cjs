// The morning brief (32-brief.js): one tap opens it, what is on it, nothing in it moves, it runs evenly, and only where the
// beta is on. Run: sh tools/with-server.sh node tools/brief-check.cjs. Exits 1 on any problem. tools/check.sh runs it.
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
  says('a friend has no button and no way in', await friend.evaluate(() => { briefOpen(); return !document.querySelector('.briefBtn') && !brief; }));
  await friend.context().close();

  const page = await open(true, { width: 393, height: 852 }), until = (test, arg) => page.waitForFunction(test, arg, { timeout: 12000 }).then(() => true, () => false);
  const words = () => page.evaluate(() => document.querySelector('.briefIn')?.innerText || '');
  await page.evaluate(() => {
    const now = Date.now(), noon = new Date().setHours(12, 0, 0, 0); openNotes(); view.unlocked = true;
    notes = [{ id: 't1', place: 'todo', text: 'Ring the plumber tomorrow at 12', at: now - DAY, due: noon, timed: true }, { id: 't2', place: 'todo', text: 'Buy chalk', at: now - 2 * DAY }, { id: 't3', place: 'todo', text: 'Secret errand', at: now, locked: true }, { id: 't4', place: 'todo', text: 'Done before', at: now, done: true }, { id: 't5', place: 'todo', text: 'Not until later', at: now, due: noon + 5 * DAY }, { id: 'm1', place: 'thoughts', text: 'Secret memory', at: now - 400 * DAY, locked: true }, { id: 'm2', place: 'thoughts', text: 'Fresh thought', at: now - DAY }];
    saveNotes(); render();
  });
  await page.locator('.briefBtn').tap();
  says('one tap opens it', await until(() => document.querySelector('.brief') && !veilBusy));
  let said = await words();
  says('today: dated by the hour, then the rest; not what is done, later or locked', /Ring the plumber\s+12:00\s+Buy chalk/.test(said) && !/Secret|Done before|Not until|tomorrow/.test(said), said);
  says('no old note: a day you trained', /Memory[\s\S]*Squat \d+ × 5/.test(said) && !/Fresh/.test(said), said);
  says('the sand draws', await until(() => document.querySelector('.brief canvas.on')));
  const spots = () => page.evaluate(() => [...document.querySelectorAll('.brief :is(h1, h2, button, p, span)')].map((one) => { const { x, y, width, height } = one.getBoundingClientRect(); return [x, y, width, height].map(Math.round).join(' '); }).join('|'));
  const before = await spots();
  await page.locator('[data-brief-done="t2"]').tap(); await page.waitForTimeout(700);
  says('a to-do ticked is done and stays where it is', await page.evaluate(() => notes.find((note) => note.id === 't2').done === true && Boolean(document.querySelector('.briefRow.done[data-id="t2"]'))) && await spots() === before);
  await page.locator('[data-brief-done="t2"]').tap();
  says('and back with another tap', await page.evaluate(() => !notes.find((note) => note.id === 't2').done && !document.querySelector('.briefRow.done')));
  /* evenly at a phone's speed: the sand must never hold the page up */
  const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  /* twice: the sync every fifteen seconds also takes a moment (with or without the sand), and lands in one of them at most */
  const quiet = () => page.evaluate(() => new Promise((done) => { const long = []; const eye = new PerformanceObserver((list) => long.push(...list.getEntries().map((one) => Math.round(one.duration)))); eye.observe({ entryTypes: ['longtask'] }); setTimeout(() => { eye.disconnect(); done(long); }, 2500); }));
  let busy = await quiet(); if (busy.length) busy = await quiet();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  says('the sand never holds the page up', busy.length === 0, busy);
  await page.evaluate(() => { try { reloadInPlace(); } catch { /* loading */ } }); await page.waitForTimeout(300);
  await page.goto('about:blank'); await page.goto(`${base}/#/`); /* a reload comes back empty here */
  says('an update brings it back, with the same memory', await until(() => window.__exodiaBooted && document.querySelector('.brief .briefMemory')) && (await words()).split('Memory')[1] === said.split('Memory')[1], await words());
  await page.waitForFunction(() => view.isAdmin); await page.locator('.briefClose').tap();
  says('× closes it', await until(() => !brief && !document.querySelector('.brief') && !document.getElementById('app').inert && !veilBusy));
  await page.evaluate(() => { notes.push({ id: 'm3', place: 'thoughts', text: 'By the lake, summer 2019', at: Date.now() - 3 * DAY }); saveNotes(); });
  await page.locator('.briefBtn').tap(); await until(() => document.querySelector('.brief'));
  said = await words(); says('a note about an old day is a memory', /Memory\s+\d+ years ago\s+By the lake/.test(said), said);
  await page.locator('.briefMemory').tap(); /* while the dark still lifts */
  says('a tap on it goes to the note', await until(() => !brief && view.route === 'notes' && document.getElementById('note-m3')));
  says('no AI is asked for it', !sent.some((path) => /note-read|note-change|note-picture|parse|add|search/.test(path)), sent);
  const wide = await open(true, { width: 1440, height: 900 });
  await wide.locator('.briefBtn').click(); await wide.waitForFunction(() => document.querySelector('.brief') && !veilBusy);
  says('on a computer the words stand beside the sand', await wide.evaluate(() => document.querySelector('.briefParts').getBoundingClientRect().right < innerWidth * 0.5));
  await wide.keyboard.press('Escape');
  says('Escape closes it', await wide.waitForFunction(() => !document.querySelector('.brief'), null, { timeout: 8000 }).then(() => true, () => false));
  says('no errors', !errors.length, errors);
  await browser.close();
  console.log(problems.length ? `Brief check: ${problems.length} problem(s)` : 'Brief check passed: 16 things about the morning brief.');
  process.exit(problems.length ? 1 : 0);
})().catch((error) => { console.log(`FAIL ${error.message.slice(0, 400)}`); process.exit(1); });

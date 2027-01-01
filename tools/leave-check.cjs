// Out of Mind, whichever way (Marcus, 26 Dec: note names lay over Admin after Back, "after exiting Mind I always find myself scrolled
// down"): nothing of Mind stays on the page, and the page is where it was before, also after scrolling in there.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/leave-check.cjs      SHOTS=<folder> keeps pictures, AT=phone or computer, PART=out, same or covers: only that, ONLY=picking: from that page
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Leave check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const iso = (back) => new Date(Date.now() - back * 864e5).toISOString().slice(0, 10);
const LOG = JSON.stringify({ version: 1, deviceId: 'leave-check', name: 'Leave test', started: true, bests: {}, log: [], sessions: Array.from({ length: 30 }, (_, index) => ({ date: iso(index * 2 + 1), exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }, { name: 'Squat', sets: [{ kg: '120', reps: '5' }] }] })), body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
/* from which page, how far down, the way out, the page you should be on, inside the brain or not */
const WAYS = [['together', 'cross', 'together'], ['together', 'back', 'help'], ['together', 'link', 'you'], ['', 'cross', 'home'], ['', 'escape', 'home'], ['', 'link', 'you'], ['trends', 'back', 'help'], ['trends', 'cross', 'trends'], ['you', 'back', 'you'], ['', 'back', 'help', true], ['', 'cross', 'home', true]];
const run = async (desk) => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: desk ? { width: 1100, height: 760 } : { width: 393, height: 700 }, deviceScaleFactor: SHOTS ? 2 : 1, colorScheme: process.env.DARK ? 'dark' : 'light', hasTouch: !desk, isMobile: !desk, serviceWorkers: 'block' }), page = await context.newPage(), errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await context.addInitScript((data) => { if (localStorage.getItem('exodia.v1')) return; localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, LOG);
  await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  await context.route('**/api/**', (route) => { const url = route.request().url(); route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d'] } : /letter/.test(url) ? { letters: [] } : { admin: true, cursor: 1, sessions: [], meta: null }) }); });
  await page.goto(`${process.env.BASE}/#/`);
  await page.waitForFunction("window.__exodiaBooted && view.isAdmin && notesOn() && brainOn() && typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 60000 });
  const ev = (what, arg) => page.evaluate(what, arg), wait = (ms) => page.waitForTimeout(ms), until = (what) => page.waitForFunction(what, null, { timeout: 20000 }).then(() => true, () => false);
  await ev(() => { const now = Date.now(); openNotes(); notes = Array.from({ length: 40 }, (_, index) => wholeNote({ id: `z${index}`, place: ['work', 'todo', 'people', 'finds', 'ideas'][index % 5], text: `Small note ${index}`, at: now - index * 36e5, moved: true })); saveNotes(); beadsNow(); render(); for (const id of ['z1', 'z2', 'z3']) noteUsed(id); }); /* opened before, so their names stand by the brain (since v888 only notes about the same thing are linked, which these are not) */
  const at = () => ev(() => ({ page: view.route, top: Math.round(scroller().scrollTop), names: document.querySelectorAll('.brainNames, .insideNames').length, left: Boolean(view.brain || view.body3dOpen || document.querySelector('.body3dOver.in') || document.documentElement.classList.contains('inBrain') || document.documentElement.classList.contains('brainInside')) }));
  const OUT = { cross: () => ev(() => brainClose()), escape: () => page.keyboard.press('Escape'), back: () => ev(() => history.back()), link: () => ev(() => { location.hash = '#/you'; }) };
  if (!/same|covers/.test(process.env.PART || '')) for (const [from, way, to, within] of WAYS) {
    await ev(() => { location.hash = '#/help'; }); await until("view.route === 'help'"); await ev((hash) => { view.homeScroll = 0; location.hash = `#/${hash}`; }, from); await until(`view.route === '${from || 'home'}'`); await wait(250);
    await ev(() => scrollPage(250)); await wait(100); const before = await at();
    await ev(() => mindGo()); const came = await until('view.brain && !veilBusy && document.querySelector(".brainNames")');
    if (within) { await ev(() => insideOpen()); await until("inside && !veilBusy"); }
    /* the wheel past the end of the list; on the phone the keyboard moves the page, which only a real one does */
    if (desk && !within) { const box = await page.locator('.brainList').boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); for (let step = 0; step < 4; step += 1) { await page.mouse.wheel(0, 900); await wait(50); } await wait(200); } else await ev(() => scrollPage(scroller().scrollTop + 400));
    await OUT[way](); await until(`!veilBusy && view.route === '${to}' && !view.brain`); await wait(450); const after = await at();
    const same = to === (from || 'home'), ok = came && before.top === 250 && !after.names && !after.left && after.page === to && after.top === (same ? 250 : 0);
    if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${desk ? 'computer' : 'phone'}, Mind from ${from || 'home'}${within ? ', inside the brain' : ''}, out by ${way}: ${same ? 'where you were' : `on ${to}`}, nothing left over it`, ok ? '' : JSON.stringify([came, before, after]));
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${desk ? 'computer' : 'phone'}-${from || 'home'}-${way}${within ? '-inside' : ''}.png`) });
  }
  {
  /* Mind is the same Mind from every page (Marcus, 27 Dec: from Train together its Strength / Recovery switch lay in it, and no box): what
     you see and can tap, in the brain and with the whole body and Anatomy on, is what Home's shows. Then back on that page as it was. */
  const iso = (ahead) => new Date(Date.now() + ahead * 864e5).toISOString().slice(0, 10);
  const inMind = () => ev(() => { const see = (one) => one.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && one.getBoundingClientRect().width > 0; return { shown: [...document.querySelectorAll('.openTools button, .body3dModes, .b3dList .muscleRow, .brainOne header, .dock .prompt, .dock .door, .segment')].filter((one) => see(one) && (!one.closest('.page, .right') || one.closest('.body3dOver'))).map((one) => `${one.className.replace(/ (on|picked|open|still)\b/g, '')}|${one.getAttribute('aria-label') || ''}`), floor: Math.round(innerHeight - document.querySelector('.body3dOver').getBoundingClientRect().bottom), people: body3d.debug?.state?.().people ?? null }; });
  const friend = { handle: 'b'.repeat(16), name: 'Alva', shares: { strength: true, recovery: true }, sessions: [], body: { kg: 65, cm: 170, sex: 'female', exact: true }, tops: [] };
  let home = null; const only = process.env.ONLY;
  if (!/out|covers/.test(process.env.PART || '')) for (const [name, hash, first] of [['Home', '', null], ['Trends', 'trends', null], ['Settings', 'you', null], ['Train together on Workout', 'together', () => { view.together.show = 'focus'; render(); }], ['Train together, your figure opened', 'together', () => { body3d.expand(ownFigure()); view.body3dOpen = true; render(); }], ['Train together, picking muscles', 'together', () => { keepSocial({ ...view.social, plans: [{ id: 'plan', date: view.together.date, kind: 'Push', by: 'me', version: 1, sent: true, muscles: [], members: [{ me: true, name: 'Test', going: 'yes', skip: [] }, { handle: 'b'.repeat(16), name: 'Alva', going: 'yes', skip: [] }] }] }); render(); document.querySelector('[data-action="together-muscles"]').click(); }]].filter(([name]) => !only || name === 'Home' || name.includes(only))) {
    await ev((to) => { location.hash = '#/help'; return to; }, hash); await until("view.route === 'help'"); await ev((to) => { location.hash = `#/${to}`; }, hash); await until(`view.route === '${hash || 'home'}'`);
    if (hash === 'together') { await ev(([who, day]) => { keepSocial({ me: { name: 'Test', handle: 'a'.repeat(16), shares: {} }, friends: [who] }); view.together.people = new Set([who.handle]); view.together.date = day; view.together.chosen = true; render(); }, [friend, iso(2)]); await wait(600); if (first) await ev(first); await wait(700); }
    const was = await ev(() => [view.together?.date, view.together?.show, view.together?.picking, location.hash]);
    await ev(() => mindGo()); await until('view.brain && !veilBusy'); await wait(900); const brain = await inMind(); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `in-${desk ? 'computer' : 'phone'}-${name.replace(/\W+/g, '-')}.png`) });
    await ev(() => { brainBody(); fleshSet(true); }); await until("getComputedStyle(document.querySelector('.dock')).visibility === 'hidden'"); await wait(SHOTS ? 4000 : 900); const body = await inMind(); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `body-${desk ? 'computer' : 'phone'}-${name.replace(/\W+/g, '-')}.png`) }); await ev(() => fleshSet(false));
    const seen = JSON.stringify([brain, body]); home ||= seen; const alike = seen === home && brain.shown.some((one) => one.startsWith('prompt'));
    if (!alike) fails += 1; console.log(`${alike ? 'ok  ' : 'FAIL'} ${desk ? 'computer' : 'phone'}, Mind from ${name} is Home's Mind, box and all`, alike ? '' : `${home}\n     ${seen}`);
    await ev(() => brainClose()); await until('!veilBusy && !view.brain'); await wait(500); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `out-${desk ? 'computer' : 'phone'}-${name.replace(/\W+/g, '-')}.png`) });
    if (hash !== 'together') continue;
    const now = await ev(() => [view.together?.date, view.together?.show, view.together?.picking, location.hash]); await ev(() => { if (view.together.picking) document.querySelector('[data-action="together-muscles"]').click(); }); await wait(200);
    const page2 = await ev(() => { const on = view.route === 'together' && Boolean(document.querySelector('.tgSquad .body3dSlot')) && !view.body3dOpen; body3d.expand(ownFigure()); view.body3dOpen = true; render(); const back = Boolean(document.querySelector('.body3dModes [data-show="strength"]')); body3d.collapse(); view.body3dOpen = false; render(); return [on, back]; });
    const right = JSON.stringify(was) === JSON.stringify(now) && page2[0] && page2[1]; if (!right) fails += 1; console.log(`${right ? 'ok  ' : 'FAIL'} ${desk ? 'computer' : 'phone'}, back in ${name}: as you left it, and an opened figure has its Strength / Recovery`, right ? '' : JSON.stringify([was, now, page2]));
  }
  /* a set typed in Mind goes to the log and out of the dark, to Home where the day is */
  await ev(() => { location.hash = '#/help'; }); await until("view.route === 'help'"); await ev(() => { location.hash = '#/together'; }); await until("view.route === 'together'");
  await ev(() => mindGo()); await until('view.brain && !veilBusy'); await wait(500);
  await page.locator('#draft').click(); await page.keyboard.type('bench 60 5'); await wait(300); await page.keyboard.press('Enter'); await until("!view.brain && !veilBusy && view.route === 'home'"); await wait(500);
  const typed = await ev(() => [view.route, location.hash, state.sessions[state.sessions.length - 1]?.date === todayIso() || state.sessions[0]?.date === todayIso(), document.documentElement.classList.contains('inBrain')]), stays = typed.join() === 'home,#/,true,false';
  if (!stays) fails += 1; console.log(`${stays ? 'ok  ' : 'FAIL'} ${desk ? 'computer' : 'phone'}, a set typed in Mind from Train together is logged, and you see it on Home`, stays ? '' : JSON.stringify(typed));
  /* a ride alone is training too (Marcus, 28 Dec: "This was supposed to go on my tranig today"); with more in it, or placed by hand, a note */
  const [missed, taken, placed] = await ev(() => { const ride = ['Bike 10', 'bike 10 min', 'Biked 10 km', 'I just biked for ten minutes.', '5k run', 'Ran 5 km in 27 minutes', 'Walk 30 min today', 'Bike to work 10 min', 'Padel 1 hour', 'cyklade 20 minuter', 'Cycling 10 minutes yesterday', 'bike intense 10 min', 'bench 100x5'], note = ['Walk 2 dogs', 'Run 5 km with Sam', 'Bike 10 km tomorrow', 'bike 10 km friday', 'Bike 10 years old', 'Brunch 2 hours', 'Meeting 30 min', 'Boxing day 2 hours', 'Buy bike 10', 'Bike', 'Tennis 19', 'Connect Exodia to bike trainer', 'Remember to run 5 km']; const out = [ride.filter((one) => !forTheLog(one)), note.filter(forTheLog)]; view.noteForce = 'note'; view.notePick = 'training'; out.push(forTheLog('Bike 10')); view.noteForce = null; view.notePick = null; return out; });
  const sorts = !missed.length && !taken.length && !placed; if (!sorts) fails += 1; console.log(`${sorts ? 'ok  ' : 'FAIL'} ${desk ? 'computer' : 'phone'}, in Mind a ride or a run goes to the log, anything more in the line stays a note`, sorts ? '' : JSON.stringify([missed, taken, placed]));
  /* writing on the phone's keyboard, made up here: the icons beside the list never lie on Done or the box, and nothing shows behind the row (Marcus's picture, 28 Dec) */
  if (!desk) {
    await ev(() => { window.padTo = (tall) => { Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => innerHeight - tall }); visualViewport.dispatchEvent(new Event('resize')); }; mindGo(); }); await until('view.brain && !veilBusy'); await wait(700);
    const over = () => ev(() => { const row = document.querySelector(writingIn() ? '.dock .promptBar' : '.dock .prompt').getBoundingClientRect(), icons = [...document.querySelectorAll('.openTools button')].filter((one) => one.checkVisibility({ visibilityProperty: true })).map((one) => one.getBoundingClientRect()); return [icons.length > 4, Math.max(...icons.map((one) => one.bottom)) <= row.top + 1, Math.min(...icons.map((one) => one.top)) >= 40, writingIn() ? document.querySelector('.brainOne').getBoundingClientRect().bottom >= innerHeight - 1 : document.querySelector('.brainOne').getBoundingClientRect().bottom <= row.top + 1 && document.querySelector('.bnPage').offsetHeight > 60]; });
    await page.locator('.brainOne .bnText').first().click(); await ev(() => padTo(300)); await wait(400); const inNote = await over(); await page.click('.dock .writeDone'); await ev(() => padTo(0)); await wait(300);
    await page.locator('#draft').click(); await ev(() => padTo(300)); await wait(400); const inBox = await over(); await ev(() => { document.activeElement.blur(); padTo(0); }); await wait(200);
    const clear = [...inNote, ...inBox].every(Boolean); if (!clear) fails += 1; console.log(`${clear ? 'ok  ' : 'FAIL'} phone, with the keyboard up in Mind the icons stand over Done and the box, never on them, and the list ends above the box`, clear ? '' : JSON.stringify([inNote, inBox]));
    await ev(() => brainClose()); await until('!veilBusy && !view.brain'); await wait(300);
  }
  await ev(() => mindGo()); await until('view.brain && !veilBusy'); await wait(500); const had = await ev(() => notes.length);
  await page.locator('#draft').click(); await page.keyboard.type('Bike 10'); await wait(300); await page.keyboard.press('Enter'); await until("!view.brain && !veilBusy && view.route === 'home'"); await wait(500);
  const rode = await ev((count) => { const day = state.sessions.find((one) => one.date === todayIso()); return [day?.cardio, day?.cardioName, notes.length - count]; }, had), rides = rode.join() === '10,Cycling,0';
  if (!rides) fails += 1; console.log(`${rides ? 'ok  ' : 'FAIL'} ${desk ? 'computer' : 'phone'}, "Bike 10" in Mind is today's training and no note`, rides ? '' : JSON.stringify(rode));
  }
  /* Marcus, 27 Dec: Home "scrolled down when you never did it". Back put the other page's place on Home; the wheel went through the map and the body full screen */
  const home = async (top) => { await ev(() => { location.hash = '#/help'; }); await until("view.route === 'help'"); await ev((to) => { view.homeScroll = to; location.hash = '#/'; }, top); await until("view.route === 'home'"); await wait(250); };
  const said = async (what, want) => { const { top } = await at(), ok = top === want; if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${desk ? 'computer' : 'phone'}, ${what}`, ok ? '' : `at ${top}, not ${want}`); };
  await home(250); await ev(() => { location.hash = '#/trends'; }); await until("view.route === 'trends'"); await wait(200); await ev(() => scrollPage(900)); await wait(150);
  await ev(() => { location.hash = '#/'; }); await until("view.route === 'home'"); await wait(200); await ev(() => history.back()); await until("view.route === 'trends'"); await wait(300); await ev(() => { location.hash = '#/'; }); await until("view.route === 'home'"); await wait(300);
  await said('Back to a page that was scrolled, then Home: Home where you left it', 250);
  if (desk) {
    const wheel = async () => { for (const [x, y] of [[550, 300], [900, 500]]) { await page.mouse.move(x, y); for (let step = 0; step < 4; step += 1) { await page.mouse.wheel(0, 500); await wait(40); } } await wait(200); };
    await home(0); await ev(() => earthOpen()); await until('earth && !veilBusy'); await wheel(); await ev(() => earthClose()); await until('!earth && !veilBusy'); await wait(300); await said('the wheel over the map', 0);
    await ev(() => { location.hash = '#/trends'; }); await until("view.route === 'trends'"); await wait(400); await ev(() => { body3d.expand(0); view.body3dOpen = true; drawOver(); }); await wait(500); await wheel(); await said('the wheel over the body full screen', 0);
    await ev(() => { location.hash = '#/'; }); await until("view.route === 'home'");
  }
  /* Marcus, 30 Dec: Home "scroll down … without me actually having scrolled down. After being inside the mind and stuff". The iPhone's keyboard moves the page
     under what covers it, and once more as it goes away after it; moved here by hand, as only a real iPhone has that keyboard. Your own scroll right after stays. */
  const gone = '!veilBusy && !earth && !view.brain && !time && !view.body3dOpen', COVERS = [['Mind', () => mindGo(), 'view.brain && !veilBusy', () => brainClose()], ['the map', () => earthOpen(), 'earth && !veilBusy', () => doorGo('log')], ['the map from Mind', () => { mindGo(); const go = setInterval(() => { if (view.brain && !veilBusy) { clearInterval(go); doorGo('earth'); } }, 60); }, 'earth && !veilBusy', () => doorGo('log')], ['the timeline', () => timeOpen(), 'time', () => timeClose()], ['the body full screen', () => { body3d.expand(0); view.body3dOpen = true; drawOver(); }, 'view.body3dOpen', () => { view.body3dOpen = false; body3d.collapse(); drawOver(); }]];
  for (const [name, go, there, leave] of COVERS) for (const start of [0, 250]) {
    await home(start); await ev(go); await until(there); await wait(150); await ev(() => scrollTo(0, scrollY + 260)); await wait(100); await ev(leave); await until(gone);
    if (!/body/.test(name)) { await ev(() => scrollTo(0, scrollY + 180)); } await wait(700); await said(`out of ${name}, the page moved by itself in there and after it`, start);
    if (await ev(() => view.homeScroll || 0) !== start) { fails += 1; console.log(`FAIL ${name}: Home remembers another place`); }
  }
  await home(0); await ev(() => mindGo()); await until('view.brain && !veilBusy'); await ev(() => brainClose()); await until(gone); await page.mouse.move(desk ? 550 : 200, 400); await page.mouse.wheel(0, 150).catch(() => ev(() => { document.dispatchEvent(new Event('touchmove')); scrollTo(0, 150); })); await wait(1500); await said('your own scroll right after Mind stays', 150);
  /* Marcus, 1 Jan: far down Home, "click the Exodia in the top and it goes to the top. And you see it go to the top" */
  await home(0); await ev(() => { const more = document.querySelector('[data-action="home-more"]'); more?.click(); }); await wait(200); await ev(() => scrollTo(0, 1e6)); await wait(300);
  await ev(() => { window.wentBy = [scrollY]; addEventListener('scroll', () => wentBy.push(scrollY)); }); await page.click(desk ? '.sideBrand' : '.brand'); await until('scrollY < 1'); await wait(200);
  const went = await ev(() => wentBy), between = new Set(went.filter((top) => top > 1 && top < went[0] - 1)).size, seen = went[0] > 600 && between > 5 && went.every((top, index) => !index || top <= went[index - 1] + 1) && await ev(() => scrollY === 0 && view.route === 'home' && !view.homeScroll);
  if (!seen) fails += 1; console.log(`${seen ? 'ok  ' : 'FAIL'} ${desk ? 'computer' : 'phone'}, Exodia at the top, tapped far down Home: you see the page travel to its start`, seen ? '' : JSON.stringify(went.slice(0, 20)));
  await home(0); await ev(() => mindGo()); await until('view.brain && !veilBusy'); await ev(() => scrollPage(600)); await wait(100);
  const kept = await ev(() => { let scroll = null; const put = Storage.prototype.setItem; Storage.prototype.setItem = function (key, value) { if (key === RESUME_KEY) { scroll = JSON.parse(value).scroll; throw 0; } return put.call(this, key, value); }; reloadInPlace(); return scroll; }).catch(() => 'lost');
  if (kept !== 0) fails += 1; console.log(`${kept === 0 ? 'ok  ' : 'FAIL'} ${desk ? 'computer' : 'phone'}, an update while you are in Mind keeps Home's own place`, kept === 0 ? '' : kept);
  if (errors.length) { fails += 1; console.log('FAIL no errors', errors.slice(0, 3)); }
  await browser.close();
};
Promise.all((process.env.AT ? [process.env.AT === 'computer'] : [true, false]).map(run)).then(() => { console.log(fails ? `${fails} wrong` : 'Out of Mind you are where you were, with nothing left over the page'); process.exit(fails ? 1 : 0); }, (error) => { console.log('FAIL', error.message); process.exit(1); });

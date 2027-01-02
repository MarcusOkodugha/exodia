// A box you missed flies into Notifications and waits there (Marcus, 28 Dec: "you can see that box flying clearly into notifications ... all
// those kinds of boxes that maybe you missed"): a friend's lifts, a level-up, a PR without an anatomy, What's new. Its row brings the same box
// back; used, it is gone; one box is one row. The box goes by the rule it had: a first quick tap only sets it aside, a level-up stays until Done.
// Use: sh tools/with-server.sh node tools/missed-check.cjs      (SHOTS=<folder> keeps pictures, ONLY=phone,news)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const day = (back) => new Date(Date.now() - back * 86400000).toLocaleDateString('sv', { timeZone: 'Europe/Stockholm' });
const lift = (name, ...sets) => ({ name, sets: sets.map(([kg, reps]) => ({ kg: String(kg), reps: String(reps), edited: true })) });
const old = [30, 26, 22, 18].map((back) => ({ date: day(back), cardio: 0, exercises: [lift('Bench Press', [100, 5]), lift('Incline Bench Press', [80, 6]), lift('Overhead Press', [55, 5]), lift('Squat', [130, 5]), lift('Deadlift', [160, 5]), lift('Barbell Row', [75, 6])] }));
const HANDLE = 'b'.repeat(16), BODY = { kg: 105, sex: 'male', cm: 185, age: 30 };
const theirs = (date, ...exercises) => ({ date, exercises });
const socialOf = (sessions) => ({ me: { name: 'Olle', handle: 'a'.repeat(16), shares: {} }, plans: [{ id: 1, date: day(0), kind: 'Push', by: 'me', muscles: [], members: [{ me: true, going: 'yes' }, { handle: HANDLE, name: 'Friend', going: 'yes' }] }], notices: [], requests: [], friends: [{ handle: HANDLE, name: 'Friend', shares: { recovery: true, strength: true, workouts: true }, body: { kg: 75, sex: 'male', cm: 180, exact: true }, sessions, tops: [] }] });
let fails = 0; const say = (ok, what, got = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : ` (${JSON.stringify(got)})`}`); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const open = async (who, { size = [393, 852], touch = true, admin = false, sessions = old, body = BODY, more = {}, friend = [theirs(day(0), lift('Dips', [20, 8]), lift('Cable Fly', [30, 12]))], news = 'hands,instant,paste,seethrough', still = false }) => {
    const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block', timezoneId: 'Europe/Stockholm', deviceScaleFactor: process.env.SHOTS ? 2 : 1, reducedMotion: still ? 'reduce' : 'no-preference' });
    const net = { social: socialOf(friend) };
    await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/friends|together/.test(route.request().url()) ? net.social : { cursor: 1, sessions: [], meta: null, admin, launched: ['friends', 'body3d'], name: 'Olle' }) }));
    await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(process.env.THREE_DIR, route.request().url().split('three@0.170.0/')[1])) }));
    await context.addInitScript(([text, seen]) => { if (location.protocol === 'about:') return; if (localStorage.getItem('exodia.v1')) return; localStorage.setItem('exodia.v1', text); if (seen) localStorage.setItem('exodia.highlightsSeen', seen); localStorage.setItem('exodia.bodyPill', 'done'); localStorage.setItem('exodia.anatomyNudge', 'done'); }, [JSON.stringify({ version: 1, deviceId: 'missed', name: 'Olle', started: true, bests: {}, body, sessions, log: [], ...more }), news]);
    const page = await context.newPage(); page.on('pageerror', (error) => say(false, `${who}: no page error`, error.message));
    const go = async () => { await page.goto('about:blank'); await page.goto(`${process.env.BASE}/#/`); await page.waitForSelector('.session', { timeout: 20000 }); };
    await go();
    const tap = async (sel) => (touch ? page.tap(sel) : page.click(sel)), beside = () => (touch ? page.touchscreen.tap(150, 100) : page.mouse.click(620, 60));
    const bell = () => page.evaluate(() => Number([...document.querySelectorAll('.bellBtn')].find((one) => one.getBoundingClientRect().width)?.querySelector('.bellCount')?.textContent || 0));
    const rows = () => page.evaluate(() => [...document.querySelectorAll('.missedRow')].map((row) => row.innerText.replace(/\s+/g, ' ').trim()));
    const inbox = async () => { await page.evaluate(() => { location.hash = '#/notifications'; }); await page.waitForSelector('.notificationsPage'); await page.waitForTimeout(250); return rows(); };
    const shot = (name) => (process.env.SHOTS ? page.screenshot({ path: `${process.env.SHOTS}/missed-${name}.png` }) : null);
    return { context, page, net, go, tap, beside, bell, rows, inbox, shot };
  };
  const COPY = '.anatomyGo[data-pill^="copy-"]';
  const friendLifts = async (who, how) => {
    const { context, page, net, tap, beside, bell, inbox, rows, shot, go } = await open(who, how);
    await page.waitForTimeout(500); await page.evaluate(() => document.activeElement?.blur()); await page.waitForSelector(COPY); await page.evaluate(() => { view.pillAt = Date.now(); });
    await beside(); await page.waitForTimeout(400); say(await bell() === 0 && !(await page.$('.missedFly')), `${who}: a quick first tap only sets it aside, nothing flies`);
    await page.evaluate(() => { location.hash = '#/log'; }); await page.waitForTimeout(300); await page.evaluate(() => { location.hash = '#/'; }); await page.waitForTimeout(200); await page.evaluate(() => document.activeElement?.blur()); await page.waitForSelector(COPY); await page.waitForTimeout(1700);
    /* every frame of the flight, and what stands on the page meanwhile */
    await page.evaluate(() => { window.__fly = []; const spots = () => ['.dock .prompt', '.session', '.brand', '.bellBtn'].map((sel) => { const at = [...document.querySelectorAll(sel)].find((one) => one.getBoundingClientRect().width)?.getBoundingClientRect(); return at ? [at.left, at.top, at.width].map(Math.round).join() : ''; }).join(' '); window.__stood = spots(); let last = performance.now(); const look = (now) => { const dot = document.querySelector('.missedDot'), at = dot?.getBoundingClientRect(); if (at) { const [x, y] = dot.getAnimations()[0].effect.getKeyframes().at(-1).transform.match(/-?[\d.]+(?=px)/g).map(Number); window.__end = [parseFloat(dot.style.left) + 8.5 + x, parseFloat(dot.style.top) + 8.5 + y]; } /* where it ends, not where a slow computer last drew it */ if (at) window.__fly.push([Math.round(at.left + at.width / 2), Math.round(at.top + at.height / 2), Math.round(now - last), spots() === window.__stood, Boolean(document.querySelector('.bellCount'))]); last = now; if (window.__fly.length < 400) requestAnimationFrame(look); }; requestAnimationFrame(look); });
    if (process.env.SHOTS) await page.evaluate(() => { const own = window.setTimeout, move = Element.prototype.animate; window.__back = () => { window.setTimeout = own; Element.prototype.animate = move; }; window.setTimeout = (job, ms, ...more) => (ms === FLY_MS ? (window.__land = job, 0) : own(job, ms, ...more)); Element.prototype.animate = function (...how) { const made = move.apply(this, how); if (this.matches('.missedFly, .missedDot')) made.pause(); return made; }; });
    await beside();
    if (process.env.SHOTS) { await page.waitForSelector('.missedFly', { state: 'attached' }); for (const at of [250, 430, 560, 700]) { await page.evaluate((ms) => document.getAnimations().filter((one) => one.effect?.target?.matches?.('.missedFly, .missedDot')).forEach((one) => { one.pause(); one.currentTime = ms; }), at); await shot(`${who.replace(/\W+/g, '-')}-fly-${at}`); } await page.evaluate(() => { window.__land(); window.__back(); }); }
    await page.waitForTimeout(1500); await page.waitForFunction((copy) => !document.querySelector('.missedFly, .missedDot') && !document.querySelector(copy), COPY, { timeout: 8000 }).catch(() => {}); /* a busy computer needs longer than its own clock says */
    const seen = await page.evaluate(() => { const at = [...document.querySelectorAll('.bellBtn')].find((one) => one.getBoundingClientRect().width).getBoundingClientRect(); return { fly: window.__fly, end: window.__end, bell: [at.left, at.top, at.right, at.bottom] }; }), last = seen.end;
    if (process.env.DEBUG) console.log(JSON.stringify(seen.fly.map((one) => [one[2], one[0], one[1]].join())));
    if (!process.env.SHOTS) say(seen.fly.length > 1 && last?.[0] >= seen.bell[0] - 6 && last[0] <= seen.bell[2] + 6 && last[1] >= seen.bell[1] - 6 && last[1] <= seen.bell[3] + 6, `${who}: it flies from the box into the bell`, [seen.fly.length, last, seen.bell]);
    say(seen.fly.every((one) => one[3]), `${who}: nothing on the page moves for it`);
    say(await bell() === 1 && !(await page.$('.missedFly, .missedDot')) && !(await page.$(COPY)), `${who}: it counts as it lands, and the box is gone`, await bell());
    await shot(`${who.replace(/\W+/g, '-')}-bell`);
    await page.evaluate(() => render()); say(await bell() === 1, `${who}: also after a redraw`);
    let list = await inbox(); say(list.length === 1 && /Friend logged 2 lifts Today · Dips, Cable Fly/.test(list[0]), `${who}: it waits in Notifications, once`, list); say(await bell() === 0, `${who}: seen there, no number any more`); await shot(`${who.replace(/\W+/g, '-')}-inbox`);
    await tap('.missedRow'); await page.waitForSelector('.copyCard'); await page.waitForTimeout(500); say(await page.evaluate(() => view.route === 'home' && document.querySelectorAll('.copyLift').length === 2 && Boolean(document.querySelector('.copyAll'))), `${who}: a tap there brings the same card back`); await shot(`${who.replace(/\W+/g, '-')}-card`);
    await beside(); await page.waitForTimeout(1500); list = await inbox(); say(list.length === 1 && !(await page.$(COPY)), `${who}: put aside again it waits again, still once`, list);
    await go(); await page.waitForTimeout(600); say(!(await page.$(COPY)) && (await inbox()).length === 1, `${who}: closed and opened, it is still there and doesn't pop up`);
    await tap('.missedRow'); await page.waitForSelector('.copyLift'); await page.waitForTimeout(400); await tap('.copyLift'); await page.waitForTimeout(700);
    say(await page.evaluate(() => sessionFor(todayIso())?.exercises.map((one) => one.name).join() === 'Dips' && document.querySelectorAll('.copyLift').length === 1), `${who}: + copies one, the card stays with the rest`, await page.evaluate(() => sessionFor(todayIso())?.exercises));
    await beside(); await page.waitForTimeout(1500); await page.evaluate(() => { view.bellGlowAt = 1; render(); }); await page.locator('.bellBtn:visible').first().click({ timeout: 20000 }).catch((error) => say(false, `${who}: the bell itself can be clicked`, error.message.slice(0, 700))); await page.waitForTimeout(500);
    say(await page.evaluate(() => view.route === 'notifications' && !view.leftOpen) && (await rows()).join() === 'F Friend logged Cable Fly Today · Copy', `${who}: a click on the bell shows the lift you didn't copy yet (Marcus, 30 Dec)`, await rows());
    await tap('.missedRow'); await page.waitForSelector('.copyLift'); await page.waitForTimeout(400); await tap('.copyLift'); await page.waitForTimeout(700); await beside(); await page.waitForTimeout(1300); say((await inbox()).length === 0 && await bell() === 0, `${who}: all copied, it is gone from Notifications`, await rows());
    net.social = socialOf([theirs(day(0), lift('Dips', [20, 8]), lift('Cable Fly', [30, 12]), lift('Leg Press', [200, 8]))]); await page.evaluate((data) => { keepSocial(data); render(); }, net.social); await page.waitForTimeout(200);
    say((await rows()).join() === 'F Friend logged Leg Press Today · Copy' && await bell() === 0, `${who}: a lift logged later waits there too, without a new number`, await rows());
    await context.close();
  };
  const tomorrow = async () => { /* it stood there, was never touched, and the day went by */
    const { context, page, inbox, tap } = await open('next day', { friend: [theirs(day(1), lift('Dips', [20, 8]))] });
    await page.evaluate(([handle, date]) => { localStorage.setItem(missedKey(), JSON.stringify([{ id: `copy-${handle}:${date}`, kind: 'copy', handle, date, at: Date.now() - 80000000, waits: true }])); render(); }, [HANDLE, day(1)]);
    const list = await inbox(); say(list.length === 1 && /Yesterday/.test(list[0]), 'next day: a box never touched waits there', list);
    await tap('.missedRow'); await page.waitForSelector('.copyLift'); await page.waitForTimeout(400); await tap('.copyLift'); await page.waitForTimeout(600);
    say(await page.evaluate((date) => sessionFor(date)?.exercises.map((one) => one.name).join() === 'Dips' && !sessionFor(todayIso())?.exercises.length, day(1)), 'next day: copied to the day it was'); say((await inbox()).length === 0, 'next day: and gone'); await context.close();
  };
  const levelUp = async (who, how) => {
    const { context, page, bell, inbox, tap, shot, go } = await open(who, { ...how, friend: [], sessions: [{ date: day(0), cardio: 0, exercises: [lift('Incline Bench Press', [100, 11])] }, ...old], more: { levelsSeen: Object.fromEntries(['traps', 'shoulders', 'rearDelts', 'chest', 'upperBack', 'biceps', 'triceps', 'forearms', 'lowerBack', 'glutes', 'quads', 'adductors', 'hamstrings'].map((key) => [key, 4])) } });
    await page.evaluate(() => { document.getElementById('draft').focus(); }); /* busy: it waits as its pill */
    await page.evaluate(() => { view.draft = 'x'; document.activeElement.blur(); render(); }); await page.waitForSelector('.anatomyGo[data-pill^="up-"]'); const said = await page.evaluate(() => document.querySelector('.anatomyGo').innerText.trim());
    const at = await page.evaluate(() => { const box = document.querySelector('.anatomyGo').getBoundingClientRect(); return [box.left + box.width / 2, box.top + box.height / 2]; });
    await page.mouse.move(...at); await page.mouse.down(); for (const dx of [20, 60, 110]) await page.mouse.move(at[0] + dx, at[1]); await page.mouse.up(); await page.waitForTimeout(1500);
    say(await bell() === 1 && await page.evaluate(() => !moments().length), `${who}: swiped away it flies there`, [await bell(), said]); await page.evaluate(() => { view.draft = ''; render(); });
    await go(); await page.waitForTimeout(3500); say(!(await page.$('.momentPanel')), `${who}: and doesn't open by itself`);
    const list = await inbox(); say(list.length === 1 && said === 'Level up coming: Incline Bench Press' && list[0].startsWith('Incline Bench Press: Advanced') && /Today · 100 × 11/.test(list[0]), `${who}: with the level and the set behind it`, [said, list]); await shot(`${who.replace(/\W+/g, '-')}-inbox`);
    await tap('.missedRow'); await page.waitForSelector('.momentPanel[data-step="2"]', { timeout: 45000 }).catch(() => {}); await page.waitForTimeout(600);
    say(await page.evaluate(() => /Level up/.test(document.querySelector('.momentPanel')?.innerText || '') && Boolean(document.querySelector('.body3dOver.on'))), `${who}: a tap there plays it on the anatomy`); await shot(`${who.replace(/\W+/g, '-')}-again`);
    await tap('.pickDone'); await page.waitForFunction(() => view.route === 'notifications' && !view.moment, null, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(300);
    say(await page.evaluate(() => view.route === 'notifications' && !document.querySelector('.missedRow, .momentPanel')), `${who}: Done, back in Notifications, and it is gone`, await page.evaluate(() => [view.route, Boolean(view.moment)])); await context.close();
  };
  const noBody = async () => {
    const { context, page, bell, inbox, tap } = await open('no weight', { body: null, friend: [] });
    await page.evaluate(() => { const session = ensureSession(todayIso()); session.exercises.push({ name: 'Bench Press', sets: [{ kg: '120', reps: '3', edited: true }] }); save(); checkPr('Bench Press'); render(); }); await page.waitForSelector('.toast');
    await page.waitForTimeout(8200); say(await bell() === 1, 'no weight: the banner of a PR flies there', await bell()); const list = await inbox(); say(list.length === 1 && /New PR: Bench Press Today · 120 × 3/.test(list[0]), 'no weight: with the set', list);
    await tap('.missedRow'); await page.waitForTimeout(500); say(await page.evaluate(() => view.route === 'trends' && view.trendOpen === 'Bench Press'), 'no weight: a tap opens its trend'); say((await inbox()).length === 0, 'no weight: and it is gone'); await context.close();
  };
  const news = async () => {
    const { context, page, bell, inbox, tap } = await open('news', { friend: [], news: '' }); await page.waitForSelector('.anatomyGo[data-pill="news"]');
    await page.waitForTimeout(12000); say(await bell() === 1 && !(await page.$('.anatomyGo')), 'news: unread after its ten seconds it flies there', await bell()); say((await inbox()).length === 1, 'news: one row');
    await tap('.missedRow'); await page.waitForSelector('.newsCard .newsItem'); say(true, 'news: a tap opens it'); await tap('.newsHead'); await page.waitForTimeout(300); say((await inbox()).length === 0, 'news: read, it is gone'); await context.close();
  };
  const still = async () => {
    const { context, page, bell, beside } = await open('less motion', { still: true }); await page.waitForSelector(COPY); await page.waitForTimeout(1700); await beside(); await page.waitForTimeout(60); const flew = Boolean(await page.$('.missedFly')); await page.waitForTimeout(400);
    say(!flew && await bell() === 1, 'less motion: nothing flies, it waits there all the same', [flew, await bell()]); await context.close();
  };
  const only = process.env.ONLY?.split(','), all = { phone: () => friendLifts('phone', { admin: true }), computer: () => friendLifts('computer', { size: [1440, 900], touch: false, admin: true }), friend: () => friendLifts('friend\'s phone', {}), tomorrow, up: () => levelUp('level-up', {}), upWide: () => levelUp('level-up computer', { size: [1440, 900], touch: false, admin: true }), noBody, news, still };
  const jobs = Object.entries(all).filter(([name]) => !only || only.includes(name)).map(([, job]) => job);
  await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await jobs.shift()().catch((error) => say(false, 'it runs to its end', error.message.slice(0, 500))); }));
  await browser.close(); console.log(fails ? `${fails} failed` : 'all ok'); process.exit(fails ? 1 : 0);
})();

// A level-up or a PR can't be missed (Marcus, 27 Dec: "You're going to show it to me until it's done"): it opens the anatomy by itself, says
// the lift, the set, the level and what the next takes, stays through a tap beside, Escape, a redraw, a reload and another page, and goes
// only with its button. Then never again, and you are back where you were. Not while you type. One missed since 26 Dec comes once more.
// Use: sh tools/with-server.sh node tools/moment-check.cjs      (SHOTS=<folder> keeps pictures, ONLY=phone|computer)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const day = (back) => { const at = new Date(Date.now() - back * 86400000); return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`; };
const set = (kg, reps) => ({ kg: String(kg), reps: String(reps), edited: true }), lift = (name, ...sets) => ({ name, sets });
/* a made-up log: incline goes from Intermediate to Advanced today, the bench stays below it */
const old = [30, 26, 22, 18].map((back) => ({ date: day(back), cardio: 0, exercises: [lift('Bench Press', set(100, 5), set(100, 5)), lift('Incline Bench Press', set(80, 6)), lift('Overhead Press', set(55, 5)), lift('Squat', set(130, 5)), lift('Deadlift', set(160, 5)), lift('Barbell Row', set(75, 6))] }));
const today = { date: day(0), cardio: 0, exercises: [lift('Incline Bench Press', set(100, 11))] };
const log = (sessions, more = {}) => JSON.stringify({ version: 1, deviceId: 'moment', name: 'Olle', started: true, bests: {}, body: { kg: 105, sex: 'male', cm: 185, age: 30 }, sessions, log: [], ...more });
let fails = 0; const say = (ok, what, got = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : ` (${JSON.stringify(got)})`}`); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const [who, size, touch, admin] of [['phone', { width: 393, height: 852 }, true, true], ['computer', { width: 1440, height: 900 }, false, true], ['friend\'s phone', { width: 393, height: 852 }, true, false]]) {
    if (process.env.ONLY && process.env.ONLY !== who) continue;
    const make = async (data) => {
      const context = await browser.newContext({ viewport: size, hasTouch: touch, isMobile: touch, serviceWorkers: 'block', deviceScaleFactor: process.env.SHOTS ? 2 : 1 });
      await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ cursor: 1, sessions: [], meta: null, admin, launched: ['friends', 'body3d'], name: 'Olle' }) }));
      await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(process.env.THREE_DIR, route.request().url().split('three@0.170.0/')[1])) }));
      await context.addInitScript(([text, dark]) => { try { if (!localStorage.getItem('exodia.v1')) { localStorage.setItem('exodia.v1', text); localStorage.setItem('exodia.highlightsSeen', 'x'); if (dark) localStorage.setItem('exodia.night', '1'); } } catch { /* the empty page */ } }, [data, Boolean(process.env.DARK)]);
      const page = await context.newPage(); page.on('pageerror', (error) => say(false, `${who}: no page error`, error.message));
      const go = async () => { await page.goto('about:blank'); await page.goto(`${process.env.BASE}/#/`); await page.waitForSelector('.session', { timeout: 20000 }); };
      await go(); return { context, page, go };
    };
    const shown = (page, ms = 25000) => page.waitForSelector('.momentPanel', { timeout: ms }).then(() => true, () => false);
    const words = (page) => page.evaluate(() => document.querySelector('.momentPanel')?.innerText.replace(/\s+/g, ' ') || '');
    const press = (page) => (touch ? page.tap('.pickDone') : page.click('.pickDone'));
    /* two at a time: more pages with a figure at once and the computer is too slow to say anything */
    await Promise.all([(async () => { /* 1: seen by the old way, while he missed it: his own case */
    const legacy = { levelsSeen: Object.fromEntries(['traps', 'shoulders', 'rearDelts', 'chest', 'upperBack', 'biceps', 'triceps', 'forearms', 'lowerBack', 'glutes', 'quads', 'adductors', 'hamstrings'].map((key) => [key, 4])) };
    const { context, page, go } = await make(log([today, ...old], legacy));
    say(await shown(page), `${who}: a level-up missed today opens by itself`);
    await page.waitForSelector('.momentPanel[data-step="2"]', { timeout: 40000 }).catch(() => {});
    await page.waitForTimeout(900);
    const text = await words(page);
    say(/Incline Bench Press 100 × 11/.test(text) && /today/.test(text) && /Advanced 4\.\d/.test(text) && /Next: Elite 5\.0/.test(text) && /1RM, about/.test(text), `${who}: the lift, the set, the level and the next one`, text);
    /* the bars (Marcus, 1 Jan): from where they stood over their line to where they are; away before Done, it plays once more from its start */
    const bars = () => page.evaluate(() => { const now = view.moment, key = now?.one.part.lift.key; return now && { was: now.was[key], at: now.at[key], to: momentTo(key), said: document.querySelector(`[data-word="${key}"]`).innerText.trim(), wide: Number(/translateX\((-?[\d.]+)%/.exec(document.querySelector(`[data-bar="${key}"]`).style.transform)?.[1]) + 100, all: now.one.muscles.every((up) => now.at[up.key] === momentTo(up.key) && now.was[up.key] < now.at[up.key]), step: now.step }; });
    const slid = await bars();
    say(slid && slid.was < 4 && slid.to >= 4 && slid.at === slid.to && Math.abs(slid.wide - slid.to / Math.max(5, slid.to) * 100) < 0.1 && /^Advanced/.test(slid.said) && slid.all, `${who}: the lift's bar and its muscles' stand at their new level, from the old one`, slid);
    /* the phone (Marcus, 2 Jan): the bars are down, the body whole and large over two lines, and a finger brings all the words up again */
    if (touch) { const room = () => page.evaluate(() => [document.querySelector('.momentRoom').offsetHeight, document.querySelector('.momentPeek').offsetHeight, document.querySelector('.momentSays').offsetHeight, document.querySelector('.body3dOver').clientHeight / innerHeight]);
      const down = await room(); say(down[0] === down[1] && down[3] > 0.75, `${who}: after it the body has the screen, over two lines`, down);
      const at = await page.evaluate(() => { const box = document.querySelector('.momentPanel > .grabber').getBoundingClientRect(); return [box.left + 70, box.top + 14]; });
      await page.mouse.move(...at); await page.mouse.down(); await page.mouse.move(at[0], at[1] - 60, { steps: 4 }); await page.mouse.move(at[0], at[1] - 500, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(600);
      const up = await room(); say(up[0] === up[2], `${who}: dragged up, every word stands there again`, up); }
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.gone }); window.gone = true; document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForTimeout(1200); say((await bars()).at === slid.to, `${who}: nothing plays out of sight`, await bars());
    await page.evaluate(() => { window.gone = false; document.dispatchEvent(new Event('visibilitychange')); });
    const again = await page.waitForFunction(() => view.moment.step === 0 && view.moment.at[view.moment.one.part.lift.key] < 4, null, { timeout: 9000, polling: 50 }).then(() => true, () => false);
    say(again, `${who}: left before Done, its bar slides once more when you are back`, await bars());
    await page.waitForSelector('.momentPanel[data-step="2"]', { timeout: 40000 }).catch(() => {});
    if (process.env.DARK) { await page.evaluate(() => { view.night = true; nightNow(); }); await page.waitForTimeout(600); }
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${who.replace(/\W+/g, '-')}${process.env.DARK ? '-dark' : ''}.png` });
    const flat = (at) => at.evaluate(() => { const over = document.querySelector('.body3dOver.on'), canvas = over?.querySelector('canvas'); return canvas ? Math.round(canvas.width / canvas.height * 100) - Math.round(over.clientWidth / over.clientHeight * 100) : 'no figure'; });
    say(Math.abs(await flat(page)) <= 1, `${who}: the figure keeps its shape above the panel`, await flat(page));
    const box = () => page.evaluate(() => { const at = document.querySelector('.pickDone').getBoundingClientRect(); return [Math.round(at.left), Math.round(at.top)]; });
    const stood = await box();
    const beside = [12, 60]; if (touch) await page.touchscreen.tap(...beside); else await page.mouse.click(...beside);
    await page.keyboard.press('Escape'); await page.evaluate(() => render()); await page.waitForTimeout(500);
    say(await page.evaluate(() => Boolean(document.querySelector('.momentPanel') && document.querySelector('.body3dOver.in') && moments().length)), `${who}: a tap beside, Escape and a redraw leave it open`);
    say(String(await box()) === String(stood), `${who}: its button stands still`, [stood, await box()]);
    await go(); say(await shown(page), `${who}: closed without Done, it comes back`);
    await page.evaluate(() => { location.hash = '#/you'; }); await page.waitForTimeout(400);
    say(!(await words(page)), `${who}: another page is not blocked by it`);
    await page.evaluate(() => { location.hash = '#/'; }); say(await shown(page), `${who}: and it still waits`);
    await press(page);
    await page.waitForFunction(() => view.route === 'home' && !view.moment && !document.querySelector('.momentPanel, .body3dOver.on'), null, { timeout: 6000 }).catch(() => {});
    say(await page.evaluate(() => view.route === 'home' && !document.querySelector('.momentPanel, .body3dOver.on')), `${who}: Done, and you are back on Home`, await page.evaluate(() => [view.route, location.hash, document.querySelector('.body3dOver')?.className, Boolean(view.moment), history.length]));
    await page.waitForTimeout(300); await go(); say(!(await shown(page, 6000)), `${who}: seen once, never again`); await context.close();
    })(), (async () => {
    if (!admin) return;
    { /* 2: logged now, by typing: a PR on the bench. It waits while words stand in the box */
    const { context, page } = await make(log([today, ...old]));
    await page.evaluate(() => { document.getElementById('draft').focus(); });
    await page.keyboard.type('bench 120x3'); await page.keyboard.press('Enter');
    await page.waitForFunction(() => view.toast?.pr || view.moment || moments().length, null, { timeout: 8000 }).catch(() => {});
    await page.evaluate(() => document.getElementById('draft').focus()); await page.keyboard.type('squat');
    await page.waitForTimeout(4000); say(!(await words(page)), `${who}: never over words you are typing`);
    for (let i = 0; i < 5; i += 1) await page.keyboard.press('Backspace');
    const opened = await shown(page); say(opened, `${who}: a PR opens once you stop`, await page.evaluate(() => ({ quiet: momentQuiet(), stops: Object.entries({ touch: Date.now() - momentTouch < 1400, sheet: showSheet(), pending: view.pending.length, quick: view.showQuick, opening: Boolean(view.moment), route: view.route, body: body3dState, opened: view.body3dOpen, beside: view.besideOpen, time: view.time, grow: view.growOpen, hit: view.celebrating, earth: Boolean(earth), aura: Boolean(aura), veil: veilBusy, news: view.newsOpen, copy: view.copyOpen, brain: view.brain }).filter(([, on]) => on), waits: localStorage.getItem('exodia.prWait'), moments: moments().map((one) => one.id), draft: view.draft, toast: view.toast?.title, busy: prBusy(), open: Boolean(view.composer), today: sessionFor(todayIso())?.exercises.map((one) => `${one.name} ${one.sets.map((set) => `${set.kg}x${set.reps}`)}`) }))); say(/New PR.*Bench Press 120 × 3/.test(await words(page)), `${who}: it says the lift and the set`, await words(page));
    if (opened) await press(page); await page.waitForTimeout(1500);
    for (let i = 0; i < 4 && (await words(page)); i += 1) { await press(page); await page.waitForTimeout(1500); }
    say(!(await words(page)) && await page.evaluate(() => !moments().length), `${who}: nothing left after Done`);
    await context.close();
    }
    { /* 4: two at once: Next, then Done, the figure in its shape on both */
    const { context, page } = await make(log([{ ...today, exercises: [...today.exercises, lift('Squat', set(190, 5))] }, ...old], { levelsSeen: { chest: 5, quads: 5 } }));
    await shown(page); const first = await words(page); await press(page); await page.waitForTimeout(1200); const second = await words(page), shape = await page.evaluate(() => { const over = document.querySelector('.body3dOver.on'), canvas = over?.querySelector('canvas'); return canvas ? canvas.width / canvas.height - over.clientWidth / over.clientHeight : 9; });
    say(/Next$/.test(first) && /Done$/.test(second) && first !== second && Math.abs(shape) < 0.02, `${who}: two level-ups come one after another`, [first, second, shape]);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/two-${who.replace(/\W+/g, '-')}.png` });
    await context.close();
    }
    { /* 3: a log opened for the first time shows nothing */
    const { context, page } = await make(log([today, ...old])); say(!(await shown(page, 6000)), `${who}: a first look only remembers`); await context.close(); }
    })()]);
  }
  await browser.close();
  console.log(fails ? `${fails} failed` : 'all ok'); process.exit(fails ? 1 : 0);
})();

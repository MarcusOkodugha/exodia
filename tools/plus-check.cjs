// + on a set (Marcus, 22 Dec): every fast tap counts and nothing leaves the finger, number pad included, as a friend and with every beta on. An iPhone 15 Pro
// Max's size with a made-up pad 336 px high; only a phone proves the real one.
// Use: sh tools/with-server.sh node tools/plus-check.cjs
const { chromium } = require('playwright');
const iso = (back) => { const day = new Date(Date.now() - back * 86400000); return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`; };
const lift = (name, kg, count = 1) => ({ name, sets: Array.from({ length: count }, () => ({ kg: String(kg), reps: '5' })) });
const past = Array.from({ length: 30 }, (_, index) => ({ date: iso(2 + index * 2), exercises: [lift('Bench Press', 120, 3), lift('Squat', 160, 3)] }));
class Fail extends Error {}
const is = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Fail(`${what}: ${JSON.stringify(got)}, should be ${JSON.stringify(want)}`); };
const same = (what, moved) => { if (moved > 1.5) throw new Fail(`${what} moved ${moved.toFixed(1)} px under the finger`); };
(async () => {
  const browser = await chromium.launch();
  const open = async (today, who) => {
    const context = await browser.newContext({ viewport: { width: 430, height: 932 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.errors = [];
    page.on('pageerror', (error) => page.errors.push(error.message));
    await page.addInitScript((data) => {
      if (!localStorage.getItem('exodia.v1')) localStorage.setItem('exodia.v1', data);
      localStorage.setItem('exodia.highlightsSeen', 'hands,instant,paste,seethrough');
      localStorage.setItem('exodia.bodyAsked', '1');
      /* the number pad: up while a box that wants one has the caret */
      const vv = window.visualViewport, up = () => { const on = document.activeElement; return Boolean(on?.matches?.('input, textarea') && on.inputMode !== 'none'); };
      Object.defineProperty(vv, 'height', { get: () => window.innerHeight - (up() ? 336 : 0) });
      let was = false;
      setInterval(() => { if (up() !== was) { was = up(); vv.dispatchEvent(new Event('resize')); } }, 60);
      window.padShown = up;
    }, JSON.stringify({ version: 1, deviceId: 'plus', name: who, started: true, bests: {}, log: [], body: { kg: 90, sex: 'male', cm: 185, age: 30 }, sessions: [{ date: iso(0), exercises: today }, ...past] }));
    await page.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ cursor: 1, sessions: [], meta: null }) }));
    await page.route('https://cdn.jsdelivr.net/**', (route) => route.abort());
    await page.goto(`${process.env.BASE}/#/`);
    await page.waitForSelector('.rowPlus');
    await page.waitForTimeout(900);
    return page;
  };
  /* taps the same spot, whatever is there by then, and follows where the button goes on every frame */
  const taps = async (page, selector, times, gap = 90, after = 0) => {
    await page.evaluate((sel) => {
      const button = document.querySelector(sel), top = button.getBoundingClientRect().top;
      window.most = 0; window.padMeant = false; window.following = true;
      const look = () => { const now = document.querySelector(sel); if (now) window.most = Math.max(window.most, Math.abs(now.getBoundingClientRect().top - top)); if (window.padShown()) window.padMeant = true; if (window.following) next(); };
      /* read once the frame's own work is done: what is really shown */
      const next = () => requestAnimationFrame(() => { const after = new MessageChannel(); after.port1.onmessage = look; after.port2.postMessage(0); });
      look();
    }, selector);
    const box = await page.locator(selector).first().boundingBox();
    for (let count = 0; count < times; count += 1) { await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(gap); }
    const seen = await page.evaluate(() => ({ moved: window.most, pad: window.padMeant }));
    await page.waitForTimeout(after);
    return { ...seen, later: await page.evaluate(() => { window.following = false; return window.most; }) };
  };
  const sets = (page, index = 0) => page.evaluate((at) => state.sessions.find((one) => one.date === todayIso()).exercises[at].sets.map((set) => `${set.kg}x${set.reps}`).join(' '), index);
  const caret = (page) => page.evaluate(() => { const on = document.activeElement; return on?.dataset?.field ? `${on.dataset.exercise}/${on.dataset.set}` : ''; });
  const scrollTo = (page, selector, y) => page.evaluate(([sel, at]) => window.scrollBy(0, document.querySelector(sel).getBoundingClientRect().top - at), [selector, y]);
  const checks = [
    ['Two fast taps add two sets, the + and the page stay, also once the pad is up', [lift('Bench Press', 100), lift('Squat', 140)], async (page) => {
      await scrollTo(page, '.rowPlus', 380);
      const seen = await taps(page, '.rowPlus', 2, 90, 1800);
      is('sets', await sets(page), '100x5 100x5 100x5');
      same('+', seen.later);
      is('the caret', await caret(page), '0/2');
      is('the pad', await page.evaluate(() => window.padShown()), true);
    }],
    ['Five very fast taps', [lift('Bench Press', 100)], async (page) => {
      const seen = await taps(page, '.rowPlus', 5, 25);
      await page.waitForTimeout(300);
      is('sets', (await sets(page)).split(' ').length, 6);
      same('+', seen.moved);
    }],
    ['Low on the screen: the pad waits until the tapping stops, then the new set is in sight above it', [lift('Bench Press', 100), lift('Squat', 140), lift('Deadlift', 180), lift('Leg Press', 200)], async (page) => {
      await scrollTo(page, '.rowPlus[data-exercise="2"]', 620);
      const seen = await taps(page, '.rowPlus[data-exercise="2"]', 3, 200);
      same('+', seen.moved);
      is('the pad while tapping', seen.pad, false);
      is('sets', await sets(page, 2), '180x5 180x5 180x5 180x5');
      await page.waitForTimeout(1600);
      is('the caret', await caret(page), '2/3');
      const row = await page.evaluate(() => { const box = document.activeElement.closest('.setRow').getBoundingClientRect(); return { top: box.top, bottom: box.bottom, floor: visualViewport.height, pad: window.padShown() }; });
      if (!row.pad || row.bottom > row.floor || row.top < 60) throw new Fail(`the new set isn't in sight: ${JSON.stringify(row)}`);
    }],
    ['+ Set under the day stays under the finger', [lift('Bench Press', 100), lift('Squat', 140)], async (page) => {
      await scrollTo(page, '.dayActions [data-action="add-set"]', 420);
      const seen = await taps(page, '.dayActions [data-action="add-set"]', 3, 120);
      is('sets', await sets(page, 1), '140x5 140x5 140x5 140x5');
      same('+ Set', seen.moved);
    }],
    ['Add set while editing the day stays under the finger', [lift('Bench Press', 100), lift('Squat', 140)], async (page) => {
      await page.locator('[data-action="edit-day"]').first().tap();
      await page.waitForTimeout(500);
      await scrollTo(page, '.exercise > [data-action="add-set"]', 420);
      const seen = await taps(page, '.exercise > [data-action="add-set"]', 3, 120);
      is('sets', await sets(page), '100x5 100x5 100x5 100x5');
      same('Add set', seen.moved);
    }],
    ['A heavier set typed, then + copies it; Undo takes one set', [lift('Bench Press', 100)], async (page) => {
      await scrollTo(page, '.rowPlus', 380);
      await taps(page, '.rowPlus', 1, 90, 900);
      await page.keyboard.press('Control+A');
      await page.keyboard.type('105');
      const seen = await taps(page, '.rowPlus', 1, 90, 900);
      is('sets', await sets(page), '100x5 105x5 105x5');
      same('+', seen.moved);
      is('the boxes', await page.evaluate(() => [...document.querySelectorAll('.session.open input[data-field="kg"][data-exercise="0"]')].slice(0, 3).map((box) => box.value).join(' ')), '100 105 105');
      await page.locator('.toast [data-action="undo-change"]').tap({ timeout: 4000 });
      await page.waitForTimeout(300);
      is('after Undo', await sets(page), '100x5 105x5');
    }],
    ['What is on screen after fast taps is what a fresh drawing gives; opened again the + is on the last set', [lift('Bench Press', 100), lift('Squat', 140)], async (page) => {
      await taps(page, '.rowPlus', 2, 90, 900);
      const [now, fresh] = await page.evaluate(() => { document.activeElement.blur(); const clean = (html) => { const box = document.createElement('template'); box.innerHTML = html; box.content.querySelectorAll('*').forEach((one) => { one.removeAttribute('style'); }); return box.innerHTML; }; const day = sessionFor(todayIso()); return [clean(document.getElementById(`session-${day.date}`).outerHTML), clean(renderSession(day))]; });
      if (now !== fresh) { let at = 0; while (now[at] === fresh[at]) at += 1; throw new Fail(`differs: …${now.slice(at - 60, at + 80)}… / …${fresh.slice(at - 60, at + 80)}…`); }
      for (let time = 0; time < 2; time += 1) { await page.locator('.session.open .chevBtn, .session .chevBtn').first().tap(); await page.waitForTimeout(700); }
      is('the + on row', await page.evaluate(() => [...document.querySelectorAll('.exercise')[0].querySelectorAll('.setSwipe')].findIndex((row) => row.querySelector('.rowPlus'))), 2);
    }]
  ];
  let failed = 0;
  await Promise.all([0, 1, 2].map(async (lane) => {
    for (const [name, today, run, who] of checks.flatMap((check) => [[...check, 'Olle'], [...check, 'Test plus']]).filter((_, index) => index % 3 === lane)) {
      const page = await open(today, who);
      try { await run(page); if (page.errors.length) throw new Fail(page.errors.join(' | ')); console.log(`ok   ${who}: ${name}`); } catch (error) { failed += 1; console.log(`FAIL ${who}: ${name}: ${error.message}`); }
      await page.context().close();
    }
  }));
  await browser.close();
  if (failed) process.exit(1);
  console.log('Plus check passed.');
})();

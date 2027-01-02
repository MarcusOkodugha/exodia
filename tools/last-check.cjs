// Last time's sets in grey (Marcus, 26 Dec): only the next one shows, a tap on its numbers logs it and nothing above or beside does,
// the next grows in under it, and a grey set counts nowhere until then.
// Use: sh tools/with-server.sh node tools/last-check.cjs [folder for pictures]
const { chromium } = require('playwright');
const iso = (back) => { const day = new Date(Date.now() - back * 86400000); return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`; };
const set = (kg, reps, more = {}) => ({ kg: String(kg), reps: String(reps), ...more });
const bench = { name: 'Bench Press', sets: [set(60, 8, { warmup: true }), set(80, 5, { warmup: true }), set(100, 5), set(100, 5), set(100, 4)] };
const rest = [{ name: 'Pull-Up', sets: [set(0, 10), set(10, 6)] }, { name: 'Plank', sets: [set(0, 1, { sec: '60' }), set(0, 1, { sec: '45' })] }];
const past = [{ date: iso(4), exercises: [bench, ...rest] }, { date: iso(8), exercises: [bench] }];
const PICTURES = process.argv[2];
class Fail extends Error {}
const is = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Fail(`${what}: ${JSON.stringify(got)}, should be ${JSON.stringify(want)}`); };
(async () => {
  const browser = await chromium.launch();
  const open = async (today, { dark = false, width = 393, scale = 1 } = {}) => {
    const context = await browser.newContext({ viewport: { width, height: 852 }, hasTouch: width < 1000, isMobile: width < 1000, deviceScaleFactor: scale, colorScheme: dark ? 'dark' : 'light' });
    const page = await context.newPage();
    page.errors = [];
    page.on('pageerror', (error) => page.errors.push(error.message));
    await page.addInitScript((data) => {
      if (location.protocol === 'about:') return;
      if (!localStorage.getItem('exodia.v1')) localStorage.setItem('exodia.v1', data);
      localStorage.setItem('exodia.highlightsSeen', 'hands,instant,paste,seethrough');
      localStorage.setItem('exodia.bodyAsked', '1');
    }, JSON.stringify({ version: 1, deviceId: 'last', name: 'Olle', started: true, bests: {}, log: [], body: { kg: 90, sex: 'male', cm: 185, age: 30 }, sessions: [...(today.length ? [{ date: iso(0), exercises: today }] : []), ...past] }));
    await page.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ cursor: 1, sessions: [], meta: null }) }));
    await page.route('https://cdn.jsdelivr.net/**', (route) => route.abort());
    await page.goto(`${process.env.BASE}/#/`);
    await page.waitForSelector('.session');
    await page.waitForTimeout(900);
    return page;
  };
  /* what stands in a lift, top to bottom: grey in brackets */
  const rows = (page, lift = 0) => page.evaluate((at) => [...document.querySelectorAll('.session.open .exercise')[at].querySelectorAll('.setSwipe')].map((row) => { const [kg, reps] = [...row.querySelectorAll('.pill, .lastNum')].map((one) => one.value ?? one.textContent); return row.querySelector('.lastRow') ? `(${kg}x${reps})` : `${kg}x${reps}`; }).join(' '), lift);
  const saved = (page, lift = 0) => page.evaluate((at) => { const all = JSON.parse(localStorage.getItem('exodia.v1')).sessions.find((one) => one.date === todayIso()); return (all?.exercises[at]?.sets || []).map((one) => `${one.kg}x${one.reps}${one.warmup ? 'W' : ''}`).join(' '); }, lift);
  /* the box you are in, which set, and after how many figures: a tapped set waits for its right number (Marcus, 28 Dec) */
  const caret = (page) => page.evaluate(() => { const on = document.activeElement; return on?.dataset?.field ? `${on.dataset.field}/${on.dataset.set}/${on.selectionStart}` : ''; });
  /* a lift with a best of its own, and the steps the grey row offers, tapped one after the other until they stop */
  const best = (page, name, kg) => page.evaluate(([lift, most]) => { state.bests = { ...state.bests, [lift]: most }; save(); render(); }, [name, kg]);
  const steps = async (page) => { const seen = []; for (let left = 12; left && await page.locator('.lastTap[data-kg]').count(); left -= 1) { seen.push(await grey(page).getAttribute('data-kg')); await grey(page).tap(); await page.waitForTimeout(750); } return seen.join(' '); };
  const type = async (page, nth, kg) => { await page.locator('.session.open input[data-field="kg"]').nth(nth).tap(); await page.keyboard.press('Control+A'); await page.keyboard.type(kg); };
  const grey = (page, nth = 0) => page.locator('.session.open .lastTap').nth(nth);
  /* a tap, and how far any row, name or button moved in any frame after it. A tapped grey set opens the number pad, and the page may scroll for that (plus-check): with a lift given, only what moves on the page itself counts */
  const still = async (page, tap, lift = Infinity) => { /* lift: what stands under that lift may make room for its next row */
    await page.evaluate((lift) => {
      const end = document.querySelectorAll('.session.open .exercise')[lift]?.querySelector('.lastSwipe'), all = [...document.querySelectorAll('.setSwipe, .exName, .dayActions .textBtn, .headRow')].filter((one) => !end || one === end || one.compareDocumentPosition(end) & 4), page = () => (Number.isFinite(lift) ? scrollY : 0), from = all.map((one) => one.getBoundingClientRect().top + page());
      window.most = 0; window.watching = true;
      const look = () => { all.forEach((one, index) => { if (one.isConnected) window.most = Math.max(window.most, Math.abs(one.getBoundingClientRect().top + page() - from[index])); }); if (window.watching) requestAnimationFrame(look); };
      look();
    }, lift);
    await tap();
    await page.waitForTimeout(1100);
    const moved = await page.evaluate(() => { window.watching = false; return window.most; });
    if (moved > 0.6) throw new Fail(`something moved ${moved.toFixed(1)} px, scrolled to ${await page.evaluate(() => scrollY)}`);
  };
  const checks = [
    ['The next of last time shows in grey and counts nowhere', [{ name: 'Bench Press', sets: [set(60, 8, { warmup: true }), set(80, 5, { warmup: true })] }], async (page) => {
      is('rows', await rows(page), '60x8 80x5 (100x5)');
      is('saved', await saved(page), '60x8W 80x5W');
      /* the clay line at the right ends exactly at the last set's own line, nothing sticks out under it (Marcus, 28 Dec) */
      is('the side line', await page.evaluate(() => [...document.querySelectorAll('.session.open .exercise')[0].querySelectorAll('.setSwipe')].map((row) => { const look = getComputedStyle(row, '::after'); return look.display === 'none' ? '' : `${look.bottom} ${look.backgroundPosition}`; })), ['0px 0px calc(100% - 3px)', '3px 0px 100%', '']);
      is('sets counted', await page.evaluate(() => sessionSets(sessionFor(todayIso()))), 2);
    }],
    ['Only its numbers log it: beside them, and just under the +, a tap does nothing', [{ name: 'Bench Press', sets: [set(100, 5)] }, { name: 'Squat', sets: [set(140, 5)] }], async (page) => {
      const box = await grey(page).boundingBox(), plus = await page.locator('.rowPlus').first().boundingBox(), y = box.y + box.height / 2;
      if (box.width > 180 || box.height < 38) throw new Fail(`the numbers are ${Math.round(box.width)} x ${Math.round(box.height)}`);
      for (const [x, at] of [[box.x - 12, y], [box.x + box.width + 12, y], [plus.x + plus.width / 2, y + 6], [330, y]]) { await page.touchscreen.tap(x, at); await page.waitForTimeout(450); is(`a tap at ${Math.round(x)}`, await saved(page), '100x5'); }
      await page.touchscreen.tap(box.x + box.width / 2, y); await page.waitForTimeout(700);
      is('on the numbers', await saved(page), '100x5 100x5');
    }],
    ['A tap logs it in its own row, nothing above moves, Undo takes it back', [{ name: 'Bench Press', sets: [set(60, 8, { warmup: true }), set(80, 5, { warmup: true })] }, { name: 'Squat', sets: [set(140, 5)] }], async (page) => {
      await still(page, () => grey(page).tap(), 0);
      is('rows', await rows(page), '60x8 80x5 100x5 (100x5)');
      is('saved', await saved(page), '60x8W 80x5W 100x5');
      is('caret', await caret(page), 'kg/2/3');
      await page.locator('.toast [data-action="undo-change"]').tap({ timeout: 4000 });
      await page.waitForTimeout(500);
      is('after Undo', await rows(page), '60x8 80x5 (100x5)');
      is('saved after Undo', await saved(page), '60x8W 80x5W');
    }],
    ['A double tap logs one', [{ name: 'Bench Press', sets: [set(100, 5)] }], async (page) => {
      const box = await grey(page).boundingBox();
      for (const x of [0.2, 0.2]) { await page.touchscreen.tap(box.x + box.width * x, box.y + box.height / 2); await page.waitForTimeout(90); }
      await page.waitForTimeout(900);
      is('saved', await saved(page), '100x5 100x5');
      is('caret', await caret(page), 'kg/1/3');
    }],
    ['One after the other down the list, the last one ends it', [{ name: 'Bench Press', sets: [set(60, 8, { warmup: true })] }], async (page) => {
      for (let left = 4; left; left -= 1) { await grey(page).tap(); await page.waitForTimeout(450); }
      is('rows', await rows(page), '60x8 80x5 100x5 100x5 100x4');
      is('saved', await saved(page), '60x8W 80x5W 100x5 100x5 100x4');
    }],
    ['Opened again: the same next one', [{ name: 'Bench Press', sets: [set(60, 8, { warmup: true })] }], async (page) => {
      await still(page, () => grey(page).tap(), 0);
      is('rows', await rows(page), '60x8 80x5 (100x5)');
      await page.waitForTimeout(500);
      await page.goto('about:blank'); await page.goto(`${process.env.BASE}/#/`); await page.waitForSelector('.lastTap'); await page.waitForTimeout(600);
      is('opened again', await rows(page), '60x8 80x5 (100x5)');
      await still(page, () => grey(page).tap(), 0);
      is('saved', await saved(page), '60x8W 80x5W 100x5');
    }],
    ['Numbers typed over: no grey set comes, goes or moves', [{ name: 'Bench Press', sets: [set(100, 5)] }], async (page) => {
      await grey(page).tap(); await page.waitForTimeout(700);
      for (const [nth, kg] of [[1, '105'], [0, '60']]) {
        await still(page, async () => { await page.locator('.session.open input[data-field="kg"]').nth(nth).tap(); await page.keyboard.press('Control+A'); await page.keyboard.type(kg); await page.evaluate(() => { document.activeElement.blur(); render(); }); });
      }
      is('rows', await rows(page), '60x5 105x5 (100x4)');
    }],
    ['+ takes the next grey set', [{ name: 'Bench Press', sets: [set(60, 8, { warmup: true }), set(80, 5, { warmup: true })] }, { name: 'Squat', sets: [set(140, 5)] }], async (page) => {
      await page.locator('.rowPlus').first().tap(); await page.waitForTimeout(1100); /* its number pad may scroll the page: plus-check */
      is('rows', await rows(page), '60x8 80x5 100x5 (100x5)');
    }],
    ['A tapped set deleted again is the next grey one again', [{ name: 'Bench Press', sets: [set(60, 8, { warmup: true }), set(80, 5, { warmup: true })] }], async (page) => {
      await grey(page).tap(); await page.waitForTimeout(700);
      await page.evaluate(() => document.querySelectorAll('.session.open .setRow .rowX')[2].click()); await page.waitForTimeout(900); /* the set slides off, the grey under it comes up */
      is('rows', await rows(page), '60x8 80x5 (100x5)');
    }],
    ['A heavier day keeps its place, a lighter set is its own; bodyweight and holds', [{ name: 'Bench Press', sets: [set(70, 5), set(110, 3)] }, { name: 'Pull-Up', sets: [set(0, 9)] }, { name: 'Plank', sets: [set(0, 1, { sec: '50' })] }], async (page) => {
      is('bench', await rows(page), '70x5 110x3 (100x5)');
      is('pull-up', await rows(page, 1), 'x9 (10x6)');
      is('plank', await rows(page, 2), 'x50 (BWx45)');
      await grey(page, 2).evaluate((one) => one.scrollIntoView({ block: 'center' })); await page.waitForTimeout(300);
      await still(page, () => grey(page, 2).tap(), 2);
      is('the hold', await page.evaluate(() => state.sessions.find((one) => one.date === todayIso()).exercises[2].sets[1].sec), '45');
    }],
    ['Blue plates on deadlift: 40 more each time, up to the best ever', [{ name: 'Deadlift', sets: [set(20, 5)] }], async (page) => {
      await best(page, 'Deadlift', 300);
      is('steps', await steps(page), '60 100 140 180 220 260 300');
    }],
    ['A set of its own on the way: the steps go on, by tap and by +', [{ name: 'Deadlift', sets: [set(60, 8), set(100, 5), set(140, 5), set(180, 1), set(220, 1), set(260, 1), set(280, 1)] }], async (page) => {
      await best(page, 'Deadlift', 300);
      is('rows', (await rows(page)).split(' ').at(-1), '(300x1)');
      await page.locator('.rowPlus').first().tap(); await page.waitForTimeout(1200);
      is('+', (await saved(page)).split(' ').at(-1), '300x1');
      is('nothing over the best', await page.locator('.lastTap').count(), 0);
    }],
    ['Red plates: 50 more on deadlift; 60 typed over with 70 changes the next one', [{ name: 'Deadlift', sets: [set(20, 5)] }], async (page) => {
      await best(page, 'Deadlift', 300);
      await grey(page).tap(); await page.waitForTimeout(700);
      is('caret', await caret(page), 'kg/1/2');
      await page.keyboard.press('Backspace'); await page.keyboard.press('Backspace'); await page.keyboard.type('70');
      is('while typing', await grey(page).getAttribute('data-kg'), '120');
      is('steps', await steps(page), '120 170 220 270 300');
    }],
    ['Bench goes on with a green 10 a side, + too, and the same weight twice is repeated', [{ name: 'Bench Press', sets: [set(20, 10), set(70, 5)] }], async (page) => {
      await best(page, 'Bench Press', 145);
      for (let left = 2; left; left -= 1) { await page.locator('.rowPlus').first().tap(); await page.waitForTimeout(200); }
      await page.waitForTimeout(900);
      is('+ twice', await saved(page), '20x10 70x5 90x5 110x5');
      await type(page, 3, '90'); await page.evaluate(() => document.activeElement.blur()); await page.waitForTimeout(400);
      await page.locator('.rowPlus').first().tap(); await page.waitForTimeout(1000);
      is('the working set again', await saved(page), '20x10 70x5 90x5 90x5 90x5');
      is('steps', await steps(page), '110 130 145');
    }],
    ['No barbell, or a day that starts at a working weight: as it was', [{ name: 'Squat', sets: [set(140, 5)] }, { name: 'Leg Press', sets: [set(20, 5)] }], async (page) => {
      await best(page, 'Squat', 200); await best(page, 'Leg Press', 300);
      is('steps', await page.locator('.lastTap').count(), 0);
    }],
    ['Quick add logs nothing by itself: last time in grey until you tap (Marcus, 2 Jan)', [{ name: 'Squat', sets: [set(140, 5)] }], async (page) => {
      await page.locator('[data-action="open-quick"]').tap(); await page.waitForTimeout(700); await page.locator('.pick[data-name="Bench Press"]').first().tap(); await page.waitForTimeout(1100);
      is('rows', await rows(page, 1), '(60x8)');
      is('sets counted', await page.evaluate(() => sessionSets(sessionFor(todayIso()))), 1);
      await grey(page).tap(); await page.waitForTimeout(900);
      is('tapped', await saved(page, 1), '60x8W');
      is('rows after', await rows(page, 1), '60x8 (80x5)');
    }],
    ['More than last time, and earlier days: no grey', [{ name: 'Bench Press', sets: Array.from({ length: 6 }, () => set(100, 5)) }], async (page) => {
      is('rows', await rows(page), '100x5 100x5 100x5 100x5 100x5 100x5');
      await page.locator('.session .chevBtn').nth(1).tap(); await page.waitForTimeout(700);
      is('an earlier day', await page.locator('.session.open .lastRow').count(), 0);
    }]
  ];
  let failed = 0;
  const only = process.env.ONLY;
  await Promise.all([0, 1, 2].map(async (lane) => { for (const [name, today, run] of checks.filter(([name], index) => index % 3 === lane && (!only || name.includes(only)))) {
    const page = await open(today);
    try { await run(page); if (page.errors.length) throw new Fail(page.errors.join(' | ')); console.log(`ok   ${name}`); } catch (error) { failed += 1; console.log(`FAIL ${name}: ${error.message.split('\n')[0]}`); }
    await page.context().close();
  } }));
  if (PICTURES) for (const [name, look] of [['light', {}], ['dark', { dark: true }], ['small', { width: 320 }], ['computer', { width: 1440 }]]) {
    const page = await open([{ name: 'Bench Press', sets: [set(60, 8, { warmup: true }), set(80, 5, { warmup: true })] }, { name: 'Pull-Up', sets: [set(0, 10)] }], { ...look, scale: 2 });
    if (look.dark) await page.evaluate(() => document.documentElement.classList.add('night'));
    await page.screenshot({ path: `${PICTURES}/${name}-1.png` });
    await grey(page).click(); await page.waitForTimeout(900);
    await page.evaluate(() => { view.toast = null; render(); }); await page.waitForTimeout(500);
    await page.screenshot({ path: `${PICTURES}/${name}-2.png` });
    await page.context().close();
  }
  await browser.close();
  if (failed) process.exit(1);
  console.log('Last time check passed.');
})();

// A lift's graph in Trends read by hand (Marcus, 28 Dec: "you can use your thumb to drag around"): a finger along it reads the nearest day
// and it stays when let go, up and down still scrolls, a dot on the e1RM line can be tapped, the mouse reads by resting on it, and
// nothing on the page moves for any of it.
// Use: sh tools/with-server.sh node tools/graph-check.cjs
const { chromium } = require('playwright');
const SETS = [[80, 8], [85, 8], [82.5, 6], [100, 11], [105, 3], [110, 1], [90, 8], [95, 9]];
const LOG = JSON.stringify({ version: 1, deviceId: 'graph', name: 'Graph test', started: true, bests: {}, log: [], body: { kg: 85, sex: 'male', cm: 182, age: 30 }, sessions: SETS.map(([kg, reps], at) => ({ date: `2026-11-${String(2 + at * 3).padStart(2, '0')}`, cardio: 0, exercises: [{ name: 'Incline Bench Press', sets: [{ kg: String(kg), reps: String(reps) }] }, { name: 'Plank', sets: [{ kg: '0', reps: '1', sec: String(60 + at * 5) }] }] })) });
let fails = 0; const say = (ok, what, got = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : ` (${JSON.stringify(got)})`}`); };
const run = async (browser, desk) => {
  const who = desk ? 'computer' : 'phone', context = await browser.newContext({ viewport: desk ? { width: 1440, height: 900 } : { width: 393, height: 852 }, hasTouch: !desk, isMobile: !desk, serviceWorkers: 'block', reducedMotion: 'reduce' }), page = await context.newPage();
  page.on('pageerror', (error) => say(false, `${who}: no page error`, error.message));
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ cursor: 1, sessions: [], meta: null, admin: true, launched: ['friends'], name: 'Graph test' }) }));
  await context.addInitScript((log) => localStorage.setItem('exodia.v1', log), LOG);
  await page.goto(`${process.env.BASE}/#/trends`); await page.waitForSelector('.trend.reads', { timeout: 20000 });
  await page.evaluate(() => { view.trendOpen = 'Incline Bench Press'; render(); }); await page.waitForTimeout(500);
  const at = () => page.evaluate(() => ({ says: document.querySelector('.pickInfo').textContent, on: document.querySelectorAll('.dot.on').length, pick: view.chartPick || null, y: Math.round(document.querySelector('.liftNext').getBoundingClientRect().top), route: view.route, slid: document.querySelector('main.page').style.transform }));
  const box = await page.locator('.trend.reads').boundingBox(), y = box.y + 60, x = (share) => box.x + box.width * share, first = await at();
  say(/95 × 9/.test(first.says) && !first.on, `${who}: it says the latest day until you pick one`, first);
  let drag;
  if (desk) {
    drag = async (from, to) => { await page.mouse.move(x(from), y); await page.mouse.down(); for (let step = 1; step <= 10; step += 1) await page.mouse.move(x(from + (to - from) * step / 10), y); await page.mouse.up(); };
    await page.mouse.move(x(0.43), y); await page.waitForTimeout(50); const rest = await at();
    say(/100 × 11/.test(rest.says) && !rest.pick, 'computer: the mouse resting on it reads that day', rest);
    await page.mouse.move(x(0.43), box.y - 40); await page.waitForTimeout(50); say((await at()).says === first.says, 'computer: away from it, it says the latest again', await at());
  } else {
    const cdp = await context.newCDPSession(page), touch = (type, px, py) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: px, y: py }] });
    drag = async (from, to) => { await touch('touchStart', x(from), y); for (let step = 1; step <= 10; step += 1) { await touch('touchMove', x(from + (to - from) * step / 10), y); await page.waitForTimeout(16); } await touch('touchEnd'); };
    const top = await page.evaluate(() => scrollY); await touch('touchStart', x(0.5), y + 60); for (let step = 1; step <= 8; step += 1) { await touch('touchMove', x(0.5), y + 60 - step * 12); await page.waitForTimeout(16); } await touch('touchEnd'); await page.waitForTimeout(400);
    const moved = await page.evaluate(() => scrollY) - top; say(moved > 30 && !(await at()).pick, 'phone: up and down over it scrolls the page', moved);
    await page.evaluate((to) => scrollTo(0, to), top); await page.waitForTimeout(200);
  }
  await drag(0.95, 0.43); await page.waitForTimeout(150); const now = await at();
  say(/100 × 11 · e1RM 137 kg/.test(now.says) && now.pick === '2026-11-11' && now.on === 2, `${who}: dragged there it reads 100 × 11, e1RM 137, on both lines`, now);
  say(now.y === first.y && now.route === 'trends' && !now.slid, `${who}: nothing moved, the page did not swipe`, [now, first]);
  await page.evaluate(() => { lastPageHtml = ''; render(); }); await page.waitForTimeout(100); const again = await at();
  say(again.says === now.says && again.on === now.on && again.y === now.y, `${who}: a redraw shows the same`, again);
  await page.evaluate(() => { view.chartPick = null; render(); });
  const dot = page.locator('.dot.est[data-date="2026-11-05"]'); if (desk) await dot.click(); else await dot.tap(); await page.waitForTimeout(200);
  say(/85 × 8 · e1RM 106 kg/.test((await at()).says), `${who}: a dot on the e1RM line can be tapped`, await at());
  await page.evaluate(() => { view.trendOpen = 'Plank'; view.chartPick = null; render(); }); await page.waitForTimeout(300);
  setTimeout(() => page.evaluate(() => { lastPageHtml = ''; render(); }).catch(() => {}), 60); /* a redraw in the middle of it, as when a sync lands */
  await drag(0.9, 0.02); await page.waitForTimeout(150); say(/60 s/.test((await at()).says), `${who}: seconds are read the same way`, await at());
  /* the total above squat (Marcus, 28 Dec): really lifted 1RMs, and apart from them the estimates; its graph is read the same way */
  const total = await page.evaluate(() => {
    const own = state, day = (date, sets) => ({ date, cardio: 0, exercises: sets.map(([name, kg, reps]) => ({ name, sets: [{ kg: String(kg), reps: String(reps) }] })) });
    state = { ...own, body: { kg: 100, sex: 'male', cm: 182, age: 30 }, sessions: [day('2026-10-01', [['Squat', 180, 1], ['Bench Press', 120, 1], ['Deadlift', 220, 1]]), day('2026-10-08', [['Bench Press', 120, 5]]), day('2026-10-15', [['Deadlift', 230, 1]])] }; memo.clear(); view.trendOpen = 'Total'; view.chartPick = null; render();
    const first = document.querySelector('.liftList .liftItem'), said = { row: first.dataset.name, now: [totalNow().actual, totalNow().expected], days: totalRows().map((one) => [one.lifted, Math.round(one.estimate)]), next: document.querySelector('.liftNext').textContent, says: document.querySelector('.readSays').textContent };
    view.trendOpen = null; render(); said.opens = [view.trendOpen, document.querySelector('.card.open').dataset.trend, document.querySelector('.liftItem[aria-pressed="true"]').dataset.name];
    view.trendOpen = 'Deadlift'; render(); said.picked = document.querySelector('.card.open').dataset.trend;
    state = { ...state, sessions: [day('2026-10-01', [['Plank', 0, 1], ['Bench Press', 120, 1]])] }; memo.clear(); view.trendOpen = null; render(); said.without = document.querySelector('.card.open').dataset.trend;
    location.hash = '#/home'; state = { ...state, sessions: [day('2026-10-01', [['Squat', 180, 1], ['Bench Press', 120, 1], ['Deadlift', 220, 1]])] }; memo.clear(); view.route = 'home'; view.trendOpen = null; lastPageHtml = ''; render(); said.beside = document.querySelector('.trendsSide .card.open')?.dataset.trend || null;
    history.replaceState(null, '', '#/trends'); view.route = 'trends'; lastPageHtml = '';
    state = own; memo.clear(); return said;
  });
  say(total.row === 'Total' && total.now.join() === '530,545' && JSON.stringify(total.days) === '[[520,520],[520,535],[530,545]]', `${who}: the total stands first: 530 really lifted, 545 estimated, each day it went up`, total);
  say(/Next level: Advanced/.test(total.next) && /\+26 kg, from 545 to 571 kg/.test(total.next) && /530 kg · e1RM 545 kg · S 180, B 120, D 230/.test(total.says), `${who}: its next level comes from Strength Level's table for the three together`, total);
  say(total.opens.every((name) => name === 'Total') && total.picked === 'Deadlift' && total.without === 'Bench Press', `${who}: Trends opens on Total, a lift you pick stays, and without all three it opens on one you have`, total); /* Marcus, 1 Jan */
  if (desk) say(total.beside === 'Total', 'computer: beside Home it opens on Total too', total);
  await page.evaluate(() => { view.trendOpen = 'Plank'; view.chartPick = null; lastPageHtml = ''; render(); }); await page.waitForTimeout(200);
  await page.locator('.pickInfo').click(); await page.waitForTimeout(500); say((await at().catch(() => null)) === null || await page.evaluate(() => view.route === 'home'), `${who}: Open day opens it on Home`);
  await context.close();
};
(async () => {
  const browser = await chromium.launch();
  await Promise.all([run(browser, false), run(browser, true)]);
  await browser.close(); console.log(fails ? `${fails} failed` : 'The graph reads'); process.exit(fails ? 1 : 0);
})();

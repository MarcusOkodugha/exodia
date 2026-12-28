// What takes a muscle to its next level (Marcus, 28 Dec: "if I improve my incline this much, then it will go to the next level"): the
// kg shown for each lift are put in the log and the muscle must get there, and with clearly less it must not. A tap on a lift opens its
// trend with the lift's own next level on screen; the list under it stays at the same height for a lift without levels.
// Use: sh tools/with-server.sh node tools/next-check.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SETS = { 'Bench Press': [100, 5], 'Incline Bench Press': [85, 5], 'Overhead Press': [60, 5], Squat: [130, 5], 'Hack Squat': [150, 6], Deadlift: [170, 3], 'Barbell Row': [80, 6], 'Pull-Up': [10, 5], 'Calf Raise': [120, 8], 'T-Bar Row': [60, 8] };
const LOG = (age) => JSON.stringify({ version: 1, deviceId: 'next', name: 'Next test', started: true, bests: {}, log: [], body: { kg: 85, sex: 'male', cm: 182, age }, sessions: [{ date: '2026-11-20', cardio: 0, exercises: Object.entries(SETS).map(([name, [kg, reps]]) => ({ name, sets: [{ kg: String(kg), reps: String(reps) }] })) }] });
let fails = 0; const say = (ok, what, got = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : ` (${JSON.stringify(got)})`}`); };
const run = async (browser, desk) => {
  const who = desk ? 'computer' : 'phone', context = await browser.newContext({ viewport: desk ? { width: 1440, height: 900 } : { width: 393, height: 852 }, hasTouch: !desk, isMobile: !desk, serviceWorkers: 'block', reducedMotion: 'reduce' }), page = await context.newPage();
  page.on('pageerror', (error) => say(false, `${who}: no page error`, error.message));
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ cursor: 1, sessions: [], meta: null, admin: true, launched: ['friends', 'body3d'], name: 'Next test' }) }));
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(process.env.THREE_DIR, route.request().url().split('three@0.170.0/')[1])) }));
  await context.addInitScript((log) => localStorage.setItem('exodia.v1', log), LOG(desk ? 45 : 30)); /* 45: the age factor counts too */
  await page.goto(`${process.env.BASE}/#/trends`); await page.waitForSelector('.liftNext', { timeout: 20000 });
  const wrong = await page.evaluate(() => {
    const own = state, bad = []; let tried = 0;
    const withSet = (name, kg, reps) => { state = { ...own, sessions: [...own.sessions, { date: '2026-12-01', cardio: 0, exercises: [{ name, sets: [{ kg: String(kg), reps: String(reps) }] }] }] }; try { return muscleLevelsFresh(liftScoresFresh()); } finally { state = own; } };
    for (const [key] of MUSCLES) {
      const { next, parts } = muscleParts(key);
      for (const part of parts) {
        if (!(part.need > 0 && part.need <= LIFT_REACH)) continue;
        const target = liftTarget(part, part.need), name = part.result.best.name, reps = target.unit === 'reps', much = target.value, less = much - Math.max(reps ? 2 : 3, much * 0.02);
        const made = (value) => (reps ? withSet(name, 0, value) : withSet(name, value, 1))[key];
        tried += 1;
        if (made(much) < next || (less > 0 && made(less) >= next)) bad.push([key, name, much, made(much), made(less), next]);
      }
    }
    return { tried, bad };
  });
  say(wrong.tried > 15 && !wrong.bad.length, `${who}: the kg shown for each lift take the muscle to its next level, clearly less does not (${wrong.tried} tried)`, wrong.bad);
  /* biceps: pull-up, then the best curl, then the row (Marcus, 28 Dec); a second, weaker curl changes nothing and no curl still gives a level */
  const curls = await page.evaluate(() => {
    const at = (scores) => muscleLevelsFresh(scores).biceps, near = (one, two) => Math.abs(one - two) < 1e-9, all = { 'pull-ups': 3, 'bent-over-row': 4, 'hammer-curl': 4.5 };
    return [near(at(all), 3 * 0.5 + 4.5 * 0.3 + 4 * 0.2), near(at({ ...all, 'barbell-curl': 2 }), at(all)), at({ 'pull-ups': 3, 'bent-over-row': 4 }) > 3, at({ 'dumbbell-curl': 2 }) === 2];
  });
  say(curls.every(Boolean), `${who}: biceps from pull-up, the best curl and the row`, curls);
  const heights = await page.evaluate(() => ['Bench Press', 'T-Bar Row', 'Pull-Up'].map((name) => { view.trendOpen = name; render(); return document.querySelector('.liftNext').offsetHeight; }));
  say(new Set(heights).size === 1, `${who}: the next level is as high for a lift without levels`, heights);
  await page.evaluate(() => { view.trendOpen = 'Squat'; render(); pickMuscle('chest'); });
  /* the whole muscle's own level by its name, every muscle, on one line (Marcus, 28 Dec) */
  const names = await page.evaluate(async () => {
    const bad = [], wait = (ms) => new Promise((done) => setTimeout(done, ms));
    for (const [key] of MUSCLES) {
      pickMuscle(key); await wait(450);
      const line = [...document.querySelectorAll('.asideIn .titleRow, .b3dWhy.wide.on .b3iTitle')].find((one) => one.offsetParent), level = line?.querySelector('.b3iLevel'), want = muscleLevels()[key];
      if (want ? !level?.textContent.endsWith(levelNumber(want)) || line.scrollWidth > line.clientWidth + 12 || line.offsetHeight > 48 : level) bad.push([key, want, line?.textContent, line?.offsetHeight, line?.scrollWidth, line?.clientWidth]);
    }
    pickMuscle('chest'); await wait(450); return bad;
  });
  say(!names.length, `${who}: every muscle you open says its own level by its name`, names);
  const row = page.locator('button.b3iLift[data-name="Incline Bench Press"]:visible').first(); await row.waitFor({ timeout: 8000 }); await page.waitForTimeout(400);
  await row.scrollIntoViewIfNeeded(); await row.click(); await page.waitForTimeout(700);
  const now = await page.evaluate(() => { const box = document.querySelector('.liftNext').getBoundingClientRect(); return { lift: view.trendOpen, route: view.route, seen: box.top > 0 && box.bottom < innerHeight, says: document.querySelector('.liftNext').textContent }; });
  say(now.lift === 'Incline Bench Press' && now.route === 'trends' && now.seen && /Next level: .*\+\d+ kg/.test(now.says), `${who}: a tap on a lift of the muscle opens its trend, its next level on screen`, now);
  await context.close();
};
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  await Promise.all([run(browser, false), run(browser, true)]);
  await browser.close(); console.log(fails ? `${fails} failed` : 'The next level holds'); process.exit(fails ? 1 : 0);
})();

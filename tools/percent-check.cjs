// The % beside a set is of your heaviest real single (Marcus, 8 Nov and 26 Dec): never of an estimate or RPE close to it,
// and never over 100% without a PR (his 248%, 119% and 102%). Use: sh tools/with-server.sh node tools/percent-check.cjs
const { chromium } = require('playwright');
const set = (kg, reps, more = {}) => ({ kg: String(kg), reps: String(reps), ...more });
const day = (date, name, ...sets) => ({ date, exercises: [{ name, sets }] });
const B = 'Bench Press', M = 'Machine Chest Press', T = 'Triceps Pushdown', C = 'Chin-Up';
/* what it is, the days before, the lift today, the % it should say */
const CASES = [
  ['145 x 1 is 100% after 140 x 1 @8', [day('2026-11-02', B, set(145, 1)), day('2026-11-20', B, set(140, 1, { rpe: 8 }))], day('2026-12-22', B, set(120, 1), set(140, 1), set(145, 1), set(100, 10)), '83 97 100 92'],
  ['145 x 1 is 100% after 140 x 3', [day('2026-11-02', B, set(145, 1)), day('2026-11-20', B, set(140, 3))], day('2026-12-22', B, set(140, 1), set(145, 1), set(140, 3)), '97 100 100'],
  ['145 x 1 is 100% after a PR for reps the same day', [day('2026-11-02', B, set(145, 1)), day('2026-11-09', B, set(130, 3)), day('2026-11-20', B, set(135, 2))], day('2026-12-22', B, set(140, 3), set(145, 1), set(140, 3)), '102 100 100'],
  ['A heavier single is over 100% and raises the bar', [day('2026-11-02', B, set(145, 1))], day('2026-12-22', B, set(150, 1), set(145, 1), set(150, 1)), '103 97 100'],
  ['An old light single is not the bar (248%)', [day('2026-11-02', M, set(60, 1)), day('2026-11-20', M, set(123, 8))], day('2026-12-22', M, set(120, 8)), '98'],
  ['The PR set and its twin (119%)', [day('2026-11-02', T, set(40, 10))], day('2026-12-22', T, set(47.5, 10), set(47.5, 10), set(40, 10)), '119 100 84'],
  ['The same high reps again (102%)', [day('2026-11-02', C, set(0, 11), set(0, 10))], day('2026-12-22', C, set(0, 11)), '100']
];
(async () => {
  const browser = await chromium.launch();
  let failed = 0;
  for (const [what, before, today, want] of CASES) {
    const page = await (await browser.newContext({ viewport: { width: 393, height: 852 } })).newPage();
    await page.addInitScript((data) => { if (location.protocol !== 'about:') localStorage.setItem('exodia.v1', data); }, JSON.stringify({ version: 1, deviceId: 'pct', name: 'Olle', started: true, bests: {}, log: [], body: { kg: 90, sex: 'male', cm: 185, age: 30 }, sessions: [today, ...[...before].reverse()] }));
    await page.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ cursor: 1, sessions: [], meta: null }) }));
    await page.route('https://cdn.jsdelivr.net/**', (route) => route.abort());
    await page.goto(`${process.env.BASE}/#/`);
    await page.waitForSelector('.session');
    const got = await page.evaluate((date) => { const session = sessionFor(date), one = session.exercises[0], cells = setCells(session, one); return one.sets.map((set) => cells(set).match(/(\d+)%/)?.[1]).join(' '); }, today.date);
    if (got !== want) failed += 1;
    console.log(`${got === want ? 'ok  ' : 'FAIL'} ${what}: ${got}${got === want ? '' : `, should be ${want}`}`);
    await page.context().close();
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();

// Lag check before every ship (Marcus, 1 Dec: "it is super priority that stuff should not lag"). A generated 3-year log
// (550 training days, 12 lifts) at a phone's speed (4x CPU slowdown), the 3D figure off (its drawing happens on the
// GPU on a phone). Fails if a tap's work goes over its limit. Run: sh tools/with-server.sh node tools/lag-check.cjs
const { chromium, devices } = require('playwright');
const LIMITS = { 'Redraw Home': 100, 'Redraw Trends': 160, 'Open See how you grew': 160, 'Log a set': 350, /* 328 today: PR and Exodia history are redone in full after a change; the next step makes them incremental */ 'Switch Strength / Recovery': 300 };
(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ ...devices['iPhone 14'] });
  const page = await context.newPage();
  const lifts = [['Bench Press', 80], ['Squat', 110], ['Deadlift', 140], ['Overhead Press', 50], ['Barbell Row', 70], ['Lat Pulldown', 60], ['Barbell Curl', 35], ['Leg Press', 150], ['Hammer Curl', 16], ['Lateral Raise', 10], ['Triceps Pushdown', 30], ['Leg Curl', 40]];
  const sessions = [];
  for (let back = 1100; back >= 0; back -= 2) {
    const date = new Date(Date.now() - back * 86400000).toISOString().slice(0, 10), grown = 1 + ((1100 - back) / 1100) * 0.8;
    sessions.push({ date, exercises: lifts.filter((lift, index) => (index + back) % 3 === 0).map(([name, kg]) => ({ name, sets: [8, 6, 5].map((reps) => ({ kg: String(Math.round(kg * grown)), reps: String(reps) })) })) });
  }
  const saved = { name: 'Lag test', sessions, bests: {}, log: [], body: { kg: 90, sex: 'male', cm: 185, age: 30 } };
  await page.addInitScript((data) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); }, JSON.stringify(saved));
  await page.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ cursor: 1, sessions: [], meta: null }) }));
  await page.route('https://cdn.jsdelivr.net/**', (route) => route.abort());
  const cdp = await context.newCDPSession(page);
  await page.goto(`${process.env.BASE}/#/`);
  await page.waitForSelector('.session', { timeout: 60000 });
  await page.waitForTimeout(3000);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const time = (fn) => page.evaluate(fn);
  const results = {};
  results['Redraw Home'] = await time(() => { render(); const start = performance.now(); render(); return performance.now() - start; });
  results['Log a set'] = await time(() => { const start = performance.now(); addEntries({ exercises: [{ name: 'Bench Press', sets: [{ kg: 100, reps: 5 }] }] }); save(); render(); return performance.now() - start; });
  await page.evaluate(() => { location.hash = '#/trends'; });
  await page.waitForTimeout(4000);
  results['Redraw Trends'] = await time(() => { render(); const start = performance.now(); render(); return performance.now() - start; });
  results['Open See how you grew'] = await time(() => { view.muscleMode = 'strength'; render(); const start = performance.now(); if (!growToggleInPlace()) { view.growOpen = true; render(); } return performance.now() - start; });
  await time(() => growToggleInPlace());
  results['Switch Strength / Recovery'] = await time(() => { const start = performance.now(); view.muscleMode = view.muscleMode === 'strength' ? 'recovery' : 'strength'; render(); return performance.now() - start; });
  await browser.close();
  const over = Object.entries(results).filter(([name, ms]) => ms > LIMITS[name]);
  console.log(Object.entries(results).map(([name, ms]) => `${name} ${Math.round(ms)} ms (limit ${LIMITS[name]})`).join(' · '));
  if (over.length) { console.log(`Lag check: too slow: ${over.map(([name]) => name).join(', ')}`); process.exit(1); }
  console.log('Lag check passed.');
})();

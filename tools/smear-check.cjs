// The opened body is drawn whole while it turns, also on a phone that has made its picture less sharp to keep up (Marcus, 28 Dec, a screenshot
// of the Wrap: the arm cut off in a straight line and its colours pulled out to the edge of the screen). The smaller picture was made for the
// finger's sharpness and used for the slow turn's too.   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/smear-check.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Smear check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const run = async (browser, move, spin) => {
  const say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} finger ${move}, slow turn ${spin}: ${what}`, ok ? '' : JSON.stringify(more)); };
  const context = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), page = await context.newPage();
  await context.addInitScript(([m, s]) => { localStorage.setItem('exodia.movePr', m); localStorage.setItem('exodia.spinPr', s); localStorage.setItem('exodia.bodyAsked', '1'); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.v1', JSON.stringify({ version: 1, deviceId: 'smear', name: 'Smear', started: true, bests: {}, log: [], body: { kg: 84, cm: 182, sex: 'male', birth: 1992 }, sessions: [{ date: '2026-12-01', exercises: [['Bench Press', 100], ['Squat', 140], ['Deadlift', 180], ['Barbell Row', 80]].map(([name, kg]) => ({ name, sets: [{ kg: String(kg), reps: '5' }] })) }] })); }, [String(move), String(spin)]);
  await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['body3d'] } : { admin: false, cursor: 1, sessions: [], meta: null }) }));
  await page.goto(`${process.env.BASE}/#/trends`);
  await page.waitForFunction("typeof body3d !== 'undefined' && body3d?.debug?.state().low", null, { timeout: 60000 });
  await page.evaluate(() => { body3d.expand(0); view.body3dOpen = true; render(); }); await page.waitForFunction('body3d.debug.state().inOver', null, { timeout: 15000 });
  await page.evaluate(() => body3d.throwSpin(0.02));
  let soft = 0, most = 0, wrong = null, size = null;
  for (let turn = 0; turn < 40 && soft < 8; turn += 1) {
    const now = await page.evaluate(() => new Promise((done) => { requestAnimationFrame(() => { const { pr, full, low, W, H, inOver } = body3d.debug.state(); done({ pr, full, low, W, H, inOver }); }); }));
    size = now; if (now.pr < now.full) { soft += 1; most = Math.max(most, now.pr); if (Math.floor(now.W * now.pr) > now.low[0] || Math.floor(now.H * now.pr) > now.low[1]) wrong = now; }
    await page.waitForTimeout(150);
  }
  say(soft >= 8, `it turns in the smaller picture, at ${most}`, size); say(!wrong, 'and the whole body fits in it', wrong); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `smear-${move}-${spin}.png`) });
  await context.close();
};
(async () => { const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }); await Promise.all([run(browser, 1.25, 2), run(browser, 2, 2.5), run(browser, 2, 2)]); await browser.close(); console.log(fails ? `${fails} went wrong` : 'Nothing is cut or smeared'); process.exit(fails ? 1 : 0); })().catch((error) => { console.error(error); process.exit(1); });

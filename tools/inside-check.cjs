// Inside the brain a tap on a part picks it, not only a tap on its name (Marcus, 25 Dec), and the view stays where it is.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/inside-check.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Inside check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails++; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, more); };
const LOG = JSON.stringify({ version: 1, deviceId: 'inside-check', name: 'Inside test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), page = await context.newPage();
  page.on('pageerror', (error) => say(false, `error: ${error.message}`));
  await context.addInitScript((data) => { for (const E of [DeviceOrientationEvent, DeviceMotionEvent]) E.requestPermission = async () => 'granted';  localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); }, LOG);
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  try {
    await page.goto(`${process.env.BASE}/#/`);
    await page.waitForFunction("typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 40000 });
    const calm = async () => { await page.waitForTimeout(200); await page.waitForFunction('!veilBusy', null, { timeout: 30000 }); await page.waitForTimeout(700); };
    await page.evaluate('brainOpen()'); await calm(); await page.evaluate('insideOpen()'); await page.waitForFunction('inside?.frame', null, { timeout: 40000 }); await calm();
    const sel = () => page.evaluate('view.brain.sel'), turn = () => page.evaluate('inside.view.turn'), tap = async (x, y) => { await page.touchscreen.tap(x, y); await page.waitForTimeout(500); };
    /* You look at the front: high up Projects on the left and Ideas on the right, low down Finds and People. No name is at these spots. */
    const spots = [[60, 160, 0], [60, 500, 3], [330, 160, 2], [330, 500, 4]], from = await turn();
    for (const [x, y, part] of spots) { if (y > 420) { await page.evaluate('brainGo({ sel: null, note: null })'); await page.waitForTimeout(400); } /* a picked part has its list there */ say(await page.evaluate(([a, b]) => !insideHit(a, b), [x, y]), `no name at ${x},${y}`); await tap(x, y); say(await sel() === part, `a tap on the part at ${x},${y} picks it`, `got ${await sel()}`); }
    say(await turn() === from, 'the view stays where it is');
    /* the last one lies under its own words now, which stand at one height since v846: so one higher up, tapped twice */
    await page.evaluate('brainGo({ sel: null, note: null })'); await page.waitForTimeout(400); await tap(330, 160); say(await sel() === 2, 'picked once more', `got ${await sel()}`);
    await tap(330, 160); say(await sel() === null, 'tapped again it closes', `got ${await sel()}`);
    const name = await page.evaluate(() => { const one = inside.list.find((it) => it.on && !it.note); return one && { part: one.part, x: one.spot.x, y: one.spot.y }; });
    say(name, 'a name is there'); if (name) { await tap(name.x, name.y); say(await sel() === name.part, 'a tap on a name still picks it', `got ${await sel()}`); }
    /* moving the phone moves the view, until you switch that off (Marcus, 26 Dec); a finger always does, and it is remembered */
    const point = (alpha) => page.evaluate(async (a) => { for (let i = 0; i < 10; i++) { dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: a, beta: 65, gamma: 0 })); await new Promise((ok) => setTimeout(ok, 60)); } return inside.view.turn; }, alpha), press = async () => { await page.evaluate("document.querySelector('.openTools .tiltTool').click()"); await page.waitForTimeout(300); };
    const a = await point(0), b = await point(40); say(Math.abs(b - a) > 0.5, 'the phone turns the view', `${a} ${b}`);
    const spot = await page.evaluate("document.querySelector('.openTools .tiltTool').getBoundingClientRect().top - document.querySelector('.openTools .insideTool').getBoundingClientRect().bottom"); say(Math.abs(spot) < 2, 'its switch stands right under the way out', spot);
    await press(); const c = await turn(), d = await point(-50); say(Math.abs(d - c) < 0.001, 'switched off it stands still', `${c} ${d}`);
    await page.evaluate('insideSwipe(0.4, 0)'); await page.waitForTimeout(200); const e = await turn(); say(Math.abs(e - d) > 0.3, 'a finger still looks around', `${d} ${e}`);
    await press(); const f = await point(20); say(Math.abs(f - e) < 0.05, 'on again it goes on from what you see', `${e} ${f}`);
    await press(); await page.evaluate('insideClose()'); await calm(); await page.evaluate('insideOpen()'); await page.waitForFunction('inside?.frame', null, { timeout: 40000 }); await calm(); const g = await turn(), h = await point(70); say(Math.abs(h - g) < 0.001, 'it is remembered', `${g} ${h}`);
  } catch (error) { say(false, `stopped: ${error.message.slice(0, 200)}`); }
  await browser.close();
  console.log(fails ? `Inside check: ${fails} things are wrong.` : 'Inside check passed: a tap on a part inside the brain picks it, the view stays, a second tap closes it, and moving the phone can be switched off.');
  process.exit(fails ? 1 : 0);
})();

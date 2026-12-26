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
  await context.addInitScript((data) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); }, LOG);
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  try {
    await page.goto(`${process.env.BASE}/#/`);
    await page.waitForFunction("typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 40000 });
    const calm = async () => { await page.waitForTimeout(200); await page.waitForFunction('!veilBusy', null, { timeout: 30000 }); await page.waitForTimeout(700); };
    await page.evaluate('brainOpen()'); await calm(); await page.evaluate('insideOpen()'); await page.waitForFunction('inside?.frame', null, { timeout: 40000 }); await calm();
    const sel = () => page.evaluate('view.brain.sel'), turn = () => page.evaluate('inside.view.turn'), tap = async (x, y) => { await page.touchscreen.tap(x, y); await page.waitForTimeout(500); };
    /* You come in looking at Projects; To do and Ideas stand at the edges beside it, Finds and People under them. No name is at these spots. */
    const spots = [[60, 560, 3], [310, 580, 4], [60, 160, 0], [30, 440, 1], [320, 460, 2]], from = await turn();
    for (const [x, y, part] of spots) { if (y > 420) { await page.evaluate('brainGo({ sel: null, note: null })'); await page.waitForTimeout(400); } /* a picked part has its list there */ say(await page.evaluate(([a, b]) => !insideHit(a, b), [x, y]), `no name at ${x},${y}`); await tap(x, y); say(await sel() === part, `a tap on the part at ${x},${y} picks it`, `got ${await sel()}`); }
    say(await turn() === from, 'the view stays where it is');
    const free = await page.evaluate(() => { for (let y = 370; y > 80; y -= 10) for (let x = 20; x < 380; x += 20) if (insideSection(x, y) === view.brain.sel && !insideHit(x, y)) return [x, y]; }); /* over its words, which stand at one height since v846 */
    await tap(...free); say(await sel() === null, 'tapped again it closes', `got ${await sel()}`);
    const name = await page.evaluate(() => { const one = inside.list.find((it) => it.on && !it.note); return one && { part: one.part, x: one.spot.x, y: one.spot.y }; });
    say(name, 'a name is there'); if (name) { await tap(name.x, name.y); say(await sel() === name.part, 'a tap on a name still picks it', `got ${await sel()}`); }
  } catch (error) { say(false, `stopped: ${error.message.slice(0, 200)}`); }
  await browser.close();
  console.log(fails ? `Inside check: ${fails} things are wrong.` : 'Inside check passed: a tap on a part inside the brain picks it, the view stays, a second tap closes it.');
  process.exit(fails ? 1 : 0);
})();

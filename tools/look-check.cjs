// Inside the brain a swipe looks around while the phone points the way too, hold and push walks (Marcus, 26 Dec); Memories is seen
// before it is picked and a tap on it picks it.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/look-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Look check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails++; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, more); };
const LOG = JSON.stringify({ version: 1, deviceId: 'look-check', name: 'Look test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), page = await context.newPage();
  page.on('pageerror', (error) => say(false, `error: ${error.message}`));
  await context.addInitScript((data) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); }, LOG);
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  const shot = async (name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` }); };
  try {
    await page.goto(`${process.env.BASE}/#/`);
    await page.waitForFunction("typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 40000 });
    const calm = async (ms = 1200) => { await page.waitForTimeout(200); await page.waitForFunction('!veilBusy', null, { timeout: 30000 }); await page.waitForTimeout(ms); };
    await page.evaluate('brainOpen()'); await calm(300); await shot('out-rest'); /* before it has turned far: it spins since 27 Dec */
    if (SHOTS) { await page.evaluate('brainGo({ sel: 7, note: null })'); await calm(2500); await shot('out-picked'); await page.evaluate('brainGo({ sel: null, note: null })'); }
    /* from outside: a finger on the gold glow means Memories, beside it the part it glows through */
    const picked = await page.evaluate(() => { const canvas = document.querySelector('.body3dOver.on canvas')?.getBoundingClientRect(); return canvas ? { w: canvas.width } : null; }); say(picked, 'the brain is on screen');
    /* the head turns by itself, and a slow computer drew it up to a radian further between the finger and the picture: two fingers put it where the glow lies there, and it stands still (30 Dec) */
    const angle = () => page.evaluate(() => { const { angle: at } = body3d.brainState(); return Math.atan2(Math.sin(at), Math.cos(at)); }); await page.mouse.move(200, 330);
    for (let turn = 0; turn < 3; turn += 1) { await page.mouse.wheel((await angle() - 0.9) / 0.006, 0); await page.waitForTimeout(500); } say(Math.abs(await angle() - 0.9) < 0.02, 'two fingers turn the head and it stands still there', await angle());
    await page.touchscreen.tap(208, 180); await page.waitForTimeout(900); say(await page.evaluate('view.brain.sel') === 7, 'outside a tap on the glow picks Memories', await page.evaluate('view.brain.sel'));
    await page.evaluate('brainGo({ sel: null, note: null })'); await page.waitForTimeout(1800); await page.touchscreen.tap(110, 185); await page.waitForTimeout(900); say(await page.evaluate('view.brain.sel') === 4, 'beside it a tap still picks People', await page.evaluate('view.brain.sel'));
    await page.evaluate('brainGo({ sel: null, note: null })'); await calm();
    await page.evaluate('insideOpen()'); await page.waitForFunction('inside?.frame', null, { timeout: 40000 }); await calm();
    /* the phone in the hand, held still: its sensor speaks 20 times a second */
    await page.evaluate(() => { window.phone = { alpha: 0, beta: 65, gamma: 0 }; window.phoneTimer = setInterval(() => insideTurned(window.phone), 50); });
    await page.waitForTimeout(900); await shot('in-rest');
    const at = () => page.evaluate(() => ({ turn: inside.view.turn, up: inside.view.up, eye: [...inside.eye], raw: Boolean(inside.sense.raw) }));
    /* the finger as the page gets it, with its own times, so a slow machine gives the same answer */
    const drag = (dx, dy, hold) => page.evaluate(async ([ax, ay, held]) => {
      const box = inside.box, t0 = performance.now(), send = (type, x, y, after) => { const event = new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: x, clientY: y }); Object.defineProperty(event, 'timeStamp', { value: t0 + after }); box.dispatchEvent(event); };
      box.setPointerCapture = () => {}; send('pointerdown', 200, 400, 0);
      for (let i = 1; i <= 10; i++) { send('pointermove', 200 + ax * i / 10, 400 + ay * i / 10, held + i * 16); await new Promise((done) => setTimeout(done, 16)); }
      if (held) await new Promise((done) => setTimeout(done, 700));
      send('pointerup', 200 + ax, 400 + ay, held + 400); }, [dx, dy, hold]);
    const far = (a, b) => Math.hypot(...a.eye.map((v, i) => v - b.eye[i]));
    const a = await at(); await drag(-120, 0, 0); await page.waitForTimeout(700); const b = await at();
    say(a.raw && b.turn - a.turn > 0.3, 'a swipe turns the view while the sensor is on, and it stays there', `${a.turn} ${b.turn}`); say(far(a, b) < 0.001, 'a swipe does not walk', far(a, b));
    await drag(0, 90, 0); await page.waitForTimeout(500); const c = await at(); say(c.up - b.up > 0.2, 'a swipe down looks up, as the picture follows the finger', `${b.up} ${c.up}`);
    await page.evaluate('phone.alpha = -20'); await page.waitForTimeout(1200); const d = await at(); const by = 20 * Math.PI / 180; say(Math.abs(d.turn - c.turn - by - 0.4 * Math.sin(by)) < 0.04, 'turning the phone still turns the view from there, 1.4 times as far near the front (Marcus, 28 Dec)', `${d.turn - c.turn}`);
    const trail = await page.evaluate(() => [insideTrail(0), insideTrail(0.02), insideTrail(1)]); say(trail[0] === 45 && trail[1] <= 15 && trail[2] === 14, 'the view follows the hand closely while it moves, and is calm when it rests', trail.join());
    await drag(0, -120, 500); await page.waitForTimeout(500); const e = await at(); say(far(d, e) > 0.004, 'hold, then push still walks', far(d, e)); say(Math.abs(e.turn - d.turn) < 0.02 && Math.abs(e.up - d.up) < 0.02, 'and walking does not turn the view', `${e.turn - d.turn} ${e.up - d.up}`);
    for (let i = 0; i < 8; i++) await drag(0, 300, 0); await page.waitForTimeout(300); await drag(0, -90, 0); await page.waitForTimeout(500); say((await at()).up < 1.4, 'looking all the way up never gets stuck', (await at()).up);
    /* Memories: look at it, tap its dust */
    await page.evaluate(() => { clearInterval(window.phoneTimer); inside.sense.raw = null; brainGo({ sel: null, note: null }); insideFly(7); }); await page.waitForTimeout(1800); await shot('in-memories');
    const spot = await page.evaluate(() => { const one = inside.list.filter((it) => !it.note && it.part === 7 && it.spot).sort((x, y) => x.spot.off - y.spot.off)[0]; return one && { x: one.spot.x, y: one.spot.y }; });
    say(spot, 'Memories is in view'); if (spot) { const part = await page.evaluate(({ x, y }) => insideSection(x, y), spot); say(part === 7, 'a tap on its dust means Memories', `got ${part}`); }
    if (SHOTS) { await page.evaluate('brainGo({ sel: 7, note: null })'); await page.waitForTimeout(1500); await shot('in-picked'); }
  } catch (error) { say(false, `stopped: ${error.message.slice(0, 200)}`); }
  await browser.close();
  console.log(fails ? `Look check: ${fails} things are wrong.` : 'Look check passed: a swipe looks around inside the brain, hold and push walks, Memories is seen and tapped.');
  process.exit(fails ? 1 : 0);
})();

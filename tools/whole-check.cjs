// Swiping from part to part in the mind (Marcus, 26 Dec: "They don't show fully and stuff moves up and down. Make this work better.
// Like you see everything"): inside the brain every part stands whole over its name, wherever the phone points, and the name, the
// brain part and the top of the list stay at one height, with an empty part, a short list and a long one. From outside the words stand still too.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/whole-check.cjs      SHOTS=<folder> keeps a picture of each part
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { THREE_DIR: THREE, SHOTS } = process.env;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Whole check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails++; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, more); };
const LOG = JSON.stringify({ version: 1, deviceId: 'whole-check', name: 'Whole test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
const run = async (browser, { width, height, phone }) => {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), page = await context.newPage(), at = `${width}${phone ? ', phone in the room' : ''}`;
  page.on('pageerror', (error) => say(false, `error: ${error.message}`));
  await context.addInitScript((data) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.tips', '["mind"]'); localStorage.setItem('exodia.insideHints2', '9'); if (window.DeviceOrientationEvent) DeviceOrientationEvent.requestPermission = async () => 'granted'; }, LOG);
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  await page.goto(`${process.env.BASE}/#/`);
  await page.waitForFunction("typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 60000 });
  /* long, short and empty lists beside each other */
  await page.evaluate(() => { openNotes(); const many = [3, 14, 1, 2, 9, 0, 2, 0]; notes.splice(0, notes.length, ...BRAIN_PARTS.flatMap((part, i) => Array.from({ length: many[i] }, (_, k) => ({ id: `w${i}_${k}`, place: part.id, text: `${['A long walk by the water', 'The lamp that follows the sun'][k % 2]}${k > 1 ? ` ${k}` : ''}`, date: '2026-01-05', time: '10:00', at: 1767600000000 - i * 100 - k })))); view.brainNotes = notes; saveBrainNotes(); beadsNow(); });
  const calm = async () => { await page.waitForTimeout(200); await page.waitForFunction('!veilBusy', null, { timeout: 30000 }); await page.waitForTimeout(500); };
  const touch = await context.newCDPSession(page), send = (type, x, y) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const swipe = async (dx, steps = 4) => { const y = await page.evaluate("document.querySelector('.brainOne header').getBoundingClientRect().top + 14"), from = (width - dx) / 2; await send('touchStart', from, y); for (let i = 1; i <= steps; i++) { await send('touchMove', from + dx * i / steps, y); await page.waitForTimeout(12); } await send('touchEnd'); };
  const still = () => page.waitForFunction('inside && !inside.go && !inside.fly && !inside.face', null, { timeout: 15000 }).then(() => page.waitForTimeout(700));
  const words = () => page.evaluate(() => ['header nav', '.bnPage'].map((one) => Math.round(document.querySelector(`.brainOne ${one}`).getBoundingClientRect().top)).join());
  const seen = () => page.evaluate(() => {
    const { sel } = view.brain, top = document.querySelector('.body3dClose').getBoundingClientRect().top, end = document.querySelector('.brainOne header').getBoundingClientRect().top, spots = insideDots(sel).map((dot) => inside.art.spot(...dot)), on = spots.filter((spot) => spot && spot.x > 0 && spot.x < innerWidth && spot.y > top && spot.y < end), xs = on.map(({ x }) => x), ys = on.map(({ y }) => y);
    const quiet = document.querySelector('.brainOne .bnQuiet, .brainOne .bnNote')?.getBoundingClientRect(), list = document.querySelector('.brainOne .bnPage').getBoundingClientRect();
    return { sel, whole: on.length / spots.length, size: Math.max((Math.max(...xs) - Math.min(...xs)) / innerWidth, (Math.max(...ys) - Math.min(...ys)) / (end - top)), read: quiet && quiet.bottom < list.bottom - 28, room: end - top };
  });
  const whole = async (part, how) => { const got = await seen(); say(got.sel === part && got.whole > 0.985, `${at}: part ${part} is whole ${how}`, JSON.stringify(got)); say(got.size > 0.6, `${at}: part ${part} fills its room ${how}`, JSON.stringify(got)); if (!/keyboard/.test(how)) say(got.read, `${at}: the words under part ${part} are not cut off`); };
  await page.evaluate('brainOpen()'); await calm(); await page.evaluate('brainGo({ sel: 0, note: null })'); await page.waitForTimeout(400);
  const outside = new Set([await words()]); for (let part = 1; part < 8; part++) { await swipe(-180); await page.waitForTimeout(330); outside.add(await words()); }
  say(outside.size === 1, `${at}: from outside the words stand still`, [...outside].join(' | '));
  await page.evaluate('brainGo({ sel: null, note: null }); insideOpen()');
  if (phone) await page.evaluate(() => { window.phoneAt = { alpha: 40, beta: 60, gamma: 3 }; setInterval(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', window.phoneAt)), 30); });
  await page.waitForFunction('inside?.frame', null, { timeout: 40000 }); await calm();
  await page.evaluate('brainGo({ sel: 0, note: null }); insideFly(0)'); await still();
  const heights = new Set([await words()]); await whole(0, 'on the way in');
  for (let part = 1; part < 8; part++) { await swipe(-180); await page.waitForTimeout(60); heights.add(await words()); await still(); heights.add(await words()); await whole(part, 'to the right'); if (SHOTS) await page.screenshot({ path: `${SHOTS}/${width}${phone ? 'p' : ''}-${part}.png` }); }
  if (phone) await page.evaluate(() => { window.phoneAt = { alpha: 150, beta: 85, gamma: -8 }; }); /* you turned around in the meantime */
  for (let part = 6; part >= 0; part--) { await swipe(180, 12); await still(); heights.add(await words()); await whole(part, 'back'); if (SHOTS && !part) await page.screenshot({ path: `${SHOTS}/${width}${phone ? 'p' : ''}-0.png` }); }
  for (let i = 0; i < 5; i++) { await swipe(-160, 2); await page.waitForTimeout(40); } await still(); await whole(5, 'after five quick swipes');
  await swipe(-40, 14); await still(); await whole(5, 'after a swipe that was let go halfway'); heights.add(await words());
  say(heights.size === 1, `${at}: inside, the words stand still`, [...heights].join(' | '));
  /* the box lifted by an iPhone's keyboard: the name stays over it, the part whole over the name */
  const keys = (high) => page.evaluate((px) => { Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => innerHeight - px }); if (px) document.getElementById('draft').focus(); else document.activeElement.blur(); visualViewport.dispatchEvent(new Event('resize')); }, high).then(() => page.waitForTimeout(1500));
  await keys(336);
  const box = await page.evaluate(() => [document.querySelector('.brainOne header').getBoundingClientRect().bottom, document.querySelector('.dock').getBoundingClientRect().top]); say(box[0] < box[1] && box[1] < height - 400, `${at}: the name stands over the box with the keyboard up`, box.join());
  await whole(5, 'with the keyboard up'); if (SHOTS) await page.screenshot({ path: `${SHOTS}/${width}${phone ? 'p' : ''}-keyboard.png` });
  await keys(0);
  /* past the first part: the whole mind again */
  await page.evaluate('brainGo({ sel: 0, note: null }); insideFly(0)'); await still(); await swipe(180); await still(); await page.waitForTimeout(900); /* the picture settles after the turn, the list stands higher since v863 */
  const home = await page.evaluate(() => [view.brain.sel, Math.abs(turnGap(inside.view.turn, inside.sense.raw ? insideWay() : 0)), Math.abs(inside.lift), Math.abs(inside.zoom - 1)]); say(home[0] === null && home[1] < 0.03 && home[2] < 3 && home[3] < 0.02, `${at}: past the first part you are back at the first view`, home.join());
  await context.close();
};
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  await Promise.all([{ width: 430, height: 932, phone: true }, { width: 393, height: 852, phone: false }].map((one) => run(browser, one).catch((error) => say(false, `stopped: ${error.message.slice(0, 200)}`))));
  await browser.close();
  console.log(fails ? `Whole check: ${fails} things are wrong.` : 'Whole check passed: swiping through the mind shows every part whole, and the words stand still.');
  process.exit(fails ? 1 : 0);
})();

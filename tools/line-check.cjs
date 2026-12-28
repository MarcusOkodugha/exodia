// The box and what you look at stand on one line on the computer (Marcus, 28 Dec: "I told you to center the head, and you didn't center the
// prompt box"): the head in Mind, outside and under the timeline, your body over the timeline in the log, the globe on the map, a note you read,
// and on a page the page itself. The head is measured where it is drawn, by the line it turns around, while it turns; every window width by itself.
//   THREE_DIR=… sh tools/with-server.sh node tools/line-check.cjs      SIZES=1440x900 one window   SHOTS=<folder> keeps the pictures
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR || '/tmp/exodia-tools/node_modules/three', { BASE, SHOTS } = process.env;
if (!fs.existsSync(THREE)) { console.log('FAIL Line check: no three.js in THREE_DIR'); process.exit(1); }
const SIZES = (process.env.SIZES || '1024x768,1280x720,1440x900,1728x1000,1920x1080').split(',').map((one) => one.split('x').map(Number));
const T0 = Date.parse('2026-12-28T09:36:00Z'), iso = (back) => new Date(T0 - back * 86400000).toISOString().slice(0, 10);
const LOG = JSON.stringify({ version: 1, deviceId: 'line', name: 'Alex', started: true, bests: {}, log: [], sessions: Array.from({ length: 30 }, (_, at) => ({ date: iso(1 + at * 2), exercises: [{ name: 'Bench Press', sets: [{ kg: String(100 - at), reps: '5' }] }] })), body: { kg: 84, cm: 182, sex: 'male', birth: 1992 } });
let bad = 0; const hold = (name, ok, more) => { if (!ok) bad += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `: ${JSON.stringify(more)}`}`); };
const run = async (browser, [wide, tall]) => {
  const context = await browser.newContext({ viewport: { width: wide, height: tall }, serviceWorkers: 'block', timezoneId: 'Europe/Stockholm', reducedMotion: 'reduce' }), page = await context.newPage(), see = (what, more) => page.evaluate(what, more);
  page.on('pageerror', (error) => hold(`${wide}: no errors`, false, error.message)); await page.clock.setFixedTime(new Date(T0));
  await context.addInitScript((log) => { localStorage.setItem('exodia.v1', log); for (const [key, value] of [['highlightsSeen', 'x'], ['bodyAsked', '1'], ['guideSeen', '1']]) localStorage.setItem(`exodia.${key}`, value); }, LOG);
  await context.route((url) => !url.href.startsWith(BASE), (route) => { const url = route.request().url(); return url.includes('three@0.170.0/') ? route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, url.split('three@0.170.0/')[1])) }) : route.abort(); });
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : /letter/.test(route.request().url()) ? { letters: [] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  await page.goto(`${BASE}/#/`); await page.waitForFunction('window.__exodiaBooted && view.isAdmin && notesOn() && doorsOn() && body3d?.brainState?.().ready', null, { timeout: 60000 });
  await see(() => { openNotes(); notes = [0, 1, 2].map((i) => wholeNote({ id: `m${i}`, text: `Idea number ${i} for the shed`, place: 'work', at: Date.now() - i * DAY, moved: true })); saveNotes(); beadsNow(); render(); });
  const box = () => see(() => { const { left, right } = document.querySelector('.dock .prompt').getBoundingClientRect(); return [left, right, (left + right) / 2]; });
  const mid = (what) => see((one) => { const { left, right } = [...document.querySelectorAll(one)].find((it) => it.getClientRects().length).getBoundingClientRect(); return (left + right) / 2; }, what);
  /* the line it turns around, on the screen, at four turns: what a point there is drawn at, read from the picture's own camera */
  const axis = () => see(async () => { const at = []; for (let turn = 0; turn < 4; turn++) { body3d.steer(turn * 1.6); let was = null, now = body3d.brainState().angle; for (let n = 0; n < 60 && (was === null || Math.abs(now - was) > 0.0005 || Math.abs(now - turn * 1.6) > 0.01); n++) { await new Promise((done) => setTimeout(done, 60)); was = now; now = body3d.brainState().angle; } at.push(body3d.lineAt()); } return at; });
  const still = () => page.waitForFunction(() => { const now = body3d.lineAt(), was = window.lineWas; window.lineWas = now; return was !== undefined && Math.abs(now - was) < 0.02 && !veilBusy; }, null, { polling: 250, timeout: 20000 }).then(() => {}, () => {});
  const line = async (name, all) => { const [left, right, x] = await box(), off = all.map((one) => +(one - x).toFixed(2)); hold(`${wide} ${name}: on one line`, off.every((one) => Math.abs(one) <= 0.51), { box: x, off }); if (SHOTS) await page.screenshot({ path: `${SHOTS}/${wide}-${name.replace(/ /g, '-')}.png` }); return [left, right]; };
  await line('home', [await mid('.center .page')]);
  await see(() => timeOpen(todayIso())); await still(); await line('body over the timeline', [...await axis(), await mid('.timeLine')]);
  await see(() => timeClose()); await page.waitForFunction(() => !document.querySelector('.body3dOver.on') && !document.documentElement.classList.contains('timeDock'), null, { timeout: 9000 }); await page.waitForTimeout(150); await line('home again', [await mid('.center .page')]);
  await see(() => mindGo({ sel: null, note: null })); await page.waitForFunction('view.brain && !veilBusy'); await still();
  const [, right] = await line('mind', await axis()), list = await see(() => document.querySelector('.b3dList.brainList').getBoundingClientRect().left); hold(`${wide} mind: the box is clear of the list`, right <= list, [right, list]);
  await see(() => brainGo({ sel: 0, note: 'm1' })); await page.waitForTimeout(300); await line('a note you read', [await mid('.brainRead')]); await see(() => brainGo({ sel: null, note: null }));
  await see(() => timeOpen(todayIso())); await still(); await line('mind over the timeline', [...await axis(), await mid('.timeLine')]); await see(() => timeClose()); await still();
  await see(() => brainClose()); await page.waitForFunction('!view.brain && !veilBusy');
  await see(() => doorGo('earth')); await page.waitForFunction('typeof earth !== "undefined" && earth && earth.centre && !veilBusy', null, { timeout: 15000 }); await page.waitForTimeout(400); await line('map', [await see(() => earth.centre[0]), await mid('.timeLine')]);
  await context.close();
};
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const queue = [...SIZES]; await Promise.all([0, 1].map(async () => { while (queue.length) { const size = queue.shift(); await run(browser, size).catch((error) => hold(`${size[0]}: went all the way`, false, error.message.split('\n')[0])); } }));
  await browser.close(); console.log(bad ? `${bad} wrong` : 'Line check passed: the box stands right under the head, the day and the globe'); process.exit(bad ? 1 : 0);
})();

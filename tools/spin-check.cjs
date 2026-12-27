// The brain and the whole body in the mind turn all the way round with Exodia's own slow turn, never to and fro (Marcus, 27 Dec: "side to side,
// I don't like it. Just make it spin"). Let go carefully, a picked part, muscle or note: it stands still; a flick: it turns on.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/spin-check.cjs      SHOTS=<folder> only keeps pictures: painted without a graphics chip the clock is too slow to judge
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
let fails = 0;
const say = (ok, what, more = '') => { if (SHOTS) return; if (!ok) fails++; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, more); };
const LOG = JSON.stringify({ version: 1, deviceId: 'spin-check', name: 'Spin test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }, { name: 'Squat', sets: [{ kg: '140', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
const one = async (browser, wide, what) => { /* brain and body side by side, each its own page */
  const phone = wide === 393, context = await browser.newContext({ viewport: { width: wide, height: phone ? 852 : 900 }, hasTouch: phone, isMobile: phone, serviceWorkers: 'block' }), page = await context.newPage(), ev = (what, arg) => page.evaluate(what, arg);
  page.on('pageerror', (error) => say(false, `error: ${error.message}`));
  await context.addInitScript(([data, paint]) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); if (!paint) for (const name of ['drawElements', 'drawArrays']) WebGL2RenderingContext.prototype[name] = () => {}; /* about time, not looks */ }, [LOG, Boolean(SHOTS)]);
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  if (THREE) await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  await page.goto(`${process.env.BASE}/#/`);
  await page.waitForFunction("window.__exodiaBooted && notesOn() && brainOn() && typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 60000 });
  await ev(() => { openNotes(); notes = [wholeNote({ id: 'a', place: 'ideas', text: 'A table of old doors', at: Date.now(), moved: true }), wholeNote({ id: 'b', place: 'todo', text: 'Fix the lamp', at: Date.now(), moved: true })]; saveNotes(); beadsNow(); render(); });
  /* the angle over some seconds: how far it went, and whether it ever turned back */
  const watch = (ms) => ev((ms) => new Promise((done) => { const from = performance.now(), all = []; const next = () => { all.push(body3d.brainState().angle); if (performance.now() - from < ms) requestAnimationFrame(next); else { let back = 0; for (let i = 1; i < all.length; i++) back = Math.max(back, all[0] < all.at(-1) ? all[i - 1] - all[i] : all[i] - all[i - 1]); done({ went: Number((all.at(-1) - all[0]).toFixed(3)), back: Number(back.toFixed(4)) }); } }; next(); }), ms);
  const turns = async (name, ms = 2500) => { await page.waitForTimeout(1800); const at = await watch(ms); say(Math.abs(at.went) > 0.25 && at.back < 0.002, `${wide}: ${name}: it turns, one way`, at); };
  const stands = async (name) => { await page.waitForTimeout(1800); const at = await watch(1200); say(Math.abs(at.went) < 0.01, `${wide}: ${name}: it stands still`, at); };
  const swipe = (hold) => ev((hold) => new Promise((done) => { const canvas = document.querySelector('.body3dOver canvas'), y = innerHeight * 0.25, x = innerWidth * 0.35; let i = 0;
    const send = (type, px) => canvas.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, isPrimary: true, clientX: px, clientY: y })); send('pointerdown', x);
    const next = () => { if (i < 9) { send('pointermove', x + ++i * 12); setTimeout(next, 8); } else if (hold) setTimeout(() => { send('pointerup', x + i * 12); done(); }, 250); else { send('pointermove', x + 10 * 12); send('pointerup', x + 10 * 12); done(); } }; next(); }), hold);
  const shot = async (name) => { if (SHOTS) for (let i = 0; i < 4; i++) { await page.screenshot({ path: `${SHOTS}/${name}-${wide}-${i}.png` }); await page.waitForTimeout(4000); } };
  await ev('brainOpen()'); await page.waitForFunction('view.brain && !veilBusy', null, { timeout: 30000 });
  if (what === 'brain') {
  await turns('the brain', 5000); await shot('brain');
  await ev('brainGo({ sel: 4, note: null })'); await stands('a part picked');
  await ev('brainGo({ sel: null, note: null })'); await turns('the part let go');
  await ev("body3d.brainAt('b', true)"); await stands('going through the notes, at a note');
  await ev('brainCentre()'); await turns('back to the first view');
  await swipe(true); await stands('the brain let go carefully'); await ev('brainShow()'); await stands('then a redraw');
  await swipe(false); await turns('the brain, a flick');
  } else {
  await ev('brainBody()'); await turns('the whole body', 5000); await shot('body');
  await ev("pickMuscle('brain')"); await turns('the whole body with CNS'); await ev("pickMuscle('brain')");
  await ev("pickMuscle('chest')"); await stands('a muscle picked'); await ev('pickMuscle(null)'); await turns('the muscle let go');
  await swipe(true); await stands('the whole body let go carefully'); await ev("pickMuscle('chest')"); await page.waitForTimeout(500); await ev('pickMuscle(null)'); await stands('then a muscle picked and let go');
  await swipe(false); await turns('the whole body, a flick');
  }
  await context.close();
};
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  await Promise.all((process.env.WIDE ? [Number(process.env.WIDE)] : [393, 1440]).flatMap((wide) => ['brain', 'body'].map((what) => one(browser, wide, what).catch((error) => say(false, `${wide}: ${error.message.split('\n')[0]}`)))));
  await browser.close();
  console.log(fails ? `${fails} wrong` : 'The turn in the mind: fine'); process.exit(fails ? 1 : 0);
})();

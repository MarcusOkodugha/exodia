// The smoke comes once on the way into Mind (Marcus, 27 Dec: "I think one is enough"): over the page, then Mind comes up without a second.
// The smoke into Mind and out again is really drawn: not only switched on, its ink is seen over the page, from every page Mind
// opens from. And it comes back by itself after the computer took the graphics away (Marcus, 27 Dec: "Where is the doom smoke").
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/smoke-check.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Smoke check: set THREE_DIR to a local three@0.170.0.'); process.exit(1); }
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : more); };
const LOG = JSON.stringify({ version: 1, deviceId: 'smoke-check', name: 'Smoke test', started: true, bests: {}, log: [], sessions: [{ date: new Date(Date.now() - 864e5).toISOString().slice(0, 10), exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
/* only here: how uneven the sheet is during each movement, read from the drawing itself (0: blank or one flat dark), and a way to lose its graphics */
const SPY = `;{ const was = draw; draw = (...all) => { was(...all); if (!go) return; const t = (performance.now() - go.from) / go.ms; if (t > 0.97) return;
  const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, dots = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, dots); let most = 0, least = 255; for (let i = 3; i < dots.length; i += 4) { if (dots[i] > most) most = dots[i]; if (dots[i] < least) least = dots[i]; }
  new BroadcastChannel('spy').postMessage({ way: go.way, t: Math.round(t * 100) / 100, uneven: most - least }); };
  new BroadcastChannel('lose').onmessage = () => gl.getExtension('WEBGL_lose_context').loseContext(); }`;
const run = async (desk) => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: desk ? { width: 1440, height: 900 } : { width: 393, height: 700 }, hasTouch: !desk, isMobile: !desk, reducedMotion: 'no-preference', serviceWorkers: 'block' }), page = await context.newPage(), errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await context.addInitScript((data) => { if (!localStorage.getItem('exodia.v1')) { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); } window.inks = []; new BroadcastChannel('spy').onmessage = ({ data: ink }) => window.inks.push(ink); }, LOG);
  await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  await context.route('**/smoke.js', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(__dirname, '../public/smoke.js'), 'utf8').replace('const draw =', 'let draw =') + SPY }));
  await context.route('**/api/**', (route) => { const url = route.request().url(); route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d'] } : /letter/.test(url) ? { letters: [] } : { admin: true, cursor: 1, sessions: [], meta: null }) }); });
  await page.goto(`${process.env.BASE}/#/`);
  const ev = (what, arg) => page.evaluate(what, arg), until = (what, ms = 20000) => page.waitForFunction(what, null, { timeout: ms }).then(() => true, () => false), who = desk ? 'computer' : 'phone';
  await until("window.__exodiaBooted && brainOn() && typeof body3d !== 'undefined' && body3d?.brainState?.().ready", 60000);
  await ev(() => { window.lifts = []; const veil = document.querySelector('.brainVeil'); new MutationObserver(() => { if (veil.classList.contains('lift')) lifts.push(getComputedStyle(veil.querySelector('canvas')).opacity !== '0'); }).observe(veil, { attributes: true, attributeFilter: ['class'] }); });
  say(await until('Boolean(smoke)'), `${who}: the smoke is ready before you go in`);
  const trip = async (what, enter) => {
    for (const [way, act] of [['in', enter], ['out', () => ev(() => brainClose())]]) {
      await ev(() => { inks.length = 0; lifts.length = 0; }); await act(); const there = await until(way === 'in' ? 'view.brain && !veilBusy' : '!view.brain && !veilBusy'); await page.waitForTimeout(250);
      const [inks, lifts] = await ev(() => [inks, lifts]), seen = (which) => inks.some((ink) => ink.way === which && ink.uneven > 90);
      say(there && seen('close') && lifts.length === 1 && (way === 'in' ? !lifts[0] : lifts[0] && seen('lift')), `${who}, ${what}, ${way}: the smoke is drawn, ${way === 'in' ? 'once' : 'closing and opening'}`, JSON.stringify([there, lifts, inks]));
    }
  };
  await trip('the Mind card', () => ev(() => document.querySelector('.brainCard').click()));
  await ev(() => { location.hash = '#/trends'; }); await until("view.route === 'trends'"); await page.waitForTimeout(400);
  await trip('from Trends', () => ev(() => mindGo()));
  await ev(() => { window.before = smoke; new BroadcastChannel('lose').postMessage(1); });
  say(await until('smoke && smoke !== before'), `${who}: the graphics taken away, the smoke comes back by itself`);
  if (await ev(() => Boolean(smoke))) await trip('after that', () => ev(() => mindGo()));
  say(!errors.length, `${who}: no errors`, errors.slice(0, 3).join(' | '));
  await browser.close();
};
Promise.all([run(true), run(false)]).then(() => { console.log(fails ? `${fails} wrong` : 'The smoke is drawn on every way into Mind and out'); process.exit(fails ? 1 : 0); }, (error) => { console.log('FAIL', error.message); process.exit(1); });

// iPhones take the graphics away from a page now and then and mostly give them back. On 23 Dec that left the brain solid white, or a
// dark top over a white page with no way out. This takes them away while the 3D body gets ready, in the brain, on the Earth and
// for good, and looks each time: is the page whole, does the bar on top fit, is there a way out? About a minute.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/graphics-check.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Graphics check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails++; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, more); };
const LOG = JSON.stringify({ version: 1, deviceId: 'graphics-check', name: 'Graphics test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
const open = async (browser, first) => {
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), page = await context.newPage();
  page.on('pageerror', (error) => say(false, `error: ${error.message}`));
  await context.addInitScript(([data, once]) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); window.takeNow = once; }, [LOG, first]);
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  /* Taken in the very moment everything is drawn once, before anyone taps. */
  await context.route('**/body3d.js*', async (route) => { const got = await route.fetch(), text = await got.text(), put = text.replace('renderer.render(what, eye)', "(window.takeNow && (window.takeNow = false, window.taken = true, ((gone) => { gone.loseContext(); setTimeout(() => gone.restoreContext(), 600); })(gl.getExtension('WEBGL_lose_context'))), renderer.render(what, eye))"); say(put !== text, 'the place to take them is found'); await route.fulfill({ response: got, body: put }); });
  await page.goto(`${process.env.BASE}/#/`);
  const ready = () => page.waitForFunction("typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 40000 }), calm = async () => { await page.waitForTimeout(200); await page.waitForFunction('!veilBusy', null, { timeout: 30000 }); await page.waitForTimeout(700); };
  await ready(); await page.waitForTimeout(900);
  const take = (back) => page.evaluate((ms) => { const gone = body3d.debug.state().canvas.getContext('webgl2').getExtension('WEBGL_lose_context'); gone.loseContext(); if (ms) setTimeout(() => gone.restoreContext(), ms); }, back);
  const whole = async (what, place) => {
    const now = await page.evaluate(() => { const seen = (one) => { const at = one?.getBoundingClientRect(); return Boolean(at?.width) && one.contains(document.elementFromPoint(at.x + at.width / 2, at.y + at.height / 2)); }, tone = (name) => { const probe = document.createElement('i'); probe.style.color = `var(${name})`; document.body.append(probe); const said = getComputedStyle(probe).color; probe.remove(); return said; }, strip = getComputedStyle(document.querySelector('.barStrip')).backgroundColor;
      return { place: earth ? 'earth' : view.brain ? 'brain' : 'home', dark: document.documentElement.classList.contains('brainDark'), bar: strip === tone('--room') ? 'dark' : strip === tone('--bg') ? 'light' : strip, out: seen(document.querySelector('.earthClose')) || seen(document.querySelector('.body3dOver.on .body3dClose')), over: Boolean(document.querySelector('.body3dOver.on')) }; });
    const dark = place !== 'home';
    say(now.place === place && now.dark === dark && now.bar === (dark ? 'dark' : 'light') && now.out === dark && (dark || !now.over), what, JSON.stringify(now));
  };
  return { page, ready, calm, take, whole };
};
/* How much of the figure is plain white: the brain is dust, so hardly anything. */
const white = (page) => page.evaluate(() => { const { canvas, angle } = body3d.debug.state(), copy = document.createElement('canvas'); copy.width = canvas.width; copy.height = canvas.height; const pen = copy.getContext('2d'); body3d.debug.setAngle(angle); pen.drawImage(canvas, 0, 0); const { data } = pen.getImageData(0, 0, copy.width, copy.height); let all = 0, lit = 0; for (let i = 0; i < data.length; i += 4) { if (data[i] + data[i + 1] + data[i + 2] > 90) lit++; if (Math.min(data[i], data[i + 1], data[i + 2]) > 245) all++; } return all / Math.max(1, lit); });
const PARTS = [
  async (browser) => { const { page, calm, whole } = await open(browser, true); say(await page.evaluate('window.taken'), 'taken while it got ready'); await page.evaluate('brainOpen()'); await calm(); const share = await white(page); say(share < 0.25, 'the brain is dust, not one white shape', share.toFixed(2)); await whole('in the brain', 'brain'); await page.evaluate('brainClose()'); await calm(); await whole('out again', 'home'); },
  async (browser) => { const { page, calm, take, whole, ready } = await open(browser, false); await page.evaluate('brainOpen()'); await calm(); await take(700); await page.waitForTimeout(1500); await whole('gone for a moment in the brain', 'brain'); await take(0); await page.waitForTimeout(3300); await calm(); await ready(); await whole('gone for good in the brain: a new one, where you were', 'brain'); await page.evaluate('brainClose()'); await calm(); await whole('out again', 'home'); },
  async (browser) => { const { page, calm, take, whole, ready } = await open(browser, false); await page.evaluate("doorGo('earth')"); await calm(); await take(0); await page.waitForTimeout(3300); await whole('gone for good under the Earth', 'earth'); await page.evaluate('earthClose()'); await calm(); await whole('back on Home', 'home'); await ready(); await page.evaluate('brainOpen()'); await calm(); await whole('and the brain opens', 'brain'); },
];
(async () => {
  const CHROME = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] };
  const run = async (part) => { const own = await chromium.launch(CHROME); await part(own).catch((error) => say(false, `stopped: ${error.message.slice(0, 200)}`)); await own.close(); };
  await Promise.all([PARTS[0], PARTS[2]].map(run)); await run(PARTS[1]); /* alone: building a new body beside two others takes a computer without graphics longer than the dark waits */
  console.log(fails ? `Graphics check: ${fails} things are broken when the graphics go.` : 'Graphics check passed: the 3D body and the brain survive losing the graphics, always with a way out.');
  process.exit(fails ? 1 : 0);
})();

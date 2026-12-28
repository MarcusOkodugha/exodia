// The body and the brain are never drawn less sharp, not while they open or turn and not on a phone that lags (Marcus, 28 Dec: "Dont draw less
// sharp"), and nothing of the figure is cut off or pulled out to the edges of the screen (his two pictures from the iPhone, the same day: a smaller
// picture for a moving figure was narrower than what was drawn in it). Reads the real picture, at an iPhone 15 Pro Max's size and sharpness, on a
// phone that remembers every step down older versions made.   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/smear-check.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Smear check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
/* QUICK=1, in the quick checks by day: the same at a smaller size, so it is ready in half a minute */
const SIZE = process.env.QUICK ? { width: 260, height: 564 } : { width: 430, height: 932 };
let fails = 0;
const run = async (browser, dark, was) => {
  const who = `${dark ? 'dark' : 'light'}, stepped down to ${was.join(' and ')} before`, say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${who}: ${what}`, ok ? '' : JSON.stringify(more)); };
  const context = await browser.newContext({ viewport: SIZE, deviceScaleFactor: 3, hasTouch: true, isMobile: true, colorScheme: dark ? 'dark' : 'light', serviceWorkers: 'block' }), page = await context.newPage();
  await context.addInitScript(([steps]) => { localStorage.setItem('exodia.movePr', steps[0]); localStorage.setItem('exodia.spinPr', steps[1]); localStorage.setItem('exodia.brainPr', '1.5'); localStorage.setItem('exodia.bodyAsked', '1'); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.v1', JSON.stringify({ version: 1, deviceId: 'smear', name: 'Smear', started: true, bests: {}, log: [], body: { kg: 84, cm: 182, sex: 'male', birth: 1992 }, sessions: [{ date: '2026-12-01', exercises: [['Bench Press', 100], ['Squat', 140], ['Deadlift', 180], ['Barbell Row', 80]].map(([name, kg]) => ({ name, sets: [{ kg: String(kg), reps: '5' }] })) }] })); }, [was.map(String)]);
  await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['body3d'] } : { admin: false, cursor: 1, sessions: [], meta: null }) }));
  await page.goto(`${process.env.BASE}/#/trends`);
  await page.waitForFunction("typeof body3d !== 'undefined' && body3d?.debug?.state().W > 0", null, { timeout: 60000 }); await page.waitForFunction('!("low" in body3d.debug.state()) || body3d.debug.state().low', null, { timeout: 20000 }); /* the smaller picture older versions got ready at a quiet moment */
  await page.evaluate(() => { body3d.expand(0); view.body3dOpen = true; render(); }); await page.waitForFunction('body3d.debug.state().inOver', null, { timeout: 15000 });
  /* every picture for a while: how sharp. Then the screen itself: a figure seen whole never reaches its edges */
  const watch = async (ms, late = 0) => {
    const seen = await page.evaluate(([time, wait]) => new Promise((done) => {
      const from = performance.now(), out = { least: 9, pictures: 0 };
      const next = () => { if (wait) { const until = performance.now() + wait; while (performance.now() < until); } const { pr, W, canvas } = body3d.debug.state(); out.least = Math.min(out.least, pr, canvas.width / W); out.pictures += 1; if (performance.now() - from < time) requestAnimationFrame(next); else done(out); }; requestAnimationFrame(next);
    }), [ms, late]);
    const shot = (await page.screenshot({ scale: 'css' })).toString('base64');
    const edge = await page.evaluate(async (data) => { const picture = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob()), { width: w, height: h } = picture, copy = new OffscreenCanvas(w, h), ink = copy.getContext('2d'); ink.drawImage(picture, 0, 0); const px = ink.getImageData(0, 0, w, h).data, at = (x, y) => px.slice((y * w + x) * 4, (y * w + x) * 4 + 3), plain = at(1, h - 2), odd = (x, y) => at(x, y).some((v, i) => Math.abs(v - plain[i]) > 12); let count = 0; for (let y = 1; y < h; y += 4) count += odd(w - 2, y) + odd(1, y); for (let x = 1; x < w; x += 4) count += odd(x, 1); return count; }, shot);
    return { ...seen, edge };
  };
  const held = (what, seen, most) => { say(seen.least === most, `${what}: as sharp as ever`, seen); say(!seen.edge, `${what}: nothing at the edges`, seen); };
  held('it opens and turns by itself', await watch(2000), 3); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `smear-${dark ? 'dark' : 'light'}-${was.join('-')}.png`) });
  await page.evaluate(() => body3d.throwSpin(0.12)); held('a flick', await watch(1200), 3);
  await page.evaluate(() => body3d.throwSpin(0.02)); held('a slow turn after it', await watch(1500), 3);
  await page.evaluate(() => body3d.throwSpin(0.12)); held('a phone that lags', await watch(2000, 40), 3);
  await page.setViewportSize({ ...SIZE, height: SIZE.height - 52 }); held('its room grows and shrinks', await watch(1000), 3);
  await context.close();
};
(async () => { const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }); const all = [[true, [1.25, 2]]]; await Promise.all(all.map((one) => run(browser, ...one))); await browser.close(); console.log(fails ? `${fails} went wrong` : 'As sharp as ever, nothing cut or smeared'); process.exit(fails ? 1 : 0); })().catch((error) => { console.error(error); process.exit(1); });

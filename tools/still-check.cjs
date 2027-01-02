// The 3D body's quick way to draw solid muscles (stillMats in body3d.js; 26 Dec: "spinning is lagging on my 15 pro max, fix without
// ever making quality worse") must look exactly like the long way: both are drawn at the same angle at the same moment and every pixel
// is compared. One body in Strength and Recovery, a picked muscle, CNS, light and dark, a row of five, a woman, full screen.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/still-check.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Still check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
const sessions = Array.from({ length: 12 }, (_, i) => ({ date: new Date(Date.now() - (i * 2 + 1) * 86400000).toISOString().slice(0, 10), exercises: [['Bench Press', 100], ['Squat', 140], ['Deadlift', 180]].map(([name, kg]) => ({ name, sets: [{ kg: String(kg), reps: '5' }] })) }));
const state = JSON.stringify({ version: 1, deviceId: 'still-check', name: 'Test', started: true, sessions, bests: {}, log: [], body: { kg: 90, sex: 'male', cm: 185, age: 30 } });
const ROW = `const g = ['chest', 'quads', 'biceps', 'lats', 'abs', 'calves', 'traps'], one = (i) => ({ id: 'p' + i, name: 'P' + i, sex: i % 2 ? 'female' : 'male', heightCm: 170 + i * 4, muscles: Object.fromEntries(g.map((k, n) => [k, { color: n % 2 ? '#C96442' : '#7CA3DD', level: 1 + (n + i) % 5 }])), picks: g.slice(i, i + 3) });`;
const VIEWS = [
  ['strength', ''], ['recovery', "view.muscleMode = 'recovery'; render(); "], ['a picked muscle', "view.muscleMode = 'strength'; render(); pickMuscle('chest'); "], ['CNS', "pickMuscle('brain'); "],
  ['a man', `pickMuscle(null); await wait(600); ${ROW} body3d.setPeople([one(0)]); body3d.setMode({ pick: true, spin: true });`], ['a woman', `${ROW} body3d.setPeople([one(1)]);`],
  ['full screen', 'body3d.expand(0); await wait(1200);'],
  ['a row of five', `body3d.collapse(); while (body3d.debug.state().inOver) await wait(100); ${ROW} body3d.setPeople([0, 1, 2, 3, 4].map(one)); body3d.setMode({ pick: true, spin: true });`],
  ['one again after the row', `${ROW} body3d.setPeople([one(0)]);`],
  /* a muscle on its way up two levels, in the Wrapped (Marcus, 2 Jan 2027: it lagged on his Mac): the others are drawn the quick way meanwhile */
  ...[['calves', 1.2, 'a calf that drains'], ['calves', 6.5, 'its level on the way'], ['calves', 15, 'the last level over it'], ['chest', 15, 'a chest'], ['abs', 27, 'the light on the abs']].map(([key, at, name]) => [name, `${ROW} body3d.setPeople([one(0)]); body3d.setMode({ pick: true, spin: true }); await wait(400); body3d.levelUp(0, '${key}', '#C96442', 4, 0, 8, [{ color: '#A98CC4', level: 3, fin: 0 }], 1000); await wait(${at} * 1000);`])
];
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), fails = []; let seen = 0;
  await Promise.all([false, true].map(async (night) => {
    const context = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), page = await context.newPage(), where = night ? 'dark' : 'light';
    page.on('pageerror', (error) => fails.push(`${where}: error: ${error.message}`));
    await context.addInitScript((saved) => { localStorage.setItem('exodia.v1', saved); localStorage.setItem('exodia.highlightsSeen', 'x'); }, state);
    await context.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ admin: true, cursor: 1, sessions: [], meta: null }) }));
    await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, r.request().url().split('three@0.170.0/')[1])) }));
    await page.goto(`${process.env.BASE}/#/trends`); await page.waitForSelector('.body3dSlot canvas', { state: 'attached', timeout: 60000 });
    if (night) await page.evaluate(() => { view.night = true; nightNow(); render(); });
    await page.waitForFunction('body3d.brainState().ready && body3d.debug.still()', null, { timeout: 90000 }).catch(() => fails.push(`${where}: the quick way never got ready`));
    await page.evaluate(() => document.querySelector('.body3dSlot').scrollIntoView({ block: 'center' }));
    for (const [name, act] of VIEWS) {
      const got = await page.evaluate(async (go) => {
        const wait = (ms) => new Promise((done) => setTimeout(done, ms)); await eval(`(async () => { ${go} })()`);
        const { canvas } = body3d.debug.state(), gl = canvas.getContext('webgl2'), size = canvas.width * canvas.height * 4, was = WebGL2RenderingContext.prototype.drawElements, clock = performance.now;
        const out = { other: 0, drawn: 0, less: true }, count = (on) => { let corners = 0; body3d.debug.still(on); WebGL2RenderingContext.prototype.drawElements = (mode, many) => { corners += many; }; try { body3d.debug.setAngle(0.5); } finally { WebGL2RenderingContext.prototype.drawElements = was; } return corners; };
        for (let i = 0, calm = 0; i < 40 && calm < 3; i++) { await wait(250); calm = count(true) < count(false) ? calm + 1 : 0; } /* until every fade has ended */
        for (const angle of [0.5, 2.1, 4]) { const still = clock.call(performance), pictures = [false, true].map((on) => { const pixels = new Uint8Array(size); let corners = 0; body3d.debug.still(on);
          performance.now = () => still; /* what glitters stands still */ WebGL2RenderingContext.prototype.drawElements = function (...a) { corners += a[1]; return was.apply(this, a); };
          try { body3d.debug.setAngle(angle); gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels); } finally { delete performance.now; WebGL2RenderingContext.prototype.drawElements = was; } return { pixels, corners }; });
          const [long, quick] = pictures; if (!(quick.corners < long.corners)) out.less = false;
          for (let i = 0; i < size; i++) { if (long.pixels[i]) out.drawn++; if (long.pixels[i] !== quick.pixels[i]) out.other++; } }
        return out; }, act);
      seen++; if (process.env.SAY) console.log(where, name, JSON.stringify(got));
      if (got.other) fails.push(`${where}, ${name}: ${got.other} values look different`); if (got.drawn < 1000) fails.push(`${where}, ${name}: nothing was drawn`); if (!got.less) fails.push(`${where}, ${name}: the quick way was not used`);
    }
    await context.close();
  }));
  await browser.close();
  if (fails.length) { console.log(`Still check failed:\n  FAIL ${fails.join('\n  FAIL ')}`); process.exit(1); }
  console.log(`Still check passed: ${seen} views drawn the quick way, the same to the pixel.`);
})().catch((error) => { console.log(`Still check failed: ${error.message}`); process.exit(1); });

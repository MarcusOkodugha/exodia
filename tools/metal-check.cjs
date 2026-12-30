// Elite is metal from the first frame to the last (Marcus, 27 Dec: "never this yellow weird looking color for a second, like it goes
// straight to titanium"). The clock is stopped and walked through everything that animates a body: opening, a tap and back, a build,
// a sweep, a level-up, colours gliding in and out, dust. In no frame may more than a sliver of the body be Elite's colour without its shine.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/metal-check.cjs     (SHOTS=<folder> keeps the frames)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, MOST = 3; /* % of the drawn body; v895 had 64 in a build and 93 when colours glided away */
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Metal check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
const state = JSON.stringify({ version: 1, deviceId: 'metal-check', name: 'Test', started: true, sessions: [{ date: new Date(Date.now() - 86400000).toISOString().slice(0, 10), exercises: [{ name: 'Bench Press', sets: [{ kg: '100', reps: '5' }] }] }], bests: {}, log: [], body: { kg: 90, sex: 'male', cm: 185, age: 30 } });
const GROUPS = "[['calves'], ['quads', 'hamstrings', 'adductors'], ['glutes', 'abs', 'lowerBack'], ['chest', 'upperBack', 'shoulders', 'traps', 'rearDelts', 'biceps', 'triceps', 'forearms']]";
/* what starts it, then the moments (ms) a picture is taken */
const MOVES = [
  ['at rest', 'body3d.setPeople(elite(true)); body3d.setMode({ pick: true, spin: true }); go(1500);', [0]],
  ['opening', 'body3d.setMode({ pick: false }); go(1500); body3d.setMode({ pick: true, spin: true });', [48, 96]],
  ['a tap', "body3d.setSelected('chest');", [64, 80]], ['the tap undone', 'body3d.setSelected(null);', [48, 64]],
  ['a build', `body3d.buildSeq([${GROUPS}], 2400, { ghost: true });`, [900, 900]],
  ['a sweep', "body3d.sweep(['feet'], 1600);", [900, 500]], ['the shine', 'body3d.shineAll();', [600]],
  ['a level-up', "body3d.setPeople(clay()); go(100); body3d.levelUp(0, 'quads', ELITE, 5.2, 2);", [1700, 500]],
  ['colours gliding in', 'body3d.setPeople(clay()); go(100); body3d.setPeople(elite(), { fade: 420 });', [150, 150]],
  ['colours gliding out', 'body3d.setPeople(clay(), { fade: 420 });', [120, 100]],
  ['to dust', 'body3d.setPeople(elite()); body3d.scatter(1000);', [300, 400]], ['from dust', 'body3d.gather(1000);', [650, 150]]
];
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), fails = []; let seen = 0;
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, serviceWorkers: 'block' }), page = await context.newPage();
  page.on('pageerror', (error) => fails.push(`error: ${error.message}`));
  page.on('console', (message) => { if (/shader|WebGLProgram/i.test(message.text()) && message.type() === 'error') fails.push(message.text().slice(0, 300)); });
  await context.addInitScript((saved) => { localStorage.setItem('exodia.v1', saved); localStorage.setItem('exodia.highlightsSeen', 'x'); }, state);
  await context.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ admin: true, cursor: 1, sessions: [], meta: null }) }));
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, r.request().url().split('three@0.170.0/')[1])) }));
  await page.goto(`${process.env.BASE}/#/trends`); await page.waitForSelector('.body3dSlot canvas', { state: 'attached', timeout: 60000 });
  await page.waitForFunction('body3d.debug.still()', null, { timeout: 90000 });
  await page.evaluate("document.querySelector('.body3dSlot').scrollIntoView({ block: 'center' })"); await page.waitForTimeout(300); /* out of sight a build rests, and Trends has more above the body since 28 Dec */
  await page.evaluate(() => {
    const keys = MUSCLES.map(([key]) => key), one = (color, fin, head) => [{ id: 'me', name: 'Test', heightCm: 185, kg: 90, sex: 'male', pickHas: true, ...(head ? { head: 'blue', headMark: 'crest' } : {}), muscles: Object.fromEntries(keys.map((key) => [key, { color, level: 5.2, fin }])) }];
    window.ELITE = '#E6D1A3'; window.elite = (head) => one(ELITE, 2, head); window.clay = () => one('#C96442', 0);
    let now = performance.now(); const waiting = []; performance.now = () => now; window.requestAnimationFrame = (step) => waiting.push(step);
    /* on the way to a moment nothing is really drawn (this machine draws a frame in a second): only the moment itself is */
    const GL = WebGL2RenderingContext.prototype, draws = ['drawElements', 'drawArrays'].map((name) => [name, GL[name]]);
    window.go = (ms) => { for (const [name] of draws) GL[name] = () => {}; try { for (let i = 0; i < ms / 16; i++) { now += 16; for (const step of waiting.splice(0)) step(now); } } finally { for (const [name, draw] of draws) GL[name] = draw; } };
    body3d.setPeople(elite(true));
  });
  await page.waitForTimeout(1500); /* the big build of the body is made in the background */
  for (const [name, start, times] of MOVES) { await page.evaluate(`${start} 0`); /* 0: not the promise, the clock stands still */
    for (const ms of times) {
      const { flat, dark, drawn, picture } = await page.evaluate(async ([wait, keep]) => { go(wait); await null;
        const { canvas } = body3d.debug.state(), gl = canvas.getContext('webgl2'), px = new Uint8Array(canvas.width * canvas.height * 4); body3d.debug.setAngle(0.3); gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, px); const picture = keep ? canvas.toDataURL() : '';
        let flat = 0, dark = 0, drawn = 0; for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 200) { drawn++; if (px[i] + px[i + 1] + px[i + 2] < 390) dark++; if (px[i] > 170 && px[i + 1] > 125 && px[i] - px[i + 2] > 45 && px[i] - px[i + 1] < 40 /* yellow: the clay light that runs over it is redder */) flat++; } return { flat, dark, drawn, picture }; }, [ms, Boolean(process.env.SHOTS)]);
      const share = 100 * flat / Math.max(1, drawn); seen++; if (process.env.SAY) console.log(name, ms, `${share.toFixed(1)}% of ${drawn}, dark ${(100 * dark / Math.max(1, drawn)).toFixed(1)}%`);
      if (process.env.SHOTS) fs.writeFileSync(path.join(process.env.SHOTS, `${String(seen).padStart(2, '0')}-${name.replace(/ /g, '-')}.png`), Buffer.from(picture.split(',')[1], 'base64'));
      if (share > MOST && flat > dark) /* metal always has its dark side: light with none is flat */ fails.push(`${name}: ${share.toFixed(0)}% of the body is Elite's colour without its shine`); if (drawn < 1000 && !/dust/.test(name)) fails.push(`${name}: nothing was drawn`);
    } await page.evaluate('go(3200)'); }
  await browser.close();
  if (fails.length) { console.log(`Metal check failed:\n  FAIL ${fails.join('\n  FAIL ')}`); process.exit(1); }
  console.log(`Metal check passed: ${seen} moments, Elite is metal in all of them.`);
})().catch((error) => { console.log(`Metal check failed: ${error.message}`); process.exit(1); });

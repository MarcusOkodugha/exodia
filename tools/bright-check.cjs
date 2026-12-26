// The brain is never duller than in the picture Marcus chose (26 Dec: "the brain looked 1,000 times more beautiful before"): its light, its
// colour, its strongest colours and its brightest dots, whole from four sides, with a part picked, and on Home on the light and the dark card.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/bright-check.cjs      SHOTS=<folder> keeps pictures
//   YES="his words, date" writes tools/bright-signed-off.json again: only when he asks for another look. STILLS=1 makes public/head-*.webp again.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { THREE_DIR: THREE, SHOTS, YES, STILLS } = process.env, FILE = path.join(__dirname, 'bright-signed-off.json');
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Bright check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
const LOG = JSON.stringify({ version: 1, deviceId: 'bright-check', name: 'Bright test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }, { name: 'Overhead Press', sets: [{ kg: '40', reps: '5' }] }, { name: 'Deadlift', sets: [{ kg: '150', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
const now = {}, wrong = [];
const run = async (browser, kind) => {
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: STILLS ? 3 : 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), page = await context.newPage();
  page.on('pageerror', (error) => wrong.push(`error: ${error.message}`));
  /* the clock can be stopped, so the light that runs through the dots is the same every time; the sharpness a slow machine ends at, from the start */
  await context.addInitScript(([data, dark]) => { localStorage.setItem('exodia.v1', data); if (dark) localStorage.setItem('exodia.cardNight', '1'); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.brainPr', '1.5'); const real = performance.now.bind(performance); window.stopped = null; performance.now = () => window.stopped ?? real(); }, [LOG, kind === 'dark']);
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  await page.goto(`${process.env.BASE}/#/`);
  await page.waitForFunction("typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 60000 });
  /* a note in every zone: an empty one is dim on purpose (34-guide.js) */
  await page.evaluate(() => { openNotes(); notes.splice(0, notes.length, ...BRAIN_PARTS.map((part, i) => ({ id: `bright${i}`, place: part.id, text: `Example ${i}`, date: '2026-01-05', time: '10:00', at: 1767600000000 - i }))); view.brainNotes = notes; saveBrainNotes(); beadsNow(); });
  await page.waitForTimeout(3500);
  const look = async (name, angle, home) => {
    const got = await page.evaluate(([at, card, dark]) => {
      window.stopped = 200000; body3d.debug.setAngle(at); const canvas = body3d.debug.state().canvas; let copy;
      if (card) copy = headCopy(canvas, document.querySelector('.brainCard .ideaFig'), dark ? 'dark' : 'light');
      else { copy = document.createElement('canvas'); copy.width = canvas.width; copy.height = Math.round(canvas.height * 0.32); const pen = copy.getContext('2d'); pen.fillStyle = '#000'; pen.fillRect(0, 0, copy.width, copy.height); pen.drawImage(canvas, 0, 0); }
      window.stopped = null; const { width: w, height: h } = copy, own = copy.getContext('2d').getImageData(0, 0, w, h).data, small = document.createElement('canvas'); small.width = 200; small.height = Math.round(200 * h / w);
      const pen = small.getContext('2d'); pen.imageSmoothingQuality = 'high'; if (card && !dark) { pen.fillStyle = '#fff'; pen.fillRect(0, 0, small.width, small.height); } pen.drawImage(copy, 0, 0, small.width, small.height); const dots = pen.getImageData(0, 0, small.width, small.height).data;
      let light = 0, colour = 0, strong = 0, bright = 0; const n = dots.length / 4;
      for (let i = 0; i < dots.length; i += 4) { const most = Math.max(dots[i], dots[i + 1], dots[i + 2]), c = most - Math.min(dots[i], dots[i + 1], dots[i + 2]); light += most; colour += c; if (c > 60) strong++; }
      for (let i = 0; i < own.length; i += 4) if (own[i + 3] > 200 && Math.max(own[i], own[i + 1], own[i + 2]) > 200) bright++;
      return { light: light / n, colour: colour / n, strong: 100 * strong / n, bright: 400 * bright / own.length, webp: card ? copy.toDataURL('image/webp', 0.92) : null, png: copy.toDataURL('image/png') };
    }, [angle, home, kind === 'dark']);
    if (SHOTS) fs.writeFileSync(path.join(SHOTS, `${name}.png`), Buffer.from(got.png.split(',')[1], 'base64'));
    if (STILLS && home) fs.writeFileSync(path.join(__dirname, `../public/head-${kind}.webp`), Buffer.from(got.webp.split(',')[1], 'base64'));
    now[name] = Object.fromEntries(['light', 'colour', 'strong', 'bright'].map((key) => [key, Math.round(got[key] * 100) / 100]));
  };
  await look(`home ${kind}`, 1.2, true);
  if (kind === 'dark' && !STILLS) {
    await page.evaluate('brainOpen()'); await page.waitForTimeout(300); await page.waitForFunction('!veilBusy', null, { timeout: 30000 }); await page.waitForTimeout(3000);
    for (const [name, angle] of [['right', 1.2], ['left', -1.2], ['front right', 0.55], ['front left', -0.55]]) await look(name, angle);
    for (const [name, part, angle] of [['Projects picked', 0, -0.55], ['Thoughts picked', 5, 2.6]]) { await page.evaluate((sel) => brainGo({ sel, note: null }), part); await page.waitForTimeout(2200); await look(name, angle); }
  }
  await context.close();
};
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  try { for (const kind of ['light', 'dark']) await run(browser, kind); } catch (error) { wrong.push(`stopped: ${error.message.slice(0, 200)}`); }
  await browser.close();
  if (process.env.SAY || YES) for (const [name, one] of Object.entries(now)) console.log(name.padEnd(16), JSON.stringify(one));
  if (STILLS) { console.log(wrong.join('\n') || 'Made public/head-light.webp and head-dark.webp.'); process.exit(wrong.length ? 1 : 0); }
  if (YES && !wrong.length) { fs.writeFileSync(FILE, `${JSON.stringify({ yes: YES, looks: now }, null, 1)}\n`); console.log('Signed.'); process.exit(0); }
  const { looks } = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  /* only duller is wrong; on the light card a darker picture is more brain, so there the colour counts */
  for (const [name, was] of Object.entries(looks)) for (const key of name === 'home light' ? ['colour', 'strong'] : ['light', 'colour', 'strong', 'bright']) if (!now[name] || now[name][key] < was[key] * 0.96 - 0.1) wrong.push(`${name}: ${key} was ${was[key]}, is ${now[name]?.[key]}`);
  console.log(wrong.length ? `Bright check: the brain looks duller than Marcus chose.\n${wrong.join('\n')}` : 'Bright check passed: the brain is as bright and colourful as Marcus chose.');
  process.exit(wrong.length ? 1 : 0);
})();

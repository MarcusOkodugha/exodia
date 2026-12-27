// Reading in Mind (Marcus, 27 Dec: "there's some kind of black behind the text ... it feels cheap and old", "you can really read the notes
// from in there", "you zoom into a zone and start to see more of the details"): nothing dark is laid behind the words in the brain, the
// dust itself goes quiet under them; a zone shows whole notes, Newest two lines of each; coming closer inside unfolds a name into its
// first lines and then the whole note with its picture, going back folds it, and a tap on it opens that note.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/air-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Air check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const LOG = JSON.stringify({ version: 1, deviceId: 'air-check', name: 'Air test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
const run = async (browser, desk) => {
  const say = (ok, what, more = '') => { if (!ok) fails += 1; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${desk ? 'computer' : 'phone'}, ${what}`, ok ? '' : JSON.stringify(more)?.slice(0, 500)); };
  const context = await browser.newContext({ viewport: desk ? { width: 1200, height: 800 } : { width: 430, height: 932 }, hasTouch: !desk, isMobile: !desk, serviceWorkers: 'block' }), page = await context.newPage();
  page.on('pageerror', (error) => say(false, `error: ${error.message}`));
  await context.addInitScript((data) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); for (const n of [2, 3]) localStorage.setItem(`exodia.insideHints${n}`, '3'); }, LOG);
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  const ev = (what, arg) => page.evaluate(what, arg), rest = (ms) => page.waitForTimeout(ms), until = (what, arg) => page.waitForFunction(what, arg, { timeout: 20000 }).then(() => true, () => false);
  const calm = async (ms) => { await rest(200); await until('!veilBusy'); await rest(ms); }, shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `air-${desk ? 'computer' : 'phone'}-${name}.png`) }); };
  await page.goto(`${process.env.BASE}/#/`); await page.waitForFunction("window.__exodiaBooted && notesOn() && brainOn() && typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 60000 });
  await ev(async () => {
    const now = Date.now(), one = (id, place, text, back) => wholeNote({ id, place, text, at: now - back * 3600000, moved: true });
    openNotes(); notes = [one('k', 'work', `Kitchen rebuild. The old counter goes out first. ${'Oak for the top, a dark sink, and light over the table. '.repeat(9)}The end.`, 1), one('g', 'work', 'Garden plan with a bench under the tree and a path of flat stones', 2), one('p', 'people', 'Robin is moving in March', 3)];
    saveNotes(); beadsNow(); render();
    const canvas = document.createElement('canvas'); canvas.width = 600; canvas.height = 400; const pen = canvas.getContext('2d'); pen.fillStyle = '#c98f6b'; pen.fillRect(0, 0, 600, 400);
    await filesTake([new File([await new Promise((done) => canvas.toBlob(done))], 'counter.png', { type: 'image/png' })], 'k');
    brainOpen();
  });
  await calm(1500);
  const dark = (which) => ev((names) => [...document.querySelectorAll(names)].flatMap((one) => { const look = getComputedStyle(one); return look.textShadow !== 'none' || look.boxShadow !== 'none' || look.backgroundImage !== 'none' || look.backgroundColor !== 'rgba(0, 0, 0, 0)' ? [`${one.className}: ${one.textContent.slice(0, 20)}`] : []; }), which);
  /* a word cut off by its box is not all of the note */
  const cut = () => ev(() => { const words = document.querySelector('.brainList .bnNote[data-line="k"] .bnText'); return { cut: words.scrollHeight > words.clientHeight + 2, tall: words.clientHeight }; });
  if (!desk) { const now = await cut(); say(now.cut && now.tall < 60, 'in Newest a long note takes two lines', now); }
  await ev(() => brainGo({ sel: 0, note: null })); await rest(1500);
  { const now = await cut(); say(!now.cut && now.tall > 200, 'in a zone the whole note stands there', now); } await shot('zone');
  if (!desk) { /* reading down a long note you stay at that note */
    const at = await ev(async () => { const page = document.querySelector('.brainOne .bnPage'), next = page.querySelector('.bnNote[data-line="g"]').offsetTop, seen = []; frontHand = true; for (const top of [next - page.clientHeight * 0.75, next]) { page.scrollTop = top; await new Promise((ok) => setTimeout(ok, 500)); seen.push(frontId); } page.scrollTop = 0; return seen; });
    say(at[0] === 'k' && at[1] === 'g', 'reading down a long note it stays the one you are at, then the next', at);
  }
  say(!(await dark('.brainNames span, .partNames span')).length, 'outside: nothing dark behind a name', await dark('.brainNames span, .partNames span'));
  await ev(() => insideOpen(true)); await until('inside?.frame'); await calm(1200);
  await ev(() => { brainGo({ sel: 0, note: null }); insideFly(0); }); await until('!inside.go'); await rest(900); await shot('names');
  say(!(await dark('.insideNames span, .insideNames div, .brainOne, .insideHint')).length, 'inside: nothing dark behind a name or the list', await dark('.insideNames span, .insideNames div, .brainOne, .insideHint'));
  /* how much light there is under a name, against the same picture without room for it */
  const light = await ev(async () => {
    const one = inside.list.find((it) => it.note === 'g' && it.on) || inside.list.find((it) => it.on), [l, t, r, b] = inside.rooms.get(one), { art, canvas } = inside, look = document.createElement('canvas'), k = canvas.width / inside.wide; look.width = Math.round((r - l) * k); look.height = Math.round((b - t) * k); const pen = look.getContext('2d', { willReadFrequently: true });
    const sum = (areas) => { art.clear(performance.now(), areas, true); art.draw(9); pen.drawImage(canvas, l * k, t * k, look.width, look.height, 0, 0, look.width, look.height); const { data } = pen.getImageData(0, 0, look.width, look.height); let all = 0; for (let i = 0; i < data.length; i += 4) all += data[i] + data[i + 1] + data[i + 2]; return Math.round(all / data.length * 4 / 3 * 10) / 10; };
    return { with: sum(inside.rooms), without: sum(new Map()) };
  });
  say(light.with < light.without * 0.6, 'inside: the dust is quiet under a name', light);
  const told = () => ev(() => { const one = inside.list.find((it) => it.note === 'k'), box = one.told?.[one.level]?.box, words = box?.querySelector('p'); return { level: one.level || 0, on: one.on, near: +insideNear(one).toFixed(2), words: words?.textContent.length || 0, whole: Boolean(words && words.scrollHeight <= words.clientHeight + 2), pic: Boolean(box?.querySelector('.toldPic img')?.naturalWidth), clear: Boolean(box && box.getBoundingClientRect().top >= 50 && box.getBoundingClientRect().bottom <= inside.low + 6), seen: Boolean(box && getComputedStyle(box).opacity === '1') }; });
  const near = (much) => ev((k) => { insideStop(); inside.fit = null; const one = inside.list.find((it) => it.note === 'k'), eye = inside.rest.map((v, i) => v + (one.at[i] - v) * k), { turn, up } = insideToward(one.at.map((v, i) => v - eye[i])); inside.eye = eye; inside.glide = [0, 0, 0]; inside.view.turn = turn + (desktopQuery.matches ? 0.5 : 0); inside.view.up = up - (desktopQuery.matches ? 0 : 0.5); }, much);
  say((await told()).level === 0, 'from where you come in a note is its name', await told());
  await near(0.17); await until(() => inside.list.find((it) => it.note === 'k').level === 1); await rest(400); { const now = await told(); say(now.level === 1 && now.seen && now.words > 60, 'closer: its first lines', now); } await shot('closer');
  await near(0.34); await until(() => document.querySelector('.tells.whole.on .toldPic img')?.naturalWidth); await rest(400); { const now = await told(); say(now.level === 2 && now.seen && now.pic && now.clear, 'closer still: more of the note, and its picture', now); } await shot('closest');
  await near(0); await until(() => !inside.list.find((it) => it.note === 'k').level); say((await told()).level === 0, 'back again: its name', await told());
  await near(0.34); await until(() => inside.list.find((it) => it.note === 'k').level === 2); await rest(300);
  await ev(() => { const one = inside.list.find((it) => it.note === 'k'); insideTap(one.spot.x + one.dx + 40, one.spot.y + one.dy + one.tall - 30); }); say(await ev(() => view.brain.note === 'k'), 'a tap on what unfolded opens that note'); await rest(1800); await shot('open');
  await context.close();
};
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  await Promise.all([run(browser, false), run(browser, true)]); await browser.close();
  console.log(fails ? `Air check: ${fails} things are wrong.` : 'Air check passed: clear words in the brain, whole notes in a zone, more of a note the closer you come.'); process.exit(fails ? 1 : 0);
})();

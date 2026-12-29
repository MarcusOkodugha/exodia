// The way out of Mind is always there (Marcus, 27 Dec: "You can't exit it. It's so bad that one can disappear ... It cannot happen"):
// wherever you are in it and however you came, the cross is bright, on top, and a tap on it takes you out. In light and dark, on the
// phone, the computer and the installed app without its title strip. And orange says that something is on, nothing else (same day).
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/cross-check.cjs      SHOTS=<folder> keeps pictures, AT=phone, computer or app: only that
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Cross check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const iso = (back) => new Date(Date.now() - back * 864e5).toISOString().slice(0, 10);
const LOG = JSON.stringify({ version: 1, deviceId: 'cross-check', name: 'Cross test', started: true, bests: {}, log: [], sessions: Array.from({ length: 30 }, (_, index) => ({ date: iso(index * 2 + 1), exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }, { name: 'Squat', sets: [{ kg: '120', reps: '5' }] }] })), body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
const run = async (where) => {
  const desk = where !== 'phone', dark = where !== 'computer';
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: desk ? { width: 1280, height: 760 } : { width: 393, height: 700 }, deviceScaleFactor: SHOTS ? 2 : 1, colorScheme: dark ? 'dark' : 'light', hasTouch: !desk, isMobile: !desk, serviceWorkers: 'block' }), page = await context.newPage(), errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await context.addInitScript((data) => { if (localStorage.getItem('exodia.v1')) return; localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, LOG);
  await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  await context.route('**/api/**', (route) => { const url = route.request().url(); route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d'] } : /letter/.test(url) ? { letters: [] } : { admin: true, cursor: 1, sessions: [], meta: null }) }); });
  /* the installed app without its title strip: its own rules switched on where they stand */
  if (where === 'app') await context.route('**/*.css*', async (route) => { const got = await route.fetch(); route.fulfill({ response: got, body: (await got.text()).replaceAll('(display-mode: window-controls-overlay)', 'all') }); });
  const ev = (what, arg) => page.evaluate(what, arg), wait = (ms) => page.waitForTimeout(ms), until = (what) => page.waitForFunction(what, null, { timeout: 30000 });
  const say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${where}, ${what}`, ok ? '' : more); };
  await page.goto(`${process.env.BASE}/#/`);
  await until("window.__exodiaBooted && view.isAdmin && notesOn() && brainOn() && typeof body3d !== 'undefined' && body3d?.brainState?.().ready");
  await ev(() => { const now = Date.now(); openNotes(); notes = Array.from({ length: 25 }, (_, index) => wholeNote({ id: `c${index}`, place: ['work', 'todo', 'people', 'finds', 'ideas'][index % 5], text: `Small note ${index}`, at: now - index * 36e5, moved: true, locked: index === 1 })); saveNotes(); beadsNow(); render(); });
  const tone = (name) => ev((is) => { const probe = document.createElement('i'); probe.style.color = `var(${is})`; document.body.append(probe); const { color } = getComputedStyle(probe); probe.remove(); return color; }, name);
  const bright = await tone('--onRoom'), clay = await tone('--clay');
  const cross = async (what, brief = false) => {
    const seen = await ev((playing) => { const one = document.querySelector(playing ? '.briefOver.on [data-brief="stop"]' : '.body3dOver.on .body3dClose'); if (!one) return null; const box = one.getBoundingClientRect(), look = getComputedStyle(one), under = document.elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2).filter((it) => playing || !it.closest('.briefOver')); return { faint: look.opacity, colour: look.color, top: one.contains(under[0]), under: String(under[0]?.className?.baseVal ?? under[0]?.className), wide: box.width, inside: box.top >= 0 && box.right <= innerWidth }; }, brief);
    say(seen && Number(seen.faint) > 0.98 && seen.colour === bright && seen.top && seen.wide >= 44 && seen.inside, `the cross is there: ${what}`, JSON.stringify(seen));
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${where}-${what.replace(/\W+/g, '-')}.png`) });
  };
  const mind = async () => { await ev(() => mindGo()); await until('view.brain && !veilBusy'); await wait(400); };
  const out = async (what) => { const at = await ev(() => { const { left, top, width, height } = document.querySelector('.body3dClose').getBoundingClientRect(); return [left + width / 2, top + height / 2]; }); await (desk ? page.mouse.click(...at) : page.touchscreen.tap(...at)); say(await until('!view.brain && !veilBusy').then(() => true, () => false), `a tap on it takes you out: ${what}`); await wait(300); };
  const apart = async (what) => { const over = await ev(() => { const all = [...document.querySelectorAll('.openTools button')].filter((one) => one.checkVisibility({ visibilityProperty: true })).map((one) => ({ name: one.getAttribute('aria-label'), box: one.getBoundingClientRect() })); return all.flatMap((a, index) => all.slice(index + 1).filter((b) => Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left) > 1 && Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top) > 1).map((b) => `${a.name} / ${b.name}`)).concat(all.filter((one) => one.box.height < 29).map((one) => `${one.name} too small`)); }); say(!over.length, `no icon lies on another: ${what}`, over.join(', ')); };
  const tool = (which) => ev((sel) => getComputedStyle(document.querySelector(`.openTools ${sel}`)).color, which);
  await mind(); if (desk) await page.mouse.move(400, 500); await cross('Mind');
  say(await tool('.briefTool') === await tool('.centreTool'), 'the brief looks like the other icons');
  say(await tool('.insideTool') !== clay, 'the brain icon is not orange outside');
  await page.emulateMedia({ colorScheme: dark ? 'light' : 'dark' }); await wait(300); await cross('light and dark swapped'); await page.emulateMedia({ colorScheme: dark ? 'dark' : 'light' });
  await ev(() => brainGo({ sel: 1, note: null })); await wait(500); await cross('a zone picked');
  await ev(() => guideOpen()); await wait(400); await cross('the guide'); await ev(() => guideClose());
  await ev(() => timeOpen()); await wait(600); await cross('the timeline'); await apart('the timeline'); if (desk) { await page.setViewportSize({ width: 1280, height: 560 }); await wait(500); await cross('the timeline in a low window'); await apart('a low window'); await page.setViewportSize({ width: 1280, height: 760 }); }
  await ev(() => timeClose());
  await ev(() => brainBody()); await wait(1200); await cross('the whole body'); await ev(() => brainBack()); await wait(900);
  await ev(() => insideOpen()); await until('inside && !veilBusy'); await wait(600); await cross('inside the brain');
  say(await tool('.insideTool') === clay, 'the brain icon is orange while you are inside'); await out('inside the brain');
  await mind(); await ev(() => { view.unlocked = true; beadsNow(); brainGo({ sel: BRAIN_PARTS.findIndex((part) => part.id === 'todo'), note: null }); syncBrainList(); render(); }); await wait(600);
  const lock = await ev(() => { const one = document.querySelector('.brainList .bnLock'); return one && getComputedStyle(one).color; }); say(lock === clay, 'a locked note has an orange lock', lock);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${where}-locked.png`) });
  await out('Mind');
  /* the fault itself: the body closed and Mind opened while it still flew back; then the body opened again just as fast */
  await ev(() => { location.hash = '#/trends'; }); await until("view.route === 'trends'"); await wait(500);
  const body = () => ev(() => { body3d.expand(0); view.body3dOpen = true; drawOver(); });
  for (const late of [0, 200]) { await body(); await wait(900); await ev((ms) => new Promise((done) => { document.querySelector('.body3dClose').click(); setTimeout(() => { mindGo(); done(); }, ms); }), late); await until('view.brain && !veilBusy'); await wait(600); await cross(`Mind ${late} ms after the body closed`); await out(`${late} ms after the body closed`); await ev(() => { location.hash = '#/trends'; }); await until("view.route === 'trends'"); await wait(400); }
  await body(); await wait(900); await ev(() => { document.querySelector('.body3dClose').click(); body3d.expand(0); view.body3dOpen = true; drawOver(); }); await wait(700);
  say(await ev(() => getComputedStyle(document.querySelector('.body3dOver.on .body3dClose')).opacity) === '1', 'the body closed and opened again at once has its cross');
  await ev(() => document.querySelector('.body3dClose').click()); await wait(900);
  /* the brief: in sight in Mind while it plays, and a tap on it is the way out there too */
  await ev(() => { location.hash = '#/'; }); await until("view.route === 'home'"); await mind(); await ev(() => document.querySelector('.briefTool').click()); await until("brief && document.querySelector('.briefOver.on')"); await wait(900); await cross('while the brief plays', true); await out('while the brief plays');
  say(await ev(() => !brief && !document.documentElement.classList.contains('briefing')), 'and the brief is over');
  if (errors.length) { fails += 1; console.log('FAIL no errors', errors.slice(0, 3)); }
  await browser.close();
};
Promise.all((process.env.AT ? [process.env.AT] : ['phone', 'computer', 'app']).map(run)).then(() => { console.log(fails ? `${fails} wrong` : 'The cross is there wherever you are in Mind, and takes you out'); process.exit(fails ? 1 : 0); }, (error) => { console.log('FAIL', error.message); process.exit(1); });

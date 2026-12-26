// The one line you drag for more or less text (Marcus, 26 Dec): on the notes in Mind, on a note over the keyboard and on a long
// text in the box, as on the panel. It follows the finger, stays where you left it, also after a reload, and moves nothing by itself.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/grab-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Grab check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : JSON.stringify(more)?.slice(0, 400)); };
const LONG = `The long one about the house. ${'We talked about the roof, the kitchen and what to keep from it. '.repeat(14)}`;
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), page = await context.newPage(), errors = [];
  page.on('pageerror', (error) => { if (page.url() !== 'about:blank') errors.push(error.message); });
  await context.addInitScript((data) => { if (localStorage.getItem('exodia.v1')) return; localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.night', '1'); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, JSON.stringify({ version: 1, deviceId: 'grab-check', name: 'Grab test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } }));
  await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  await context.route('**/api/**', (route) => { const url = route.request().url(); route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d'] } : /letter/.test(url) ? { letters: [] } : { admin: true, cursor: 1, sessions: [], meta: null }) }); });
  const boot = async () => { await page.goto(`${process.env.BASE}/#/`); await page.waitForFunction("window.__exodiaBooted && view.isAdmin && notesOn() && brainOn() && typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 60000 }); };
  const ev = (what, arg) => page.evaluate(what, arg), still = (ms = 450) => page.waitForTimeout(ms), shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
  const mind = async (goes) => { await ev(goes); await page.waitForFunction('view.brain && !veilBusy', null, { timeout: 30000 }); await still(700); };
  const cdp = await context.newCDPSession(page), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const mid = async (where) => { const { x, y, width, height } = await page.locator(where).boundingBox(); return [x + width / 2, y + height / 2]; };
  /* It rests before it lets go. Gives how far the line is from the finger just before it lets go. */
  const drag = async (where, dy) => {
    const [x, y] = await mid(where); await touch('touchStart', x, y);
    for (let step = 1; step <= 8; step += 1) { await touch('touchMove', x, y + (dy * step) / 8); await page.waitForTimeout(16); }
    for (let step = 0; step < 6; step += 1) { await page.waitForTimeout(50); await touch('touchMove', x, y + dy + (step % 2) * 0.4); }
    const off = Math.abs((await mid(where))[1] - (y + dy)); await touch('touchEnd'); await still(); return off;
  };
  /* made in the page: this machine draws too slowly to flick through the browser's own touch */
  const flick = async (where, dy) => { await ev(([what, dy]) => { const line = document.querySelector(what), box = line.getBoundingClientRect(), send = (type, y) => line.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: 215, clientY: y, pointerId: 77 })); line.setPointerCapture = () => {}; send('pointerdown', box.top + 14); for (const part of [0.5, 1]) send('pointermove', box.top + 14 + dy * part); send('pointerup', box.top + 14 + dy); }, [where, dy]); await still(); };
  const MIND = '.brainOne > .grabber', BOX = '.prompt > .grabber', top = (where) => ev((what) => Math.round(document.querySelector(what).getBoundingClientRect().top), where), title = () => top('.brainOne header'), high = () => ev(() => document.getElementById('draft').offsetHeight);
  await boot();
  await ev((long) => { const now = Date.now(), one = (id, place, text, back) => wholeNote({ id, place, text, at: now - back * 3600000, moved: true }); openNotes(); notes = [one('long', 'ideas', long, 1), ...Array.from({ length: 20 }, (_, index) => one(`z${index}`, 'thoughts', `Small thought number ${index}`, 5 + index))]; saveNotes(); beadsNow(); render(); }, LONG);
  /* the notes in Mind */
  await mind(() => mindGo({ sel: null, note: null }));
  const usual = await title(); say(Math.abs(usual - 932 * 0.43) < 3, 'untouched, the title in Mind stands where it always stood', usual);
  let off = await drag(MIND, -200); say(off < 3, 'the notes follow the finger', off); say(Math.abs(await title() - (usual - 200)) < 4, 'and stay where you let go', await title()); await shot('mind');
  await ev(() => brainGo({ sel: partOf('ideas'), note: null })); await still(700); say(Math.abs(await title() - (usual - 200)) < 4, 'also in another part');
  await ev(() => brainGo({ sel: partOf('ideas'), note: 'long' })); await still(); say(await ev(() => document.querySelector('.bnNote.on .bnText').offsetHeight) > 200, 'an opened note shows more of itself when there is room');
  const at = await ev(() => view.brain.sel); await drag(MIND, 40); say(await ev(() => view.brain.sel) === at && await ev(() => view.brain.note) === 'long', 'dragging opens, closes and swipes nothing');
  await flick(MIND, -120); say(await title() === 72, 'a flick up: all the way, clear of the cross', await title());
  await page.tap(MIND); await still(); say(await title() === usual, 'a tap: back to the usual', await title());
  await drag(MIND, 500); say(await ev(() => document.querySelector('.bnPage').offsetHeight) >= 40, 'pulled all the way down a note is still in sight', await ev(() => document.querySelector('.bnPage').offsetHeight)); await page.tap(MIND); await still();
  await drag(MIND, -150);
  /* a note over the keyboard */
  await page.tap('.bnNote.on .bnText'); await still(); await ev(() => { setVar('--kb', '336px'); document.documentElement.classList.add('notePad', 'keyboard'); }); await still(200);
  const words = await top('.bnNote.on'); off = await drag(MIND, -120); say(off < 3 && Math.abs(await top('.bnNote.on') - (words - 120)) < 4, 'writing over the keyboard, more of the note', [off, words, await top('.bnNote.on')]);
  say(await ev(() => document.activeElement.classList.contains('bnText')), 'the cursor stays in the note'); await shot('write');
  await ev(() => { document.activeElement.blur(); setVar('--kb', '0px'); document.documentElement.classList.remove('notePad', 'keyboard'); }); await still(); say(Math.abs(await title() - (usual - 150)) < 4, 'and Mind stands where you left Mind', await title());
  /* the box */
  await ev(() => brainClose()); await page.waitForFunction('!view.brain && !veilBusy'); await still(700);
  await page.tap('#draft'); await page.keyboard.insertText('A short one'); await still(200); say(!(await page.locator(BOX).isVisible()), 'a short text has no line');
  await page.keyboard.insertText(` ${LONG}`); await still(300); say(await high() === 136 && await page.locator(BOX).isVisible(), 'a long one has, in a box as tall as before', await high());
  off = await drag(BOX, -120); say(off < 3 && Math.abs(await high() - 256) < 4, 'the box follows the finger', [off, await high()]); say(await ev(() => document.activeElement.id) === 'draft', 'the cursor stays in the box'); await shot('box');
  const sheet = await ev(() => document.querySelector('.sheet').offsetHeight); await drag('.sheet .grabber', -60); say(Math.abs(await ev(() => document.querySelector('.sheet').offsetHeight) - sheet - 60) < 3, 'the panel over it is dragged as before');
  /* after a reload */
  await still(400); await page.goto('about:blank'); await boot(); await still();
  await page.evaluate(() => { view.draft = ''; closeComposer(); render(); }); await page.tap('#draft'); await page.keyboard.insertText(LONG); await still(300); say(Math.abs(await high() - 256) < 4, 'after a reload the box is as tall as you left it', await high());
  await page.tap(BOX); await still(); say(await high() === 136, 'a tap: the usual again', await high());
  await ev(() => { view.draft = ''; closeComposer(); render(); }); await mind(() => mindGo({ sel: null, note: null })); say(Math.abs(await title() - (usual - 150)) < 4, 'and so is Mind', await title());
  say(!errors.length, 'no errors', errors);
  await browser.close(); console.log(fails ? `${fails} failed` : 'All good'); process.exit(fails ? 1 : 0);
})();

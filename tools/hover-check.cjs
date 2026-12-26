// The brain with a mouse (Marcus, 25 Dec): resting on a part in the list unfolds its notes and turns the brain to it, inside the brain
// you fly there, nothing is picked, and no row moves away from under the mouse. Leaving the list folds it all again.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/hover-check.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Hover check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails++; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, more); };
const LOG = JSON.stringify({ version: 1, deviceId: 'hover-check', name: 'Inside test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' }), page = await context.newPage();
  page.on('pageerror', (error) => say(false, `error: ${error.message}`));
  await context.addInitScript((data) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); }, LOG);
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  try {
    await page.goto(`${process.env.BASE}/#/`);
    await page.waitForFunction("typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 40000 });
    const calm = async () => { await page.waitForTimeout(200); await page.waitForFunction('!veilBusy', null, { timeout: 30000 }); await page.waitForTimeout(700); };
    await page.evaluate(() => { openNotes(); const made = ['work', 'work', 'work', 'work', 'work', 'todo', 'people', 'people'].map((place, i) => ({ id: `n${i}hover`, place, text: `Example number ${i}`, date: '2026-01-05', time: '10:00', at: 1767600000000 - i })); notes.splice(0, notes.length, ...made); view.brainNotes = notes; saveBrainNotes(); beadsNow(); brainOpen(); });
    await calm();
    const now = () => page.evaluate(() => ({ sel: view.brain.sel, peek, lit: body3d.brainState().sel, open: [...peeked].join(), face: inside ? [inside.view.turn, ...inside.eye] : null }));
    const spot = (what) => page.evaluate((one) => { const { left, top, height } = document.querySelector(`.brainList ${one}`).getBoundingClientRect(); return [left + 60, top + height / 2]; }, what);
    const rest = async (what, ms = 900) => { const at = await spot(what); await page.mouse.move(...at); await page.waitForTimeout(ms); const after = await spot(what); say(Math.abs(at[1] - after[1]) < 1, `${what} stays under the mouse`, `${at[1]} ${after[1]}`); };
    const row = (part) => `.muscleRow[data-brain-part="${part}"]`;
    for (const where of ['outside', 'inside']) {
      if (where === 'inside') { await page.evaluate('brainGo({ sel: null, note: null }); insideOpen()'); await page.waitForFunction('inside?.frame', null, { timeout: 40000 }); await calm(); }
      const from = await now();
      await rest(row(0)); let is = await now();
      say(is.sel === null && is.peek?.part === 0 && is.lit === 0 && is.open === '0', `${where}: resting on Projects shows it, nothing is picked`, JSON.stringify(is));
      say(await page.locator('.brainList .inNote').count() === 3 && await page.locator('.brainList .peekWhy button:not(.inNote, .noteTick)').count() === 0, `${where}: its three newest notes, and nothing to click for more`);
      await rest(row(4)); is = await now(); say(is.lit === 4 && is.open === '0,4', `${where}: the next part, the first stays unfolded`, JSON.stringify(is));
      if (from.face) say(is.face.some((v, i) => Math.abs(v - from.face[i]) > 0.005), 'inside: you fly there', JSON.stringify([from.face, is.face]));
      await rest('.inNote[data-brain-note="n1hover"]'); is = await now(); say(is.peek?.note === 'n1hover' && is.lit === 0, `${where}: resting on a note goes to it`, JSON.stringify(is));
      await page.mouse.move(400, 860); await page.waitForTimeout(700); is = await now(); say(is.peek === null && is.open === '' && is.sel === null, `${where}: away from the list it folds`, JSON.stringify(is));
      await rest(row(0), 500); await page.mouse.wheel(0, 120); await page.waitForTimeout(500); is = await now(); say(is.sel === 0 && await page.locator('.brainList .bnNote:not(.bnNew)').count() === 5, `${where}: scrolling on opens all its notes, no click`, JSON.stringify(is));
      await page.evaluate('brainGo({ sel: null, note: null })'); await page.mouse.move(400, 860); await page.waitForTimeout(1200);
      await page.waitForFunction("!document.querySelector('.brainList .peekWhy')", null, { timeout: 5000 }); /* folded for good, also on a slow computer: only then is a row's place its own */
      await rest(row(1), 400); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(400); is = await now(); say(is.sel === 1, `${where}: a click picks it`, JSON.stringify(is));
      await page.mouse.move(400, 860); await page.waitForTimeout(600);
    }
    const over = await page.evaluate(() => { for (const y of [400, 600, 680, 200]) for (let x = 200; x < 900; x += 60) { const part = insideHit(x, y) ? null : insideSection(x, y); if (part !== null && part !== 1) return { x, y, part }; } return null; });
    say(over, 'a part to rest on'); if (over) { await page.mouse.move(over.x, over.y); await page.waitForTimeout(150); await page.mouse.move(over.x + 1, over.y); await page.waitForTimeout(500); const is = await now(); say(is.open === String(over.part) && is.sel === 1, 'inside: resting on a part unfolds its row', JSON.stringify([over, is])); }
    /* a note is moved to another part without leaving the brain; the cursor stays while you choose */
    await page.evaluate(() => { const note = notes.find((one) => one.id === 'n6hover'); brainGo({ sel: partOf(note.place), note: null }); }); await calm();
    const words = await page.locator('.bnText[data-text="n6hover"]').boundingBox(); await page.mouse.click(words.x + 20, words.y + 8); await page.waitForTimeout(300);
    await page.click('[data-note-move="n6hover"]'); await page.waitForTimeout(300); say(await page.evaluate("writingIn()?.dataset.text") === 'n6hover', 'Move: the cursor stays in the note');
    await page.click('[data-note-to="n6hover"][data-place="ideas"]'); await calm(); const went = await page.evaluate(() => [notes.find((one) => one.id === 'n6hover').place, BRAIN_PARTS[view.brain?.sel]?.id, document.querySelectorAll('.bnTools').length]); say(went[0] === 'ideas' && went[1] === 'ideas' && !went[2], 'Move: the note is there and so are you', JSON.stringify(went));
    if (process.env.SAY) console.log('one look under the mouse, ms:', await page.evaluate(() => { const from = performance.now(); for (let i = 0; i < 20; i++) insideSection(300 + i * 10, 400); return (performance.now() - from) / 20; }));
  } catch (error) { say(false, `stopped: ${error.message.slice(0, 200)}`); }
  await browser.close();
  console.log(fails ? `Hover check: ${fails} things are wrong.` : 'Hover check passed: the mouse unfolds parts and flies to them, nothing is picked and no row moves away.');
  process.exit(fails ? 1 : 0);
})();

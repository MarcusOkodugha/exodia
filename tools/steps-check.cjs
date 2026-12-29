// To-dos that belong to a bigger to-do hang under it as its steps, once (Marcus, 28 Dec: "this should switch place, which is above and which is
// below. The other one became like a project with subtasks"): whoever was written or connected first, on the phone and the computer, in To do
// and in Newest. Ticking a step leaves the project; a done project lets its steps stand by themselves; put on top and taken out by hand. Made up.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/steps-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
let fails = 0; const say = (ok, what, more = '') => { if (!ok) fails++; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : more); };
const LOG = JSON.stringify({ version: 1, deviceId: 'steps-check', name: 'Steps test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  await Promise.all([393, 1440].filter((wide) => !process.env.WIDE || Number(process.env.WIDE) === wide).map(async (wide) => {
    const phone = wide === 393, at = phone ? 'phone' : 'computer', context = await browser.newContext({ viewport: { width: wide, height: phone ? 852 : 900 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: phone, isMobile: phone, serviceWorkers: 'block' }), page = await context.newPage();
    page.setDefaultTimeout(20000); page.on('pageerror', (error) => say(false, `${at}, error: ${error.message}`));
    await context.addInitScript(([data]) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); }, [LOG]);
    await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
    if (THREE) await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
    await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
    await page.goto(`${process.env.BASE}/#/`);
    await page.waitForFunction("window.__exodiaBooted && view.isAdmin && notesOn() && typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 60000 });
    const wait = (ms) => page.waitForTimeout(ms), ev = (run, more) => page.evaluate(run, more);
    const notesAre = (some) => ev((some) => { const now = Date.now(); openNotes(); notes = some.map(([id, text, more = {}], i) => ({ id, place: 'todo', text, at: now - (i + 1) * 60000, date: todayIso(), time: '10:00', topic: '', tags: [], moved: true, ...more })); saveNotes(); }, some);
    const tree = () => ev(() => [...document.querySelectorAll('.b3dList .bnNote')].map((one) => `${one.classList.contains('step') ? '>' : ''}${one.dataset.line}`).join(' '));
    const open = async (sel = 'todo') => { await ev((sel) => { orderHere.clear(); touchHere.clear(); doneHere.clear(); brainGo(sel ? { sel: partOf(sel), note: null } : { sel: null, note: null, all: desktopQuery.matches }); beadsNow(); }, sel); await wait(700); };
    const KITCHEN = [['paint', 'Kitchen renovation paint the ceiling', { ties: ['kitchen'] }], ['milk', 'Buy milk'], ['kitchen', 'Kitchen renovation'], ['tiles', 'Kitchen renovation order tiles'], ['chalk', 'Buy chalk']];
    await notesAre(KITCHEN); await ev(() => { render(); brainOpen({ sel: null, note: null }); }); await wait(300); await page.waitForFunction(() => !veilBusy, null, { timeout: 30000 }); await wait(1500);
    const is = async (what, want) => { const has = await tree(); say(has === want, `${at}: ${what}`, `\n     ${has}\n     ${want}`); };
    await open(); await is('the bigger one on top, its steps under it, once', 'kitchen >paint >tiles milk chalk');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `steps-${wide}.png`) });
    say(await ev(() => !document.querySelector('.b3dList .bnNote .bnLink[data-note-link="paint"], .b3dList .bnNote .bnLink[data-note-link="kitchen"]')), `${at}: no step a second time as a link`);
    await open(null); await is('the same in Newest', 'kitchen >paint >tiles milk chalk'); await open();
    if (!phone) { await ev(() => brainGo({ sel: null, note: null })); await wait(500); await page.hover('.brainList [data-brain-part="1"], .brainList .muscleRow'); await page.locator('.brainList .muscleRow', { hasText: 'To do' }).hover(); await wait(900);
      say(await ev(() => [...document.querySelectorAll('.peekWhy[data-block="' + partOf('todo') + '"] .bnNote')].map((one) => `${one.classList.contains('step') ? '>' : ''}${one.dataset.line}`).join(' ')) === 'kitchen >paint >tiles milk chalk', 'computer: the mouse on To do shows the same');
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'steps-hover.png') }); await page.mouse.move(400, 5); await wait(700); await open(); }
    const spots = () => ev(() => [...document.querySelectorAll('.b3dList .bnNote')].map((one) => Math.round(one.getBoundingClientRect().top)).join());
    const press = async (id) => { const tick = page.locator(`.b3dList .bnNote[data-line="${id}"] > .noteTick`); await (phone ? tick.tap() : tick.click()); await wait(400); };
    const were = await spots(); await press('paint');
    say(were === await spots() && await ev(() => notes.find((one) => one.id === 'paint').done && !notes.find((one) => one.id === 'kitchen').done), `${at}: ticking a step leaves the project, nothing moves`, `${were} ${await spots()}`);
    await press('paint'); await press('kitchen'); say(were === await spots(), `${at}: ticking the project moves nothing`); await is('a ticked project still holds its steps while you look', 'kitchen >paint >tiles milk chalk');
    await open(); await is('next time its steps stand by themselves, none lost', 'paint milk tiles chalk kitchen'); await notesAre(KITCHEN); await open();
    const words = page.locator('.b3dList .bnText[data-text="paint"]'); await (phone ? words.tap() : words.click()); await wait(700);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `steps-open-${wide}.png`) });
    const lead = page.locator('.bnTools [data-note-lead="paint"]').first(); await (phone ? lead.tap() : lead.click()); await wait(600);
    await ev(() => brainGo({ sel: partOf('todo'), note: null })); await is('put on top by hand', 'paint >kitchen >tiles milk chalk');
    await ev(() => { stepLead(notes.find((one) => one.id === 'kitchen')); }); await open(); await is('and back', 'kitchen >paint >tiles milk chalk');
    await ev(() => tieSet(notes.find((one) => one.id === 'tiles'), notes.find((one) => one.id === 'kitchen'))); await open(); await is('taken out in Connect', 'kitchen >paint milk tiles chalk');
    await ev(() => tieSet(notes.find((one) => one.id === 'kitchen'), notes.find((one) => one.id === 'tiles'))); await open(); await is('and in again', 'kitchen >paint >tiles milk chalk');
    await ev(() => tieSet(notes.find((one) => one.id === 'milk'), notes.find((one) => one.id === 'kitchen'))); await open(); const three = await ev(() => stepsNow().size); say(three === 3, `${at}: any to-do can be connected to a project`, three);
    if (!phone) await page.mouse.move(400, 5); /* off the list: a part it rests on shows its notes too */
    await notesAre([['a', 'Kitchen renovation'], ['b', 'Kitchen renovation'], ['c', 'Buy milk'], ['d', 'Buy milk and coffee'], ['idea', 'Kitchen renovation in blue', { place: 'ideas' }]]); await open(); await is('the same words twice, two small errands or an idea are no project', 'a b c d');
    await notesAre([['x', 'Ring the plumber', { step: 'y' }], ['y', 'Ask about pipes', { step: 'x' }], ['z', 'Buy chalk', { step: 'gone' }]]); await open(); say((await tree()).replace(/>/g, '').split(' ').sort().join() === 'x,y,z', `${at}: no to-do is ever lost`, await tree());
    const ms = await ev(() => { const words = WORDS_EN.split(' '); notes = Array.from({ length: 400 }, (_, i) => wholeNote({ id: `m${i}`, place: 'todo', text: `${words[900 + i * 7]} ${words[2000 + i * 3]} ${words[1500 + i % 50]}`, at: Date.now() - i * 6e4 })); saveNotes(); stepSaid.clear(); notesStamp += 1; const from = performance.now(), of = stepsNow(); return of.size > 400 ? 999 : performance.now() - from; });
    say(ms < 120, `${at}: quick with 400 open to-dos`, `${Math.round(ms)} ms`); if (process.env.SAY) console.log(ms, "ms");
    await context.close();
  }));
  await browser.close(); console.log(fails ? `Steps: ${fails} wrong` : 'Steps: all right'); process.exit(fails ? 1 : 0);
})().catch((error) => { console.log('FAIL', error.message); process.exit(1); });

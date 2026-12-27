// What is selected in Mind is clear (Marcus, 26 Dec): a line of light round the part you are at and a ring round the note, outside and
// inside; nothing said twice; no icon on top of another, however tall the box is; on the computer every icon at the right says what it
// does, to its left, over no other icon.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/clear-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Clear check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const LOG = JSON.stringify({ version: 1, deviceId: 'clear-check', name: 'Clear test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
const run = async (browser, desk) => {
  const say = (ok, what, more = '') => { if (!ok) fails += 1; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${desk ? 'computer' : 'phone'}, ${what}`, ok ? '' : JSON.stringify(more)?.slice(0, 500)); };
  const context = await browser.newContext({ viewport: desk ? { width: 1200, height: 800 } : { width: 430, height: 740 }, hasTouch: !desk, isMobile: !desk, serviceWorkers: 'block' }), page = await context.newPage();
  page.on('pageerror', (error) => say(false, `error: ${error.message}`));
  await context.addInitScript((data) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); }, LOG);
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  await page.goto(`${process.env.BASE}/#/`); await page.waitForFunction("typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 60000 });
  const ev = (what, arg) => page.evaluate(what, arg), calm = async (ms) => { await page.waitForTimeout(200); await page.waitForFunction('!veilBusy', null, { timeout: 30000 }); await page.waitForTimeout(ms); };
  await ev(() => {
    const now = Date.now(), one = (id, place, text, back, more = {}) => wholeNote({ id, place, text, at: now - back * 3600000, moved: true, ...more });
    openNotes(); notes = [one('a', 'work', 'Sand that moves to the bass', 1, { project: 'Exodia' }), one('b', 'work', 'Which songs have the best bass for the sand', 2, { project: 'Exodia' }), one('c', 'people', 'Sara gets flowers at the dinner', 3), one('d', 'todo', 'Buy flowers for Sara', 4), one('e', 'memories', 'Summer 2009 at the lake', 5)];
    saveNotes(); beadsNow();
    /* what is drawn round the part, as it is asked for: which part, how strong */
    const { rim } = body3d.brainMade().made, was = rim.draw; window.rimSaid = { power: 0 }; rim.draw = (...what) => { window.rimSaid = { part: what[2].part, power: what[2].power }; return was(...what); };
    brainOpen();
  });
  await calm(1500);
  /* how much light there is right at the edge of the part, against the same picture without the line */
  const drawn = (part) => ev((at) => { const { made } = body3d.brainMade(), [, shape] = made.rimPieces.find(([one]) => one === at), much = shape.getAttribute('aIn').array; let whole = 0, half = 0; for (const v of much) { if (v > 250) whole += 1; else if (v > 5) half += 1; } return { whole, half, triangles: shape.index.count / 3 }; }, part);
  say((await ev('rimSaid.power')) === 0, 'nothing is picked: no line', await ev('rimSaid'));
  for (const part of [0, 1, 4, 7]) {
    await ev((at) => brainGo({ sel: at, note: null }), part); const ok = await page.waitForFunction((at) => rimSaid.part === at && rimSaid.power > 0.95, part, { timeout: 15000 }).then(() => true, () => false);
    const piece = await drawn(part); say(ok && piece.triangles > 100 && piece.whole > 50, `the line stands round part ${part}`, [await ev('rimSaid'), piece]);
    if (SHOTS) { await page.waitForTimeout(1500); await page.screenshot({ path: path.join(SHOTS, `clear-${desk ? 'computer' : 'phone'}-${part}.png`) }); }
  }
  /* said once */
  await ev(() => brainGo({ sel: 0, note: null })); await calm(700);
  const ties = () => ev(() => [...document.querySelectorAll('.brainList .bnLinkRow')].filter((row) => row.getClientRects().length).map((row) => row.textContent.trim()));
  say(!(await ties()).length, 'notes of one place are not under each other in its own list', await ties());
  await ev(() => brainGo({ sel: 0, note: 'a' })); await calm(1800);
  const open = await ties(); say(open.length === 1 && !/Projects/.test(open[0]), 'opened, its tie is there, without the place again', open);
  const on = await ev(() => ({ names: names.list.map((one) => [one.id, one.shown]), bead: body3d.brainBead('a') })); say(on.names.some(([id]) => id === 'a') && on.names.every(([id, shown]) => id !== 'a' || shown === '0'), 'the note you are at has no second name on the head', on);
  await ev(() => brainGo({ sel: 4, note: null })); await calm(600); const other = await ties(); say(other.some((words) => /Flowers/.test(words)), 'a tie to another place is there at once', other);
  /* the icons at the right */
  const tools = () => ev(() => [...document.querySelectorAll('.openTools .b3dTool')].filter((one) => one.getClientRects().length && getComputedStyle(one).visibility !== 'hidden').map((one) => { const { left, top, right, bottom } = one.getBoundingClientRect(); return { name: one.getAttribute('aria-label'), left, top, right, bottom, play: one.dataset.brief === 'play' }; }));
  say((await tools())[0]?.play && !(await ev("document.querySelectorAll('.brainList [data-mind=\"grow\"]').length")), 'the brief is the first of the icons, and no play anywhere', await tools());
  if (desk) {
    const all = await tools();
    for (const one of all) {
      await page.mouse.move(one.left + 18, one.top + 18); await page.waitForFunction((name) => Number(getComputedStyle([...document.querySelectorAll('.openTools .b3dTool')].find((it) => it.getAttribute('aria-label') === name), '::before').opacity) > 0.95, one.name, { timeout: 6000 }).catch(() => {});
      const tip = await ev((name) => { const button = [...document.querySelectorAll('.openTools .b3dTool')].find((it) => it.getAttribute('aria-label') === name), look = getComputedStyle(button, '::before'); return { words: look.content, light: Number(look.opacity), right: button.getBoundingClientRect().left - 0, wide: parseFloat(look.width) }; }, one.name);
      say(tip.words === `"${one.name}"` && tip.light > 0.9 && tip.right <= Math.min(...all.map((it) => it.left)) + 0.5, `${one.name}: said to the left, over no icon`, tip);
    }
    await page.mouse.move(60, 780);
  } else {
    /* at the sizes of phones, with a small and a tall box, in every part and when you look for something */
    const over = () => ev(() => { const box = (one) => one.getBoundingClientRect(), hit = [], shown = (one) => one.getClientRects().length; for (const tool of [...document.querySelectorAll('.openTools button')].filter(shown)) { const a = box(tool); for (const one of [...document.querySelectorAll('.brainOne header button, .brainOne .bnMemoryX, .brainOne .noteTick, .brainOne time')].filter(shown)) { const b = box(one); if (a.left + 9 < b.right - 6 && a.right - 9 > b.left + 6 && a.top + 9 < b.bottom - 10 && a.bottom - 9 > b.top + 10) hit.push([tool.getAttribute('aria-label'), one.getAttribute('aria-label') || one.className]); } } return hit; });
    for (const [width, height] of [[430, 740], [430, 932], [393, 660], [360, 640]]) {
      await page.setViewportSize({ width, height });
      for (const words of ['', 'one\ntwo\nthree\nfour\nfive']) { await page.fill('#draft', words); for (const at of [null, 1, 7, 'Sara']) { await ev((to) => brainGo(to === 'Sara' ? { sel: null, note: null, find: { query: to, tag: '' } } : { sel: to, note: null }), at); await page.waitForTimeout(340); const hit = await over(); say(!hit.length, `${width}x${height}, ${words ? 'tall' : 'small'} box, ${at}: nothing on top of an icon`, hit); } }
    }
    await page.fill('#draft', ''); await page.setViewportSize({ width: 430, height: 740 });
  }
  /* inside the brain the same */
  await ev(() => { document.activeElement?.blur(); brainGo({ sel: null, note: null }); insideOpen(); }); await page.waitForFunction('inside?.frame', null, { timeout: 40000 }); await calm(500);
  await ev(() => { brainGo({ sel: 1, note: null }); insideFly(1); }); say(await page.waitForFunction('inside.art.U.uSel.value[1] > 0.95', null, { timeout: 20000 }).then(() => true, () => false), 'inside: the part is lit, and its line with it');
  if (SHOTS) { await page.waitForTimeout(2500); await page.screenshot({ path: path.join(SHOTS, `clear-${desk ? 'computer' : 'phone'}-inside.png`) }); }
  await context.close();
};
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  for (const desk of [true, false]) await run(browser, desk).catch((error) => { fails += 1; console.log(`FAIL stopped: ${error.message.slice(0, 300)}`); });
  await browser.close();
  console.log(fails ? `Clear check: ${fails} things are wrong.` : 'Clear check passed: what is selected is outlined, nothing is said twice, and no icon lies on another.');
  process.exit(fails ? 1 : 0);
})();

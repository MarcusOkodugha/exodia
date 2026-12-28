// Letting go of the 3D body (Marcus, 30 Nov and 25 Dec: "if you let go carefully, the spinning should stop, and then I can
// make it spin again"). A careful let go stands still, also when the finger slips a little as it lifts, and stays so through
// redraws, Strength / Recovery, scrolling, picks and taps. Only a flick, or another page, sets it turning again. Real taps, finger and mouse.
// Needs three.js locally: THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/letgo-check.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const THREE = process.env.THREE_DIR;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Let go check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
const sessions = Array.from({ length: 12 }, (_, i) => ({ date: new Date(Date.now() - (i * 2 + 1) * 86400000).toISOString().slice(0, 10), exercises: [['Bench Press', 100], ['Squat', 140], ['Deadlift', 180]].map(([name, kg]) => ({ name, sets: [{ kg: String(kg), reps: '5' }] })) }));
const state = JSON.stringify({ version: 1, deviceId: 'letgo-check', name: 'Test', started: true, sessions, bests: {}, log: [], body: { kg: 90, sex: 'male', cm: 185, age: 30 } });
const TURN = Array(8).fill([10, 8]); /* px, ms: a flick, also when this machine sends the steps late */
const SLOWING = [[3, 12], [2, 12], [2, 14], [1, 14], [1, 16], [1, 16], [1, 16]];
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const fails = []; let checked = 0;
  await Promise.all(['finger', 'mouse'].map(async (by) => {
    const context = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: by === 'finger', serviceWorkers: 'block' });
    await context.addInitScript((saved) => { localStorage.setItem('exodia.v1', saved); localStorage.setItem('exodia.highlightsSeen', 'x'); for (const name of ['drawElements', 'drawArrays']) WebGL2RenderingContext.prototype[name] = () => {}; /* nothing painted: this is about time, not looks */ }, state);
    await context.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ admin: true, cursor: 1, sessions: [], meta: null }) }));
    await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, r.request().url().split('three@0.170.0/')[1])) }));
    const page = await context.newPage(), wait = (ms) => page.waitForTimeout(ms), run = (what) => page.evaluate(what);
    await page.goto(`${process.env.BASE}/#/trends`); await page.waitForSelector('.body3dSlot canvas', { state: 'attached', timeout: 60000 });
    await page.waitForFunction("body3d?.brainState().ready", null, { timeout: 60000 }).catch(() => {}); await wait(1000);
    const show = () => run(() => document.querySelector('.body3dSlot').scrollIntoView({ block: 'center' })); await show(); await wait(400);
    const cdp = await context.newCDPSession(page), NAMES = { down: ['touchStart', 'mousePressed'], move: ['touchMove', 'mouseMoved'], up: ['touchEnd', 'mouseReleased'] };
    /* each step carries its own time, so a busy machine measures the same finger */
    const send = (what, x, y, timestamp) => (by === 'finger' ? cdp.send('Input.dispatchTouchEvent', { type: NAMES[what][0], touchPoints: what === 'up' ? [] : [{ x, y }], timestamp }) : cdp.send('Input.dispatchMouseEvent', { type: NAMES[what][1], x, y, button: 'left', buttons: what === 'up' ? 0 : 1, clickCount: 1, timestamp }));
    const drag = async (...steps) => { const side = steps.length > 1 ? 30 : 4; /* a tap goes well beside the figure */ const box = await page.locator('.body3dSlot').boundingBox(), y = box.y + box.height / 2; let x = box.x + side; let at = Date.now() / 1000 - steps.reduce((sum, [, ms]) => sum + ms, 0) / 1000; await send('down', x, y, at); for (const [dx, ms] of steps) { x += dx; at += 0.001; if (dx) await send('move', x, y, at); await wait(ms); at += ms / 1000; } await send('up', x, y, at); };
    const angle = () => run(() => body3d.debug.state().angle);
    const see = async (what, wanted) => { await wait(500); const from = await angle(); await wait(400); const turns = Math.abs(await angle() - from) > 0.02; checked++; if (turns !== wanted) fails.push(`${by}: ${what}: it ${turns ? 'turns' : 'stands still'}`); };
    const rest = () => drag(...TURN, [0, 200]);
    /* Scrolling the page beside the figure never stops it, and never starts one that stands still (Marcus, 26 Dec). Up and down, a full second, on the figure's own strip and off it. */
    const scroll = async (what, wanted, off = false) => {
      await show(); await wait(400); const box = await page.locator('.body3dSlot').boundingBox(), x = box.x + 14, top = () => run(() => Math.max(scrollY, document.getElementById('app')?.scrollTop || 0));
      let y = off ? box.y - 40 : box.y + box.height / 2; const start = await top(), seen = []; let moved = 0;
      if (by === 'finger') await send('down', x, y, Date.now() / 1000);
      for (let i = 0; i < 40; i++) { const step = Math.floor(i / 10) % 2 ? 7 : -7; y += step; if (by === 'finger') await send('move', x + i % 3, y, Date.now() / 1000); else await cdp.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y: box.y + box.height / 2, deltaX: 0, deltaY: -step * 2 }); await wait(16); if (i >= 8) seen.push(await angle()); moved = Math.max(moved, Math.abs(await top() - start)); }
      if (by === 'finger') await send('up', x, y, Date.now() / 1000);
      checked++; if (moved < 10 && (by === 'mouse' || off)) { /* a finger on the figure's own strip never moves the page (v458) */ fails.push(`${by}: ${what}: the page did not scroll`); return; }
      const longest = seen.reduce((s, a, i) => (i && Math.abs(a - seen[i - 1]) < 1e-4 ? { run: s.run + 1, most: Math.max(s.most, s.run + 1) } : { run: 0, most: s.most }), { run: 0, most: 0 }).most, went = Math.abs(seen.at(-1) - seen[0]);
      if (process.env.PRINT) console.log(by, what, `scrolled ${Math.round(moved)} px, turned ${went.toFixed(3)}, longest still ${longest} of ${seen.length}`);
      if (wanted ? went < 0.05 || longest > 6 : went > 0.02) fails.push(`${by}: ${what}: ${wanted ? 'it stops' : 'it starts turning'} while the page scrolls (${went.toFixed(3)})`);
    };
    await scroll('scrolling beside it while it turns by itself', true); await scroll('scrolling above it', true, true);
    await drag(...TURN); await scroll('scrolling beside it after a flick', true); await see('after that scroll', true);
    /* one swipe as a thumb makes it, in a slant or very short (Marcus's yes, 26 Dec); a real turn, held and let go, still stops it */
    if (by === 'finger') for (const [what, dx, dy, turns] of [['a slanted swipe', 65, -104, true], ['a slanted swipe back', 30, 90, true], ['a swipe of 7 px', 0, -7, true], ['a turn with some height, held', 120, -20, false], ['a turn there and back, held', 0, -14, false]]) {
      await show(); await drag(...TURN); await wait(300); const box = await page.locator('.body3dSlot').boundingBox(), x = box.x + 30, y = box.y + box.height * 0.55, steps = Math.max(2, Math.round(Math.hypot(dx, dy) / 8)); await send('down', x, y, Date.now() / 1000);
      if (!dx && !turns) for (const away of [20, 40, 60, 40, 20]) { await send('move', x + away, y, Date.now() / 1000); await wait(16); }
      for (let i = 1; i <= steps; i++) { await send('move', x + dx * (i / steps) ** 1.4, y + dy * i / steps, Date.now() / 1000); await wait(16); }
      if (!turns) await wait(200); await send('up', x + dx, y + dy, Date.now() / 1000); await see(what, turns);
    }
    await rest(); await scroll('scrolling beside one put down by hand', false); await see('put down, after a scroll', false);
    await drag(...TURN); await see('a flick', true);
    await rest(); await see('stop, then let go', false);
    await drag(...TURN); await see('a flick after a rest', true);
    await drag(...TURN, [0, 100], ...SLOWING); await see('slow down and let go', false);
    await drag(...TURN); await wait(100); await drag(...TURN, [0, 150], [2, 8], [1, 8]); await see('a slip of 3 px while lifting', false);
    for (const [what, act] of [['the page redraws', () => render()], ['Recovery', () => { view.muscleMode = 'recovery'; render(); }], ['Strength', () => { view.muscleMode = 'strength'; render(); }], ['a muscle picked and let go', () => { pickMuscle('chest'); setTimeout(() => pickMuscle(null), 200); }], ['CNS on and off', () => { pickMuscle('brain'); setTimeout(() => pickMuscle(null), 200); }], ['a scroll', () => { scrollBy(0, 60); setTimeout(() => scrollBy(0, -60), 150); }]]) { await rest(); await run(act); await see(`resting, then ${what}`, false); }
    await show(); await drag(...TURN); await see('a flick at the end', true);
    await drag([0, 60]); await run(() => pickMuscle(null)); await see('a tap beside', false); await run(() => render()); await see('a tap beside, then a redraw', false);
    await rest(); await run(() => { location.hash = '#/'; }); await wait(700); await run(() => { location.hash = '#/trends'; }); await wait(1200); await show(); await see('another page and back', true);
    /* Full screen it always sets off by itself, and a picked muscle never stops it (Marcus, 28 Dec: "I open the view in full screen, and I have to start spinning it") */
    const open = async () => { await run(() => { body3d.expand(0); view.body3dOpen = true; drawOver(); }); await wait(700); }, shut = async () => { await page.locator('.body3dClose').click(); await wait(900); await show(); };
    await drag([0, 60]); await run(() => { location.hash = '#/'; }); await wait(700); await run(() => { location.hash = '#/trends'; }); await wait(1200); await show(); await see('a tap beside, then another page and back', true);
    await run(() => pickMuscle('chest')); await wait(900); await see('a muscle picked', true); await run(() => pickMuscle('quads')); await wait(900); await see('another muscle picked', true); await run(() => pickMuscle(null)); await see('the muscle let go', true); await run(() => { muscleShow('chest'); }); await wait(900); await see('the mouse on a muscle\'s row', true); await run(() => { muscleShow(null); });
    await run(() => pickMuscle('chest')); await drag(...TURN); await see('a flick with a muscle picked', true); await drag([0, 60]); await see('then a tap beside', false); await run(() => pickMuscle(null)); await see('and the muscle let go', false); await drag(...TURN); await drag([0, 60]); await see('one more tap beside', false);
    await open(); await see('stopped by a tap, then full screen', true); await shut(); await rest(); await open(); await see('put down by hand, then full screen', true); await shut();
    await run(() => pickMuscle('chest')); await open(); await see('full screen with a muscle picked', true); await run(() => pickMuscle('quads')); await wait(900); await see('a muscle picked in full screen', true); await rest(); await run(() => pickMuscle('chest')); await see('put down in full screen, then a muscle picked', false); await run(() => pickMuscle(null)); await shut(); await drag(...TURN);
    /* Two fingers on a trackpad (Marcus, 27 Dec: "spin the dude with two fingers normally", "don't break anything, scrolling"): sideways turns it wherever it stands and
       it stands still there, the page doesn't move; up and down scrolls the page as before, also in a slant, also right after a turn, and never stops one that turns. */
    if (by === 'mouse') {
      const top = () => run(() => scrollY + (document.getElementById('app')?.scrollTop || 0) + (document.querySelector('.right')?.scrollTop || 0)) /* the right side scrolls by itself */, it = (beside) => run(`(${beside ? 'bodyBeside' : 'body3d'}).debug.state().angle`);
      const swipe = async (steps, spot) => { for (const [dx, dy] of steps) { await cdp.send('Input.dispatchMouseEvent', { type: 'mouseWheel', ...spot, deltaX: dx, deltaY: dy }); await wait(16); } };
      const good = (ok, what) => { checked++; if (!ok) fails.push(`two fingers: ${what}`); };
      const SIDE = Array(12).fill([12, 1]), UP = [[1, 0], [1, 3], ...Array(12).fill([4, 14]), [1, 1], [1, 0], [1, 0]];
      const turn = async (where, spot, beside) => {
        await wait(250); const from = await it(beside), stood = await top(), hash = await run(() => location.hash); await swipe(SIDE, spot); await wait(150); const to = await it(beside); await wait(500); const later = await it(beside);
        good(to < from - 0.6 && to > from - 1.2, `${where}: sideways turned it ${(to - from).toFixed(2)}, not about -0.86`); good(Math.abs(later - to) < 0.01, `${where}: it goes on after the fingers stopped`);
        good(await top() === stood && await run(() => location.hash) === hash, `${where}: the page moved under a turn`);
      };
      const spotOf = async (what) => { const box = await page.locator(what).first().boundingBox(); return { x: box.x + box.width / 2 + 60, y: box.y + box.height * 0.45 }; };
      await page.setViewportSize({ width: 1440, height: 900 }); await wait(900);
      for (const [where, hash, slot, beside] of [['Trends', '#/trends', '.body3dSlot:not([data-beside])', false], ['beside Home', '#/', '[data-beside]', true]]) {
        await run(`location.hash = ${JSON.stringify(hash)}`); await page.waitForSelector(`${slot} canvas`, { state: 'attached', timeout: 60000 }); await wait(1500);
        const show = () => run(`document.querySelector(${JSON.stringify(slot)}).scrollIntoView({ block: 'center' })`); await show(); await wait(400);
        const slant = async (what, turns) => { await show(); await wait(400); const spot = await spotOf(slot), start = await top(), a = await it(beside); await swipe(UP, spot); await wait(100); const moved = Math.abs(await top() - start), b = await it(beside); await wait(400); const c = await it(beside);
          good(moved > 60, `${where}: ${what}: the page scrolled ${moved} px`); good(turns ? Math.abs(c - b) > 0.02 : Math.abs(c - a) < 0.01, `${where}: ${what}: the scroll ${turns ? 'stopped it' : 'turned it'}`); };
        await slant('a scroll in a slant while it turns', true); await show(); await wait(400); await turn(where, await spotOf(slot), beside); await slant('a scroll right after a turn', false);
      }
      await run(() => { location.hash = '#/trends'; }); await page.waitForSelector('.body3dSlot:not([data-beside]) canvas', { state: 'attached' }); await wait(1200); await run(() => { body3d.expand(0); view.body3dOpen = true; drawOver(); }); await wait(1200);
      await turn('full screen', { x: 720, y: 400 }, false);
    }
    await context.close();
  }));
  await browser.close();
  if (fails.length) { console.log(`Let go check failed:\n  ${fails.join('\n  ')}`); process.exit(1); }
  console.log(`Let go check passed: ${checked} ways, a careful let go stands still until a flick, and scrolling the page never stops one that turns.`);
})().catch((error) => { console.log(`Let go check failed: ${error.message}`); process.exit(1); });

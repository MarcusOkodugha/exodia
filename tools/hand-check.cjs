// Hand mode check (Marcus, 2 Dec: turning by hand was choppy on a MacBook). The camera gives the tracker 30 frames a
// second, the screen draws 60 or 120: a figure moved only when a camera frame lands stands still in between, and that
// reads as stutter. This feeds steer() at camera speed with a steady hand and fails if the figure stalls or jumps
// between screen frames. It also runs the hand gestures on made-up hand points, so a change to one move can't quietly
// break another. Needs three.js locally: THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/hand-check.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const THREE = process.env.THREE_DIR;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Hand check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, hasTouch: true });
  const sessions = Array.from({ length: 30 }, (_, i) => ({ date: new Date(Date.now() - (i + 1) * 86400000 * 2).toISOString().slice(0, 10), exercises: [['Bench Press', 100], ['Squat', 140], ['Deadlift', 180], ['Overhead Press', 60], ['Barbell Row', 90]].map(([name, kg]) => ({ name, sets: [{ kg: String(kg), reps: '5' }] })) }));
  await page.addInitScript((data) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.handGuide4', '3'); }, JSON.stringify({ version: 1, deviceId: 'hand-check', name: 'Hand test', started: true, sessions, bests: {}, log: [], body: { kg: 90, sex: 'male', cm: 185, age: 30 } }));
  await page.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ admin: true, cursor: 1, sessions: [], meta: null }) }));
  await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  await page.goto(`${process.env.BASE}/#/trends`);
  await page.waitForSelector('.body3dSlot canvas', { state: 'attached', timeout: 60000 });
  await page.waitForTimeout(2500);
  await page.evaluate(() => document.querySelector('.body3dSlot').scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(500);
  // Software WebGL here is far slower than a real GPU: a small figure keeps the screen at its full frame rate, so the
  // check measures the steering, not this machine's drawing.
  await page.evaluate(() => { const slot = document.querySelector('.body3dSlot'); slot.style.width = '60px'; slot.style.height = '90px'; window.dispatchEvent(new Event('resize')); });
  await page.waitForTimeout(500);
  console.log('Canvas', JSON.stringify(await page.evaluate(() => { const s = body3d.debug.state(); return [s.W, s.H, s.dpr, s.calls]; })));
  const fails = [];
  // 1. A steady hand that reaches the page only every third screen frame (a 30 fps camera on a 90-120 Hz screen):
  // every screen frame should still move the figure a similar step. Counted in frames, not ms, so a slow test machine
  // judges the same thing as a fast one.
  // Every frame counts as one of a 60 Hz screen: a machine that draws the figure 11 times a second made the pause between two
  // camera frames so long that the app rightly took the hand for stopped (23 Dec: v786 failed that way in one session and passed in another).
  await page.evaluate(() => {
    const clock = performance.now.bind(performance), frame = window.requestAnimationFrame.bind(window);
    let now = clock(), last = 0;
    window.realClock = () => { delete performance.now; window.requestAnimationFrame = frame; };
    performance.now = () => now;
    window.requestAnimationFrame = (then) => frame((at) => { if (at !== last) { last = at; now += 1000 / 60; } then(now); });
  });
  const turn = await page.evaluate(() => new Promise((done) => {
    const angles = []; let a0 = body3d.angleNow(), n = 0;
    const frame = () => { if (n % 3 === 0) { a0 += 0.06; body3d.steer(a0); } angles.push(body3d.debug.state().angle); if (++n < 75) requestAnimationFrame(frame); else done(angles); };
    requestAnimationFrame(frame);
  }));
  const steps = turn.slice(12).map((a, i, all) => (i ? a - all[i - 1] : null)).filter((d) => d !== null);
  const mean = steps.reduce((s, d) => s + d, 0) / steps.length;
  const stalls = steps.filter((d) => d < mean * 0.35).length / steps.length, jumps = steps.filter((d) => d > mean * 2.2).length / steps.length;
  if (steps.length < 50) fails.push(`only ${steps.length} frames in 75: the check can't judge smoothness`);
  console.log(`Turn: ${steps.length} frames, stalled ${Math.round(stalls * 100)} %, jumped ${Math.round(jumps * 100)} % (limits 5 %, 5 %)`);
  if (stalls > 0.05 || jumps > 0.05) fails.push('turning by hand is not smooth');
  // 1b. A quick turn with a slow camera (Marcus, 2 Dec: "turns 15 degrees and stops, 15 and stops"): a hand reading
  // every 6th screen frame (10 a second, a dim room) and big steps. The figure must still move on every frame.
  const slow = await page.evaluate(() => new Promise((done) => {
    const angles = []; let a0 = body3d.angleNow(), n = 0;
    const frame = () => { if (n % 6 === 0) { a0 += 0.26; body3d.steer(a0); } angles.push(body3d.debug.state().angle); if (++n < 90) requestAnimationFrame(frame); else done(angles); };
    requestAnimationFrame(frame);
  }));
  await page.evaluate(() => window.realClock());
  const slowSteps = slow.slice(18).map((a, i, all) => (i ? a - all[i - 1] : null)).filter((d) => d !== null);
  const slowMean = slowSteps.reduce((sum, d) => sum + d, 0) / slowSteps.length, slowStalls = slowSteps.filter((d) => d < slowMean * 0.35).length / slowSteps.length;
  console.log(`Quick turn, slow camera: stalled ${Math.round(slowStalls * 100)} % of frames (limit 12 %; the old glide stalled 32-49 %)`);
  if (slowStalls > 0.12) fails.push('a quick turn with a slow camera stops and starts');
  // 2. The hand stops: the figure stops right where the hand left it (no drift, no overshoot).
  const after = await page.evaluate(() => new Promise((done) => { const aim = body3d.angleNow(); setTimeout(() => done([aim, body3d.debug.state().angle]), 900); }));
  if (Math.abs(after[0] - after[1]) > 0.002) fails.push(`the figure kept moving after the hand stopped (${(after[1] - after[0]).toFixed(3)} rad)`);
  // 2b. Train together holds everyone facing one way and redraws often: hands must still turn them (2 Dec).
  const held = await page.evaluate(() => new Promise((done) => { body3d.setMode({ pick: true, face: 0 }); const aim = body3d.angleNow() + 1.2; body3d.steer(aim); let n = 0;
    const redraw = setInterval(() => { body3d.setMode({ pick: true, face: 0 }); if (++n > 8) { clearInterval(redraw); const got = body3d.debug.state().angle; body3d.setMode({ pick: false }); done([aim, got]); } }, 60); }));
  console.log(`Turn while a page holds the facing: aim ${held[0].toFixed(2)}, got ${held[1].toFixed(2)}`);
  if (Math.abs(held[0] - held[1]) > 0.05) fails.push('hands could not turn figures held facing one way (Train together)');
  // 3. Gestures on made-up hand points (handsGesture in 13-friends): each pose means one thing only.
  const poses = await page.evaluate(() => typeof handsPose === 'function' ? handsPoseSelfTest() : null);
  if (poses) { console.log(`Poses: ${poses.passed}/${poses.total}`); if (poses.passed !== poses.total) fails.push(`hand poses: ${poses.failed.join(', ')}`); }
  // 3b. The moves end to end, the Apple Vision Pro way (2 Dec), on made-up camera frames: pinch and drag down fast and
  // let go: the muscles glide by in order and settle on one, zoomed to; a sideways throw keeps everyone spinning;
  // pinch twice: everything back; a peace sign switches Strength and Recovery.
  const flow = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const open = (dx = 0, dy = 0) => handsFake(['out', 'out', 'out', 'out'], false, dx, dy), pinch = (dx = 0, dy = 0) => handsFake(['half', 'out', 'out', 'out'], true, dx, dy);
    const send = (list) => handsApply({ landmarks: list, handedness: list.map((_, i) => [{ categoryName: i ? 'Right' : 'Left' }]) });
    const feed = async (make, ms) => { const start = performance.now(); let t; while ((t = performance.now() - start) < ms) { const one = make(t / ms); send(Array.isArray(one[0]) ? one : [one]); await sleep(33); } };
    hands = { on: true, key: '', last: [], pinched: {}, activeAt: performance.now() };
    view.musclePick = null; const seen = [];
    const watch = setInterval(() => { if (view.musclePick && seen.at(-1) !== view.musclePick) seen.push(view.musclePick); }, 10);
    /* point one finger and hold: the muscles go by in order; both hands open: it stops on one, no zoom */
    const point = () => handsFake(['out', 'down', 'down', 'down']);
    const z0 = body3d.zoomNow(); await feed(point, 3900) /* the brain first, where you have it (22 Dec) */; await feed(() => [open(-0.15), open(0.15)], 300); send([]); await sleep(1200);
    const settled = view.musclePick, zoomed = body3d.zoomNow() - z0;
    await feed(() => open(-0.2), 200); await feed(() => pinch(-0.2), 200); await feed((u) => pinch(-0.2 + u * 0.25), 180);
    const grab = hands.grab; send([open(0.05)]); await sleep(40); await feed(() => pinch(0.05), 100); const kept = hands.grab === grab; /* the camera loses the pinch for a frame */
    
    /* from the throw itself (what the figure still had to catch up before it is not a throw), for half a second as the figure
       counts it: it takes at most 50 ms a frame, so a slow machine needs longer for the same turn */
    let a0 = null, own = 0, before = 0; const { throwSpin } = body3d;
    const count = (at) => { own += Math.max(0, Math.min(50, at - before)); before = at; if (own < 500) requestAnimationFrame(count); };
    body3d.throwSpin = (...all) => { throwSpin(...all); if (a0 === null) { a0 = body3d.debug.state().angle; before = performance.now(); requestAnimationFrame(count); } };
    for (const start = performance.now(); own < 500 && performance.now() - start < 6000;) await feed(() => open(0.05), 30);
    body3d.throwSpin = throwSpin;
    const spun = a0 === null ? 0 : Math.abs(body3d.debug.state().angle - a0);
    await feed(() => pinch(0.05), 120); await feed(() => open(0.05), 120); await feed(() => pinch(0.05), 120); await feed(() => open(0.05), 1000);
    const reset = [view.musclePick, body3d.zoomNow()];
    const mode = view.muscleMode; await feed(() => handsFake(['out', 'out', 'down', 'down']), 700); await feed(() => open(), 400); const peaced = view.muscleMode;
    view.muscleMode = 'strength'; render(); const mode2 = view.muscleMode; await feed(() => pinch(0.05, -0.15), 200); await feed((u) => pinch(0.05, -0.15 + u * 0.25), 400); await feed(() => open(0.05, 0.1), 500); const pulled = [mode2, view.muscleMode];
    clearInterval(watch); handsStop();
    return { pulled, kept, order: MUSCLES.map(([key]) => key), seen, settled, zoomed, spun, reset, modes: [mode, peaced] };
  });
  console.log(`Moves: pointed ${flow.seen.join(' > ')}, caught ${flow.settled} (zoom change ${flow.zoomed.toFixed(2)}), throw spun ${flow.spun.toFixed(2)} rad after letting go, double pinch ${flow.reset[0]} zoom ${flow.reset[1].toFixed(2)}, peace ${flow.modes.join(' > ')}`);
  if (flow.seen.filter((key) => key !== 'brain').slice(0, 3).join() !== 'traps,shoulders,rearDelts' || flow.seen.indexOf('brain') > 0) fails.push('pointing did not scroll traps, shoulders, rear delts');
  if (!flow.settled || flow.settled !== flow.seen.at(-1) && flow.settled !== flow.seen.at(-2)) fails.push('two open hands did not stop on the muscle showing');
  if (Math.abs(flow.zoomed) > 0.01) fails.push('picking a muscle zoomed in (Marcus: no auto zoom)');
  if (!flow.kept) fails.push('a pinch lost for one camera frame let go and caught again (turn, stop, turn)');
  if (flow.spun < 0.2) fails.push('a thrown turn did not keep spinning');
  if (flow.reset[0] !== null || Math.abs(flow.reset[1] - 1) > 0.01) fails.push('pinching twice did not reset');
  if (flow.modes[0] === flow.modes[1]) fails.push('a peace sign did not switch Strength / Recovery');
  if (flow.pulled[0] === flow.pulled[1]) fails.push('pinch and pull down did not switch Strength / Recovery');
  await page.evaluate(() => { if (view.muscleMode !== 'strength') document.querySelector('.anatomySwitch [data-mode="strength"]')?.click(); });
  await page.waitForTimeout(400);
  // 4. Phone (Marcus, 2 Dec): a tapped muscle's info stays open and in place through redraws (sync, clock) and a tap on it.
  await page.evaluate(() => { const slot = document.querySelector('.body3dSlot'); slot.style.width = ''; slot.style.height = ''; });
  await page.locator('.muscleRow[data-muscle="shoulders"]').first().click();
  await page.waitForTimeout(500);
  const before = await page.evaluate(() => document.querySelector('.b3dWhy.on')?.getBoundingClientRect().top ?? null);
  await page.evaluate(() => { render(); render(); });
  await page.waitForTimeout(100);
  await page.locator('.b3dWhy').first().click({ position: { x: 20, y: 20 } }).catch(() => {});
  await page.waitForTimeout(400);
  const kept = await page.evaluate(() => ({ top: document.querySelector('.b3dWhy.on')?.getBoundingClientRect().top ?? null, count: document.querySelectorAll('.b3dWhy').length }));
  console.log(`Muscle info: open ${before !== null}, after redraws and a tap ${kept.top !== null} (${kept.count}), moved ${kept.top === null || before === null ? '-' : Math.round(kept.top - before)} px`);
  if (before === null) fails.push('a tapped muscle opened no info');
  else if (kept.top === null || kept.count !== 1 || Math.abs(kept.top - before) > 1) fails.push('the muscle info closed or moved by itself');
  // 5. Total and Symmetry under the list (2 Dec): a tap on a cell opens what they mean; the clock moves their numbers.
  await page.locator('.sumCell').first().click();
  await page.waitForTimeout(400);
  const why = await page.evaluate(() => Boolean(document.querySelector('.sumWhy.on')));
  /* the clock's own strip is there for friends only; with the betas it opens the one timeline (timeline-check) */
  await page.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ admin: false, cursor: 1, sessions: [], meta: null }) }));
  await page.goto('about:blank'); await page.goto(`${process.env.BASE}/#/trends`); await page.waitForSelector('.sumCell b', { timeout: 60000 }); await page.waitForTimeout(1500);
  const clock = await page.evaluate(async () => { const before = document.querySelector('.sumCell b')?.textContent; view.growOpen = growKey(); render(); await new Promise((r) => setTimeout(r, 600)); const days = growDays(); growShow(days[0]); return [before, document.querySelector('.sumCell b')?.textContent, document.querySelectorAll('.sumCells').length]; });
  console.log(`Total cells: tap opens info ${why}, clock ${clock[0]} -> ${clock[1]} (${clock[2]} set)`);
  if (!why) fails.push('a tap on Total opened nothing');
  if (clock[2] !== 1 || clock[0] === clock[1]) fails.push('the clock did not move Total');
  await browser.close();
  if (fails.length) { console.log(`Hand check failed: ${fails.join('; ')}`); process.exit(1); }
  console.log('Hand check passed.');
})();

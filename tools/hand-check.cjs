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
  await page.addInitScript((data) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.handGuideShown', '3'); }, JSON.stringify({ version: 1, deviceId: 'hand-check', name: 'Hand test', started: true, sessions, bests: {}, log: [], body: { kg: 90, sex: 'male', cm: 185, age: 30 } }));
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
  // 2. The hand stops: the figure stops right where the hand left it (no drift, no overshoot).
  const after = await page.evaluate(() => new Promise((done) => { const aim = body3d.angleNow(); setTimeout(() => done([aim, body3d.debug.state().angle]), 300); }));
  if (Math.abs(after[0] - after[1]) > 0.002) fails.push(`the figure kept moving after the hand stopped (${(after[1] - after[0]).toFixed(3)} rad)`);
  // 3. Gestures on made-up hand points (handsGesture in 13-friends): each pose means one thing only.
  const poses = await page.evaluate(() => typeof handsPose === 'function' ? handsPoseSelfTest() : null);
  if (poses) { console.log(`Poses: ${poses.passed}/${poses.total}`); if (poses.passed !== poses.total) fails.push(`hand poses: ${poses.failed.join(', ')}`); }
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
  const clock = await page.evaluate(async () => { const before = document.querySelector('.sumCell b')?.textContent; view.growOpen = growKey(); render(); await new Promise((r) => setTimeout(r, 600)); const days = growDays(); growShow(days[0]); return [before, document.querySelector('.sumCell b')?.textContent, document.querySelectorAll('.sumCells').length]; });
  console.log(`Total cells: tap opens info ${why}, clock ${clock[0]} -> ${clock[1]} (${clock[2]} set)`);
  if (!why) fails.push('a tap on Total opened nothing');
  if (clock[2] !== 1 || clock[0] === clock[1]) fails.push('the clock did not move Total');
  await browser.close();
  if (fails.length) { console.log(`Hand check failed: ${fails.join('; ')}`); process.exit(1); }
  console.log('Hand check passed.');
})();

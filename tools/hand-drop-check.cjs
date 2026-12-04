// Fast turn by hand (Marcus, 4 Dec: "they freeze up sometimes when I turn quickly"): the tracker loses the pinch for a
// few camera frames on a fast move, or swaps left and right. The figures must keep turning the whole time the hand
// moves: no catch, no stop, no new start. Runs the real hand code (13-friends) on made-up camera frames at 30 a second
// with a stand-in figure, so it needs no 3D and no fast machine. Use: sh tools/with-server.sh node tools/hand-drop-check.cjs
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 393, height: 852 } });
  await page.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await page.goto(`${process.env.BASE}/#/`); await page.waitForTimeout(800);
  const out = await page.evaluate(() => {
    let clock = 1000; performance.now = () => clock;
    /* the figure, reduced to what the hand code drives: an angle that steer() sets and a throw spins until caught */
    let angle = 0, spin = 0, caught = 0;
    body3d = { steer: (a) => { if (a !== undefined) { angle = a; spin = 0; } }, angleNow: () => angle, zoomNow: () => 1, throwSpin: (v) => { spin = v; }, catchSpin: () => { spin = 0; caught += 1; }, letGo() {}, reset() {}, debug: { state: () => ({ angle }) } };
    const pinch = (dx) => handsFake(['half', 'out', 'out', 'out'], true, dx, 0);
    const run = (drops, swap) => {
      hands = { on: true, key: '', last: [], pinched: {}, activeAt: clock, filters: {} }; angle = 0; spin = 0; caught = 0;
      let stalls = 0, prev = 0;
      for (let f = 0; f < 45; f++) {
        clock += 33;
        const dx = -0.3 + f * 0.0133; /* a quick, steady sweep: 60 % of the camera's width in 1.5 s */
        const lost = drops.includes(f);
        handsApply(lost ? { landmarks: [], handedness: [] } : { landmarks: [pinch(dx)], handedness: [[{ categoryName: swap && f > 22 ? 'Right' : 'Left' }]] });
        angle += spin * 33 / 16.7; /* a throw turns the figure on the screen's own frames */
        if (f > 4 && f < 44 && Math.abs(angle - prev) < 1e-4) stalls += 1;
        prev = angle;
      }
      return { stalls, caught, angle: +angle.toFixed(2) };
    };
    return { clean: run([]), drop5: run([20, 21, 22, 23, 24]), drop2: run([15, 16]), swap: run([], true) };
  });
  await browser.close();
  console.log(JSON.stringify(out));
  const fails = Object.entries(out).filter(([name, r]) => name !== 'clean' && (r.stalls > out.clean.stalls || r.caught > out.clean.caught)).map(([name, r]) => `${name}: stood still ${r.stalls} frames (clean ${out.clean.stalls}), caught ${r.caught - out.clean.caught} more time(s)`);
  if (fails.length) { console.log(`Hand drop check failed: ${fails.join('; ')}`); process.exit(1); }
  console.log('Hand drop check passed: a quick turn never stops when the tracker loses or swaps the hand.');
})();

// Phone sideways (3 Dec, Marcus's screenshot): opened while turned, iOS can report a stale window width for a moment,
// and the turned page filled only a third of the screen. The page must fill the whole screen, normal and stale.
// Use: sh tools/with-server.sh node tools/turn-check.cjs
const { chromium } = require('playwright');
const sessions = Array.from({ length: 4 }, (_, i) => ({ date: new Date(Date.now() - (i + 1) * 172800000).toISOString().slice(0, 10), exercises: [{ name: 'Bench Press', sets: [{ kg: '100', reps: '5' }] }] }));
const state = JSON.stringify({ version: 1, deviceId: 'turn-check', name: 'Test', started: true, sessions, bests: {}, log: [], body: { kg: 90, sex: 'male', cm: 185, age: 30 } });
(async () => {
  const browser = await chromium.launch();
  const fails = [];
  for (const angle of [90, 270]) for (const stale of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 852, height: 393 }, screen: { width: 393, height: 852 }, isMobile: true, hasTouch: true });
    await page.addInitScript(([saved, angle, stale]) => {
      localStorage.setItem('exodia.v1', saved); localStorage.setItem('exodia.highlightsSeen', 'x');
      Object.defineProperty(screen, 'orientation', { value: Object.assign(new EventTarget(), { angle, type: 'landscape-primary' }) });
      if (stale) Object.defineProperty(window, 'innerWidth', { get: () => (performance.now() < 400 ? 300 : 852), configurable: true });
    }, [state, angle, stale]);
    await page.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ cursor: 1, sessions: [], meta: null }) }));
    await page.goto(`${process.env.BASE}/#/`); await page.waitForTimeout(1500);
    const box = await page.evaluate(() => { const r = document.body.getBoundingClientRect(); return { turned: document.documentElement.classList.contains('turned'), w: Math.round(r.width), h: Math.round(r.height) }; });
    const name = `angle ${angle}${stale ? ', stale width at launch' : ''}`;
    if (!box.turned) fails.push(`${name}: the page did not turn`);
    else if (box.w < 850 || box.h < 390) fails.push(`${name}: the page fills ${box.w} x ${box.h} of 852 x 393`);
    await page.close();
  }
  await browser.close();
  if (fails.length) { console.log(`Turn check failed: ${fails.join('; ')}`); process.exit(1); }
  console.log('Turn check passed: phone sideways fills the screen both ways, also with a stale width at launch.');
})();

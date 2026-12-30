// The box stands on the iPhone's keyboard while you type in it (Marcus, 30 Dec: "Cant se promt box whilt typing"), also when the
// phone leaves out the keyboard's last movement. The keyboard is made up here: only a real iPhone shows the real one.
//   sh tools/with-server.sh node tools/keyboard-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails++; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, more); };
const LOG = JSON.stringify({ version: 1, deviceId: 'keyboard-check', name: 'Keyboard test', started: true, bests: {}, log: [], sessions: Array.from({ length: 12 }, (_, i) => ({ date: new Date(Date.now() - (i * 2 + 1) * 864e5).toISOString().slice(0, 10), exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] })) });
(async () => {
  const browser = await chromium.launch();
  for (const [width, height] of [[393, 852], [320, 568]]) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, colorScheme: 'dark', serviceWorkers: 'block' }), page = await context.newPage(), wait = (ms) => page.waitForTimeout(ms);
    page.on('pageerror', (error) => say(false, `${width}: error: ${error.message}`));
    await context.addInitScript((data) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); }, LOG);
    await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
    await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"cursor":1,"sessions":[],"meta":null}' }));
    await page.goto(`${process.env.BASE}/#/`); await page.waitForFunction('window.__exodiaBooted && document.getElementById("draft")'); await wait(600);
    /* tall: the keyboard; pan: how far the phone moved what you see; told: whether it says so */
    const pad = (tall, pan, told) => page.evaluate(([px, up, tell]) => { for (const [name, get] of [['height', () => innerHeight - px], ['offsetTop', () => up]]) Object.defineProperty(visualViewport, name, { configurable: true, get }); if (tell) visualViewport.dispatchEvent(new Event('resize')); }, [tall, pan, told]);
    const gap = () => page.evaluate(() => Math.round(visualViewport.offsetTop + visualViewport.height - document.querySelector('.dock').getBoundingClientRect().bottom));
    const type = () => page.evaluate(() => document.getElementById('draft').focus()), away = async () => { await page.evaluate(() => document.activeElement.blur()); await pad(0, 0, true); await wait(700); };
    const tall = height > 600 ? 345 : 260;
    const stands = async (what) => { const now = await gap(); say(Math.abs(now) <= 2, `${width}: the box stands on the keyboard ${what}`, `${now} px off`); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${width}-${what.replace(/\W+/g, '-')}.png` }); };
    await type(); await pad(tall, 0, true); await wait(100); await stands('as it opens'); await wait(1700); await stands('a while later');
    await page.evaluate(() => render()); await wait(100); await stands('after a redraw'); await away(); await stands('at the foot again');
    await type(); await pad(tall, tall, true); await wait(100); await pad(tall, 0, false); await wait(1700); await stands('when what you see moved back untold'); await away();
    await type(); await pad(120, 0, true); await wait(100); await pad(tall, 0, false); await wait(1700); await stands('when it grew untold'); await away();
    await type(); await pad(tall, 0, false); await wait(1700); await stands('when it opened untold'); await away(); await stands('at the foot after all');
    /* a set's numbers: the box stays down behind the number pad (22 Dec) */
    await page.evaluate(() => { const one = document.createElement('input'); one.dataset.field = 'kg'; document.querySelector('.page').append(one); one.focus(); }); await pad(tall, 0, true); await wait(1700);
    say(await page.evaluate(() => (document.documentElement.style.getPropertyValue('--kb') || '0px') === '0px'), `${width}: the box stays down while you change a set`);
    await context.close();
  }
  await browser.close();
  console.log(fails ? `Keyboard check: ${fails} things are wrong.` : 'Keyboard check passed: the box stands on the keyboard while you type in it.');
  process.exit(fails ? 1 : 0);
})();

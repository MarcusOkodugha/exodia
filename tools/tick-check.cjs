// The iPhone tick (beta `ticks`, 20a-tick.js): every tap on a button reaches Safari's switch exactly once, the button still does exactly what
// it did, nothing moves while the label lies there, and the keyboard, links and scrolls stay as they were. Chrome dressed as an iPhone: only a
// phone proves that it is felt.
// Use: sh tools/with-server.sh node tools/tick-check.cjs        (ALL=1: also taps every button on five pages with and without it, some minutes)
const { chromium } = require('playwright');
const iso = (back) => { const day = new Date(Date.now() - back * 86400000); return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`; };
const lift = (name, kg, count = 1) => ({ name, sets: Array.from({ length: count }, () => ({ kg: String(kg), reps: '5' })) });
const past = Array.from({ length: 12 }, (_, index) => ({ date: iso(2 + index * 2), exercises: [lift('Bench Press', 120, 3), lift('Squat', 160, 3), lift('Deadlift', 200, 2)] }));
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1';
class Fail extends Error {}
const is = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Fail(`${what}: ${JSON.stringify(got)}, should be ${JSON.stringify(want)}`); };
const HOSTS = '[data-action], button, a[href], .chip, [role="button"]';
(async () => {
  const browser = await chromium.launch();
  const open = async ({ name = 'Test ticks', agent = IPHONE, hash = '#/', off = false } = {}) => {
    const context = await browser.newContext({ viewport: { width: 430, height: 932 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, userAgent: agent, serviceWorkers: 'block' });
    const page = await context.newPage();
    page.errors = [];
    page.on('pageerror', (error) => page.errors.push(error.message));
    await page.addInitScript(([data, noTicks]) => {
      if (!noTicks) Object.defineProperty(HTMLInputElement.prototype, 'switch', { get() { return this.hasAttribute('switch'); }, configurable: true });
      if (/iPhone/.test(navigator.userAgent)) Object.defineProperty(Navigator.prototype, 'vibrate', { value: undefined });
      /* A tap that lands on the label ticks. Chrome keeps the switch's click back when the tap took the button off the page, Safari's engine
         doesn't (tried in WebKitGTK 2.52, 23 Dec), so what counts here is the tap reaching the label. */
      window.ticked = 0; window.taps = 0;
      addEventListener('click', (event) => { if (event.target.parentElement?.className === 'tickSpot') return; window.taps += 1; if (event.isTrusted && event.target.className === 'tickSpot') window.ticked += 1; }, true);
      if (!localStorage.getItem('exodia.v1')) localStorage.setItem('exodia.v1', data);
      localStorage.setItem('exodia.highlightsSeen', 'hands,instant,paste,seethrough');
      localStorage.setItem('exodia.bodyAsked', '1');
    }, [JSON.stringify({ version: 1, deviceId: 'ticks', name, started: true, bests: {}, log: [], body: { kg: 90, sex: 'male', cm: 185, age: 30 }, sessions: [{ date: iso(0), exercises: [lift('Bench Press', 100, 2), lift('Squat', 140)] }, ...past] }), off]);
    await page.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ cursor: 1, sessions: [], meta: null }) }));
    await page.route('https://cdn.jsdelivr.net/**', (route) => route.abort());
    await page.goto(`${process.env.BASE}/${hash}`);
    await page.waitForFunction(() => window.__exodiaBooted && document.querySelector('.page, #draft'));
    await page.waitForTimeout(900);
    return page;
  };
  const spot = (page, selector) => page.evaluate((sel) => { const one = [...document.querySelectorAll(sel)].find((item) => item.offsetParent); one.scrollIntoView({ block: 'center' }); const box = one.getBoundingClientRect(); return [box.x + box.width / 2, box.y + box.height / 2]; }, selector);
  const tap = async (page, selector, times = 1) => { const at = await spot(page, selector); await page.waitForTimeout(80); for (let count = 0; count < times; count += 1) { await page.touchscreen.tap(...at); await page.waitForTimeout(90); } await page.waitForTimeout(400); };
  const seen = (page) => page.evaluate(() => [window.ticked, window.taps, document.querySelectorAll('.tickSpot').length]);
  const benches = (page) => page.evaluate(() => state.sessions.find((one) => one.date === todayIso()).exercises[0].sets.length);
  const checks = [
    ['+ on a set: two fast taps, two sets, two ticks', async () => { const page = await open(); await tap(page, '.rowPlus', 2); is('ticks, taps, labels left', await seen(page), [2, 2, 0]); is('sets', await benches(page), 4); return page; }],
    ['A link in the app is followed, and ticks', async () => { const page = await open(); await tap(page, 'a.iconBtn[href="#/trends"]'); is('page', await page.evaluate(() => location.hash), '#/trends'); is('ticks', (await seen(page))[0], 1); return page; }],
    ['A button that shrinks while pressed ticks too', async () => { const page = await open({ hash: '#/trends' }); await tap(page, '[data-action="visit-day"]'); is('ticks', (await seen(page))[0], 1); return page; }],
    ['The keyboard stays: the caret stays in the box when a button in it is tapped', async () => {
      const page = await open(); await tap(page, '#draft'); await page.keyboard.type('bench 100x5');
      is('caret', await page.evaluate(() => document.activeElement.id), 'draft');
      await tap(page, '.dock [data-action="send"]'); is('sets', await benches(page), 3); is('ticks', (await seen(page))[0] >= 1, true);
      is('caret is not in the switch', await page.evaluate(() => document.activeElement.closest('.tickSpot') === null), true); return page;
    }],
    ['Import and + still open the file picker', async () => {
      const page = await open(); await tap(page, '[data-action="open-composer"]');
      for (const key of ['[data-action="pick-file"]']) if (await page.evaluate((sel) => Boolean([...document.querySelectorAll(sel)].find((one) => one.offsetParent)), key)) { const [picker] = await Promise.all([page.waitForEvent('filechooser', { timeout: 3000 }), tap(page, key)]); is(key, Boolean(picker), true); return page; }
      throw new Fail('no button that opens it was found');
    }],
    ['A scroll that starts on a button scrolls, ticks nothing and leaves nothing', async () => {
const page = await open(), [x, y] = await spot(page, '.rowPlus'), cdp = await page.context().newCDPSession(page), from = await page.evaluate(() => scrollY);
      const finger = (type, at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: at }] });
      await finger('touchStart', y); for (let step = 1; step <= 12; step += 1) { await finger('touchMove', y - step * 15); await page.waitForTimeout(16); } await finger('touchEnd');
      await page.waitForTimeout(900); is('scrolled', (await page.evaluate(() => scrollY)) - from > 100, true); is('ticks, taps, labels left', await seen(page), [0, 0, 0]); return page;
    }],
    ['Nothing for friends until it is launched, nor on Android', async () => {
      const friend = await open({ name: 'Someone' }); await tap(friend, '.rowPlus'); is('friend', await seen(friend), [0, 1, 0]); is('sets', await benches(friend), 3);
      const page = await open({ agent: 'Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36 Chrome/143 Mobile Safari/537.36' }); await tap(page, '.rowPlus'); is('Android', await seen(page), [0, 1, 0]); return page;
    }],
    ['No button or anything in it moves or changes while the label lies there', async () => {
      let tested = 0;
      for (const hash of ['#/', '#/trends', '#/log', '#/you', '#/friends', '#/help']) {
        const page = await open({ hash });
        for (const first of hash === '#/' ? [null, '[data-action="open-menu"]', '[data-action="open-composer"]', '[data-action="edit-day"]'] : [null]) {
          if (first) { if (!await page.evaluate((sel) => Boolean([...document.querySelectorAll(sel)].find((item) => item.offsetParent)), first)) continue; await tap(page, first); }
          const result = await page.evaluate((hosts) => {
            const bad = []; let count = 0;
            const PROPS = ['color', 'backgroundColor', 'opacity', 'fontWeight', 'fontSize', 'marginLeft', 'marginRight', 'textAlign', 'borderTopWidth', 'borderBottomWidth', 'transform'];
            const look = (root) => [root.parentElement, root, ...root.querySelectorAll('*')].filter((item) => item && !item.closest('.tickSpot')).map((item) => { const box = item.getBoundingClientRect(), style = getComputedStyle(item); return [box.x, box.y, box.width, box.height, ...PROPS.map((name) => style[name])].join(' '); });
            const still = document.createElement('style'); still.textContent = '*, *::before, *::after { animation: none !important; transition: none !important; }'; document.head.append(still);
            for (const button of document.querySelectorAll(hosts)) {
              const box = button.getBoundingClientRect(); if (!box.width) continue;
              for (const target of [button, ...button.querySelectorAll('*')]) {
                if (target.closest('.tickSpot')) continue;
                const area = target.getBoundingClientRect(), wide = document.documentElement.scrollWidth, high = document.documentElement.scrollHeight, before = look(button);
                target.dispatchEvent(Object.assign(new Event('touchstart', { bubbles: true }), { touches: [{ clientX: area.x + area.width / 2, clientY: area.y + area.height / 2 }] }));
                const label = document.querySelector('.tickSpot'); if (!label) continue;
                count += 1;
                const after = look(button), at = label.getBoundingClientRect(), x = area.x + area.width / 2, y = area.y + area.height / 2, off = Math.max(at.left - x, x - at.right, at.top - y, y - at.bottom);
                if (before.join() !== after.join() || wide !== document.documentElement.scrollWidth || high !== document.documentElement.scrollHeight) bad.push(`changed: ${button.outerHTML.slice(0, 120)}`);
                if (off > 0.5) bad.push(`label ${off.toFixed(1)} px beside the finger: ${button.outerHTML.slice(0, 120)}`);
                label.remove();
              }
            }
            still.remove();
            return { bad: [...new Set(bad)], count };
          }, HOSTS);
          tested += result.count;
          if (result.bad.length) throw new Fail(`${hash} ${first || ''}: ${result.bad.length}\n      ${result.bad.slice(0, 8).join('\n      ')}`);
        }
        await page.context().close();
      }
      if (tested < 150) throw new Fail(`only ${tested} spots looked at`);
      console.log(`      ${tested} spots looked at`);
    }]
  ];
  if (process.env.ALL) checks.push(['Every button does the same with and without it', async () => {
    const wrong = []; let done = 0, silent = [];
    await Promise.all(['#/', '#/trends', '#/log', '#/you', '#/friends'].map(async (hash) => {
      const base = await open({ hash });
      const keys = await base.evaluate((hosts) => { const all = {}; for (const one of document.querySelectorAll(hosts)) { const box = one.getBoundingClientRect(); if (!box.width || !one.offsetParent || one.matches('input, textarea, select, [target="_blank"]')) continue; const key = one.dataset.action ? `[data-action="${one.dataset.action}"]` : one.getAttribute('href') ? `a[href="${one.getAttribute('href')}"]` : one.className ? `.${one.className.trim().split(/\s+/).join('.')}` : ''; if (key) all[key] = 1; } return Object.keys(all); }, HOSTS);
      await base.context().close();
      for (const key of keys) {
        const got = [];
        for (const off of [true, false]) {
          const page = await open({ hash, off });
          try {
            await tap(page, key); await page.waitForTimeout(500);
            got.push(await page.evaluate(() => JSON.stringify([location.hash, document.activeElement?.id || document.activeElement?.dataset?.field || '', state.sessions.map((one) => [one.date, one.exercises]), view.route, view.composer, view.editDay, view.muscleMode, view.musclePick, [...document.querySelectorAll('#app *')].filter((one) => !one.closest('.tickSpot, .body3dSlot, .body3dOver, [data-body3d], .b3dTools, .muscles, .right')).length, window.taps])));
            if (!off) { const [ticks] = await seen(page); if (ticks !== 1) silent.push(`${hash} ${key} ${ticks}`); }
          } catch (error) { got.push(`error ${error.message.split('\n')[0]}`); }
          if (page.errors.length) got[got.length - 1] += ` ${page.errors[0]}`;
          await page.context().close();
        }
        done += 1;
        if (got[0] !== got[1]) wrong.push(`${hash} ${key}\n        ${got.map((one) => `${one.slice(0, 60)} … ${one.slice(-90)}`).join('\n        ')}`);
      }
    }));
    console.log(`      ${done} buttons; not exactly one tick: ${silent.join(', ') || 'none'}`);
    if (wrong.length) throw new Fail(`${wrong.length} differ\n      ${wrong.join('\n      ')}`);
  }]);
  let failed = 0;
  for (const [name, run] of checks) {
    if (process.env.ONLY && !name.includes(process.env.ONLY)) continue;
    try { const page = await run(); if (page) { if (page.errors.length) throw new Fail(`page errors: ${page.errors.join(' | ')}`); await page.context().close(); } console.log(`ok   ${name}`); }
    catch (error) { failed += 1; console.log(`FAIL ${name}\n      ${error instanceof Fail ? error.message : error.stack.slice(0, 500)}`); }
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();

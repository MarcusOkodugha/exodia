// Bold Text on an iPhone never thickens Exodia (Marcus, 28 Dec: "so it looks the way it looks on my iPhone, on everyone's iPhone").
// WebKit adds weight to Apple's font only where a page asks with font-weight, so on such a phone index.html asks for the same weight with
// font-variation-settings too. Here: with the setting on, every word and field on these pages asks for exactly its own weight both ways;
// with it off, on a computer and on Android nothing is added. The setting itself is made up: how thick it looks only a real iPhone shows.
//   sh tools/with-server.sh node tools/even-check.cjs
const { chromium } = require('playwright');
const { BASE } = process.env;
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/142.0 Mobile/15E148 Safari/604.1';
const PAGES = ['', 'trends', 'log', 'settings', 'friends', 'together', 'help', 'notes', 'calendar'];
let fails = 0;
const say = (ok, what, more) => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : JSON.stringify(more).slice(0, 900)); };
const day = (back) => new Date(Date.now() - back * 86400000).toISOString().slice(0, 10);
const data = { version: 1, device: 'test-device-0001', name: 'Test', sessions: [0, 2, 4, 6].map((back) => ({ date: day(back), cardio: 20, note: 'felt strong', exercises: ['Bench Press', 'Squat', 'Barbell Row'].map((name) => ({ name, sets: [{ kg: '100', reps: '5' }, { kg: '90', reps: '8' }] })) })) };
(async () => {
  const browser = await chromium.launch();
  await Promise.all([['Bold Text on', true, IPHONE, true], ['Bold Text off', false, IPHONE, true], ['a computer', false, undefined, false]].map(async ([what, bold, userAgent, touch]) => {
    const context = await browser.newContext({ viewport: { width: touch ? 393 : 1440, height: 852 }, isMobile: touch, hasTouch: touch, serviceWorkers: 'block', ...(userAgent && { userAgent }) });
    await context.addInitScript(([kept, on]) => {
      localStorage.setItem('exodia.v1', JSON.stringify(kept)); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1');
      /* the measuring word gets the widths of an iPhone: wider with the weight, and with Bold Text 200 heavier unless the variation says otherwise */
      const real = Element.prototype.getBoundingClientRect;
      Element.prototype.getBoundingClientRect = function () {
        if (this.textContent !== 'Exodia training 1234' || !/iPhone/.test(navigator.userAgent)) return real.call(this);
        const asked = /wght. (\d+)/.exec(this.style.fontVariationSettings)?.[1], weight = asked ? Number(asked) : Number(this.style.fontWeight) + (on ? 200 : 0);
        return { width: 170 + weight / 40 };
      };
    }, [data, bold]);
    await context.route((url) => !url.href.startsWith(BASE), (route) => route.abort());
    await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, betas: ['brain', 'notes', 'earth', 'music'] }) }));
    const page = await context.newPage(), wrong = new Set(); let seen = 0;
    page.on('pageerror', (error) => say(false, `${what}, error`, error.message));
    for (const one of PAGES) {
      await page.goto(`${BASE}/#/${one}`); await page.waitForFunction('window.__exodiaBooted', null, { timeout: 30000 }); await page.waitForTimeout(700);
      const found = await page.evaluate((on) => {
        const bad = []; let count = 0;
        for (const el of document.querySelectorAll('body, body *')) {
          if (/^(SCRIPT|STYLE|CANVAS)$/.test(el.tagName) || (!/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(el.tagName) && ![...el.childNodes].some((node) => node.nodeType === 3 && node.data.trim()))) continue;
          for (const part of [null, '::before', '::after', '::placeholder']) {
            const style = getComputedStyle(el, part); if (/before|after/.test(part) && /^(none|normal|"")$/.test(style.content)) continue;
            count += 1; const want = on ? `"wght" ${style.fontWeight}` : 'normal';
            if (style.fontVariationSettings !== want) bad.push(`${el.tagName}.${el.getAttribute('class') || ''}${part || ''} ${style.fontWeight} ${style.fontVariationSettings}`);
          }
        }
        return { bad, count, even: document.documentElement.classList.contains('evenText'), own: document.documentElement.classList.contains('ownFont') };
      }, bold);
      seen += found.count; found.bad.forEach((name) => wrong.add(name));
      if (found.even !== bold || (userAgent && found.own)) say(false, `${what}: seen as it is on #/${one}`, found);
    }
    say(!wrong.size && seen > 200, `${what}: ${seen} words and fields ${bold ? 'keep their own weight' : 'untouched'}`, [...wrong]);
    if (bold) say(await page.evaluate(() => { const missed = []; const walk = (rules) => { for (const rule of rules) { if (rule.style?.fontWeight && rule.type !== 5 && !rule.style.fontVariationSettings) missed.push(rule.selectorText); if (rule.cssRules) walk(rule.cssRules); } }; [...document.styleSheets].forEach((sheet) => walk(sheet.cssRules)); return !missed.length; }), 'every rule with a weight asks for it both ways', '');
    await context.close();
  }));
  await browser.close();
  process.exit(fails ? 1 : 0);
})();

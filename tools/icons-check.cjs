// Every icon says what it does (Marcus, 27 Dec: "you did it in the mind, but not everywhere, which is the problem. Everywhere"). Opens the pages
// of the tap test (SCENES in taps-check.cjs) and Mind, the map and the opened body, on the computer and the phone, and looks at every
// icon without words: it has a name, resting the mouse or holding a finger shows that name, on the screen and over no other icon,
// and a hold does nothing else. A button drawn in the code as an icon without a name fails too, also on a page not opened here.
//   sh tools/with-server.sh node tools/icons-check.cjs      SHOTS=<folder> keeps pictures      SAY=1 lists every icon
const { SCENES, browserSide, stateOf, NOTES, SOCIAL, NOW } = require('./taps-check.cjs');
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SHOTS = process.env.SHOTS, THREE = process.env.THREE_DIR, JS = path.join(__dirname, '../public/js');
let fails = 0, asked = 0; const names = new Map(), whys = new Set();
const fail = (what) => { fails += 1; console.log(`FAIL ${what}`); };
/* the code: an icon's button without a name */
for (const file of fs.readdirSync(JS)) for (const [tag] of fs.readFileSync(path.join(JS, file), 'utf8').matchAll(/<(?:button|a)\b[^`]{0,200}?class="(?:iconBtn|roundBtn)\b[^`]*?>/g)) if (!/aria-label=/.test(tag) && !tag.includes('[\\s\\S]') /* a pattern that finds a button, not one that is drawn */) fail(`${file}: an icon without a name: ${tag.slice(0, 140)}`);
const MORE = [['mind', '#/', [], 'admin'], ['map', '#/', ['eval:earthOpen()'], 'admin'], ['body opened', '#/trends', ['[data-action="body3d-expand"]'], 'admin']];
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Icons check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), jobs = [true, false].flatMap((desk) => [...SCENES, ...MORE].filter(([name]) => !process.env.PAGE || new RegExp(process.env.PAGE).test(name)).map((scene) => [desk, scene]));
  const look = async ([desk, [name, hash, steps, admin]]) => {
    const context = await browser.newContext({ viewport: desk ? { width: 1440, height: 900 } : { width: 430, height: 932 }, hasTouch: !desk, isMobile: !desk, serviceWorkers: 'block', reducedMotion: 'reduce' }), page = await context.newPage(), where = `${desk ? 'computer' : 'phone'}, ${name}`;
    context.touchPart = name; /* tools/touch-hook.cjs */
    try {
      page.on('pageerror', (error) => /reading 'host'/.test(error.message) /* the tap test's own watcher */ || fail(`${where}: ${error.message}`));
      await page.addInitScript(browserSide, [stateOf('Somebody', 60), JSON.stringify(NOTES), SOCIAL, NOW]);
      await context.route('**/api/**', (route) => { const url = route.request().url(); return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d', 'cardio', 'notifications'] } : /friends|social/.test(url) ? SOCIAL : { admin: true, launched: ['friends', 'body3d', 'cardio', 'notifications'], cursor: 1, sessions: [], meta: null }) }); });
      await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => { const file = THREE && /^(together|body opened|mind|trends day|friend$)/.test(name) && route.request().url().split('three@0.170.0/')[1]; /* without it the body gives way to the drawing while its icons are being asked */ return file ? route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, file)) }) : route.abort(); });
      await page.goto(`${process.env.BASE}/${hash}`); await page.waitForFunction(() => window.__exodiaBooted && document.querySelector('.page, #draft') && view.isAdmin); await page.waitForTimeout(500);
      for (const step of steps) { if (step.startsWith('eval:')) await page.evaluate(step.slice(5)); else if (step.startsWith('type:')) await page.keyboard.type(step.slice(5)); else await page.evaluate((what) => document.querySelector(what)?.click(), step); await page.waitForTimeout(400); }
      await page.waitForTimeout(400); if (name === 'mind') { await page.waitForFunction('body3d?.brainState?.().ready', null, { timeout: 30000 }); await page.evaluate('view.brain || brainOpen()'); await page.waitForTimeout(300); await page.waitForFunction('!veilBusy', null, { timeout: 30000 }); await page.waitForTimeout(900); }
      /* one of each kind on this page, in sight and with nothing over it */
      const icons = await page.evaluate((desk) => {
        const all = new Map(), bad = [];
        for (const one of document.querySelectorAll('button, a[href], [role="button"], label.nameEdit')) {
          if (!one.closest('svg') && one.title && one.querySelector('svg') && !/\p{L}/u.test(one.textContent)) bad.push(`says it in the browser's own way (title): ${one.outerHTML.slice(0, 90)}`);
          if (!shownNow(one) || iconOf(one) !== one || (!desk && one.closest('.homePage .session:not(.editing)'))) continue;
          const [label, why] = iconSays(one); if (!label) { bad.push(`no name: ${one.outerHTML.slice(0, 120)}`); continue; }
          const { left, top, width, height } = one.getBoundingClientRect(), x = left + width / 2, y = top + height / 2; if (!one.contains(document.elementFromPoint(x, y))) continue;
          const key = `${one.className}|${one.dataset.action || one.getAttribute('href') || label}`; if (!all.has(key)) all.set(key, { key, label, why, x, y });
        }
        return { list: [...all.values()], bad };
      }, desk);
      if (process.env.SAY) console.log(`${where}: ${icons.list.length} icons`);
      for (const one of icons.bad) fail(`${where}: ${one}`);
      const said = (label, wait = 3000) => page.waitForFunction((want) => { const tip = document.querySelector('.iconSays.on'); return tip && tip.querySelector('b').textContent === want && Number(getComputedStyle(tip).opacity) > 0.9; }, label, { timeout: wait }).then(() => true, () => false);
      const cdp = desk ? null : await context.newCDPSession(page);
      const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
      for (const one of icons.list) {
        if (names.has(`${desk}|${one.key}`) || (only && !only.test(one.key))) continue; names.set(`${desk}|${one.key}`, one.label); asked += 1; if (one.why) whys.add(one.why);
        const spot = async () => Object.assign(one, await page.evaluate((key) => { const it = [...document.querySelectorAll('button, a[href], [role="button"], label.nameEdit')].find((it) => { if (!shownNow(it) || iconOf(it) !== it || `${it.className}|${it.dataset.action || it.getAttribute('href') || iconSays(it)[0]}` !== key) return false; const { left, top, width, height } = it.getBoundingClientRect(); return it.contains(document.elementFromPoint(left + width / 2, top + height / 2)); }); if (!it) return { gone: true }; const { left, top, width, height } = it.getBoundingClientRect(); return { label: iconSays(it)[0], x: left + width / 2, y: top + height / 2 }; }, one.key)); await spot();
        if (one.gone) continue; /* the page changed since */
        const press = async () => { if (desk) await page.mouse.move(one.x, one.y); else await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: one.x, y: one.y }] }); }; await press();
        let ok = await said(one.label);
        if (!ok) { if (desk) await page.mouse.move(2, 450); else await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(400); await spot(); if (one.gone) continue; await press(); ok = await said(one.label, 12000); } /* the page was still being put in place, or the bodies being drawn without a graphics card kept it busy; or the box came up over the opened body when the mouse reached it, and its icons with it */
        const at = await page.evaluate(([x, y]) => { const tip = document.querySelector('.iconSays'), box = tip?.getBoundingClientRect(); if (!box) return null; const me = iconOf(document.elementFromPoint(x, y)), inset = 12; return { box: [box.left, box.top, box.right, box.bottom].map(Math.round), out: box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight, over: (me?.closest('.b3dTools, .tgTools, .topBar') ? [...me.closest('.b3dTools, .tgTools, .topBar').querySelectorAll('button, a')] : []).filter((it) => it !== me && shownNow(it)).filter((it) => { const b = it.getBoundingClientRect(); return b.left < box.right - inset && b.right > box.left + inset && b.top < box.bottom - 4 && b.bottom > box.top + 4; }).map((it) => it.getAttribute('aria-label') || it.className), words: tip.innerText }; }, [one.x, one.y]);
        if (!ok) fail(`${where}: "${one.label}" is not said (${one.key}); ${await page.evaluate(([x, y, key]) => { const on = document.elementFromPoint(x, y), me = [...document.querySelectorAll('button')].find((it) => `${it.className}|${it.dataset.action}` === key)?.getBoundingClientRect(); return `pointed at ${Math.round(x)},${Math.round(y)} where ${on?.className?.baseVal ?? on?.className} is, it stands at ${me ? `${Math.round(me.x)},${Math.round(me.y)}` : 'nowhere'}, shown: ${document.querySelector('.iconSays')?.outerHTML.slice(0, 160)}, quiet: ${sayQuiet}`; }, [one.x, one.y, one.key])}`); else if (at.out) fail(`${where}: "${one.label}" runs off the screen ${at.box}`); else if (at.over.length) fail(`${where}: "${one.label}" lies over ${at.over.join(', ')}`);
        if (process.env.SAY) console.log(`${where}: ${at?.words.replace(/\n/g, ' · ')}`);
        if (SHOTS && /look-toggle|open-quick|hands-toggle|data-door|guideTool|insideTool|door/.test(one.key)) await page.screenshot({ path: path.join(SHOTS, `${desk ? 'computer' : 'phone'}-${name}-${one.key.split('|')[1]}.png`) });
        if (!desk) {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(60);
          const still = /rowPlus|roundBtn send/.test(one.key) || (await page.evaluate(() => sayQuiet === false && !sayHeld && document.querySelector('.iconSays.on') !== null)); if (!still) fail(`${where}: holding "${one.label}" did something, or its words were gone at once`);
          if (/rowPlus|roundBtn send/.test(one.key)) break; /* these act: the page is another one now */
        } else { await page.mouse.move(2, 450); }
      }
    } catch (error) { fail(`${where} stopped: ${error.message.split('\n')[0]}`); }
    await context.close();
  };
  let next = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (next < jobs.length) await look(jobs[next++]); }));
  await browser.close();
  console.log(fails ? `Icons check: ${fails} things are wrong.` : `Icons check passed: ${asked} icons on ${jobs.length} pages say what they do, over no other icon, and a hold does nothing else.`);
  process.exit(fails ? 1 : 0);
})();

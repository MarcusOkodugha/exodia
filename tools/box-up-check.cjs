// The box comes up where it is out of sight (Marcus, 1 Jan: "Find pages where we don't see the prompt box and have it so that you can swipe it
// up"): your body full screen on Home, Trends and a friend's page, everyone full screen in Train together, the whole body in Mind, a friend's page.
// A finger up brings it and it stays, down puts it away; sideways still turns the body; nothing at the foot lies under it; Home goes home.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/box-up-check.cjs      SHOTS=<folder> keeps pictures, AT=phone or computer, ONLY=trends,mind
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Box up check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const iso = (back) => new Date(Date.now() - back * 864e5).toISOString().slice(0, 10), days = (kg) => Array.from({ length: 30 }, (_, index) => ({ date: iso(index * 2 + 1), exercises: [{ name: 'Bench Press', sets: [{ kg: String(kg), reps: '5' }] }, { name: 'Squat', sets: [{ kg: String(kg + 30), reps: '5' }] }] }));
const LOG = JSON.stringify({ version: 1, deviceId: 'box-up-check', name: 'Box test', started: true, bests: {}, log: [], sessions: days(90), body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
const SOCIAL = { me: { name: 'Test', handle: 'aaaaaaaaaaaaaaaa', shares: {} }, friends: [{ handle: 'bbbbbbbbbbbbbbbb', name: 'Friend', shares: { recovery: true, strength: true, workouts: true }, body: { kg: 75, sex: 'male', cm: 180, exact: true }, sessions: days(70), tops: [] }] };
const run = async (where) => {
  const desk = where === 'computer', wide = desk ? 1440 : 430, high = desk ? 900 : 932;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: wide, height: high }, deviceScaleFactor: SHOTS ? 2 : 1, colorScheme: process.env.LIGHT ? 'light' : 'dark', hasTouch: !desk, isMobile: !desk, serviceWorkers: 'block' }), page = await context.newPage(), errors = [];
  page.on('pageerror', (error) => errors.push(error.stack));
  await context.addInitScript((data) => { if (localStorage.getItem('exodia.v1')) return; localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, LOG);
  await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  await context.route('**/api/**', (route) => { const url = route.request().url(); route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d'] } : /letter/.test(url) ? { letters: [] } : { admin: true, cursor: 1, sessions: [], meta: null }) }); });
  /* as on his iPhone: the room its own bar at the foot takes */
  if (!desk) await context.route('**/*.css*', async (route) => { const got = await route.fetch(); route.fulfill({ response: got, body: (await got.text()).replace(/env\(safe-area-inset-bottom(, *0px)?\)/g, '34px').replace(/env\(safe-area-inset-top(, *0px)?\)/g, '59px') }); });
  const ev = (what, arg) => page.evaluate(what, arg), wait = (ms) => page.waitForTimeout(ms), until = (what) => page.waitForFunction(what, null, { timeout: 30000 }).then(() => true, () => false);
  const say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${where}, ${what}`, ok ? '' : more); };
  const shot = async (name) => { if (SHOTS) { await wait(400); await page.screenshot({ path: path.join(SHOTS, `${where}-${name}.png`) }); } };
  const cdp = desk ? null : await context.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const swipe = async (x, y, dx, dy, steps = 10, hold = null) => { await touch('touchStart', x, y); for (let k = 1; k <= steps; k += 1) { await touch('touchMove', x + dx * k / steps, y + dy * k / steps); await wait(16); } if (hold) await hold(); await touch('touchEnd'); await wait(700); };
  const box = () => ev(() => { const one = document.querySelector('.dock .prompt'), r = one.getBoundingClientRect(), at = document.elementFromPoint(r.left + r.width / 2, r.top + 20); return { there: one.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && one.contains(at), top: r.top, foot: r.bottom }; });
  /* a slow machine draws the body late: what should come is waited for, never what should stay away */
  const comes = async (want = true) => { for (let k = 0; k < 40; k += 1) { if ((await box()).there === want) return true; await wait(100); } return false; };
  const clear = async (what) => { const under = await ev(() => { const top = document.querySelector('.dock .prompt').getBoundingClientRect(); return [...document.querySelectorAll('.openTools button, .body3dModes button, .tgStage.full .tgRadios button, .tgStage.full .tgNames button, .timeline:not(.wrapTime) .timeIn')].filter((one) => one.checkVisibility({ visibilityProperty: true, opacityProperty: true })).filter((one) => { const r = one.getBoundingClientRect(); return r.bottom > top.top + 1 && r.top < top.bottom && r.right > top.left && r.left < top.right; }).map((one) => one.getAttribute('aria-label') || one.textContent || one.className); }); say(!under.length, `nothing lies under the box: ${what}`, under.join(', ')); };
  const bar = async () => { await wait(450); return ev(() => { const r = document.querySelector('.boxBar').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); };
  await page.goto(`${process.env.BASE}/#/`);
  await until("window.__exodiaBooted && view.isAdmin && notesOn() && brainOn() && typeof body3d !== 'undefined' && body3d?.brainState?.().ready");
  await ev((soc) => { keepSocial(soc); render(); }, SOCIAL);
  const page2 = async (hash, name) => { await ev((to) => { location.hash = to; }, hash); await until(`view.route === '${name}'`); await until("body3d && (!['trends','friend','together'].includes(view.route) || document.querySelector('.body3dSlot canvas'))"); await wait(900); };
  const full = async () => { await until("!document.querySelector('[data-beside]') || (bodyBeside && document.querySelector('[data-beside] canvas'))"); await ev(() => { if (document.querySelector('[data-beside]')) besideOpen(); else if (body3d.expand(0)) { view.body3dOpen = true; drawOver(); } }); await until('view.body3dOpen'); await wait(1300); };
  const places = {
    home: async () => { await page2('#/', 'home'); await full(); },
    trends: async () => { await page2('#/trends', 'trends'); await full(); },
    friendbody: async () => { await page2('#/friend/bbbbbbbbbbbbbbbb', 'friend'); await full(); },
    together: async () => { await page2('#/together', 'together'); await full(); },
    squad: async () => { await page2('#/together', 'together'); await ev(() => document.querySelector('[data-action="squad-full"]').click()); await wait(1300); },
    mind: async () => { await page2('#/', 'home'); await ev(() => mindGo()); await until('view.brain && !veilBusy'); await ev(() => brainBody()); await wait(1300); },
    mindtime: async () => { await ev(() => timeOpen()); await wait(1000); }
  };
  const ways = process.env.ONLY ? process.env.ONLY.split(',').filter((name) => places[name]) : Object.keys(places);
  for (const name of ways) {
    await ev(() => boxShow(false)); await places[name](); say(!(await box()).there, `${name}: the box is out of sight`); await shot(`${name}-1`);
    const low = name === 'mindtime' ? 300 : 620;
    if (desk) {
      const line = await ev(() => boxLine()), rest = async () => page.mouse.click(...await bar());
      await page.mouse.move(720, 400); if (line) await rest(); else await page.mouse.move(700, high - 40, { steps: 5 });
      say(await comes(), `${name}: ${line ? 'the line' : 'the mouse'} at the foot brings it`); await wait(500); await clear(name); await shot(`${name}-2`);
      if (line) await rest(); else await page.mouse.move(700, 300, { steps: 5 }); say(await comes(false), `${name}: ${line ? 'the line again' : 'the mouse away'}, it goes`);
      await page.keyboard.press('b'); say(await comes() && await ev(() => view.draft) === 'b', `${name}: you type and it is there`, await ev(() => view.draft)); await page.mouse.move(680, 250); await wait(900); say((await box()).there, `${name}: it stays while you write`);
      await page.keyboard.press('Backspace'); await ev(() => document.activeElement.blur()); await ev(() => boxShow(false)); await wait(600);
    } else {
      await swipe(130, low, 90, 4); say(!(await box()).there, `${name}: sideways turns the body, no box`);
      await swipe(150, low, 6, -46, 8, () => shot(`${name}-half`)); await swipe(150, low, 4, -170);
      say((await box()).there, `${name}: a swipe up brings it`, JSON.stringify(await box())); await clear(name); await shot(`${name}-2`);
      await wait(1700); say((await box()).there, `${name}: it stays`);
      if (name === 'trends') { await page.touchscreen.tap(...await ev(() => { const r = document.querySelector('.dock .plusBtn').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })); await wait(900); const ground = await ev(() => getComputedStyle(document.querySelector('.dock.open')).backgroundColor); say(!/, 0\)|transparent/.test(ground), `${name}: Quick add over the body has a ground of its own`, ground); await shot(`${name}-quick`); await ev(() => closeTray()); await wait(700); }
      await swipe(150, low - 100, 4, 170); say(!(await box()).there, `${name}: a swipe down puts it away`);
      await page.touchscreen.tap(...await bar()); say(await comes(), `${name}: a tap on the line brings it too`);
    }
    if (!/mind/.test(name)) { if (desk) { if (await ev(() => boxLine())) await page.mouse.click(...await bar()); else await page.mouse.move(700, high - 40, { steps: 3 }); await comes(); } await wait(450); const at = await ev(() => { const r = document.querySelector('.dock [data-door="log"]')?.getBoundingClientRect(); return r && [r.left + r.width / 2, r.top + r.height / 2]; }); say(at, `${name}: Home is in it`); if (at) { await (desk ? page.mouse.click(...at) : page.touchscreen.tap(...at)); await wait(300); const seen = (await box()).there; say(await until("view.route === 'home' && !view.body3dOpen && !view.squadFull && !document.querySelector('.body3dOver.on')") && seen && await comes(), `${name}: and it takes you Home, the box where it was`); say(await until("!document.documentElement.matches('.boxHere, .boxUp, .boxHeld, .boxLine') && document.querySelector('.dock [data-time=\"open\"]')"), `${name}: and the box is as always there`); await shot(`${name}-3`); } }
  }
  if (!process.env.ONLY) {
    await ev(() => timeClose()); await wait(500);
    if (!desk) await ev(() => boxShow(true)); else await page.mouse.move(600, high - 40, { steps: 3 }); await comes(); await wait(400);
    await ev(() => document.querySelector('.dock [data-door="log"]').click()); say(await until('!view.brain && !veilBusy'), 'mind: the home icon takes you out of it');
  }
  if (!process.env.ONLY || /friend(,|$)/.test(process.env.ONLY)) {
    if (!desk) {
      await page2('#/friend/bbbbbbbbbbbbbbbb', 'friend'); say(!(await box()).there, 'a friend: the box is out of sight'); await shot('friend-1');
      await swipe(215, high - 30, 2, -150); say((await box()).there, 'a friend: a swipe up from the foot brings it'); await shot('friend-2');
      await page.touchscreen.tap(200, high - 110); await page.keyboard.type('bench 80 5'); await ev(() => document.querySelector('.dock [data-action="send"]').click()); await wait(1200);
      say(await ev((day) => state.sessions.some((one) => one.date === day && one.exercises.some((lift) => lift.name === 'Bench Press' && lift.sets.some((set) => set.kg === '80' || set.kg === 80))), await ev(() => todayIso())), 'a friend: what you log there is in your own log');
      await shot('friend-3');
    }
  }
  say(!errors.length, 'no errors', errors.slice(0, 2).join('\n'));
  await browser.close();
};
Promise.all((process.env.AT ? [process.env.AT] : ['phone', 'computer']).map(run)).then(() => { console.log(fails ? `${fails} wrong` : 'The box comes up wherever it is out of sight'); process.exit(fails ? 1 : 0); }, (error) => { console.log('FAIL', error.stack); process.exit(1); });

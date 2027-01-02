// Every button on every page, tapped by a finger (Marcus, 23 Dec: + on Bench Press stopped adding, "tapping on stuff is pretty much
// broken", and every check had passed). On Marcus's user with every beta on and on a friend's with none, each button is tapped with a
// real touch, held as long as a finger holds it, and must:
//   · be reachable: nothing lies over it
//   · keep what is under the finger. An iPhone drops a tap when something is put in, taken out, swapped or laid over the button between
//     the finger landing and lifting; Chrome doesn't, so that is what is looked for here (v782 did it to every button)
//   · do what it did when this list was last looked at (tools/taps-signed-off.json), without an error: goes to the same page, adds or takes
//     the same sets, asks first, puts the cursor or words in the box. Of what it changes inside one name has to be the same: a new name
//     beside it is how the code is written, not what a tap does (2 Jan: it stopped four releases on names like copySnoozed and noteHeld).
//     A new button that does something is only told; one that does nothing stops it, unless it is the choice that is on already.
// Then the most used taps are timed on a 3-year log at a phone's speed: none may be 0.05 s slower than in v780 (Marcus, 27 Dec).
// Use: sh tools/with-server.sh node tools/taps-check.cjs     ONLY=trends: one page (part of its name)    PAGES='Marcus home;friend home': exactly these (tools/pick.cjs)    SPEED=0 / SWEEP=0: leave a half out
//      SIGN=1 writes the list anew. Only for buttons you meant to add, take away or change; the diff of that file says which in git.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SIGNED = path.join(__dirname, 'taps-signed-off.json');
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1';
/* A fixed Wednesday noon, so nothing depends on the day it runs. */
const NOW = new Date('2026-12-16T12:00:00').getTime();
const iso = (back) => { const day = new Date(NOW - back * 86400000); return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`; };
const LIFTS = [['Bench Press', 80], ['Squat', 110], ['Deadlift', 140], ['Overhead Press', 50], ['Barbell Row', 70], ['Lat Pulldown', 60], ['Barbell Curl', 35], ['Leg Press', 150], ['Hammer Curl', 16], ['Lateral Raise', 10], ['Triceps Pushdown', 30], ['Leg Curl', 40]];
const training = (days) => { const all = []; for (let back = days; back >= 2; back -= 2) all.push({ date: iso(back), cardio: 0, exercises: LIFTS.filter((_, index) => (index + back) % 3 === 0 || index === 0).map(([name, kg]) => ({ name, sets: [8, 6, 5].map((reps) => ({ kg: String(Math.round(kg * (1 + ((days - back) / days) * 0.6))), reps: String(reps) })) })) }); return all; };
const stateOf = (name, days) => JSON.stringify({ version: 1, deviceId: 'taps', name, started: true, bests: {}, body: { kg: 90, sex: 'male', cm: 185, age: 30 }, log: [{ at: NOW - 3600000, said: 'bench 100 5', did: ['Added Bench Press 1 set to Today'] }], sessions: [{ date: iso(0), cardio: 0, note: 'felt strong', exercises: [{ name: 'Bench Press', sets: [{ kg: '100', reps: '5' }, { kg: '105', reps: '3' }] }, { name: 'Plank', sets: [{ kg: '0', reps: '1', sec: '60' }] }] }, ...training(days)] });
const FRIEND = 'bbbbbbbbbbbbbbbb';
const SOCIAL = { me: { name: 'Test', handle: 'aaaaaaaaaaaaaaaa', shares: {} }, friends: [{ handle: FRIEND, name: 'Friend', shares: { recovery: true, strength: true, workouts: true }, body: { kg: 75, sex: 'male', cm: 180, exact: true }, sessions: [{ date: iso(1), exercises: [{ name: 'Squat', sets: [{ kg: '100', reps: '5' }] }] }], tops: [{ name: 'Bench Press', date: iso(20), set: { kg: 90, reps: 5 } }] }], requests: [], asked: [], plans: [], notices: [] };
const NOTES = [{ id: 'n1', place: 'todo', text: 'to do buy chalk', date: iso(0), time: '10:00', at: NOW - 7200000 }, { id: 'n2', place: 'ideas', text: 'a slower descent on squats', date: iso(1), time: '11:00', at: NOW - 90000000 }, { id: 'n3', place: 'people', text: 'call Anna about Friday', date: iso(1), time: '12:00', at: NOW - 86400000 }];
const social = 'keepSocial(SOCIAL);';
/* [name, page, steps before the buttons are read]: a step is a button to tap or eval:code */
const SCENES = [
  ['home', '#/', []], ['menu', '#/', ['[data-action="open-menu"]']], ['quick add', '#/', ['[data-action="open-quick"]']], ['day editing', '#/', ['[data-action="edit-day"]']], ['typing', '#/', ['#draft', 'type:bench 100x5']],
  ['trends', '#/trends', []], ['trends recovery', '#/trends', ['eval:view.muscleMode = "recovery"; render()']], ['trends grown', '#/trends', ['eval:view.muscleMode = "strength"; if (doorsOn()) timeOpen(); else { view.growOpen = true; render(); }']], ['trends day', '#/trends', [`[data-action="visit-day"][data-date="${iso(2)}"]`]],
  ['log', '#/log', []], ['old message', '#/log', ['[data-action="said-open"][data-from="log"]']], ['settings', '#/you', []], ['what is new', '#/', ['eval:view.changes = { 5: ["A line to read"], 6: ["Another line", "And one more"] }; keep(LOG_KEY, "4"); view.appVersion = 6; logOpen()']], ['help', '#/help', []], ['feedback', '#/feedback', []], ['import', '#/import', []],
  ['friends', '#/friends', [`eval:${social} render()`]], ['friend', '#/', [`eval:${social} location.hash = "#/friend/${FRIEND}"`]], ['together', '#/', [`eval:${social} location.hash = "#/together"`]], ['together added', '#/', [`eval:${social} location.hash = "#/together"`, `eval:view.together.people.add("${FRIEND}"); view.together.added = { handle: "${FRIEND}", name: "Friend", date: view.together.date, at: Date.now() + 9e6 }; render()`]], ['notifications', '#/', [`eval:${social} location.hash = "#/notifications"`]],
  ['long text', '#/', ["eval:openNotes(); takeLong(Array.from({ length: 7 }, (unused, at) => `Lamp ${at}\\n1. Cold in the morning and warm in the evening, all by itself\\n2. No app and no button on it`).concat('Squat felt light today\\nSquat 120x5\\nThe new shoes help me stand still.\\nI should write down which shoes they are.').join('\\n\\n')); for (const batch of cuts()) cutReady(batch, cutPhone(batch)); location.hash = '#/ideas'"], 'admin'], ['long text, one open', '#/', ["eval:openNotes(); takeLong(Array.from({ length: 7 }, (unused, at) => `Lamp ${at}\\n1. Cold in the morning and warm in the evening, all by itself\\n2. No app and no button on it`).concat('Squat felt light today\\nSquat 120x5\\nThe new shoes help me stand still.\\nI should write down which shoes they are.').join('\\n\\n')); for (const batch of cuts()) cutReady(batch, cutPhone(batch)); location.hash = '#/ideas'; view.cutOpen = cutKey(cuts()[0], cuts()[0].parts[1]); render()"], 'admin'],
  /* Admin's Dev button was dead for three days and nothing here looked (25 Dec) */
  ['admin', '#/admin', [], 'admin'], ['admin waiting', '#/admin', ['.adminLeftBtn[data-panel="waiting"]'], 'admin'], ['developer', '#/admin', ['.adminLeftBtn[data-panel="dev"]'], 'admin'], ['developer hits', '#/admin', ['.adminLeftBtn[data-panel="dev"]', '[data-fold="hit"]'], 'admin'], ['developer push', '#/admin', ['.adminLeftBtn[data-panel="dev"]', '[data-fold="push"]'], 'admin']
];
const PEOPLE = [{ who: 'Marcus', admin: true }, { who: 'friend', admin: false }];
/* the most used taps, timed against the version Marcus calls fast: [name, page, button, the way back before the next tap] */
const SPEED_OF = '99ec490eea3eaf7987a89dcd7c343ea03cef852e'; /* v780, 23 Dec: only ever a faster version */
const SPEED = [
  ['+ on a set', '#/', '.rowPlus'], ['Menu', '#/', '[data-action="open-menu"]', 'view.menu = false; render()'], ['Quick add', '#/', '[data-action="open-quick"]'], ['Open or close a day', '#/', '[data-action="toggle-session"]'], ['Edit a day', '#/', '[data-action="edit-day"]'],
  ['Home to Trends', '#/', 'a.iconBtn[href="#/trends"]', 'location.hash = "#/"'], ['Trends to Home', '#/trends', 'a.iconBtn[href="#/"]', 'location.hash = "#/trends"'], ['A day in Trends', '#/trends', '[data-action="visit-day"]'], ['Strength or Recovery', '#/trends', '[data-action="muscle-mode"][aria-pressed="false"]'], ['Trends range', '#/trends', '[data-action="range"][aria-pressed="false"]']
];
const browserSide = ([data, notes, soc, now]) => {
  if (window === window.top) { localStorage.clear(); localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'hands,instant,paste,seethrough'); localStorage.setItem('exodia.bodyAsked', '1'); localStorage.setItem('exodia.bodyPill', 'done'); localStorage.setItem('exodia.tips', '["log","edit","top","icons","computer"]'); localStorage.setItem('exodia.notes.new', notes); }
  window.SOCIAL = soc;
  /* Shown at all: not hidden, see-through or inside something folded shut. A card still tucked away appears as you scroll to it. */
  window.shownNow = (one) => { if (!one.getClientRects().length || one.disabled || one.closest('[inert], .swipeDel') || !one.checkVisibility({ opacityProperty: !one.closest('.tucked'), visibilityProperty: true })) return false; let { left, top, right, bottom } = one.getBoundingClientRect(); for (let up = one.parentElement; up && up !== document.body; up = up.parentElement) { const style = getComputedStyle(up); if (style.overflowY === 'hidden' || style.overflowY === 'clip') { const box = up.getBoundingClientRect(); top = Math.max(top, box.top); bottom = Math.min(bottom, box.bottom); if (bottom - top < 2) return false; } } return right > left; };
  const Real = Date, shift = now - Real.now(); /* the clock runs, from the fixed noon */
  window.Date = class extends Real { constructor(...at) { if (at.length) super(...at); else super(Real.now() + shift); } static now() { return Real.now() + shift; } };
  window.open = () => { window.opened = true; return null; };
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {}, readText: async () => '' } }); navigator.share = undefined;
  let seed = 7; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  Object.defineProperty(Navigator.prototype, 'vibrate', { value: undefined });
  Object.defineProperty(HTMLInputElement.prototype, 'switch', { get() { return this.hasAttribute('switch'); }, configurable: true }); /* what Safari has and Chrome hasn't */
  /* The finger: what lies under it when it lands must still be there, untouched, when the tap arrives. */
  const guard = window.guard = { taps: 0, bad: [] };
  let spot = null, hit = null, inside = [];
  const say = (node) => (node?.outerHTML || node?.nodeName || String(node)).slice(0, 110);
  const eye = new MutationObserver((list) => { for (const one of list) if (one.target === spot.host || spot.host.contains(one.target)) for (const node of [...one.addedNodes, ...one.removedNodes]) if (node.nodeType === 1) inside.push(say(node)); });
  addEventListener('touchstart', (event) => {
    const { clientX: x, clientY: y } = event.touches[0];
    hit = event.target; inside = []; spot = { x, y, host: hit.closest?.('[data-action], button, a[href], .chip, [role="button"]') || hit };
    eye.disconnect(); eye.observe(document.documentElement, { childList: true, subtree: true });
  }, true);
  const lift = () => {
    if (!spot) return;
    const list = eye.takeRecords(); for (const one of list) if (spot.host.contains(one.target)) for (const node of [...one.addedNodes, ...one.removedNodes]) if (node.nodeType === 1) inside.push(say(node));
    const now = document.elementFromPoint(spot.x, spot.y);
    if (!hit.isConnected) guard.bad.push(`the button was drawn anew under the finger: ${say(hit)}`);
    else if (now !== hit) guard.bad.push(`under the finger it was ${say(hit)}, when it lifted ${say(now)}`);
    else if (inside.length) guard.bad.push(`put in or taken out under the finger: ${inside[0]}`);
    eye.disconnect();
  };
  addEventListener('touchend', lift, true);
  addEventListener('click', (event) => { if (event.isTrusted) { guard.taps += 1; if (spot && event.target !== hit && !guard.bad.length) guard.bad.push(`the tap went to ${say(event.target)}, the finger was on ${say(hit)}`); spot = null; } }, true);
};
/* What a tap changed, in words that are the same every run. */
const look = () => {
  const plain = (value) => { try { return JSON.stringify(value, (key, one) => (one instanceof Set ? [...one] : one instanceof Map ? [...one] : one instanceof Node ? 'node' : typeof one === 'function' ? 'fn' : one)) || ''; } catch { return '?'; } };
  const seen = {}; for (const key of Object.keys(view)) seen[key] = plain(view[key]);
  const app = document.getElementById('app');
  return { hash: location.hash, focus: document.activeElement?.id || document.activeElement?.dataset?.field || '', view: seen, sets: state.sessions.reduce((sum, day) => sum + day.exercises.reduce((all, lift) => all + lift.sets.length, 0), 0), days: state.sessions.length, saved: plain({ ...state, sessions: 0, log: 0, uses: 0 }), html: (app?.innerHTML.length || 0) + [...document.body.children].length * 7, classes: [...document.querySelectorAll('[class], [aria-pressed], [aria-expanded]')].map((one) => `${one.getAttribute('class')}${one.ariaPressed}${one.ariaExpanded}`).join().length, scroll: Math.round(scrollY / 40), opened: Boolean(window.opened), box: document.getElementById('draft')?.value || '' };
};
const QUIET = /At$|Centred$|^(pace|uses|status|lastTap|tapAt|draftAt|shown|motion|anim)/; /* clocks and counters */
const told = (before, after) => {
  const did = [];
  if (before.hash !== after.hash) did.push(`goes to ${after.hash}`);
  if (after.sets !== before.sets) did.push(`${after.sets - before.sets > 0 ? '+' : ''}${after.sets - before.sets} sets`);
  if (after.days !== before.days) did.push(`${after.days - before.days > 0 ? '+' : ''}${after.days - before.days} days`);
  const keys = [...new Set([...Object.keys(before.view), ...Object.keys(after.view)])].filter((key) => !QUIET.test(key) && before.view[key] !== after.view[key]).sort();
  if (keys.length) did.push(`changes ${keys.join(' ')}`);
  if (after.focus !== before.focus) did.push(`caret ${after.focus || 'away'}`);
  if (after.opened) did.push('opens a page');
  if (before.box !== after.box) did.push('writes in the box');
  if ((before.html !== after.html || before.classes !== after.classes || before.saved !== after.saved || before.scroll !== after.scroll)) did.push('shows it');
  return did;
};
/* The same tap in the same words? Everything you would notice to the letter, of the names inside at least one. */
const sameTap = (was, now) => {
  const part = (said) => { const all = said.split(' · '), inside = all.find((one) => one.startsWith('changes ')); return { seen: all.filter((one) => one !== inside && one !== 'shows it').join(' · '), names: inside ? inside.slice(8).split(' ') : [] }; };
  const a = part(was), b = part(now);
  return was === now || was === '~' || (was === 'nothing' && now === 'shows it') || (a.names.length > 0 && a.seen === b.seen && a.names.some((name) => b.names.includes(name)));
};
const HOSTS = '[data-action], button, a[href], .chip, [role="button"]';
module.exports = { SCENES, PEOPLE, browserSide, stateOf, NOTES, SOCIAL, NOW, IPHONE, HOSTS }; /* tools/icons-check.cjs looks at the same pages */
const started = Date.now();
if (require.main === module) (async () => {
  const browser = await chromium.launch();
  const open = async (person, scene, { days = 60, slow = 0, base = process.env.BASE } = {}) => {
    const context = await browser.newContext({ viewport: { width: 430, height: 932 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, userAgent: IPHONE, serviceWorkers: 'block', reducedMotion: slow ? 'no-preference' : 'reduce' });
    context.touchPart = slow ? 'speed' : `${person.who} ${scene[0]}`; /* tools/touch-hook.cjs */
    const page = await context.newPage(); page.errors = []; page.extra = [];
    page.on('pageerror', (error) => page.errors.push(error.message));
    page.on('dialog', (dialog) => { page.extra.push('asks first'); dialog.dismiss().catch(() => {}); });
    page.on('filechooser', () => page.extra.push('opens the file picker'));
    await page.addInitScript(browserSide, [stateOf('Somebody', days), JSON.stringify(NOTES), SOCIAL, NOW]);
    await context.route('**/api/**', (route) => { const url = route.request().url(); return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d', 'cardio', 'notifications'] } : /friends|social/.test(url) ? SOCIAL : { admin: person.admin, launched: ['friends', 'body3d', 'cardio', 'notifications'], cursor: 1, sessions: [], meta: null }) }); });
    await context.route((url) => !url.href.startsWith(base), (route) => route.abort());
    page.cdp = await context.newCDPSession(page);
    page.fresh = async () => {
      await page.goto('about:blank'); page.errors.length = 0; page.extra.length = 0;
      await page.goto(`${base}/${scene[1]}`);
      await page.waitForFunction(() => window.__exodiaBooted && document.querySelector('.page, #draft'), null, { timeout: 15000 });
      await page.waitForFunction((admin) => Boolean(view.isAdmin) === admin, person.admin, { timeout: 5000 });
      await page.waitForTimeout(250);
      for (const step of scene[2]) {
        if (step.startsWith('eval:')) await page.evaluate(step.slice(5)); else if (step.startsWith('type:')) await page.keyboard.type(step.slice(5));
        else { const at = await place(page, step, 0); if (!at) throw new Error(`no ${step} to open ${scene[0]}`); await finger(page, at); }
        await page.waitForTimeout(350);
      }
    };
    await page.fresh();
    return page;
  };
  /* in sight, clear of the bars; says what covers it when something does */
  const place = (page, selector, index = 0) => page.evaluate(async ([sel, at]) => {
    const one = [...document.querySelectorAll(sel)].filter((each) => shownNow(each) && !(sel.startsWith('.') && each.dataset.brief)) /* known by what it plays */[at]; if (!one) return null;
    const own = one.matches('input') && one.closest('label') ? one.closest('label') : one, bar = one.closest('.dock, .topBar, header, .sheet, .menu');
    /* until it lies still: a finger never aims at something that is still moving */
    const calm = async () => { for (let count = 0, was = ''; count < 25; count += 1) { await new Promise((done) => setTimeout(done, 60)); const { x, y } = own.getBoundingClientRect(), now = `${x} ${y}`; if (now === was) return; was = now; } };
    const first = own.getBoundingClientRect(); if (!bar && (first.top < 90 || first.bottom > innerHeight - 150)) own.scrollIntoView({ block: 'center', inline: 'center' });
    let over = '';
    for (const again of [false, true]) { /* the second time it is scrolled to first, also inside a list of its own */
      if (again) own.scrollIntoView({ block: bar ? 'nearest' : 'center', inline: 'center' });
      await calm(); over = '';
      for (const box of own.getClientRects()) for (const [fx, fy] of [[0.5, 0.5], [0.3, 0.5], [0.7, 0.5], [0.5, 0.25], [0.5, 0.75], [0.1, 0.5], [0.9, 0.5]]) {
        const x = box.left + box.width * fx, y = box.top + box.height * fy; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
        const hit = document.elementFromPoint(x, y); if (hit && own.contains(hit)) return { x, y }; over = over || (hit ? hit.outerHTML.slice(0, 110) : 'nothing');
      }
    }
    return { over: over || 'it is out of reach' };
  }, [selector, index]);
  const finger = async (page, { x, y }, held = 70) => {
    await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await page.waitForTimeout(held);
    await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const shut = (page) => page.context().close().catch(() => {});
  const fails = [], got = {}, signed = fs.existsSync(SIGNED) ? JSON.parse(fs.readFileSync(SIGNED, 'utf8')) : {};
  const ran = new Set(), fresh = [], chosen = new Set(); /* chosen: the option of a switch that is on already, a tap on it does nothing */
  const fail = (what) => { fails.push(what); console.log(`FAIL ${what}`); };
  const PAGES = process.env.PAGES?.split(';');
  const only = (name) => (PAGES ? PAGES.includes(name) : !process.env.ONLY || name.includes(process.env.ONLY));
  const tapOne = async (page, name, key) => {
    await page.fresh();
    const at = await place(page, key);
    if (!at) return 'comes and goes';
    if (at.over) return { bad: `something lies over it: ${at.over}` };
    const before = await page.evaluate(look);
    await page.evaluate(() => { guard.taps = 0; guard.bad = []; });
    await finger(page, at);
    await page.waitForTimeout(380);
    const guarded = await page.evaluate(() => ({ taps: guard.taps, bad: guard.bad })).catch(() => ({ taps: 1, bad: [] }));
    if (await page.evaluate(() => location.pathname.startsWith('/lab/')).catch(() => false)) return 'opens the Playground';
    await page.waitForFunction(() => window.__exodiaBooted && typeof view !== 'undefined', null, { timeout: 8000 }); /* a tap may load the page anew */
    const after = await page.evaluate(look);
    if (page.errors.length) return { bad: `error: ${page.errors[0]}` };
    if (guarded.bad.length) return { bad: guarded.bad[0] };
    if (!guarded.taps) return { bad: 'the tap never arrived' };
    const did = [...told(before, after), ...new Set(page.extra)];
    return (did.length > 1 ? did.filter((one) => one !== 'shows it') : did).join(' · ') || 'nothing';
  };
  if (process.env.SWEEP !== '0') {
    const jobs = [];
    const lists = PEOPLE.flatMap((person) => SCENES.filter((scene) => !scene[3] || person.admin).map((scene) => [person, scene])).filter(([person]) => !process.env.ONLY || PEOPLE.every(({ who }) => !process.env.ONLY.includes(who)) || process.env.ONLY.includes(person.who)).filter(([person, scene]) => !PAGES || PAGES.includes(`${person.who} ${scene[0]}`));
    const lanes = Number(process.env.LANES || 4);
    const work = async (list, run) => { let next = 0; await Promise.all(Array.from({ length: lanes }, async () => { while (next < list.length) await run(list[next++]); })); };
    await work(lists, async ([person, scene]) => {
      const name = `${person.who} ${scene[0]}`; if (only(name)) ran.add(name);
      try {
        const page = await open(person, scene);
        for (let count = 0, was = -1; count < 12; count += 1) { const now = await page.evaluate((hosts) => [...document.querySelectorAll(hosts)].filter(shownNow).length, HOSTS); if (now === was && count > 2) break; was = now; await page.waitForTimeout(200); } /* until the page is all there */
        const keys = await page.evaluate((hosts) => {
          const all = new Map();
          for (const one of document.querySelectorAll(hosts)) {
            if (!shownNow(one) || one.matches('[target="_blank"], [data-action="update-now"]')) continue; /* the new version: tools/update-check.cjs */
            const pick = ['mode', 'range', 'tab', 'filter', 'view', 'kind', 'key', 'panel', 'fold', 'style', 'hit'].filter((key) => one.dataset[key]).map((key) => `[data-${key}="${one.dataset[key]}"]`).join('');
            const key = one.dataset.switch ? `[data-switch="${one.dataset.switch}"][data-value="${one.dataset.value}"]` : one.dataset.places !== undefined ? '[data-places]' : one.dataset.brief ? `[data-brief="${one.dataset.brief}"]` : one.dataset.action ? `[data-action="${one.dataset.action}"]${one.dataset.action === 'pick-trend' ? '[aria-pressed="false"]' : pick}` /* a lift that isn't on already: Total is since v1150 */ : one.getAttribute('href')?.startsWith('#') ? `a[href="${one.getAttribute('href')}"]` : one.id ? `#${one.id}` : one.className && typeof one.className === 'string' ? `.${one.className.trim().split(/\s+/).map((name) => CSS.escape(name)).join('.')}` : '';
            if (key) all.set(key, all.get(key) !== false && Boolean(one.closest('.dock, .topBar, header')));
          }
          return [...all];
        }, HOSTS);
        /* The brain, notes and the map are Marcus's own until he says they are ready: no way in for a friend, not even by the address. Home in the box is everyone's (v1153). */
        const early = person.admin ? [] : await page.evaluate(() => [...['brain', 'notes', 'earth', 'music'].filter((name) => featureOn(name)), ...[...document.querySelectorAll('.door:not([data-door="log"]), .devTopBtn, .brainEmpty, .ideaTap, .earthSpot, [data-brain-open], [data-earth], [data-day-fold], [data-door]:not([data-door="log"]), .placePicks')].map((one) => one.className || one.tagName), ...(view.route === 'notes' || view.brain ? ['its page'] : [])]);
        if (early.length) fail(`${name}: a friend can reach what isn't released: ${[...new Set(early)].join(', ')}`);
        await shut(page);
        for (const [key, bar] of keys) jobs.push([person, scene, name, key, bar]);
      } catch (error) { ran.delete(name); fail(`${name} did not open: ${error.message.split('\n')[0]}`); } /* then its buttons aren't gone, nobody looked */
    });
    /* A button that a page already had isn't tapped again when only a panel on it is open, nor the box and the top bar on every page. */
    const order = new Map(lists.map(([person, [name]], index) => [`${person.who} ${name}`, index])), known = new Set();
    /* only some pages are open: a button signed on a page that isn't is tapped there, not here */
    const elsewhere = new Set(PAGES ? Object.keys(signed).filter((label) => !PAGES.includes(label.split(' | ')[0])).map((label) => `${label.split(' ')[0]}|${label.split(' | ').slice(1).join(' | ')}`) : []);
    jobs.sort((a, b) => order.get(a[2]) - order.get(b[2]));
    const all = jobs.splice(0).filter(([person, [, hash, steps], , key, bar]) => { const own = `${person.who}|${steps.some((step) => step.includes('location.hash')) ? steps.join() : hash}|${key}`, any = `${person.who}|${key}`; const seen = known.has(own) || (bar && known.has(any)); known.add(own); known.add(any); return !seen; }).filter(([, , name]) => only(name)).filter(([person, , name, key]) => signed[`${name} | ${key}`] !== undefined || !elsewhere.has(`${person.who}|${key}`));
    jobs.push(...all);
    /* one page a lane and scene: it is loaded afresh before each tap */
    const groups = []; for (const job of jobs) { const last = groups.at(-1); if (last && last[0][2] === job[2] && last.length < 8) last.push(job); else groups.push([job]); }
    await work(groups, async (group) => {
      const [person, scene] = group[0]; let page;
      try { page = await open(person, scene); } catch (error) { return fail(`${group[0][2]} did not open: ${error.message.split('\n')[0]}`); }
      for (const [, , name, key] of group) {
        const label = `${name} | ${key}`, want = signed[label];
        let did; const once = async () => { try { return await tapOne(page, name, key); } catch (error) { return { bad: `did not finish: ${error.message.split('\n')[0]}` }; } };
        did = await once();
        /* Again when it isn't as signed, so a busy computer never fails it. "shows it" may be something else that moved, so signing looks for a tap that did nothing. */
        const fine = () => !did?.bad && want !== undefined && sameTap(want, did);
        if (process.env.SIGN) { for (let more = did === 'shows it' ? 2 : 1; more; more -= 1) { const again = await once(); if (JSON.stringify(again) !== JSON.stringify(did)) did = [again, did].includes('nothing') && [again, did].includes('shows it') ? 'nothing' : '~'; } }
        else for (let more = 2; more && !fine() && (want !== undefined || did?.bad); more -= 1) did = await once();
        if (did === 'nothing' && want === undefined && await page.evaluate((sel) => { const one = [...document.querySelectorAll(sel)].find((each) => shownNow(each)); return Boolean(one?.matches('[aria-pressed="true"], [aria-selected="true"], [aria-checked="true"], .on')); }, key)) chosen.add(label);
        got[label] = did?.bad ? `BROKEN ${did.bad}` : did;
      }
      await shut(page);
    });
    for (const [label, did] of Object.entries(got)) {
      if (did.startsWith('BROKEN')) fail(`${label}: ${did.slice(7)}`);
      else if (!process.env.SIGN && signed[label] === undefined) { if (did === 'nothing' && !chosen.has(label)) fail(`${label}: a new button that does nothing`); else fresh.push(label); }
      else if (!process.env.SIGN && !sameTap(signed[label], did)) fail(`${label}: it did "${signed[label]}", now "${did}"`);
    }
    if (!process.env.SIGN) for (const label of Object.keys(signed)) if (ran.has(label.split(' | ')[0]) && got[label] === undefined) fail(`${label}: the button is gone`);
    if (fresh.length) console.log(`New since the list was signed, each does something (SIGN=1 keeps them from ever getting lost): ${fresh.join(', ')}`);
    console.log(`${jobs.length} buttons tapped (${Math.round((Date.now() - started) / 1000)} s)`);
    if (process.env.SIGN && fails.some((one) => /did not (finish|open)/.test(one))) console.log('Not signed: some buttons or pages never got their turn.');
    else if (process.env.SIGN) { const all = Object.fromEntries(Object.entries({ ...Object.fromEntries(Object.entries(signed).filter(([label]) => !ran.has(label.split(' | ')[0]))), ...got }).filter(([, did]) => !did.startsWith('BROKEN')).sort(([a], [b]) => (a < b ? -1 : 1))); fs.writeFileSync(SIGNED, `${JSON.stringify(all, null, 1)}\n`); console.log(`Signed ${Object.keys(all).length}`); }
  }
  /* No tap may ever get slower than it was in v780 (Marcus, 23 Dec). Both versions are tapped in turns on the same computer, so a busy or
     slow one never decides. What counts: all work from the finger landing, plus from the finger lifting to the new picture. */
  if (process.env.SPEED !== '0') {
    const { execSync } = require('child_process'), http = require('http'), os = require('os');
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'exodia-fast-')), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
    const repo = { cwd: path.join(__dirname, '..'), stdio: 'pipe' };
    try { execSync(`git cat-file -e ${SPEED_OF}^{tree}`, repo); } catch { execSync(`git fetch -q --depth=1 origin ${SPEED_OF}`, repo); } /* a fresh cloud clone holds only the newest commits */
    execSync(`git archive ${SPEED_OF} public | tar -x -C ${folder}`, repo);
    const server = http.createServer((request, response) => { let file = path.join(folder, 'public', decodeURIComponent(request.url.split('?')[0])); if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(folder, 'public/index.html'); response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(response); });
    await new Promise((done) => server.listen(0, '127.0.0.1', done));
    const bases = [`http://127.0.0.1:${server.address().port}`, process.env.BASE], lines = [];
    const timed = async (page, selector) => {
      let at = await place(page, selector); for (let count = 0; count < 8 && (!at || at.over); count += 1) { await page.waitForTimeout(250); at = await place(page, selector); } /* the menu may still be closing */
      if (!at || at.over) return null;
      await page.evaluate(() => {
        window.took = 0; const once = { once: true, capture: true }; let land = 0;
        addEventListener('touchstart', () => { const from = performance.now(), after = new MessageChannel(); after.port1.onmessage = () => { land = performance.now() - from; }; after.port2.postMessage(0); }, once);
        addEventListener('touchend', () => { const from = performance.now(); addEventListener('click', () => requestAnimationFrame(() => { const drawn = new MessageChannel(); drawn.port1.onmessage = () => { window.took = land + performance.now() - from; }; drawn.port2.postMessage(0); }), once); }, once);
      });
      await finger(page, at); await page.waitForFunction(() => window.took, null, { timeout: 3000 }).catch(() => {}); await page.waitForTimeout(700); /* past anything a tap still does a little later */
      return page.evaluate(() => window.took);
    };
    /* one tap at a time on a quiet computer; two pages a version, loaded anew for each button */
    const pairs = {};
    const speed = async ([name, hash, selector, back]) => {
      let pages = pairs[hash] ||= await Promise.all(bases.map((base) => open(PEOPLE[0], ['speed', hash, []], { days: 1100, slow: 4, base })));
      const ready = async () => { for (const page of pages) { await page.cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await page.fresh();
      /* What runs by itself stands still in both versions: the examples typed in the box, and the figure that tries to load again (there is no 3D here).
         Each page is at another moment of those, so one of them in the way of a finger decided what was slower (26 Dec, Edit a day: 39 ms of it). */
      await page.evaluate(() => { body3dTries = 9; clearTimeout(typewriter.timer); const hint = document.querySelector('.dock .prompt .hint'); if (hint) hint.textContent = ''; }); await page.waitForTimeout(500); await page.cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); } };
      await ready();
      let times = [[], []], first = null; let lost = 0, turn = 0;
      const round = async (count) => { for (const end = turn + count; turn < end; turn += 1) for (const which of turn % 2 ? [1, 0] : [0, 1]) { if (back && turn) { await pages[which].evaluate(back); await pages[which].waitForTimeout(500); } const took = await timed(pages[which], selector); times[which].push(took || 0); if (!took && which) { lost += 1; lines.push(`${name}: tap ${turn + 1} ${took === null ? `had ${JSON.stringify(await place(pages[1], selector))}` : 'was lost'}`); } } };
      const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] || 0;
      /* tap for tap, as opening and closing cost differently; and the quickest of each, which a busy moment can't touch */
      const least = (list, odd) => Math.min(...list.filter((_, index) => index % 2 === odd)), apartNow = () => Math.min(middle(times[1].map((took, index) => took - times[0][index])), Math.max(...[0, 1].map((odd) => least(times[1], odd) - least(times[0], odd))));
      const apart = () => (first === null ? apartNow() : (first + apartNow()) / 2);
      const limit = () => 50; /* Marcus, 27 Dec, said Yes to "stop from 0.05 s slower" than v780, what a finger can feel (it was a frame or 15%, and the live app itself failed). Less is said below and goes on the open list, tools/check.cjs */
      await round(4);
      /* Looks slower: once more with the pages opened the other way round, as the one opened last is always a little slower (v810 against
         itself: 27 ms), and both ways count the same. Then look longer before saying so. */
      if (apart() > limit()) { first = apart(); for (const page of pages) await shut(page); pages = pairs[hash] = []; for (const which of [1, 0]) pages[which] = await open(PEOPLE[0], ['speed', hash, []], { days: 1100, slow: 4, base: bases[which] }); await ready(); times = [[], []]; turn = 0; await round(4); }
      for (let more = 2; more && apart() > limit(); more -= 1) await round(6);
      const [was, now] = times.map((list) => Math.round(middle(list)));
      if (lost || !now) return fail(`${name}: ${lost} taps got no answer`);
      lines.push(`${name} ${now} ms (was ${was})`);
      if (apart() > 16 && apart() <= limit()) console.log(`SLOWER ${name} ${Math.round(apart())} ms`);
      if (apart() > limit()) fail(`${name} got ${Math.round(apart())} ms slower: ${now} ms, it was ${was} ms in the version Marcus calls fast`);
    };
    for (const one of [...SPEED].sort((a, b) => (a[1] < b[1] ? -1 : 1))) { for (const hash of Object.keys(pairs)) if (hash !== one[1]) { for (const page of pairs[hash]) await shut(page); delete pairs[hash]; } try { await speed(one); } catch (error) { fail(`speed of ${one[0]}: ${error.message.split('\n')[0]}`); } }
    for (const page of Object.values(pairs).flat()) await shut(page);
    console.log(lines.join(' · '));
    server.close(); fs.rmSync(folder, { recursive: true, force: true });
  }
  await browser.close();
  console.log(fails.length ? `Taps check: ${fails.length} failed.` : `Taps check passed (${Math.round((Date.now() - started) / 1000)} s).`);
  process.exit(fails.length ? 1 : 0);
})();

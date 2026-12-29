// What looks the same is the same (Marcus, 26 Dec: "in the next view that looks exactly the same, it's gone"). Every piece of the notes in
// Mind (line, dots, name, checkbox, links, buttons) is counted outside the brain and inside it: one that is in one place and not in the
// other fails here by itself, also a piece nobody has thought of yet. A difference on purpose stands in MEANT, with whose word it is.
// Also: the open dot is the title and follows the finger, and Home's Mind card answers the mouse as Mind does.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/same-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Same check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
const MEANT = {}; /* 'piece': 'whose word, when' */
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : JSON.stringify(more)?.slice(0, 500)); };
const LONG = `Hips open up after ten minutes of slow squats. ${'Keep the ribs down and breathe into the back. '.repeat(16)}`;
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  await Promise.all([430, 1440].map(async (wide) => {
    const phone = wide === 430, at = phone ? 'phone' : 'computer';
    const context = await browser.newContext({ viewport: { width: wide, height: phone ? 932 : 900 }, deviceScaleFactor: 1, hasTouch: phone, isMobile: phone, serviceWorkers: 'block' }), page = await context.newPage();
    page.on('pageerror', (error) => say(false, `${at}, error: ${error.message}`));
    await context.addInitScript((data) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, JSON.stringify({ version: 1, deviceId: 'same-check', name: 'Same test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } }));
    await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
    await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
    await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
    const ev = (what, arg) => page.evaluate(what, arg), rest = (ms) => page.waitForTimeout(ms), shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `same-${name}-${wide}.png`) }); };
    const settled = async () => { await rest(250); await page.waitForFunction(() => { const list = document.querySelector('.brainList'); return list && list.getAnimations({ subtree: true }).every((one) => one.playState === 'finished'); }, null, { timeout: 15000 }); }; /* drawn slowly here, an animation takes longer than its time */
    const calm = async () => { await rest(200); await page.waitForFunction('!veilBusy', null, { timeout: 40000 }); await rest(900); };
    try {
      await page.goto(`${process.env.BASE}/#/`);
      await page.waitForFunction("window.__exodiaBooted && view.isAdmin && notesOn() && brainOn() && typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 60000 });
      await ev((long) => { const now = Date.now(), one = (id, place, text, back, more = {}) => wholeNote({ id, place, text, at: now - back * 60000, moved: true, ...more }); openNotes(); notes = [one('a', 'todo', 'Fix the hallway light', 1), one('b', 'work', 'Kitchen plan', 2), one('c', 'todo', 'Order the kitchen lamp', 3, { under: 'b' }), one('d', 'training', long, 4), one('e', 'ideas', 'A table made of old doors', 5), one('f', 'thoughts', 'The light was nice today', 6)]; saveNotes(); beadsNow(); render(); }, LONG);
      if (!phone) { /* the Mind card on Home */
        await page.waitForFunction('headLive', null, { timeout: 40000 }); await rest(1500);
        const card = () => ev(() => ({ says: document.querySelector('.landName.rests')?.textContent || '', at: body3d.brainState().angle, rows: [...document.querySelectorAll('.brainCard :is(.inNote, .headName)')].map((row) => Math.round(row.getBoundingClientRect().top)).join() }));
        const before = await card(); await page.hover('.brainCard [data-brain-note="a"]'); await rest(1500); const on = await card();
        say(on.says === 'To do' && Math.abs(on.at - before.at) > 0.2 && on.rows === before.rows, 'computer, Home: resting on a to-do lights To do, turns the head to it and moves no row', [before, on]); await shot('card');
        await page.hover('.brainCard [data-brain-note="b"]'); await rest(700); say((await card()).says === 'Projects', 'computer, Home: the next note, its own part');
        await page.mouse.move(400, 850); await rest(1000) /* the way over to the note at the right takes 600 ms */; const off = await card(); await rest(900); say(!off.says && (await card()).at !== off.at, 'computer, Home: away from it the head goes on as before', off);
      }
      const pieces = (open) => ev((open) => {
        const found = new Set(), list = document.querySelector('.brainList'), seen = (one) => { if (!one.getClientRects().length) return false; for (let up = one; up && up !== document.body; up = up.parentElement) { const { opacity, visibility } = getComputedStyle(up); if (Number(opacity) < 0.05 || visibility === 'hidden') return false; } return true; };
        if (!list) return [];
        for (const one of list.querySelectorAll('*')) {
          const row = one.closest('.bnNote'); if ((open && row && !row.classList.contains('on')) || one.closest('svg') !== null && one.tagName !== 'svg' || !seen(one)) continue;
          found.add(`${one.closest('.muscleRow') ? 'row ' : ''}${one.tagName.toLowerCase()}${[...one.classList].filter((name) => !['on', 'front', 'here', 'open', 'num', 'still', 'peek'].includes(name)).sort().map((name) => `.${name}`).join('')}${Object.keys(one.dataset).sort().map((name) => `[${name}]`).join('')}`);
        }
        return [...found].sort();
      }, open);
      const top = () => ev(() => Math.round(document.querySelector('.brainOne header').getBoundingClientRect().top)), seen = {}, tops = {};
      for (const where of ['outside', 'inside']) {
        if (where === 'outside') { await ev(() => mindGo({ sel: partOf('todo'), note: null })); await page.waitForFunction('view.brain'); } else { await ev(() => insideOpen()); await page.waitForFunction('inside?.frame', null, { timeout: 40000 }); }
        await calm();
        for (const [name, brain] of Object.entries({ 'To do': ['todo', null], 'an open to-do': ['todo', 'a'], Movement: ['training', null], 'an open long note': ['training', 'd'] })) {
          await ev(([part, note]) => brainGo({ sel: partOf(part), note }), brain); await settled(); (seen[name] ||= {})[where] = await pieces(Boolean(brain[1])); if (phone) (tops[name] ||= {})[where] = await top(); await shot(`${where}-${name.replace(/ /g, '-')}`);
        }
        if (!phone) continue;
        /* the line, and the row under it, drag the list; sideways the dots open under the finger */
        await ev(() => brainGo({ sel: partOf('todo'), note: null })); await rest(500); const from = await top(), cdp = await context.newCDPSession(page);
        const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
        for (const [what, spot] of [['the line', '.brainOne > .grabber'], ['the row of dots', '.brainOne header']]) {
          if (!await page.locator(spot).isVisible()) { say(false, `phone, ${where}: ${what} is there`); continue; }
          const box = await page.locator(spot).boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2; await touch('touchStart', x, y); for (let i = 1; i <= 8; i++) { await touch('touchMove', x, y - i * 15); await rest(16); } for (let i = 0; i < 5; i++) { await rest(50); await touch('touchMove', x, y - 120 + (i % 2) * 0.4); } await touch('touchEnd'); await rest(400);
          const now = await top(); say(Math.abs(from - now - 120) < 16 && await ev(() => view.brain.sel === partOf('todo')), `phone, ${where}: ${what} pulls the notes up`, [from, now]); await page.tap('.brainOne > .grabber'); await rest(450); say(await top() === from, `phone, ${where}: a tap on the line puts them back`, await top());
        }
        const open = () => ev(() => [...document.querySelectorAll('.brainOne nav button')].map((dot) => dot.querySelector('.mindDot').offsetWidth)), head = await page.locator('.brainOne header').boundingBox(), was = await open(), y = head.y + head.height / 2, here = await ev(() => partOf('todo') + 1);
        say(was.filter((one) => one > 2).length === 1 && was[here] > 40, `phone, ${where}: one dot is open, the one you are at`, was);
        await touch('touchStart', 300, y); for (let i = 1; i <= 6; i++) { await touch('touchMove', 300 - i * 20, y); await rest(16); } await rest(120); const half = await open(); say(half[here] < was[here] - 10 && half[here + 1] > 10, `phone, ${where}: halfway, both dots follow the finger`, half); await touch('touchEnd'); await settled();
        const after = await open(); say(after[here] < 2 && after[here + 1] > 40, `phone, ${where}: let go, the next one is open`, after);
        const fits = await ev(async () => { const bad = []; for (let sel = 0; sel < BRAIN_PARTS.length; sel++) { brainGo({ sel, note: null }); await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))); await Promise.all(document.querySelector('.brainOne').getAnimations({ subtree: true }).map((one) => one.finished.catch(() => {}))); const nav = document.querySelector('.brainOne nav'), dot = nav.querySelector('[aria-pressed="true"] .mindDot'); if (nav.scrollWidth > nav.clientWidth + 1 || dot.scrollWidth > dot.clientWidth + 1) bad.push([BRAIN_PARTS[sel].name, nav.scrollWidth, nav.clientWidth, dot.scrollWidth, dot.clientWidth].join(" ")); } return bad; }); say(!fits.length, `phone, ${where}: every name fits in its row`, fits);
      }
      for (const [name, { outside, inside }] of Object.entries(seen)) {
        const gone = outside.filter((one) => !inside.includes(one) && !MEANT[one]), more = inside.filter((one) => !outside.includes(one) && !MEANT[one]);
        say(outside.length > 5 && !gone.length && !more.length, `${at}, ${name}: the same pieces inside the brain as outside`, { 'missing inside': gone, 'missing outside': more });
        if (phone) say(tops[name].outside === tops[name].inside, `phone, ${name}: at the same height`, tops[name]);
      }
    } catch (error) { say(false, `${at}, stopped: ${error.message.slice(0, 300)}`); }
  }));
  await browser.close();
  console.log(fails ? `${fails} failed` : 'Same check passed: what looks the same is the same, outside and inside the brain.'); process.exit(fails ? 1 : 0);
})();

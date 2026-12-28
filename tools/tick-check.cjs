// Every to-do has the same checkbox (Marcus, 26 Dec): one look, one tap, the row stays where it is. On Home's Mind card, in
// Mind, on the calendar, in the panel over the box, under "Same topic" and on the map.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/tick-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : more); };
const LOG = JSON.stringify({ version: 1, deviceId: 'tick-check', name: 'Tick test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  await Promise.all([393, 1440].filter((wide) => !process.env.WIDE || Number(process.env.WIDE) === wide).map(async (wide) => {
    const phone = wide === 393, at = phone ? 'phone' : 'computer';
    const context = await browser.newContext({ viewport: { width: wide, height: phone ? 852 : 900 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: phone, isMobile: phone, serviceWorkers: 'block' }), page = await context.newPage();
    page.on('pageerror', (error) => say(false, `error: ${error.message}`));
    await context.addInitScript(([data]) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); }, [LOG]);
    await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
    if (THREE) await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
    await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
    await page.goto(`${process.env.BASE}/#/`);
    await page.waitForFunction("window.__exodiaBooted && view.isAdmin && notesOn() && typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 60000 });
    await page.evaluate(() => {
      const now = Date.now(), one = (id, place, text, back, more = {}) => ({ id, place, text, at: now - back * 60000, date: todayIso(), time: '10:00', topic: '', tags: [], moved: true, own: true, ...more });
      openNotes(); notes = [one('a', 'todo', 'Buy chalk', 1), one('b', 'ideas', 'A slower descent on squats, with a pause', 2), one('c', 'todo', 'Ring the plumber', 3), one('d', 'work', 'Kitchen plan', 4), one('e', 'todo', 'Order the kitchen lamp', 5, { under: 'd' }), one('f', 'thoughts', 'The light was nice today', 6)];
      saveNotes(); render(); syncBrainList();
    });
    await page.waitForTimeout(1200);
    const look = (where) => page.evaluate((where) => { const tick = document.querySelector(where); if (!tick) return null; const { width, height, borderRadius, color, backgroundColor, boxShadow } = getComputedStyle(tick); return { size: `${width} ${height} ${borderRadius}`, on: tick.getAttribute('aria-pressed'), backgroundColor, ring: boxShadow !== 'none', mark: Boolean(tick.querySelector('svg')), color }; }, where);
    const spots = (where) => page.evaluate((where) => [...document.querySelectorAll(`${where} :is(.noteTick, .inNote, .bnNote, .bnText, .bnAsk, time, .noteText, .noteTime, .noteMini, .noteMiniMain, .tripNote)`)].map((one) => { const { x, y, width, height } = one.getBoundingClientRect(); return [x, y, width, height].map(Math.round).join(' '); }).join('|'), where);
    const press = async (where) => { if (phone) await page.locator(where).first().tap(); else await page.locator(where).first().click(); await page.waitForTimeout(500); };
    const shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}-${wide}.png`) }); };
    let first = null;
    const holds = async (name, box, id, done) => {
      const where = `${box} .noteTick[data-tick="${id}"]`, empty = await look(where);
      if (!empty) { say(false, `${at}, ${name}: a to-do has the checkbox`); await shot(`${name}-missing`); return; }
      first ||= empty.size;
      await page.locator(where).first().evaluate((tick) => { const { top, bottom } = tick.getBoundingClientRect(); if (top < 80 || bottom > innerHeight - 220) tick.scrollIntoView({ block: 'center', behavior: 'instant' }); }); await page.waitForTimeout(500); /* in reach of a finger first, so the test itself scrolls nothing */
      const before = await spots(box); await press(where);
      const full = await look(where), after = await spots(box);
      say(empty.size === first && empty.size === '22px 22px 15px' && empty.ring && empty.on === 'false', `${at}, ${name}: the same empty ring`, JSON.stringify(empty));
      say(full?.on === 'true' && full.mark && !full.ring && full.backgroundColor === 'rgb(111, 155, 106)', `${at}, ${name}: a tap fills it green with a check`, JSON.stringify(full));
      say(await page.evaluate((id) => notes.find((note) => note.id === id).done === true, id), `${at}, ${name}: it is done`);
      say(before === after, `${at}, ${name}: nothing moves`, `\n${before}\n${after}`);
      if (done) await done();
      await shot(name); await press(where);
      say(await page.evaluate((id) => !notes.find((note) => note.id === id).done, id) && (await look(where))?.on === 'false', `${at}, ${name}: a second tap takes it back`);
    };
    await holds('home', '.brainCard', 'a', async () => say(await page.evaluate(() => !view.brain), `${at}, home: Mind stays closed`));
    await page.evaluate(() => { dayGo(todayIso()); }); await page.waitForTimeout(1200);
    await page.evaluate(() => noteAction('note-open', { dataset: { id: 'd' } })); await page.waitForTimeout(400); await page.locator('#note-d [data-action="note-topic"][data-group="todo"]').first().click(); await page.waitForTimeout(500); /* the cursor is in the note since v891: a real click on its topic */
    await holds('same-topic', '.topicIn', 'e');
    await page.evaluate(() => { document.activeElement?.blur?.(); view.noteOpen2 = null; location.hash = '#/'; }); await page.waitForTimeout(600);
    await page.evaluate(() => { view.composer = true; view.noteForce = 'note'; render(); }); await page.waitForTimeout(700);
    await holds('box', '.notePanel', 'c');
    await page.evaluate(() => { view.composer = false; view.noteForce = null; dayGo(todayIso()); }); await page.waitForTimeout(1200);
    await holds('calendar', '.dayAll', 'c');
    await page.evaluate(() => { location.hash = '#/'; }); await page.waitForTimeout(600);
    await page.evaluate((phone) => brainOpen({ sel: phone ? null : 0, note: null }), phone); await page.waitForTimeout(300); await page.waitForFunction(() => !veilBusy, null, { timeout: 30000 }); await page.waitForTimeout(2500);
    if (!phone) { await page.evaluate(() => brainGo({ sel: BRAIN_PARTS.findIndex((part) => part.id === 'todo'), note: null })); await page.waitForTimeout(1200); }
    await holds('mind', '.b3dList.brainList' /* not the note the mouse reads in the middle */, 'c', async () => say(await page.evaluate(() => view.brain && !view.brain.note), `${at}, mind: it opens no note`));
    await page.evaluate(() => { view.brainTopic = 'd'; brainGo({ sel: partOf('work'), note: 'd' }); }); await page.waitForTimeout(1500);
    await holds('mind-topic', phone ? '.bnTopicRow' : '.brainRead .bnTopicRow', 'e'); /* on the computer it is read in the middle (Marcus, 28 Dec) */
    /* the Earth's list of a week and a trip draw their notes with mapNote */
    await page.evaluate(() => { const box = document.createElement('div'); box.className = 'earth'; box.innerHTML = `<div class="tickMap" style="width:320px">${notes.slice(0, 3).map(mapNote).join('')}</div>`; document.body.append(box); }); await page.waitForTimeout(300);
    await holds('map', '.earth .tickMap', 'c');
    /* one straight column, whatever stands beside it (Marcus, 26 Dec: "they can never squiggle around") */
    await page.evaluate(() => {
      document.querySelector('.tickMap')?.parentElement.remove(); const now = Date.now(), one = (id, text, back, more = {}) => ({ id, place: 'todo', text, at: now - back * DAY, date: isoOf(now - back * DAY), time: '08:35', topic: '', tags: [], moved: true, own: true, ...more });
      notes = [one('a', 'Buy chalk', 0), one('b', 'Ring the plumber', 1), one('c', 'Order the kitchen lamp', 6, { under: 'h' }), one('d', 'Fly ARN to GDN on 14 January', 2, { due: now + 19 * DAY }), one('e', 'Buy a very long rope for the garage, the one with the two hooks', 0, { due: now + 2 * DAY }), one('f', 'Sell the old bench', 500), one('g', 'A thought between them', 1, { place: 'thoughts' }), one('h', 'Kitchen plan', 1, { place: 'work' }), one('i', 'Notify works', 2, { place: 'work', under: 'h' })];
      saveNotes(); render(); brainGo({ sel: null, note: null, all: true });
    }); await page.waitForTimeout(900);
    const straight = async (name, box, least) => {
      const found = await page.evaluate((box) => { const edge = (list) => [...new Set([...document.querySelectorAll(list)].filter((one) => one.getBoundingClientRect().width).map((one) => Math.round(one.getBoundingClientRect().right)))]; return { many: document.querySelectorAll(`${box} .noteTick`).length, ticks: edge(`${box} .noteTick:not(.bnLinkRow > *)`), times: edge(`${box} :is(.bnNote > time, .noteSide > .noteTime, .searchKind)`) }; }, box);
      /* left of the words, 9 px from them, the words of every row on one line and its square or dot under or over the ring's middle (Marcus, 26 Dec) */
      const left = await page.evaluate((box) => { const seen = (list) => [...document.querySelectorAll(list)].map((one) => one.getBoundingClientRect()).filter((one) => one.width), uniq = (list) => [...new Set(list.map((one) => Math.round(one)))]; return { words: uniq(seen(`${box} :is(.bnNote > .bnWords > .bnText, .noteMiniText, .inNote > span)`).map((one) => one.left)), rings: uniq(seen(`${box} :is(.bnNote, .noteMini, .inNoteRow) > .noteTick`).map((one) => one.right + 9)), dots: uniq(seen(`${box} :is(.noteMini .noteDot, .inNote > i)`).map((one) => one.left + one.width / 2 + 20)), links: uniq(seen(`${box} .bnLinks:has(.noteTick) .bnLink:not(.about) > span:not(:empty)`).map((one) => one.left)) }; }, box);
      say(left.words.length === 1 && left.rings.join() === left.words.join() && (!left.dots.length || left.dots.every((x) => Math.abs(x - left.words[0]) <= 1)) && left.links.length <= 1, `${at}, ${name}: checkboxes left, words and dots in line with them`, JSON.stringify(left));
      say(found.many >= least && found.ticks.length === 1 && found.times.length <= 1, `${at}, ${name}: the checkboxes stand in one column, the times too`, JSON.stringify(found));
    };
    await straight('newest', '.brainList', 6); await shot('newest-straight');
    await page.evaluate(() => brainGo({ sel: partOf('todo'), note: null })); await page.waitForTimeout(900); await straight('to do', '.brainList', 6);
    /* Marcus, 27 Dec: open, a part says its name and then come its notes; what a note is tied to hangs from it; one about more days has its ring; nothing is said twice */
    const top = await page.evaluate(() => { const list = document.querySelector('.brainList'), title = list.querySelector('.muscleRow.open, header'), first = list.querySelector('.bnNote'); return { said: list.querySelector('.muscleRow.open > span, nav [aria-pressed="true"] .mindDot').innerText.trim(), head: Boolean(list.querySelector('.b3iHead')), gap: Math.round(first.getBoundingClientRect().top - title.getBoundingClientRect().bottom), hung: [...list.querySelectorAll('.bnLinkRow:not(.about)')].every((row) => row.querySelector('.treeBend')) }; });
    say(top.said === 'To do' && !top.head && top.gap >= 0 && top.gap < 24 && top.hung, `${at}, To do: its name, then its notes, and what they are tied to hangs from them`, JSON.stringify(top));
    const days = await page.evaluate(() => [hasTick({ place: 'todo', until: 1 }), hasTick({ place: 'finds', until: 1 })].join()); say(days === 'true,false', `${at}: a to-do about more days has the checkbox too`, days);
    const once = await page.evaluate(() => {
      const X = 'Get mum a garden hose', two = (mine, theirs, had, own) => (noteMerged({ id: 'q', at: 1, text: mine }, { id: 'q', at: 1, text: theirs }, had, own).lines || []).map((line) => line.text).join('|'), kept = (text, line, more = {}) => onceOnly({ text, lines: [{ at: 2, text: line, ...more }] }).lines?.length || 0;
      return [two(`${X} Done`, X, null), two('Get mum a hose', X, null, [fingerprint(X)]), two('Get mum a hose', X, null), kept(`${X} Done`, X), kept(X, X), kept(X, 'garden hose'), kept(X, 'The green one'), kept(X, X, { files: [1] })].join(' ; ');
    });
    say(once === ' ;  ; Get mum a garden hose ; 0 ; 0 ; 1 ; 1 ; 1', `${at}: what a note says already never comes back as a line under it, everything else stays`, once);
    /* the dot of a linked note: not when it lives where you are */
    await page.evaluate(() => brainGo({ sel: partOf('work'), note: null })); await page.waitForTimeout(900);
    const dots = await page.evaluate(() => [...document.querySelectorAll('.brainList .bnLink:not(.about)')].map((link) => `${link.querySelector('em')?.textContent || 'here'} ${Boolean(link.querySelector('i'))}`).sort().filter((one, index, all) => all.indexOf(one) === index).join());
    say(dots === 'To do true,here false', `${at}, Projects: a dot and a place only on what lives somewhere else`, dots);
    await shot('projects-straight'); await page.evaluate(() => brainClose()); await page.waitForFunction(() => !view.brain && !veilBusy, null, { timeout: 15000 });
    await page.evaluate(() => { view.composer = true; view.noteForce = 'note'; render(); }); await page.waitForTimeout(700); await straight('home', '.brainCard', 2); await shot('home-straight'); await straight('box', '.notePanel', 5); await shot('box-straight');
    await context.close();
  }));
  await browser.close();
  console.log(fails ? `Tick check: ${fails} problem(s)` : 'Tick check passed: one checkbox on every to-do.');
  process.exit(fails ? 1 : 0);
})().catch((error) => { console.log(`FAIL ${error.message.slice(0, 600)}`); process.exit(1); });

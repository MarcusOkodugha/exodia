// The mouse shows what a click shows (Marcus, 28 Dec: "I don't have to click it. For everything I say, can we have hover?", "the same place
// with the same button, but in another place, you don't have it"). Two halves:
//   1. every kind of thing you can click stands in tools/clicks.json: it shows something (then the mouse does too), it moves the rows under
//      the mouse, it goes somewhere, or it does something. A new kind that isn't there fails, so nobody can forget to choose.
//   2. on Home and Trends: resting on each kind that shows changes its card, moves nothing under the mouse, is gone when the mouse is, and is
//      to the letter what the click then shows.
// Use: sh tools/with-server.sh node tools/shows-check.cjs      LIST=1: only the first half, and what isn't chosen yet
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), text = fs.readdirSync(path.join(root, 'public/js')).map((name) => fs.readFileSync(path.join(root, 'public/js', name), 'utf8')).join('\n');
let bad = 0; const hold = (name, ok, more = '') => { if (!ok) bad += 1; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || more === '' ? '' : `: ${typeof more === 'string' ? more : JSON.stringify(more)}`}`); };

/* every kind: a button's action, or for one without it the first data- word it has. A link goes somewhere by itself. */
const kinds = new Set([...text.matchAll(/data-action="([a-z0-9-]+)"/g)].map((one) => one[1]));
for (const [, tag, rest] of text.matchAll(/<([a-z]+)\b((?:[^>`$]|\$\{[^}]*\}|\$)*)>/g)) if (tag !== 'a' && (tag === 'button' || /role="button"/.test(rest)) && !/data-action/.test(rest)) { const word = /\sdata-([a-z0-9-]*[a-z0-9])/.exec(rest)?.[1]; if (word) kinds.add(`[${word}]`); }
const clicks = JSON.parse(fs.readFileSync(path.join(__dirname, 'clicks.json'), 'utf8')), GROUPS = ['shows', 'moves', 'goes', 'does', 'open'], chosen = new Map();
for (const group of GROUPS) for (const kind of Array.isArray(clicks[group]) ? clicks[group] : Object.keys(clicks[group])) { hold(`${kind} stands once in tools/clicks.json`, !chosen.has(kind)); chosen.set(kind, group); }
const missing = [...kinds].filter((kind) => !chosen.has(kind)).sort(), gone = [...chosen.keys()].filter((kind) => !kinds.has(kind));
hold('every kind of tap says what it is', !missing.length, `${missing.join(', ')}\n     Put each in tools/clicks.json: "shows" (a click shows something: then the mouse on it shows the same, by SHOWS or restOn in public/js/43-shows.js), "moves" (what opens would move the rows under the mouse), "goes" (another page) or "does" (it changes, saves, sends, or is a control)`);
hold('nothing in tools/clicks.json that is gone', !gone.length, gone.join(', '));
const inCard = /const SHOWS = \{([\s\S]*?)\n\};/.exec(text)[1].match(/^ {2}'?([\w-]+)'?:/gm).map((one) => one.replace(/[ ':]/g, ''));
for (const kind of inCard) hold(`${kind} is under "shows"`, chosen.get(kind) === 'shows');
if (process.env.LIST) { console.log(missing.join('\n')); process.exit(bad ? 1 : 0); }

const { chromium } = require('playwright');
const T0 = Date.parse('2026-12-28T09:36:00Z'), iso = (back) => new Date(T0 - back * 86400000).toISOString().slice(0, 10);
const LIFTS = [['Bench Press', 80], ['Squat', 110], ['Deadlift', 140], ['Overhead Press', 50], ['Barbell Row', 70], ['Barbell Curl', 35]];
const LOG = JSON.stringify({ version: 1, deviceId: 'shows', name: 'Alex', started: true, bests: {}, log: [], sessions: Array.from({ length: 70 }, (_, at) => ({ date: iso(1 + at * 2), exercises: LIFTS.filter((one, i) => (i + at) % 3 === 0).map(([name, kg]) => ({ name, sets: [{ kg: String(Math.round(kg * (1.5 - at / 300))), reps: '5' }] })) })), body: { kg: 84, cm: 182, sex: 'male', birth: 1992 } });
/* what to rest on, and the card that shows it */
const SEEN = [
  ['pick-trend', '[data-action="pick-trend"][aria-pressed="false"]', '.trendsPage > .list'],
  ['open-trend', '.center .exName[data-on]:not([data-name="Bench Press"])', '.right .trendsPage > .list'], /* a lift in an open day, Home only: on Trends a click goes to it */
  ['range', '.chartHead [data-action="range"][aria-pressed="false"]', '.trendsPage > .list'],
  ['web-now', '[data-action="web-now"][aria-pressed="false"]', '.webCard'],
  ['pick-week', '[data-action="pick-week"][aria-pressed="false"]', '.weekChart'],
  ['visit-day', '.calDay.shade2[data-action="visit-day"]:not(.picked)', '.calCard']
];
for (const kind of inCard) hold(`${kind} is looked at here`, SEEN.some((one) => one[0] === kind), 'add it to SEEN');
(async () => {
  const browser = await chromium.launch();
  await Promise.all(['#/', '#/trends'].map(async (hash) => {
    const where = hash === '#/' ? 'Home' : 'Trends', context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, serviceWorkers: 'block', timezoneId: 'Europe/Stockholm', reducedMotion: 'reduce' }), page = await context.newPage();
    page.setDefaultTimeout(5000); page.on('pageerror', (error) => hold(`${where}: no error`, false, error.message));
    try {
      await page.clock.setFixedTime(new Date(T0));
      await context.addInitScript((log) => { if (localStorage.getItem('exodia.v1')) return; localStorage.setItem('exodia.v1', log); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, LOG);
      await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
      await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
      await page.goto(`${process.env.BASE}/${hash}`); await page.waitForFunction('window.__exodiaBooted && document.querySelector(".calCard")', null, { timeout: 30000 }); await page.waitForTimeout(1500);
      const away = async () => { await page.mouse.move(650, 2); await page.waitForTimeout(420); };
      const apart = (one, two) => { let at = 0; while (at < one.length && one[at] === two[at]) at += 1; return [one.slice(Math.max(0, at - 50), at + 80), two.slice(Math.max(0, at - 50), at + 80)]; };
      for (const [kind, what, card] of SEEN) {
        if (kind === 'open-trend') { if (hash !== '#/') continue; await page.evaluate(() => { view.open.add(state.sessions.map((one) => one.date).sort().at(-1)); render(); }); await page.waitForTimeout(700); }
        await away();
        const spot = await page.evaluate(([what, kind]) => { const all = [...document.querySelectorAll(what)], one = kind === 'visit-day' ? all.at(-1) : all[0]; if (!one) return null; one.scrollIntoView({ block: 'center', behavior: 'instant' }); window.restsOn = `[data-action="${kind}"]${['name', 'on', 'days', 'now', 'index', 'date'].filter((key) => one.dataset[key] !== undefined).map((key) => `[data-${key}="${one.dataset[key]}"]`).join('')}`; const { left, top, width, height } = one.getBoundingClientRect(); return [left + width / 2, top + height / 2]; }, [what, kind]);
        if (!spot) { hold(`${where}: ${kind} is on the page`, false); continue; }
        await page.waitForTimeout(150);
        const now = () => page.evaluate((card) => { const { top, height } = document.querySelector(window.restsOn).getBoundingClientRect(); return { top: top + height / 2, html: document.querySelector(card).outerHTML.replace(/ (style|class)=""/g, '').replace(/(class="liftItemText"[^>]*?) title="[^"]*"/g, "$1").replace(/(class="liftHead") style="margin-top[^"]*"/, '$1') }; }, card);
        const before = await now(); await page.mouse.move(...spot); await page.waitForTimeout(330); const over = await now();
        await away(); const after = await now(); await page.mouse.move(...spot); await page.waitForTimeout(330); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(330); const click = await now();
        hold(`${where}, ${kind}: the mouse shows it`, before.html !== over.html);
        hold(`${where}, ${kind}: it stays under the mouse`, [over, after, ...(['visit-day', 'pick-trend'].includes(kind) ? [] /* a click brings the whole day into view, and Total has a line less than a lift */ : [click])].every((one) => Math.abs(one.top - before.top) < 1.2), [before.top, over.top, after.top, click.top]);
        hold(`${where}, ${kind}: away from it all is as it was`, before.html === after.html, apart(before.html, after.html));
        hold(`${where}, ${kind}: a click shows the same`, over.html === click.html, apart(over.html, click.html));
      }
      /* a mouse passing over a whole list draws nothing; it comes from elsewhere: from one lift to the next a quick list answers at once, as it should */
      await away();
      const passes = await page.evaluate(async () => { let drawn = 0; const watch = new MutationObserver(() => { drawn += 1; }); watch.observe(document.querySelector('.trendsPage > .list'), { childList: true, subtree: true, attributes: true }); for (const row of document.querySelectorAll('[data-action="pick-trend"]')) { row.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' })); await new Promise((done) => setTimeout(done, 25)); } document.body.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' })); await new Promise((done) => setTimeout(done, 300)); watch.disconnect(); return drawn; });
      hold(`${where}: a mouse passing over the list draws nothing`, passes === 0, String(passes));
      const slow = await page.evaluate(() => { const row = [...document.querySelectorAll('[data-action="pick-trend"]')].at(-1), one = rests.find((it) => it.on.includes('trendsPage')), from = performance.now(); one.show(one.key(row), row); document.body.offsetHeight; const took = performance.now() - from; one.show(null); return took; });
      hold(`${where}: showing one is done within a frame or two`, slow < 40, `${slow.toFixed(0)} ms`);
      /* what a click puts at the right side of the computer: a note on Home's card, a muscle in the list on Trends */
      await away();
      const note = hash === '#/', row = await page.evaluate((note) => {
        if (note) { body3dState = 'loading'; /* no 3D here: the card without its head */ notes.splice(0, notes.length, ...['Wakanda technology', 'Wakanda film night', 'Buy a rope'].map((text, at) => wholeNote({ id: `s${at}`, place: at ? 'todo' : 'ideas', text, at: Date.now() - (at + 1) * 7200000 }))); saveNotes(); render(); }
        const one = document.querySelector(note ? '.brainCard .inNote[data-brain-note]' : '.center .muscleRow[data-muscle="chest"]'); one?.scrollIntoView({ block: 'center', behavior: 'instant' }); const right = document.querySelector('.right'); right.scrollTop = 120; const box = one?.getBoundingClientRect(); return box ? [box.left + 30, box.top + box.height / 2] : null;
      }, note), what = `${where}, ${note ? 'a note on the card' : 'a muscle'}`;
      hold(`${what} is on the page`, Boolean(row));
      if (row) {
        const side = () => page.evaluate(() => { const box = document.querySelector('.asidePeek .asideIn') || document.querySelector('.right > .asideIn'), right = document.querySelector('.right'); return { over: Boolean(document.querySelector('.asidePeek')), html: box.innerHTML.replace(/ (style|class)=""/g, ''), at: Math.round(box.getBoundingClientRect().top + (box.closest('.asidePeek') || right).scrollTop), top: right.scrollTop }; });
        await page.waitForTimeout(150); const was = await side(); await page.mouse.move(...row); await page.waitForTimeout(330); const seen = await side();
        await page.evaluate(() => { state.drawnTwice = 1; render(); }); const again = await side(); await away(); await page.waitForTimeout(400); const back = await side();
        hold(`${what}: the mouse shows it at the right`, seen.over && seen.html !== was.html); hold(`${what}: a redraw leaves it there`, again.over && again.html === seen.html && again.top === seen.top);
        hold(`${what}: away from it all is as it was`, !back.over && back.html === was.html && back.top === was.top, [was.top, back.top, back.over]);
        await page.mouse.move(...row); await page.waitForTimeout(330); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(500); const click = await side();
        hold(`${what}: a click shows the same, at the same height`, !click.over && click.html === seen.html && click.at === seen.at, [click.over, click.at, seen.at, ...apart(seen.html, click.html)]);
        await away(); await page.waitForTimeout(400); hold(`${what}: after a click it stays`, (await side()).html === click.html);
        /* over to it and a click in it: it stays too, and does what it does */
        await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(100); if (await page.evaluate(() => Boolean(view.aside))) await page.evaluate(() => asideShut());
        await page.mouse.move(...row); await page.waitForTimeout(330); const to = await page.evaluate(() => { const box = document.querySelector('.asidePeek :is(.noteText, .asideWhy)')?.getBoundingClientRect(); return box && [box.left + 20, box.top + 8]; });
        if (!to) hold(`${what}: it comes again`, false); else { await page.mouse.move(...to, { steps: 6 }); await page.waitForTimeout(800); hold(`${what}: you can go over to it`, (await side()).over); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(300); const kept = await page.evaluate(() => ({ aside: view.aside?.kind, over: Boolean(document.querySelector('.asidePeek')), writes: Boolean(document.activeElement.closest('.right .noteText')) })); hold(`${what}: a click in it keeps it`, kept.aside && !kept.over && kept.writes === note, kept); }
      }
      /* a day of the timeline, in the calendar, the boxes and the strip: the day shows, the strip and what is under the mouse stay */
      if (note) {
        await page.keyboard.press('Escape'); await page.evaluate(() => { document.activeElement?.blur(); if (view.aside) asideShut(); timeOpen(); }); await page.waitForTimeout(500); await page.evaluate(() => timeWider()); await page.waitForTimeout(600);
        await page.evaluate(() => { timeVisit(addDays(todayIso(), -3)); }); await page.waitForTimeout(900);
        const spots = await page.evaluate(() => { const date = [...document.querySelectorAll('.timeDate:is(.s1, .s2, .s3, .s4, .pr)')].find((one) => one.dataset.iso.slice(0, 7) !== view.time.slice(0, 7)), a = date.getBoundingClientRect(), b = document.querySelector('.timeWeeks').getBoundingClientRect(), c = document.querySelector('.timeScroll').getBoundingClientRect(); window.dateOver = date; return { 'a date in the month before': [a.left + a.width / 2, a.top + a.height / 2], 'a box of the weeks': [b.left + b.width / 2 - 100, b.top + 20], 'a day of the strip': [c.left + c.width / 2 - 160, c.top + c.height * 0.5] }; });
        for (const [day, at] of Object.entries(spots)) {
          const see = () => page.evaluate(() => ({ day: view.time, said: document.querySelector('.timeDay').textContent, here: document.querySelector('.timeHere').innerHTML, strip: document.querySelector('.timeScroll').scrollLeft, date: Math.round(dateOver.getBoundingClientRect().top), left: Math.round(dateOver.getBoundingClientRect().left) }));
          await away(); await page.waitForTimeout(400); const before = await see(); await page.mouse.move(at[0] - 1, at[1]); await page.mouse.move(...at); await page.waitForTimeout(450); const over = await see();
          hold(`${day}: the mouse shows that day`, over.day !== before.day && over.said !== before.said && over.here !== before.here, [before.day, over.day]); hold(`${day}: nothing moves for it`, over.strip === before.strip && over.date === before.date && over.left === before.left, [before.strip, over.strip, before.date, over.date, before.left, over.left]);
          await away(); await page.waitForTimeout(500); const back = await see(); hold(`${day}: away from it you are on your own day`, back.day === before.day && back.here === before.here && back.strip === before.strip, [before.day, back.day]);
          await page.mouse.move(at[0] - 1, at[1]); await page.mouse.move(...at); await page.waitForTimeout(450); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(900); await away(); await page.waitForTimeout(500); const click = await see();
          hold(`${day}: a click goes there and it stays`, click.day === over.day && click.here === over.here && click.strip !== before.strip, [over.day, click.day]);
          await page.evaluate((iso) => timeVisit(iso), before.day); await page.waitForTimeout(900);
        }
      }
    } catch (error) { hold(`${where}: stopped`, false, error.message.slice(0, 300)); }
  }));
  await browser.close();
  console.log(bad ? `Shows check: ${bad} wrong` : `Shows check passed: ${kinds.size} kinds of taps, and the mouse shows what a click shows${Object.keys(clicks.open).length ? `. Still open: ${Object.keys(clicks.open).join(', ')}` : ''}`); process.exit(bad ? 1 : 0);
})();

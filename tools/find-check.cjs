// Find anything from the box (Marcus, 28 Dec): "/" first, last or in the middle is a search, spelled wrong too; what you already have stands by
// itself while you write; each thing opens where it lives; your words are never lost, never a note by it; the box and tools stand still, and
// training still logs at once. Run: THREE_DIR=… sh tools/with-server.sh node tools/find-check.cjs
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR || '/tmp/exodia-tools/node_modules/three';
if (!fs.existsSync(THREE)) { console.log('Find check skipped: no three.js in THREE_DIR'); process.exit(0); }
const T0 = Date.parse('2026-12-28T09:36:00Z'), iso = (back) => new Date(T0 - back * 86400000).toISOString().slice(0, 10);
const LIFTS = [['Bench Press', 80], ['Squat', 110], ['Deadlift', 140], ['Overhead Press', 50], ['Barbell Row', 70], ['Barbell Curl', 35]];
const LOG = JSON.stringify({ version: 1, deviceId: 'read', name: 'Alex', started: true, bests: {}, log: [], sessions: Array.from({ length: 150 }, (_, at) => ({ date: iso(1 + at * 2), exercises: LIFTS.filter((one, i) => (i + at) % 3 === 0).map(([name, kg]) => ({ name, sets: [{ kg: String(Math.round(kg * (1.5 - at / 300))), reps: '5' }] })) })), body: { kg: 84, cm: 182, sex: 'male', birth: 1992 } });
const spot = (address, lat) => ({ name: 'Stockholm', land: 'SE', lat, lon: 18.05, m: 12, by: 'phone', address });
const NOTES = [['Exodia songs Take you there', 'work', 0.1], ['Practice writing code for the interview test', 'work', 6], ['Wrong size on the bike helmet, return it', 'todo', 4], ['Good ramen at the corner', 'finds', 30, spot('Odengatan 60', 59.343)], ['Sara likes tulips', 'people', 12, spot('Götgatan 40', 59.315)], ['Flight Stockholm to Rome 6 Sep 2026, back 10 Sep', 'finds', 120], ['Pizza in Berlin near the station', 'finds', 200], ['Buy chalk', 'todo', 3], ['Change tyres on the car', 'todo', 9], ['What if the brain could sing', 'ideas', 20], ['Slept badly, knee sore', 'training', 2]];
const open = async (wide, tall, notes = NOTES) => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const desk = wide > 1000, context = await browser.newContext({ viewport: { width: wide, height: tall }, hasTouch: !desk, isMobile: !desk, serviceWorkers: 'block', timezoneId: 'Europe/Stockholm' }), page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => { errors.push(e.message); }); await page.clock.setFixedTime(new Date(T0));
  await context.addInitScript((log) => { if (localStorage.getItem('exodia.v1')) return; localStorage.setItem('exodia.v1', log); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, LOG);
  await context.route((url) => !url.href.startsWith(process.env.BASE), (r) => r.abort());
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, r.request().url().split('three@0.170.0/')[1])) }));
  await context.route('**/api/**', (r) => { const u = r.request().url(); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(u) ? { launched: ['friends', 'body3d'] } : /letter/.test(u) ? { letters: [] } : /api\/search/.test(u) ? { results: [] } : { admin: true, cursor: 1, sessions: [], meta: null }) }); });
  await page.goto(`${process.env.BASE}/#/`);
  await page.waitForFunction('window.__exodiaBooted && view.isAdmin && notesOn() && doorsOn() && body3d?.brainState?.().ready', null, { timeout: 90000 });
  await page.evaluate((list) => { openNotes(); notes = list.map(([text, place, back, at], i) => { const note = wholeNote({ id: `m${i}`, text, place, at: Date.now() - back * DAY, moved: true, ...(at ? { spot: at } : {}) }); if (place !== 'todo') dateNote(note); return note; }); saveNotes(); beadsNow(); render(); }, notes);
  return { browser, page, errors, see: (w, m) => page.evaluate(w, m), wait: (ms) => page.waitForTimeout(ms) };
};
let bad = 0;
const run = async (n, w, h) => {
  const a = await open(w, h), S = a.see; const hold = (m, ok, x) => { if (!ok) bad += 1; console.log(ok ? 'ok  ' : 'FAIL', n, m, ok ? '' : JSON.stringify(x)); };
  const type = async (t) => { await S(() => { const b = document.getElementById('draft'); b.value = ''; b.dispatchEvent(new Event('input', { bubbles: true })); }); await a.page.click('#draft'); await a.page.keyboard.type(t, { delay: 10 }); await a.wait(450); };
  const count = await S(() => notes.length), st = () => S(() => ({ hash: location.hash, brain: view.brain && { sel: view.brain.sel, note: view.brain.note, find: view.brain.find?.query }, earth: earth && (earth.pick?.title || true), time: time && view.time, draft: view.draft, trend: view.trendOpen, veil: veilBusy, composer: view.composer }));
  const read = await S(() => ['wring code', 'code test /serch', 'code /serch test', '/ sara', '/search x', '/find x', '/sök x', 'code test /', '/ramen', '/', '/n', '/note hi', '/help', '/feedback bug', 'w/ sara', 'bench 100x5', 'either / or', 'https://a.b/search'].map((text) => findSaid(text)));
  hold('what counts as a search', JSON.stringify(read) === JSON.stringify([null, 'code test', 'code test', 'sara', 'x', 'x', 'x', 'code test', 'ramen', null, null, null, null, null, null, null, null, null]), read);
  await type('wring code'); hold('the note comes up by itself, misspelled too', await S(() => destination() === 'note' && foundNow()[0]?.id === 'm1'));
  await S(() => { notes.push({ ...notes[0], id: 'mL', text: 'interview secret', locked: true }); notesStamp += 1; }); await type('/ secret'); hold('a locked note is never found', !(await S(() => foundNow().length))); await S(() => { notes.pop(); notesStamp += 1; });
  let sent = null; await a.page.context().route('**/api/note-find', (r) => { sent = r.request().postData(); return r.fulfill({ status: 200, contentType: 'application/json', body: '{"found":[7]}' }); });
  await S(() => { notes.push({ ...notes[0], id: 'mL', text: 'interview secret', locked: true }); notesStamp += 1; }); await type('/ climbing powder'); await a.wait(1100);
  hold('nothing here: Exodia is asked, never with a locked note', sent && !sent.includes('secret') && await S(() => foundNow()[0]?.id === 'm7'), sent); await S(() => { notes.pop(); notesStamp += 1; });
  await type('/ bech pres'); await a.page.keyboard.press('Enter'); await a.wait(900); let s = await st(); hold('lift opens its chart', s.trend === 'Bench Press' && s.draft === '', s);
  await type('/ 23 dec'); await a.page.keyboard.press('Enter'); await a.wait(1500); s = await st(); hold('day on the timeline', s.time === '2026-12-23', s); await S(() => timeClose()); await a.wait(700);
  await type('/ dark mode'); await a.page.keyboard.press('Enter'); await a.wait(900); s = await st(); hold('settings', s.hash === '#/you', s);
  await S(() => { location.hash = '#/'; }); await a.wait(500);
  await type('rome /'); await a.page.keyboard.press('Enter'); await a.wait(3500); s = await st(); hold('place on the Earth', /Rome/.test(s.earth), s);
  await type('/ berlin'); await a.page.keyboard.press('Enter'); await a.wait(1500); s = await st(); hold('from the map: another place or note', /Berlin/.test(s.earth) || s.brain, s);
  await type('/ settings'); await a.page.keyboard.press('Enter'); await a.wait(2500); s = await st(); hold('from the map to a page', s.hash === '#/you' && !s.earth && !s.brain, s);
  await S(() => { location.hash = '#/'; }); await a.wait(400); await S(() => mindGo({ sel: 0, note: null })); await a.wait(2500);
  const at = () => S(() => [...document.querySelectorAll('.dock .prompt, .openTools button, .b3dTools button')].map((x) => Math.round(x.getBoundingClientRect().top)).join());
  await type('car tires'); await S(() => { document.querySelector('.slashList').style.display='none'; }); const bare = await at(); await S(() => { document.querySelector('.slashList').style.display=''; }); hold('box and tools stand still', bare === await at(), [bare, await at()]);
  await a.page.click('.findOffer:visible'); await a.wait(1400); s = await st(); hold('the option makes it a search, words stay', s.brain?.find === 'car tires' && s.draft === 'car tires', s);
  await a.page.keyboard.press('Escape'); await a.wait(600); s = await st(); hold('Escape: words stay, Mind is as it was', s.draft === 'car tires' && s.brain && s.brain.sel === 0 && !s.brain.find, s);
  await type('some really yellow sara likes tulips'); await a.page.click('.findRow .noteMiniMain:visible'); await a.wait(1500); s = await st(); hold('a long note you were writing waits in the box', s.draft.startsWith('some really') && s.brain.note === 'm4', s);
  await type('/ interview'); await a.page.click('.findRow .noteMiniMain:visible'); await a.wait(1500); s = await st(); hold('click opens the note', s.brain.note === 'm1' && s.draft === '', s);
  if (n === 'd') { await type('/ chalk'); await type('/ ta'); await type('/ tulips'); await a.page.hover('.findRow:visible'); await a.wait(600); hold('mouse turns the head', await S(() => peek?.note === 'm4')); }
  hold('no note made', await S(() => notes.length) === count);
  await type('/ settings'); await a.page.keyboard.press('Enter'); await a.wait(2500); s = await st(); hold('from Mind to a page', s.hash === '#/you' && !s.brain, s);
  await S(() => { location.hash = '#/'; }); await a.wait(400);
  if (n === 'd') { await type('/ tulips'); await a.page.hover('.findRow:visible'); await a.wait(700); hold('mouse on Home: note at the right', await S(() => Boolean(document.querySelector('.asidePeek')))); }
  await type('zebra /'); await a.page.click('[data-action="find-keep"]:visible'); await a.wait(700); hold('kept as a note', await S(() => notes.length) === count + 1 && await S(() => notes.some((x) => x.text === 'Zebra')), await S(() => notes.at(0).text));
  await type('bench 100x5'); await a.page.keyboard.press('Enter'); await a.wait(900); hold('a set logs', await S(() => sessionFor(todayIso())?.exercises[0]?.sets.length === 1));
  const ms = await S(() => { const many = Array.from({ length: 400 }, (_, i) => wholeNote({ id: `x${i}`, text: `made up note ${i} about ${['garden', 'kitchen', 'music', 'travel'][i % 4]} and ${['paint', 'wood', 'light'][i % 3]} things ${i * 7}`, place: 'thoughts', at: Date.now() - i * DAY })); notes.push(...many); notesStamp++; const b = document.getElementById('draft'); b.focus(); const run = (t) => { let worst = 0; for (let k = 1; k <= t.length; k++) { b.value = t.slice(0, k); const s = performance.now(); b.dispatchEvent(new Event('input', { bubbles: true })); worst = Math.max(worst, performance.now() - s); } return Math.round(worst); }; return [run('garden paint for the kitchen'), run('/ garden paint'), run('squat 140x5')]; }); hold('a key with 400 notes takes no time you feel', Math.max(...ms) < 150, ms);
  hold('no errors', !a.errors.length, a.errors); await a.browser.close();
};
Promise.all([run('d', 1440, 900), run('p', 393, 852)]).then(() => { console.log(bad ? `${bad} failed` : 'Finding from the box holds.'); process.exit(bad ? 1 : 0); }).catch((error) => { console.log(`FAIL ${error.message}`); process.exit(1); });
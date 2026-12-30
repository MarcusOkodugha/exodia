// The brief (public/js/37-brief.js): one icon in Mind named by the time of day, it goes through Exodia's own places, a swipe goes on, a
// tap stops and you stand where you are with everything back, a locked note is never in it, and in the evening no work.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/brief-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Brief check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const LIFTS = [['Bench Press', 80], ['Squat', 110], ['Deadlift', 140], ['Barbell Row', 70], ['Barbell Curl', 35]];
/* a second of a tone, as a song that came back */
const tone = () => { const n = 22050, out = Buffer.alloc(44 + n * 2); out.write('RIFF', 0); out.writeUInt32LE(36 + n * 2, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22); out.writeUInt32LE(n, 24); out.writeUInt32LE(n * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(n * 2, 40); for (let at = 0; at < n; at++) out.writeInt16LE(Math.round(Math.sin(at / 12) * 9000), 44 + at * 2); return out; };
const run = async (desk, hour) => {
  const who = `${desk ? 'computer' : 'phone'} ${hour}:30`, say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${who}, ${what}`, ok ? '' : JSON.stringify(more)?.slice(0, 400)); };
  const T0 = Date.parse(`2026-12-27T${String(hour).padStart(2, '0')}:30:00+01:00`), iso = (back) => new Date(T0 - back * 86400000).toISOString().slice(0, 10), sessions = [], asked = [], sent = [], errors = [];
  for (let back = 2; back <= 340; back += 3) { const grown = 1.5 - back / 700; sessions.push({ date: iso(back), exercises: LIFTS.concat(back > 60 ? [['Overhead Press', 40]] : []).map(([name, kg]) => ({ name, sets: [8, 5].map((reps) => ({ kg: String(Math.round(kg * grown / 2.5) * 2.5), reps: String(reps) })) })) }); }
  /* yesterday: 11 reps with what had only been done for fewer, a PR and a muscle one level up (Marcus, 28 Dec) */
  sessions.unshift({ date: iso(1), exercises: [{ name: 'Bench Press', sets: [{ kg: '140', reps: '11' }] }, { name: 'Barbell Row', sets: [{ kg: '60', reps: '8' }] }] });
  const log = JSON.stringify({ version: 1, deviceId: 'brief-check', name: 'Brief test', started: true, bests: {}, log: [], sessions, body: { kg: 84, cm: 182, sex: 'male', birth: 1992 } });
  const friend = (name, letter) => ({ handle: letter.repeat(16), name, shares: { recovery: true, strength: true, workouts: true }, body: { kg: 72, sex: 'male', cm: 175, exact: true }, sessions: sessions.slice(0, 6), tops: [] });
  const social = { me: { name: 'Brief test', handle: 'a'.repeat(16), shares: {} }, friends: [friend('Friend one', 'b'), friend('Friend two', 'c')], requests: [], asked: [], plans: [], past: [{ date: iso(1), names: ['Friend one', 'Friend two'] }], notices: [] };
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const context = await browser.newContext({ viewport: desk ? { width: 1100, height: 760 } : { width: 393, height: 852 }, hasTouch: !desk, isMobile: !desk, serviceWorkers: 'block', timezoneId: 'Europe/Stockholm' }), page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message)); page.on('console', (line) => { if (/^brief/.test(line.text())) errors.push(line.text()); });
  await page.clock.install({ time: new Date(T0) }); await page.clock.resume();
  await context.addInitScript((data) => { if (localStorage.getItem('exodia.v1')) return; localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, log);
  await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  await context.route('**/api/**', (route) => {
    const url = route.request().url();
    if (route.request().method() !== 'GET') { const body = route.request().postData() || ''; sent.push(`${url.split('/api/')[1]} ${/friends|together|plan/.test(url) ? body.slice(0, 60) : ''}`); }
    if (/api\/song/.test(url)) { asked.push(route.request().postData()); return route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'x-song': encodeURIComponent('Testång'), 'x-artist': 'Tester' }, body: tone() }); }
    if (/aura-song/.test(url)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d'] } : /letter/.test(url) ? { letters: [] } : /friends/.test(url) ? social : { admin: true, cursor: 1, sessions: [], meta: null }) });
  });
  await page.goto(`${process.env.BASE}/#/`);
  await page.waitForFunction("window.__exodiaBooted && view.isAdmin && notesOn() && brainOn() && typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 60000 });
  const ev = (what, arg) => page.evaluate(what, arg), until = (what, ms = 15000) => page.waitForFunction(what, null, { timeout: ms }).then(() => true, () => false), shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `brief-${desk ? 'computer' : 'phone'}-${name}.png`) }); };
  await ev((soc) => {
    const one = (id, place, text, back, more = {}) => wholeNote({ id, place, text, at: Date.now() - back * DAY, moved: true, ...more });
    keepSocial(soc); openNotes();
    notes = [one('a', 'todo', 'Call the dentist', 1), one('b', 'todo', 'Send the logo to Sara', 2), one('c', 'people', 'Sara wants the logo in warm colours', 3), one('d', 'finds', 'Song: Midnight City by M83', 5), one('e', 'finds', 'Flight Stockholm to Rome 6 Sep 2026, back 10 Sep', 90), one('f', 'thoughts', 'The light was nice this morning', 6), one('g', 'work', 'Website for the bakery', 7), one('h', 'people', 'SECRET words', 1, { locked: true }), one('i', 'todo', 'SECRET to-do', 1, { locked: true }), one('j', 'finds', 'Song: SECRET song', 1, { locked: true }),
      one('k', 'finds', 'Which way to go', 9, { decide: 1, lines: [{ at: Date.now() - 9 * DAY, deep: 0, text: 'What do I want more of?' }, { at: Date.now() - DAY, text: 'Should I sell the old bike?', own: 'do', step: 0, trail: [[1, 'Less stress'], [2, 'Yes'], [3, 'Ask one friend'], [4, 'Yes']] }] }),
      one('l', 'finds', 'SECRET tree', 9, { locked: true, lines: [{ at: Date.now() - 8 * DAY, deep: 0, text: 'What?' }, { at: Date.now() - DAY, text: 'SECRET decision?', own: 'do', step: 0, trail: [[1, 'SECRET'], [4, 'Yes']] }] })];
    for (const note of notes) if (note.place === 'finds') dateNote(note);
    view.unlocked = true; saveNotes(); beadsNow(); render();
    window.saidAll = []; new MutationObserver(() => { const text = document.querySelector(brief?.way ? '.briefWay' : '.briefSaid')?.innerText.trim(); if (text && window.saidAll.at(-1) !== text) window.saidAll.push(text); }).observe(document.body, { childList: true, subtree: true });
    /* what stands on the page while it plays, not only the brief's own words (the timeline's corner showed them on the computer, 28 Dec) */
    window.leaked = new Set(); let since = 0; setInterval(() => { if (!brief) { since = 0; return; } since ||= performance.now(); if (performance.now() - since < 700) return; for (const one of document.querySelectorAll('.timeline, .timeCorner, .timeIn, .brainOne, .b3dList, .body3dOver, .earth, .briefOver')) if (/SECRET/.test(one.textContent)) window.leaked.add(one.className); }, 100);
  }, social);
  await page.waitForTimeout(500);
  /* on Home only the Wrapped waits; the brief is a row in the menu, under Mind, named by the time of day (Marcus, 30 Dec: "put it in the sidebar for now") */
  const row = `.navItem[data-brief="play"]`, waits = await ev(() => ({ home: document.querySelectorAll('.homePage [data-brief="play"]').length, wrap: document.querySelector('.homePage .briefInvite')?.innerText.trim() })); say(!waits.home && waits.wrap === 'Your Exodia Wrapped 2026 is ready', 'on Home stands only the Wrapped', waits); await shot('home');
  if (!desk) { await page.locator('[data-action="open-menu"]').tap(); await page.waitForTimeout(500); }
  const inMenu = await ev((sel) => [...document.querySelectorAll(sel)].map((one) => [one.innerText.trim(), one.previousElementSibling?.innerText.trim()]), row); say(JSON.stringify(inMenu) === JSON.stringify([[hour < 12 ? 'Morning brief' : 'Evening brief', 'Mind']]), 'it stands in the menu, under Mind', inMenu); await shot('menu');
  await (desk ? page.locator(row).click() : page.locator(row).tap()); say(await until('brief && !view.menu && view.brain && !veilBusy', 20000), 'a tap on it closes the menu and starts the brief'); await until("document.querySelector('.briefSaid.on')");
  await ev(() => briefStop()); await until('!veilBusy'); await page.waitForTimeout(700); say(await ev(() => briefWaits()), 'stopped at once, it still waits'); asked.length = 0;
  await until('view.brain && !veilBusy'); await page.waitForTimeout(800);
  const morning = hour < 12, name = morning ? 'Morning brief' : 'Evening brief';
  const icon = await ev(() => { const all = [...document.querySelectorAll('[data-brief="play"]:not(.navItem)')].filter((one) => one.offsetHeight && getComputedStyle(one).visibility !== 'hidden'), tools = all[0]?.closest('.openTools'); return { many: all.length, name: all[0]?.getAttribute('aria-label'), first: tools?.querySelector('button') === all[0], play: Boolean(document.querySelector('[data-mind="grow"]')) }; });
  say(icon.many === 1 && icon.name === name && icon.first && !icon.play, 'one icon among the others, named by the time of day, and no play beside it', icon);
  const before = await ev(() => ({ notes: JSON.stringify(notes), sessions: JSON.stringify(state.sessions), night: document.documentElement.classList.contains('night') }));
  const start = async () => { await until('!veilBusy && !brief'); await (desk ? page.locator('.briefTool').click() : page.locator('.briefTool').tap()); await until('brief'); };
  const next = async () => { if (desk) await page.keyboard.press('ArrowRight'); else await ev(() => { const over = document.querySelector('.briefOver'); if (!over) return; const at = (type, x) => over.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: 300 })); at('pointerdown', 300); at('pointerup', 180); }); };
  const back = () => ev(() => { const { classList } = document.documentElement, dock = document.querySelector('.dock'); return { over: Boolean(document.querySelector('.briefOver')), classes: classList.contains('briefing') || classList.contains('briefList'), night: classList.contains('night'), box: earth || !dock ? 1 : Number(getComputedStyle(dock).opacity), sound: Boolean(brief) }; });
  const clean = (now) => !now.over && !now.classes && now.night === before.night && now.box === 1 && !now.sound;
  const stop = async () => { if (desk) await page.keyboard.press('Escape'); else await page.touchscreen.tap(190, 260); await until('!brief'); await page.waitForTimeout(600); await until('!veilBusy'); await page.waitForTimeout(900); };
  const hush = () => ev(() => { const { classList } = document.documentElement; return classList.contains('briefing') && Number(getComputedStyle(document.querySelector('.briefBar')).opacity) >= 0; });
  await start(); say(await hush(), 'a tap starts it');
  /* the line over the list is dragged while it plays, by a real finger, and a tap on it is no stop (Marcus, 28 Dec) */
  if (!desk) {
    const line = () => ev(() => { const list = document.querySelector('html.briefList .brainOne'), box = list?.querySelector('.grabber').getBoundingClientRect(); return box?.width ? { x: box.left + box.width / 2, y: box.top + 18, high: list.offsetHeight } : null; });
    const finger = await context.newCDPSession(page), touch = (type, x, y) => finger.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const pull = async (from, far) => { await touch('touchStart', from.x, from.y); for (let at = 1; at <= 10; at += 1) { await touch('touchMove', from.x, from.y + (far * at) / 10); await page.waitForTimeout(30); } await page.waitForTimeout(150); };
    for (let step = 0; step < 6 && !(await line()); step += 1) { await until("!veilBusy && document.querySelector('.briefSaid.on')", 12000); await page.waitForTimeout(400); if (!(await line())) { await next(); await page.waitForTimeout(400); } }
    await until("!veilBusy && document.querySelector('.briefSaid.on')"); await page.waitForTimeout(500);
    const was = await line(), words = await ev(() => document.querySelector('.briefSaid').innerText); await shot('list'); await pull(was, -160);
    const held = await line(); say(Math.abs(held.high - was.high - 160) <= 3, 'the line follows the finger while the brief plays', { was, held });
    await page.waitForTimeout(9000); say(await ev((then) => Boolean(brief) && document.querySelector('.briefSaid').innerText === then, words), 'it waits while you hold the line'); await touch('touchEnd'); await page.waitForTimeout(500);
    const left = await line(); say(await ev(() => Boolean(brief)) && left?.high === held.high && await ev(() => Number(localStorage.getItem('exodia.mindTop')) > 0), 'let go, it stays there and the brief plays on', { held, left }); await shot('list-pulled');
    await page.touchscreen.tap(left.x, left.y); await page.waitForTimeout(500); const back = await line(); say(await ev(() => Boolean(brief)) && back?.high === was.high, 'a tap on the line gives the usual size, the brief plays on', { was, back });
    if (back) { await pull(back, 90); await touch('touchEnd'); await page.waitForTimeout(500); const less = await line(); say(await ev(() => Boolean(brief)) && less?.high < was.high, 'it goes down too', { was, less }); }
    await ev(() => { grabKeep('mindTop', null); mindBack(); grabSave(); briefStop(); }); await until('!brief && !veilBusy && view.brain'); await page.waitForTimeout(900); asked.length = 0; await start();
  }
  /* the timeline's line in the brief: the same */
  const strip = async () => {
    const size = () => ev(() => { const box = time?.box.querySelector('.timeIn > .grabber').getBoundingClientRect(); return box?.width ? { x: box.left + box.width / 2, y: box.top + 14, high: time.says.more.offsetHeight } : null; }), was = await size(), to = was.y - 60;
    if (desk) { await page.mouse.move(was.x, was.y); await page.mouse.down(); await page.mouse.move(was.x, was.y - 20, { steps: 3 }); await page.mouse.move(was.x, to, { steps: 5 }); await page.waitForTimeout(200); }
    else { const finger = await context.newCDPSession(page), touch = (type, y) => finger.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: was.x, y }] }); await touch('touchStart', was.y); for (let at = 1; at <= 6; at += 1) { await touch('touchMove', was.y - at * 10); await page.waitForTimeout(30); } await page.waitForTimeout(200); strip.up = () => touch('touchEnd'); }
    const held = await size(); if (desk) await page.mouse.up(); else await strip.up(); await page.waitForTimeout(300);
    say(held?.high > was.high && await ev(() => Boolean(brief && time)), 'the line over the timeline is dragged too, and the brief plays on', { was, held }); await shot('timeline-pulled');
    await ev(() => { if (!time) return; timeGrab().set(timeGrab().usual, false); grabSave(); });
  };
  /* a decision, one step at a time (Marcus, 28 Dec: "too much text on the screen. I don't know where to read"): nothing else to read, nothing moves but the decision, all of it in sight */
  const decision = async () => {
    const look = () => ev(() => { const box = (one) => { const { left, top, right, bottom } = one.getBoundingClientRect(); return [left, top, right, bottom].map(Math.round); }, seen = (one) => { for (let at = one; at; at = at.parentElement) if (Number(getComputedStyle(at).opacity) < 0.05 || getComputedStyle(at).visibility === 'hidden') return false; return true; };
      return { asks: document.querySelector('.wayAsks')?.innerText || '', words: document.querySelector('.wayWords')?.innerText || '', at: document.querySelector('.wayAt').innerText, name: box(document.querySelector('.wayName')), line: box(document.querySelector('.wayLine')), said: box(document.querySelector('.waySaid')), stop: box(document.querySelector('.briefTop [data-brief="mute"]')), dot: Math.round(document.querySelector('.wayLine b').getBoundingClientRect().left), other: [...document.querySelectorAll('.brainList .bnNote, .briefSaid p, .brainNames > *')].filter((one) => one.getBoundingClientRect().width && seen(one)).length, wide: innerWidth }; });
    const steps = []; for (let at = 1; at <= 4; at += 1) { if (!await until(`document.querySelector('.wayAt')?.innerText === '${at} of 4' && document.querySelector('.waySaid.on')`, 9000)) break; await page.waitForTimeout(1000); steps.push(await look()); await shot(`decision-${at}`); }
    const still = (key) => new Set(steps.map((one) => JSON.stringify(one[key]))).size === 1;
    say(steps.length === 4 && steps[0].words === 'Less stress' && steps.every(({ asks, words, other }) => asks && words && !other), 'a decision asks one question at a time and nothing else stands there', steps);
    say(still('name') && still('line') && steps.every(({ dot }, at) => !at || dot > steps[at - 1].dot + 10) && steps.every(({ line, said, stop, wide }) => said[1] >= line[3] && said[2] <= wide && (said[3] <= stop[1] || said[1] >= stop[3] || said[2] <= stop[0])), 'only the decision moves, from stop to stop, clear of the buttons', steps);
    say(await until("document.querySelector('.briefWay.done .waySaid.on')", 9000) && /Decided\s+Should I sell the old bike: Yes/.test(await ev(() => document.querySelector('.waySaid').innerText)), 'and it ends at what you decided'); await shot('decision-end');
  };
  let told = false; const seen = new Map(), places = () => ev(() => (!brief ? 'end' : veilBusy ? '' : document.querySelector('.briefSand') ? 'sand' : time && placeNow() === 'log' ? 'body' : earth ? 'earth' : view.route === 'together' && !view.brain ? 'friends' : inside ? 'inside' : 'mind'));
  for (let step = 0, from = Date.now(); step < 14 && Date.now() - from < 110000; step += 1) {
    await until("!brief || (!veilBusy && document.querySelector(':is(.briefSaid, .briefWay).on'))", 12000); await page.waitForTimeout(350);
    if (await ev(() => /remember this song/.test(document.querySelector('.briefSaid')?.textContent || ''))) await until("document.querySelector('.briefSand') && /Test/.test(document.querySelector('.briefSaid').textContent)", 12000);
    const now = await places(); if (now === 'end') break;
    if (await ev(() => Boolean(brief?.way))) await decision();
    if (desk && !told && await ev(() => Boolean(brief && !brief.way && view.brain?.note && document.documentElement.classList.contains('briefList')))) { told = true; say(await until("(() => { const id = view.brain?.note, row = id && document.querySelector(`.brainList .bnNote[data-line=\"${id}\"]`)?.getBoundingClientRect(); return row && row.top > 0 && row.top + 40 < innerHeight && [...document.querySelectorAll('.brainList .bnTools')].every((one) => getComputedStyle(one).opacity === '0'); })()", 2500), 'the note it tells about is in sight in the list, without its buttons'); }
    if (await ev(() => STOICS.some(([words]) => document.querySelector('.briefSaid')?.textContent.includes(words)))) await shot('stoic');
    if (!seen.has(now)) { seen.set(now, 1); if (now === 'body') { await until("/Level up/.test(document.querySelector('.briefSaid')?.textContent || '')", 15000); await page.waitForTimeout(2500); await shot('level-up'); await until("/New PR/.test(document.querySelector('.briefSaid.on')?.textContent || '')", 15000); await strip(); } if (now === 'friends') { await until("[...document.querySelectorAll('.tgStage .tgNames > *')].length && [...document.querySelectorAll('.tgStage .tgNames > *')].every((one) => Number(getComputedStyle(one).opacity) > 0.5)", 20000);
      const [names, words] = await ev(() => ['.tgStage .tgNames > *', '.briefSaid > *'].map((what) => [...document.querySelectorAll(what)].map((one) => { const range = document.createRange(); range.selectNodeContents(one); const { left, right, top, bottom } = range.getBoundingClientRect(); return [left, right, top, bottom]; })));
      say(names.length && words.length && !names.some(([l, r, t, b]) => words.some(([left, right, top, bottom]) => l < right && r > left && t < bottom && b > top)), 'the names under the figures stand clear of the words', { names, words }); }
      await page.waitForTimeout(now === 'sand' ? 1500 : 300); await shot(now); }
    await next(); await page.waitForTimeout(350);
  }
  for (const place of ['mind', 'inside', 'sand', 'body', 'friends', 'earth']) say(seen.has(place), `it goes through ${place}`, [...seen.keys()]);
  await until('!brief', 12000); await page.waitForTimeout(1500); await until('!veilBusy');
  let now = await back(); say(clean(now) && await ev(() => Boolean(view.brain) && !inside && view.brain.sel === partOf(new Date().getHours() < 12 ? 'todo' : 'thoughts')), 'it ends in Mind with everything back', { now, was: before.night, sel: await ev(() => [placeNow(), view.brain?.sel]) });
  const said = await ev(() => window.saidAll.join('\n'));
  say(!/SECRET/.test(said) && !asked.join().includes('SECRET'), 'a locked note is never in it, also when yours are open', said);
  const lock = await ev(() => ({ leaked: [...window.leaked], open: view.unlocked, tool: document.querySelector('[data-brain-lock]')?.getAttribute('aria-pressed'), notes: brainNotes().filter((note) => note.locked).length })); say(!lock.leaked.length, 'no place it opens shows a locked note', lock); say(lock.open === true && lock.tool !== 'false' && lock.notes > 0, 'after it your lock is as you had it', lock);
  say(asked.length === 1 && asked[0] === JSON.stringify({ song: 'Midnight City by M83' }), 'only the words of the song leave, once', asked); say(/Testång, Tester/.test(said), 'the song that came back is named', said);
  say(/Yesterday you hit push and pull with Friend one and Friend two/.test(said), 'who you trained with, and what', said); say(/Level up, yesterday\s+[A-Z][a-z ]+: [A-Z][a-z]+, with Bench Press/.test(said), 'the muscle that went up a level', said); say(/New PR, yesterday\s+Bench Press 140.×.11, your highest e1RM: 191.kg/.test(said), '11 reps are a PR as 10 are', said);
  /* one line of the Stoics that fits, and all of them under one row in Thoughts (Marcus, 30 Dec) */
  const stoic = await ev((all) => STOICS.filter(([words]) => all.includes(words)).map(([, , fits]) => fits), said); say(stoic.length === 1 && stoic[0].split(' ').some((one) => (morning ? ['morning', 'todo', 'decision', 'training'] : ['evening', 'decision', 'training']).includes(one)), 'one line of the Stoics that fits the brief', { stoic, said });
  const quotes = () => ev(() => { const row = document.querySelector('.brainOne, .brainList')?.querySelector('[data-proj="stoic/~"]'); return { open: row?.getAttribute('aria-expanded'), lines: document.querySelectorAll('.stoicLine').length, notes: notes.length }; });
  await ev(() => { notes.push(wholeNote({ id: 'th', place: 'thoughts', text: 'The light this morning was calm', at: Date.now(), moved: true })); saveNotes(); beadsNow(); brainGo({ sel: partOf('thoughts'), note: null }); }); await page.waitForTimeout(900);
  const shut = await quotes(); await shot('quotes-shut'); await (desk ? page.locator('[data-proj="stoic/~"]').click() : page.locator('[data-proj="stoic/~"]').tap()); await page.waitForTimeout(500);
  const wide = await quotes(); await shot('quotes'); say(shut.open === 'false' && !shut.lines && wide.open === 'true' && wide.lines === await ev(() => STOICS.length) && wide.notes === shut.notes, 'the quotes stand under one row in Thoughts and open with a tap', { shut, wide });
  await (desk ? page.locator('[data-proj="stoic/~"]').click() : page.locator('[data-proj="stoic/~"]').tap()); await page.waitForTimeout(400); say(!(await quotes()).lines, 'and close with the next'); await ev(() => { notes = notes.filter(({ id }) => id !== 'th'); saveNotes(); beadsNow(); });
  say(/Should I sell the old bike\?\s+1 of 4/.test(said), 'a decision comes with its steps', said);
  await ev(() => brainClose()); await until('!view.brain && !veilBusy'); await page.waitForTimeout(900); say(await ev(() => !document.querySelector('.homePage [data-brief="play"]') && !briefWaits()), 'had, it is noted, and Home still says nothing of it'); await ev(() => mindGo()); await until('view.brain && !veilBusy'); await page.waitForTimeout(700);
  if (!morning) say(!/dentist|logo to Sara|bakery/.test(said), 'nothing to do and no work in the evening', said); else say(/To do/.test(said), 'the morning starts with what to do', said);
  /* stopped where it stands: you keep the place, only the borrowed squad gives way to Home */
  for (const place of morning ? ['body', 'friends'] : ['earth', 'inside']) {
    if (!(await ev(() => Boolean(view.brain) && !inside))) { await ev(() => { if (earth) { earthGone(); } if (time) timeClose(); mindGo(); }); await until('view.brain && !veilBusy'); await page.waitForTimeout(700); }
    await start(); let there = false;
    for (let step = 0; step < 12 && !there; step += 1) { await until("!brief || (!veilBusy && document.querySelector(':is(.briefSaid, .briefWay).on'))", 12000); there = await places() === place; if (!there) { await next(); await page.waitForTimeout(400); } }
    if (!there) { say(false, `it reaches ${place} again`); continue; }
    await page.waitForTimeout(500); await stop(); now = await back(); await shot(`stopped-${place}`);
    const kept = await ev((where) => ({ body: () => Boolean(time) && placeNow() === 'log', friends: () => view.route === 'home' && !view.together && !view.squadFull, earth: () => Boolean(earth), inside: () => Boolean(inside) })[where](), place);
    say(clean(now) && kept, `stopped in ${place}, everything is back and usable`, { now, kept, was: before.night });
    if (inside_(place)) await ev(() => brainClose?.()).catch(() => {});
  }
  say(await ev((was) => JSON.stringify(notes) === was.notes && JSON.stringify(state.sessions) === was.sessions, before), 'your notes and training are as they were');
  say(!sent.some((what) => /plan|together|friends/.test(what) && !what.includes('"action":"list"')), 'nothing was sent to a friend', sent); say(!errors.length, 'no errors', errors);
  await browser.close();
};
const inside_ = (place) => place === 'inside';
Promise.all([run(false, 7), run(true, 20)]).then(() => { console.log(fails ? `${fails} went wrong` : 'The brief is right'); process.exit(fails ? 1 : 0); }, (error) => { console.error(error); process.exit(1); });

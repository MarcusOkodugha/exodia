// The Wrap (public/js/46-wrap.js): your year, told by the brief's own player. Every number is the one the calendar gives, only this year
// counts, what isn't there is left out, a locked note is never in it, a friend doesn't see it, and it stops where you tap.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/wrap-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Wrap check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
/* a second of a tone, as a song that came back */
const tone = () => { const n = 22050, out = Buffer.alloc(44 + n * 2); out.write('RIFF', 0); out.writeUInt32LE(36 + n * 2, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22); out.writeUInt32LE(n, 24); out.writeUInt32LE(n * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(n * 2, 40); for (let at = 0; at < n; at++) out.writeInt16LE(Math.round(Math.sin(at / 12) * 9000), 44 + at * 2); return out; };
/* six minutes of silence, as the song */
const SONG = (() => { const n = 8000 * 360, out = Buffer.alloc(44 + n, 128); tone().copy(out, 0, 0, 44); out.writeUInt32LE(36 + n, 4); out.writeUInt32LE(8000, 24); out.writeUInt32LE(8000, 28); out.writeUInt16LE(1, 32); out.writeUInt16LE(8, 34); out.writeUInt32LE(n, 40); return out; })();
const run = async (desk, admin = true) => {
  const who = `${desk ? 'computer' : 'phone'}${admin ? '' : ', a friend'}`, say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${who}, ${what}`, ok ? '' : JSON.stringify(more)?.slice(0, 600)); };
  const T0 = Date.parse('2026-12-28T14:30:00+01:00'), iso = (back) => new Date(T0 - back * 86400000).toISOString().slice(0, 10), sessions = [], asked = [], sent = [], errors = [];
  for (let back = 1; back <= 500; back += back < 40 ? 2 : 5) { const grown = 1.6 - back / 700; sessions.push({ date: iso(back), cardio: back < 200 ? 30 : 0, exercises: [['Bench Press', 80], ['Squat', 110], ['Deadlift', 140], ['Barbell Row', 70], ['Barbell Curl', 35]].map(([name, kg]) => ({ name, sets: [8, 5].map((reps) => ({ kg: String(Math.round(kg * grown / 2.5) * 2.5), reps: String(reps) })) })) }); }
  const visits = { [iso(2)]: { place: 'Gym', minutes: 60 }, [iso(1)]: { place: 'Gym', minutes: 90 }, '2025-12-30': { place: 'Gym', minutes: 600 } };
  const log = JSON.stringify({ version: 1, deviceId: 'wrap-check', name: 'Wrap test', started: true, bests: {}, log: [], sessions, visits, body: { kg: 84, cm: 182, sex: 'male', birth: 1992 } });
  const friend = (name, letter) => ({ handle: letter.repeat(16), name, shares: { recovery: true, strength: true, workouts: true }, body: { kg: 72, sex: 'male', cm: 175, exact: true }, sessions: sessions.slice(0, 6), tops: ({ b: [['Squat', 60], ['Deadlift', 70], ['Bench Press', 40], ['Barbell Row', 30]], c: [['Squat', 170], ['Deadlift', 220], ['Bench Press', 125]], d: [['Squat', 175], ['Bench Press', 125]] })[letter].map(([lift, kg]) => ({ name: lift, date: iso(9), set: { kg, reps: 8 } })) });
  const social = { me: { name: 'Wrap test', handle: 'a'.repeat(16), shares: {} }, friends: [friend('Anna Test', 'b'), friend('Bo Test', 'c'), friend('Cleo Test', 'd')], requests: [], asked: [], plans: [], past: [{ date: iso(1), names: ['Anna Test', 'Bo Test'] }, { date: iso(3), names: ['Anna Test'] }, { date: iso(sessions.length ? 400 : 0), names: ['Cleo Test'] }], notices: [] };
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
    if (/aura-song/.test(url)) { const [, from] = /bytes=(\d+)-/.exec(route.request().headers().range || '') || [0, 0]; return route.fulfill({ status: 206, contentType: 'audio/wav', headers: { 'accept-ranges': 'bytes', 'content-range': `bytes ${from}-${SONG.length - 1}/${SONG.length}` }, body: SONG.subarray(Number(from)) }); }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d'] } : /letter/.test(url) ? { letters: [] } : /friends/.test(url) ? social : { admin, cursor: 1, sessions: [], meta: null }) });
  });
  await page.goto(`${process.env.BASE}/#/`);
  const ev = (what, arg) => page.evaluate(what, arg), until = (what, ms = 15000) => page.waitForFunction(what, null, { timeout: ms }).then(() => true, () => false), shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `wrap-${desk ? 'computer' : 'phone'}-${name}.png`) }); };
  if (!admin) { await until('window.__exodiaBooted'); await page.waitForTimeout(4000); say(await ev(() => !document.querySelector('[data-brief]') && !wrapOn()), 'nothing of it is there'); await browser.close(); return; }
  await page.waitForFunction("window.__exodiaBooted && view.isAdmin && notesOn() && brainOn() && typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 60000 });
  await ev((soc) => {
    const one = (id, place, text, back, more = {}) => wholeNote({ id, place, text, at: Date.now() - back * DAY, moved: true, ...more });
    keepSocial(soc); openNotes();
    notes = [one('a', 'work', 'Website for the bakery', 1), one('b', 'work', 'Logo in warm colours', 2), one('c', 'thoughts', 'The light was nice', 6), one('e', 'finds', 'Flight Stockholm to Rome 6 Sep 2026, back 10 Sep', 90), one('f', 'finds', 'Flight Stockholm to Paris 6 Sep 2025, back 10 Sep', 450), one('o', 'thoughts', 'OLD words of last year', 450), one('h', 'people', 'SECRET words', 1, { locked: true }), one('i', 'finds', 'Flight Stockholm to Oslo 6 May 2026, SECRET', 1, { locked: true })];
    for (const note of notes) if (note.place === 'finds') dateNote(note);
    localStorage.setItem(PLAYED_KEY(), JSON.stringify({ '2026|11': { name: 'Less', by: 'Other', times: 2 }, '2026|77': { name: 'Most', by: 'Tester', times: 7 }, '2025|99': { name: 'Old', by: 'Tester', times: 70 } }));
    view.unlocked = true; saveNotes(); beadsNow(); render();
    window.saidAll = []; const look = () => { const box = document.querySelector('.briefSaid.on'), text = box?.innerText.trim(); if (text && window.saidAll.at(-1) !== text) window.saidAll.push(text); }; new MutationObserver(look).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }, social);
  await page.waitForTimeout(500);
  await until('notes.every((note) => note.trip || note.tripNo !== undefined)'); /* read for places first, or that mark comes in the middle */
  const line = () => ev(() => { const both = [...document.querySelectorAll('.homePage .briefInvite')].map((one) => { const { left, right, top, bottom } = one.getBoundingClientRect(); return { words: one.innerText.trim(), orange: one.classList.contains('clay'), left, right, top, bottom }; }), card = document.querySelector('.exodiaCard').getBoundingClientRect(); return { both, glow: document.getAnimations().filter((one) => /^wrap/.test(one.animationName)).length, card: [card.left, card.right, card.top] }; });
  const home = await line(), [wrap, first] = home.both;
  say(wrap?.words === 'Your Exodia Wrapped 2026 is ready' && wrap.orange && wrap.left === first.left && wrap.bottom <= first.top && wrap.right <= home.card[1] + 1, 'it says it is ready, first, over the brief', home); await shot('home');
  const truth = await ev(() => { const from = '2026-01-01', to = todayIso(), days = [...new Set([...calendarDays().days.keys(), ...visitDates()])].filter((iso) => iso >= from && iso <= to); return { days: days.length, kg: tonnes(liftedBetween(from, to)).replace(' ', '\u00a0'), hits: exodiaHistory().days.filter((iso) => iso >= from).length, notes: JSON.stringify(notes), sessions: JSON.stringify(state.sessions) }; });
  const start = async () => { await until('!veilBusy && !brief'); await (desk ? page.locator('[data-brief="wrap"]').click() : page.locator('[data-brief="wrap"]').tap()); return until('brief && (view.brain || earth) && !veilBusy', 25000); };
  say(await start(), 'a tap starts it');
  /* the song: where it stands against the clock, whenever it is heard */
  await ev(() => { window.songWay = []; let was = null; const { sound } = brief; const look = () => { if (!brief) return; const { audio } = sound, now = performance.now(), one = { now, at: audio.currentTime, loud: sound.main.gain.value, paused: audio.paused }; if (was && Math.abs(one.at - was.at) > (now - was.now) / 1000 + 0.6 || was && one.at < was.at - 0.05) songWay.push([was, one]); window.songAt = one; window.songFrom ??= one.at; was = one; }; setInterval(look, 50); });
  /* let it play by itself, as it is seen */
  await ev(() => { window.dustSaid = []; setInterval(() => { const text = document.querySelector('.briefHello')?.textContent; if (text && dustSaid.at(-1) !== text) dustSaid.push(text); }, 200); });
  await ev(() => { window.wordsWrong = []; window.wordsLeast = 999; setInterval(() => { const line = document.querySelector('.briefSaid.on .briefLine'); if (!line || veilBusy || document.querySelector('.exodiaShow')) return; const range = document.createRange(); range.selectNodeContents(line); const box = range.getBoundingClientRect(), under = document.querySelector('.timeIn')?.getBoundingClientRect(); wordsLeast = Math.min(wordsLeast, parseFloat(getComputedStyle(line).fontSize)); if (box.right > innerWidth || line.scrollHeight > line.clientHeight + 4 || (desktopQuery.matches && under?.height && box.bottom > under.top)) wordsWrong.push([line.innerText, box.right, box.bottom, under?.top]); }, 300); });
  const seen = new Set(); let pictures = 0;
  for (const from = Date.now(); Date.now() - from < 330000;) {
    const now = await ev(() => (!brief ? 'end' : veilBusy ? '' : document.documentElement.classList.contains('yearTurns') ? 'turning' : document.querySelector('.exodiaShow') ? 'hand' : document.querySelector('.briefSand') ? 'sand' : time && placeNow() === 'log' ? 'body' : earth ? 'earth' : inside ? 'inside' : view.route === 'together' && !view.brain ? 'friends' : 'mind'));
    if (now === 'end') break; if (now) seen.add(now); if (SHOTS) await shot(`${String(pictures += 1).padStart(2, '0')}-${now || 'dark'}`); await page.waitForTimeout(SHOTS ? 1500 : 400);
  }
  for (const place of ['turning', 'hand', 'inside', 'mind', 'body', 'friends', 'sand', 'earth']) say(seen.has(place), `it goes through ${place}`, [...seen]);
  const song = await ev(() => ({ jumps: songWay, from: songFrom, end: songAt, drop: AURA.drop, synth: 0 })); console.log(who, JSON.stringify(song)); say(song.from > 15 && song.end.at > song.from + 20 && !song.jumps.length, 'the song is never jumped ahead or back (Marcus, 28 Dec)', song);
  const words = await ev(() => [wordsLeast, wordsWrong.slice(0, 3)]); say(!words[1].length && (desk ? words[0] >= 38 : words[0] === 20), 'the words: big on a computer, whole, clear of the timeline; on the phone as they were (Marcus, 28 Dec)', words);
  await until('!brief', 30000); await until('!veilBusy'); await page.waitForTimeout(1200);
  const said = await ev(() => window.saidAll.join('\n').replace(/\n+/g, '\n')); if (SHOTS) console.log(said);
  say(said.includes(`All of 2026\n${truth.days} days, ${truth.kg}`), 'the days and tonnes are the calendar\'s', truth);
  say(said.includes(`${truth.days} days × 4h 10m on average\nAbout ${Math.round(truth.days * 250 / 60)} hours of training`), 'the hours: your average time all training days this year (Marcus, 28 Dec)', said); say(/went up a level\s+[A-Z][a-z ]+: from \w+ to \w+/.test(said), 'the levels', said); say(/\d+ PRs, this one .+\s+(Bench Press|Squat|Deadlift) .+e1RM from \d+ to \d+.kg/.test(said), 'the PRs', said);
  /* the made-up log goes from every fifth day to every second, 38 days before today */
  const turn = await ev(() => { const it = wrapTurn(wrapYear()); return it && { ...it, prs: it.iso }; }), even = await ev(() => { const { sessions } = state; try { state.sessions = sessions.filter((one, at) => at % 2 === 0 && one.date < '2026-11-01'); growFresh(); return wrapTurn({ name: '2026', from: '2026-01-01', to: '2026-10-31' }); } finally { state.sessions = sessions; growFresh(); } });
  say(turn && Math.abs((T0 - Date.parse(turn.iso)) / 86400000 - 38) < 4 && even === null, 'the day your training became regular is found in the log, and a year without one has none', { turn, even });
  say(/On this day, something happened/.test(said) && /You locked in/.test(said) && /1 PR since that day|\d+ PRs since that day/.test(said) && /From 1,\d to 3,\d days a week/.test(said), 'you locked in, the PRs come, more days a week', said);
  const order = ['This was your year', 'All of 2026', 'You trained with', 'Your most played', 'You wrote', 'Looking for something', 'Found it', '1 trip', 'You built this between sets', 'Your twin', 'You locked in', 'days a week', 'PRs, this one', 'went up a level', ...(truth.hits ? ['You hit Exodia'] : []), 'Exodia Wrapped 2026'].map((words) => said.lastIndexOf(words)); say(order.every((at, index) => at >= 0 && (!index || at > order[index - 1])), 'it builds up: the soft ones first, the high points last (Marcus, 28 Dec)', order);
  say(said.includes(`You hit Exodia ${truth.hits} time`) === truth.hits > 0, 'Exodia as often as the calendar says', truth.hits);
  say(/You trained with Anna 2 times and Bo 1/.test(said) && !/with.*Cleo/.test(said), 'who you trained with this year', said); say(/3 friends connected with you/.test(said), 'the friends', said);
  say(said.includes(`${truth.days} plates, ${(truth.days * 0.055).toFixed(1).replace('.', ',')}\u00a0m\n${(truth.days * 0.055 / 1.82).toFixed(1).replace('.', ',')} times as tall as you`), 'a 20 kg plate for each day you trained, true to scale beside you (Marcus, 28 Dec)', said);
  const made = await ev(() => Number(view.appVersion || installedVersion())); say(said.replace(/\s/g, ' ').includes(`${made.toLocaleString('sv-SE').replace(/\s/g, ' ')} versions of Exodia in `), 'the versions are the one you run (Marcus, 28 Dec)', made);
  const dust = await ev(() => dustSaid); say(dust.join('|') === '2026|One more thing|You have a twin|See you in 2027', 'one more thing, you have a twin (Marcus, 28 Dec), and it ends with See you in 2027', dust);
  say(/Your twin\s+Someone trains just like you\s+Your twin\s+Bo trains most like you, 3 lifts you both do/.test(said) && /(Squat|Deadlift|Bench Press): you \d+.kg, Bo \d+.kg/.test(said), 'your twin is the friend whose lifts are most like yours', said);
  say(asked.length === 1 && asked[0] === JSON.stringify({ id: '77' }) && /Your most played, 7 times\s+Most, Tester/.test(said), 'the song you played most', { asked, said });
  say(/1 trip, /.test(said) && /Stockholm to Rome/.test(said) && !/Paris|Oslo/.test(said), 'this year\'s trip only', said); say(/You wrote 4 notes, most in Projects/.test(said), 'the notes of this year', said); say(!/SECRET|OLD/.test(said), 'never a locked note', said);
  await ev(() => brainClose()); await until('!view.brain && !veilBusy'); await page.waitForTimeout(900);
  const had = await line(); say(had.both[0]?.words === 'Play your Wrapped 2026 again' && had.both[0].orange && had.glow === 2 && had.both[1].orange === first.orange && had.card[2] === home.card[2] && had.both[0].top === wrap.top, 'had, it asks you to play it again, as warm as before (Marcus, 28 Dec), the brief still waits and nothing moved', { had, home });
  say(await start(), 'and again'); await until("time && placeNow() === 'log'", 30000); await page.waitForTimeout(1500);
  if (desk) await page.keyboard.press('Escape'); else await page.touchscreen.tap(190, 260);
  await until('!brief'); await page.waitForTimeout(900); await until('!veilBusy'); await page.waitForTimeout(900);
  say(await ev(() => !document.querySelector('.briefOver') && !document.documentElement.classList.contains('briefing') && Boolean(time)), 'a tap stops it and you stand in the timeline');
  /* somebody who has just started, without a note (Marcus, 28 Dec), as the Developer list plays it */
  const few = await ev(async () => { const was = JSON.stringify(briefSeen()); window.saidAll = []; briefPlay(wrapTrial(true)); await new Promise((done) => { const look = setInterval(() => { if (!brief) { clearInterval(look); done(); } }, 200); }); return { said: saidAll.join('\n').replace(/\n+/g, '\n'), same: was === JSON.stringify(briefSeen()) }; });
  say(few.same && /It started here/.test(few.said) && /The first thing you lifted here/.test(few.said) && /Every time you trained, something lit up in here/.test(few.said) && /This was only the beginning/.test(few.said) && !/ days?, |plates|hours|SECRET/.test(few.said), 'somebody who just started gets their first training and their brain lit by it, no small numbers', few); await until('!veilBusy');
  const kept = await ev(() => ({ notes: JSON.stringify(notes), sessions: JSON.stringify(state.sessions) })), apart = (one, two) => { let at = 0; while (at < one.length && one[at] === two[at]) at += 1; return one === two ? '' : [one.slice(Math.max(0, at - 160), at + 120), two.slice(Math.max(0, at - 160), at + 120)]; };
  say(kept.notes === truth.notes && kept.sessions === truth.sessions, 'your notes and training are as they were', [apart(truth.notes, kept.notes), apart(truth.sessions, kept.sessions)]); say(!errors.length, 'no errors', errors);
  await browser.close();
};
(async () => { await Promise.all([run(false), run(true), run(false, false)]); console.log(fails ? `${fails} went wrong` : 'The Wrap is right'); process.exit(fails ? 1 : 0); })().catch((error) => { console.error(error); process.exit(1); });

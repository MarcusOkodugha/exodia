// Your friends' Wrapped at the end of yours (public/js/52-wrap-friends.js; Marcus, 29 Dec): their faces, a tap plays a short one of theirs
// out of what they share and nothing else, a swipe brings the faces back, and without a tap the Wrap goes on to its end.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/wrap-friends-check.cjs      SHOTS=<folder> keeps pictures, ONLY=computer|phone
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Friends\' Wrapped check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const run = async (desk) => {
  const who = desk ? 'computer' : 'phone', say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${who}, ${what}`, ok ? '' : JSON.stringify(more)?.slice(0, 700)); };
  const T0 = Date.parse('2026-12-28T14:30:00+01:00'), iso = (back) => new Date(T0 - back * 86400000).toISOString().slice(0, 10), LIFTS = [['Bench Press', 80], ['Squat', 110], ['Deadlift', 140], ['Barbell Row', 70], ['Barbell Curl', 35]], errors = [];
  const sessions = []; for (let back = 1; back <= 400; back += 3) sessions.push({ date: iso(back), exercises: LIFTS.map(([name, kg]) => ({ name, sets: [{ kg: String(Math.round(kg * (1.6 - back / 700) / 2.5) * 2.5), reps: '6' }] })) });
  const log = JSON.stringify({ version: 1, deviceId: 'wrap-friends', name: 'Wrap test', started: true, bests: {}, log: [], sessions, visits: {}, body: { kg: 84, cm: 182, sex: 'male', birth: 1992 } });
  /* climbs: what the server sends of a friend's growth */
  const climbs = []; for (let back = 340; back > 0; back -= 17) for (const [name, kg] of LIFTS) climbs.push({ name, date: iso(back), set: { kg: Math.round(kg * (1.45 - back / 420) / 2.5) * 2.5, reps: 5 } });
  const friend = (name, letter, shares, more = {}) => ({ handle: letter.repeat(16), name, shares: { recovery: false, strength: false, workouts: false, ...shares }, sessions: [], tops: [], ...more });
  const strong = { body: { kg: 72, sex: 'female', cm: 168, exact: true }, climbs, tops: climbs.slice(-5) };
  const friends = [friend('Anna Test', 'b', { strength: true, workouts: true }, { ...strong, year: { name: '2026', days: 131, kg: 412300 } }), friend('Bo Test', 'c', { workouts: true }, { year: { name: '2026', days: 64, kg: 98000 } }), friend('Cleo Hidden', 'd', {}), friend('Dan Older', 'e', { workouts: true }, { year: { name: '2025', days: 90, kg: 98000 } }), ...['Emil', 'Frida', 'Gustav', 'Hanna', 'Isak'].map((name, at) => friend(`${name} Test`, String(at), { strength: true }, strong))];
  const social = { me: { name: 'Wrap test', handle: 'a'.repeat(16), shares: {} }, friends, requests: [], asked: [], plans: [], past: [], notices: [] };
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const context = await browser.newContext({ viewport: desk ? { width: 1440, height: 900 } : { width: 393, height: 852 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: !desk, isMobile: !desk, serviceWorkers: 'block', timezoneId: 'Europe/Stockholm' }), page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message)); page.on('console', (line) => { if (/^brief/.test(line.text())) errors.push(line.text()); });
  await page.clock.install({ time: new Date(T0) }); await page.clock.resume();
  await context.addInitScript((data) => { if (localStorage.getItem('exodia.v1')) return; localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, log);
  await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  await context.route('**/api/**', (route) => { const url = route.request().url(); return /song/.test(url) ? route.abort() : route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d'] } : /letter/.test(url) ? { letters: [] } : /friends/.test(url) ? social : { admin: true, cursor: 1, sessions: [], meta: null }) }); });
  await page.goto(`${process.env.BASE}/#/`);
  const ev = (what, arg) => page.evaluate(what, arg), until = (what, ms = 20000) => page.waitForFunction(what, null, { timeout: ms, polling: 100 }).then(() => true, () => false), shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `friends-${who}-${name}.png`) }); };
  await page.waitForFunction("window.__exodiaBooted && view.isAdmin && notesOn() && brainOn() && body3d?.brainState?.().ready", null, { timeout: 60000 });
  await ev((soc) => { keepSocial(soc); render(); window.saidAll = []; new MutationObserver(() => { const text = document.querySelector('.briefSaid.on')?.innerText.trim(); if (text && saidAll.at(-1) !== text) saidAll.push(text); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); }, social);
  await page.waitForTimeout(800);
  const said = () => ev(() => saidAll.join('\n').replace(/\s+/g, ' ')), touch = async (name) => { const face = page.locator(`.wrapFaces [aria-label^="${name}"]`); await (desk ? face.click() : face.tap()); };
  /* straight to the faces, past every scene of your own */
  const toFaces = async () => { await ev(() => { briefPlay(wrapYear()); const on = setInterval(() => { if (!brief || document.querySelector('.wrapFaces')) { clearInterval(on); return; } if (!veilBusy) brief.skip?.(NEXT); }, 150); }); return until("document.querySelector('.wrapFaces.on') && brief?.pick && document.querySelector('.briefSaid.on')", 90000); };
  say(await toFaces(), 'the faces come'); await page.waitForTimeout(1200); await shot('faces');
  const faces = await ev(() => ({ names: [...document.querySelectorAll('.wrapFaces .tgName')].map((one) => one.textContent), boxes: [...document.querySelectorAll('.wrapFaces .tgP')].map((one) => one.getBoundingClientRect()).map(({ left, right, top, bottom }) => [left, right, top, bottom]), low: document.querySelector('.briefSaid').getBoundingClientRect(), wide: innerWidth }));
  const piled = await ev(() => otherPiled()); say(faces.names.join() === `Anna,${piled ? 'Bo,' : ''}Emil,Frida,Gustav,Hanna,Isak`, 'those who share something of this year, in the order of the list of friends, nobody ranked', faces.names);
  say(faces.boxes.every(([left, right, top, bottom]) => left >= 0 && top >= 44 && bottom - top >= 44 && right - left >= 44 && (desk ? right <= faces.low.left : right <= faces.wide && bottom <= faces.low.top)), 'every face whole, a finger wide, clear of the words', faces);
  say(await ev(() => [...document.querySelectorAll('.wrapFaces .tgP')].every((one) => { const { opacity, filter } = getComputedStyle(one); return opacity === '1' && filter === 'none'; })), 'in their own colours');
  /* every picture from the first to the last day: somebody stands there */
  await ev(() => { saidAll.length = 0; window.emptyAt = []; const look = () => { if (!brief) return; if (time && !veilBusy && view.route === 'friend' && wrapFigure().debug.state().calls === 0) emptyAt.push(view.time); requestAnimationFrame(look); }; look(); }); await touch('Anna'); say(await until("view.route === 'friend' && time && !veilBusy"), 'a tap opens their page with their own timeline', await ev(() => [view.route, Boolean(time)]));
  await page.waitForTimeout(1500);
  const clear = await ev(() => { const more = document.querySelector('.timeMore').getBoundingClientRect(), words = document.querySelector('.briefBar').getBoundingClientRect(); return [more.bottom, words.top]; }); say(clear[0] <= clear[1] + 1, 'their timeline stands clear of the words', clear);
  await page.waitForTimeout(1100); await shot('grows'); await until("saidAll.some((one) => /from \\w+ to/.test(one))"); await page.waitForTimeout(900); await shot('level');
  await until("/×/.test(saidAll.at(-1))"); await page.waitForTimeout(900); await shot('best');
  say(await ev(async () => Boolean(await plateYou(wrapFigure()))), 'standing still they are still cut out to stand by their plates');
  if (piled) { await until("document.querySelector('.briefPlates, .briefSand:not(.wrapFaces)')"); for (let at = 1; at < 9; at += 1) { await page.waitForTimeout(1500); await shot(`plates-${at}`); } }
  say(await until("document.querySelector('.wrapFaces.on') && brief?.pick", 60000), 'then the faces come back'); await page.waitForTimeout(1500); await shot('again');
  const empty = await ev(() => emptyAt); say(!empty.length, 'the body is there in every picture while it grows', empty);
  const anna = await said(); if (piled) say(/131 days, 412 t/.test(anna) && /Anna lifted the biggest passenger plane/.test(anna) && /131 plates/.test(anna), 'their plates, their tons and what weighs it', anna); say(/This was Anna’s year/.test(anna) && /[A-Z][a-z ]+: from \w+ to \w+/.test(anna) && /Squat [\d.]+ × 5, |Deadlift [\d.]+ × 5/.test(anna) && !/note|you |better|more than|Cleo/i.test(anna.replace('Your friends’ Wrapped', '')), 'their year, a level that went up, their best lifts; nothing private, nobody compared', anna);
  say(await ev(() => document.querySelector('.wrapFaces .had')?.dataset.handle === 'b'.repeat(16) && location.hash === '#/' && !time), 'theirs is quieter now, and under it is your own Home');
  /* clumsy: twice on a face, and a tap on a second one while the first opens */
  await ev(() => { const [one, two] = ['0', '1'].map((id) => document.querySelector(`.wrapFaces [data-handle="${id.repeat(16)}"]`)); one.click(); one.click(); two.click(); }); say(await until("view.route === 'friend' && !veilBusy") && await ev(() => Boolean(brief) && view.friendHandle === '0'.repeat(16)), 'two quick taps open one friend, and stop nothing');
  await ev(() => new Promise((done) => { const look = () => (brief?.skip ? (brief.skip(NEXT), done()) : setTimeout(look, 100)); setTimeout(look, 900); })); await until("document.querySelector('.wrapFaces.on') && brief?.pick");
  await touch('Emil'); await until("view.route === 'friend' && !veilBusy && brief?.skip"); await page.waitForTimeout(900); await ev(() => brief.skip(NEXT)); say(await until("document.querySelector('.wrapFaces.on') && brief?.pick"), 'a swipe brings the faces back');
  say(await until("!document.querySelector('.wrapFaces.on') && /See you in 2027/.test(document.querySelector('.briefHello')?.textContent)", 40000), 'without a tap it goes on to See you in 2027'); await page.waitForTimeout(1800); await shot('end');
  await until('!brief', 30000); await until('!veilBusy'); say(await toFaces(), 'and again'); await touch('Frida'); await until("view.route === 'friend' && !veilBusy"); await page.waitForTimeout(700); await ev(() => briefStop()); await until('!veilBusy'); await page.waitForTimeout(900);
  say(await ev(() => !document.querySelector('.briefOver') && !document.documentElement.classList.contains('briefing') && view.route === 'friend'), 'stopped, you stand on their page');
  await ev(() => { keepSocial({ ...view.social, friends: view.social.friends.slice(2, 4) }); }); say(await ev(() => wrapOthers(wrapYear()).length === 0 && wrapOthers({ ...wrapYear(), trial: true }).length === 0), 'friends who share nothing of it: no such scene');
  say(!errors.length, 'no errors', errors); await browser.close();
};
(async () => { const { ONLY } = process.env; await Promise.all([false, true].filter((desk) => !ONLY || ONLY === (desk ? 'computer' : 'phone')).map(run)); console.log(fails ? `${fails} went wrong` : 'Friends\' Wrapped is right'); process.exit(fails ? 1 : 0); })().catch((error) => { console.error(error); process.exit(1); });

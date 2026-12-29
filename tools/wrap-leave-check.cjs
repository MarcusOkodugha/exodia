// Every way out of the Wrapped stops all of it at once (Marcus, 29 Dec: "Wrapped playing when I jumped out": a friend's page stood there with its
// words, its song and its cross still on top). From each chapter, and halfway through the dark to another one: the browser's Back, another page,
// Escape, the cross, a click beside it, and the figure's picture lost. After it nothing of it is on the screen, nothing is heard, no timer
// goes on, the body is as it is today and the page is the one you went to.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/wrap-leave-check.cjs      ONLY=back,cross picks the ways
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), THREE = process.env.THREE_DIR;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Leave check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0; const say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : JSON.stringify(more)?.slice(0, 600)); };
const T0 = Date.parse('2026-12-28T14:30:00+01:00'), iso = (back) => new Date(T0 - back * 86400000).toISOString().slice(0, 10), LIFTS = [['Bench Press', 80], ['Squat', 110], ['Deadlift', 140], ['Barbell Row', 70], ['Barbell Curl', 35]], B = 'b'.repeat(16), C = 'c'.repeat(16);
const sessions = []; for (let back = 1; back <= 400; back += 3) sessions.push({ date: iso(back), exercises: LIFTS.map(([name, kg]) => ({ name, sets: [{ kg: String(Math.round(kg * (1.6 - back / 700) / 2.5) * 2.5), reps: '6' }] })) });
const climbs = []; for (let back = 340; back > 0; back -= 17) for (const [name, kg] of LIFTS) climbs.push({ name, date: iso(back), set: { kg: Math.round(kg * (1.45 - back / 420) / 2.5) * 2.5, reps: 5 } });
const friend = (name, handle) => ({ handle, name, shares: { recovery: false, strength: true, workouts: true }, sessions: [], body: { kg: 72, sex: 'female', cm: 168, exact: true }, climbs, tops: climbs.slice(-5), year: { name: '2026', days: 64, kg: 98000 } });
const social = { me: { name: 'Leave test', handle: 'a'.repeat(16), shares: {} }, friends: [friend('Anna Test', B), friend('Bo Test', C)], requests: [], asked: [], plans: [], past: [], notices: [] };
/* half a minute of sound, long enough to be heard after leaving */
const wav = () => { const rate = 8000, many = rate * 300, out = Buffer.alloc(44 + many * 2); out.write('RIFF', 0); out.writeUInt32LE(36 + many * 2, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22); out.writeUInt32LE(rate, 24); out.writeUInt32LE(rate * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(many * 2, 40); for (let at = 0; at < many; at += 1) out.writeInt16LE(Math.round(4000 * Math.sin(at / 9)), 44 + at * 2); return out; }, SOUND = wav();
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block', timezoneId: 'Europe/Stockholm' }), page = await context.newPage(), errors = [];
  page.on('pageerror', (error) => errors.push(error.message)); await page.clock.install({ time: new Date(T0) }); await page.clock.resume();
  await context.addInitScript((data) => {
    if (!localStorage.getItem('exodia.v1')) { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }
    window.players = new Set(); const { play } = HTMLMediaElement.prototype; HTMLMediaElement.prototype.play = function () { players.add(this); return play.call(this); };
    window.rooms = []; const Room = window.AudioContext; window.AudioContext = class extends Room { constructor(...all) { super(...all); rooms.push(this); } };
  }, JSON.stringify({ version: 1, deviceId: 'leave', name: 'Leave test', started: true, bests: {}, log: [], sessions, visits: {}, body: { kg: 84, cm: 182, sex: 'male', birth: 1992 } }));
  await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  await context.route('**/api/**', (route) => { const url = route.request().url();
    if (/aura-song/.test(url)) { const [, from] = /bytes=(\d+)-/.exec(route.request().headers().range || '') || [0, 0]; return route.fulfill({ status: 206, contentType: 'audio/wav', headers: { 'accept-ranges': 'bytes', 'content-range': `bytes ${from}-${SOUND.length - 1}/${SOUND.length}` }, body: SOUND.subarray(Number(from)) }); }
    return /song|note-file/.test(url) ? route.fulfill({ status: 404, body: '{}' }) : route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d'] } : /letter/.test(url) ? { letters: [] } : /friends/.test(url) ? social : { admin: true, cursor: 1, sessions: [], meta: null }) }); });
  await page.goto(`${process.env.BASE}/#/`); const ev = (what, arg) => page.evaluate(what, arg), until = (what, ms = 30000) => page.waitForFunction(what, null, { timeout: ms, polling: 60 }).then(() => true, () => false);
  await page.waitForFunction("window.__exodiaBooted && view.isAdmin && notesOn() && brainOn() && body3d?.brainState?.().ready", null, { timeout: 60000 }); await ev((soc) => { keepSocial(soc); render(); }, social); await page.waitForTimeout(500);
  const plain = await ev(() => [...document.body.children].map((one) => one.className || one.id || one.tagName));
  /* the ways out: what you do, and the page you should be on (null: where it was started) */
  const ways = {
    back: [() => ev(() => history.back()), '#/trends'], page: [(from) => ev((to) => { location.hash = to; }, `#/friend/${C}`), `#/friend/${C}`], menu: [() => ev(() => { location.hash = '#/settings'; location.hash = '#/you'; }), '#/you'],
    escape: [() => page.keyboard.press('Escape'), null], cross: [() => ev(() => document.querySelector('.briefOver [data-brief="stop"]').click()), null],
    beside: [async () => { await ev(() => partsShow(brief, true)); await page.waitForTimeout(100); await page.mouse.click(700, 300); }, null], lost: [() => ev(() => body3dLost()), null]
  };
  const play = async (whose, part) => {
    await ev((to) => { history.replaceState(null, '', '#/trends'); route(); location.hash = to; }, whose ? `#/friend/${B}` : '#/'); await page.waitForTimeout(500); await until("body3d?.brainState?.().ready && !veilBusy");
    await ev((handle) => { players.clear(); rooms.length = 0; briefPlay(wrapYear(), handle && friendByHandle(handle)); }, whose ? B : null);
    if (!await until('brief?.scenes && !veilBusy && brief.skip')) return false; await page.waitForTimeout(300);
    return ev((name) => { const at = brief.scenes.findIndex((scene) => scene.part === name); if (at < 0) return false; if (at) partsGo(brief, at); return true; }, part);
  };
  /* stays: stopped by hand in the log you are where it was, the timeline with your body still open (since the first brief) */
  const left = async (what, to, stays) => {
    say(await until(`!brief && ![...document.querySelectorAll('.briefOver')].some((one) => !one.inert)`, 3000), `${what}: right away`);
    await page.waitForTimeout(1300); await until('!veilBusy', 6000); await until("view.brain || !document.querySelector('.body3dOver.on') || time", 6000); await until("!document.documentElement.classList.contains('timeDock') || time", 3000); await until('!view.briefDark && !veilBusy', 4000); await page.waitForTimeout(400);
    const now = await ev((had) => ({ playing: Boolean(brief), over: [...document.querySelectorAll('.briefOver, .timeline, .exodiaShow, .earth')].map((one) => one.className).join(), root: document.documentElement.className.match(/\b(briefing|briefList|wrapped|timeOn|timeBody|timeDock)\b/g), sound: [...players].filter((one) => !one.paused).length + rooms.filter((one) => one.state === 'running').length, hash: location.hash, route: view.route, dark: Boolean(view.briefDark), time: Boolean(time), open: (view.body3dOpen || document.querySelector('.body3dOver.on')) && !view.brain && [view.body3dOpen, document.querySelector('.body3dOver')?.className, body3d?.expanded, view.route], more: [...document.body.children].map((one) => one.className || one.id || one.tagName).filter((one) => /brief|wrap|heap/i.test(one) && !had.includes(one) && !/mindWrap/.test(one)), page: Boolean(document.querySelector('main.page')), pick: view.musclePick }), plain);
    const bad = Object.entries(now).filter(([name, value]) => (stays && (now.time || now.over === 'earth drawn') && ['root', 'over', 'time', 'open', 'pick'].includes(name) ? name === 'root' && value?.some((one) => !/time/.test(one)) : name === 'root' || name === 'more' ? value?.length : ['playing', 'over', 'sound', 'dark', 'time', 'open', 'pick'].includes(name) ? value : name === 'page' && !value)); if (to && ![to].flat().includes(now.hash)) bad.push(['hash', now.hash, to]);
    say(!bad.length, what, bad); if (now.playing) await ev(() => briefStop()); await page.waitForTimeout(500); await until('!veilBusy', 6000); if (await ev(() => Boolean(view.brain))) { await ev(() => brainClose()); await page.waitForTimeout(900); await until('!veilBusy', 6000); }
  };
  const { ONLY } = process.env, mine = await ev(() => wrapScenes({ year: wrapYear(), over: document.createElement('div') }).map((one) => one.part)).catch(() => ['open', 'year', 'levels', 'last']);
  console.log('its chapters', mine.join(' '));
  for (const [name, [go, to]] of Object.entries(ways)) for (const half of [1, 2]) {
    if (ONLY && !ONLY.split(',').some((one) => one === name || one === `${name}:${half}`)) continue;
    for (const [whose, part, wait] of (name === 'back' ? [...[...new Set(mine)].map((one) => [false, one, 3500]), [true, 'year', 3000], [true, 'levels', 6000], [true, 'levels', 60], [false, 'last', 750]] /* every chapter */ : [[true, 'levels', 6000], [false, 'year', 3500], [false, 'levels', 60], [false, 'levels', 800]]).filter((one, at) => at % 2 === half - 1)) {
      const label = `${name}, ${whose ? 'a friend\'s' : 'yours'}, ${part}${wait < 1000 ? `, ${wait} ms after a chapter was picked` : ''}`;
      if (!await play(whose, part)) { console.log('     (not there) ', label); await ev(() => briefStop()); await page.waitForTimeout(1500); continue; }
      await page.waitForTimeout(wait); await go(); await left(label, name === 'back' ? [to, `#/friend/${B}`, '#/'] : to || (whose ? `#/friend/${B}` : null), !whose && !to);
    }
  }
  say(!errors.length, 'no errors', errors); await browser.close(); console.log(fails ? `${fails} wrong` : 'Every way out stops it'); process.exit(fails ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });

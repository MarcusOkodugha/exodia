// His own song in the Wrap (public/js/52-song.js, STRONG; Marcus, 29 Dec): picked with + on the Music page it takes over where you grow stronger, the
// PRs on its bars, the first level's light on its drop, and the Wrap's song is back after. Without it everything stays as it was.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/strong-check.cjs      STRONG_FILE=<mp3> tries the real one, ONLY=with|copy|sent|without|chapters|mouse   (the last two: the Wrapped's chapters, 53-chapters.js)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR; if (!THREE) { console.log('Strong check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0; const say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, JSON.stringify(more).slice(0, 900)); };
/* silence of so many bytes and seconds */
const hush = (bytes, long) => { const out = Buffer.alloc(bytes, 128), rate = Math.floor((bytes - 44) / long); out.write('RIFF', 0); out.writeUInt32LE(bytes - 8, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22); out.writeUInt32LE(rate, 24); out.writeUInt32LE(rate, 28); out.writeUInt16LE(1, 32); out.writeUInt16LE(8, 34); out.write('data', 36); out.writeUInt32LE(bytes - 44, 40); return out; };
const AURA = hush(8000 * 360 + 44, 360), OWN = process.env.STRONG_FILE ? fs.readFileSync(process.env.STRONG_FILE) : (() => { const out = hush(6392404, 266), rate = Math.floor((6392404 - 44) / 266); for (let at = 44; at < out.length; at += 1) { const spot = (at - 44) / rate; if (spot < 22 || spot >= 24.01) out[at] = 128 + Math.round(90 * Math.sin(2 * Math.PI * 60 * spot)); } return out; })(); /* a deep tone with his song's own silence before the drop */
const run = async (how) => {
  const T0 = Date.parse('2026-12-28T14:30:00+01:00'), iso = (back) => new Date(T0 - back * 86400000).toISOString().slice(0, 10), sessions = [], errors = [];
  for (let back = 1; back <= 500; back += back < 40 ? 2 : 5) { const grown = 1.6 - back / 700; sessions.push({ date: iso(back), cardio: back < 200 ? 30 : 0, exercises: [['Bench Press', 80], ['Squat', 110], ['Deadlift', 140], ['Barbell Row', 70], ['Barbell Curl', 35]].map(([name, kg]) => ({ name, sets: [8, 5].map((reps) => ({ kg: String(Math.round(kg * grown / 2.5) * 2.5), reps: String(reps) })) })) }); }
  const log = JSON.stringify({ version: 1, deviceId: 'strong-check', name: 'Strong test', started: true, bests: {}, log: [], sessions, visits: {}, body: { kg: 84, cm: 182, sex: 'male', birth: 1992 } });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ ...(['iphone', 'blocked'].includes(how) ? { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0 Mobile/15E148 Safari/604.1' } : {}), viewport: how === 'mouse' ? { width: 1440, height: 900 } : { width: 393, height: 852 }, hasTouch: how !== 'mouse', isMobile: how !== 'mouse', serviceWorkers: 'block', timezoneId: 'Europe/Stockholm' }), page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message)); page.on('console', (line) => { if (/^brief/.test(line.text())) errors.push(line.text()); });
  await page.clock.install({ time: new Date(T0) }); await page.clock.resume();
  await context.addInitScript({ path: path.join(__dirname, 'no-card.js') });
  /* as an iPhone: a player that isn't told to play never says it can (WebKit bug 282053; the demo of 29 Dec failed: "song was not in even tho i listend") */
  await context.addInitScript(() => { const { addEventListener: own } = HTMLMediaElement.prototype; HTMLMediaElement.prototype.addEventListener = function (type, ...rest) { if (!/^(canplay|canplaythrough|loadeddata)$/.test(type)) own.call(this, type, ...rest); }; });
  await context.addInitScript((data) => { if (localStorage.getItem('exodia.v1')) return; localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, log);
  await context.route((url) => !url.href.startsWith(process.env.BASE) && !/^(blob|data):/.test(url.href), (route) => route.abort());
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  const got = [], traces = [];
  await context.route('**/api/**', (route) => {
    const url = route.request().url();
    if (/aura-song/.test(url)) { const [, from] = /bytes=(\d+)-/.exec(route.request().headers().range || '') || [0, 0]; return route.fulfill({ status: 206, contentType: 'audio/wav', headers: { 'accept-ranges': 'bytes', 'content-range': `bytes ${from}-${AURA.length - 1}/${AURA.length}` }, body: AURA.subarray(Number(from)) }); }
    if (/api\/event/.test(url)) traces.push(...(JSON.parse(route.request().postData() || '{}').events || []).filter(({ detail }) => / song /.test(detail)).map(({ detail }) => detail));
    if (/note-file/.test(url)) { got.push(url.split('?')[1]); return ['sent', 'chapters', 'mouse'].includes(how) ? route.fulfill({ status: 200, contentType: 'application/octet-stream', body: OWN }) : route.fulfill({ status: 404, body: '{}' }); }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d'] } : /letter/.test(url) ? { letters: [] } : /friends/.test(url) ? { me: { name: 'Strong test', handle: 'a'.repeat(16), shares: {} }, friends: [], requests: [], asked: [], plans: [], past: [], notices: [] } : { admin: true, cursor: 1, sessions: [], meta: null }) });
  });
  await page.goto(`${process.env.BASE}/#/`); const ev = (what, arg) => page.evaluate(what, arg), known = async () => { for (let at = 0; at < 60; at += 1) { if (await ev(async () => Boolean((await strongKeys()).length))) return true; await page.waitForTimeout(500); } return false; };
  await page.waitForFunction("window.__exodiaBooted && view.isAdmin && notesOn() && brainOn() && typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 60000 });
  if (['with', 'copy', 'iphone', 'blocked'].includes(how)) { /* as he does it: Music, +, the file */
    await ev(() => musicOpen()); const chooser = page.waitForEvent('filechooser'); await page.locator('[data-music="file"]').tap();
    await (await chooser).setFiles(how === 'copy' ? { name: 'Stronger (1).mp3', mimeType: 'audio/mpeg', buffer: Buffer.concat([OWN, Buffer.alloc(128)]) } : { name: 'My song (2).mp3', mimeType: 'audio/mpeg', buffer: OWN });
    say(await known(), `${how}: picked with +, it is kept and known`);
    say(await page.waitForFunction('!musicPlayer.audio.paused && musicPlayer.audio.currentTime > 0.3', null, { timeout: 15000 }).then(() => true, () => false), `${how}: it plays on the Music page`);
    say(await page.waitForFunction(() => document.querySelector('.musicNow .musicName span')?.textContent === 'Ready for your Wrapped', null, { timeout: 20000 }).then(() => true, () => false), `${how}: the Music page says it is ready for his Wrapped`, await ev(() => document.querySelector('.musicNow').innerText)); if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
    await ev(() => musicClose()); await page.waitForTimeout(600);
    if (how === 'blocked') await ev(() => { const { play } = HTMLMediaElement.prototype; HTMLMediaElement.prototype.play = function () { return this.src.startsWith('blob:') ? Promise.reject(new Error('not allowed')) : play.call(this); }; });
  }
  if (['sent', 'chapters', 'mouse'].includes(how)) say(await known(), `${how}: it comes by itself once it lies in his own storage`, got);
  /* only the two last scenes, on the year of the made-up log */
  await ev(() => {
    window.told = []; window.moves = []; let was = null, text = '';
    setInterval(() => {
      if (!brief?.sound) return; const { sound } = brief, now = { t: performance.now(), own: Boolean(sound.tune), at: sound.audio?.currentTime, paused: sound.audio?.paused, both: Boolean(sound.first) && !sound.first.paused && !sound.other.paused, loud: sound.main.gain.value };
      if (!was || was.own !== now.own) moves.push([now.own ? 'his own' : 'the Wrap\'s', Number(now.at?.toFixed(2))]); was = now; if (sound.first && sound.audio?.paused) window.quiet = (window.quiet || 0) + 40; if (now.both) window.bothFor = (window.bothFor || 0) + 40;
      const said = document.querySelector('.briefSaid.on .briefLine')?.textContent; if (said && said !== text) { text = said; told.push([said, now.own, Number(now.at?.toFixed(2)), now.paused]); }
      if (!brief.hooked && wrapFigure()?.levelUp) { brief.hooked = true; const figure = wrapFigure(), { levelUp } = figure; figure.levelUp = (...all) => { told.push(['LIGHT', Boolean(sound.tune), Number((sound.audio.currentTime + LEVEL_LIGHT / 1000).toFixed(2))]); return levelUp.apply(figure, all); }; }
    }, 40);
  });
  await page.locator('[data-brief="wrap"]')[how === 'mouse' ? 'click' : 'tap'](); if (!await page.waitForFunction('brief && brief.scenes && !veilBusy', null, { timeout: 30000 }).then(() => true, () => false)) { say(false, `${how}: a tap starts it`, [await ev(() => [Boolean(brief), typeof brief?.scenes, brief?.at, veilBusy, document.querySelector('.music')?.className]), errors]); await browser.close(); return; }
  if (how === 'chapters' || how === 'mouse') { /* back and forth between them: the right song at its spot, the body as it is in that part */
    const at = () => ev(() => ({ part: brief?.scenes[brief.at].part, up: Boolean(brief?.partsUp), own: Boolean(brief?.sound.tune), song: Number(brief?.sound.audio?.currentTime.toFixed(1)), paused: brief?.sound.audio?.paused, both: Boolean(brief?.sound.tune && !brief.sound.first.paused), loud: brief?.sound.main.gain.value, held: brief?.held?.up.size ?? null, wrong: brief?.held ? brief.held.ups.filter(({ key, was }) => brief.held.up.has(key) && tierOf(growPerson(growDays().at(-1)).muscles[key].level)[1] !== was).length : 0, today: MUSCLES.filter(([key]) => growPerson(growDays().at(-1)).muscles[key].level !== growLevels(growDays().at(-1))[key] && growLevels(growDays().at(-1))[key]).length })), shot = async (name) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${how}-${name}.png` }); };
    const cdp = await context.newCDPSession(page), touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y === null ? [] : [{ x: 200, y }] }), open = async () => { if (how === 'mouse') { await page.mouse.move(700, 860, { steps: 3 }); } else { await touch('touchStart', 700); for (let y = 690; y > 560; y -= 20) { await touch('touchMove', y); await page.waitForTimeout(16); } await touch('touchEnd', null); } await page.waitForTimeout(500); };
    const go = async (part) => { if (!(await at()).up) await open(); await page.waitForFunction('!veilBusy', null, { timeout: 15000 }); const one = page.locator(`.wrapParts button[data-at="${await ev((name) => brief.scenes.findIndex((scene) => scene.part === name), part)}"]`); await one[how === 'mouse' ? 'click' : 'tap'](); await page.waitForTimeout(4200); };
    await page.waitForTimeout(5000); await shot('closed'); say(!(await at()).up, `${how}: out of the way until asked for`); await open(); let now = await at(); say(now.up && now.part, `${how}: ${how === 'mouse' ? 'the mouse at the foot' : 'a finger up'} brings the chapters, it plays on`, now); await shot('open');
    await go('levels'); await page.waitForTimeout(2000); now = await at(); say(now.part === 'levels' && now.own && now.held > 0 && !now.wrong, `${how}: Level up, with his own song, every muscle still as in January`, now); await shot('lift');
    await page.waitForFunction('brief?.up', null, { timeout: 30000 }); await page.waitForTimeout(2300); await shot('level'); const was = (await at()).held;
    await go('year'); now = await at(); say(now.part === 'year' && !now.own && !now.paused && now.song > 24 && now.song < 36 && now.held >= was && !now.wrong && now.loud > 0.5, `${how}: back to Your year: the Wrap's song at its spot, the muscles in January again`, now); await shot('year'); await page.waitForTimeout(3000); await shot('year2');
    await go('locked'); now = await at(); say(now.part === 'locked' && now.song > 144 && now.song < 153 && !now.wrong, `${how}: You locked in, in the quiet before the second drop`, now); await shot('locked');
    await page.waitForFunction('brief?.dropped', null, { timeout: 25000 }).catch(() => {}); now = await at(); say(Math.abs(now.song - 160.15) < 0.8, `${how}: and its end is that drop`, now);
    await go('last'); now = await at(); say(now.part === 'last' && !now.own && now.song > 272 && now.song < 284 && now.held === null && !now.today, `${how}: the end, your body as it is today`, now); await shot('last');
    if (how === 'mouse') { await page.mouse.move(700, 300, { steps: 3 }); await page.waitForTimeout(1300); say(!(await at()).up, `${how}: the mouse away, they go`); }
    say(!errors.length, `${how}: no errors`, errors); await browser.close(); return;
  }
  await page.waitForTimeout(2500); /* the high points come after the others: go on, as a swipe does, until they are next */
  if (process.env.FULL) await page.waitForFunction('!brief || brief.at >= brief.scenes.length - 2', null, { timeout: 330000 }); else for (let at = 0; at < 80; at += 1) { const left = await ev(() => { if (!brief) return 0; const left = brief.scenes.length - 2 - brief.at; if (left > 0 && !veilBusy) brief.skip?.(NEXT); return left; }); if (left <= 0) break; await page.waitForTimeout(700); }
  const from = Date.now(); await page.waitForFunction('!brief || brief.at > brief.scenes.length - 2', null, { timeout: 120000 }).catch(() => {}); const took = Math.round((Date.now() - from) / 1000);
  await page.waitForTimeout(2500); const { told, moves, both, end } = await ev(() => ({ told, moves, both: window.bothFor || 0, end: brief?.sound && { tune: Boolean(brief.sound.tune), at: brief.sound.audio.currentTime, paused: brief.sound.audio.paused, other: brief.sound.other?.paused, loud: brief.sound.main.gain.value } }));
  console.log(how, `${took} s`, JSON.stringify(told.slice(-14)), JSON.stringify(moves), both, JSON.stringify(end));
  const pauses = await ev(() => window.quiet || 0); say(pauses < 300, `${how}: never a moment without a song on the way over`, pauses); const lights = told.filter(([what]) => what === 'LIGHT');
  if (how === 'blocked') say(/^Didn't start in your Wrapped at \d\d[:.]\d\d$/.test(await ev(async () => { const song = (await songsMine())[0]; strongSay(song); await new Promise((done) => setTimeout(done, 6000)); return song.by; })), `${how}: the Music page says that it stayed out`, await ev(() => [kept(STRONG_LAST), kept(STRONG_HEARD)]));
  if (['iphone', 'blocked'].includes(how)) console.log(how, 'trace', JSON.stringify(traces));
  if (how === 'without' || how === 'blocked') say(!told.some(([, own]) => own) && [160.15, 276.55].some((drop) => Math.abs(lights[0]?.[2] - drop) < 0.6), `${how}: the Wrap's song goes on, its second drop on the first level`, lights);
  else {
    say(lights[0]?.[1] && Math.abs(lights[0][2] - 24.01) < 0.4, `${how}: his song's drop is the light over the first level`, lights);
    say(told.some(([words, own]) => own && /\d/.test(words) && words !== 'LIGHT') && moves.map(([one]) => one).slice(-3).join() === "the Wrap's,his own,the Wrap's", `${how}: it plays from the first PR and the Wrap's song is back after`, moves);
    say(end && !end.tune && !end.paused && end.at > 156 && end.loud > 0.8, `${how}: only the Wrap's song is heard after`, end);
  }
  await ev(() => briefStop()); await page.waitForTimeout(1500); say(!errors.length, `${how}: no errors`, errors); await browser.close();
};
(async () => { for (const how of ['with', 'copy', 'sent', 'without', 'iphone', 'blocked', 'chapters', 'mouse']) if (!process.env.ONLY || process.env.ONLY.split(',').includes(how)) await run(how); console.log(fails ? `${fails} wrong` : 'His own song: all good'); process.exit(fails ? 1 : 0); })();

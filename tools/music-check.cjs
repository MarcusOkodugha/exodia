// Music (public/js/41-music.js) and its sand: a song you find plays and is heard by the sand, no button moves while songs, words or
// results come in, Spotify is steered with one tap each, its key never goes to Exodia's server, your own song is kept on the device and
// never sent, the microphone is never asked for, and someone without the beta sees nothing of it. Apple and Spotify are made up here.
//   sh tools/with-server.sh node tools/music-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} music, ${what}`, ok ? '' : JSON.stringify(more)?.slice(0, 500)); };
/* six seconds with a beat twice a second, as a song that came back */
const wav = (() => { const rate = 22050, n = rate * 6, out = Buffer.alloc(44 + n * 2); out.write('RIFF', 0); out.writeUInt32LE(36 + n * 2, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22); out.writeUInt32LE(rate, 24); out.writeUInt32LE(rate * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(n * 2, 40); for (let at = 0; at < n; at++) { const t = at / rate, b = t % 0.5; out.writeInt16LE(Math.round(20000 * Math.sin(6.283 * 70 * b) * Math.exp(-b * 9) + 4000 * Math.sin(6.283 * 330 * t)), 44 + at * 2); } return out; })();
const run = async ({ who, wide, high, beta = true, iphone = false }) => {
  const calls = [], errors = []; let number = 1, on = true;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const context = await browser.newContext({ viewport: { width: wide, height: high }, hasTouch: wide < 1000, isMobile: wide < 1000, serviceWorkers: 'block', ...(iphone ? { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1' } : {}) }), page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message)); page.on('console', (line) => { if (/^sand/.test(line.text())) errors.push(line.text()); });
  await context.addInitScript((name) => { if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => { window.askedMic = true; throw new Error('no'); }; if (localStorage.getItem('exodia.v1')) return; const date = new Date(Date.now() - 864e5).toISOString().slice(0, 10); localStorage.setItem('exodia.v1', JSON.stringify({ version: 1, deviceId: 'music-check', name, started: true, bests: {}, log: [], sessions: [{ date, exercises: [{ name: 'Bench Press', sets: [{ kg: '80', reps: '5' }] }] }], body: { kg: 84, cm: 182, sex: 'male', birth: 1992 } })); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, beta ? 'Test music' : 'Somebody');
  const free = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, give = (route, body, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: free, body: JSON.stringify(body) });
  const track = (n) => ({ id: `x${n}`, uri: `spotify:track:x${n}`, name: `Song ${n}`, artists: [{ name: 'Somebody' }], album: { uri: 'spotify:album:a', images: [] }, duration_ms: 200000, external_urls: { spotify: 'https://open.spotify.com/track/x' } });
  await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => {
    const ask = route.request(), url = ask.url();
    if (/accounts\.spotify\.com\/authorize/.test(url)) { const said = new URL(url).searchParams; calls.push(`yes ${said.get('scope')}`); return route.fulfill({ status: 302, headers: { location: `${said.get('redirect_uri')}?code=C&state=${said.get('state')}` } }); }
    if (/accounts\.spotify\.com\/api\/token/.test(url)) { calls.push(`token ${ask.postData()}`); return give(route, { access_token: 'SECRETKEY', expires_in: 3600, refresh_token: 'SECRETAGAIN' }); }
    if (!/api\.spotify\.com/.test(url)) return route.abort();
    if (ask.method() === 'OPTIONS') return give(route, {});
    const what = `${ask.method()} ${url.split('/v1/')[1]}`; if (what !== 'GET me/player') calls.push(what);
    if (/next/.test(url)) number += 1; if (/previous/.test(url)) number -= 1; if (/pause/.test(url)) on = false; if (/player\/play$/.test(url)) on = true;
    return give(route, /me\/player$/.test(url) ? { is_playing: on, progress_ms: 60000, device: { name: 'It', type: iphone ? 'Smartphone' : 'Computer' }, item: track(number) } : /playlists/.test(url) ? { items: [{ id: 'p', uri: 'spotify:playlist:p', name: 'Leg day', images: [] }] } : /search/.test(url) ? { tracks: { items: [track(9)] } } : {});
  });
  const asked = async (what) => { for (let at = 0; at < 30 && !calls.includes(what); at++) await page.waitForTimeout(100); return calls.includes(what); }; /* the page is ahead of what it asks */
  const own = []; /* what goes to Exodia's own server */
  await context.route('**/api/**', (route) => {
    const ask = route.request(), url = ask.url(); if (!url.startsWith(process.env.BASE)) return route.fallback();
    own.push(`${url} ${ask.postData() || ''} ${JSON.stringify(ask.headers())}`);
    if (/api\/song/.test(url)) return JSON.parse(ask.postData()).find ? give(route, { songs: [{ id: '123', name: 'Midnight City', by: 'M83', cover: '', link: 'https://music.apple.com/x' }, { id: '124', name: 'A song with a very long name that goes on and on and on', by: 'Somebody', cover: '', link: '' }] }) : route.fulfill({ contentType: 'audio/wav', body: wav });
    return give(route, /features/.test(url) ? { launched: ['friends', 'body3d'] } : { admin: false, cursor: 1, sessions: [], meta: null });
  });
  const ev = (what, more) => page.evaluate(what, more), until = (what, ms = 15000) => page.waitForFunction(what, null, { timeout: ms }).then(() => true, () => false), shot = (name) => (process.env.SHOTS ? page.screenshot({ path: path.join(process.env.SHOTS, `music-${who.replace(/\W/g, '')}-${name}.png`) }) : null), tap = (what) => page.locator(what).first()[wide < 1000 ? 'tap' : 'click']();
  await page.goto(`${process.env.BASE}/#/`); await until('window.__exodiaBooted'); await page.waitForTimeout(900);
  const tell = (ok, what, more) => say(ok, `${who}: ${what}`, more);
  if (!beta) { await ev(() => { view.menu = true; render(); musicOpen(); }); tell(await ev(() => !document.querySelector('[data-music], .music')), 'nothing of it to see or open'); await browser.close(); return; }
  if (wide < 1000) { await ev(() => { location.hash = '#/you'; }); await page.waitForTimeout(400); await tap('.setLink[data-music]'); } else await ev(() => musicOpen());
  await until('music && document.querySelector(".music.on")'); await page.waitForTimeout(500);
  const stands = () => ev(() => [...document.querySelectorAll('.musicTop button, .musicKeys button, .musicFrom button')].map((one) => { const box = one.getBoundingClientRect(); return [box.x, box.y, box.width].map(Math.round).join(); }).join(' ')), first = await stands(), moved = [];
  const same = async (when) => { let now = await stands(); for (let at = 0; now !== first && at < 15; at++) { await page.waitForTimeout(100); now = await stands(); } /* a pressed button is a little smaller for a moment, as everywhere; a moved one stays moved */ if (now !== first) moved.push([when, now, first]); };
  tell(await until('document.querySelector(".music .briefSand canvas.on")', 20000), 'the sand is drawn');
  if (!iphone) {
    await page.locator('.musicFind input').fill('midnight city'); await until('music.found?.length === 2'); await same('songs found'); await shot('found');
    await tap('.musicFound button'); tell(await until('musicPlayer && !musicPlayer.audio.paused && musicPlayer.audio.currentTime > 0.4 && musicHears()?.loud > 0.02'), 'a tap on a song plays it and the sand hears it', await ev(() => music.said)); await same('it plays'); await page.waitForTimeout(1500); await shot('plays');
    await tap('[data-music="play"]'); tell(await until('musicPlayer.audio.paused && !musicHears()', 3000), 'pause, and the sand has nothing to hear');
    await page.locator('input[type=file][accept^="audio"]').setInputFiles({ name: 'My_own song.wav', mimeType: 'audio/wav', buffer: wav }); tell(await until('music.list[music.at]?.name === "My own song" && !musicPlayer.audio.paused && musicHears()?.loud > 0.02'), 'your own song plays and the sand hears it'); await same('your own'); await page.waitForTimeout(500);
    await tap('[data-music="close"]'); await until('!music'); await page.goto(`${process.env.BASE}/?again#/`); await until('window.__exodiaBooted'); await page.waitForTimeout(900); await ev(() => musicOpen()); await until('document.querySelector(".music.on")'); await page.waitForTimeout(500);
    await tap('[data-music="lists"]'); await until('music.found?.length === 1'); await shot('own'); await tap('.musicFound button'); tell(await until('!musicPlayer.audio.paused && musicPlayer.audio.currentTime > 0.2 && musicHears()?.loud > 0.02'), 'opened again it is still there and plays'); await same('from your songs');
  }
  await tap('[data-from="spotify"]'); tell(await ev(() => !musicPlayer || musicPlayer.audio.paused), 'Exodia\'s own song stops for Spotify'); await same('Spotify not connected');
  await page.locator('.musicJoin input').fill('nonsense'); await tap('.musicJoin .textBtn'); tell(await ev(() => /32/.test(music.said)), 'a wrong ID is said, nothing is sent');
  await page.locator('.musicJoin input').fill('0a'.repeat(16)); await tap('.musicJoin .textBtn');
  tell(await until('typeof music !== "undefined" && music?.spot?.name === "Song 1"', 25000) && !/code=/.test(page.url()), 'back from Spotify with the page open and the song on it', page.url()); await page.waitForTimeout(500); await same('Spotify plays'); await shot('spotify');
  tell(calls.some((one) => /grant_type=authorization_code/.test(one) && /code_verifier=[\w-]{43,}/.test(one)) && !calls.join().includes('client_secret'), 'asked with proof and without any secret', calls);
  {
    await tap('[data-music="next"]'); tell(await until('music.spot?.name === "Song 2"', 5000), 'next'); await tap('[data-music="play"]'); tell(await until('music.spot && !music.spot.on', 3000) && await asked('PUT me/player/pause'), 'pause');
    await tap('[data-music="lists"]'); await until('music.found?.length'); await tap('.musicFound button'); await page.waitForTimeout(300); await page.locator('.musicFind input').fill('abc'); await until('music.found?.[0]?.name === "Song 9"'); await tap('.musicFound button'); await page.waitForTimeout(500);
    tell(calls.filter((one) => one === 'PUT me/player/play').length === 2, 'a playlist and a song you searched for', calls); await same('after a pick');
  }
  const quiet = await ev(() => !window.askedMic); await tap('[data-music="close"]'); tell(await until('!music && !document.querySelector(".music")', 4000), 'closed: gone'); tell(quiet, 'the microphone was never asked for');
  tell(!moved.length, 'no button ever moved', moved); tell(!/My.own song/.test(own.join()), 'your own song is never sent'); tell(!own.join().includes('SECRET'), 'the key to Spotify never went to Exodia\'s server'); tell(!errors.length, 'no errors', errors);
  await browser.close();
};
(async () => {
  await Promise.all([run({ who: 'phone', wide: 393, high: 852 }), run({ who: 'computer', wide: 1440, high: 900 })]); await Promise.all([run({ who: 'iPhone', wide: 430, high: 932, iphone: true }), run({ who: 'a friend', wide: 393, high: 852, beta: false })]);
  process.exit(fails ? 1 : 0);
})();

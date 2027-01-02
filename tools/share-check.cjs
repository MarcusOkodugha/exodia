// The Wrap as a picture (public/js/47a-picture.js) or a video (public/js/47-share.js): a whole video of this year comes out, with picture and sound, that a player reads to the end;
// no friend, note, place or name is in it, nothing is sent while it is made, the link is the plain one, nothing moves when it is done, and
// closing gives the page back.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/share-check.cjs      SHOTS=<folder> keeps the video and pictures
// Here Chrome writes VP9 and Opus; an iPhone writes H.264 and AAC, and its share sheet shows only on a real one. The file round H.264 and
// AAC is made here from ffmpeg's own streams, where there is an ffmpeg.
const { chromium } = require('playwright');
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Share check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0; const say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : JSON.stringify(more)?.slice(0, 600)); };
const T0 = Date.parse('2026-12-28T14:30:00+01:00'), iso = (back) => new Date(T0 - back * 86400000).toISOString().slice(0, 10), sessions = [];
for (let back = 1; back <= 500; back += back < 150 ? 2 : 5) { const grown = 1.6 - back / 700; sessions.push({ date: iso(back), cardio: 30, exercises: [['Bench Press', 80], ['Squat', 110], ['Deadlift', 140], ['Barbell Row', 70], ['Barbell Curl', 35], ['Overhead Press', 55], ['Dips', 20], ['Pull Ups', 20]].map(([name, kg]) => ({ name, sets: [8, 5].map((reps) => ({ kg: String(Math.round(kg * grown / 2.5) * 2.5), reps: String(reps) })) })) }); }
const log = process.env.LOG ? fs.readFileSync(process.env.LOG, 'utf8') : JSON.stringify({ version: 1, deviceId: 'share-check', name: 'Secretname', started: true, bests: {}, log: [], sessions, visits: {}, body: { kg: 84, cm: 182, sex: 'male', birth: 1992 } });
const has = (tool) => spawnSync(tool, ['-version'], { stdio: 'ignore' }).status === 0;
(async () => {
  const dir = SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'share-')), sent = [], errors = [];
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, serviceWorkers: 'block', timezoneId: 'Europe/Stockholm', acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] }), page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message)); page.on('console', (line) => { if (/^share/.test(line.text())) errors.push(line.text()); });
  await page.clock.setFixedTime(new Date(T0));
  await context.addInitScript((data) => { if (localStorage.getItem('exodia.v1')) return; localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1');
    window.said = []; const { fillText } = CanvasRenderingContext2D.prototype; CanvasRenderingContext2D.prototype.fillText = function (...all) { if (this.canvas.width === 1080) window.said.push(all[0]); return fillText.apply(this, all); }; }, log);
  await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  /* a made-up song of varying density: a whisper until 40.4 s, loud from there on, as the real one drops */
  const song = path.join(dir, 'song.mp3'), withSong = has('ffmpeg') && spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', "sine=frequency=220:sample_rate=44100:duration=100,volume='if(lt(t,40.4),0.03,1)':eval=frame", '-ac', '2', '-c:a', 'libmp3lame', '-q:a', '5', song]).status === 0;
  await context.route('**/api/**', (route) => { const url = route.request().url(); if (/aura-song/.test(url)) return withSong ? route.fulfill({ status: 200, contentType: 'audio/mpeg', body: fs.readFileSync(song) }) : route.fulfill({ status: 404, body: '' }); if (route.request().method() !== 'GET') sent.push(url.split('/api/')[1]); return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d'] } : /letter/.test(url) ? { letters: [] } : /friends/.test(url) ? { me: { name: 'Secretname', handle: 'a'.repeat(16), shares: {} }, friends: [], requests: [], asked: [], plans: [], past: [], notices: [] } : { admin: true, cursor: 1, sessions: [], meta: null }) }); });
  await page.goto(`${process.env.BASE}/#/`); await page.waitForFunction(() => wrapOn() && shareOn(), null, { timeout: 30000 }).catch(() => {});
  say(await page.evaluate(() => shareOn()), 'it can be made here');
  const rate = Number(process.env.RATE) || 3; await page.evaluate((rate) => { SHARE.rate = rate; SHARE.host = 'exodia.marcusokodugha.workers.dev'; }, rate); /* RATE=30: the video as it is, many minutes here; LOG: another log, never one in this repo */
  sent.length = 0; const from = Date.now();
  await page.evaluate(() => { shareOpen(); }); await page.waitForTimeout(1500);
  const places = () => page.evaluate(() => [...document.querySelectorAll('.shareFrame, .shareDo button, [data-share="close"]')].map((one) => { const { x, y, width, height } = one.getBoundingClientRect(); return [x, y, width, height].map(Math.round).join(' '); }));
  const was = await places(); if (SHOTS) await page.screenshot({ path: path.join(dir, 'making.png') });
  /* the picture comes first (47a-picture.js), whole and shareable while the video is still being made */
  const pictured = await page.waitForFunction(() => share?.picture, null, { timeout: 120000 }).then(() => true, () => false); say(pictured, 'the picture is there first', errors); if (!pictured) process.exit(1);
  const still = await page.evaluate(async () => { const size = await createImageBitmap(share.picture), told = [...new Set(window.said)]; window.said.length = 0; const go = document.querySelector('[data-share="go"]'); return { name: share.picture.name, type: share.picture.type, wide: size.width, high: size.height, told, go: go.textContent, off: go.getAttribute('aria-disabled') }; });
  say(still.type === 'image/png' && still.name === 'Exodia Wrapped 2026.png' && still.wide === 1080 && still.high === 1920, 'it is a tall picture with a name', still); say(/picture/.test(still.go) && !still.off, 'its button takes the picture', still);
  say(still.told.includes('My 2026') && !still.told.some((one) => /Secretname|NaN|undefined|Infinity/.test(one)) && !still.told.includes('0'), 'your year is in it, not your name and nothing at zero', still.told); if (SHOTS) console.log(still.told.join(' | '));
  say(JSON.stringify(await places()) === JSON.stringify(was), 'nothing moved when it came', [was, await places()]); if (SHOTS) await page.screenshot({ path: path.join(dir, 'picture.png') });
  /* a year without steady training gets no calendar and is told nothing is missing; two days are enough for a picture */
  const patchy = await page.evaluate(async () => { const all = state.sessions, look = (keep) => { state.sessions = keep; growCache.days = null; growCache.sig = ''; return pictureStory(wrapYear()); }; try { const year = wrapYear(), mine = all.filter(({ date }) => wrapIn(year, date)), told = []; for (const keep of [mine.filter((_, at) => at % 14 === 0), mine.slice(0, 2)]) { const { graph, cells } = await look(keep); told.push([graph?.kind || '', cells.map(([number, words]) => `${number} ${words}`)]); } return [(await look(all)).graph.kind, ...told]; } finally { state.sessions = all; growCache.days = null; growCache.sig = ''; } });
  say(patchy[0] === 'calendar' && patchy.slice(1).every(([kind, cells]) => kind !== 'calendar' && !cells.some((one) => /days trained|weeks|^0 /.test(one)) && cells.length), 'the calendar only for who trained steadily, something true for everyone else', patchy);
  await page.evaluate(() => { document.querySelector('[data-share="video"]').click(); }); say(await page.evaluate(() => share.kind === 'video' && /video/.test(document.querySelector('[data-share="go"]').textContent) && document.querySelector('[data-share="go"]').getAttribute('aria-disabled') === 'true'), 'Video shows the video, its button waits until it is made');
  const done = await page.waitForFunction(() => share?.file || /stopped/.test(document.querySelector('.shareSays')?.textContent), null, { timeout: 900000, polling: 500 }).then(() => page.evaluate(() => Boolean(share?.file)));
  say(done, 'the video is made', errors); if (!done) process.exit(1);
  console.log(`     in ${Math.round((Date.now() - from) / 1000)} s`);
  await page.waitForTimeout(1500); say(JSON.stringify(await places()) === JSON.stringify(was), 'nothing moved when it was done', [was, await places()]); if (SHOTS) await page.screenshot({ path: path.join(dir, 'done.png') });
  const made = await page.evaluate(async () => { const bytes = new Uint8Array(await share.file.arrayBuffer()); let text = ''; for (let at = 0; at < bytes.length; at += 30000) text += String.fromCharCode(...bytes.subarray(at, at + 30000)); return { name: share.file.name, type: share.file.type, data: btoa(text), long: share.video.duration, wide: share.video.videoWidth, high: share.video.videoHeight }; });
  const file = path.join(dir, 'wrap.mp4'); fs.writeFileSync(file, Buffer.from(made.data, 'base64')); console.log(`     ${made.long} s, ${Math.round(fs.statSync(file).size / 1e5) / 10} MB`);
  say(made.type === 'video/mp4' && made.name === 'Exodia Wrapped 2026.mp4', 'it is an mp4 with a name', made.name); say(made.wide === 1080 && made.high === 1920, 'tall, 1080 by 1920', made); say(made.long > 14 && made.long < 32, 'between 14 and 32 seconds', made.long);
  if (has('ffprobe')) {
    const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-count_frames', '-of', 'json', file], { encoding: 'utf8' })).streams;
    say(probe.length === 2 && Math.abs(Number(probe[0].nb_read_frames) - made.long * rate) < 2, 'a player reads every picture, and the sound', probe.map((one) => [one.codec_name, one.nb_read_frames, one.duration]));
    const loud = spawnSync('ffmpeg', ['-i', file, '-af', 'volumedetect', '-vn', '-f', 'null', '-'], { encoding: 'utf8' }).stderr; say(Number(/mean_volume: (-?[\d.]+)/.exec(loud)?.[1]) > -40, 'the sound is heard', loud.slice(-300)); console.log(`     ${/mean_volume.*/.exec(loud)?.[0]}, ${/max_volume.*/.exec(loud)?.[0]}`);
  }
  if (withSong) {
    const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', '8000', '-f', 'f32le', '-'], { maxBuffer: 1e8 }), wave = new Float32Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.length)), loudAt = wave.findIndex((one) => Math.abs(one) > 0.05) / 8000, beat = 60 / 99;
    say(Math.abs(loudAt - 16 * beat) < 0.09, 'the song drops on the picture that lands', [loudAt, 16 * beat]);
  }
  /* sound off: it is shared as you hear it, without the song, and nothing moves */
  const quiet = await page.evaluate(async () => { const button = document.querySelector('[data-share="mute"]'), whole = share.file; button.click(); const still = share.file, words = document.querySelector('.shareSays').textContent; button.click(); return { same: share.file === whole, smaller: still.size < whole.size, words, box: document.querySelector('.shareSays').scrollHeight <= 41 }; });
  say(quiet.same && quiet.smaller && /without the song/.test(quiet.words) && quiet.box && JSON.stringify(await places()) === JSON.stringify(was), 'sound off: shared without the song, on again with it', quiet);
  const said = await page.evaluate(() => [...new Set(window.said)].filter((one) => one.length > 1)), days = await page.evaluate(() => wrapDays(wrapYear()).length);
  say(said.at(-1).includes('exodia.') && said.includes('Exodia') && !said.some((one) => /get your own|join|download/i.test(one)), 'it ends with the name and where it is, nothing is sold (Marcus, 29 Dec)', said.slice(-8)); say(said.includes('What will your') && said.indexOf('2027 look like?') > 0 && said.indexOf('2027 look like?') < said.indexOf('Exodia'), 'it asks what your 2027 will look like, before the hand (Marcus, 29 Dec)', said.slice(-5)); say(!said.some((one) => /Secretname/.test(one)), 'your name is not in it'); say(await page.evaluate(() => !document.documentElement.classList.contains('ownFont') || ['Film serif', 'Film sans'].every((own) => [...document.fonts].some((face) => face.family.replace(/["']/g, '') === own && face.status === 'loaded'))), 'the letters are Exodia\'s own, also when the page gave up on them'); if (SHOTS) console.log(said.join(' | '));
  say(await page.evaluate((count) => count === wrapDays(wrapYear()).length, days), `${days} days, as the Wrap counts them`);
  say(!sent.some((one) => !/^(sync|pace|friends|features|notes|event)/.test(one)), 'nothing is sent while it is made', sent);
  /* the phone's share sheet: the video alone, and the plain link copied */
  const shared = await page.evaluate(async () => { let got = null, times = 0; navigator.share = async (what) => { times += 1; await new Promise((next) => { setTimeout(next, 100); }); got = { keys: Object.keys(what), files: what.files.map(({ name, type }) => [name, type]) }; }; share.sends = true; document.querySelector('[data-share="go"]').click(); document.querySelector('[data-share="go"]').click(); /* a clumsy double tap */ await new Promise((next) => { setTimeout(next, 300); }); return { got, times, link: await navigator.clipboard.readText().catch(() => '') }; });
  say(shared.times === 1 && shared.got?.keys.join() === 'files' && shared.got.files[0][1] === 'video/mp4', 'the share sheet gets the video alone', shared); say(shared.link === `${process.env.BASE}/join`, 'the plain link is copied', shared.link);
  const other = await page.evaluate(async () => { document.querySelector('[data-share="picture"]').click(); let got = null; navigator.share = async (what) => { got = [Object.keys(what).join(), what.files[0].type]; }; const paused = share.video.paused; document.querySelector('[data-share="go"]').click(); await new Promise((next) => { setTimeout(next, 100); }); return [got, paused]; });
  say(other[0]?.join() === 'files,image/png' && other[1], 'back on Picture the sheet gets the picture alone and the video rests', other); say(JSON.stringify(await places()) === JSON.stringify(was), 'nothing moves between the two', [was, await places()]);
  await page.evaluate(() => { document.querySelector('[data-share="close"]').click(); }); await page.waitForTimeout(700);
  say(await page.evaluate(() => !share && !document.querySelector('.shareOver') && !view.briefDark), 'closing gives the page back');
  await page.evaluate(() => { shareOpen(); }); say(await page.waitForFunction(() => share?.file, null, { timeout: 4000 }).then(() => true, () => false), 'opened again it is there at once'); await page.evaluate(() => { shareClose(); });
  /* when the Wrap ends: Share under Wrapped 2026, open in Mind (52-wrap-friends.js); the page opens over the mind and gives it back */
  await page.waitForTimeout(600); await page.evaluate(() => { briefPlay(wrapYear()); const on = setInterval(() => { if (!brief) clearInterval(on); else if (!veilBusy) brief.skip?.(NEXT); }, 200); });
  const ended = await page.waitForFunction(() => !brief && !veilBusy && view.brain && document.querySelector('.mindWrapIn [data-share="open"]'), null, { timeout: 150000, polling: 300 }).then(() => true, () => false); say(ended, 'when the Wrap ends its Share stands there');
  if (ended) {
    say(await page.waitForFunction(() => share?.picture && document.querySelector('.shareOver.on.pictured'), null, { timeout: 20000 }).then(() => true, () => false), 'and the picture you would send stands over it by itself (Marcus, 2 Jan)'); if (SHOTS) await page.screenshot({ path: path.join(dir, 'ends.png') });
    await page.evaluate(() => { document.querySelector('[data-share="close"]').click(); }); await page.waitForFunction(() => !document.querySelector('.shareOver')); say(await page.evaluate(() => !view.briefDark && Boolean(view.brain)), 'its cross leads to everybody\'s faces');
    await page.waitForTimeout(900); if (SHOTS) await page.screenshot({ path: path.join(dir, 'end.png') });
    const box = await page.evaluate(() => { const { x, y, width, height } = document.querySelector('.mindWrapIn [data-share="open"]').getBoundingClientRect(); return { x, y, width, height }; }); say(box.width > 40 && box.height >= 40, 'big enough for a finger', box);
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    say(await page.waitForFunction(() => share?.file, null, { timeout: 6000 }).then(() => true, () => false), 'a tap on it opens the video'); await page.waitForTimeout(800); say(await page.evaluate(() => view.briefDark && Boolean(document.querySelector('.shareOver.on'))), 'the video stands there');
    await page.evaluate(() => { shareClose(); }); await page.waitForTimeout(900); say(await page.evaluate(() => Boolean(view.brain) && !share && Boolean(document.querySelector('.mindWrapIn'))), 'closed, you are in your mind with it still open');
    await page.evaluate(() => { brainClose(); }); await page.waitForFunction(() => !view.brain && !veilBusy, null, { timeout: 20000 });
  }
  /* closed half way: it stops, and nothing is left behind */
  await page.evaluate(() => { shareMade = null; shareOpen(); }); await page.waitForTimeout(3000); await page.evaluate(() => { shareClose(); }); await page.waitForTimeout(1500);
  say(await page.waitForFunction(() => !document.querySelector('.shareOver'), null, { timeout: 10000 }).then(() => true, () => false) && await page.evaluate(() => !share && !shareMade), 'closed half way it stops', await page.evaluate(() => [Boolean(share), Boolean(shareMade), document.querySelectorAll('.shareOver').length]));
  /* the file an iPhone makes: H.264 with pictures shown out of order, and AAC */
  if (has('ffmpeg') && /libx264/.test(spawnSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8' }).stdout)) {
    const source = path.join(dir, 'source.mp4'), out = path.join(dir, 'phone.mp4'); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=size=1080x1920:rate=30:duration=2', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=2', '-ac', '2', '-c:v', 'libx264', '-bf', '2', '-pix_fmt', 'yuv420p', '-c:a', 'aac', source]);
    const packets = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_packets', '-of', 'json', source], { encoding: 'utf8', maxBuffer: 1e8 })).packets, whole = fs.readFileSync(source), at = whole.indexOf('avcC'), setup = whole.subarray(at + 4, at - 4 + whole.readUInt32BE(at - 4));
    const cut = (kind) => packets.filter((one) => one.codec_type === kind).map((one) => ({ bytes: [...whole.subarray(Number(one.pos), Number(one.pos) + Number(one.size))], key: one.flags.includes('K'), at: Number(one.pts_time) }));
    const wrote = await page.evaluate(async ({ video, audio, setup }) => { const blob = mp4Of({ wide: 1080, high: 1920, rate: 30, video: { codec: 'avc1.640028', setup: Uint8Array.from(setup), colours: [1, 1, 1, false], samples: video.map((one, at) => ({ bytes: Uint8Array.from(one.bytes), key: one.key, long: 512, later: Math.round(one.at * 30) * 512 - at * 512 })) }, audio: { codec: 'mp4a.40.2', rate: 48000, samples: audio.map((one) => ({ bytes: Uint8Array.from(one.bytes), long: 1024 })) } }); return [...new Uint8Array(await blob.arrayBuffer())]; }, { video: cut('video'), audio: cut('audio'), setup: [...setup] });
    fs.writeFileSync(out, Buffer.from(wrote)); const read = spawnSync('ffmpeg', ['-v', 'error', '-i', out, '-f', 'null', '-'], { encoding: 'utf8' }), kinds = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-count_frames', '-of', 'json', out], { encoding: 'utf8' })).streams;
    say(!read.stderr.trim() && kinds[0].codec_name === 'h264' && Number(kinds[0].nb_read_frames) === 60 && kinds[1].codec_name === 'aac', 'H.264 with AAC reads without a fault', [read.stderr, kinds.map((one) => [one.codec_name, one.nb_read_frames])]);
  }
  say(!errors.length, 'no errors', errors); await browser.close(); if (!SHOTS) fs.rmSync(dir, { recursive: true, force: true });
  process.exit(fails ? 1 : 0);
})();

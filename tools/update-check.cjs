// Updates, for real: an older version (origin/main, or a git ref as the argument) and this copy as two later ones, served over
// https to Chrome with its real service worker. Run it after any change to sw.js, seal.cjs or how a page takes a new version.
// Use: node tools/update-check.cjs [ref]      (needs playwright, git and openssl; about two minutes, or PART=1/3, 2/3 and 3/3 beside each other)
const { chromium } = require('playwright');
const { execFileSync, execSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const http2 = require('http2');
const os = require('os');
const path = require('path');
const { fastWorker } = require('./lanes.cjs');
const zlib = require('zlib');

const repo = path.join(__dirname, '..');
const ref = process.argv[2] || 'origin/main';
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'exodia-updates-'));
const at = (...parts) => path.join(work, ...parts);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// Four versions: old (as released), one, two, three (this copy, each with a few files changed). Files say which they are.
fs.mkdirSync(at('old'));
execSync(`git -C "${repo}" archive ${ref} public | tar x -C "${at('old')}" --strip 1`);
const first = Number(/exodia-v(\d+)/.exec(fs.readFileSync(at('old/sw.js'), 'utf8'))[1]) + 1;
['one', 'two', 'three'].forEach((name, index) => {
  fs.cpSync(path.join(repo, 'public'), at(name), { recursive: true });
  fs.writeFileSync(at(name, 'sw.js'), fs.readFileSync(at(name, 'sw.js'), 'utf8').replace(/^const CACHE = .*$/m, `const CACHE = 'exodia-v${first + index}';`));
});
/* two and three have another brain than one, under the same name */
for (const name of ['two', 'three']) fs.appendFileSync(at(name, 'models/brain-dust.bin'), 'another brain');
/* what each version says is new */
for (const name of ['one', 'two', 'three']) fs.writeFileSync(at(name, 'changes.json'), JSON.stringify({ ...JSON.parse(fs.readFileSync(at(name, 'changes.json'), 'utf8')), ...Object.fromEntries(['one', 'two', 'three'].map((one, index) => [first + index, [`New in ${one}`]])) }));
for (const name of ['old', 'one', 'two', 'three']) {
  for (const file of ['js/01-core.js', 'js/20-gestures.js', 'body3d.js']) fs.writeFileSync(at(name, file), `/*${name}*/(self.fromSet ||= []).push('${name}');\n${fs.readFileSync(at(name, file), 'utf8')}`);
  fs.rmSync(at(name, 'files.json'), { force: true });
  if (name !== 'old' || fs.existsSync(path.join(repo, 'tools/seal.cjs')) && /files\.json/.test(fs.readFileSync(at('old/sw.js'), 'utf8'))) execFileSync('node', [path.join(__dirname, 'seal.cjs'), at(name)]);
}

// The server: any version, any speed, or no network at all.
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', at('key.pem'), '-out', at('cert.pem'), '-days', '2', '-subj', '/CN=exodia.test'], { stdio: 'ignore' });
const net = { version: 'old', wait: 0, kbps: 0, off: false, free: 0, sent: [], fast: '', cookie: true }; /* fast: what Marcus's devices get (lanes.cjs); cookie: do they still say so */
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = http2.createSecureServer({ key: fs.readFileSync(at('key.pem')), cert: fs.readFileSync(at('cert.pem')), allowHTTP1: true }, (request, response) => {
  if (net.off) return response.stream?.destroy();
  const name = decodeURIComponent(request.url.split('?')[0]);
  let status = 200, body, headers = { 'content-type': 'application/json', ...(net.fast ? { 'set-cookie': 'exodia_lane=fast; Path=/; Max-Age=34560000; Secure; HttpOnly; SameSite=Lax' } : {}) };
  if (name.startsWith('/api/')) body = Buffer.from(name === '/api/sync' ? '{"admin":false,"cursor":1,"sessions":[],"meta":null}' : '{}');
  else {
    /* as src/worker.js and the deploy do it: another /sw.js for his devices, and the newest version's files under /fast */
    const his = net.fast && /exodia_lane=fast/.test(request.headers.cookie || '') && net.cookie, lane = name.startsWith('/fast/'), own = lane ? name.slice(5) : name;
    if (his && name === '/sw.js') { response.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'private, no-cache' }); response.end(fastWorker(fs.readFileSync(at(net.fast, 'sw.js'), 'utf8'))); return; }
    const file = at(lane ? net.fast || 'none' : net.version, own === '/' ? 'index.html' : own);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); response.end(); return; }
    const raw = fs.readFileSync(file), etag = `"${crypto.createHash('md5').update(raw).digest('hex')}"`;
    headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'public, max-age=0, must-revalidate', etag };
    if (request.headers['if-none-match'] === etag) { status = 304; body = Buffer.alloc(0); } else if (/\.(js|css|html|json)$/.test(file)) { body = zlib.gzipSync(raw); headers['content-encoding'] = 'gzip'; } else body = raw;
    if (status === 200) net.sent.push(name);
  }
  net.free = Math.max(net.free, Date.now() + net.wait) + (net.kbps ? body.length * 8 / net.kbps : 0);
  setTimeout(() => { try { response.writeHead(status, headers); response.end(body); } catch { /* the app closed */ } }, net.free - Date.now());
});

const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/proxy/i.test(key)));
let context, page, address;
const open = async (stay) => {
  net.free = 0;
  context = await chromium.launchPersistentContext(at('phone'), { env, headless: true, viewport: { width: 393, height: 852 }, hasTouch: true, args: ['--ignore-certificate-errors', '--no-proxy-server', '--host-resolver-rules=MAP exodia.test 127.0.0.1'] });
  await context.addInitScript(() => { try { localStorage['exodia.v1'] ||= JSON.stringify({ version: 1, deviceId: 'update-check', name: 'Tester', started: true, bests: {}, body: { kg: 90, sex: 'male' }, sessions: [] }); } catch { /* about:blank */ } });
  page = context.pages()[0] || await context.newPage();
  await page.goto(address, { waitUntil: 'commit' });
  await sleep(stay);
};
const shut = () => context.close();
const seen = () => seenNow().catch(() => sleep(1500).then(seenNow)); /* it can be loading the new one just then */
const seenNow = () => page.evaluate(() => ({ from: [...new Set(self.fromSet || [])].join('+'), started: Boolean(window.__exodiaBooted), ready: Boolean(view.updateReady) }));
const look = () => page.evaluate(() => navigator.serviceWorker.getRegistration().then((registration) => registration.update()).then(() => 1));
const late = (file) => page.evaluate((name) => fetch(name).then((response) => response.text()).then((text) => /^\/\*(\w+)\*\//.exec(text)?.[1]), file);
const inUse = () => page.evaluate(() => { view.listening = true; }); /* never reloads by itself */
const touched = () => page.evaluate(() => document.dispatchEvent(new Event('pointerdown'))); /* in use: then it never comes by itself in sight */
const start = async (version) => { net.version = version; await open(2500); await shut(); await open(1500); };

const checks = {
  'An open page keeps its own version\'s files, two versions later too, and the next opening is the newest': async () => {
    await start('old');
    await inUse();
    for (const version of ['one', 'two']) { net.version = version; await look(); await sleep(2000); }
    const own = await late('/body3d.js'), was = await seen();
    await shut(); await open(1500);
    return [own === 'old' && was.from === 'old' && was.ready && (await seen()).from === 'two', own, was, await seen()];
  },
  'Only what changed is downloaded': async () => {
    await start('one'); await shut();
    net.version = 'two'; net.sent.length = 0;
    await open(2000);
    const sent = [...new Set(net.sent)]; /* opened by itself on the new one: it looks at sw.js once more */
    return [(await seen()).from === 'two' && sent.length <= 7, sent];
  },
  'A visit of 0.7 s is enough for the next opening to be new': async () => {
    await start('one'); await shut();
    Object.assign(net, { version: 'two', wait: 60, kbps: 20000 });
    await open(700); await shut(); await open(1500);
    return [(await seen()).from === 'two', await seen()];
  },
  'Slow network, closed again and again: carries on where it was, never a mix, and opens offline halfway': async () => {
    await start('one'); await shut();
    Object.assign(net, { version: 'two', wait: 300, kbps: 300 });
    await open(1500); await shut();
    net.off = true; await open(1500);
    const offline = await seen(); await shut();
    net.off = false;
    const steps = [];
    for (let visit = 0; visit < 8 && steps.at(-1) !== 'two'; visit += 1) { await open(5000); steps.push((await seen()).from); await shut(); }
    await open(1000);
    return [offline.from === 'one' && offline.started && steps.at(-1) === 'two' && steps.every((from) => ['one', 'two'].includes(from)), offline, steps];
  },
  'A server halfway between two versions gives nothing': async () => {
    await start('one'); await shut();
    fs.cpSync(at('two'), at('mixed'), { recursive: true });
    fs.copyFileSync(at('one/js/01-core.js'), at('mixed/js/01-core.js'));
    net.version = 'mixed'; await open(1500); await shut(); await open(1500);
    const mixed = await seen(); await shut();
    net.version = 'two'; await open(1500); await shut(); await open(1000);
    return [mixed.from === 'one' && !mixed.ready && (await seen()).from === 'two', mixed, await seen()];
  },
  'Leaving the app loads the new version, also on the first day; using it never does': async () => {
    net.version = 'one'; await open(2500); await touched();
    net.version = 'two'; await look(); await sleep(6000);
    const looking = await seen();
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }).catch(() => {});
    await sleep(2000);
    return [looking.from === 'one' && looking.ready && (await seen()).from === 'two', looking, await seen()];
  },
  /* Marcus, 2 Jan: "why do I have to always tap update … it gotta update itself" */
  'Just opened and untouched, a phone takes the new version by itself, once, with nothing forced on the screen': async () => {
    await start('one'); await shut();
    net.version = 'two'; await open(3500); const first = await seen(), card = await page.evaluate(() => Boolean(view.changeLog || document.querySelector('.newsLog')));
    net.version = 'three'; await look(); await sleep(2500); const again = await seen();
    return [first.from === 'two' && !first.ready && !card && again.from === 'two' && again.ready, first, card, again];
  },
  'Opened, it waits as soon as you touch, type, record, edit a day, have words in the box or play the brief; on a computer always': async () => {
    const saw = [];
    for (const busy of ["document.dispatchEvent(new Event('pointerdown'))", "document.querySelector('#draft').focus()", "recording = {}", "view.editDay = todayIso()", "view.draft = 'bench 100x5'", "brief = {}", "view.pending = [{}]", "view.moment = {}", "Object.defineProperty(navigator, 'maxTouchPoints', { value: 0 })"]) {
      await start('one'); await shut(); net.off = true; await open(1200); net.off = false;
      await page.evaluate(`setInterval(() => { cameAt = Math.max(cameAt, Date.now() - 1000); }, 100)`); /* its eight seconds last as long as the test */
      await page.evaluate(busy.startsWith('document.disp') ? `cameAt = Date.now() - 50; momentTouch = Date.now() + 60000` : busy); net.version = 'two'; await look(); await sleep(1800); saw.push(await page.evaluate(() => [...new Set(self.fromSet)].join() + Boolean(view.updateReady)));
      await shut(); fs.rmSync(at('phone'), { recursive: true, force: true });
    }
    await open(500);
    return [saw.every((one) => one === 'onetrue'), saw];
  },
  'Back after five minutes it comes by itself, same page, same place, words kept; after one minute it waits': async () => {
    await start('one'); await page.evaluate(() => { location.hash = '#/trends'; }); await sleep(900);
    const away = (ms) => page.evaluate((gone) => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); goneSince = Date.now() - gone; momentTouch = 0; document.dispatchEvent(new Event('visibilitychange')); }, ms);
    await page.evaluate(() => scrollPage(300)); await sleep(200); const was = await page.evaluate(() => scroller().scrollTop);
    net.version = 'two'; await away(60000); await sleep(2500); const short = await seen();
    await away(301000).catch(() => {}); await sleep(2500); const now = await page.evaluate(() => [location.hash, scroller().scrollTop]);
    return [short.from === 'one' && short.ready && (await seen()).from === 'two' && was > 100 && now[0] === '#/trends' && Math.abs(now[1] - was) < 2, short, await seen(), was, now];
  },
  /* Marcus, 28 Dec: "fix the problem where the whole thing reloads" */
  'On a computer a window over the app for a moment reloads nothing; away for ten minutes does': async () => {
    await start('one'); await page.evaluate(() => Object.defineProperty(navigator, 'maxTouchPoints', { value: 0, configurable: true }));
    net.version = 'two'; await look(); await sleep(3000);
    const away = (hidden) => page.evaluate((gone) => { Object.defineProperty(document, 'hidden', { value: gone, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event(gone ? 'blur' : 'focus')); }, hidden).catch(() => {});
    const saw = []; for (let i = 0; i < 2; i += 1) { await away(true); await sleep(5000); await away(false); await sleep(500); const now = await seen(); saw.push(now.from, now.ready); }
    await away(true); await page.evaluate(() => { const real = Date.now; Date.now = () => real() + 660000; }); await sleep(6500); saw.push((await seen()).from);
    return [saw.join() === 'one,true,one,true,two', saw];
  },
  'Tapping Exodia 2.0 takes a newer version that is ready, also while the box writes, and the pill itself says Update without a redraw': async () => {
    const saw = [];
    for (const writes of [false, true]) {
      await start('one'); await inUse(); await touched();
      await page.evaluate((says) => { view.listening = false; render(); if (says) modelSays(); Object.defineProperty(document, 'hasFocus', { value: () => true, configurable: true }); }, writes);
      net.version = 'two'; await look(); await sleep(2500);
      /* the pill itself says it, nothing beside it (Marcus, 26 Dec) */ const word = await page.evaluate(() => { const pill = document.querySelector('.dock .modelTag.ready'), beside = document.querySelectorAll('.dock .promptBar [data-action="update-now"]').length; return beside ? 'beside' : pill?.dataset.word || 'nothing'; }), before = (await seen()).from;
      await page.click('.dock .modelTag'); await sleep(2500);
      saw.push([before, word, (await seen()).from, await page.evaluate(() => Boolean(typewriter.own))].join(' '));
      await shut(); fs.rmSync(at('phone'), { recursive: true, force: true });
    }
    await open(500);
    return [saw.every((one) => one === 'one Update two true'), saw];
  },
  'Tapping Exodia 2.0 fetches a version the phone has not seen yet; already the newest, nothing reloads': async () => {
    await start('one');
    await page.evaluate(() => { window.__same = true; });
    await page.click('.dock .modelTag'); await sleep(1500);
    const same = await page.evaluate(() => Boolean(window.__same));
    await page.click('.dock .modelTag'); net.version = 'two';
    await page.click('.dock .modelTag'); await sleep(3500);
    return [same && (await seen()).from === 'two', same, await seen()];
  },
  'Every tap on Exodia 2.0 looks, and says so all the way, through a redraw': async () => {
    await start('one');
    await page.evaluate(() => { Object.defineProperty(document, 'hasFocus', { value: () => true, configurable: true }); render(); });
    const word = () => page.evaluate(() => document.querySelector('.dock .modelTag').dataset.word || `v${view.appVersion}`), tap = () => page.click('.dock .modelTag'), until = async (want) => { for (let i = 0; i < 300; i += 1) { if (await word().catch(() => '') === want) return want; await sleep(40); } return `never ${want}`; };
    const said = [];
    await tap(); said.push(await word(), await until('Newest'), /^v\d+$/.test(await until(`v${first}`)));
    net.off = true; await tap(); said.push(await until('Try again')); await until(`v${first}`); net.off = false;
    Object.assign(net, { version: 'two', wait: 150, kbps: 3000 });
    await tap(); said.push(await until('Updating…'));
    /* one word at a time in the pill, on the light page, the dark page and in the dark brain (26 Dec: the name showed through in the dark) */
    said.push(await page.evaluate(() => ['', 'night', 'brainDark'].map((page) => { const root = document.documentElement, was = root.className, pill = document.querySelector('.dock .modelTag'); if (page) root.classList.add('brainOn', page); const clear = (part, pseudo) => /, 0\)$/.test(getComputedStyle(part, pseudo).webkitTextFillColor), one = clear(pill) && !clear(pill, '::after'); root.className = was; return one; }).join('+')));
    await page.evaluate(() => render()); said.push(await word(), await until('Updated'), (await seen()).from, await until(`v${first + 1}`));
    return [said.join() === ['Checking…', 'Newest', true, 'Try again', 'Updating…', 'true+true+true', 'Updating…', 'Updated', 'two', `v${first + 1}`].join(), said];
  },
  /* Marcus, 26 Dec: "I don't no longer want bottom front box to expand when clicking Exodia 2.0": the words come where the examples are typed. */
  'The box never grows from a tap on Exodia 2.0: it writes what it is, whole, in the examples\' line, also in the brain, and the examples come back': async () => {
    const saw = [], words = 'version/100,000× faster than 1.0/Half your notes log at once,/on your phone; the AI reads the rest';
    await start('one');
    for (const [width, inBrain, still] of [[393], [375], [360, false, true], [393, true], [1440]]) {
      await page.setViewportSize({ width, height: 852 }); await page.emulateMedia({ reducedMotion: still ? 'reduce' : 'no-preference' });
      await page.evaluate((on) => { document.documentElement.classList.toggle('inBrain', Boolean(on)); render(); }, inBrain); await sleep(700);
      /* the pill gives way a little under the finger, as every button: its size without that */
      const box = () => page.evaluate(() => window.__box = () => ['.prompt', '.modelTag', '.promptButtons'].map((sel) => { const part = document.querySelector(`.dock ${sel}`), { left, top } = part.getBoundingClientRect(); return [...(sel === '.modelTag' ? [part.offsetHeight] : [left, top].map(Math.round)), ...(sel === '.modelTag' ? [] : [part.offsetWidth, part.offsetHeight])].join(); }).join(' ')).then(() => page.evaluate(() => window.__box()));
      const before = await box();
      await page.click('.dock .modelTag');
      const boxes = [before]; for (let i = 0; i < 12; i += 1) { boxes.push(await box()); await sleep(60); } /* Checking…, Newest */
      /* what he looks for is there: the time, in the pill, whole, and no button under it (Marcus, 28 Dec) */
      const told = await page.evaluate(() => { const pill = document.querySelector('.dock .modelTag'), says = pill.dataset.says || '', probe = document.createElement('button'); probe.className = 'modelTag pillProbe'; probe.textContent = says; document.querySelector('.dock .destSlot').append(probe); const fits = probe.getBoundingClientRect().width <= pill.offsetWidth + 1; probe.remove(); return /\d\d:\d\d/.test(says) && fits && pill.getBoundingClientRect().right < document.querySelector('.dock .promptButtons').getBoundingClientRect().left; });
      /* its clock turned by hand, a redraw in between */
      const run = await page.evaluate(() => { const boxes = [], lines = []; let cut = false; for (let i = 0; typewriter.own && i < 400; i += 1) { if (i === 9) render(); const hint = document.querySelector('.dock .hint'); boxes.push(window.__box()); if (hint.textContent) lines.push(hint.textContent); cut ||= hint.scrollWidth > hint.clientWidth + 1 || (Boolean(hint.textContent) && !parseFloat(getComputedStyle(hint).fontSize)) || Boolean(document.querySelector('.dock .newsLog')); tickTypewriter(); } return { boxes, lines, cut, after: Boolean(typewriter.own) || document.querySelector('.dock .hint').classList.contains('says') }; });
      const whole = [...new Set(run.lines)].filter((one, index, all) => !all.some((two) => two !== one && two.startsWith(one))).map((one) => one.replace(/^v\d+ · .+/, 'version'));
      const all = [...new Set([...boxes, ...run.boxes])];
      saw.push([width, inBrain ? 'brain' : '', all.length === 1 ? 'still' : all.join(' > '), told, run.cut, run.after, whole.join('/')].join(' '));
      await sleep(6500);
    }
    return [saw.join('|') === [`393  still true false false ${words}`, `375  still true false false ${words}`, `360  still true false false ${words}`, `393 brain still true false false ${words}`, `1440  still true false false ${words}`].join('|'), saw];
  },
  'A version that took over while the phone slept, unheard by the page, still comes with a tap': async () => {
    await start('one'); await inUse();
    net.version = 'two'; await look(); await sleep(2500);
    await page.evaluate(() => { view.updateReady = false; view.listening = false; Object.defineProperty(document, 'hasFocus', { value: () => true, configurable: true }); render(); });
    await page.click('.dock .modelTag'); await sleep(2500);
    return [(await seen()).from === 'two', await seen()];
  },
  'Coming in, the version beside the pill shows when it shipped for a few seconds, also after another app, and nothing moves': async () => {
    await start('one');
    const spot = () => page.evaluate(() => { const ver = document.querySelector('.dock .modelVer'), box = (sel) => { const { left, top, width } = document.querySelector(sel).getBoundingClientRect(); return [left, top, width].map(Math.round).join(); }; return { said: ver.innerText, time: ver.innerText, lit: Number(Number(getComputedStyle(ver).opacity).toFixed(2)), at: [box('.dock .modelTag'), box('.dock .modelVer'), box('.dock .promptButtons')].join(' ') }; });
    const away = (hidden) => page.evaluate((gone) => { Object.defineProperty(document, 'hidden', { value: gone, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, hidden);
    const came = await spot(); await page.evaluate(() => render()); const redrawn = await spot();
    await sleep(6000); const later = await spot();
    await away(true); await sleep(100); await away(false); await sleep(900); const back = await spot();
    const today = await page.evaluate(() => { const was = view.appBuilt; view.appBuilt = `${todayIso()}T07:05`; const now = shippedAt(); view.appBuilt = '2025-03-09T07:05'; const old = shippedAt(); view.appBuilt = was; return [now, old]; });
    return [came.lit === 1 && redrawn.lit === 1 && later.lit === 0.65 && back.lit === 1 && Boolean(came.time) && new Set([came, redrawn, later, back].map((one) => one.at + one.said)).size === 1 && today.map(String).join(' ') === '07:05 9 Mar,07:05', came, redrawn, later, back, today];
  },
  /* Marcus, 26 Dec: "when I click update, I should be able to see the change log with that orange glow. I asked for it before and it gets deleted." */
  'What\'s new stands over the box after a tap that updates, glowing, with only what is new, also when the version came by itself; read, it stays away': async () => {
    const log = () => page.evaluate(() => { const card = document.querySelector('.dock .newsLog'); return !card?.checkVisibility() ? 'none' : [[...card.querySelectorAll('.newsItem')].map((one) => one.innerText).join('/'), getComputedStyle(card, '::before').animationName === 'newsFlash' && getComputedStyle(card).backgroundColor === getComputedStyle(document.querySelector('.send, .micBtn, .roundBtn:last-child')).backgroundColor].join(' '); });
    const comes = async () => { for (let i = 0; i < 60; i += 1) { const now = await log().catch(() => 'none'); if (now !== 'none') return now; await sleep(100); } return 'none'; };
    const sight = () => page.evaluate(() => { Object.defineProperty(document, 'hasFocus', { value: () => true, configurable: true }); });
    await start('one'); await sight();
    const saw = [await log()];
    net.version = 'two'; await page.click('.dock .modelTag'); await sleep(2500); saw.push((await seen()).from, await comes());
    await page.mouse.click(200, 90); await sleep(400); saw.push(await log()); /* read */ await sleep(6500); /* the pill is its name again: while it is wide with the time a tap opens the card on purpose (news-check.cjs) */
    await page.click('.dock .modelTag'); await sleep(1500); saw.push(await log());
    net.version = 'three'; await sight(); await look(); await sleep(2500); await shut(); await open(1500); await sight(); saw.push((await seen()).from, await log()); /* by itself: nothing in sight */
    await page.click('.dock .modelTag'); saw.push(await comes());
    await page.click('.newsLog [data-action="news-go"]'); await sleep(900);
    saw.push(await page.evaluate(() => [view.route, document.querySelector('.whatsNewGlow').classList.contains('flash'), Boolean(document.querySelector('.newsLog'))].join(' ')));
    return [saw.join() === ['none', 'two', `v${first + 1} New in two true`, 'none', 'none', 'three', 'none', `v${first + 2} New in three true`, 'you true false'].join(), saw];
  },
  /* Marcus, 27 Dec: "I'm sick and tired of having my to-dos in both the left side of the brain and the right side": the first brain a phone saved was kept for good. */
  'A changed 3D model comes with its version by itself, over an old one the phone saved, with no picture or film of the old one; an unchanged one is not fetched again': async () => {
    const MODEL = '/models/brain-dust.bin', print = (name) => crypto.createHash('sha256').update(fs.readFileSync(at(name, MODEL))).digest('hex');
    const has = () => page.evaluate(async (path) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await (await fetch(path)).arrayBuffer()))].map((byte) => byte.toString(16).padStart(2, '0')).join(''), MODEL).then((sum) => ['one', 'two'].find((name) => print(name) === sum) || 'an old one');
    const film = () => page.evaluate(async () => { for (const url of ['/still/light', '/film/light']) await (await caches.open(STILLS)).put(url, new Response('drawn')); });
    const drawn = () => page.evaluate(async () => { const cache = await caches.open(STILLS); return [await cache.match('/still/light'), await cache.match('/film/light')].filter(Boolean).length; });
    await start('old');
    await page.evaluate(async (path) => { await (await caches.open('exodia-3d-1')).put(path, new Response('the brain of 23 Dec')); }, MODEL); await film();
    await page.evaluate(async () => (await caches.open(STILLS)).delete('/still/models')); /* a version from before v881 never noted which models its pictures were made of; what is released now does */
    net.version = 'one'; await look(); await sleep(2500); await shut();
    net.off = true; await open(1500); const saw = [await has(), await drawn()]; net.off = false; /* there before it opens, also offline */
    await inUse(); await film(); net.version = 'two'; net.sent.length = 0; await look(); await sleep(2500);
    saw.push(await has(), net.sent.filter((name) => name.startsWith('/models/')).join()); /* the open page keeps its own */
    await shut(); await open(1500); saw.push(await has(), await drawn());
    await film(); net.version = 'three'; net.sent.length = 0; await look(); await sleep(2500); await shut(); await open(2500);
    saw.push((await seen()).from, await has(), await drawn(), net.sent.filter((name) => name.startsWith('/models/')).length, /* and what no page needs any more goes, a minute later */ await page.evaluate(async (path) => {
      const pages = await caches.open('exodia-pages'); for (const one of await pages.keys()) await pages.put(one, new Response(JSON.stringify({ ...await (await pages.match(one)).json(), at: 0 })));
      navigator.serviceWorker.controller.postMessage('version'); await new Promise((done) => setTimeout(done, 800));
      return (await (await caches.open('exodia-3d-1')).keys()).filter((one) => new URL(one.url).pathname === path).length; }, MODEL));
    return [saw.join() === ['one', 0, 'one', MODEL, 'two', 0, 'three', 'two', 2, 0, 1].join(), saw];
  },
  /* Marcus, 28 Dec: a version reaches him in minutes, everyone else the last one that passed all its checks. */
  'The fast lane: his device takes the newest while the address itself has everyone\'s, whole, with its own files and fonts, offline too; back at the same number nothing is lost; a lost cookie never brings the older one': async () => {
    await start('one'); Object.assign(net, { fast: 'two', sent: [] });
    await page.evaluate(() => fetch('/api/sync', { method: 'POST', body: '{}' })); await look(); await sleep(2500); await shut(); await open(1500);
    const saw = [(await seen()).from, await late('/body3d.js'), await page.evaluate(() => [!/fast/.test(location.pathname), [...document.fonts].length > 0, performance.getEntriesByType('resource').some((one) => /\/fast\//.test(one.name) || /^\/fast/.test(new URL(one.name).pathname))].join(' '))];
    await shut(); net.off = true; await open(1500); saw.push((await seen()).from); net.off = false; await shut();
    net.cookie = false; await open(2500); await look().catch(() => {}); await sleep(1500); await shut(); await open(1500); saw.push((await seen()).from);
    net.cookie = true; net.version = 'two'; await look(); await sleep(1500); await shut(); await open(1500); saw.push((await seen()).from);
    net.fast = 'three'; await look(); await sleep(2500); await shut(); await open(1500); saw.push((await seen()).from, await late('/places.txt').then(() => 'there'));
    return [saw.join() === 'two,two,true true false,two,two,two,three,there', saw];
  },
  'The fast lane never touches anyone else': async () => {
    await start('one'); net.fast = 'two'; net.cookie = false; await look(); await sleep(2000); await shut(); await open(1500);
    return [(await seen()).from === 'one', await seen()];
  },
  'Saved copies thrown away come back whole, for offline': async () => {
    await start('one');
    await page.evaluate(async () => { for (const name of await caches.keys()) await caches.delete(name); });
    await shut(); await open(2500); await shut();
    net.off = true; await open(1500);
    return [(await seen()).from === 'one' && (await seen()).started, await seen()];
  }
};
const [part, parts] = (process.env.PART || '1/1').split('/').map(Number);
(async () => {
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  address = `https://exodia.test:${server.address().port}/`;
  let failed = 0;
  for (const [what, check] of Object.entries(checks).filter((_, index) => index % parts === part - 1)) {
    fs.rmSync(at('phone'), { recursive: true, force: true });
    Object.assign(net, { wait: 0, kbps: 0, off: false, free: 0, fast: '', cookie: true });
    const [ok, ...saw] = await check().catch((error) => [false, error.message]);
    if (!ok) failed += 1;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : ` (saw: ${JSON.stringify(saw).slice(0, 1500)})`}`);
    await shut().catch(() => {});
  }
  fs.rmSync(work, { recursive: true, force: true });
  process.exit(failed ? 1 : 0);
})();

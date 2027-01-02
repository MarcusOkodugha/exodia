// Routes (56-routes.js): private things. On the real worker with a database in memory: the address takes a route only while it is on and
// never the same one twice, friends get nothing within 500 m of where it began or ended and only with Workouts shared. And in the page: a
// hike lands once on its day with its distance, what you typed stays, a tap opens it on the map.
// Use: sh tools/with-server.sh node tools/route-check.cjs       SHOTS=<folder> keeps pictures, TILES=<folder> gives the streets
const { chromium } = require('playwright'), { DatabaseSync } = require('node:sqlite'), fs = require('fs'), path = require('path'), os = require('os');
const ok = (name, good, more = '') => { console.log(`${good ? 'ok  ' : 'FAIL'} ${name} ${good ? '' : more}`); if (!good) process.exitCode = 1; };
const { SHOTS, TILES, BASE } = process.env, NOW = Date.now(), DAY = 86400000, iso = (at) => new Date(at).toISOString().slice(0, 10);
const began = Date.parse(`${iso(NOW - DAY)}T09:00:00Z`), when = iso(began);
const metres = ([a, b], [c, d]) => Math.hypot((b - d) * Math.cos(a * Math.PI / 180) * 111320, (a - c) * 111320);
/* a loop in a forest: made up, or the made-up hike the pictures use */
const WAY = process.env.WAY ? JSON.parse(fs.readFileSync(process.env.WAY, 'utf8')) : Array.from({ length: 240 }, (unused, i) => { const a = i / 239 * 2 * Math.PI; return [59.28 + 0.009 * Math.sin(a) + 0.0008 * Math.sin(a * 7), 18.17 + 0.018 * Math.cos(a)]; });
const gpx = (type = 'hiking', from = began) => { let at = from; const points = WAY.map((one, i) => { if (i) at += Math.max(1, metres(WAY[i - 1], one) / 1.31) * 1000; return `<trkpt lat="${one[0]}" lon="${one[1]}"><ele>${(40 + 20 * Math.sin(i / 20)).toFixed(1)}</ele><time>${new Date(at).toISOString()}</time></trkpt>`; }); return `<?xml version="1.0"?><gpx version="1.1"><trk><name>Hike</name><type>${type}</type><trkseg>${points.join('\n')}</trkseg></trk></gpx>`; };
(async () => {
  const db = new DatabaseSync(':memory:'), folder = path.join(__dirname, '../migrations');
  for (const file of fs.readdirSync(folder).sort()) if (file.endsWith('.sql')) db.exec(fs.readFileSync(path.join(folder, file), 'utf8'));
  const DB = { prepare: (sql) => { const one = (args) => { const run = (how) => { const ask = db.prepare(sql); return ask[how](...(/\?\d/.test(sql) ? [Object.fromEntries(args.map((value, i) => [`?${i + 1}`, value]))] : args)); }; return { bind: (...next) => one(next), first: async () => run('get') ?? null, all: async () => ({ results: run('all') }), run: async () => { run('run'); return {}; } }; }; return one([]); }, batch: async (list) => { const out = []; for (const each of list) out.push(await each.all()); return out; } };
  const files = new Map(), AURA = { get: async (key) => files.get(key) || null, put: async (key, value) => { files.set(key, value); }, delete: async (key) => { files.delete(key); } };
  const copy = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'route-')), 'worker.mjs');
  fs.writeFileSync(copy, fs.readFileSync(path.join(__dirname, '../src/worker.js'), 'utf8').replace(/^import Anthropic .*$/m, 'const Anthropic = class {};'));
  const worker = (await import(copy)).default, me = 'a'.repeat(32), friend = 'b'.repeat(32), env = { DB, AURA, ADMIN_PROFILE: me };
  const put = (key, name) => db.prepare('INSERT INTO profiles (id, meta, created) VALUES (?, ?, 1)').run(key, JSON.stringify({ name })); put(me, 'Alex'); put(friend, 'Romi');
  db.prepare("INSERT OR REPLACE INTO features (name, launched_at) VALUES ('friends', 1)").run();
  const fetched = (url, more = {}) => worker.fetch(new Request(new URL(url, 'https://x.test'), more), env, { waitUntil: () => {} }), post = (key, route, body) => fetched(`/api/${route}`, { method: 'POST', headers: { 'x-exodia-key': key, 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(async (one) => ({ status: one.status, data: await one.json().catch(() => null) }));
  const bring = (address, file) => fetched(address, { method: 'POST', body: file }).then(async (one) => ({ status: one.status, data: await one.json() }));

  ok('server: another person without notes on all devices has no address', (await post(friend, 'routes', { action: 'open' })).status === 404);
  const first = (await post(me, 'routes', { action: 'open' })).data.address;
  ok('server: the address itself is not kept', !JSON.stringify(db.prepare('SELECT * FROM route_doors').all()).includes(first.split('/').pop()));
  ok('server: opened in a browser it says nothing', (await fetched(first)).status === 404);
  const { address } = (await post(me, 'routes', { action: 'open' })).data;
  ok('server: a new address switches the old one off', (await bring(first, gpx())).status === 404 && !files.size);

  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const open = async (wide, night, key = me, log = true) => {
    const context = await browser.newContext({ viewport: { width: wide, height: wide > 800 ? 900 : 852 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: wide < 800, isMobile: wide < 800, serviceWorkers: 'block', timezoneId: 'Europe/Stockholm', colorScheme: night ? 'dark' : 'light' }), page = await context.newPage();
    page.on('pageerror', (error) => ok(`no error in the page (${error.message})`, false));
    const session = { date: when, exercises: [], cardio: 90, cardioName: 'Hiking', cardioParts: [{ name: 'Hiking', minutes: 90, effort: 85 }] };
    await context.addInitScript(([saved, profile]) => { if (!localStorage.getItem('exodia.v1')) { localStorage.setItem('exodia.v1', saved); localStorage.setItem('exodia.sync', JSON.stringify({ profile, cursor: 0, stamps: {}, synced: {}, bases: {} })); } localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, [JSON.stringify({ version: 1, deviceId: 'x', name: key === me ? 'Alex' : 'Romi', started: true, bests: {}, log: [], body: { kg: 84, cm: 182, sex: 'male' }, sessions: log ? [session] : [] }), key]);
    await context.route((url) => !url.href.startsWith(BASE), (route) => route.abort());
    if (process.env.THREE_DIR) await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(`${process.env.THREE_DIR}/${route.request().url().split('three@0.170.0/')[1]}`) }));
    await context.route('**/api/**', async (route) => {
      const ask = route.request(), url = new URL(ask.url()), tile = url.pathname.match(/street\/(\d+)\/(\d+)\/(\d+)/);
      if (tile) { const file = `${TILES}/${tile[1]}-${tile[2]}-${tile[3]}`; return route.fulfill({ status: 200, contentType: 'application/x-protobuf', body: fs.existsSync(file) ? fs.readFileSync(file) : Buffer.alloc(0) }); }
      if (/letter/.test(url.pathname)) return route.fulfill({ status: 200, contentType: 'application/json', body: '{"letters":[]}' });
      const body = ask.postDataBuffer(), answer = await fetched(url.pathname + url.search, { method: ask.method(), headers: { 'x-exodia-key': ask.headers()['x-exodia-key'] || '', 'content-type': 'application/json' }, ...(body ? { body } : {}) });
      return route.fulfill({ status: answer.status, contentType: answer.headers.get('content-type') || 'application/json', body: Buffer.from(await answer.arrayBuffer()) });
    });
    await page.goto(`${BASE}/#/`); await page.waitForFunction("window.__exodiaBooted && !view.syncFailed && view.syncedAt", null, { timeout: 30000 });
    return page;
  };
  const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);
  const page = await open(393, true);
  await page.evaluate("location.hash = '#/you'"); await page.evaluate('routesRound(true)'); await page.waitForSelector('[data-route-do="switch"][aria-checked="true"]');
  await page.locator('[data-route-do="switch"]').tap(); await page.waitForSelector('[data-route-do="switch"][aria-checked="false"]'); await page.waitForTimeout(300);
  ok('Settings: switched off, the address is dead', (await bring(address, gpx())).status === 404 && !files.size);
  await page.locator('[data-route-do="switch"]').tap(); await page.waitForSelector('[data-route-do="copy"]');
  const now = await page.evaluate('kept(ROUTE_DOOR())'); await page.evaluate("document.querySelector('.routeSteps').scrollIntoView({ block: 'center' })"); await shot(page, 'settings');

  const came = await bring(now, gpx()); ok('server: a route comes in', came.status === 200 && files.size === 1, JSON.stringify(came));
  ok('server: the same one again is not kept twice', /already/.test((await bring(now, gpx())).data.says) && files.size === 1);
  ok('server: a file without a route is turned away', (await bring(now, '<gpx></gpx>')).status === 422);
  await page.evaluate("location.hash = '#/'"); await page.evaluate('routesRound(true)'); await page.waitForTimeout(500);
  const part = () => page.evaluate((day) => cardioParts(sessionFor(day)), when), long = WAY.slice(1).reduce((all, one, i) => all + metres(WAY[i], one), 0);
  const [hike, more] = await part();
  ok('the hike you typed gets its distance and keeps your time and effort', !more && Math.abs(hike.meters - long) < long * 0.03 && hike.minutes === 90 && hike.effort === 85, JSON.stringify([hike, more, long]));
  ok('the file is gone from the server', !files.size);
  await page.evaluate('routesKept().at = 0; routesRound(true)'); await page.waitForTimeout(300); ok('asked again it lands once', (await part()).length === 1 && await page.evaluate('routesKept().list.length') === 1);
  await shot(page, 'landed');
  await page.evaluate((day) => { clearToast(); view.open.add(day); render(); document.querySelector(`#session-${day}`).scrollIntoView({ block: 'center' }); }, when);
  await page.waitForSelector('route-map canvas'); await page.waitForTimeout(SHOTS ? 1500 : 200); await shot(page, 'day-dark');
  if (SHOTS) { await page.evaluate("document.documentElement.classList.contains('night') && darkSet(false)"); await page.waitForTimeout(900); await shot(page, 'day-light'); await page.evaluate('darkSet(true)'); }
  await page.evaluate('syncNow()'); await page.waitForTimeout(500);

  /* friends */
  const mine = (await post(me, 'friends', { action: 'list' })).data.me.handle; await post(friend, 'friends', { action: 'list' }); await post(friend, 'friends', { action: 'ask', handle: mine }); const { handle } = (await post(me, 'friends', { action: 'list' })).data.requests[0]; await post(me, 'friends', { action: 'accept', handle });
  await post(me, 'friends', { action: 'sharing', settings: { workouts: false } }); let seen = (await post(friend, 'friends', { action: 'list' })).data.friends[0];
  ok('server: without Workouts shared friends get no route', !seen.routes && !JSON.stringify(seen).includes('"line'), JSON.stringify(seen.routes));
  await post(me, 'friends', { action: 'sharing', settings: { workouts: true } }); seen = (await post(friend, 'friends', { action: 'list' })).data.friends[0];
  const lines = await page.evaluate((all) => all.map(lineRead), seen.routes?.[0]?.lines || []), apart = (point) => Math.min(metres([point.lat, point.lon], WAY[0]), metres([point.lat, point.lon], WAY.at(-1))), nearest = Math.min(...lines.flat().map(apart));
  ok('server: shared, friends get it without 500 m round its start and end', lines.flat().length > 10 && nearest >= 498, `${nearest}`);
  ok('server: and not when it began', !Object.keys(seen.routes?.[0] || {}).some((key) => !['date', 'kind', 'm', 'lines'].includes(key)), JSON.stringify(Object.keys(seen.routes?.[0] || {})));

  /* a clip from the workout stands among the pictures */
  await page.evaluate(async (day) => {
    const canvas = document.createElement('canvas'); canvas.width = 320; canvas.height = 240; const ink = canvas.getContext('2d'), rec = new MediaRecorder(canvas.captureStream(20), { mimeType: 'video/webm' }), bits = []; rec.ondataavailable = ({ data }) => bits.push(data); rec.start();
    for (let i = 0; i < 20; i += 1) { ink.fillStyle = i % 2 ? 'green' : 'teal'; ink.fillRect(0, 0, 320, 240); await new Promise((next) => setTimeout(next, 50)); }
    await new Promise((done) => { rec.onstop = done; rec.stop(); }); await filesTake([new File(bits, 'clip.webm', { type: 'video/webm' })], `day-${day}`);
  }, when);
  await page.waitForTimeout(400); ok('a video shows its picture and length on the day', await page.locator('.dayRoutes + .noteFiles .notePic img').count() === 1 && await page.locator('.clipLong').count() === 1); await shot(page, 'day-clip');

  /* on the map */
  const map = async (one, name) => { await one.locator('button.dayRoute').first().tap(); await one.waitForFunction('earth?.pick?.route && !veilBusy', null, { timeout: 30000 }); if (SHOTS) await one.waitForTimeout(6000); await shot(one, name); };
  await page.evaluate("document.querySelector('button.dayRoute').scrollIntoView({ block: 'center' })"); await map(page, 'map');
  ok('the map says how far, how long and how high', /7|5|6/.test(await page.locator('.tripWhen').innerText()) && /km · .* · \d+ m up/.test(await page.locator('.tripWhen').innerText()), await page.locator('.tripWhen').innerText());
  await page.locator('[data-route-do="gone"]').tap(); await page.waitForTimeout(400); const without = (await post(friend, 'friends', { action: 'list' })).data.friends[0].routes;
  ok('Delete route takes it away here and for friends', !without && await page.evaluate('routesKept().list.length') === 0 && !db.prepare('SELECT data FROM routes').get().data, JSON.stringify(without));
  ok('and it never comes back by itself', /already/.test((await bring(now, gpx())).data.says));
  await page.locator('[data-route-do="gone"]').tap(); await page.waitForTimeout(400); ok('Put back brings it back', await page.evaluate('routesKept().list.length') === 1);
  const other = await open(SHOTS ? 393 : 393, true, friend, false); await other.evaluate('loadSocial()'); await other.waitForTimeout(600); await other.evaluate((id) => { location.hash = `#/friend/${id}`; }, mine); await other.waitForSelector('route-map svg'); await other.evaluate("document.querySelector('route-map').scrollIntoView({ block: 'center' })"); if (SHOTS) await other.waitForTimeout(1500); await shot(other, 'friend');
  ok('a friend sees the route on your page', await other.locator('.dayRoute').count() === 1);
  if (SHOTS) { const wide = await open(1440, true); await wide.evaluate('routesRound(true)'); await wide.waitForTimeout(600); await wide.evaluate((day) => { view.open.add(day); render(); document.querySelector(`#session-${day}`).scrollIntoView({ block: 'center' }); }, when); await wide.waitForTimeout(2500); await shot(wide, 'wide'); }
  await browser.close();
})().catch((error) => { console.log('FAIL', error); process.exit(1); });

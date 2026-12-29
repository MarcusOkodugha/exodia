// Logging in with Google or an email and a code (public/js/53-login.js, `login` in src/worker.js), with the real worker on a database in
// memory, made-up people, and a made-up Google. What must hold: someone new logs in first; who has an account from before notices nothing, their name
// opens their log until they add a login; a log with a login opens by nothing else; a login added in Settings opens the same log on a new phone; someone new lands in a log of their own; nothing moves between the steps.
// Use: sh tools/with-server.sh node tools/login-check.cjs       SHOTS=<folder> keeps pictures, ENGINE=webkit Safari's engine
const playwright = require('playwright');
const { DatabaseSync } = require('node:sqlite');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const ok = (name, good, more = '') => { console.log(`${good ? 'ok  ' : 'FAIL'} ${name} ${good ? '' : more}`); if (!good) process.exitCode = 1; };
const SHOTS = process.env.SHOTS, root = path.join(__dirname, '../public');
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', json: 'application/json', woff2: 'font/woff2', webmanifest: 'application/manifest+json', webp: 'image/webp' };
const day = new Date().toLocaleDateString('sv-SE');
const ANNA = 'a'.repeat(32), BO = 'b'.repeat(32), CLEO = 'c'.repeat(32), BOSS = 'f'.repeat(32);

(async () => {
  const db = new DatabaseSync(':memory:');
  for (const file of fs.readdirSync(path.join(root, '../migrations')).sort()) if (file.endsWith('.sql')) db.exec(fs.readFileSync(path.join(root, '../migrations', file), 'utf8'));
  const statement = (sql) => { const one = (args) => { const run = (how) => db.prepare(sql)[how](...(/\?\d/.test(sql) ? [Object.fromEntries(args.map((value, index) => [`?${index + 1}`, value]))] : args)); return { bind: (...next) => one(next), first: async () => run('get') || null, all: async () => ({ results: run('all') }), run: async () => ({ meta: { changes: Number(run('run').changes) } }) }; }; return one([]); };
  const DB = { prepare: statement, batch: async (list) => { const out = []; for (const one of list) out.push(await one.all()); return out; } };
  const kv = new Map([['google-mail', JSON.stringify({ refresh: 'r', email: 'exodia@example.com' })]]);
  const AURA = { get: async (name, options) => { const value = kv.get(name) ?? null; return value && options?.type === 'json' ? JSON.parse(value) : value; }, put: async (name, value) => { kv.set(name, value); }, delete: async (name) => { kv.delete(name); } };
  const copy = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'login-')), 'worker.mjs');
  fs.writeFileSync(copy, fs.readFileSync(path.join(__dirname, '../src/worker.js'), 'utf8').replace(/^import Anthropic .*$/m, 'const Anthropic = class {};'));
  const worker = (await import(copy)).default;
  const ASSETS = { fetch: async (request) => { let name = decodeURIComponent(new URL(request.url).pathname); if (name === '/') name = '/index.html'; const file = path.join(root, name); return fs.existsSync(file) && fs.statSync(file).isFile() ? new Response(fs.readFileSync(file), { headers: { 'content-type': TYPES[name.split('.').pop()] || 'application/octet-stream' } }) : new Response('no', { status: 404 }); } };
  const env = { DB, AURA, ASSETS, ADMIN_PROFILE: BOSS, GOOGLE_CLIENT_ID: 'client', GOOGLE_CLIENT_SECRET: 'secret' };
  for (const [key, name] of [[ANNA, 'Anna Example'], [BO, 'Bo Example'], [CLEO, 'Cleo Example'], [BOSS, 'Boss Example']]) {
    db.prepare('INSERT INTO profiles (id, meta, created, seq, meta_seq, meta_updated) VALUES (?, ?, 1, 1, 1, 5)').run(key, JSON.stringify({ name, bests: {}, log: [], body: { kg: 80, sex: 'female', cm: 170 } }));
    db.prepare('INSERT INTO sessions (profile, date, data, updated, seq) VALUES (?, ?, ?, 1, 1)').run(key, day, JSON.stringify({ date: day, cardio: 0, exercises: [{ name: 'Squat', sets: [{ kg: '100', reps: '5' }] }] }));
  }
  const launch = (...names) => { db.prepare('DELETE FROM features').run(); for (const name of ['friends', 'body3d', 'notifications', 'cardio', ...names]) db.prepare('INSERT INTO features (name, launched_at) VALUES (?, 1)').run(name); };
  /* Google, made up: whoever is in `person` signs in; mails are kept instead of sent. */
  let person = null, mails = [], mailDown = false;
  const real = globalThis.fetch, b64 = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  globalThis.fetch = async (input, options) => {
    const url = String(input?.url || input);
    if (url === 'https://oauth2.googleapis.com/token') { const form = new URLSearchParams(options.body); return Response.json(form.get('grant_type') === 'refresh_token' ? { access_token: 't', expires_in: 3600 } : { refresh_token: 'r2', scope: 'openid email https://www.googleapis.com/auth/gmail.send', id_token: `x.${b64({ aud: 'client', iss: 'https://accounts.google.com', exp: Date.now() / 1000 + 600, email_verified: true, ...person })}.x` }); }
    if (url.startsWith('https://gmail.googleapis.com/')) { if (mailDown) return new Response('no', { status: 500 }); mails.push(Buffer.from(JSON.parse(options.body).raw, 'base64url').toString()); return Response.json({ id: '1' }); }
    if (/^https:/.test(url)) throw new Error(`the check has no internet: ${url}`);
    return real(input, options);
  };
  const lastCode = () => /Subject: (\d{6})/.exec(mails.at(-1) || '')?.[1] || '';
  const listener = http.createServer(async (request, response) => {
    const chunks = []; for await (const chunk of request) chunks.push(chunk);
    try {
      const answer = await worker.fetch(new Request(`http://${request.headers.host}${request.url}`, { method: request.method, headers: { ...request.headers, 'cf-connecting-ip': request.headers['x-test-ip'] || '1.1.1.1' }, ...(chunks.length ? { body: Buffer.concat(chunks) } : {}) }), env, { waitUntil: () => {} });
      response.writeHead(answer.status, Object.fromEntries(answer.headers)); response.end(Buffer.from(await answer.arrayBuffer()));
    } catch (error) { response.writeHead(500); response.end(String(error.message)); }
  });
  await new Promise((done) => listener.listen(0, 'localhost', done));
  const BASE = `http://localhost:${listener.address().port}`;
  const call = async (body, key = '', headers = {}) => { const answer = await real(`${BASE}/api/login`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': key, ...headers }, body: JSON.stringify(body) }); return { status: answer.status, ...(await answer.json()) }; };
  const nameOf = async (name, key = '') => (await real(`${BASE}/api/name`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': key }, body: JSON.stringify({ name }) })).json();
  const mailFor = async (email, link, key) => { const sent = await call({ action: 'email', email, link }, key); return { ...sent, code: lastCode() }; };

  /* ---- the server ---- */
  launch();
  await new Promise((done) => setTimeout(done, 50));
  ok('before the door: a name works as it does today', (await nameOf('anna example')).key === ANNA);
  launch('login'); await real(`${BASE}/api/features`, { method: 'POST', headers: { 'x-exodia-key': BOSS, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'login', launch: true }) });
  ok('login on: who has an account and no login is not affected, their name opens it', (await nameOf('anna example')).key === ANNA);
  const feature = (name, on) => real(`${BASE}/api/features`, { method: 'POST', headers: { 'x-exodia-key': BOSS, 'content-type': 'application/json' }, body: JSON.stringify({ name, launch: on }) });
  await feature('logindoor', true); const bare = await nameOf('bo example'); ok('names closed for everyone: no key', !bare.key && bare.taken && bare.bare, JSON.stringify(bare)); await feature('logindoor', false);
  ok('login on: the admin\'s name opens nothing, as before', (await nameOf('boss example')).key === undefined);
  const one = await mailFor('Anna@Example.com ', true, ANNA);
  ok('a code is sent, six digits, only the hash is kept', /^\d{6}$/.test(one.code) && !JSON.stringify(db.prepare('SELECT * FROM login_tickets').all()).includes(one.code), one.code);
  ok('the answer never holds the code', !JSON.stringify({ ...one, code: '' }).includes(one.code));
  const wrong = one.code === '111111' ? '222222' : '111111';
  ok('a wrong code opens nothing', (await call({ action: 'finish', ticket: one.ticket, code: wrong })).status === 400);
  const added = await call({ action: 'finish', ticket: one.ticket, code: one.code, link: true }, ANNA);
  ok('added to the log you are in', added.logins?.[0]?.email === 'anna@example.com', JSON.stringify(added));
  const closed = await nameOf('anna example');
  ok('a log with a login never opens by its name', !closed.key && closed.taken === true && !JSON.stringify(closed).includes(ANNA), JSON.stringify(closed));
  ok('your own name is still yours', (await nameOf('Anna Example', ANNA)).free === true);
  env.GOOGLE_CLIENT_ID = ''; ok('login no longer set up: nobody is locked out, names work', (await nameOf('anna example')).key === ANNA); env.GOOGLE_CLIENT_ID = 'client';
  const NEW = 'd'.repeat(32); db.prepare('INSERT INTO profiles (id, meta, created, seq, meta_seq, meta_updated) VALUES (?, ?, 1, 1, 1, 99)').run(NEW, JSON.stringify({ name: 'Bo Example' })); db.prepare("INSERT INTO sessions (profile, date, data, updated, seq) VALUES (?, ?, '{}', 99, 1)").run(NEW, day); db.prepare("INSERT INTO logins VALUES ('email:new@example.com', ?, 'email', 'new@example.com', 1)").run(NEW);
  ok('someone new with the same name never stands in the way of the old one', (await nameOf('bo example')).key === BO); db.exec(`DELETE FROM profiles WHERE id = '${NEW}'; DELETE FROM sessions WHERE profile = '${NEW}'`);
  const again = await mailFor('anna@example.com'), opened = await call({ action: 'finish', ticket: again.ticket, code: again.code });
  ok('the same email opens that log anywhere', opened.key === ANNA, JSON.stringify(opened));
  const taken = await mailFor('anna@example.com', true, BO), refused = await call({ action: 'finish', ticket: taken.ticket, code: taken.code, link: true }, BO);
  ok('an email that opens one log is never moved to another', refused.status === 409 && !JSON.stringify(refused).includes(ANNA) && db.prepare('SELECT count(*) AS n FROM logins WHERE profile = ?').get(BO).n === 0, JSON.stringify(refused));
  const guess = await mailFor('bo@example.com'); let last;
  for (let count = 0; count < 6; count += 1) last = await call({ action: 'finish', ticket: guess.ticket, code: guess.code === '000000' ? '000001' : '000000' });
  ok('five wrong tries and the code is dead', last.status === 410 && (await call({ action: 'finish', ticket: guess.ticket, code: guess.code })).status === 410);
  const many = []; for (let count = 0; count < 6; count += 1) many.push((await call({ action: 'email', email: 'many@example.com' })).status);
  ok('five codes an hour for one email', many.join() === '200,200,200,200,200,429', many.join());
  ok('an email that breaks the header is refused', (await call({ action: 'email', email: 'a@b.com\r\nBcc: x@y.com' })).status === 400 && (await call({ action: 'email', email: 'a@b.com,c@d.com' })).status === 400);
  ok('another site can\'t start a login', (await call({ action: 'google' }, '', { origin: 'https://evil.example' })).status === 404);
  ok('only Marcus connects the Gmail', (await call({ action: 'mail' }, ANNA)).status === 404 && Boolean((await call({ action: 'mail' }, BOSS)).url));
  const old = await mailFor('late@example.com'); db.prepare('UPDATE login_tickets SET at = at - 1000000 WHERE email = ?').run('late@example.com');
  ok('a code is dead after 15 minutes', (await call({ action: 'finish', ticket: old.ticket, code: old.code })).status === 410);
  /* someone starts a Google login and gets another person to finish it: it must not open for whoever started it */
  const trap = await call({ action: 'google' }); person = { sub: 'g-anna', email: 'anna@example.com', given_name: 'Anna', family_name: 'Example' };
  const page = await (await real(`${BASE}/api/google/callback?state=${new URL(trap.url).searchParams.get('state')}&code=x`)).text();
  ok('Google finished in another browser: nothing opens without the code on that page', /Type this in Exodia/.test(page) && (await call({ action: 'finish', ticket: trap.ticket })).waiting === true);
  person = { sub: 'g-x', email: 'x@gmail.com', aud: 'someone-else' };
  const other = await call({ action: 'google' }); ok('a token for another app is refused', /didn't answer/.test(await (await real(`${BASE}/api/google/callback?state=${new URL(other.url).searchParams.get('state')}&code=x`)).text()));

  /* ---- the app ---- */
  db.exec('DELETE FROM logins; DELETE FROM login_tickets');
  const browser = await playwright[process.env.ENGINE || 'chromium'].launch(), errors = [];
  const open = async (options = {}) => {
    const context = await browser.newContext({ viewport: { width: options.wide ? 1440 : 393, height: options.wide ? 900 : 852 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: !options.wide, isMobile: !options.wide, serviceWorkers: 'block' });
    await context.route('https://accounts.google.com/**', (route) => { const url = new URL(route.request().url()); const go = `${url.searchParams.get('redirect_uri')}?state=${url.searchParams.get('state')}${options.cancel ? '&error=access_denied' : '&code=x'}`; route.fulfill({ contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(go)})</script>` }); });
    const tab = await context.newPage();
    tab.setDefaultTimeout(6000); tab.on('pageerror', (error) => { errors.push(error.message); console.log('     page:', error.message); });
    if (options.key || options.dark) await tab.addInitScript(({ key, dark, name }) => { if (localStorage.getItem('test')) return; localStorage.setItem('test', '1'); if (dark) localStorage.setItem('exodia.night', '1'); if (key) { localStorage.setItem('exodia.sync', JSON.stringify({ profile: key, cursor: 0, synced: {}, stamps: {}, metaSynced: null, metaStamp: 0 })); localStorage.setItem('exodia.v1', JSON.stringify({ version: 1, deviceId: 'x', name, started: true, bests: {}, sessions: [] })); } }, options);
    return tab;
  };
  const shot = async (tab, name) => { if (SHOTS) { await tab.waitForTimeout(500); await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
  const spot = (tab, selector) => tab.locator(selector).first().boundingBox().then((box) => box && [box.x, box.y, box.width, box.height].map(Math.round).join());
  const profile = (tab) => tab.evaluate(() => syncState.profile);
  launch('login'); await real(`${BASE}/api/features`, { method: 'POST', headers: { 'x-exodia-key': BOSS, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'login', launch: true }) });

  /* Anna is in already: nothing asks her anything, she adds her email in Settings */
  let tab = await open({ key: ANNA, name: 'Anna Example' });
  await tab.goto(`${BASE}/`); await tab.waitForTimeout(900);
  ok('who is in stays in: no login on their screen', !(await tab.locator('.loginPage').count()) && await profile(tab) === ANNA);
  await tab.goto(`${BASE}/#/you`); await tab.waitForSelector('.loginCard #loginEmail');
  await tab.locator('.loginCard').scrollIntoViewIfNeeded(); await shot(tab, 'phone-settings');
  const before = await spot(tab, '.loginCard .loginGo'), under = await spot(tab, '.setToggles');
  await tab.fill('#loginEmail', 'anna@example.com'); await tab.tap('.loginCard .loginGo'); await tab.waitForSelector('#loginCode');
  ok('Settings: the code comes in the same place, nothing under it moves', (await spot(tab, '.loginCard .loginGo'))?.split(',')[1] === before.split(',')[1] && await spot(tab, '.setToggles') === under, `${before} ${await spot(tab, '.loginCard .loginGo')} ${under} ${await spot(tab, '.setToggles')}`);
  await shot(tab, 'phone-settings-code');
  await tab.locator('#loginCode').pressSequentially(lastCode()); await tab.waitForSelector('.loginWho');
  ok('Settings: the sixth digit adds it', (await tab.textContent('.loginWho')) === 'anna@example.com');
  ok('Settings: added, and nothing under it moved', await spot(tab, '.setToggles') === under, `${under} ${await spot(tab, '.setToggles')}`);
  await tab.waitForTimeout(300); await shot(tab, 'phone-settings-added');
  person = { sub: 'g-anna', email: 'anna.example@gmail.com', given_name: 'Anna', family_name: 'Example' };
  await tab.tap('.loginCard .loginGoogle'); await tab.waitForFunction(() => location.hash === '#/you' && document.querySelectorAll('.loginWho').length === 2);
  ok('Settings: Google is added on the way back, still in the same log', await profile(tab) === ANNA && db.prepare('SELECT count(*) AS n FROM logins WHERE profile = ?').get(ANNA).n === 3);
  await tab.reload(); await tab.waitForFunction(() => document.querySelectorAll('.loginWho').length === 2);
  await tab.context().close();

  /* Anna's new phone */
  tab = await open(); await tab.goto(`${BASE}/join`); await tab.waitForSelector('#loginEmail'); await shot(tab, 'phone-login');
  const button = await spot(tab, '.loginGo'), google = await spot(tab, '.loginGoogle');
  await tab.tap('.loginGo'); ok('an empty email says so', /Type your email/.test(await tab.textContent('.loginSaid')) && await spot(tab, '.loginGoogle') === google, `${await tab.textContent('.loginSaid')} ${google} ${await spot(tab, '.loginGoogle')}`);
  await tab.fill('#loginEmail', 'anna@example.com'); await tab.keyboard.press('Enter'); await tab.waitForSelector('#loginCode');
  ok('the code step: nothing moved', (await spot(tab, '.loginGo')).split(',')[1] === button.split(',')[1] && await spot(tab, '.loginGoogle') === google);
  ok('the code field has the cursor and the phone may fill it', await tab.evaluate(() => document.activeElement.id === 'loginCode' && document.activeElement.autocomplete === 'one-time-code'));
  await shot(tab, 'phone-code');
  await tab.locator('#loginCode').pressSequentially(lastCode() === '123456' ? '654321' : '123456'); await tab.waitForSelector('.loginSaid.wrong'); await shot(tab, 'phone-wrong-code');
  ok('a wrong code: said, empty, cursor back', await tab.evaluate(() => document.activeElement.id === 'loginCode' && !document.activeElement.value));
  await tab.reload(); await tab.waitForSelector('#loginCode'); ok('closed and opened again: still waiting for the code', true);
  await tab.locator('#loginCode').pressSequentially(lastCode()); await tab.waitForFunction((key) => syncState.profile === key && state.sessions.length === 1, ANNA);
  ok('new phone, email: her own log', /Anna/.test(await tab.evaluate(() => state.name)));
  await tab.waitForTimeout(400); await shot(tab, 'phone-welcome-back'); await tab.context().close();
  tab = await open(); await tab.goto(`${BASE}/join`); await tab.tap('.loginGoogle'); await tab.waitForFunction((key) => typeof syncState === 'object' && syncState.profile === key && state.sessions.length === 1, ANNA);
  ok('new phone, Google: one tap, her own log', true); await tab.context().close();

  /* Google cancelled, and Google in a sheet that shares nothing with the app */
  tab = await open({ cancel: true }); await tab.goto(`${BASE}/join`); await tab.tap('.loginGoogle'); await tab.waitForURL(`${BASE}/`); await tab.waitForTimeout(700);
  ok('cancelled at Google: back at the login, as it was', await tab.locator('#loginEmail').count() === 1 && !(await tab.locator('.loginSaid.wrong').count())); await tab.context().close();
  tab = await open(); await tab.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { value: true }); });
  await tab.goto(`${BASE}/join`); await tab.waitForSelector('.loginGoogle');
  const answer = tab.waitForResponse('**/api/login'); await tab.route('https://accounts.google.com/**', (route) => route.abort()); await tab.tap('.loginGoogle');
  const state = (await answer, db.prepare('SELECT state FROM login_tickets WHERE state IS NOT NULL ORDER BY at DESC LIMIT 1').get().state), sheet = await open(); await sheet.goto(`${BASE}/api/google/callback?state=${state}&code=x`); await shot(sheet, 'phone-google-sheet');
  await tab.goto(`${BASE}/`); await tab.waitForSelector('#loginCode'); await tab.waitForTimeout(500); await tab.locator('#loginCode').pressSequentially((await sheet.textContent('b')).trim()); await tab.waitForFunction((key) => syncState.profile === key, ANNA);
  ok('iPhone app where Google opens in a sheet: the code on that page opens the log', true); await tab.context().close(); await sheet.context().close();

  /* someone new, with Bo's very name */
  person = { sub: 'g-new', email: 'someone.new@gmail.com', given_name: 'Bo', family_name: 'Example' };
  tab = await open(); await tab.goto(`${BASE}/join`); await tab.tap('.loginGoogle'); await tab.waitForSelector('#onboardName'); await shot(tab, 'phone-new-person');
  ok('someone new: Google filled in the name', await tab.inputValue('#onboardName') === 'Bo' && await tab.inputValue('#onboardLast') === 'Example');
  await tab.tap('[data-action="onboard-start"]'); await tab.waitForSelector('[data-action="link-own"]'); await shot(tab, 'phone-same-name');
  ok('the same name as someone from before: asked, nothing opens by itself', await profile(tab) !== BO && !(await tab.evaluate(() => state.sessions.length)));
  await tab.tap('[data-action="link-own"]'); await tab.waitForFunction(() => state.started);
  for (let count = 0; count < 60 && !db.prepare("SELECT 1 FROM logins WHERE id = 'google:g-new'").get(); count += 1) await tab.waitForTimeout(100);
  const own = await profile(tab); ok('someone new has a log of their own, and Google opens it', db.prepare("SELECT profile FROM logins WHERE id = 'google:g-new'").get()?.profile === own && own !== BO);
  await tab.reload(); await tab.waitForTimeout(700); ok('and is in after a restart', !(await tab.locator('.onboard').count()) && await profile(tab) === own); await tab.context().close();

  /* clumsy: Send code twice in a row, a pasted code with a space in it, away and back in Settings halfway, started again */
  tab = await open({ key: CLEO, name: 'Cleo Example' }); await tab.goto(`${BASE}/#/you`); await tab.waitForSelector('#loginEmail'); await tab.fill('#loginEmail', 'cleo@example.com');
  const had = mails.length; await tab.evaluate(() => { document.querySelector('.loginGo').click(); document.querySelector('.loginGo').click(); }); await tab.waitForSelector('#loginCode'); await tab.waitForTimeout(300);
  ok('two quick taps send one email', mails.length === had + 1, `${mails.length - had}`);
  await tab.evaluate(() => { location.hash = '#/trends'; }); await tab.waitForTimeout(300); await tab.evaluate(() => { location.hash = '#/you'; }); await tab.waitForSelector('#loginCode');
  await tab.tap('[data-action="login-back"]'); await tab.waitForSelector('#loginEmail'); ok('Start again: your email is still there', await tab.inputValue('#loginEmail') === 'cleo@example.com');
  await tab.tap('.loginGo'); await tab.waitForSelector('#loginCode'); await tab.waitForTimeout(200); await tab.fill('#loginCode', lastCode().replace(/^.../, '$& ')); await tab.waitForSelector('.loginWho');
  ok('a pasted code with a space works', db.prepare('SELECT profile FROM logins WHERE id = ?').get('email:cleo@example.com')?.profile === CLEO); await tab.context().close();

  /* Bo, from before, on a new phone: any login, then the name, then the old log; nothing is tied by itself */
  person = { sub: 'g-bo', email: 'bo@gmail.com', given_name: 'Bo', family_name: 'Example' };
  tab = await open(); await tab.goto(`${BASE}/join`); await tab.tap('.loginGoogle'); await tab.waitForSelector('#onboardName'); await tab.tap('[data-action="onboard-start"]'); await tab.tap('[data-action="link-open"]');
  await tab.waitForFunction((key) => syncState.profile === key && state.sessions.length === 1 && !document.querySelector('.onboard'), BO); await tab.reload(); await tab.waitForTimeout(700);
  ok('who has an account from before gets in by name on a new phone, and nothing was tied', await profile(tab) === BO && db.prepare('SELECT count(*) AS n FROM logins WHERE profile = ?').get(BO).n === 0); await tab.context().close();
  /* the name of a log with a login of its own */
  person = { sub: 'g-anna2', email: 'other.anna@gmail.com', given_name: 'Anna', family_name: 'Example' };
  tab = await open(); await tab.goto(`${BASE}/join`); await tab.tap('.loginGoogle'); await tab.waitForSelector('#onboardName'); await tab.tap('[data-action="onboard-start"]'); await tab.waitForSelector('.onboardStatus + [data-action="login-back"]'); await tab.locator('.onboardStatus').scrollIntoViewIfNeeded(); await shot(tab, 'phone-name-with-login');
  ok('a log with a login is not opened by its name', await profile(tab) !== ANNA); await tab.tap('.onboardStatus + [data-action="login-back"]'); await tab.waitForSelector('#loginEmail'); ok('mine after all: back at the login', true); await tab.context().close();

  /* mail doesn't go out, no connection */
  mailDown = true; tab = await open(); await tab.goto(`${BASE}/join`); await tab.fill('#loginEmail', 'cleo@example.com'); await tab.tap('.loginGo'); await tab.waitForSelector('.loginSaid.wrong');
  ok('the code can\'t be sent: said, and the email stays', /couldn't be sent/.test(await tab.textContent('.loginSaid')) && await tab.inputValue('#loginEmail') === 'cleo@example.com'); mailDown = false;
  await tab.context().setOffline(true); await tab.tap('.loginGo'); await tab.waitForFunction(() => /No connection/.test(document.querySelector('.loginSaid').textContent)); ok('no connection: said', true); await tab.context().close();

  for (const [name, options] of [['computer-login', { wide: true }], ['phone-login-dark', { dark: true }]]) { tab = await open(options); await tab.goto(`${BASE}/join`); await tab.waitForSelector('#loginEmail'); await shot(tab, name); await tab.context().close(); }
  if (SHOTS) { tab = await open({ wide: true, key: CLEO, name: 'Cleo Example' }); await tab.goto(`${BASE}/#/you`); await tab.waitForSelector('.loginCard'); await tab.locator('.loginCard').scrollIntoViewIfNeeded(); await shot(tab, 'computer-settings'); await tab.context().close(); }

  /* nothing on for them: today's first screen */
  launch(); await real(`${BASE}/api/features`, { method: 'POST', headers: { 'x-exodia-key': BOSS, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'login', launch: false }) });
  tab = await open(); await tab.goto(`${BASE}/join`); await tab.waitForSelector('#onboardName'); await tab.waitForTimeout(500); ok('until Marcus opens it: today\'s first screen', !(await tab.locator('.loginPage').count())); await shot(tab, 'phone-today');
  await tab.context().close();

  /* "Is this you?": a name on a new phone asks the devices that are in (feature nameask), with and without the login */
  db.exec('DELETE FROM logins; DELETE FROM login_tickets');
  const twin = own; ok('two people have this name by now', twin !== BO);
  const asking = async (name, ip = '9.9.9.9') => (await real(`${BASE}/api/name`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-test-ip': ip }, body: JSON.stringify({ name, ask: true }) })).json();
  const syncOf = async (key) => (await real(`${BASE}/api/sync`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': key }, body: JSON.stringify({ since: 0, changes: [] }) })).json();
  ok('not launched: names work as today, no question in a sync', Boolean((await nameOf('bo example')).key) && !('ask' in await syncOf(BO)));
  await feature('nameask', true);
  const shy = await nameOf('bo example'); ok('launched: a name gives no key', shy.ask && shy.taken && !JSON.stringify(shy).includes(BO), JSON.stringify(shy));
  ok('looking up a name asks nobody anything', !(await syncOf(BO)).ask);
  ok('who is in that log already keeps it', (await nameOf('cleo example', CLEO)).key === CLEO);
  ok('the admin\'s name asks nobody', !(await asking('boss example')).ticket && !(await syncOf(BOSS)).ask);
  const q = await asking('bo example'), seen = (await syncOf(BO)).ask;
  ok('both sides show the same number, and the owner never gets the ticket', q.number === seen?.number && q.number > 9 && q.number < 100 && !JSON.stringify(seen).includes(q.ticket) && !JSON.stringify(q).includes(BO), JSON.stringify([q, seen]));
  ok('someone else with that very name is asked too, and their Yes could only open their own', (await syncOf(twin)).ask?.number === q.number && (await syncOf(twin)).ask.id !== seen.id);
  db.prepare('DELETE FROM login_tickets WHERE subject = ?').run(twin); db.prepare('DELETE FROM profiles WHERE id = ?').run(twin); db.prepare('DELETE FROM sessions WHERE profile = ?').run(twin);
  ok('nobody else is asked', !(await syncOf(ANNA)).ask);
  await call({ action: 'answer', id: seen.id, yes: true }, ANNA); await call({ action: 'answer', id: seen.id, yes: true });
  ok('a Yes from another log, or from nobody, opens nothing', (await call({ action: 'asked', ticket: q.ticket })).waiting === true);
  ok('a question is no way round the login', (await call({ action: 'finish', ticket: q.ticket, link: true }, ANNA)).status === 410);
  const q2 = await asking('bo example', '8.8.8.8'), newest = (await syncOf(BO)).ask;
  await call({ action: 'answer', id: newest.id, yes: true }, BO);
  ok('two ask at once: Yes opens only the one whose number it shows', newest.number === q2.number && (await call({ action: 'asked', ticket: q2.ticket })).key === BO && (await call({ action: 'asked', ticket: q.ticket })).waiting === true);
  ok('a question to finish with after Yes ties nothing', (await call({ action: 'finish', ticket: q2.ticket })).status === 410 && !db.prepare('SELECT count(*) AS n FROM logins').get().n);
  await call({ action: 'answer', id: seen.id, yes: false }, BO); await call({ action: 'answer', id: seen.id, yes: true }, BO);
  ok('No stands, a later Yes changes nothing', (await call({ action: 'asked', ticket: q.ticket })).no === true);
  await asking('bo example'); await call({ action: 'answer', id: (await syncOf(BO)).ask.id, yes: false }, BO);
  ok('after two times No the same place can\'t ask again that day', (await asking('bo example')).shut === true && !(await syncOf(BO)).ask);
  let late = await asking('bo example', '7.7.7.7'); const lateId = (await syncOf(BO)).ask.id; db.exec("UPDATE login_tickets SET at = at - 3700000 WHERE proved IS NULL AND tries = 0");
  await call({ action: 'answer', id: lateId, yes: true }, BO);
  ok('no answer for an hour: over, also for a late Yes', !(await syncOf(BO)).ask && (await call({ action: 'asked', ticket: late.ticket })).over === true);
  let got = 0; for (let count = 0; count < 20; count += 1) if ((await asking('bo example', `6.6.6.${count}`)).ticket) got += 1;
  ok('ten questions a day for one log, no more', got === 6, `${got}`);
  await feature('login', true); await call({ action: 'email', email: 'x' });
  db.prepare("INSERT INTO logins (id, profile, kind, email, at) VALUES ('email:anna@example.com', ?, 'email', 'anna@example.com', 1)").run(ANNA);
  ok('a log with a login is not asked, it opens with that', (await asking('anna example')).login === true && !(await syncOf(ANNA)).ask);
  await feature('login', false); db.exec('DELETE FROM logins; DELETE FROM login_tickets');

  const body = async (one) => { for (const [selector, value] of [['.onboard .bodyKg', '80'], ['.onboard .bodyCm', '180'], ['.onboard .bodyAge', '30']]) if (await one.locator(selector).count()) await one.fill(selector, value); const sex = one.locator('.onboard [data-sex]').first(); if (await sex.count()) await sex.tap(); };
  const newPhone = async () => { const one = await open(); await one.goto(`${BASE}/join`); await one.fill('#onboardName', 'Bo'); await one.fill('#onboardLast', 'Example'); await body(one); await one.locator('[data-action="onboard-start"]').tap(); await one.waitForSelector('[data-action="link-open"]'); return one; };
  const owner = await open({ key: BO, name: 'Bo Example' }), second = await open({ key: BO, name: 'Bo Example', wide: true });
  for (const one of [owner, second]) { await one.goto(`${BASE}/`); await one.waitForTimeout(800); }
  const homeAt = await spot(owner, '.page'), soon = (one) => one.evaluate(() => syncNow());
  tab = await newPhone(); await shot(tab, 'ask-1-new-phone');
  ok('the new phone: nobody is asked before "It\'s mine"', !db.prepare('SELECT count(*) AS n FROM login_tickets').get().n);
  const rowAt = await spot(tab, '.onboardChoice:last-child'), elseAt = await spot(tab, '.askElse');
  await tab.evaluate(() => { const go = document.querySelector('[data-action="link-open"]'); go.click(); go.click(); }); await tab.waitForSelector('.askWait'); await shot(tab, 'ask-2-waiting');
  ok('two quick taps ask once, and nothing moved', db.prepare('SELECT count(*) AS n FROM login_tickets').get().n === 1 && await spot(tab, '.askWait') === rowAt && await spot(tab, '.askElse') === elseAt, `${rowAt} ${await spot(tab, '.askWait')} ${elseAt} ${await spot(tab, '.askElse')}`);
  await soon(owner); await soon(second); await owner.waitForSelector('.toast.ask'); await second.waitForSelector('.toast.ask'); await shot(owner, 'ask-3-own-phone'); await shot(second, 'ask-3-own-computer');
  const number = (await tab.textContent('.askWait .num')).trim();
  ok('the own phone and computer ask, with the same number, over the page', (await owner.textContent('.toast.ask')).includes(`shows ${number}`) && (await second.textContent('.toast.ask')).includes(`shows ${number}`) && await spot(owner, '.page') === homeAt);
  await tab.reload(); await tab.waitForSelector('.askWait'); ok('closed and opened: still waiting, same number', (await tab.textContent('.askWait .num')).trim() === number);
  await owner.tap('[data-action="login-yes"]'); await tab.waitForFunction((key) => syncState.profile === key && state.sessions.length === 1 && !document.querySelector('.onboard'), BO, { timeout: 9000 });
  ok('Yes: the new phone is in, with nothing more to do', true); await shot(tab, 'ask-4-opened');
  await soon(second); await second.waitForFunction(() => !document.querySelector('.toast.ask')); await soon(owner); await owner.waitForTimeout(900);
  ok('answered on one device, gone on the other', !(await owner.locator('.toast.ask').count())); await tab.reload(); await tab.waitForTimeout(700); ok('and in after a restart', await profile(tab) === BO && !(await tab.locator('.onboard').count())); await tab.context().close();
  tab = await newPhone(); await tab.tap('[data-action="link-open"]'); await tab.waitForSelector('.askWait'); await soon(owner); await owner.waitForSelector('.toast.ask'); await owner.tap('[data-action="login-no"]');
  await tab.waitForSelector('[data-action="link-open"]', { timeout: 9000 }); await shot(tab, 'ask-5-no'); ok('No: said, nothing opened', /tapped No/.test(await tab.textContent('.onboardChoices')) && await profile(tab) !== BO);
  await tab.tap('[data-action="link-open"]'); await tab.waitForSelector('.askWait'); await soon(owner); await owner.waitForSelector('.toast.ask'); await owner.tap('[data-action="login-no"]'); await tab.waitForSelector('[data-action="link-open"]', { timeout: 9000 });
  await tab.tap('[data-action="link-open"]'); await tab.waitForFunction(() => /Not possible today/.test(document.querySelector('.onboardChoices').textContent)); await soon(owner); await owner.waitForTimeout(900); ok('asking a third time after two times No reaches nobody', !(await owner.locator('.toast.ask').count()));
  await tab.tap('[data-action="link-own"]'); await tab.waitForFunction(() => state.started); ok('someone new with that name starts their own', await profile(tab) !== BO); await tab.context().close();
  db.exec('DELETE FROM login_tickets'); tab = await newPhone(); await tab.tap('[data-action="link-open"]'); await tab.waitForSelector('.askWait'); await soon(owner); await owner.waitForSelector('.toast.ask');
  await tab.tap('[data-action="link-own"]'); await tab.waitForFunction(() => state.started); await tab.waitForTimeout(300); await soon(owner); await owner.waitForFunction(() => !document.querySelector('.toast.ask')); ok('taken back on the new phone: the question goes away', true); await tab.context().close();
  tab = await newPhone(); await tab.tap('[data-action="link-open"]'); await tab.waitForSelector('.askWait'); await soon(owner); await owner.waitForSelector('.toast.ask'); await owner.context().setOffline(true); await owner.tap('[data-action="login-yes"]'); await owner.waitForFunction(() => /No connection/.test(document.querySelector('.toast')?.textContent || ''));
  await owner.context().setOffline(false); await owner.evaluate(() => { view.toast = null; render(); return syncNow(); }); await owner.waitForSelector('.toast.ask'); ok('Yes without a connection: said, and asked again', true); await tab.context().close(); await owner.context().close(); await second.context().close();
  ok('no errors in the app', !errors.length, errors.join(' | '));
  await browser.close(); listener.close(); process.exit(process.exitCode || 0);
})().catch((error) => { console.error(error); process.exit(1); });

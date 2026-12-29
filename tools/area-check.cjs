// The area you train in (public/js/51-area.js, src/worker.js): asked once in plain words, only a yes sends it, only the area's name and its
// middle to a kilometre leave the device, only friends get it, a no takes it away, and a sync never loses or changes it.
//   sh tools/with-server.sh node tools/area-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path');
const root = path.join(__dirname, '..'), { SHOTS } = process.env; let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : JSON.stringify(more)?.slice(0, 600)); };
// The real server on a real database in memory.
const server = async () => {
  let sqlite; try { sqlite = require('node:sqlite'); } catch { console.log('the server part needs Node 22 or later'); fails += 1; return; }
  const db = new sqlite.DatabaseSync(':memory:'); for (const file of fs.readdirSync(path.join(root, 'migrations')).sort()) db.exec(fs.readFileSync(path.join(root, 'migrations', file), 'utf8'));
  const prepare = (sql, args = []) => {
    /* ?1 and ?2 may stand more than once: given by number, the plain ones in order */
    const run = (how) => { const numbered = /\?\d/.test(sql), one = db.prepare(sql); return numbered ? one[how](Object.fromEntries(args.map((arg, at) => [`?${at + 1}`, arg]).filter(([name]) => new RegExp(`\\${name}(?!\\d)`).test(sql)))) : one[how](...args); };
    return { bind: (...more) => prepare(sql, more), first: async () => run('get') ?? null, all: async () => ({ results: run('all') }), run: async () => ({ meta: { changes: Number(run('run').changes) } }), now: () => (/^\s*select/i.test(sql) ? { results: run('all') } : (run('run'), { results: [] })) };
  };
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'area-')), file = path.join(folder, 'worker.mjs');
  fs.writeFileSync(file, fs.readFileSync(path.join(root, 'src/worker.js'), 'utf8').replace(/^import (\w+) from '@anthropic-ai\/sdk';/m, 'const $1 = class {};').replace(/^import .*$/gm, (line) => (/from '\./.test(line) ? line : `/* ${line} */`)));
  const worker = (await import(file)).default, env = { DB: { prepare: (sql) => prepare(sql), batch: async (all) => all.map((one) => one.now()) } }, ctx = { waitUntil: (later) => later?.catch?.(() => {}) };
  const call = async (key, where, body) => (await worker.fetch(new Request(`https://test.local/api/${where}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': key }, body: JSON.stringify({ today: '2026-12-28', ...body }) }), env, ctx)).json();
  const [a, b, c] = ['a', 'b', 'c'].map((letter) => letter.repeat(32)), sync = (key, name, updated) => call(key, 'sync', { since: 0, changes: [{ date: '2026-12-20', updated, base: null, data: { exercises: [] } }], meta: { name, bests: {}, log: [], updated } });
  for (const [key, name] of [[a, 'Test Anna'], [b, 'Test Bo'], [c, 'Test Cleo']]) await sync(key, name, 1);
  const first = await call(a, 'friends', { action: 'list' }); say(first.me?.place === null, 'nobody asked yet: the server says so', first);
  const found = await call(a, 'friends', { action: 'search', q: 'Test Bo' }), bo = found.people?.[0]; if (!bo) throw new Error(JSON.stringify(found)); await call(a, 'friends', { action: 'ask', handle: bo.handle }); await call(b, 'friends', { action: 'accept', handle: first.me.handle });
  const seen = async (key) => { const got = await call(key, 'friends', { action: 'list' }); return { place: got.friends?.[0]?.place, all: JSON.stringify(got) }; };
  say((await seen(b)).place === undefined, 'a friend sees nothing before your yes');
  const mine = await call(a, 'friends', { action: 'sharing', settings: {}, place: { name: 'Åhus<b>', lat: 55.923456, lon: 14.293456, address: 'Testgatan 1', m: 5 } }), theirs = await seen(b);
  say(JSON.stringify(theirs.place) === '{"name":"Åhusb","lat":55.92,"lon":14.29}' && mine.me.place.name === 'Åhusb' && !/Testgatan|55\.923/.test(theirs.all), 'after it your friend gets the name and the middle to a kilometre, nothing else', theirs.place);
  say(!/Åhus/.test(JSON.stringify(await call(c, 'friends', { action: 'search', q: 'Test Anna' }))) && !(await call(c, 'friends', { action: 'list' })).friends.length, 'somebody who is no friend never gets it');
  await sync(a, 'Test Anna', Date.now() + 1000); say((await seen(b)).place?.name === 'Åhusb', 'your next sync, from an app that knows nothing of it, leaves it as it is');
  await call(a, 'friends', { action: 'sharing', settings: { recovery: true } }); say((await seen(b)).place?.name === 'Åhusb', 'another switch leaves it as it is');
  for (const bad of [{ name: '', lat: 1, lon: 1 }, { name: 'X', lat: 'y', lon: 1 }, { name: 'X', lat: 91, lon: 1 }, 'X', 7]) await call(a, 'friends', { action: 'sharing', settings: {}, place: bad }); say((await seen(b)).place?.name === 'Åhusb', 'nonsense changes nothing');
  await call(a, 'friends', { action: 'sharing', settings: {}, place: null }); const none = await seen(b); say(none.place === undefined && !/Åhus/.test(none.all), 'a no takes it away at once');
};
const app = async (desk) => {
  const who = desk ? 'computer' : 'phone', errors = [], sent = [], today = '2026-12-28', T0 = Date.parse(`${today}T18:30:00+01:00`), lift = [{ name: 'Bench Press', sets: [{ kg: '80', reps: '5' }] }];
  const browser = await chromium.launch(), context = await browser.newContext({ viewport: desk ? { width: 1440, height: 900 } : { width: 393, height: 852 }, hasTouch: !desk, isMobile: !desk, serviceWorkers: 'block', timezoneId: 'Europe/Stockholm', deviceScaleFactor: SHOTS ? 2 : 1, colorScheme: 'light' });
  await context.clock.install({ time: new Date(T0) }); await context.clock.resume();
  const start = async ({ launched = ['friends', 'body3d', 'area'], place = null, know = true, logged = true, may = true } = {}) => {
    sent.length = 0; await context.clearPermissions(); if (may) await context.grantPermissions(['geolocation']); await context.setGeolocation({ latitude: 55.9241, longitude: 14.2952 });
    const page = await context.newPage(); page.on('pageerror', (error) => errors.push(error.message));
    const me = { name: 'Test', handle: 'a'.repeat(16), shares: { recovery: true, strength: true }, ...(know ? { place } : {}) }, friend = { handle: 'b'.repeat(16), name: 'Bo Example', shares: { recovery: true }, sessions: [], tops: [] };
    await page.route('**/api/**', (route) => {
      const url = route.request().url(), data = route.request().method() === 'POST' ? JSON.parse(route.request().postData() || '{}') : {}, json = (body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
      if (/street/.test(url)) return route.abort(); /* no map: the nearest town */
      if (/features/.test(url)) return json({ launched });
      if (/friends/.test(url)) { if (data.action === 'sharing') { sent.push(data); if ('place' in data) me.place = data.place; } return json({ me, friends: [friend], requests: [], asked: [], plans: [], past: [], notices: [] }); }
      return json({ admin: false, cursor: 1, sessions: [], meta: null, letters: [] });
    });
    await page.goto(`${process.env.BASE}/theme.css`); await page.evaluate(([day, exercises, on, features]) => { localStorage.clear(); localStorage.setItem('exodia.launched', JSON.stringify(features)); localStorage.setItem('exodia.v1', JSON.stringify({ version: 1, deviceId: 'area', name: 'Sam', started: true, bests: {}, log: [], body: { kg: 80, cm: 180, sex: 'male' }, sessions: [...(on ? [{ date: day, cardio: 0, exercises }] : []), { date: '2026-12-20', cardio: 0, exercises }, { date: '2026-12-18', cardio: 0, exercises }] })); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, [today, lift, logged, launched]);
    await page.goto(`${process.env.BASE}/#/`); await page.waitForFunction('window.__exodiaBooted && view.social', null, { timeout: 12000 }).catch(async () => { throw new Error(`did not open: ${JSON.stringify([errors, await page.evaluate(() => [window.__exodiaBooted, typeof view === 'undefined' ? 0 : [view.route, view.launched, Boolean(view.social)], document.body.innerText.slice(0, 200)])])}`); }); await page.waitForTimeout(600); await page.evaluate(() => render()); await page.waitForTimeout(500);
    page.asks = () => page.evaluate(() => document.querySelector('.toast .toastTitle')?.textContent || ''); page.press = (what) => (desk ? page.locator(what).first().click() : page.locator(what).first().tap()); page.shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `question-${who}-${name}.png`) }); };
    return page;
  };
  const ASK = 'Show your friends where you train?';
  let page = await start({ launched: ['friends', 'body3d'] }); say(await page.asks() === '' && await page.evaluate(() => areaRow() === ''), `${who}: closed until Marcus opens it: no question, no row`); await page.close();
  page = await start({ know: false }); say(await page.asks() === '' && await page.evaluate(() => areaRow() === ''), `${who}: nor on a server that doesn't know it yet`); await page.close();
  page = await start({ logged: false }); say(await page.asks() === '', `${who}: not on a day without training`); await page.close();
  page = await start(); say(await page.asks() === ASK, `${who}: asked once you have logged something`, await page.asks()); await page.shot('1-question');
  const box = await page.evaluate(() => { const at = (one) => document.querySelector(one).getBoundingClientRect(), [toast, no, yes, text] = ['.toast', '[data-action="area-no"]', '[data-action="area-yes"]', '.toastActs .toastText'].map(at); return { in: no.left >= toast.left && yes.right <= toast.right - 8, apart: yes.left - no.right, low: toast.bottom - yes.bottom, level: no.top === yes.top, clear: text.right <= no.left, tall: yes.height, right: toast.right - yes.right }; });
  say(box.in && box.level && box.clear && box.apart >= 6 && Math.abs(box.low - box.right) <= 5, `${who}: the two answers stand apart, on one line, inside the box`, box); say(!sent.length, `${who}: nothing leaves the device by asking`, sent);
  await page.press('[data-action="area-yes"]'); await page.waitForFunction(() => /Your friends see/.test(document.querySelector('.toast')?.textContent || ''), null, { timeout: 8000 }).catch(() => {}); await page.shot('2-yes');
  say(sent.length === 1 && sent[0].place?.name && !JSON.stringify(sent).includes('55.9241') && !JSON.stringify(sent).includes('14.2952'), `${who}: a yes sends the area, never where you stood`, sent);
  await page.evaluate(() => { location.hash = '#/you'; }); await page.waitForTimeout(600); await page.locator('[data-action="area-switch"]').first().scrollIntoViewIfNeeded(); await page.shot('3-settings');
  say(await page.locator('[data-action="area-switch"]').first().getAttribute('aria-checked') === 'true', `${who}: the switch in Settings is on`); await page.press('[data-action="area-switch"]'); await page.waitForTimeout(500);
  say(sent.length === 2 && sent[1].place === null && await page.locator('[data-action="area-switch"]').first().getAttribute('aria-checked') === 'false', `${who}: and off again it is gone`, sent);
  await page.press('[data-action="area-switch"]'); await page.press('[data-action="area-switch"]').catch(() => {}); await page.waitForTimeout(1500); const twice = sent.length; await page.evaluate(() => { location.hash = '#/'; }); await page.waitForTimeout(600); say(await page.asks() === '' && twice >= 3, `${who}: a quick double tap is fine and the question doesn't come back`, [await page.asks(), sent]); await page.close();
  page = await start(); await page.press('[data-action="area-no"]'); await page.waitForTimeout(300); await page.evaluate(() => render()); say(await page.asks() === '' && !sent.length && await page.evaluate(() => areaKept().said === 'no'), `${who}: a no is kept and sends nothing`, sent); await page.close();
  page = await start({ may: false }); await page.press('[data-action="area-yes"]'); await page.waitForFunction(() => /isn’t shown/.test(document.querySelector('.toast')?.textContent || ''), null, { timeout: 8000 }).catch(() => {}); await page.shot('4-phone-says-no'); say(/isn’t shown/.test(await page.asks()) && !sent.length, `${who}: yes here but no on the phone: it says so, nothing is sent`, [await page.asks(), sent]); await page.close();
  say(!errors.length, `${who}: no errors`, errors); await browser.close();
};
(async () => { await Promise.all([server(), app(false), app(true)]); console.log(fails ? `${fails} went wrong` : 'The area is right'); process.exit(fails ? 1 : 0); })().catch((error) => { console.error(error); process.exit(1); });

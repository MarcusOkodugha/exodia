// Planning in Train together: the row of days sits under the headline with today first; one tap on a friend adds them,
// says so in the headline's row and moves nothing; Undo takes them off. And on the server (the real worker on a
// database in memory): a friend added to a sent plan is invited once, after the Undo is over, and never when undone.
// Use: sh tools/with-server.sh node tools/plan-check.cjs       SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
const { DatabaseSync } = require('node:sqlite');
const fs = require('fs'), path = require('path'), os = require('os');
const ok = (name, good, more = '') => { console.log(`${good ? 'ok  ' : 'FAIL'} ${name} ${good ? '' : more}`); if (!good) process.exitCode = 1; };
const plus = (iso, days) => { const date = new Date(`${iso}T12:00:00Z`); date.setUTCDate(date.getUTCDate() + days); return date.toISOString().slice(0, 10); };

const server = async () => {
  const db = new DatabaseSync(':memory:');
  const folder = path.join(__dirname, '../migrations');
  for (const file of fs.readdirSync(folder).sort()) if (file.endsWith('.sql')) db.exec(fs.readFileSync(path.join(folder, file), 'utf8'));
  const DB = { prepare: (sql) => { const one = (args) => { const run = (how) => { const statement = db.prepare(sql); const numbered = /\?\d/.test(sql); return statement[how](...(numbered ? [Object.fromEntries(args.map((value, index) => [`?${index + 1}`, value]))] : args)); }; return { bind: (...next) => one(next), first: async () => run('get') || null, all: async () => ({ results: run('all') }), run: async () => ({ meta: { changes: Number(run('run').changes) } }) }; }; return one([]); }, batch: async (list) => { const out = []; for (const item of list) out.push(await item.run()); return out; } };
  const copy = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'plan-')), 'worker.mjs');
  fs.writeFileSync(copy, fs.readFileSync(path.join(__dirname, '../src/worker.js'), 'utf8').replace(/^import Anthropic .*$/m, 'const Anthropic = class {};')); /* no AI in this check */
  const worker = (await import(copy)).default;
  const people = { me: 'a'.repeat(32), romi: 'b'.repeat(32), ann: 'c'.repeat(32), bo: 'd'.repeat(32) }, handles = {};
  for (const [name, key] of Object.entries(people)) db.prepare('INSERT INTO profiles (id, meta, created) VALUES (?, ?, 1)').run(key, JSON.stringify({ name }));
  const real = globalThis.setTimeout; /* the wait for Undo, 100 times faster */
  globalThis.setTimeout = (fn, ms, ...rest) => real(fn, ms === 10000 ? 100 : ms, ...rest);
  let waits = [];
  const env = { DB, ADMIN_PROFILE: 'f'.repeat(32) };
  db.prepare("INSERT OR REPLACE INTO features (name, launched_at) VALUES ('friends', 1)").run();
  const call = async (who, route, body) => { const answer = await worker.fetch(new Request(`https://x.test/api/${route}`, { method: 'POST', headers: { 'x-exodia-key': people[who], 'content-type': 'application/json' }, body: JSON.stringify(body) }), env, { waitUntil: (promise) => waits.push(promise) }); return { status: answer.status, data: await answer.json() }; };
  const settle = async () => { while (waits.length) { const now = waits; waits = []; await Promise.all(now); } };
  for (const who of Object.keys(people)) handles[who] = (await call(who, 'friends', { action: 'list' })).data.me?.handle;
  for (const who of ['romi', 'ann', 'bo']) { await call('me', 'friends', { action: 'ask', handle: handles[who] }); await call(who, 'friends', { action: 'accept', handle: handles.me }); }
  await settle();
  const day = plus(new Date().toISOString().slice(0, 10), 2);
  const heard = (who) => db.prepare('SELECT title FROM notices WHERE profile = ? AND url LIKE ?').all(people[who], '%/together%').map((row) => row.title);
  const members = () => { const row = db.prepare('SELECT members FROM plans WHERE date = ? AND owner = ?').get(day, people.me); return row ? JSON.parse(row.members).map((key) => Object.keys(people).find((name) => people[name] === key)).join(' ') : ''; };
  const go = (body, who = 'me') => call(who, 'together', { date: day, kind: 'Push', ...body });
  await go({ action: 'add', handle: handles.romi }); await settle();
  ok('server: a plan not sent yet tells nobody', members() === 'me romi' && !heard('romi').length, `${members()} | ${heard('romi')}`);
  await go({ action: 'send' }); await settle();
  ok('server: Send invite tells once', heard('romi').length === 1, heard('romi').join());
  const added = await go({ action: 'add', handle: handles.ann });
  ok('server: added at once, not told yet', members() === 'me romi ann' && !heard('ann').length && added.status === 200, members());
  await go({ action: 'remove', handle: handles.ann, undo: true }); await settle();
  ok('server: Undo takes them off and they hear nothing', members() === 'me romi' && !heard('ann').length, `${members()} | ${heard('ann')}`);
  ok('server: Undo leaves the plan as sent, nothing to notify again', db.prepare('SELECT edited FROM plans WHERE date = ?').get(day).edited === 0);
  await go({ action: 'add', handle: handles.ann }); await settle();
  ok('server: without Undo they are invited once', heard('ann').length === 1 && /invited you/.test(heard('ann')[0]), heard('ann').join());
  db.prepare('UPDATE plans SET updated = updated - 60000').run();
  await go({ action: 'remove', handle: handles.ann, undo: true }); await settle();
  ok('server: taken off after the invite went out: they are told', heard('ann').length === 2, heard('ann').join());
  await go({ action: 'add', handle: handles.me }, 'bo'); await settle();
  ok('server: someone who joins your sent plan is in it', members() === 'me romi bo', members());
  /* past days: who you trained with, from the plan and the logs */
  const today = new Date().toISOString().slice(0, 10), past = async (who = 'me') => ((await call(who, 'friends', { action: 'list', today })).data.past || []).map((one) => `${one.date === plus(today, -40) ? 'old' : -Math.round((new Date(today) - new Date(one.date)) / 86400000)}:${one.names.join('+')}`).join(' ');
  const planned = (back, owner, members, rsvp, sent = 1) => db.prepare("INSERT INTO plans (id, date, kind, owner, by, members, version, updated, sent, rsvp) VALUES (?, ?, 'Push', ?, ?, ?, 1, 1, ?, ?)").run(`past${back}`, plus(today, -back), people[owner], people[owner], JSON.stringify(members.map((name) => people[name])), sent, JSON.stringify(Object.fromEntries(Object.entries(rsvp).map(([name, say]) => [people[name], say]))));
  const logs = (who, back) => db.prepare('INSERT INTO sessions (profile, date, data, updated, seq) VALUES (?, ?, ?, 1, 1)').run(people[who], plus(today, -back), JSON.stringify({ exercises: [{ name: 'Squat', sets: [{ kg: '100', reps: '5' }] }] }));
  planned(1, 'me', ['me', 'romi', 'ann'], { me: 'yes', romi: 'yes' }); /* Ann never answered and logged nothing */
  planned(2, 'me', ['me', 'romi', 'ann'], { me: 'yes', romi: 'no' }); logs('romi', 2); logs('ann', 2); /* Romi took Going back */
  planned(3, 'me', ['me', 'romi', 'bo'], {}, 0); logs('bo', 3); /* never sent: only who has a log */
  planned(4, 'romi', ['romi', 'me'], { romi: 'yes', me: 'no' }); /* you said no */
  planned(40, 'romi', ['romi', 'me'], { romi: 'yes' });
  const mine = await past();
  ok('server: past days, who said Going or logged that day', mine === '-1:romi -2:ann -3:bo old:romi', mine);
  ok('server: a plan never sent is not shown to the friend in it', !(await past('bo')).includes('-3'), await past('bo'));
  db.prepare('UPDATE sharing SET workouts = 0 WHERE profile = ?').run(people.ann);
  ok('server: a friend who does not share workouts is not given away by their log', !(await past()).includes('ann'), await past());
  /* someone who was there, added afterwards (Marcus, 28 Dec) */
  const was = (back, name, on = true, who = 'me') => call(who, 'together', { action: 'was', date: plus(today, -back), handle: handles[name], on, kind: 'Legs', today });
  await settle(); const before = heard('bo').length;
  await was(1, 'bo'); await settle();
  ok('server: added to a day that has been, there for both, told once', (await past()).includes('-1:romi+bo') && (await past('bo')).includes('-1:me') && heard('bo').length === before + 1 && /added you/.test(heard('bo').at(-1)), `${await past()} | ${await past('bo')} | ${heard('bo')}`);
  await was(1, 'bo'); await settle();
  ok('server: twice says nothing more', heard('bo').length === before + 1);
  await was(6, 'romi'); await was(6, 'romi', false); await settle();
  ok('server: Undo leaves nothing and tells nobody', !(await past()).includes('-6') && !heard('romi').some((title) => /added you/.test(title)), `${await past()} | ${heard('romi')}`);
  await was(5, 'bo'); await settle();
  ok('server: also a day without a plan', (await past()).includes('-5:bo'), await past());
  ok('server: only friends, only days that have been', (await was(1, 'ann', true, 'bo')).status === 403 && (await was(0, 'bo')).status === 400);
  /* today: who really trained with you is added by itself, and someone added after you began is in at once (Marcus, 2 Jan) */
  const at = Date.now(), names = (list) => (list || []).map((handle) => Object.keys(handles).find((name) => handles[name] === handle)).sort().join(' ');
  const did = (who, lifts, ago = 0) => db.prepare('INSERT OR REPLACE INTO sessions (profile, date, data, updated, seq) VALUES (?, ?, ?, ?, 1)').run(people[who], today, JSON.stringify({ exercises: lifts.map((name) => ({ name, sets: [{ kg: '60', reps: '5' }] })) }), at - ago * 60000);
  const now = async (who) => names((await call(who, 'friends', { action: 'list', today })).data.withNow), add = (who, name, more = {}) => call(who, 'together', { action: 'add', there: true, date: today, today, handle: handles[name], kind: 'Push', ...more });
  const inIt = async (who) => { const plan = (await call(who, 'together', { action: 'list', today })).data.plans.find((one) => one.date === today); return plan ? plan.members.map((one) => `${one.me ? 'me' : one.name}${one.going === 'yes' ? '+' : ''}`).sort().join(' ') : ''; };
  db.prepare('UPDATE sharing SET workouts = 1').run(); await settle(); const quiet = heard('romi').length;
  did('me', ['Bench Press', 'Dip', 'Row']); did('romi', ['Bench Press', 'dip'], 20); did('ann', ['Bench Press', 'Squat'], 5); did('bo', ['Bench Press', 'Dip'], 90);
  ok('server: trained with you: two lifts the same within 45 minutes, nobody else', await now('me') === 'romi' && await now('romi') === 'me' && await now('ann') === '', `${await now('me')} | ${await now('romi')} | ${await now('ann')}`);
  db.prepare('UPDATE sharing SET workouts = 0 WHERE profile = ?').run(people.romi);
  ok('server: never someone who keeps their workouts to themselves', await now('me') === '' && await now('romi') === ''); db.prepare('UPDATE sharing SET workouts = 1').run();
  await add('me', 'romi', { auto: true }); await add('romi', 'me', { auto: true }); await settle();
  ok('server: added by itself, for both, one workout, nobody is told', await inIt('me') === 'me+ romi+' && await inIt('romi') === 'me+ me+' && heard('romi').length === quiet && await now('me') === '' && db.prepare('SELECT count(*) AS n FROM plans WHERE date = ?').get(today).n === 1, `${await inIt('me')} | ${await inIt('romi')} | ${heard('romi')}`);
  await add('me', 'bo', { auto: true }); ok('server: an app that asks for someone who did not is not believed', !(await inIt('me')).includes('bo'), await inIt('me'));
  const boHeard = heard('bo').length; await add('me', 'bo'); await settle();
  ok('server: added after you began: in at once for everyone, sees the others, told once', await inIt('bo') === 'me+ me+ romi+' && await inIt('romi') === 'bo+ me+ me+' && heard('bo').length === boHeard + 1, `${await inIt('bo')} | ${await inIt('romi')} | ${heard('bo')}`);
  /* in one workout, not friends: that day's sets and nothing else (Marcus's yes, 2 Jan) */
  const setsOf = async (who, name) => { const { data } = await call(who, 'together', { action: 'list', today }); return data.plans.find((one) => one.date === today)?.members.find((one) => one.handle === handles[name])?.day?.exercises.length || 0; };
  const list = (await call('bo', 'friends', { action: 'list', today })).data, later = (await call('bo', 'friends', { action: 'list', today: plus(today, 1) })).data.past.find((one) => one.date === today);
  ok('server: not friends, same workout: that day\'s sets, also the day after, nothing else of theirs', await setsOf('bo', 'romi') === 2 && await setsOf('bo', 'me') === 0 && later.guests?.length === 1 && later.guests[0].day.date === today && !list.friends.some((one) => one.handle === handles.romi), JSON.stringify(later));
  db.prepare('UPDATE sharing SET workouts = 0 WHERE profile = ?').run(people.romi); const kept = await setsOf('bo', 'romi'); db.prepare('UPDATE sharing SET workouts = 1').run();
  const say = (value) => { const row = db.prepare('SELECT id, rsvp FROM plans WHERE date = ?').get(today), rsvp = JSON.parse(row.rsvp); rsvp[people.romi] = value; db.prepare('UPDATE plans SET rsvp = ? WHERE id = ?').run(JSON.stringify(rsvp), row.id); };
  say('no'); const away = await setsOf('bo', 'romi'); say('yes');
  ok('server: never from someone who keeps them private or was not there', kept === 0 && away === 0, `${kept} ${away}`);
  const tomorrow = (await call('bo', 'friends', { action: 'list', today: plus(today, 1) })).data.past?.find((one) => one.date === today)?.names.sort().join(' ');
  ok('server: and it counts as trained together, for the late one too', tomorrow === 'me romi', tomorrow);
  await call('me', 'together', { action: 'remove', date: today, today, handle: handles.romi, undo: true }); await settle();
  ok('server: taken off, they stay off and hear nothing', !(await inIt('me')).includes('romi') && await now('me') === '' && await now('romi') === '' && heard('romi').length === quiet, `${await inIt('me')} | ${await now('me')} | ${heard('romi')}`);
  ok('server: nobody is shown to someone who is not their friend by themselves', (did('ann', ['Bench Press', 'Dip']), did('bo', ['Bench Press', 'Dip']), await now('ann')) === '', await now('ann'));
  ok('server: what you logged is as it was', JSON.parse(db.prepare('SELECT data FROM sessions WHERE profile = ? AND date = ?').get(people.me, today).data).exercises.length === 3);
  globalThis.setTimeout = real;
};

const phone = async () => {
  const browser = await chromium.launch(), shots = process.env.SHOTS;
  const today = new Date().toLocaleDateString('sv', { timeZone: 'Europe/Stockholm' });
  const names = ['Romi', 'Ann', 'Christoffer', 'Bo', 'Eva', 'Kim'], handle = (index) => String(index + 1).repeat(16);
  for (const [width, height] of [[393, 852], [1440, 900]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: shots ? 2 : 1, timezoneId: 'Europe/Stockholm', hasTouch: width < 700 });
    page.on('pageerror', (error) => ok(`${width}: no error on the page`, false, error.message));
    const sent = [];
    const plan = { id: 'p1', date: plus(today, 3), kind: 'Pull', by: 'me', mine: true, sent: true, edited: false, note: '', muscles: [], members: [{ me: true, going: 'yes', owner: true }, { handle: handle(0), name: 'Romi', going: 'yes' }] };
    const social = { me: { name: 'Test', handle: 'a'.repeat(16), shares: {} }, plans: [plan], requests: [], notices: [], friends: names.map((name, index) => ({ handle: handle(index), name, shares: { recovery: true, strength: true, workouts: true }, body: { kg: 75, sex: 'male', cm: 180, exact: true }, sessions: [], tops: [] })) };
    const sessions = [1, 3, 4, 8, 12].map((back) => ({ date: plus(today, -back), exercises: [{ name: 'Bench Press', sets: [{ kg: '100', reps: '5' }] }] }));
    await page.addInitScript((state) => { localStorage.setItem('exodia.v1', state); localStorage.setItem('exodia.highlightsSeen', 'x'); }, JSON.stringify({ version: 1, deviceId: 't', name: 'Test', started: true, sessions, bests: {}, log: [], body: { kg: 90, sex: 'male', cm: 185, age: 30 } }));
    await page.route('**/api/**', async (route) => {
      const url = route.request().url(); let answer = { admin: false, launched: ['friends'], cursor: 1, sessions: [], meta: null };
      if (url.includes('/api/friends')) answer = social;
      if (url.includes('/api/together')) {
        const body = route.request().postDataJSON(); sent.push(body); await new Promise((resolve) => setTimeout(resolve, 150));
        if (body.date === plan.date && body.action === 'add') plan.members.push({ handle: body.handle, name: names[Number(body.handle[0]) - 1], going: '' });
        if (body.date === plan.date && body.action === 'remove') plan.members = plan.members.filter((one) => one.handle !== body.handle);
        answer = { plan, plans: [plan] };
        if (body.action === 'was') answer.past = [{ date: body.date, names: ['Romi', 'Ann', ...(body.on ? ['Bo'] : [])], handles: [handle(0), handle(1), ...(body.on ? [handle(3)] : [])] }];
      }
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(answer) });
    });
    await page.goto(`${process.env.BASE}/#/`); await page.waitForTimeout(900);
    await page.evaluate((data) => { keepSocial(data); location.hash = '#/together'; }, social); await page.waitForTimeout(1200);
    const at = () => page.evaluate(() => { const top = (sel) => Math.round(document.querySelector(sel).getBoundingClientRect().top); const box = document.querySelector('.wnScroll'), left = box.getBoundingClientRect().left + 14, right = box.getBoundingClientRect().right - 14; const seen = [...box.children].filter((day) => { const rect = day.getBoundingClientRect(); return rect.left >= left - 1 && rect.right <= right + 1; }); return { who: top('.tgWho'), head: top('.tgHead'), days: top('.wnScroll'), what: top('.tgWhat'), send: top('.tgSendForm'), seen: seen.map((day) => day.dataset.date), at: Math.round(box.scrollLeft),  status: document.querySelector('.tgHead > :nth-child(2)')?.innerText.replace(/\s+/g, ' ') || '', over: document.documentElement.scrollWidth - innerWidth }; });
    const first = await at();
    if (shots) await page.screenshot({ path: `${shots}/plan-${width}.png` });
    ok(`${width}: who, headline, days, what to train, in that order`, first.who < first.head && first.head < first.days && first.days < first.what, JSON.stringify(first));
    ok(`${width}: seven days in view, today first`, first.seen.length === 7 && first.seen[0] === today, first.seen.join());
    ok(`${width}: nothing runs off the side`, first.over <= 0, String(first.over));
    const tap = (sel) => (width < 700 ? page.locator(sel).tap() : page.locator(sel).click());
    await tap(`.tgP[data-handle="${handle(2)}"]`); await page.waitForTimeout(500);
    const added = await at();
    if (shots) await page.screenshot({ path: `${shots}/added-${width}.png` });
    ok(`${width}: one tap adds and says so with Undo`, added.status === 'Christoffer added Undo' && sent.at(-1)?.action === 'add', `${added.status} | ${JSON.stringify(sent)}`);
    ok(`${width}: nothing moved`, ['who', 'head', 'days', 'what', 'send'].every((key) => added[key] === first[key]), `${JSON.stringify(first)} ${JSON.stringify(added)}`);
    await tap('[data-action="together-undo"]'); await page.waitForTimeout(500);
    ok(`${width}: Undo takes them off, quietly`, sent.at(-1).action === 'remove' && sent.at(-1).undo === true && await page.locator(`.tgP.on[data-handle="${handle(2)}"]`).count() === 0 && await page.locator('.tgAdded').count() === 0, JSON.stringify(sent));
    /* a friend, then quickly another day: the friend lands on the day they were tapped on */
    await page.evaluate(([who, date]) => { document.querySelector(`.tgP[data-handle="${who}"]`).click(); document.querySelector(`.tgP[data-handle="${who[0] === '2' ? '4'.repeat(16) : who}"]`).click(); document.querySelector(`.wnDay[data-date="${date}"]`).click(); }, [handle(1), today]); await page.waitForTimeout(900);
    ok(`${width}: a quick change of day sends nobody to the wrong day`, sent.slice(-2).every((body) => body.action === 'add' && body.date === plan.date), JSON.stringify(sent.slice(-2)));
    const moved = await at();
    ok(`${width}: the other day opens, the row of days stays`, moved.seen[0] === today && moved.days === first.days && await page.locator(`.wnDay.picked[data-date="${today}"]`).count() === 1, `${first.days} ${moved.days}`);
    /* later days and back through your history; a redraw keeps the place */
    await page.evaluate(() => { document.querySelector('.wnScroll').scrollBy({ left: -210 }); }); await page.waitForTimeout(500);
    const back = await at(); await page.evaluate(() => { view.together.show = 'focus'; render(); }); await page.waitForTimeout(200);
    ok(`${width}: earlier days a swipe away, a redraw keeps the place`, back.at < first.at - 60 && Math.abs((await at()).at - back.at) < 2, `${first.at} ${back.at} ${(await at()).at}`);
    await page.evaluate((date) => { document.querySelector(`.wnDay[data-date="${date}"]`).click(); }, plus(today, -1)); await page.waitForTimeout(500);
    ok(`${width}: a logged day opens under the days`, await page.locator('.wnScroll + .calDayCard').count() === 1);
    if (shots) await page.screenshot({ path: `${shots}/past-${width}.png` });
    /* a past day you trained together: a face on the closed day, the names on the open one, and nothing moves when they arrive */
    const heights = () => page.evaluate(() => [...document.querySelectorAll('.homePage .session')].map((one) => { const box = one.getBoundingClientRect(); return `${Math.round(box.top + scrollY)}/${Math.round(box.height)}`; }).join());
    await page.evaluate((date) => { view.open.clear(); view.open.add(date); location.hash = '#/'; }, plus(today, -4)); await page.waitForTimeout(900);
    const bare = await heights();
    await page.evaluate(([data, days]) => { keepSocial({ ...data, past: days }); render(); }, [social, [{ date: plus(today, -1), names: ['Romi'] }, { date: plus(today, -3), names: ['Romi', 'Ann'] }, { date: plus(today, -4), names: ['Romi', 'Ann', 'Bo'] }, { date: plus(today, -5), names: ['Romi'] }]]); await page.waitForTimeout(500);
    ok(`${width}: names that arrive move nothing`, bare === await heights(), `${bare} ${await heights()}`);
    const faces = await page.evaluate(() => [...document.querySelectorAll('.homePage .session:not(.open) .dayWith')].map((one) => one.title).join('|'));
    ok(`${width}: the face of who you trained with on closed past days`, faces === 'Trained with Romi|Trained with Romi and Ann', faces);
    /* everyone, in one line from left to right with room between, the letter in the middle of its circle (Marcus, 28 Dec) */
    const inLine = (where) => page.evaluate((sel) => { const row = document.querySelector(sel), boxes = [...row.querySelectorAll('.fav')].map((one) => one.getBoundingClientRect()); return { many: boxes.length, line: boxes.every((box, at) => !at || (Math.abs(box.top - boxes[0].top) < 0.5 && box.left - boxes[at - 1].right >= 5)), inside: boxes.at(-1).right <= innerWidth && boxes[0].left >= 0, round: boxes.every((box) => Math.abs(box.width - box.height) < 0.5), middle: [...row.querySelectorAll('.favName text')].every((text) => { const size = parseFloat(getComputedStyle(text).fontSize), spot = text.getStartPositionOfChar(0); return Math.abs(spot.y - 0.364 * size - text.ownerSVGElement.getBoundingClientRect().height / 2) < 0.1; }) }; }, where);
    const two = await inLine(`#session-${plus(today, -3)} .dayWith`);
    ok(`${width}: closed, both faces in one line with room between`, two.many === 2 && two.line && two.inside && two.round && two.middle, JSON.stringify(two));
    if (shots) await page.screenshot({ path: `${shots}/with-${width}.png` });
    await page.evaluate((date) => { view.open.clear(); render(); view.open.add(date); render(); }, plus(today, -4)); await page.waitForTimeout(300);
    const line = () => page.evaluate(() => document.querySelector('.homePage .session.open .dayVisitWords')?.textContent);
    ok(`${width}: opened, it says with whom`, await line() === 'With Romi, Ann and Bo', await line());
    const three = await inLine('.homePage .session.open .dayWith');
    ok(`${width}: opened, everyone's face in one line`, three.many === 3 && three.line && three.inside && three.round && three.middle, JSON.stringify(three));
    const calm = await heights(); await page.evaluate((date) => { view.editDay = date; render(); }, plus(today, -4)); await page.waitForTimeout(300);
    ok(`${width}: also while you edit`, await line() === 'With Romi, Ann and Bo', `${await line()} ${calm}`);
    /* its faces open that day in Train together; a tap there adds who was forgotten */
    const day = plus(today, -3);
    Object.assign(social, { was: true, past: [{ date: day, names: ['Romi', 'Ann'], handles: [handle(0), handle(1)] }] }); page.setDefaultTimeout(5000);
    await page.evaluate((data) => { view.editDay = null; view.open.clear(); keepSocial(data); render(); }, social); await page.waitForTimeout(300);
    await tap(`#session-${day} .dayWith`); await page.waitForTimeout(1000);
    const there = () => page.evaluate(() => ({ route: view.route, open: view.visitOpen, on: [...document.querySelectorAll('.tgP.on:not(.me) .tgName')].map((one) => one.textContent).join(), head: document.querySelector('.tgDay')?.innerText, what: document.querySelectorAll('.tgWhat').length, strip: Math.round(document.querySelector('.wnDay.picked').getBoundingClientRect().left) }));
    const opened = await there();
    ok(`${width}: the faces open that day in Train together`, opened.route === 'together' && opened.open === day && opened.on === 'Romi,Ann' && !opened.what && opened.strip > 0 && opened.strip < width, JSON.stringify(opened));
    if (shots) await page.screenshot({ path: `${shots}/was-${width}.png` });
    await tap(`.tgP[data-handle="${handle(3)}"]`); await page.waitForTimeout(500);
    const more = await there();
    ok(`${width}: a tap adds who was forgotten, with Undo`, more.on.split(',').sort().join() === 'Ann,Bo,Romi' && sent.at(-1).action === 'was' && sent.at(-1).date === day && sent.at(-1).on === true && more.strip === opened.strip && await page.locator('.tgUndo').count() === 1, `${JSON.stringify(more)} ${JSON.stringify(sent.at(-1))}`);
    await tap('[data-action="together-undo"]'); await page.waitForTimeout(500);
    ok(`${width}: Undo takes them off that day`, (await there()).on === 'Romi,Ann' && sent.at(-1).on === false, JSON.stringify(await there()));
    await page.close();
  }
  await browser.close();
};
(async () => { await server(); await phone(); console.log(process.exitCode ? 'Plan check failed.' : 'Plan check passed.'); process.exit(process.exitCode || 0); })();

// Clumsy-human logging checks (Marcus, 21 Dec: "click where humans probably won't click"). Each one is a bug found by
// tapping around like a hurried person at the gym, fixed in v734. Serves public/ itself, fakes /api/**, phone size, touch.
// Use: node tools/clumsy-check.cjs
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '../public');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer((request, response) => {
  let file = path.join(root, decodeURIComponent(request.url.split('?')[0]));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
  response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(response);
});
const iso = (offset) => { const day = new Date(Date.now() - offset * 86400000); return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`; };
const sets = (kg, reps, count) => Array.from({ length: count }, () => ({ kg: String(kg), reps: String(reps) }));
const past = Array.from({ length: 12 }, (_, index) => ({ date: iso(2 + index * 2), cardio: 0, exercises: [['Bench Press', 95], ['Squat', 130], ['Deadlift', 170]].map(([name, kg]) => ({ name, sets: sets(kg - index, 5, 3) })) }));
const stateWith = (today = [], name = 'Test') => JSON.stringify({ version: 1, deviceId: 'clumsy', name, started: true, bests: {}, body: { kg: 90, sex: 'male', cm: 185 }, sessions: [...(today.length ? [{ date: iso(0), cardio: 0, exercises: today }] : []), ...past], log: [] });
const KB = { exercises: [{ name: 'Kettlebell Swing', sets: sets(24, 10, 3) }], cardioMinutes: 0, engine: 'gemini' };
const api = (delay, calls) => async (route) => {
  const url = new URL(route.request().url());
  const reply = (body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }).catch(() => {});
  if (url.pathname === '/api/sync') return reply({ admin: false, cursor: 1, sessions: [], meta: null });
  if (url.pathname === '/api/parse') { calls.push(1); if (delay) await new Promise((done) => setTimeout(done, delay)); return reply(KB); }
  return reply({});
};
class Fail extends Error {}
const typeIn = async (page, text) => { await page.locator('#draft').tap({ force: true }); await page.waitForTimeout(120); await page.keyboard.type(text, { delay: 20 }); };
const tapTwice = async (page, selector, gap = 50) => { const box = await page.locator(selector).first().boundingBox(); for (let i = 0; i < 2; i += 1) { await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(gap); } };
const state = (page) => page.evaluate(() => ({ draft: view.draft, status: view.status, listening: view.listening, log: (state.log || []).map((entry) => entry.did.join(' ')), today: (state.sessions.find((session) => session.date === todayIso())?.exercises || []).map((exercise) => `${exercise.name}:${exercise.sets.map((set) => `${set.kg}x${set.reps}`).join(',')}`) }));

/* The phone hides the page, then closes it; the app opens again. */
const leave = async (page, context, base, calls) => {
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(400);
  const again = await context.newPage();
  await again.route('**/api/**', api(0, calls));
  await page.close();
  await again.goto(`${base}/#/`);
  await again.waitForTimeout(1500);
  return again;
};
const checks = [
  ['Fixing a set while a note lands: every digit stays in the set box, the box stays put', { delay: 1000, today: [{ name: 'Bench Press', sets: [{ kg: '100', reps: '5' }] }] }, async (page) => {
    await typeIn(page, 'kb swings 24kg 3 rounds of 10');
    await page.locator('.dock [data-action="send"]').first().tap({ force: true });
    await page.waitForTimeout(300);
    const kg = page.locator('input[data-field="kg"]').first();
    await kg.tap();
    await page.waitForTimeout(120); /* a tap puts the caret at the end 60 ms later */
    await page.keyboard.press('Control+A');
    const top = await kg.evaluate((box) => box.getBoundingClientRect().top);
    let most = 0;
    for (const digit of '1025') { await page.keyboard.type(digit); await page.waitForTimeout(400); most = Math.max(most, Math.abs(await page.evaluate(() => document.querySelector('input[data-field="kg"]').getBoundingClientRect().top) - top)); }
    const seen = await state(page);
    if (!seen.today.some((lift) => lift.startsWith('Bench Press:1025x5'))) throw new Fail(`bench reads ${seen.today.join(' ')}, box "${seen.draft}"`);
    if (seen.draft) throw new Fail(`digits went into the note box: "${seen.draft}"`);
    if (most > 16) throw new Fail(`the set box moved ${Math.round(most)} px while typing`);
  }],
  ['A number marked to be replaced stays marked when a note lands, so the new one replaces it', { delay: 1000, today: [{ name: 'Bench Press', sets: [{ kg: '100', reps: '5' }] }] }, async (page) => {
    await typeIn(page, 'kb swings 24kg 3 rounds of 10');
    await page.locator('.dock [data-action="send"]').first().tap({ force: true });
    await page.waitForTimeout(300);
    const kg = page.locator('input[data-field="kg"]').first();
    await kg.tap();
    await page.waitForTimeout(120); /* a tap puts the caret at the end 60 ms later */
    await page.keyboard.press('Control+A');
    const top = await kg.evaluate((box) => box.getBoundingClientRect().top);
    let most = 0; await page.waitForTimeout(1800);
    for (const digit of '1025') { await page.keyboard.type(digit); await page.waitForTimeout(400); most = Math.max(most, Math.abs(await page.evaluate(() => document.querySelector('input[data-field="kg"]').getBoundingClientRect().top) - top)); }
    const seen = await state(page);
    if (!seen.today.some((lift) => lift.startsWith('Bench Press:1025x5'))) throw new Fail(`bench reads ${seen.today.join(' ')}, box "${seen.draft}"`);
    if (seen.draft) throw new Fail(`digits went into the note box: "${seen.draft}"`);
    if (most > 16) throw new Fail(`the set box moved ${Math.round(most)} px while typing`);
  }],
  ['A note on its way survives the app closing and lands on reopen', { delay: 20000, multi: true }, async (page, context, base, calls) => {
    await typeIn(page, 'kb swings 24kg 3 rounds of 10');
    await page.locator('.dock [data-action="send"]').first().tap({ force: true });
    await page.waitForTimeout(600);
    const again = await context.newPage();
    await again.route('**/api/**', api(0, calls));
    await page.close();
    await again.goto(`${base}/#/`);
    await again.waitForTimeout(5000);
    const seen = await state(again);
    if (!seen.today.some((lift) => lift.startsWith('Kettlebell Swing'))) throw new Fail(`not landed after reopen: ${JSON.stringify(seen)}`);
  }],
  ['Half-typed text is still in the box after the app closes', { multi: true }, async (page, context, base, calls) => {
    await typeIn(page, 'bench 100x5 105x3 felt strong');
    const again = await context.newPage();
    await again.route('**/api/**', api(0, calls));
    await page.close();
    await again.goto(`${base}/#/`);
    await again.waitForTimeout(1500);
    const draft = await again.evaluate(() => document.getElementById('draft').value);
    if (draft !== 'bench 100x5 105x3 felt strong') throw new Fail(`box reads "${draft}"`);
  }],
  ['A double tap on send never starts the mic', {}, async (page) => {
    await typeIn(page, 'bench 100x5');
    await tapTwice(page, '.dock [data-action="send"]', 40);
    await page.waitForTimeout(600);
    const seen = await state(page);
    if (seen.listening || /microphone/i.test(seen.status)) throw new Fail(`the mic started: ${seen.status}`);
  }],
  ['A double tap on the mic leaves no Not logged line', {}, async (page) => {
    await page.locator('.dock [data-action="mic"]').first().tap();
    await page.waitForTimeout(40);
    await page.locator('.dock .promptButtons button').last().tap({ force: true }).catch(() => {});
    await page.waitForTimeout(1200);
    const seen = await state(page);
    if (seen.log.some((line) => /Not logged/.test(line))) throw new Fail(seen.log.join(' / '));
  }],
  ['pull ups 3x8 is 3 sets at bodyweight; squat 5x5 is 5 kg x 5; how do I delete a set? is answered, no AI', {}, async (page, context, base, calls) => {
    await typeIn(page, 'pull ups 3x8');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(600);
    await typeIn(page, 'squat 5x5');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(600);
    await typeIn(page, 'how do i delete a set?');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(600);
    const seen = await state(page);
    if (!seen.today.some((lift) => lift === 'Pull-Up:0x8,0x8,0x8')) throw new Fail(`pull ups read ${seen.today.join(' ')}`);
    if (!seen.today.some((lift) => lift === 'Squat:5x5')) throw new Fail(`squat reads ${seen.today.join(' ')}`);
    if (!/^Tap the pencil/.test(seen.log[0])) throw new Fail(`the question got "${seen.log[0]}"`);
    if (calls.length) throw new Fail(`${calls.length} AI calls`);
  }],
  ['bench 100*5 logs on the phone, no AI', {}, async (page, context, base, calls) => {
    await typeIn(page, 'bench 100*5');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);
    const seen = await state(page);
    if (calls.length || !seen.today.includes('Bench Press:100x5')) throw new Fail(`${calls.length} AI calls, today ${seen.today.join(' ')}`);
  }],
  ['A closed day shows its note\'s words', {}, async (page) => {
    await typeIn(page, '/note felt strong, slept 8h');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);
    await page.reload();
    await page.waitForTimeout(1500);
    const shown = await page.evaluate(() => [...document.querySelectorAll('.dayNoteMark')].map((mark) => mark.textContent).join(' '));
    if (!shown.includes('felt strong, slept 8h')) throw new Fail(`closed day shows "${shown}"`);
  }],
  ['"b" shows Bench Press with a space key; "Bench Press " offers last time\'s numbers', {}, async (page) => {
    await typeIn(page, 'b');
    await page.waitForTimeout(200);
    const first = await page.evaluate(() => document.querySelector('.promptMirror')?.innerText || '');
    if (!/ench Press\s*space/.test(first)) throw new Fail(`after b the box shows "${first}"`);
    await page.keyboard.type(' ');
    await page.waitForTimeout(200);
    const second = await page.evaluate(() => document.querySelector('.promptMirror')?.innerText || '');
    if (!/Bench Press 95x5\s*tap/.test(second)) throw new Fail(`after b space the box shows "${second}"`);
  }],
  /* 22 Dec: the whole app, not only notes. */
  ['A double tap on + Exercise or the menu does one thing, on + Set it adds two (Marcus, 22 Dec)', { today: [{ name: 'Bench Press', sets: sets(100, 5, 2) }, { name: 'Squat', sets: sets(140, 5, 1) }] }, async (page) => {
    const twice = async (selector) => { const button = page.locator(selector).first(); await button.scrollIntoViewIfNeeded(); await page.waitForTimeout(250); await tapTwice(page, selector, 110); await page.waitForTimeout(700); };
    await twice('[data-action="open-composer"]');
    const lifts = (await state(page)).today;
    if (lifts.length !== 2) throw new Fail(`+ Exercise twice logged a lift: ${lifts.join(' ')}`);
    await page.reload();
    await page.waitForTimeout(1200);
    await page.locator('[data-action="edit-day"]').first().tap();
    await page.waitForTimeout(600);
    await twice('[data-action="add-set"]');
    const count = (await state(page)).today.join(' ');
    if (count !== 'Bench Press:100x5,100x5,100x5,100x5 Squat:140x5') throw new Fail(`+ Set twice while editing: ${count}`);
    await page.evaluate(() => { location.hash = '#/trends'; });
    await page.waitForTimeout(1200);
    await twice('[data-action="open-menu"]');
    const hash = await page.evaluate(() => location.hash);
    if (hash !== '#/trends') throw new Fail(`the menu twice on Trends went to ${hash}`);
  }],
  ['A name being typed on a day is kept when the app goes away', { multi: true, today: [{ name: 'Bench Press', sets: sets(100, 5, 1) }] }, async (page, context, base, calls) => {
    await page.locator('[data-action="edit-day"]').first().tap();
    await page.waitForTimeout(400);
    await page.locator('.dayKindInput').first().tap();
    await page.keyboard.type('Heavy day');
    const again = await leave(page, context, base, calls);
    const label = await again.evaluate(() => sessionFor(todayIso()).label);
    if (label !== 'Heavy day') throw new Fail(`the day is called "${label}"`);
  }],
  ['The microphone is on only while the box listens: after Stop, x, a stop before it was ready, and the phone taking it', { name: 'Olle' }, async (page) => {
    const mic = page.locator('.dock [data-action="mic"]').first();
    await page.evaluate(() => { window.asked = []; window.slow = 0; const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = async (what) => { if (window.slow) await new Promise((done) => setTimeout(done, window.slow)); const stream = await real(what); window.asked.push(stream.getTracks()[0]); return stream; }; });
    const now = () => page.evaluate(() => ({ on: window.asked.filter((track) => track.readyState === 'live').length, asked: window.asked.length, listening: view.listening, status: view.status, kept: Boolean(view.voiceBlob) }));
    const want = async (what, wanted) => { const got = await now(); for (const key in wanted) if (got[key] !== wanted[key]) throw new Fail(`${what}: ${JSON.stringify(got)}`); };
    await mic.tap(); await page.waitForTimeout(1200); await want('listening', { on: 1, asked: 1, listening: true });
    await page.locator('[data-action="stop-mic"]').tap(); await page.waitForTimeout(500); await want('after Stop', { on: 0, listening: false, kept: true });
    await page.evaluate(() => { view.voiceBlob = null; render(); });
    await mic.tap(); await page.waitForTimeout(800); await want('second time', { on: 1, asked: 2, listening: true });
    await page.locator('[data-action="cancel-mic"]').tap(); await page.waitForTimeout(500); await want('after x', { on: 0, listening: false, kept: false });
    await page.evaluate(() => { window.slow = 900; });
    await mic.tap(); await page.waitForTimeout(300); await page.locator('[data-action="stop-mic"]').tap(); await page.waitForTimeout(1500); await want('stopped before it was ready', { on: 0, asked: 3, listening: false, status: '' });
    await page.evaluate(() => { window.slow = 0; });
    await mic.tap(); await page.waitForTimeout(1200);
    await page.evaluate(() => recording.recorder.stop()); await page.waitForTimeout(500); await want('the phone took it', { on: 0, listening: false, kept: true });
  }],
  ['On iPhone only a finished tap asks for the microphone, never a finger landing', { name: 'Olle', agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1' }, async (page) => {
    await page.evaluate(() => { window.asked = []; const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = (what) => { window.asked.push(window.event?.type); return real(what); }; });
    const box = await page.locator('.dock [data-action="mic"]').first().boundingBox(), touchPoints = [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }];
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints }); await page.waitForTimeout(250);
    const landed = await page.evaluate(() => window.asked.length);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(900);
    const seen = await page.evaluate(() => [window.asked.join(), Boolean(recording)]);
    if (landed || seen[0] !== 'click' || !seen[1]) throw new Fail(`asked ${landed} times on landing, then by "${seen[0]}", recording ${seen[1]}`);
  }],
  ['What was said before the app closed still goes to the AI', { multi: true }, async (page, context, base, calls) => {
    await page.locator('.dock [data-action="mic"]').first().tap();
    await page.waitForTimeout(2500);
    const again = await leave(page, context, base, calls);
    await again.waitForTimeout(8000);
    const seen = await state(again);
    if (!seen.today.some((lift) => lift.startsWith('Kettlebell Swing'))) throw new Fail(`nothing landed: ${JSON.stringify(seen)}`);
  }],
  ['A sync that never answers is given up and sent again', {}, async (page) => {
    let hung = 0, landed = 0;
    await page.route('**/api/sync', (route) => { if (!hung) { hung = 1; return; } if ((route.request().postDataJSON().changes || []).some((change) => change.data?.exercises.some((exercise) => exercise.name === 'Bench Press' && exercise.sets[0].kg === '101'))) landed += 1; route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ admin: false, cursor: 1, sessions: [], meta: null }) }); });
    await typeIn(page, 'bench 101x5');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(42000);
    if (!hung || !landed) throw new Fail(`hung ${hung}, sent again ${landed}`);
  }],
  ['Past midnight the page and the next note move to the new day', { clock: true }, async (page) => {
    await typeIn(page, 'bench 80x5');
    await page.keyboard.press('Enter');
    await page.clock.runFor(180000);
    await typeIn(page, 'squat 120x5');
    await page.keyboard.press('Enter');
    await page.clock.runFor(500);
    const seen = await state(page);
    if (seen.today.join() !== 'Squat:120x5') throw new Fail(`the new day has ${seen.today.join(' ') || 'nothing'}`);
  }],
  ['A whole new number typed after the old one takes its place; its end can still be changed (1 Jan)', { today: [{ name: 'Bench Press', sets: sets(100, 5, 2) }] }, async (page) => {
    const put = async (field, was, typed, want) => {
      await page.evaluate(([field, was]) => { document.activeElement?.blur(); numberAt = ''; for (const set of sessionFor(todayIso()).exercises[0].sets) set[field] = was; save(); render(); }, [field, was]);
      await page.locator(`.page input[data-field="${field}"][data-set="0"]`).first().tap(); await page.waitForTimeout(120); await page.keyboard.type(typed, { delay: 20 });
      const got = await page.evaluate((field) => sessionFor(todayIso()).exercises[0].sets[0][field], field); if (got !== want) throw new Fail(`${was}, typed ${typed}: ${got}, not ${want}`);
    };
    for (const one of [['kg', '100', '102.5', '102.5'], ['kg', '20', '25', '25'], ['kg', '97.5', '100', '100'], ['kg', '10', '0', '100'], ['kg', '100', '.5', '100.5'], ['reps', '5', '8', '8'], ['reps', '1', '2', '12']]) await put(...one);
  }],
  ['"100kg" in a kg box is 100', { today: [{ name: 'Bench Press', sets: sets(90, 5, 1) }] }, async (page) => {
    await page.locator('input[data-field="kg"]').first().tap();
    await page.keyboard.press('Control+A');
    await page.keyboard.type('100kg');
    const seen = await state(page);
    if (seen.today.join() !== 'Bench Press:100x5') throw new Fail(seen.today.join(' '));
  }],
  ['A weight far over your best is asked about, saved either way, no PR until you say so', {}, async (page) => {
    await page.evaluate(() => { view.launched = [...(view.launched || []), 'kgask']; });
    const look = () => page.evaluate(() => ({ ask: document.querySelector('[aria-label="Check the weight"]')?.innerText || '', pr: Boolean(view.toast?.pr), pills: document.querySelectorAll('.prPill').length, lifts: (state.sessions.find((session) => session.date === todayIso())?.exercises || []).map((item) => `${item.name}:${item.sets.map((set) => set.kg).join()}`).join(' ') }));
    const say = async (text) => { await typeIn(page, text); await page.keyboard.press('Enter'); await page.waitForTimeout(700); return look(); };
    let seen = await say('bench 1025x5');
    if (!/1025 kg/.test(seen.ask) || !/Make it 102.5/.test(seen.ask) || seen.pr || seen.lifts !== 'Bench Press:1025') throw new Fail(`bench 1025: ${JSON.stringify(seen)}`);
    await page.locator('[data-action="kg-fix"]').tap(); await page.waitForTimeout(700); seen = await look();
    if (seen.ask || seen.lifts !== 'Bench Press:102.5') throw new Fail(`made 102.5: ${JSON.stringify(seen)}`);
    seen = await say('squat 145x5');
    if (seen.ask) throw new Fail(`squat 145 is a real PR: ${JSON.stringify(seen)}`);
    seen = await say('deadlift 420x1');
    if (!/Change it/.test(seen.ask)) throw new Fail(`deadlift 420: ${JSON.stringify(seen)}`);
    await page.locator('[data-action="kg-right"]').tap(); await page.waitForTimeout(700); seen = await look();
    if (seen.ask || !/Deadlift:420/.test(seen.lifts)) throw new Fail(`420 is right: ${JSON.stringify(seen)}`);
    /* The same slip in a set box: asked once you leave the numbers. */
    const box = page.locator('input[data-field="kg"]').first(); await box.fill('1025'); await page.evaluate(() => document.activeElement.blur()); await page.waitForTimeout(700); seen = await look();
    if (!/1025 kg/.test(seen.ask)) throw new Fail(`1025 in the box: ${JSON.stringify(seen)}`);
    await box.fill('105'); await page.evaluate(() => document.activeElement.blur()); await page.waitForTimeout(700); seen = await look();
    if (seen.ask) throw new Fail(`still asking after 105: ${JSON.stringify(seen)}`);
  }],
  /* 28 Dec: how to keep Exodia on the Home Screen, after the first set, only for someone new on an iPhone who can do it, and gone for good once read */
  ['Someone new on an iPhone hears once how to keep Exodia on the Home Screen, after their first set', { name: 'Olle' }, async (page, context, base) => {
    await page.addInitScript(() => { Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1' }); if (sessionStorage.getItem('new')) return; sessionStorage.setItem('new', '1'); localStorage.removeItem('exodia.v1'); localStorage.removeItem('exodia.sync'); });
    const pill = () => page.evaluate(() => { const was = view.justAdded; const open = view.composer; view.justAdded = null; view.composer = false; const now = pillNow(); view.justAdded = was; view.composer = open; return now?.key || ''; });
    if (await pill() === 'home') throw new Fail('someone who was here before is told too');
    await page.goto('about:blank'); await page.goto(`${base}/#/`); await page.waitForSelector('#onboardName', { timeout: 8000 });
    await page.fill('#onboardName', 'Olle'); await page.fill('#onboardLast', 'Ny'); await page.locator('[data-action="onboard-start"]').tap(); await page.waitForFunction(() => state.started, null, { timeout: 8000 });
    if (await pill() === 'home') throw new Fail('told before the first set');
    await typeIn(page, 'bench 60x8'); await page.locator('.dock [data-action="send"]').first().tap({ force: true }); await page.waitForTimeout(900);
    if (await pill() !== 'home') throw new Fail(`after the first set: "${await pill()}"`);
    await page.evaluate(() => { view.justAdded = null; view.composer = false; render(); }); await page.waitForTimeout(700);
    await page.locator('.anatomyGo[data-pill="home"]').tap(); await page.waitForTimeout(500);
    if (!/Share.*Add to Home Screen/s.test(await page.locator('.newsCard[data-pill="home"]').innerText())) throw new Fail('the steps are not there');
    await page.locator('.newsCard[data-pill="home"] .newsHead').tap(); await page.waitForTimeout(500);
    if (await pill() === 'home') throw new Fail('it came back after it was read');
  }],
  /* 28 Dec: "0 of 5" said nothing to someone new */
  ['The Exodia card says what an Exodia is until your first one, and not while it is open', { name: 'Olle' }, async (page) => {
    const said = () => page.locator('.exoWhat').count();
    if (await said() !== 1) throw new Fail('no line without an Exodia');
    await page.locator('.exodiaCard .head').tap(); await page.waitForTimeout(400); if (await said()) throw new Fail('it stands there twice while the card is open');
    await page.locator('.exodiaCard .head').tap(); await page.waitForTimeout(400);
    const lift = (name, kg, count, reps = 3) => ({ name, sets: sets(kg, reps, count) });
    await page.evaluate((days) => { state.sessions = days; save(); render(); }, [{ date: iso(1), cardio: 30, exercises: [lift('Bench Press', 100, 3), lift('Barbell Curl', 40, 3, 8), lift('Squat', 140, 3)] }, { date: iso(3), cardio: 30, exercises: [lift('Bench Press', 100, 3), lift('Deadlift', 180, 3)] }]); await page.waitForTimeout(600);
    const hits = await page.evaluate(() => exodiaHistory().hits); if (!hits) throw new Fail('the made-up days are no Exodia');
    if (await said()) throw new Fail('still explained after the first Exodia');
  }],
  /* 28 Dec: a friend's own link (/join?by=…) makes you ask to be theirs, once, only when you are in and the server knows your name */
  ['An invite from a friend asks to be their friend once you are in, never before, and only once', { name: 'Olle' }, async (page, context, base) => {
    const by = 'd'.repeat(16), asks = []; let named = '';
    await page.route('**/api/features', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"launched":["friends"]}' }));
    await page.route('**/api/friends', (route) => { const body = JSON.parse(route.request().postData() || '{}'); if (body.action === 'ask') asks.push(body.handle); return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ friends: [], requests: [], notices: [], plans: [], people: [], asked: asks.map((handle) => ({ handle, name: 'Kim' })), me: { handle: 'b'.repeat(16), name: named } }) }); });
    await page.addInitScript(() => { if (sessionStorage.getItem('new')) return; sessionStorage.setItem('new', '1'); localStorage.removeItem('exodia.v1'); localStorage.removeItem('exodia.sync'); });
    await page.goto('about:blank'); await page.goto(`${base}/join?by=${by}&from=Kim`); await page.waitForSelector('#onboardName', { timeout: 8000 });
    const greeted = () => page.locator('.onboardFrom').allInnerTexts(); if (!/Kim invited you/.test((await greeted()).join().replace(/\s+/g, ' '))) throw new Fail(`the welcome page says: ${(await greeted()).join() || 'nobody'}`);
    const load = async () => { await page.evaluate(() => loadSocial()); await page.waitForTimeout(400); };
    await load(); if (asks.length) throw new Fail('asked before they were in');
    await page.reload(); await page.waitForSelector('#onboardName', { timeout: 8000 });
    await page.fill('#onboardName', 'Olle'); await page.fill('#onboardLast', 'Ny'); await page.locator('[data-action="onboard-start"]').tap(); await page.waitForFunction(() => state.started, null, { timeout: 8000 });
    named = 'Olle Ny'; await load(); await load();
    if (asks.join() !== by) throw new Fail(`asked: ${asks.join() || 'nobody'}`);
  }],
  /* 27 Dec: a new friend typed three lifts at the start, added a workout, and the three were gone; Undo did nothing and the log never had them. */
  ['Lifts typed at the start stay when a workout is added, stand in the log, and Undo works, also after a reload', { name: 'Olle' }, async (page, context, base) => {
    let answer = {};
    await page.route('**/api/parse', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ exercises: [], engine: 'gemini', ...answer }) }));
    const open = async () => { await page.goto('about:blank'); await page.goto(`${base}/#/`); };
    await page.addInitScript(() => { if (sessionStorage.getItem('new')) return; sessionStorage.setItem('new', '1'); localStorage.removeItem('exodia.v1'); localStorage.removeItem('exodia.sync'); });
    await open(); await page.waitForSelector('#onboardName', { timeout: 8000 });
    await page.fill('#onboardName', 'Olle'); await page.fill('#onboardLast', 'Ny'); await page.fill('input[aria-label*="Bodyweight"]', '82');
    for (const [lift, kg] of [['Squat', '140'], ['Bench', '100'], ['Deadlift', '180']]) await page.fill(`input[aria-label*="Best ${lift}"]`, kg);
    await page.locator('[data-action="onboard-start"]').tap(); await page.waitForFunction(() => state.started, null, { timeout: 8000 }); await page.waitForTimeout(900);
    const START = 'Squat:140x1 Bench Press:100x1 Deadlift:180x1', day = async () => (await state(page)).today.join(' ');
    const said = async (text, result) => { answer = result; await typeIn(page, text); await page.locator('.dock [data-action="send"]').first().tap({ force: true }); await page.waitForTimeout(1500); };
    if (await day() !== START) throw new Fail(`at the start: ${await day()}`);
    /* 28 Dec: "New: steer with your hands" stood over the box of someone who had joined a minute ago, when everything is new */
    if (await page.evaluate(() => { const was = view.justAdded; view.justAdded = null; const pill = pillNow(); view.justAdded = was; return kept('exodia.highlightsSeen').split(',').length !== HIGHLIGHTS.length || pill?.key === 'news'; })) throw new Fail('someone new is told what is new');
    if (!/Added Squat.*Bench Press.*Deadlift/.test((await state(page)).log.join())) throw new Fail(`not in the log: ${(await state(page)).log.join()}`);
    await page.evaluate(() => { undoStep(); render(); });
    if (await day() !== START) throw new Fail(`Undo took the first lifts: ${await day()}`);
    const today = iso(0);
    await said('did squat three sets of five on 100', { replace: [{ date: today, exercise: 'Squat', sets: sets(100, 5, 3) }] });
    if (await day() !== 'Squat:140x1,100x5,100x5,100x5 Bench Press:100x1 Deadlift:180x1') throw new Fail(`replace nobody asked for: ${await day()}`);
    await said('leg press two hundred for three tens', { exercises: [{ name: 'Leg Press', sets: sets(200, 10, 3) }], remove: [{ date: today }] });
    if (!/Squat:140x1.*Deadlift:180x1 Leg Press:200x10/.test(await day())) throw new Fail(`remove nobody asked for: ${await day()}`);
    await said('change the squats to one fifty please', { replace: [{ date: today, exercise: 'Squat', sets: sets(150, 1, 1) }] });
    if (!/^Squat:150x1 Bench/.test(await day())) throw new Fail(`a change he asked for: ${await day()}`);
    await open(); await page.waitForFunction(() => typeof undoStep === 'function' && document.getElementById('draft'), null, { timeout: 8000 });
    await page.evaluate(() => { undoStep(); render(); });
    if (!/^Squat:140x1,100x5,100x5,100x5 Bench/.test(await day())) throw new Fail(`Undo after a reload: ${await day()}`);
    await said('remove everything i did here', { remove: [{ date: today }] });
    if (await day()) throw new Fail(`still there: ${await day()}`);
    await page.locator('.toast [data-action="undo-change"]').tap(); await page.waitForTimeout(500);
    if (!/^Squat:140x1/.test(await day())) throw new Fail(`Undo after remove: ${await day()}`);
  }]
];

(async () => {
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  let failed = 0;
  const list = checks.filter(([name]) => !process.env.ONLY || name.includes(process.env.ONLY)); let next = 0; /* three at a time: they mostly wait */
  await Promise.all([0, 1, 2].map(async () => { while (next < list.length) {
    const [name, options, run] = list[next++];
    const context = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, serviceWorkers: 'block', ...(options.agent ? { userAgent: options.agent } : {}) });
    await context.grantPermissions(['microphone']).catch(() => {});
    await context.route((url) => !url.href.startsWith(base), (route) => route.abort());
    await context.addInitScript((saved) => { if (!localStorage.getItem('clumsy.init')) { localStorage.setItem('exodia.v1', saved); localStorage.setItem('clumsy.init', '1'); } }, stateWith(options.today, options.name));
    const page = await context.newPage();
    const calls = [];
    if (options.clock) { const late = new Date(); late.setHours(23, 58, 0, 0); await page.clock.install({ time: late }); }
    await page.route('**/api/**', api(options.delay || 0, calls));
    await page.goto(`${base}/#/`);
    await page.waitForFunction(() => typeof view !== 'undefined' && document.getElementById('draft'), null, { timeout: 10000 });
    await page.waitForTimeout(1000);
    try { await run(page, context, base, calls); console.log(`ok   ${name}`); } catch (error) { failed += 1; console.log(`FAIL ${name}: ${error.message.split('\n')[0]}`); }
    await context.close().catch(() => {});
  } }));
  await browser.close();
  server.close();
  if (failed) { console.log(`\n${failed} clumsy check${failed > 1 ? 's' : ''} failed.`); process.exit(1); }
  console.log(`\n${process.env.ONLY ? 'The chosen' : `All ${checks.length}`} clumsy checks passed.`);
})();

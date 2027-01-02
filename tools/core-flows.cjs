// Core flows: the few things that must never break. Runs after every push to main (.github/workflows/core-flows.yml);
// a failure reverts that commit. Serves public/ itself and fakes /api/**, so it needs no keys and no network.
// Use: node tools/core-flows.cjs          (needs the playwright npm package with chromium and webkit installed)
//      ONLY=webkit node tools/core-flows.cjs   (one engine)
//      PUBLIC=/some/copy/public node tools/core-flows.cjs   (test another copy of the app)
const { chromium, webkit } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.resolve(process.env.PUBLIC || path.join(__dirname, '../public'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };
const server = http.createServer((request, response) => {
  const url = decodeURIComponent(request.url.split('?')[0]);
  let file = path.join(root, url);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
  response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(response);
});

const iso = (offset) => {
  const day = new Date(Date.now() - offset * 86400000);
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
};
const sets = (kg, reps, count) => Array.from({ length: count }, () => ({ kg: String(kg), reps: String(reps) }));
// Ten earlier days of the big three, nothing today: Quick add has lifts to offer and today starts empty.
const past = Array.from({ length: 10 }, (_, index) => ({
  date: iso(2 + index * 2),
  cardio: 0,
  exercises: [['Bench Press', 95], ['Squat', 130], ['Deadlift', 170]].map(([name, kg]) => ({ name, sets: sets(kg - index, 5, 3) }))
}));
const stateWith = (today = [], log = []) => JSON.stringify({ version: 1, deviceId: 'core-flows', name: 'Test', started: true, bests: {}, body: { kg: 90, sex: 'male' }, sessions: [...(today.length ? [{ date: iso(0), cardio: 0, exercises: today }] : []), ...past], log });

// Shapes as src/worker.js sends them.
const BENCH = { exercises: [{ name: 'Bench Press', sets: sets(100, 5, 3) }], cardioMinutes: 0, engine: 'claude' };
const api = (options = {}) => async (route) => {
  const request = route.request();
  const url = new URL(request.url());
  const reply = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  if (url.pathname === '/api/sync') return reply({ admin: Boolean(options.admin), cursor: 1, sessions: [], meta: null });
  if (url.pathname === '/api/parse') return options.parse ? reply(...options.parse) : reply(BENCH);
  if (url.pathname === '/api/add') return reply({ added: [{ date: iso(0), sets: 3 }], unclear: '', failed: 0, sessions: [{ date: iso(0), cardio: 0, exercises: BENCH.exercises }] });
  if (url.pathname === '/api/admin') {
    if (request.method() === 'POST') {
      options.adminPosts?.push(request.postDataJSON());
      return reply({ ok: true, url: '', account: 1 });
    }
    return reply({ builders: [{ slot: 1, ready: true }], builder: 1, commands: [], feedback: [] });
  }
  return reply({});
};

class Fail extends Error {}
const until = async (page, what, test, timeout = 5000) => {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    last = await test().catch((error) => ({ error: error.message }));
    if (last === true) return;
    await page.waitForTimeout(50);
  }
  throw new Fail(`${what}${last && last !== false ? ` (saw: ${JSON.stringify(last).slice(0, 300)})` : ''}`);
};

// Phone taps with a real touch, the computer clicks; both type with the keyboard.
const press = (setup, locator) => (setup.touch ? locator.tap() : locator.click());
const typeInBox = async (page, setup, text) => {
  const box = page.locator('#draft');
  if (setup.touch) await box.tap({ force: true });
  else await box.click({ force: true });
  await until(page, '#draft did not take focus', () => page.evaluate(() => document.activeElement?.id === 'draft'), 2000);
  await page.keyboard.type(text);
};
const send = async (page, setup) => {
  if (setup.touch) await press(setup, page.locator('.dock [data-action="send"]').first());
  else await page.keyboard.press('Enter');
};
const todaySets = (page, name) => page.evaluate((name) => {
  const session = state.sessions.find((item) => item.date === todayIso());
  return (session?.exercises || []).filter((exercise) => exercise.name === name).flatMap((exercise) => exercise.sets).map((set) => `${set.kg}x${set.reps}`);
}, name);

const checks = [
  // Marcus, 2 Dec: Enes's Advanced chest showed in Marcus's Intermediate purple. A friend's figure must take the friend's
  // own levels, never your level-ups (held colours) or your open clock, however deep remember() has run inside.
  ['A friend\'s figure shows their own levels, never yours', {}, async (page) => {
    const seen = await page.evaluate(() => {
      try { localStorage.setItem('exodia.tiers', JSON.stringify(Object.fromEntries(MUSCLES.map(([key]) => [key, 1])))); } catch {}
      state.levelsSeen = Object.fromEntries(MUSCLES.map(([key]) => [key, 1]));
      const friend = { handle: 'ffffffffffffffff', name: 'Friend', shares: { strength: true }, body: { kg: 80, sex: 'male', cm: 180 }, sessions: [], tops: [{ name: 'Bench Press', date: todayIso(), set: { kg: 150, reps: 5 } }] };
      view.friendStates = new Map();
      view.growOpen = 'me';
      const person = friendState(friend);
      return asPerson(person, () => {
        const levels = muscleLevels();
        const figure = body3dPerson('me', 'Friend', 180, strengthColour, strengthLabel);
        return { friend: asFriend, chest: levels.chest, figure: figure.muscles.chest.level, colour: figure.muscles.chest.color === strengthColour('chest', levels.chest), clock: growOn() };
      });
    });
    if (!seen.friend) throw new Fail('asFriend was off inside asPerson after remember() ran');
    if (Math.abs(seen.figure - seen.chest) > 1e-9 || !seen.colour) throw new Fail(`friend's chest is ${seen.chest.toFixed(2)} but the figure shows ${seen.figure}`);
    if (seen.clock) throw new Fail('your open clock showed on a friend\'s page');
    const after = await page.evaluate(() => asFriend);
    if (after) throw new Fail('asFriend stayed on after asPerson');
  }],
  ['Typed workout logs 3 sets of Bench Press 100x5', {}, async (page, setup) => {
    await typeInBox(page, setup, 'bench 100 for 5, 3 sets');
    await page.keyboard.press('Enter');
    await until(page, 'today should have Bench Press 100x5 three times', async () => {
      const got = await todaySets(page, 'Bench Press');
      return got.length === 3 && got.every((set) => set === '100x5') ? true : got;
    });
  }],
  ['Typing kg then tapping reps keeps focus on reps, nothing in #draft', { today: [{ name: 'Bench Press', sets: [{ kg: '', reps: '' }] }] }, async (page, setup) => {
    const kg = page.locator('input[data-field="kg"][data-exercise="0"][data-set="0"]').first();
    const reps = page.locator('input[data-field="reps"][data-exercise="0"][data-set="0"]').first();
    await kg.waitFor({ state: 'visible', timeout: 5000 });
    await press(setup, kg);
    await until(page, 'kg box did not take focus', () => kg.evaluate((input) => input === document.activeElement), 2000);
    await page.keyboard.type('100');
    await press(setup, reps);
    await until(page, 'focus should be on the reps box after tapping it', () => page.evaluate(() => document.activeElement?.dataset?.field === 'reps' || `focus on ${document.activeElement?.id || document.activeElement?.dataset?.field || document.activeElement?.tagName}`), 2000);
    await page.keyboard.type('5');
    await page.waitForTimeout(150);
    const seen = await page.evaluate(() => ({ focus: document.activeElement?.dataset?.field || document.activeElement?.id || document.activeElement?.tagName, kg: document.querySelector('input[data-field="kg"][data-exercise="0"][data-set="0"]')?.value, reps: document.querySelector('input[data-field="reps"][data-exercise="0"][data-set="0"]')?.value, draft: document.getElementById('draft')?.value ?? '' }));
    if (/\d/.test(seen.draft)) throw new Fail(`digits went into #draft: "${seen.draft}"`);
    if (seen.focus !== 'reps') throw new Fail(`focus left the reps box while typing (now on ${seen.focus})`);
    if (seen.kg !== '100' || seen.reps !== '5') throw new Fail(`set boxes should read 100 and 5, read "${seen.kg}" and "${seen.reps}"`);
  }],
  ['Quick add shows Bench Press and Import, tapping a lift adds it', {}, async (page, setup) => {
    await press(setup, page.locator('[data-action="open-quick"]').first());
    const quick = page.locator('.quickAdd');
    await until(page, 'Quick add panel did not open', () => quick.first().isVisible());
    const bench = quick.locator('[data-action="pick"][data-name="Bench Press"]').first();
    await until(page, 'Quick add has no visible Bench Press', () => bench.isVisible());
    await until(page, 'Quick add has no visible Import', () => quick.locator('[data-action="pick-file"]', { hasText: 'Import' }).first().isVisible());
    await press(setup, bench);
    await until(page, 'tapping Bench Press in Quick add did not add it to today', async () => (await todaySets(page, 'Bench Press')).length > 0);
  }],
  // Marcus has asked for this many times and it was undone again and again (v352, v539, v540): + opens Quick add with
  // the lifts filling the panel and only a peek of the log above, and it stays open while you tap lift after lift.
  ['Plus: lifts fill the panel, the log only peeks; tapping a lift shows last time in grey, nothing logged, Undo in the top bar of its day', { log: Array.from({ length: 8 }, (_, index) => ({ at: Date.now() - (index + 1) * 3600000, said: `bench 100 for 5 note ${index}`, did: ['Added Bench Press 1 set to Today'] })) }, async (page, setup) => {
    await press(setup, page.locator('[data-action="open-quick"]').first());
    await until(page, 'Quick add panel did not open', () => page.locator('.dock .sheet .quickAdd').first().isVisible());
    await page.waitForTimeout(1000);
    const layout = () => page.evaluate(() => {
      const body = document.querySelector('.dock .sheetBody');
      const quick = body?.querySelector('.quickAdd');
      if (!body || !quick) return null;
      const box = body.getBoundingClientRect();
      const shown = [...quick.querySelectorAll('.picks .pick')].filter((pick) => { const r = pick.getBoundingClientRect(); return r.top >= box.top - 1 && r.bottom <= box.bottom + 1; }).length;
      return { peek: Math.round(quick.getBoundingClientRect().top - box.top), shown, top: Math.round(quick.getBoundingClientRect().top) };
    });
    const first = await layout();
    if (!first) throw new Fail('no Quick add inside the panel');
    if (first.peek > 130) throw new Fail(`the log takes ${first.peek}px above Quick add; it should only peek (130px at most)`);
    if (first.shown < 6) throw new Fail(`only ${first.shown} Quick add buttons fully in view; the lifts should fill the panel (6 or more)`);
    // Tapping a lift (Marcus, 28 Nov): the panel steps aside, the lift is in view, last time's set in grey until you tap it (2 Jan), and
    // Undo sits next to its name and takes it off again.
    await press(setup, page.locator('.quickAdd [data-action="pick"][data-name="Squat"]').first());
    await until(page, 'tapping Squat did not add it to today', async () => (await todaySets(page, 'Squat')).length > 0);
    await page.waitForTimeout(500);
    const seen = await page.evaluate(() => {
      const box = document.querySelector('.session.open .lastTap');
      const lift = box?.closest?.('.exercise');
      const dock = document.querySelector('.dock')?.getBoundingClientRect().top || innerHeight;
      const r = lift?.getBoundingClientRect();
      return { logged: sessionSets(sessionFor(todayIso())), name: lift?.querySelector('.exNameText')?.textContent || '', inView: Boolean(r && r.top >= 40 && r.top < dock), undo: Boolean(lift?.closest('.session')?.querySelector('.headRow .dayUndo')), open: Boolean(document.querySelector('.dock .sheet:not(.leaving) .quickAdd')) };
    });
    if (seen.open) throw new Fail('Quick add stayed open over the lift you just tapped');
    if (seen.logged || seen.name !== 'Squat') throw new Fail(`after tapping Squat ${seen.logged} sets are logged and the grey set is of ${seen.name || 'no lift'}`);
    if (!seen.inView) throw new Fail('the added Squat is not in view');
    if (!seen.undo) throw new Fail('no Undo in the top bar of the day Squat was added to');
    await press(setup, page.locator('.headRow .dayUndo').first());
    await until(page, 'Undo did not take Squat off', async () => (await todaySets(page, 'Squat')).length === 0);
  }],
  ['Import opens the file picker', {}, async (page, setup) => {
    await press(setup, page.locator('[data-action="open-quick"]').first());
    const pick = page.locator('.quickAdd [data-action="pick-file"]').first();
    await until(page, 'Import button not visible in Quick add', () => pick.isVisible());
    const chooser = page.waitForEvent('filechooser', { timeout: 3000 }).catch(() => null);
    await press(setup, pick);
    if (!(await chooser)) throw new Fail('tapping [data-action="pick-file"] did not open a file chooser');
  }],
  ['/admin test sends one request to the builder and shows it', { admin: true }, async (page, setup, options) => {
    await until(page, 'sync with admin:true did not make this device admin', () => page.evaluate(() => view.isAdmin === true));
    await typeInBox(page, setup, '/admin test');
    await send(page, setup);
    await until(page, 'no POST to /api/admin after sending "/admin test"', async () => options.adminPosts.length > 0 || 0);
    await page.waitForTimeout(400);
    if (options.adminPosts.length !== 1) throw new Fail(`expected exactly 1 POST to /api/admin, got ${options.adminPosts.length}: ${JSON.stringify(options.adminPosts)}`);
    if (options.adminPosts[0]?.claude !== 'test') throw new Fail(`POST body should be {"claude":"test"}, was ${JSON.stringify(options.adminPosts[0])}`);
    await until(page, 'the request "test" does not show in the chat', () => page.locator('.bubbleIn', { hasText: /^\s*(\/admin\s+)?test\s*$/ }).first().isVisible());
  }],
  ['Shortcuts: "L " completes to Lat Pulldown in clay, one Backspace gives back L, every shortcut completes', {}, async (page, setup) => {
    await typeInBox(page, setup, 'L ');
    const box = () => page.evaluate(() => {
      const draft = document.getElementById('draft');
      const mirror = document.querySelector('.promptMirror');
      return { value: draft.value, caret: draft.selectionStart, clay: [...(mirror?.querySelectorAll('.slashCmd') || [])].map((span) => span.textContent), shown: mirror ? getComputedStyle(mirror).display : '', mirrorText: (mirror?.textContent || '').replace(/\u200b/g, ''), see: getComputedStyle(draft).color };
    });
    let seen = await box();
    if (seen.value !== 'Lat Pulldown ' || seen.caret !== 13) throw new Fail(`"L " should become "Lat Pulldown " with the caret at 13, was "${seen.value}" at ${seen.caret}`);
    if (seen.clay.join() !== 'Lat Pulldown' || seen.shown !== 'block' || seen.mirrorText !== seen.value) throw new Fail(`completed name should show in clay over the box: ${JSON.stringify(seen)}`);
    await page.keyboard.press('Backspace');
    seen = await box();
    if (seen.value !== 'L' || seen.caret !== 1 || seen.clay.length) throw new Fail(`one Backspace should give back "L" (caret 1, no clay), was ${JSON.stringify(seen)}`);
    await page.keyboard.type(' 12');
    seen = await box();
    if (seen.value !== 'L 12') throw new Fail(`after taking it back, "L 12" should stay as typed, was "${seen.value}"`);
    const [shortcuts, glued] = await page.evaluate(() => [SHORTCUTS, [...SHORTCUT_NO_SPACE]]);
    for (const [short, name] of Object.entries(shortcuts)) {
      if (glued.includes(short)) continue; /* DB, SL… complete only glued to a weight ("db row 30x10" stays) */
      await page.evaluate(() => { const draft = document.getElementById('draft'); draft.value = ''; draft.dispatchEvent(new Event('input', { bubbles: true })); });
      await page.keyboard.type(`${short} 100 5`);
      seen = await box();
      if (seen.value !== `${name} 100 5` || seen.clay.join() !== name) throw new Fail(`"${short} " should complete to ${name}, was ${JSON.stringify(seen)}`);
    }
  }],
  ['Shortcut B120 sends as Bench Press 120x1, S140 5 as Squat 140x5', {}, async (page, setup) => {
    await typeInBox(page, setup, 'B120');
    await send(page, setup);
    await until(page, 'today should have Bench Press 120x1', async () => {
      const got = await todaySets(page, 'Bench Press');
      return got.join() === '120x1' ? true : got;
    });
    await typeInBox(page, setup, 'S140 5');
    await send(page, setup);
    await until(page, 'today should have Squat 140x5', async () => {
      const got = await todaySets(page, 'Squat');
      return got.join() === '140x5' ? true : got;
    });
  }],
  ['A note the server cannot read (502) says Not logged', { parse: [{ error: 'The AI could not read that note. Try again, or type it.', transcript: '' }, 502] }, async (page, setup) => {
    await typeInBox(page, setup, 'did some yoga and stretching after work');
    await send(page, setup);
    await until(page, '"Not logged" did not show after a 502', () => page.locator('.bubbleOut', { hasText: 'Not logged' }).first().isVisible(), 6000);
    const text = await page.evaluate(() => document.body.innerText);
    if (/lands by itself/i.test(text)) throw new Fail('page still says "lands by itself" after the server gave up (502)');
  }]
];

const SETUPS = [
  { name: 'webkit phone 393', engine: webkit, viewport: { width: 393, height: 852 }, touch: true },
  { name: 'chromium desktop 1440', engine: chromium, viewport: { width: 1440, height: 900 }, touch: false }
].filter((setup) => setup.engine !== webkit || fs.existsSync(webkit.executablePath()) || console.log('No Safari engine for Playwright here: tools/safari-check.cjs covers it.'))
  .filter((setup) => !process.env.ONLY || setup.name.includes(process.env.ONLY));

const runCheck = async (context, base, setup, [name, config, run]) => {
  const options = { ...config, adminPosts: [] };
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/api/**', api(options));
  await page.addInitScript((saved) => localStorage.setItem('exodia.v1', saved), stateWith(config.today, config.log));
  try {
    const crashed = new Promise((resolve) => page.once('pageerror', resolve));
    await page.goto(`${base}/#/`);
    const loaded = await Promise.race([page.locator('#draft').waitFor({ state: 'attached', timeout: 8000 }).then(() => true), crashed.then(() => false)]);
    if (!loaded) return { why: `app did not start: ${errors[0]}`, dead: true };
    await run(page, setup, options);
    return null;
  } catch (error) {
    const why = error instanceof Fail ? error.message : `step failed: ${error.message.split('\n')[0]}`;
    return { why: `${why}${errors.length ? `\n      page errors: ${errors.slice(0, 3).join(' | ')}` : ''}` };
  } finally {
    await page.close();
  }
};

(async () => {
  const started = Date.now();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const failures = [];
  await Promise.all(SETUPS.map(async (setup) => {
    const browser = await setup.engine.launch();
    const context = await browser.newContext({ viewport: setup.viewport, hasTouch: setup.touch, isMobile: false, serviceWorkers: 'block' });
    // Nothing leaves the machine: anything not on the test server is cut off.
    await context.route((url) => !url.href.startsWith(base), (route) => route.abort());
    for (const check of checks) {
      const at = Date.now();
      let failed = await runCheck(context, base, setup, check);
      // One retry on a fresh page, so a slow runner never reverts a good commit.
      if (failed && !failed.dead) failed = await runCheck(context, base, setup, check);
      if (failed?.dead) {
        console.log(`FAIL [${setup.name}] App starts\n      ${failed.why}`);
        failures.push({ check: 'App starts', setup: setup.name, why: failed.why });
        break;
      }
      const line = `${failed ? 'FAIL' : 'ok  '} [${setup.name}] ${check[0]} (${Date.now() - at} ms)`;
      console.log(failed ? `${line}\n      ${failed.why}` : line);
      if (failed) failures.push({ check: check[0], setup: setup.name, why: failed.why });
    }
    await browser.close();
  }));
  server.close();
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  if (failures.length) {
    console.log(`\n${failures.length} core flow${failures.length === 1 ? '' : 's'} broke (${seconds} s).`);
    console.log(`First failure: ${failures[0].check} [${failures[0].setup}]`);
    process.exit(1);
  }
  console.log(`\nAll ${checks.length * SETUPS.length} core flow checks passed (${seconds} s).`);
})().catch((error) => {
  console.log(`FAIL core-flows itself crashed: ${error.stack || error.message}`);
  console.log('First failure: core-flows script');
  process.exit(1);
});

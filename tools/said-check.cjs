// Your own old words, tapped (Marcus, 27 Dec: "clicking on an old prompt, you should get options"): Copy, Edit, Put in box, Do it again.
// The same in the Log and in the panel over the box; nothing above moves, nothing is logged until you say so, and once is once.
// Use: sh tools/with-server.sh node tools/said-check.cjs [folder for pictures]
const { chromium } = require('playwright');
const iso = (back) => { const day = new Date(Date.now() - back * 86400000); return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`; };
const PICTURES = process.argv[2], T = Date.now() - 3 * 86400000;
const log = [
  { at: T + 6000, said: 'plank 1 min', did: ['Added Plank to Today'], by: 'phone' },
  { at: T + 5000, said: 'blorp 12', did: ["Didn't understand: blorp."], by: 'gemini-3.5-flash-lite' },
  { at: T + 4000, said: '93 kg', did: ['Bodyweight 93 kg on 24 Dec'], by: 'phone' },
  { at: T + 3000, said: 'Pasted from a spreadsheet · 40 rows', did: ['Added 12 days'] },
  { at: T + 2000, said: 'Fix: squat 140x5', did: ['Squat is now 140 x 5'], by: 'gemini-3.5-flash-lite', raw: '{}' },
  { at: T + 1000, said: 'bench 100x5, 105x3', did: ['Added Bench Press 2 sets to 24 Dec'], by: 'phone' }
];
class Fail extends Error {}
const is = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Fail(`${what}: ${JSON.stringify(got)}, should be ${JSON.stringify(want)}`); };
(async () => {
  const browser = await chromium.launch();
  const open = async ({ hash = '#/log', width = 393, scale = 1, today = [], admin = false, night = false, more = {} } = {}) => {
    const context = await browser.newContext({ viewport: { width, height: 852 }, hasTouch: width < 1000, isMobile: width < 1000, deviceScaleFactor: scale, permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await context.newPage();
    page.errors = []; page.asked = [];
    page.on('pageerror', (error) => page.errors.push(error.message));
    await page.addInitScript((data) => {
      if (location.protocol === 'about:') return;
      if (!localStorage.getItem('exodia.v1')) localStorage.setItem('exodia.v1', data);
      localStorage.setItem('exodia.highlightsSeen', 'hands,instant,paste,seethrough');
      localStorage.setItem('exodia.bodyAsked', '1');
    }, JSON.stringify({ version: 1, deviceId: 'said', name: 'Olle', started: true, bests: {}, log, body: { kg: 90, sex: 'male', cm: 185, age: 30 }, sessions: [...(today.length ? [{ date: iso(0), exercises: today }] : []), { date: iso(3), exercises: [{ name: 'Bench Press', sets: [{ kg: '100', reps: '5' }, { kg: '105', reps: '3' }] }] }], ...more }));
    await page.route('**/api/**', (route) => { if (/\/api\/parse/.test(route.request().url())) page.asked.push(route.request().postData()); return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...(admin ? { admin: true } : {}), cursor: 1, sessions: [], meta: null }) }); });
    await page.route('https://cdn.jsdelivr.net/**', (route) => route.abort());
    await page.goto(`${process.env.BASE}/#/`);
    await page.waitForFunction(() => typeof render === 'function' && typeof saidBubble === 'function');
    if (admin) await page.waitForFunction(() => view.isAdmin);
    if (night) await page.evaluate(() => { view.night = true; nightNow(); });
    await page.evaluate((to) => { location.hash = to; }, hash);
    await page.waitForTimeout(900);
    return page;
  };
  const words = (page, text) => page.locator('.bubbleIn', { hasText: text }).last();
  const acts = (page) => page.locator('.saidActs .textBtn').allTextContents();
  const act = (page, name) => page.locator('.saidActs .textBtn', { hasText: name });
  const today = (page) => page.evaluate(() => (sessionFor(todayIso())?.exercises || []).map((one) => `${one.name} ${one.sets.map((set) => `${set.kg}x${set.reps}`).join(' ')}`));
  const draft = (page) => page.locator('#draft').inputValue();
  /* a tap, and how far the tapped words moved in any frame after it */
  const still = async (page, target, tap = () => target.tap()) => {
    await target.evaluate((one) => one.scrollIntoView({ block: 'center' })); /* clear of the top bar, or the test scrolls it out by itself */
    await page.waitForTimeout(300);
    const key = await target.getAttribute('data-at');
    await page.evaluate((at) => { const top = () => document.querySelector(`.bubbleIn[data-at="${at}"]`)?.getBoundingClientRect().top, from = top(); window.most = 0; window.watching = true; const look = () => { const now = top(); if (now !== undefined) window.most = Math.max(window.most, Math.abs(now - from)); if (window.watching) requestAnimationFrame(look); }; look(); }, key);
    await tap();
    await page.waitForTimeout(1100);
    const moved = await page.evaluate(() => { window.watching = false; return window.most; });
    if (moved > 0.6) throw new Fail(`the words moved ${moved.toFixed(1)} px`);
  };
  const checks = [
    ['A tap opens the options under your words, which stay where they are; a second tap shuts them', {}, async (page) => {
      await still(page, words(page, 'bench 100x5'));
      is('options', await acts(page), ['Copy', 'Edit', 'Put in box', 'Do it again']);
      is('nothing in the box yet', await draft(page), '');
      await still(page, words(page, '93 kg'));
      is('one open at a time', await page.locator('.saidActs').count(), 1);
      await still(page, words(page, '93 kg'));
      is('shut', await page.locator('.saidActs').count(), 0);
    }],
    ['The same in the panel over the box', { hash: '#/' }, async (page) => {
      await page.locator('#draft').tap();
      await page.waitForTimeout(1300);
      await still(page, words(page, 'bench 100x5'));
      is('options', await acts(page), ['Copy', 'Edit', 'Put in box', 'Do it again']);
    }],
    ['What it offers fits the message: no Do it again for a file or one that failed', {}, async (page) => {
      await words(page, 'Pasted from').tap(); await page.waitForTimeout(400);
      is('a file', await acts(page), ['Copy', 'Edit', 'Put in box']);
      await words(page, 'blorp').tap(); await page.waitForTimeout(400);
      is('failed', await acts(page), ['Copy', 'Edit', 'Put in box']);
      is('its Try again', await page.locator('[data-action="retry-said"]').count(), 1);
    }],
    ['Copy copies the words and pushes nothing', {}, async (page) => {
      await words(page, 'squat 140x5').tap(); await page.waitForTimeout(400);
      const at = () => page.evaluate(() => [...document.querySelectorAll('.saidActs .textBtn')].slice(1).map((one) => Math.round(one.getBoundingClientRect().left)));
      const from = await at();
      await act(page, 'Copy').tap(); await page.waitForTimeout(300);
      is('copied', await page.evaluate(() => navigator.clipboard.readText()), 'squat 140x5');
      is('says so', (await acts(page))[0], 'Copied');
      is('the others', await at(), from);
    }],
    ['Put in box: the words stand in the box, under what you were typing, and nothing is logged', {}, async (page) => {
      await words(page, 'bench 100x5').tap(); await page.waitForTimeout(400);
      await act(page, 'Put in box').tap(); await page.waitForTimeout(500);
      is('box', await draft(page), 'bench 100x5, 105x3');
      is('caret', await page.evaluate(() => [document.activeElement.id, document.activeElement.selectionStart]), ['draft', 18]);
      is('today', await today(page), []);
      await page.evaluate(() => { view.draft = 'squat 120x5'; view.composer = false; render(); });
      await words(page, 'plank').tap(); await page.waitForTimeout(400);
      await act(page, 'Put in box').tap(); await page.waitForTimeout(500);
      is('kept', await draft(page), 'squat 120x5\nplank 1 min');
    }],
    ['Do it again logs it once, today, also with a double tap, and Undo takes it back', {}, async (page) => {
      await words(page, 'bench 100x5').scrollIntoViewIfNeeded();
      await words(page, 'bench 100x5').tap(); await page.waitForTimeout(500);
      const box = await act(page, 'Do it again').boundingBox();
      for (let count = 0; count < 2; count += 1) { await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(80); }
      await page.waitForTimeout(900);
      is('today', await today(page), ['Bench Press 100x5 105x3']);
      is('the old day', await page.evaluate((date) => sessionFor(date).exercises[0].sets.length, iso(3)), 2);
      is('one new message', await page.evaluate(() => state.log.length), log.length + 1);
      await page.locator('.session [data-action="added-undo"]').tap({ timeout: 4000 });
      await page.waitForTimeout(500);
      is('after Undo', await today(page), []);
    }],
    ['Do it again on a day that has the lift adds the sets, and keeps what is there', { today: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }, async (page) => {
      await words(page, 'bench 100x5').tap(); await page.waitForTimeout(400);
      await act(page, 'Do it again').tap(); await page.waitForTimeout(700);
      is('today', await today(page), ['Bench Press 90x5 100x5 105x3']);
    }],
    ['Do it again never throws away what you are typing, and never answers a waiting question', {}, async (page) => {
      await page.evaluate(() => { view.draft = 'squat 120x5'; render(); });
      await words(page, 'bench 100x5').tap(); await page.waitForTimeout(400);
      await act(page, 'Do it again').tap(); await page.waitForTimeout(500);
      is('box', await draft(page), 'squat 120x5');
      is('today', await today(page), []);
      await page.evaluate(() => { view.draft = ''; view.asked = { question: 'How many reps?', said: 'row 80', at: Date.now(), fill: '' }; render(); });
      await act(page, 'Do it again').tap(); await page.waitForTimeout(600);
      is('today after', await today(page), ['Bench Press 100x5 105x3']);
      is('asked the AI', page.asked.length, 0);
    }],
    ['A bodyweight done again is a bodyweight', {}, async (page) => {
      await words(page, '93 kg').tap(); await page.waitForTimeout(400);
      await act(page, 'Do it again').tap(); await page.waitForTimeout(600);
      is('said', await page.evaluate(() => state.log[0].did[0]), 'Bodyweight 93 kg today');
      is('no lift', await today(page), []);
    }],
    ['Edit corrects what was logged, as before: the box says Fixing and holds the words', {}, async (page) => {
      await words(page, 'squat 140x5').tap(); await page.waitForTimeout(400);
      await act(page, 'Edit').tap(); await page.waitForTimeout(500);
      is('box', await draft(page), 'squat 140x5');
      is('chip', await page.locator('.contextChip').innerText().then((text) => text.replace(/\s+/g, ' ').trim()), 'Fixing an earlier message');
    }],
    ['With notes in the box, old training words stay training, and an /admin request has Copy and Put in box', { admin: true, more: { claudeRuns: [{ at: T, said: 'make the moon darker', status: 'live', version: 5 }] } }, async (page) => {
      await words(page, 'bench 100x5').tap(); await page.waitForTimeout(400);
      await act(page, 'Put in box').tap(); await page.waitForTimeout(400);
      is('goes to', await page.evaluate(() => [notesOn(), destination()]), [true, null]);
      await page.evaluate(() => { view.draft = ''; view.composer = false; render(); });
      await words(page, 'plank').tap(); await page.waitForTimeout(400);
      await act(page, 'Do it again').tap(); await page.waitForTimeout(700);
      is('today', (await today(page)).length, 1);
      is('notes', await page.evaluate(() => (seenNotes() || []).length), 0);
      await page.evaluate(() => { location.hash = '#/admin'; }); await page.waitForTimeout(900);
      const run = words(page, 'make the moon darker');
      if (await run.count()) { await run.tap(); await page.waitForTimeout(400); is('options', await acts(page), ['Copy', 'Put in box']); }
      else throw new Fail('the request does not show');
    }],
    ['An idea you sent Marcus: Copy and Put in box', { hash: '#/feedback', more: { feedback: [{ at: T, said: 'a darker moon', kind: 'idea', title: 'Moon' }] } }, async (page) => {
      await words(page, 'a darker moon').tap(); await page.waitForTimeout(400);
      is('options', await acts(page), ['Copy', 'Put in box']);
      await act(page, 'Put in box').tap(); await page.waitForTimeout(400);
      is('box', await draft(page), 'a darker moon');
    }]
  ];
  let failed = 0;
  const one = async ([name, setup, run]) => {
    let page;
    try { page = await open(setup); await run(page); if (page.errors.length) throw new Fail(page.errors.join(' | ')); console.log(`ok   ${name}`); }
    catch (error) { failed += 1; console.log(`FAIL ${name}: ${error.message.split('\n')[0]}`); }
    await page?.context().close();
  };
  const left = checks.filter(([name]) => !process.env.ONLY || name.includes(process.env.ONLY));
  await Promise.all(Array.from({ length: 3 }, async () => { while (left.length) await one(left.shift()); }));
  if (PICTURES) for (const [name, setup] of [['phone', { scale: 2 }], ['phone-dark', { scale: 2, admin: true, night: true }], ['panel', { scale: 2, hash: '#/' }], ['computer', { width: 1440 }]]) {
    const page = await open(setup);
    if (name === 'panel') { await page.locator('#draft').tap(); await page.waitForTimeout(1300); }
    await words(page, 'bench 100x5').click(); await page.waitForTimeout(600);
    await page.screenshot({ path: `${PICTURES}/${name}.png` });
    await page.context().close();
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();

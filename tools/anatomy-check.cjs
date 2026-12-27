// The anatomy's controls, against the version Marcus signed off (v736, the last before the brain). On 22 Dec the brain had
// quietly moved the tools, hidden the tilt and switched the hands off on the phone; this makes that impossible to miss.
// It opens the figure on Trends, the whole body in the dark and the brain, and compares every tool, its place and what it
// does: hands (turn, throw, zoom, reset, their instructions), tilt, the 3D view, turning with a finger, a tapped muscle with
// its name and info, the cross. The camera and the motion sensor are made up here: only a real phone proves those two.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/anatomy-check.cjs
//   SAVE=1 writes tools/anatomy-signed-off.json: only from a version Marcus has signed off, never to make a change pass.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SIGNED = path.join(__dirname, 'anatomy-signed-off.json');
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Anatomy check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
const SIZES = [[393, 852], [430, 932], [1440, 900]], fails = [], got = {};
const say = (ok, what, more = '') => { if (!ok) fails.push(what); if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${more === '' ? '' : ` ${JSON.stringify(more)}`}`); };
const day = (back) => new Date(Date.now() - back * 86400000).toISOString().slice(0, 10);
const LOG = JSON.stringify({ version: 1, deviceId: 'anatomy-check', name: 'Anatomy test', started: true, bests: {}, log: [], sessions: Array.from({ length: 12 }, (_, i) => ({ date: day(i * 2 + 1), exercises: [['Bench Press', 100], ['Squat', 140], ['Deadlift', 180], ['Overhead Press', 60], ['Barbell Row', 90]].map(([name, kg]) => ({ name, sets: [{ kg: String(kg - i), reps: '5' }] })) })), body: { kg: 90, sex: 'male', cm: 185, age: 30 } });

const open = async (browser, [width, height], hash) => {
  const phone = width < 1024, context = await browser.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone, serviceWorkers: 'block', permissions: ['camera'] }), page = await context.newPage();
  page.on('pageerror', (error) => say(false, `${width} ${hash} error: ${error.message}`));
  await context.addInitScript((data) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); if (window.DeviceOrientationEvent) DeviceOrientationEvent.requestPermission = async () => 'granted'; }, LOG); /* asked and allowed, as on an iPhone */
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d', 'cardio', 'notifications'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  /* The tracker itself comes from the network: a stand-in that is ready at once and sees nothing. */
  await context.route('**/hands-worker.js', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: "onmessage = ({ data }) => { if (data.type === 'start') postMessage({ type: 'ready' }); }" }));
  await page.goto(`${process.env.BASE}/${hash}`);
  await page.waitForFunction("typeof body3d !== 'undefined' && body3d && (!body3d.brainState || body3d.brainState().ready)", null, { timeout: 40000 });
  await page.waitForTimeout(900);
  const kit = {
    page, phone, width,
    wait: (ms) => page.waitForTimeout(ms),
    /* Every tool you can see: what it is, its words and where it stands. */
    tools: (box) => page.evaluate((sel) => [...document.querySelectorAll(sel)].flatMap((one) => [...one.querySelectorAll('button')]).filter((one) => one.offsetParent && getComputedStyle(one).visibility === 'visible' && !one.matches('.bnLockTool, .insideTool, .nervesTool, .fleshTool, .guideTool, .centreTool, .briefTool' /* the last three: his asks of 26 Dec, on top of the column; the signed-off ones stand where they stood */)).map((one) => { const at = one.getBoundingClientRect(), top = document.elementFromPoint(at.x + at.width / 2, at.y + at.height / 2); return { tool: one.dataset.action, label: one.getAttribute('aria-label'), at: [at.x, at.y, at.width, at.height].map(Math.round), onTop: one.contains(top) }; }), box),
    press: (action) => page.evaluate((name) => [...document.querySelectorAll(`[data-action="${name}"]`)].filter((one) => one.offsetParent).at(-1)?.click(), action),
    state: () => page.evaluate(() => ({ angle: body3d.debug.state().angle, zoom: body3d.zoomNow(), hands: Boolean(hands), live: Boolean(hands?.live), tilt: Boolean(tilt), look: Boolean(lookMode), open: view.body3dOpen, pick: view.musclePick, guide: document.querySelector('.handGuide')?.textContent.replace(/\s+/g, ' ').trim() || '', dots: Boolean(document.querySelector('.handView.live')?.offsetWidth) })),
    bar: () => page.evaluate(() => { const strip = [...document.querySelectorAll('.barStrip')].filter((one) => getComputedStyle(one).display !== 'none'); return strip.length === 1 ? getComputedStyle(strip[0]).backgroundColor : `${strip.length} strips`; }),
    /* Made-up hands in front of the camera: a pinch that moves, two that pull apart. The hands get their own clock, one camera picture
       every 33 ms: by the real one a busy computer made the hand slow, and a slow hand rightly throws nothing (22 Dec). */
    hand: (moves) => page.evaluate((list) => new Promise((done) => {
      const make = ({ side, x, pinch }) => { const points = handsFake(pinch ? ['half', 'out', 'out', 'out'] : ['out', 'out', 'out', 'out'], pinch); for (const point of points) point.x += x; return [side, points]; };
      let at = 0; const start = performance.now(), next = () => { if (!hands || at >= list.length) { done(Boolean(hands)); return; } const time = start + 33 * at, seen = list[at++].map(make); performance.now = () => time; try { handsApply({ landmarks: seen.map((one) => one[1]), handedness: seen.map((one) => [{ categoryName: one[0] }]) }); } finally { delete performance.now; } setTimeout(next, 33); }; next();
    }), moves),
    /* Thrown, not just turning slowly by itself: over the next pictures it moves further in one picture than the slow turn at rest ever does. Counted per picture
       the figure really moved in, so it doesn't matter how many the computer manages. */
    spins: () => page.evaluate(() => new Promise((done) => { let was = body3d.debug.state().angle, most = 0, n = 0; const next = () => { const now = body3d.debug.state().angle; if (now !== was) { most = Math.max(most, Math.abs(now - was)); n++; } was = now; if (n < 12 && most < 0.05) requestAnimationFrame(next); else done(most >= 0.05); }; setTimeout(() => done(most >= 0.05), 4000); next(); })),
    lean: (gamma, beta) => page.evaluate(([g, b]) => new Promise((done) => { let n = 0; const next = () => { window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, gamma: g, beta: b })); if (++n < 24) setTimeout(next, 16); else done(); }; next(); }), [gamma, beta]),
    find: (what) => page.evaluate((want) => { const { debug } = body3d, { W, H } = debug.state(), box = document.querySelector('.body3dOver').getBoundingClientRect(); for (let y = H * 0.2; y < H * 0.5; y += 18) for (const x of [0.5, 0.46, 0.54, 0.42, 0.58].map((part) => W * part)) if (document.elementFromPoint(box.x + x, box.y + y)?.tagName === 'CANVAS' && debug.pick(0, x, y) === want) return [box.x + x, box.y + y]; return null; }, what),
    tap: async ([x, y]) => { if (phone) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(500); },
    still: async (what) => { let was = null; for (let i = 0; i < 25; i++) { const now = await page.evaluate(what); if (was !== null && Math.abs(now - was) < 0.004) return now; was = now; await page.waitForTimeout(160); } return was; },
  };
  return kit;
};
const ANGLE = 'body3d.debug.state().angle', ZOOM = 'body3d.zoomNow()';
const pinchAcross = (from, to, steps) => Array.from({ length: steps }, (_, i) => [{ side: 'Right', x: from + (to - from) * i / (steps - 1), pinch: true }]);
const pullApart = (steps) => Array.from({ length: steps }, (_, i) => [{ side: 'Left', x: -0.08 - 0.12 * i / (steps - 1), pinch: true }, { side: 'Right', x: 0.08 + 0.12 * i / (steps - 1), pinch: true }]);
const hold = (list, n) => [...list, ...Array.from({ length: n }, () => list.at(-1))];

// What every control does in the figure that is open now. Numbers, so two versions can be laid side by side.
const works = async (kit) => {
  const { page, wait } = kit, out = {};
  await kit.press('hands-toggle'); await page.waitForFunction('hands && hands.live', null, { timeout: 6000 }).catch(() => {}); await wait(400);
  let now = await kit.state();
  out.handsStayOn = now.live; out.dots = now.dots; out.instructions = now.guide;
  out.withHands = (await kit.tools('.openTools')).map((one) => one.tool);
  await kit.press('hand-guide-close'); await wait(150); out.closes = !(await kit.state()).guide;
  await kit.press('hand-guide'); await wait(150); out.opensAgain = Boolean((await kit.state()).guide); await kit.press('hand-guide-close');
  if (out.handsStayOn) {
    await kit.hand(hold([[{ side: 'Right', x: 0, pinch: true }]], 6));
    let from = await kit.still(ANGLE);
    await kit.hand(hold(pinchAcross(0, -0.2, 12), 20)); out.turned = Math.abs(await kit.still(ANGLE) - from);
    await wait(700); out.staysTurned = Math.abs(await page.evaluate(ANGLE) - from - out.turned * Math.sign(await page.evaluate(ANGLE) - from)) < 0.03;
    await kit.hand([[], [], [], []]); from = await page.evaluate(ANGLE);
    await kit.hand([...hold(pinchAcross(0.1, 0.1, 2), 5), ...pinchAcross(0.1, -0.12, 5), [], [], [], []]); out.throws = await kit.spins();
    await kit.hand(hold([[{ side: 'Right', x: 0, pinch: true }]], 4)); await kit.hand([[], [], [], []]);
    const zoom = await page.evaluate(ZOOM); await kit.hand(hold(pullApart(14), 16)); out.zoomed = await kit.still(ZOOM) / zoom;
    await wait(600); out.staysZoomed = Math.abs(await page.evaluate(ZOOM) / zoom - out.zoomed) < 0.05;
    await page.evaluate(() => handsReset()); await wait(1300); out.resets = Math.abs(await kit.still(ZOOM) / zoom - 1) < 0.03;
  }
  await kit.press('hands-toggle'); await wait(700); out.handsOff = !(await kit.state()).hands;
  await kit.press('look-toggle'); await wait(900); out.lookStaysOn = (await kit.state()).look; await kit.press('look-toggle'); await wait(300); out.lookOff = !(await kit.state()).look;
  if (kit.phone) {
    await page.evaluate(() => { const { tilt: was } = body3d; window.leaned = 0; body3d.tilt = (x) => { window.leaned = x; was(x); }; });
    await kit.press('tilt-toggle'); await wait(300); out.tiltStaysOn = (await kit.state()).tilt;
    await kit.lean(0, 40); const from = await kit.still(ANGLE); await kit.lean(20, 25); await wait(300); await kit.lean(20, 25);
    out.tiltTurned = Math.abs(await kit.still(ANGLE) - from); out.tiltLeaned = await page.evaluate(() => window.leaned);
    await kit.press('tilt-toggle'); await wait(900); out.tiltOff = !(await kit.state()).tilt;
  }
  return out;
};
const finger = async (kit) => { /* a finger across the figure and put down, and a quick flick */
  const drag = (steps, step, rest) => kit.page.evaluate(([n, dx, stop]) => new Promise((done) => {
    const canvas = document.querySelector('.body3dOver canvas'), send = (type, x) => canvas.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, isPrimary: true, clientX: x, clientY: 200 })), x0 = innerWidth * 0.4, from = body3d.debug.state().angle;
    send('pointerdown', x0); let i = 0; const next = () => { if (i < n) { send('pointermove', x0 + ++i * dx); setTimeout(next, 8); return; } const turned = body3d.debug.state().angle - from; if (!stop) { for (let k = 1; k <= 3; k++) send('pointermove', x0 + (n + k) * dx); send('pointerup', x0 + (n + 3) * dx); done([turned, body3d.debug.state().angle]); return; } setTimeout(() => { send('pointerup', x0 + n * dx); done([turned, body3d.debug.state().angle]); }, stop); }; next();
  }), [steps, step, rest]);
  const [turned, left] = await drag(10, 8, 200); await kit.wait(600); const stays = Math.abs(await kit.page.evaluate(ANGLE) - left) < 0.02;
  const [, thrown] = await drag(6, 14, 0); await kit.wait(400);
  return { fingerTurned: turned, fingerStays: stays, flickThrows: Math.abs(await kit.page.evaluate(ANGLE) - thrown) > 0.04 };
};
const muscle = async (kit) => { /* tap the chest or, from behind, the traps: its name, its info, a tap beside lets go */
  const { page } = kit; await page.evaluate(() => body3d.debug.setAngle(0.3)); await kit.wait(200);
  const at = await kit.find('chest'); if (!at) return { muscle: 'not found' };
  await kit.tap(at); const name = await page.evaluate(() => document.querySelector('.body3dName')?.textContent || ''), box = await page.evaluate(() => { const at = document.querySelector('.body3dName').getBoundingClientRect(); return [at.right, at.y].map(Math.round); });
  const out = { muscle: (await kit.state()).pick, name, nameAt: kit.phone ? box : null };
  if (kit.phone) { await page.evaluate(() => document.querySelector('.body3dInfoBtn')?.click()); await kit.wait(350); out.info = await page.evaluate(() => (document.querySelector('.body3dInfo.on')?.textContent.length || 0) > 30); await page.evaluate(() => document.querySelector('.body3dInfoBtn')?.click()); }
  return out;
};
const cross = (kit) => kit.page.evaluate(() => { const at = document.querySelector('.body3dClose').getBoundingClientRect(); return [at.x, at.y, at.width, at.height].map(Math.round); });
const near = (a, b, off) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= off;
const alike = (where, want, have, but = {}) => {
  for (const [key, value] of Object.entries(want)) {
    if (but[key]) { say(but[key](have[key], value), `${where}: ${key}`, [value, have[key]]); continue; }
    const same = typeof value === 'number' ? near(value, have[key], Math.max(0.08, Math.abs(value) * 0.12)) : JSON.stringify(value) === JSON.stringify(have[key]);
    say(same, `${where}: ${key} as signed off`, same ? '' : [value, have[key]]);
  }
};

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const signed = process.env.SAVE ? null : JSON.parse(fs.readFileSync(SIGNED, 'utf8'));
  const trends = async (size) => {
    const kit = await open(browser, size, '#/trends'), key = String(size[0]);
    await kit.page.evaluate(() => document.querySelector('.body3dSlot')?.scrollIntoView({ block: 'center' })); await kit.wait(300);
    const one = { small: (await kit.tools('.body3dSlot .b3dTools')).map((tool) => [tool.tool, tool.label]) };
    await kit.press('body3d-expand'); await kit.wait(1100);
    one.tools = await kit.tools('.openTools'); one.cross = await cross(kit);
    if (size[0] === 393) { Object.assign(one, await works(kit), await finger(kit), await muscle(kit)); if (signed) { say(/up: the brain, then the muscles/.test(one.instructions), 'Trends: the instructions start at the brain'); one.instructions = asked(one.instructions); } }
    await kit.page.click('.body3dClose'); await kit.wait(900); one.closed = !(await kit.state()).open;
    got[key] = one; if (signed) { alike(`Trends ${key}`, signed[key], one); say(await kit.bar() === (kit.phone ? LIGHT : '0 strips'), `Trends ${key}: the bar on top is light`, await kit.bar()); }
    if (signed && size[0] !== 393) { await kit.page.evaluate(() => { location.hash = '#/'; }); await kit.wait(900); await brain(size, 'brain', kit); await brain(size, 'body', kit); }
    await kit.page.context().close();
  };
  /* Changed because Marcus asked (22 Dec): a raised finger starts at the brain, and in the brain two quick pinches lead out to the
     muscles. Everything else in the instructions is held to the signed-off words. */
  const asked = (text) => (text || '').replace('up: the brain, then the muscles go by', 'up: the muscles go by').replace(' On the brain you go in.', '');
  const LIGHT = 'rgb(250, 249, 245)', DARK = 'rgb(7, 7, 7)';
  /* The brain, opened from Home as on the phone, and the whole body in the dark. */
  const brain = async (size, part, shared) => {
    const kit = shared || await open(browser, size, ''), key = String(size[0]), was = signed[key], name = part === 'brain' ? 'Brain' : 'Whole body in the dark';
    if (kit.phone) say(await kit.bar() === LIGHT, `Home ${key}: the bar on top is light`, await kit.bar());
    await kit.page.evaluate(() => brainOpen()); await kit.page.waitForFunction('view.brain && !veilBusy', null, { timeout: 9000 });
    if (part === 'body') await kit.page.evaluate(() => brainBody()); await kit.wait(1500);
    const tools = await kit.tools('.openTools'), list = (all) => all.map((one) => [one.tool, one.label]);
    say(JSON.stringify(list(was.tools)) === JSON.stringify(list(tools)), `${name} ${key}: every tool, in the same order`, list(tools).map((one) => one[0]));
    /* The brain has its box at the bottom: there the column stands on the box, same side, same sizes, same distances. */
    const lift = part === 'brain' && kit.phone ? was.tools.at(-1).at[1] - tools.at(-1)?.at[1] : 0;
    say(tools.length > 0 && was.tools.every((one, i) => tools[i] && one.at.every((v, k) => Math.abs(v - (k === 1 ? lift : 0) - tools[i].at[k]) <= 1)) && lift >= 0 && lift < 170, `${name} ${key}: the tools stand where they stood`, tools.map((one) => one.at));
    say(tools.every((one) => one.onTop), `${name} ${key}: nothing lies over the tools`, tools.filter((one) => !one.onTop).map((one) => one.tool));
    say(JSON.stringify(await cross(kit)) === JSON.stringify(was.cross), `${name} ${key}: the cross stands where it stood`);
    if (kit.phone) say(await kit.bar() === DARK, `${name} ${key}: the bar on top is dark`, await kit.bar());
    if (size[0] === 393) {
      const { instructions, ...held } = was, { resets, ...inside } = held, rest = part === 'brain' ? inside : held, does = await works(kit), keys = Object.keys(rest).filter((one) => one in does);
      alike(`${name} ${key}`, Object.fromEntries(keys.map((one) => [one, rest[one]])), does);
      say(/Turn/.test(does.instructions) && /Zoom/.test(does.instructions) && (part === 'brain' ? /Muscles/ : /Reset/).test(does.instructions), `${name} ${key}: the instructions show`, does.instructions.slice(0, 60));
      if (part === 'brain') { say(await kit.page.evaluate(() => Boolean(view.brain?.body)), `${name} ${key}: two quick pinches lead out to the muscles`); await kit.page.evaluate(() => brainBack()); await kit.wait(1500); }
      const drag = await finger(kit); alike(`${name} ${key}`, { fingerTurned: was.fingerTurned, fingerStays: was.fingerStays, flickThrows: was.flickThrows }, drag);
      if (part === 'body') alike(`${name} ${key}`, { muscle: was.muscle, name: was.name, nameAt: was.nameAt, info: was.info }, await muscle(kit));
      await kit.press('hands-toggle'); await kit.wait(500);
      await kit.page.evaluate(() => { view.menu = true; render(); }); await kit.wait(300); say(await kit.bar() === DARK, `${name}: dark bar with the sidebar open`); await kit.page.evaluate(() => { view.menu = false; render(); });
    }
    await kit.page.click('.body3dClose'); await kit.page.waitForFunction('!view.brain && !veilBusy', null, { timeout: 9000 }); await kit.wait(300);
    const after = await kit.state(); if (kit.phone) { say(!after.hands && !after.tilt && !after.look, `${name} ${key}: the camera is off once you leave`); say(await kit.bar() === LIGHT, `${name} ${key}: the bar is light again`, await kit.bar()); if (!shared) { await kit.page.goto(`${process.env.BASE}/`); await kit.wait(1500); say(await kit.bar() === LIGHT, `${name} ${key}: light after a reload`, await kit.bar()); } }
    if (!shared) await kit.page.context().close();
  };
  const line = [() => trends(SIZES[0]), ...(signed ? [() => brain(SIZES[0], 'brain'), () => brain(SIZES[0], 'body')] : []), () => trends(SIZES[1]), () => trends(SIZES[2])];
  if (process.env.PART) line.splice(0, line.length, line[Number(process.env.PART)]); /* one part alone, while fixing */
  const run = async () => { for (let job = line.shift(); job; job = line.shift()) await job().catch((error) => say(false, error.message.split('\n')[0])); };
  await Promise.all([run(), run()]);
  await browser.close();
  if (process.env.SAVE) { fs.writeFileSync(SIGNED, `${JSON.stringify(got, null, 1)}\n`); console.log(`Saved ${SIGNED}`); }
  if (fails.length) { console.log(`\nAnatomy check: ${fails.length} things are not as signed off.`); process.exit(1); }
  console.log('Anatomy check passed: every tool, its place and what it does is as signed off, also in the brain.');
})();

// A link to another note takes you along the line between them (Marcus, 25 and 26 Dec: "you can really feel the line of you moving from one
// place to the other"), whichever note you tap it under, on the phone and the computer, outside and inside the brain. A tap on the way wins at once.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/travel-check.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Travel check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails++; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, more); };
const LOG = JSON.stringify({ version: 1, deviceId: 'travel-check', name: 'Travel test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
const NOTES = [['work', 'Army exercise in week 6, pack the rucksack'], ['work', 'Rocket launch plan with Sara'], ['ideas', 'Notify works for army exercise reminders'], ['people', 'Sara likes sushi, and the rocket launch'], ['todo', 'Buy wool socks for the army exercise'], ['finds', 'Sushi place in Hornstull'], ['thoughts', 'Long walks clear the head']];
const run = async (name, screen) => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ ...screen, serviceWorkers: 'block' }), page = await context.newPage();
  page.on('pageerror', (error) => say(false, `${name}: error: ${error.message}`));
  await context.addInitScript((data) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); }, LOG);
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  try {
    await page.goto(`${process.env.BASE}/#/`);
    await page.waitForFunction("typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 60000 });
    const calm = async () => { await page.waitForTimeout(200); await page.waitForFunction('!veilBusy', null, { timeout: 40000 }); await page.waitForTimeout(600); };
    const ids = await page.evaluate((list) => { openNotes(); for (const [place, text] of [...list].reverse()) addNote(text, { forced: place, onDay: false }); saveNotes(); return notes.map((note) => note.id); }, NOTES);
    /* from a page: the note is open on its day, and a note it goes with is tapped */
    await page.evaluate(([a, b]) => mindNote(notes.find((one) => one.id === b), a), [ids[0], ids[2]]); await page.waitForFunction('body3d.brainState().dive > 0.2', null, { timeout: 20000 }).then(() => say(true, `${name}: from a page you go along the line too`), () => say(false, `${name}: from a page you go along the line too`));
    await calm(); await page.waitForFunction('!body3d.brainState().going && !body3d.brainState().dive', null, { timeout: 20000 });
    const link = (under, to, zero = true) => page.evaluate(([a, b, fresh]) => { if (fresh) brainGo({ sel: 0, note: null }); const line = document.querySelector(`.brainList .bnNote[data-line="${a}"] [data-note-link="${b}"]`); line?.click(); return { shown: Boolean(line), at: view.brain.note, from: cameFrom?.from, going: inside ? Boolean(inside.go) : body3d.brainState().going, words: Boolean(document.querySelector(`.bnNote.on[data-line="${b}"]`)) }; }, [under, to, zero]);
    const right = (is, a, b) => is.shown && is.at === b && is.from === a && is.going && is.words;
    /* the lines stay inside the skull (Marcus, 26 Dec), every line there can be, and the note you land on sends light out along its own */
    const wall = await page.evaluate(() => { const { made, THREE } = body3d.brainMade(), all = view.brainNotes, list = Array.from({ length: 160 }, (_, i) => ({ id: `wall${i}`, section: i % 8 })), pairs = []; for (let i = 0; i < 160; i++) for (let j = i + 1; j < 160; j += 9) pairs.push([list[i].id, list[j].id]); made.setNotes(list, pairs);
      const head = made.glass.geometry.getAttribute('position'), P = new THREE.Vector3(), ways = pairs.map(([a, b]) => made.wayOf(a, b)).filter(Boolean), dirs = Array.from({ length: 300 }, (_, i) => { const y = 1 - 2 * (i + 0.5) / 300, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [r * Math.cos(a), y, r * Math.sin(a), 0]; });
      const at = (x, y, z, d) => x * d[0] + (y - 0.815) * d[1] + (z + 0.008) * d[2]; for (const d of dirs) for (let i = 0; i < head.count; i += 3) { const [x, y, z] = [head.getX(i), head.getY(i), head.getZ(i)]; if (y > 0.74 && (y > 0.8 || z < 0.07)) d[3] = Math.max(d[3], at(x, y, z, d)); }
      let most = 0; for (const way of ways) for (let k = 0; k <= 30; k++) { way.at(k / 30, P); for (const d of dirs) if (d[1] > -0.95) /* straight down is the neck, not the skull: the brain goes on there into the cord */ most = Math.max(most, at(P.x, P.y, P.z, d) / d[3]); } beadsNow(); return { ways: ways.length, most, notes: all.length }; });
    say(wall.ways > 500 && wall.most < 1, `${name}: no line leaves the skull`, JSON.stringify(wall));
    const shoots = await page.evaluate((id) => { brainGo({ sel: 0, note: null }); return new Promise((ok) => setTimeout(() => { brainGo({ sel: 0, note: id }); const { made } = body3d.brainMade(); let seen = 0; const until = performance.now() + 20000, look = () => { seen = Math.max(seen, made.blast.visible ? made.blast.geometry.drawRange.count : 0); if (seen && !made.blast.visible || performance.now() > until) ok({ seen, over: !made.blast.visible }); else requestAnimationFrame(look); }; look(); }, 300)); }, ids[0]);
    say(shoots.seen > 0 && shoots.over, `${name}: light shoots out along the lines of the note you land on, and is gone again`, JSON.stringify(shoots));
    const rest = await page.evaluate(() => { brainGo({ sel: 2, note: null }); return new Promise((done) => setTimeout(() => done(body3d.brainState().zoom), 2500)); });
    for (const where of ['outside', 'inside']) {
      if (where === 'inside') { await page.evaluate('brainGo({ sel: null, note: null }); insideOpen()'); await page.waitForFunction('inside?.frame', null, { timeout: 40000 }); await calm(); }
      const done = () => page.waitForFunction(where === 'inside' ? '!inside.go' : '!body3d.brainState().going && !body3d.brainState().dive', null, { timeout: 30000 });
      let is = await link(ids[0], ids[2]); say(right(is, ids[0], ids[2]), `${name}, ${where}: a link under a note that isn't open takes you along its line`, JSON.stringify(is)); await done();
      is = await link(ids[1], ids[3]); say(right(is, ids[1], ids[3]), `${name}, ${where}: from the second note in the list, not from another one`, JSON.stringify(is)); await page.waitForTimeout(250);
      is = await page.evaluate((id) => { brainTo(notes.find((one) => one.id === id)); return { at: view.brain.note, words: Boolean(document.querySelector(`.bnNote.on[data-line="${id}"]`)) }; }, ids[1]); say(is.at === ids[1] && is.words, `${name}, ${where}: a tap on the way counts at once`, JSON.stringify(is));
      await page.waitForTimeout(250); is = await page.evaluate(() => { brainGo({ sel: 4, note: null }); return { sel: view.brain.sel, going: inside ? false : body3d.brainState().going }; }); say(is.sel === 4 && !is.going, `${name}, ${where}: a part tapped on the way ends it`, JSON.stringify(is)); await done();
      if (where === 'outside') { await page.waitForTimeout(1500); const zoom = await page.evaluate('body3d.brainState().zoom'); say(Math.abs(zoom - rest) < 0.02, `${name}: the camera is back where it was`, `${rest} ${zoom}`); }
      is = await page.evaluate(([a, b]) => { const made = body3d.brainMade().made; body3d.brainNotes(beadList(), []); const none = made.wayOf(a, b); brainGo({ sel: 0, note: a }); brainTo(notes.find((one) => one.id === b), a); return { none: !none, going: inside ? Boolean(inside.go) : body3d.brainState().going }; }, [ids[0], ids[4]]); say(is.none && is.going, `${name}, ${where}: a link without a line gets one`, JSON.stringify(is)); await done();
      if (where === 'inside') { /* with the phone's own compass running the view still follows the light, and stays there */
        const turned = await page.evaluate(async ([a, b]) => { inside.sense.raw = { way: 0, high: -HELD * INSIDE_RAD, lean: 0 }; inside.sense.north = 0; await new Promise((ok) => setTimeout(ok, 200)); brainGo({ sel: 0, note: a }); const from = inside.view.turn; brainTo(notes.find((one) => one.id === b), a); return new Promise((ok) => { const look = () => { if (inside.go) { requestAnimationFrame(look); return; } const end = body3d.brainMade().made.wayOf(a, b).at(1, new (body3d.brainMade().THREE.Vector3)()), [x, , z] = end.toArray().map((v, i) => v - inside.eye[i]); setTimeout(() => ok({ from, off: Math.abs(turnGap(Math.atan2(-x, z), inside.view.turn)) }), 600); }; look(); }); }, [ids[0], ids[2]]);
        say(turned.off < 0.5, `${name}: inside, with the compass on, you end up looking at the note`, JSON.stringify(turned));
        /* from zone to zone (Marcus, 26 Dec: "make it turn around clearly"): the one you leave stays lit, you see the turn, and a finger ends it there */
        for (const raw of [true, false]) { const zone = await page.evaluate((sensor) => { inside.sense.raw = sensor ? { way: 0, high: -HELD * INSIDE_RAD, lean: 0 } : null; brainGo({ sel: 6, note: null }); insideFly(6); return new Promise((ok) => { const next = () => { if (inside.go) { requestAnimationFrame(next); return; } const from = inside.view.turn; brainGo({ sel: 0, note: null }); insideFly(0); const left = insideLit(), ms = inside.go.ms; let most = 0, was = from; const look = () => { most = Math.max(most, Math.abs(turnGap(inside.view.turn, was))); was = inside.view.turn; if (inside.go) { requestAnimationFrame(look); return; } const seat = insideSeat(inside.list.find((one) => !one.note && one.part === 0)); setTimeout(() => ok({ left, lit: insideLit(), ms, by: Math.abs(turnGap(inside.view.turn, from)), most, off: Math.abs(turnGap(seat.turn, inside.view.turn)) + Math.abs(seat.up - inside.view.up) }), 400); }; look(); }; next(); }); }, raw);
          say(zone.left === 6 && zone.lit === 0 && zone.ms >= 560 && zone.ms <= 1700 && zone.by > 1 && zone.off < 0.08, `${name}: inside, from zone to zone is a turn you see${raw ? ', with the compass on too' : ''}`, JSON.stringify(zone)); }
        const ends = await page.evaluate(async () => { const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)); brainGo({ sel: 6, note: null }); insideFly(6); await wait(250); const went = Boolean(inside.go); const [x, y] = [30, 330], box = inside.box; box.setPointerCapture = () => {}; const put = (type) => box.dispatchEvent(new PointerEvent(type, { pointerId: 7, clientX: x, clientY: y, bubbles: true })); put('pointerdown'); const at = inside.view.turn, still = !inside.go; await wait(300); const moved = Math.abs(inside.view.turn - at); put('pointercancel'); return { went, still, moved }; });
        say(ends.went && ends.still && ends.moved < 0.001, `${name}: inside, a finger ends the trip there`, JSON.stringify(ends));
        await page.emulateMedia({ reducedMotion: 'reduce' }); const calmly = await page.evaluate(([a, b]) => { brainGo({ sel: 0, note: a }); insideFly(0, a); const one = Boolean(inside.go); brainTo(notes.find((it) => it.id === b), a); return { one, two: Boolean(inside.go) }; }, [ids[0], ids[2]]); say(!calmly.one && !calmly.two, `${name}: inside, a phone set to less motion is there at once`, JSON.stringify(calmly)); await page.emulateMedia({ reducedMotion: 'no-preference' }); }
    }
  } catch (error) { say(false, `${name}: stopped: ${error.message.slice(0, 200)}`); }
  await browser.close();
};
(async () => {
  await Promise.all([run('phone', { viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true }), run('computer', { viewport: { width: 1440, height: 900 } })]);
  console.log(fails ? `Travel check: ${fails} things are wrong.` : 'Travel check passed: a link takes you along its line from everywhere, and a tap on the way counts at once.');
  process.exit(fails ? 1 : 0);
})();

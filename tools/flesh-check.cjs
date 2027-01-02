// The anatomy in the dark (Marcus, 26 Dec): Anatomy and CNS each go on and off by themselves, also both at once, on the phone and on
// the computer, wherever your body stands (27 Dec: "Consistency"); and no nerve of the cord runs outside the leg ("some kind of nerve going from the calf to the foot that is outside the body").
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/flesh-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails++; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, more); };
const LOG = JSON.stringify({ version: 1, deviceId: 'flesh-check', name: 'Flesh test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }, { name: 'Squat', sets: [{ kg: '140', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
const SOCIAL = { me: { name: 'Test', handle: 'aaaaaaaaaaaaaaaa', shares: {} }, friends: [{ handle: 'bbbbbbbbbbbbbbbb', name: 'Friend', shares: { recovery: true, strength: true, workouts: true }, body: { kg: 75, sex: 'male', cm: 180, exact: true }, sessions: [], tops: [] }] };
const one = async (browser, wide, part) => {
  const phone = wide === 393, context = await browser.newContext({ viewport: { width: wide, height: phone ? 852 : 900 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: phone, isMobile: phone, serviceWorkers: 'block' }), page = await context.newPage();
  page.on('pageerror', (error) => say(false, `error: ${error.message}`));
  await context.addInitScript((data) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); }, LOG);
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  if (THREE) await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  await page.goto(`${process.env.BASE}/#/${part === 'mind' ? '' : 'trends'}`);
  await page.waitForFunction("typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 90000 });
  if (part === 'mind') {
  if (phone) {
    /* every point of a nerve below the knee, against the body's own surface at that height: outside when the surface leaves more than half the way round open */
    const out = await page.evaluate(() => { const { made } = body3d.brainMade(), skin = body3d.brainSkin(), at = made.nerves.geometry.getAttribute('position'), rows = new Map(), far = [];
      for (const geo of skin) { const p = geo.getAttribute('position'); for (let i = 0; i < p.count; i++) { const y = Math.round(p.getY(i) * 100); if (y > -40) continue; const key = `${p.getX(i) > 0}|${y}`; if (!rows.has(key)) rows.set(key, []); rows.get(key).push([p.getX(i), p.getZ(i)]); } }
      let seen = 0; for (let i = 0; i < at.count; i++) { const x = at.getX(i), y = at.getY(i), z = at.getZ(i); if (y > -0.44) continue; seen++; const near = [-1, 0, 1].flatMap((d) => rows.get(`${x > 0}|${Math.round(y * 100) + d}`) || []), round = near.map(([a, b]) => Math.atan2(b - z, a - x)).sort((a, b) => a - b); let gap = round.length ? round[0] + 2 * Math.PI - round.at(-1) : 9; for (let k = 1; k < round.length; k++) gap = Math.max(gap, round[k] - round[k - 1]); if (gap > Math.PI && !near.some(([a, b]) => Math.hypot(a - x, b - z) < 0.006)) far.push([x, y, z].map((v) => Number(v.toFixed(3)))); }
      return { seen, far }; });
    /* and none crosses the air between the neck and the shoulders (they were up to 4 cm out) */
    const neck = await page.evaluate(() => { const { made } = body3d.brainMade(), at = made.nerves.geometry.getAttribute('position'), group = made.nerves.geometry.getAttribute('aG'), skin = body3d.brainSkin(), rows = new Map();
      for (const geo of skin) { const p = geo.getAttribute('position'); for (let i = 0; i < p.count; i++) { const y = Math.round(p.getY(i) * 100); if (y < 55) continue; if (!rows.has(y)) rows.set(y, []); rows.get(y).push([p.getX(i), p.getZ(i)]); } }
      let seen = 0; const far = []; for (let i = 0; i < at.count; i++) { const y = at.getY(i); if (group.getX(i) !== 4 || y < 0.56) continue; seen++; const x = at.getX(i), z = at.getZ(i), near = Math.min(...[-1, 0, 1].flatMap((d) => rows.get(Math.round(y * 100) + d) || []).map(([a, b]) => Math.hypot(a - x, b - z))), side = (rows.get(Math.round(y * 100)) || []).some(([a]) => Math.abs(a) > Math.abs(x)); if (!side && near > 0.01) far.push([x, y, z].map((v) => Number(v.toFixed(3)))); } return { seen, far }; });
    say(neck.seen > 100 && !neck.far.length, 'no nerve crosses the air between the neck and the shoulders', `${neck.far.length} of ${neck.seen} points, ${JSON.stringify(neck.far.slice(0, 4))}`);
    say(out.seen > 100 && !out.far.length, 'no nerve runs outside the lower leg or the foot', `${out.far.length} of ${out.seen} points, ${JSON.stringify(out.far.slice(0, 4))}`);
  }
  await page.evaluate('brainOpen()'); await page.waitForFunction('view.brain && !veilBusy', null, { timeout: 30000 });
  const tool = (what) => (phone ? `.openTools ${what === 'flesh' ? '.fleshTool' : '.nervesTool'}` : `.b3dList ${what === 'flesh' ? '.fleshEntry' : '.brainEntry'}`);
  const seen = (what) => page.evaluate((sel) => Boolean(document.querySelector(sel)?.checkVisibility({ visibilityProperty: true })), tool(what)), press = (what) => page.evaluate((sel) => document.querySelector(sel).click(), tool(what));
  /* their icons stand in the brain's own view too, off, and each goes out to the whole body with itself on (Marcus, 2 Jan) */
  for (const [icon, flesh, cns] of [['.fleshTool', 1, false], ['.nervesTool', 0, true]]) {
    say(await page.evaluate((sel) => { const one = document.querySelector(`.openTools ${sel}`); return Boolean(one?.checkVisibility({ visibilityProperty: true })) && !one.matches('.picked, [aria-pressed="true"]'); }, icon), `${wide}: ${icon} is there beside the brain, off`);
    await page.evaluate((sel) => document.querySelector(`.openTools ${sel}`).click(), icon); await page.waitForFunction((to) => view.brain?.body && body3d.brainState().flesh === to, flesh, { timeout: 20000 }).catch(() => {});
    const at = await page.evaluate(() => [body3d.brainState().flesh, body3d.brainState().picked, Boolean(view.brain?.body)]); say(String(at) === String([flesh, cns, true]), `${wide}: ${icon} from the brain shows it on the whole body`, at);
    await page.evaluate(() => { view.flesh = false; brainBack(); }); await page.waitForTimeout(500);
  }
  await page.evaluate('brainBody()'); await page.waitForTimeout(700);
  const now = () => page.evaluate(() => [body3d.brainState().flesh, body3d.brainState().picked, Boolean(view.brain?.body)]);
  const is = async (flesh, cns, name) => { await page.waitForFunction((to) => body3d.brainState().flesh === to, flesh, { timeout: 20000 }).catch(() => {}); const at = await now(); say(at[0] === flesh && at[1] === cns && at[2], `${wide}: ${name}`, at); if (SHOTS) { await page.waitForTimeout(3500); await page.screenshot({ path: `${SHOTS}/${name.replace(/\W+/g, '-')}-${wide}.png` }); } };
  say(await seen('flesh') && await seen('cns'), `${wide}: both are there in the whole body`);
  await is(0, false, 'it starts with both off');
  await press('flesh'); await is(1, false, 'Anatomy alone');
  await press('cns'); await is(1, true, 'both at once');
  await press('flesh'); await is(0, true, 'CNS alone');
  await page.evaluate(() => pickMuscle(null)); await is(0, false, 'both off again'); /* a tap beside: CNS once more goes into the Mind (Marcus, 28 Dec) */
  await press('flesh'); await page.evaluate('brainBack()'); await page.waitForFunction('body3d.brainState().flesh === 0', null, { timeout: 20000 }).catch(() => {}); say((await now())[0] === 0, `${wide}: back at the brain the muscles are away`);
  } else {
  /* the same everywhere else your body stands: on the page and full screen, Strength and Recovery, Home, Train together */
  const state = () => page.evaluate(() => { const at = body3d.brainState(); return [1 - at.bare, at.flesh, at.picked].join(); });
  const tour = async (name, row) => {
    const flesh = `${row} [data-flesh]`, cns = `${row} [data-muscle="brain"]`;
    await page.waitForFunction((list) => list.every((sel) => [...document.querySelectorAll(sel)].some((one) => one.checkVisibility({ visibilityProperty: true }))), [flesh, cns], { timeout: 15000 }).catch(() => {});
    const spot = (sel) => page.evaluate((one) => { const el = [...document.querySelectorAll(one)].find((x) => x.checkVisibility({ visibilityProperty: true })); if (!el) return null; el.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel);
    /* tapped where it stands: the words under CNS still unfold for a moment and push the row under them down, so on a slow machine the tap landed beside it, on v913 too (28 Dec) */
    const tap = async (sel) => { let box = await spot(sel); for (let k = 0, was = ''; k < 20 && box && String(box) !== was; k++) { was = String(box); await page.waitForTimeout(150); box = await spot(sel); } if (!box) { say(false, `${wide} ${name}: ${sel} is not there`); return false; } await page.mouse.click(...box); return true; };
    const said = () => page.evaluate((sel) => [...document.querySelectorAll(sel)].map((one) => one.getAttribute('aria-pressed')).join(), flesh);
    const step = async (sel, want, word, what) => { if (!await tap(sel)) return; for (let k = 0; k < 40 && await state() !== want; k++) await page.waitForTimeout(150); const at = await state(), words = await said(); say(at === want && words.split(',').every((one) => one === word), `${wide} ${name}: ${what}`, `${at} (${want}) ${words}`); if (SHOTS) { await page.waitForTimeout(1500); await page.screenshot({ path: `${SHOTS}/${name}-${what}-${wide}.png`.replace(/ /g, '-') }); } };
    say(await state() === '1,0,false' && (await said()).split(',').every((one) => one === 'true'), `${wide} ${name}: it starts with the anatomy on`, `${await state()} ${await said()}`);
    await step(cns, '1,0,true', 'false', 'CNS alone');
    await step(flesh, '1,1,true', 'true', 'both at once');
    await step(flesh, '1,0,true', 'false', 'CNS alone again');
    await step(flesh, '1,1,true', 'true', 'both again');
    await page.evaluate('pickMuscle(null)'); for (let k = 0; k < 40 && await state() !== '1,0,false'; k++) await page.waitForTimeout(150); say(await state() === '1,0,false' && /true/.test(await said()), `${wide} ${name}: CNS off, the anatomy stays`, await state());
    await step(flesh, '0,0,false', 'false', 'both off');
    await step(flesh, '1,0,false', 'true', 'anatomy back');
    await page.evaluate("pickMuscle('chest')"); say(/false/.test(await said()), `${wide} ${name}: a picked muscle: the others step back`); await step(flesh, '1,0,false', 'true', 'the whole anatomy after one muscle');
  };
  await page.evaluate('closeTray()'); await page.waitForTimeout(800);
  if (part === 'together') { await page.evaluate((soc) => { keepSocial(soc); location.hash = '#/together'; }, SOCIAL); await page.waitForTimeout(2000); await tour('Train together', '.tgTools'); await context.close(); return; }
  await tour('Trends', '.muscleList');
  await page.evaluate("view.muscleMode = 'recovery'; render()"); await page.waitForTimeout(500); await tour('Recovery', '.muscleList');
  await page.evaluate("view.muscleMode = 'strength'; render()");
  const open = async () => { await page.evaluate(() => (document.querySelector('[data-beside]') ? besideOpen() : body3d.expand(0) && ((view.body3dOpen = true), drawOver()))); await page.waitForTimeout(1500); };
  await open(); await tour('full screen', phone ? '.openTools' : '.b3dList');
  }
  await context.close();
};
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const jobs = (process.env.WIDE ? [Number(process.env.WIDE)] : [393, 1440]).flatMap((wide) => (process.env.PART ? [process.env.PART] : ['mind', 'pages', 'together']).map((part) => [wide, part])); let next = 0;
  await Promise.all([0, 1, 2].map(async () => { while (next < jobs.length) { const [wide, part] = jobs[next++]; await one(browser, wide, part).catch((error) => say(false, `${wide} ${part}: ${error.message.split('\n')[0]}`)); } })); /* six bodies at once starved each other without a graphics card */
  await browser.close();
  console.log(fails ? `${fails} wrong` : 'Anatomy and CNS: fine'); process.exit(fails ? 1 : 0);
})();

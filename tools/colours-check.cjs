// The body never has another colour than the list beside it (Marcus, 27 Dec: "colors never should fail"): with level-ups that have not
// been played yet, at Home, beside Home, opened, in Mind, on Trends, in the light and the dark. The list beside the opened body stands
// still through redraws (it flickered), and a new version never loads while Exodia is in sight or your body is open.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/colours-check.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Colours check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0, seen = 0;
const say = (ok, what, more = '') => { seen++; if (!ok) fails++; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, more); };
const day = (ago) => new Date(Date.now() - ago * 864e5).toISOString().slice(0, 10), lift = (name, kg, reps) => ({ name, sets: [{ kg: String(kg), reps: String(reps) }] });
const LOG = JSON.stringify({ version: 1, deviceId: 'colours-check', name: 'Test', started: true, bests: {}, log: [], body: { kg: 90, cm: 180, sex: 'male', birth: 1990 },
  sessions: [{ date: '2026-12-25', exercises: [lift('Bench Press', 150, 3), lift('Barbell Row', 130, 5), lift('Overhead Press', 85, 3), lift('Calf Raise', 120, 10)] }, { date: '2026-12-23', exercises: [lift('Squat', 190, 3), lift('Deadlift', 290, 2)] }],
  /* the days of 27 Dec, when this was written: only what stood before LEVELS_AGAIN (06-body.js, 26 Dec) counts as shown before, so days counted back from today stopped waiting on 30 Dec */
  /* seen long ago: every muscle was a Beginner or Novice then, so each has a level-up waiting */
  levelsSeen: Object.fromEntries(['traps', 'shoulders', 'rearDelts', 'chest', 'upperBack', 'biceps', 'triceps', 'forearms', 'lowerBack', 'glutes', 'quads', 'adductors', 'hamstrings', 'calves'].map((key, index) => [key, 1 + index % 2])) });
const open = async (browser, phone, moment = false) => {
  const context = await browser.newContext({ viewport: phone ? { width: 393, height: 852 } : { width: 1440, height: 900 }, ...(phone ? { hasTouch: true, isMobile: true } : {}), serviceWorkers: 'block' }), page = await context.newPage();
  page.on('pageerror', (error) => say(false, `error: ${error.message}`));
  await context.addInitScript((log) => { if (!localStorage.getItem('exodia.v1')) localStorage.setItem('exodia.v1', log); localStorage.setItem('exodia.highlightsSeen', 'x'); }, LOG);
  if (!moment) await context.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { momentTouch = Date.now() + 1e9; })); /* they wait, so the body is looked at with them unseen */
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  await page.goto(`${process.env.BASE}/#/`);
  await page.waitForFunction("typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 60000 });
  /* every muscle on the figure against its level now, read from what the figure itself draws with */
  const same = async (what, who = 'body3d') => {
    const wrong = await page.evaluate((name) => {
      const figure = name === 'beside' ? bodyBeside : body3d, drawn = figure.debug.colours()[0], levels = muscleLevels(), flat = (colour) => colour.replace('#', '').toLowerCase();
      return MUSCLES.map(([key]) => { const level = levels[key], want = flat(level ? themeColour(TIER_VARS[tierOf(level)[2]]) : themeColour('--bodyPlain')), got = drawn[key]; return got.colour === want && got.fin === (level ? levelFinish(level) : 0) ? '' : `${key} ${got.colour}/${got.fin}, the list says ${want}`; }).filter(Boolean);
    }, who);
    say(!wrong.length, what, wrong.join('; '));
  };
  return { page, same };
};
const dark = (on) => `view.night = ${on}; nightNow(); render()`;
const PARTS = [
  async (browser) => { const { page, same } = await open(browser, false);
    say(await page.evaluate('levelUps().length') > 5, 'there are level-ups waiting');
    await same('the head on Home'); await page.evaluate(dark(true)); await same('switched to the dark page');
    await page.waitForFunction("besideState === 'ready'", null, { timeout: 60000 }); await same('the body beside Home', 'beside'); await page.evaluate(dark(false)); await same('beside Home, back in the light', 'beside'); await page.evaluate(dark(true));
    await page.evaluate("bodyBeside && besideOpen()"); await page.waitForTimeout(500); await same('opened from beside Home');
    const list = await page.evaluate(() => { const was = document.querySelector('.b3dList'), row = was.querySelector('.tierElite'); let gone = 0; new MutationObserver((all) => { gone += all.length; }).observe(was, { childList: true, subtree: true }); for (let i = 0; i < 3; i++) { lastPageHtml = ''; render(); } return new Promise((done) => setTimeout(() => done({ same: was === document.querySelector('.b3dList') && was.contains(row), gone }), 50)); });
    say(list.same && !list.gone, 'the list stands still through redraws', JSON.stringify(list));
    const picked = await page.evaluate(() => { const rows = () => document.querySelectorAll('.b3dList .muscleRow.picked, .b3dList .muscleRow.open').length, was = document.querySelector('.b3dList'); pickMuscle('chest'); render(); const on = rows(); pickMuscle(null); render(); return { on, off: rows(), same: was === document.querySelector('.b3dList') }; });
    say(picked.on > 0 && picked.off === 0 && picked.same, 'a row still opens and closes in it', JSON.stringify(picked));
    /* a new version: never in sight, never with the body open */
    const goes = await page.evaluate(() => { const see = (hidden, focus, away = AWAY_LONG) => { goneSince = hidden ? Date.now() - away : 0; Object.defineProperty(document, 'hidden', { value: hidden, configurable: true }); Object.defineProperty(document, 'hasFocus', { value: () => focus, configurable: true }); return outOfSight(); }, opened = see(true, false); view.body3dOpen = false; const all = [opened, see(false, false), see(true, false, 60000), see(true, false)]; see(false, true); view.body3dOpen = true; return all.join(); });
    say(goes === 'false,false,false,true' /* on a computer after ten minutes (Marcus, 28 Dec) */, 'a new version waits while you can see Exodia', goes); },
  async (browser) => { const { page, same } = await open(browser, false); await page.evaluate(dark(true)); await page.evaluate('brainOpen()'); await page.waitForFunction('view.brain && !veilBusy', null, { timeout: 30000 });
    await page.evaluate('view.flesh = true; brainGo({ sel: null, note: null, body: true, stay: true }); render()'); await same('Anatomy in Mind');
    await page.evaluate("body3dState = 'failed'; bodyAgain()"); await page.waitForFunction("body3dState === 'ready'", null, { timeout: 30000 }); say(true, 'a body that failed comes back'); },
  async (browser) => { const { page, same } = await open(browser, true, true); /* a level-up opens by itself and stays until Done (38-moment.js) */
    await page.waitForFunction('view.moment?.on && view.body3dOpen', null, { timeout: 40000 }); say(true, 'a level-up opens by itself');
    for (let left = 20; left && await page.evaluate('Boolean(view.moment)'); left--) { await page.click('[data-action="moment-done"]'); await page.waitForTimeout(300); }
    say(await page.evaluate('!view.moment && !levelUps().length'), 'Done takes them away one after another');
    await page.waitForFunction("view.route === 'home' && document.querySelector('.brainCard canvas')", null, { timeout: 20000 }); await page.waitForTimeout(700); await page.evaluate('render()'); await same('after the level-ups'); }
];
(async () => {
  const CHROME = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] };
  await Promise.all(PARTS.map(async (part) => { const own = await chromium.launch(CHROME); await part(own).catch((error) => say(false, `stopped: ${error.message.slice(0, 300)}`)); await own.close(); }));
  console.log(fails ? `Colours check: ${fails} of ${seen} are wrong.` : `Colours check passed: ${seen} looks, the body has the list's colours in all of them.`);
  process.exit(fails ? 1 : 0);
})();

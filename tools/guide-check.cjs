// The guide in the mind says what the app really has (Marcus, 26 Dec: "when stuff changes, it needs to update"): every zone with its own
// name, what it is for and where it is, every button you see with its own icon and label; it opens by itself once, only without notes.
// An empty zone is dim with examples that land in it, and lights up with the first note. Nothing on the page moves.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/guide-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Guide check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails++; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, more); };
const LOG = JSON.stringify({ version: 1, deviceId: 'guide-check', name: 'Guide test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
const run = async (browser, width, height) => {
  const phone = width < 1000, at = phone ? 'phone' : 'computer';
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone, serviceWorkers: 'block' }), page = await context.newPage();
  page.on('pageerror', (error) => say(false, `${at}, error: ${error.message}`));
  await context.addInitScript((data) => { if (localStorage.getItem('exodia.v1')) return; localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); }, LOG);
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  const ready = async () => { await page.goto(`${process.env.BASE}/#/`); await page.waitForFunction("typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 40000 }); };
  const calm = async (ms = 700) => { await page.waitForTimeout(200); await page.waitForFunction('!veilBusy', null, { timeout: 30000 }); await page.waitForTimeout(ms); };
  const press = (what) => (phone ? page.tap(what) : page.click(what)), shot = async (name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${at}-${name}.png` }); };
  const title = () => page.evaluate("document.querySelector('.mindGuide h2')?.textContent ?? null");
  /* what the page has, read from the page and not from the guide */
  const tools = () => page.evaluate(() => [...document.querySelectorAll('.openTools button:not(.guideTool)')].filter((one) => one.checkVisibility({ visibilityProperty: true })).map((one) => [one.getAttribute('aria-label'), one.querySelector('svg').innerHTML]));
  const places = () => page.evaluate(() => JSON.stringify([...document.querySelectorAll('.openTools button, .dock button')].filter((one) => one.checkVisibility()).map((one) => { const { left, top } = one.getBoundingClientRect(); return [one.getAttribute('aria-label') || one.className, Math.round(left), Math.round(top)]; })));
  const lastStep = async (where) => {
    await press('.guideNext'); await page.waitForTimeout(350); await press('.guideNext'); await page.waitForTimeout(350);
    const said = await page.evaluate(() => [...document.querySelectorAll('.mindGuide div.guideRow')].map((one) => [one.querySelector('span').textContent, one.querySelector('svg').innerHTML])), real = await tools();
    say(real.length > 1 && JSON.stringify(said) === JSON.stringify(real), `${at}, ${where}: the guide shows every button there is, with its own icon and label`, JSON.stringify([said.map(([name]) => name), real.map(([name]) => name)]));
    say(await page.evaluate("(inside ? insideHow() : []).every((line) => document.querySelector('.mindGuide').textContent.includes(line))"), `${at}, ${where}: and how you look around`); await shot(`${where}-buttons`);
  };
  await ready(); await page.evaluate('brainOpen()'); await calm(1200);
  say(await title() === 'Your mind', `${at}, without notes the guide opens by itself`, await title()); await shot('first');
  await page.waitForTimeout(1500); say(await title() === 'Your mind', `${at}, and it stays open`);
  const before = await places();
  await press('.guideNext'); await page.waitForTimeout(400);
  const zones = await page.evaluate(() => [[...document.querySelectorAll('.mindGuide button.guideRow')].map((row) => [row.querySelector('span').firstChild.textContent, row.querySelector('small').textContent, row.querySelector('em').textContent, getComputedStyle(row).getPropertyValue('--place').trim()].join('|')), BRAIN_PARTS.map((part) => [part.name, part.why, part.where, getComputedStyle(document.documentElement).getPropertyValue(part.color).trim()].join('|'))]);
  say(zones[0].length > 5 && zones[0].join() === zones[1].join(), `${at}, every zone is in the guide as it is in the brain`, JSON.stringify(zones));
  say(await page.evaluate('BRAIN_PARTS.every((part) => part.where && part.why && part.tries?.length)'), `${at}, every zone says where it is and has examples`);
  await press('.guideRow[data-part="1"]'); await page.waitForTimeout(500); say(await page.evaluate('view.brain.sel') === 1 && await title(), `${at}, a tap on a zone in the guide shows it in the brain, the guide stays`); await shot('zones');
  await press('.guideTool'); await page.waitForTimeout(300); say(await title() === null, `${at}, the ? closes it`);
  const both = await page.evaluate(() => { guideOpen(); timeOpen(); const one = [Boolean(document.querySelector('.mindGuide')), Boolean(document.querySelector('.timeline'))]; guideOpen(); const two = [Boolean(document.querySelector('.mindGuide')), Boolean(document.querySelector('.timeline'))]; guideClose(); return [...one, ...two].join(); }); say(both === 'false,true,true,false', `${at}, the guide and the timeline never stand over each other`, both); await page.waitForTimeout(900); let after = await places(); for (let i = 0; i < 15 && after !== before; i++) { await page.waitForTimeout(200); after = await places(); } /* the button you pressed grows back first */ say(after === before, `${at}, no button moved`, `${before}\n${after}`);
  await page.evaluate('brainGo({ sel: null, note: null })'); await press('.guideTool'); await page.waitForTimeout(400); say(await title() === 'Your mind', `${at}, and opens it again from the start`); await lastStep('outside');
  await press('.guideNext'); await page.waitForTimeout(300); say(await title() === null, `${at}, after the last step it is gone`);
  /* the examples: each lands in its own zone, by the rule every note goes by */
  const wrong = await page.evaluate(() => { brainGo({ sel: null, note: null }); return BRAIN_PARTS.flatMap((part) => part.tries.map((text) => [part.id, placeGoes(text), text])).filter(([own, goes]) => own !== goes); });
  say(!wrong.length, `${at}, every example lands in its own zone`, JSON.stringify(wrong));
  say(await page.evaluate("partsFull().join('')") === '00000000', `${at}, nothing in it: every zone is dim`);
  if (!phone) { await page.evaluate('brainGo({ sel: 0, note: null })'); await page.waitForTimeout(600); } /* there the examples stand under their own zone */
  const example = await page.evaluate("document.querySelector('.bnTry').dataset.text"); await press('.bnTry'); await page.waitForTimeout(300); say(await page.evaluate("[draft.value, document.activeElement.id].join('|')") === `${example}|draft`, `${at}, a tap on an example puts it in the box`); 
  await press('.dock [data-action="send"]'); await page.waitForTimeout(900); say(await page.evaluate("partsFull().join('')") === '10000000', `${at}, the first note lights its zone and no other`, await page.evaluate("partsFull().join('')")); await shot('unlocked');
  await page.evaluate("brainGo({ sel: null, note: null }); insideOpen()"); await page.waitForFunction('inside?.frame', null, { timeout: 40000 }); await calm(); await press('.guideTool'); await page.waitForTimeout(400); await lastStep('inside');
  /* once is once, and never for someone with notes */
  await page.reload(); await ready(); await page.evaluate("localStorage.removeItem('exodia.tips')"); await page.evaluate('brainOpen()'); await calm(); say(await title() === null, `${at}, with a note it never opens by itself`);
  await page.evaluate("openNotes(); notes.splice(0, notes.length); view.brainNotes = notes; saveBrainNotes(); localStorage.setItem('exodia.tips', '[\"mind\"]')"); await ready(); await page.evaluate('brainOpen()'); await calm(); say(await title() === null, `${at}, and without notes only the first time`);
  await context.close();
};
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  await Promise.all([[393, 852], [1440, 900]].map((size) => run(browser, ...size).catch((error) => say(false, `stopped at ${size[0]}: ${error.message.slice(0, 300)}`))));
  await browser.close();
  console.log(fails ? `Guide check: ${fails} things are wrong.` : 'Guide check passed: the guide says what the app has, an empty zone is dim with examples that land in it.');
  process.exit(fails ? 1 : 0);
})();

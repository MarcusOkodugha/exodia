// Same screens: proves a change didn't alter anything it shouldn't. Draws ~17 screens (Home, an open day, Quick add,
// Trends, Log, Settings, Admin, onboarding, a friend's page, Train together…) at phone and computer size, once from a
// committed version and once from the files as they are now, with the same clock, the same "random" numbers, no
// animation and no 3D spin, and compares every pixel.
// Use: node tools/same-screens.cjs [git ref, default HEAD] [out folder, default /tmp/same-screens]
//      ADMIN=0: what friends see. A beta (featureOn) must say SAME everywhere there.
//      (needs the playwright npm package with chromium, like tools/core-flows.cjs)
// Prints SAME or DIFF per screen; for a DIFF it writes old/new pictures and how many pixels changed, and where.
// A refactor should give SAME everywhere (or only differences you meant). Visual changes show exactly what moved.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execSync } = require('child_process');

const ref = process.argv[2] || 'HEAD';
const out = process.argv[3] || path.join(os.tmpdir(), 'same-screens');
fs.mkdirSync(out, { recursive: true });
const repo = path.join(__dirname, '..');
const oldDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exodia-old-'));
execSync(`git archive ${ref} public | tar -x -C ${oldDir}`, { cwd: repo });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const serve = (root) => new Promise((resolve) => {
  const server = http.createServer((request, response) => {
    let file = path.join(root, decodeURIComponent(request.url.split('?')[0]));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
    response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(file).pipe(response);
  });
  server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
});

// Fixed data: a long log, a day with holds and bodyweight sets, a friend with a message that didn't go through.
const NOW = new Date('2026-11-28T14:00:00');
const day = (offset) => { const d = new Date(NOW.getTime() - offset * 86400000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const lifts = ['Squat', 'Bench Press', 'Deadlift', 'Overhead Press', 'Barbell Row', 'Lat Pulldown', 'Leg Press', 'Barbell Curl', 'Triceps Pushdown', 'Cable Curl'];
const sessions = [];
for (let o = 0; o < 900; o += 3) sessions.push({ date: day(o), cardio: o % 6 ? 0 : 30, exercises: lifts.filter((_, i) => (i + o) % 3).slice(0, 5).map((name) => ({ name, sets: [60, 100, 100, 100].map((kg, k) => ({ kg: String(kg + ((900 - o) / 10 | 0)), reps: String(5 + k), edited: true })) })) });
const big = JSON.stringify({ version: 1, deviceId: 'x', name: 'Marcus', started: true, bests: {}, body: { kg: 100, sex: 'male', cm: 194, age: 26 }, sessions, log: Array.from({ length: 60 }, (_, i) => ({ at: NOW.getTime() - i * 3e6, said: 'bench 100 for 5', did: ['Added Bench Press'] })) });
const holds = JSON.stringify({ version: 1, deviceId: 'x', name: 'Test', started: true, bests: {}, body: { kg: 75, sex: 'male', cm: 180 }, sessions: [{ date: day(0), exercises: [{ name: 'Plank', sets: [{ kg: '0', reps: '1', sec: '60', edited: true }, { kg: '10', reps: '1', sec: '45', edited: true }] }, { name: 'Chin-Up', sets: [{ kg: '0', reps: '9', edited: true }, { kg: '10', reps: '6', edited: true }] }, { name: 'Bench Press', sets: [{ kg: '100', reps: '5', edited: true }] }] }] });
const social = { me: { name: 'Marcus', handle: 'aaaaaaaaaaaaaaaa', shares: {} }, friends: [{ handle: 'bbbbbbbbbbbbbbbb', name: 'Romi', shares: { recovery: true, strength: true, workouts: true }, body: { kg: 75, sex: 'male', cm: 180, exact: true }, sessions: [], tops: [{ name: 'Bench Press', date: '2026-10-01', set: { kg: 90, reps: 5 } }], admin: { errors: 1, failed: [{ at: NOW.getTime() - 86400000, said: 'Bro planky', did: 'Not logged: Nothing to log', by: 'gemini-3.5-flash-lite' }] } }], requests: [], asked: [], plans: [], notices: [] };

const CASES = [
  ['home', big, '#/', []], ['day-holds', holds, '#/', []], ['quick-add', big, '#/', ['[data-action="open-quick"]']], ['quick-add-top', big, '#/', ['[data-action="open-quick"]', '.sheetTop']],
  ['add-lift', big, '#/', ['[data-action="open-quick"]', '.quickAdd [data-action="pick"] >> nth=1']],
  ['trends', big, '#/trends', []], ['log', big, '#/log', []], ['settings', big, '#/you', []], ['admin', big, '#/admin', []], ['feedback', big, '#/feedback', []], ['import', big, '#/import', []],
  ['onboarding', null, '#/', []], ['onboarding-done', null, '#/', ['type:#onboardName=Ann', 'type:#onboardLast=Lee', 'type:[data-onboard="kg"]=70', '[data-action="onboard-start"]']],
  ['menu', big, '#/', ['[data-action="open-menu"]']],
  ['friend', big, '#/', ['eval:view.isAdmin = true; keepSocial(SOCIAL); location.hash = "#/friend/bbbbbbbbbbbbbbbb"']], ['together', big, '#/', ['eval:keepSocial(SOCIAL); location.hash = "#/together"']], ['notifications', big, '#/', ['eval:keepSocial(SOCIAL); location.hash = "#/notifications"']]
];

/* only some of them: PARTS='home;trends' (tools/pick.cjs) */
const PARTS = process.env.PARTS?.split(';'), SHOWN = CASES.filter(([name]) => !PARTS || PARTS.includes(name));

const shoot = async (browser, base, width, [part, state, hash, steps]) => {
  const context = await browser.newContext({ viewport: { width, height: width > 900 ? 950 : 852 }, reducedMotion: 'reduce' });
  context.touchPart = part; /* tools/touch-hook.cjs */
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.clock.install({ time: NOW });
  await page.clock.pauseAt(NOW);
  await page.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ cursor: 1, sessions: [], launched: ['friends', 'notifications', 'cardio'], admin: process.env.ADMIN !== '0' }) }));
  await page.addInitScript(([saved, soc]) => { let seed = 7; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); window.SOCIAL = soc; if (saved) localStorage.setItem('exodia.v1', saved); localStorage.setItem('exodia.tips', JSON.stringify(['log', 'edit', 'top'])); }, [state, social]);
  await page.goto(`${base}/${hash}`);
  await page.clock.runFor(1500);
  for (const step of steps) {
    if (step.startsWith('eval:')) await page.evaluate(step.slice(5)).catch((error) => errors.push(error.message));
    else if (step.startsWith('type:')) { const at = step.lastIndexOf('='); await page.fill(step.slice(5, at), step.slice(at + 1)).catch(() => errors.push(`step ${step}`)); }
    else await page.click(step, { timeout: 3000 }).catch(() => errors.push(`step ${step}`));
    await page.clock.runFor(800);
  }
  await page.clock.runFor(1500);
  // The invite link shows the address the app runs on, which differs between the two servers.
  await page.evaluate(() => { const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let node = walk.nextNode(); node; node = walk.nextNode()) node.nodeValue = node.nodeValue.replace(/\bv\d{3}\b.*/, 'version').replace(/https?:\/\/127\.0\.0\.1:\d+/g, 'https://exodia'); }).catch(() => {});
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const png = await page.screenshot({ animations: 'disabled', caret: 'hide' });
  await context.close();
  return { png, errors };
};

const pixels = async (page, a, b) => page.evaluate(async ([one, two]) => {
  const load = (src) => new Promise((resolve) => { const image = new Image(); image.onload = () => resolve(image); image.src = `data:image/png;base64,${src}`; });
  const [x, y] = await Promise.all([load(one), load(two)]);
  const data = (image) => { const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height; const g = canvas.getContext('2d'); g.drawImage(image, 0, 0); return g.getImageData(0, 0, image.width, image.height).data; };
  const d1 = data(x), d2 = data(y);
  let count = 0, top = Infinity, bottom = -1;
  /* letters are drawn a hair differently from run to run: a pixel only counts when nothing beside it in the other picture looks like it */
  const off = (one, i, two, j) => Math.abs(one[i] - two[j]) + Math.abs(one[i + 1] - two[j + 1]) + Math.abs(one[i + 2] - two[j + 2]) > 30, wide = x.width;
  const alone = (one, two, i) => { const px = (i / 4) % wide, py = Math.floor(i / 4 / wide); for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) { const nx = px + dx, ny = py + dy; if (nx >= 0 && ny >= 0 && nx < wide && ny < x.height && !off(one, i, two, (ny * wide + nx) * 4)) return false; } return true; };
  for (let i = 0; i < d1.length; i += 4) if (off(d1, i, d2, i) && (alone(d1, d2, i) || alone(d2, d1, i))) { count += 1; const row = Math.floor(i / 4 / wide); top = Math.min(top, row); bottom = Math.max(bottom, row); }
  return { count, top, bottom };
}, [a.toString('base64'), b.toString('base64')]);

(async () => {
  const [before, after] = await Promise.all([serve(path.join(oldDir, 'public')), serve(path.join(repo, 'public'))]);
  const browser = await chromium.launch();
  const helper = await browser.newPage();
  let changed = 0;
  for (const width of [393, 1440]) for (const testCase of SHOWN) {
    let [one, two] = [await shoot(browser, before.base, width, testCase), await shoot(browser, after.base, width, testCase)];
    /* Chrome draws the letters of a page in one of two ways, by chance: a real change differs from every picture of the old one */
    for (let more = 4; more && (await pixels(helper, one.png, two.png)).count; more -= 1) { if (more % 2) one = await shoot(browser, before.base, width, testCase); else two = await shoot(browser, after.base, width, testCase); }
    const name = `${width}-${testCase[0]}`;
    const errors = two.errors.length ? `  errors now: ${two.errors.join(' | ')}` : '';
    if (one.png.equals(two.png)) { console.log(`SAME ${name}${errors}`); continue; }
    const diff = await pixels(helper, one.png, two.png);
    if (!diff.count) { console.log(`SAME ${name} (only invisible shading differences)${errors}`); continue; }
    changed += 1;
    fs.writeFileSync(path.join(out, `${name}-old.png`), one.png);
    fs.writeFileSync(path.join(out, `${name}-new.png`), two.png);
    console.log(`DIFF ${name}: ${diff.count} pixels, rows ${diff.top}-${diff.bottom}${errors}`);
  }
  console.log(changed ? `\n${changed} screens changed; old/new pictures in ${out}` : '\nEvery screen is the same.');
  await browser.close();
  before.server.close();
  after.server.close();
  fs.rmSync(oldDir, { recursive: true, force: true });
})();

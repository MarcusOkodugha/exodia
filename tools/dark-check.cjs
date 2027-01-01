// The dark page (Marcus, 26 Dec: "the icons not being correct in dark mode. Audit everything"). Things kept being forgotten in the same
// way: a light colour written straight into a stylesheet, so on the dark page an icon was white on white (the lock, B, the stop button
// while recording) or a square was gone (the empty days of the calendar). Two looks at it:
//   1. the stylesheets: no colour of the light page written out; it gets a name in theme.css with a dark twin (KNOWN: what was looked at)
//   2. every screen here, light and dark in the same state, from the pictures themselves: an icon or word you can see in the light must
//      be visible in the dark, a surface that shows must still show, and nothing may stay a light patch.
// Use: sh tools/with-server.sh node tools/dark-check.cjs      ONLY=typing: one screen    SHOTS=<folder> keeps the pictures, light beside dark
// A new screen, panel or state gets a line in SCENES. ON_PURPOSE is only for what Marcus wants light on the dark page.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { ONLY, SHOTS, BASE } = process.env;
let fails = 0;
const say = (ok, what) => { if (!ok) fails += 1; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); };
/* 1. Looked at on 26 Dec: they lie on clay, on blue, on a level's colour or on a picture, or read well on both pages. */
const KNOWN = new Set(['#FFFFFF', '#E9B9A2', '#8F8C81', '#B4B2A9', '#7A7973', '#F2B08E', '#C96442', '#8E897D', '#3F2E25', '#4A4740', '#2F4A33', '#D94A2B', '#E8C7B8', '#A8A397', '#FFF', '#000']);
for (const name of fs.readdirSync(path.join(__dirname, '../public')).filter((file) => file.endsWith('.css') && file !== 'theme.css')) {
  const css = fs.readFileSync(path.join(__dirname, '../public', name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, (words) => words.replace(/[^\n]/g, ' '));
  css.split('\n').forEach((line, at) => {
    for (const [, what, value] of line.matchAll(/([\w-]+)\s*:\s*([^;{}]*)/g)) {
      if (/shadow|mask|filter/.test(what)) continue;
      const ink = value.match(/rgba?\(\s*20[ ,]+20[ ,]+19[^)]*\)/)?.[0], hex = (value.match(/#[0-9a-f]{3,8}\b/gi) || []).find((one) => !KNOWN.has(one.toUpperCase()));
      if (ink || hex) say(false, `${name}:${at + 1} ${what}: ${ink || hex} has no dark twin: give it a name in theme.css`);
    }
  });
}
/* 2. */
const day = (back) => { const at = new Date(Date.now() - back * 86400000); return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`; };
const LIFTS = [['Bench Press', 80], ['Squat', 110], ['Deadlift', 140], ['Overhead Press', 50], ['Barbell Row', 70], ['Barbell Curl', 35]];
const sessions = [{ date: day(0), cardio: 0, note: 'felt strong', exercises: [{ name: 'Bench Press', sets: [{ kg: '100', reps: '5' }] }] }];
for (let back = 2; back <= 60; back += 2) sessions.push({ date: day(back), cardio: back % 6 ? 0 : 30, exercises: LIFTS.filter((_, at) => (at + back / 2) % 2 === 0).map(([name, kg]) => ({ name, sets: [8, 6, 5].map((reps) => ({ kg: String(Math.round(kg * (1.6 - back / 100))), reps: String(reps) })) })) });
const LOG = JSON.stringify({ version: 1, deviceId: 'dark', name: 'Dark test', started: true, bests: {}, body: { kg: 90, sex: 'male', cm: 185, age: 30 }, sessions, log: [{ at: Date.now() - 9e5, said: 'blorg 12', did: ["Not logged: Didn't understand that one."] }, { at: Date.now() - 6e5, said: 'bench 100 5', did: ['Added Bench Press 1 set to Today'] }] });
const FRIEND = 'bbbbbbbbbbbbbbbb';
const SOCIAL = { me: { name: 'Test', handle: 'aaaaaaaaaaaaaaaa', shares: {} }, friends: [{ handle: FRIEND, name: 'Friend', shares: { recovery: true, strength: true, workouts: true }, body: { kg: 75, sex: 'male', cm: 180, exact: true }, sessions: [{ date: day(1), exercises: [{ name: 'Squat', sets: [{ kg: '100', reps: '5' }] }] }], tops: [] }], requests: [{ handle: 'cccccccccccccccc', name: 'Anna' }], asked: [], plans: [], notices: [] };
const NOTES = `openNotes(); [['a', 'todo', 'Fix the lamp', 0], ['b', 'todo', 'Buy chalk', 1], ['c', 'thoughts', 'The light was nice', 5], ['d', 'people', 'Anna likes tulips', 9]].forEach(([id, place, text, back], at) => Object.assign(addNote(text, { forced: place, onDay: false }), { id, done: at === 1, at: Date.now() - back * 864e5 })); saveNotes(); render()`;
const social = 'keepSocial(SOCIAL); render()', ask = (what) => `eval:Object.assign(view, ${what}, { composer: true }); render()`;
/* [name, page, steps]: a step is a button to tap, eval:code or type:words */
const SCENES = [
  ['home', '#/', []], ['menu', '#/', [`eval:${social}`, '[data-action="open-menu"]']], ['quick add', '#/', ['[data-action="open-quick"]']], ['day editing', '#/', ['[data-action="edit-day"]']], ['writing in the day\'s note', '#/', ['[data-action="edit-day"]', '[data-action="add-note"]']],
  ['typing', '#/', ['#draft', 'type:bench 100x5']], ['a note', '#/', [`eval:${NOTES}`, '#draft', 'type:call Anna about the tulips']], ['a locked note', '#/', [`eval:${NOTES}`, '#draft', 'type:a secret', '[data-action="note-mind"]', '[data-action="note-lock"]']], ['commands', '#/', ['#draft', 'type:/']], ['a long text', '#/', ["eval:openNotes(); takeLong(Array.from({ length: 7 }, (unused, at) => `Lamp ${at}\\n1. Cold in the morning and warm in the evening, all by itself\\n2. No app and no button on it`).concat('Squat felt light today\\nSquat 120x5\\nThe new shoes help me stand still.\\nI should write down which shoes they are.').join('\\n\\n')); for (const batch of cuts()) cutReady(batch, cutPhone(batch)); location.hash = '#/ideas'; view.cutOpen = cutKey(cuts()[0], cuts()[0].parts[1]); render()"]], ['recording', '#/', ['eval:view.listening = true; view.listeningAt = Date.now(); render()']],
  ['remove?', '#/', [ask('{ confirm: { result: {}, text: "Bench Press today" } }')]], ['a variant?', '#/', [ask('{ variantAsk: [{ variant: "Pause Bench", name: "Bench Press" }] }')]], ['a message', '#/', ['[data-action="edit-day"]', '[data-action="delete-exercise"]']],
  ['trends', '#/trends', []], ['recovery', '#/trends', ['eval:view.muscleMode = "recovery"; render()']], ['levels', '#/trends', ['[data-action="level-info"]']], ['anatomy through time', '#/trends', ['eval:if (doorsOn()) timeOpen(); else { view.growOpen = true; render(); }']],
  ['log', '#/log', []], ['settings', '#/you', []], ['what is new', '#/', ['eval:view.changes = { 5: ["A line to read"], 6: ["Another line", "And one more"] }; keep(LOG_KEY, "4"); view.appVersion = 6; logOpen()']], ['help', '#/help', []], ['import', '#/import', []], ['friends', '#/friends', [`eval:${social}`]], ['a friend', '#/', [`eval:${social}; location.hash = "#/friend/${FRIEND}"`]], ['together', '#/', [`eval:${social}; location.hash = "#/together"`]], ['notifications', '#/', [`eval:${social}; location.hash = "#/notifications"`]],
  ['admin', '#/admin', []], ['developer', '#/admin', ['.adminLeftBtn[data-panel="dev"]']], ['welcome', '#/', ['fresh', '[data-action="onboard-bring"]']], ['how hands steer', '#/trends', ['eval:document.body.insertAdjacentHTML("beforeend", `<div class="handGuide on" style="opacity: 1; top: 200px; left: 8px">${HAND_HOW(false, true)}</div>`)']], ['the card over the body', '#/trends', ['eval:document.body.insertAdjacentHTML("beforeend", \'<div class="body3dInfo on"><p class="b3iHead">Set by</p><div class="b3iTop"><span class="b3iName">Bench Press</span></div><p class="b3iNext">Next: Elite</p></div>\')']],
  /* the same page for someone without the betas: dark mode is everyone's since 27 Dec */
  ...[['home', '#/'], ['trends', '#/trends'], ['log', '#/log'], ['settings', '#/you'], ['friends', '#/friends']].map(([name, hash]) => [`${name}, a friend's phone`, hash, [], 'friend'])
];
/* The stop button and the two dark pills of the light page turn light, as everything in the text's colour does; the second recovery step is a colour Marcus chose, and Elite is his polished metal, as bright on both pages with a dark number on it (26 Dec). */
const ON_PURPOSE = /stopBtn|demoPill|testPill|recov2|tierElite|muscleSwatch|fav\b|avatar/;
/* The box and what stands on it glow, so just outside them is no plain page: their edge is looked at in the pictures of SHOTS. */
const GLOWS = /\.(prompt|confirm|toast|newsCard|handGuide|body3dInfo)[^ ]*$/;
const collect = () => {
  const out = [], name = (one) => { const path = []; for (let up = one, at = 0; up && up !== document.body && at < 3; up = up.parentElement, at += 1) path.unshift(`${up.tagName.toLowerCase()}${[...up.classList].map((word) => `.${word}`).join('')}${up.dataset?.action ? `[${up.dataset.action}]` : ''}`); return path.join(' > '); };
  const veil = document.querySelector('.dock .prompt')?.getBoundingClientRect().top - 48; /* right above the box the page fades away under a blur, light and dark: what is there is looked at one step further down */
  for (const one of document.querySelectorAll('body *')) {
    if ((one.closest('svg') && one.tagName !== 'svg') || !one.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const box = one.getBoundingClientRect(); if (box.width < 3 || box.height < 3) continue;
    const x = Math.max(0, box.x), y = Math.max(0, box.y), w = Math.min(innerWidth, box.right) - x, h = Math.min(innerHeight, box.bottom) - y; if (w < 3 || h < 3 || h < box.height * 0.9 || (box.top < veil + 48 && box.bottom > veil && box.height < 60 && !one.closest('.dock'))) continue;
    const top = document.elementFromPoint(x + w / 2, y + h / 2); if (!top || !(top === one || one.contains(top) || top.contains(one))) continue;
    const look = getComputedStyle(one), seen = { x, y, w, h, name: name(one) };
    if (/^(svg|INPUT|TEXTAREA|IMG)$/.test(one.tagName) || [...one.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim())) out.push({ ...seen, kind: 'ink' });
    if ((look.backgroundColor !== 'rgba(0, 0, 0, 0)' || look.backgroundImage !== 'none') && box.height < 500 && box.width < innerWidth) out.push({ ...seen, kind: 'face' });
  }
  return out;
};
const judging = () => {
  const load = async (data) => { const picture = new Image(); picture.src = `data:image/png;base64,${data}`; await picture.decode(); const canvas = new OffscreenCanvas(picture.width, picture.height), pen = canvas.getContext('2d', { willReadFrequently: true }); pen.drawImage(picture, 0, 0); return pen.getImageData(0, 0, picture.width, picture.height); };
  const line = (value) => { const v = value / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, light = ([r, g, b]) => 0.2126 * line(r) + 0.7152 * line(g) + 0.0722 * line(b), apart = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const most = (dots) => { const count = new Map(); let best = [0, dots[0]]; for (const dot of dots) { const key = ((dot[0] >> 2) << 12) | ((dot[1] >> 2) << 6) | (dot[2] >> 2), seen = count.get(key) || [0, dot]; seen[0] += 1; count.set(key, seen); if (seen[0] > best[0]) best = seen; } return best[1]; };
  window.judge = async (day, night, list) => {
    const both = [await load(day), await load(night)];
    return list.map((one) => {
      const [inLight, inDark] = both.map((shot) => {
        const dot = (x, y) => { const at = (Math.max(0, Math.min(shot.height - 1, Math.round(y))) * shot.width + Math.max(0, Math.min(shot.width - 1, Math.round(x)))) * 4; return [shot.data[at], shot.data[at + 1], shot.data[at + 2]]; };
        const x0 = one.x * 2, y0 = one.y * 2, x1 = x0 + one.w * 2, y1 = y0 + one.h * 2;
        if (one.kind === 'face') { const inner = [], outer = []; for (let part = 0.2; part <= 0.8; part += 0.05) { const x = x0 + (x1 - x0) * part; inner.push(dot(x, y0 + 5), dot(x, y1 - 6)); outer.push(dot(x, y0 - 6), dot(x, y1 + 6)); } const face = light(most(inner)); return { apart: apart(face, light(most(outer))), under: face }; }
        const dots = []; for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) dots.push(dot(x, y));
        const under = light(most(dots)), far = dots.map((one) => apart(light(one), under)).sort((a, b) => b - a); return { apart: far[Math.floor(far.length * 0.012)] || 1, under };
      });
      const { apart: a } = inLight, { apart: b } = inDark; let wrong = '';
      if (one.kind === 'ink') { if ((b < 2.2 && a > Math.max(2.2, b * 1.15)) || (b < 3 && b < a * 0.35)) wrong = 'can hardly be seen'; }
      else if (a > 1.035 && b < 1 + Math.min(0.3, (a - 1) * 0.35)) wrong = 'is gone';
      if (one.kind === 'face' && inDark.under > 0.6 && inLight.under > 0.6) wrong = 'stays a light patch';
      return { ...one, wrong, a: a.toFixed(2), b: b.toFixed(2) };
    }).filter((one) => one.wrong);
  };
};
(async () => {
  const browser = await chromium.launch(), told = new Set(), left = SCENES.filter(([name]) => !ONLY || name.includes(ONLY));
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  /* before anything of Exodia runs: no white flash first */
  if (!ONLY) {
    const page = await (await browser.newContext({ serviceWorkers: 'block' })).newPage(); await page.addInitScript(() => localStorage.setItem('exodia.night', '1')); await page.route('**/js/*.js', (route) => route.abort()); await page.goto(`${BASE}/`);
    const first = await page.evaluate(() => [getComputedStyle(document.querySelector('.boot')).backgroundColor, document.querySelector('meta[name="theme-color"]').content].join(' ')); say(first === 'rgb(22, 22, 20) #161614', `the dark page starts dark: ${first}`); await page.context().close();
  }
  /* the switch in Settings, for a friend: a finger on it, dark at once, dark after a reload, and light again; nothing moves under the finger */
  if (!ONLY || ONLY === 'switch') {
    const context = await browser.newContext({ viewport: { width: 430, height: 932 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), page = await context.newPage();
    await context.addInitScript((log) => { if (!localStorage.getItem('exodia.v1')) localStorage.setItem('exodia.v1', log); }, LOG);
    await context.route((url) => !url.href.startsWith(BASE), (route) => route.abort());
    await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : /friends|social/.test(route.request().url()) ? SOCIAL : { admin: false, cursor: 1, sessions: [], meta: null }) }));
    const is = () => page.evaluate(() => { const row = document.querySelector('[data-action="dark-toggle"]'), { x, y } = row.getBoundingClientRect(); return { dark: `${row.getAttribute('aria-checked')} ${document.documentElement.classList.contains('night')} ${getComputedStyle(document.body).backgroundColor} ${document.querySelector('meta[name="theme-color"]').content}`, at: `${x} ${y}` }; });
    const open = async () => { await page.goto('about:blank'); await page.goto(`${BASE}/#/you`); await page.waitForSelector('[data-action="dark-toggle"]', { timeout: 20000 }); await page.waitForTimeout(1200); };
    const LIGHT = 'false false rgb(250, 249, 245) #FAF9F5', DARK = 'true true rgb(22, 22, 20) #161614';
    await open(); const first = await is(); say(first.dark === LIGHT, `light on a light phone: ${first.dark}`);
    await page.tap('[data-action="dark-toggle"]'); await page.waitForTimeout(500); const on = await is(); say(on.dark === DARK && on.at === first.at, `one tap on the switch is dark: ${on.dark}, at ${first.at} then ${on.at}`);
    const glide = await page.evaluate(async () => { const knob = () => document.querySelector('.darkSwitch svg').getBoundingClientRect().x, seen = new Set(), tap = () => document.querySelector('[data-action="dark-toggle"]').click(); tap(); for (let end = performance.now() + 400; performance.now() < end;) { await new Promise(requestAnimationFrame); seen.add(Math.round(knob())); } tap(); return seen.size; });
    say(glide > 3, `the knob glides over, seen in ${glide} places`);
    await open(); const again = await is(); say(again.dark === DARK, `still dark after a reload: ${again.dark}`);
    await page.tap('[data-action="dark-toggle"]'); await page.waitForTimeout(500); const off = await is(); say(off.dark === LIGHT && off.at === again.at, `the next tap is light again: ${off.dark}`);
    /* it follows the phone (Marcus, 30 Dec): live, at the start, and a pick against it is kept until it is taken back */
    const system = async (colorScheme) => { await page.emulateMedia({ colorScheme }); await page.waitForTimeout(700); return is(); }, saved = () => page.evaluate(() => `${localStorage.getItem('exodia.night')}|${localStorage.getItem('exodia.cardNight')}`), tap = async () => { await page.tap('[data-action="dark-toggle"]'); await page.waitForTimeout(500); return is(); };
    const keep = async (value) => { await page.evaluate((one) => { localStorage.setItem('exodia.night', one); localStorage.setItem('exodia.cardNight', one); }, value); await open(); return is(); };
    const evening = await system('dark'); say(evening.dark === DARK && evening.at === off.at, `the phone goes dark, Exodia too, nothing moves: ${evening.dark}`);
    await open(); say((await is()).dark === DARK, 'opened on a dark phone: dark');
    say((await system('light')).dark === LIGHT, 'the phone goes light, Exodia too');
    await tap(); await system('dark'); say((await system('light')).dark === DARK, 'dark picked on a light phone stays dark'); await open(); say((await is()).dark === DARK, 'also after a reload');
    await tap(); say(await saved() === '|' && (await system('dark')).dark === DARK, 'picked back: it follows again');
    await tap(); await system('light'); say((await system('dark')).dark === LIGHT, 'light picked on a dark phone stays light'); await open(); say((await is()).dark === LIGHT, 'also after a reload');
    await system('light'); say((await keep('1')).dark === DARK, 'dark from the old switch stays on a light phone');
    await system('dark'); say(await saved() === '|' && (await system('light')).dark === LIGHT, 'and follows once the phone was dark too');
    /* out of sight iOS shows both looks for its picture: nothing may change by it, and coming back the page is right at once */
    await keep('1'); await page.evaluate(() => Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.away }));
    await page.evaluate(() => { window.away = true; }); await system('dark'); say(await saved() === '1|1', 'out of sight nothing is decided'); await system('light');
    await page.evaluate(() => { localStorage.setItem('exodia.night', ''); }); await open(); await page.evaluate(() => { window.away = true; Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.away }); }); await system('dark'); say((await is()).dark === LIGHT, 'out of sight it waits');
    const back = await page.evaluate(() => { window.away = false; document.dispatchEvent(new Event('visibilitychange')); return document.documentElement.classList.contains('night'); }); say(back, 'back in sight it is dark in the same moment');
    await context.close();
  }
  const work = async () => {
    const lab = await (await browser.newContext()).newPage(); await lab.evaluate(judging);
    for (let scene = left.shift(); scene; scene = left.shift()) {
      const [name, hash, steps, who] = scene, admin = who !== 'friend', context = await browser.newContext({ viewport: { width: 430, height: 932 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: 'block', reducedMotion: 'reduce' }), page = await context.newPage();
      page.on('pageerror', (error) => { if (!/auraNameFit/.test(error.message)) say(false, `${name}: error: ${error.message}`); }); /* that one: a slow start, in TODO.md */
      await context.addInitScript(([log, friends]) => { window.SOCIAL = friends; if (log) localStorage.setItem('exodia.v1', log); localStorage.setItem('exodia.night', '1'); localStorage.setItem('exodia.highlightsSeen', 'hands,instant,paste,seethrough'); localStorage.setItem('exodia.tips', '["log","edit","top"]'); }, [steps[0] === 'fresh' ? '' : LOG, SOCIAL]);
      await context.route((url) => !url.href.startsWith(BASE), (route) => route.abort());
      await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d', 'cardio', 'notifications'] } : /friends|social/.test(route.request().url()) ? SOCIAL : { admin, cursor: 1, sessions: [], meta: null }) }));
      try {
        await page.goto(`${BASE}/${hash}`);
        await page.waitForFunction((boss) => window.__exodiaBooted && Boolean(view.isAdmin) === boss, admin, { timeout: 20000 }); await page.waitForTimeout(300);
        for (const step of steps) {
          if (step === 'fresh') continue;
          if (step.startsWith('eval:')) await page.evaluate(step.slice(5)); else if (step.startsWith('type:')) await page.keyboard.type(step.slice(5)); else { await page.locator(step).first().waitFor({ timeout: 4000 }); await page.evaluate((what) => document.querySelector(what).scrollIntoView({ block: 'center' }), step); await page.waitForTimeout(80); await page.locator(step).first().click({ timeout: 4000, force: true }); }
          await page.waitForTimeout(350);
        }
        await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation-play-state: paused !important; caret-color: transparent !important; }' });
        for (let down = 700; !steps.length && down < 4200; down += 700) { await page.evaluate((to) => { scroller().scrollTop = to; }, down); await page.waitForTimeout(60); } /* what is drawn late is drawn */
        await page.evaluate(() => { scroller().scrollTop = 0; }); await page.waitForTimeout(200);
        const far = await page.evaluate(() => scroller().scrollHeight - innerHeight).catch(() => 0);
        for (let down = 0; down === 0 || (down < far + 700 && down < 3600); down += 700) {
          if (down) await page.evaluate((to) => { scroller().scrollTop = to; }, down);
          const shot = async (dark) => { await page.evaluate((on) => { view.night = on; view.cardNight = on; document.querySelector('.brainCard')?.classList.toggle('night', on); nightNow(); }, dark); await page.waitForTimeout(120); return page.screenshot(); };
          let list, day, night;
          for (let again = 0; again < 5; again += 1) { /* only when nothing moved between the two pictures */
            day = await shot(false); list = await page.evaluate(collect); night = await shot(true);
            const now = new Map((await page.evaluate(collect)).map((one) => [`${one.kind} ${one.name} ${Math.round(one.x)} ${Math.round(one.y)}`, 1])), stay = list.filter((one) => now.has(`${one.kind} ${one.name} ${Math.round(one.x)} ${Math.round(one.y)}`));
            const still = stay.length > list.length * 0.97; list = stay; if (still) break; await page.waitForTimeout(400);
          }
          const wrong = await lab.evaluate(([a, b, all]) => judge(a, b, all), [day.toString('base64'), night.toString('base64'), list]), same = (all, one) => all.filter((other) => other.kind === one.kind && other.name === one.name).length;
          for (const one of wrong) {
            if (one.kind === 'face' && same(wrong, one) * 2 < same(list, one)) continue; /* a few of many squares, in the fade at the side */
            if ((one.kind === 'face' && (ON_PURPOSE.test(one.name) || GLOWS.test(one.name))) || told.has(one.name)) continue;
            told.add(one.name); say(false, `${name}: ${one.name} ${one.wrong} in the dark (${one.b}, in the light ${one.a})`);
          }
          if (SHOTS) { const file = path.join(SHOTS, `${name.replace(/\W+/g, '-')}-${down}`); fs.writeFileSync(`${file}-light.png`, day); fs.writeFileSync(`${file}-dark.png`, night); }
          if (steps.length && !/trends|friend|together|you/.test(hash + steps)) break; /* a panel or a state: the page under it was seen */
        }
      } catch (error) { say(false, `${name}: ${error.message.split('\n')[0]}`); }
      await context.close();
    }
  };
  await Promise.all([work(), work(), work()]);
  await browser.close();
  console.log(fails ? `Dark check: ${fails} problem(s)` : 'Dark check passed.');
  process.exit(fails ? 1 : 0);
})();

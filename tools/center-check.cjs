// Every letter, number and icon in a circle, square or button stands in its middle (Marcus, 28 Dec, about the 5 in Elite's square: "The 5
// is too low. Don't make this kind of mistake ever, I'm super strict about these"). It doesn't read the styles, it measures what is drawn:
// each page of the tap test (SCENES in taps-check.cjs) is taken twice, with and without what stands in the shapes; the difference is the
// ink, and its middle must be the shape's. A new button, badge or square is found by itself. Longer words are measured as an H, up and
// down only: a g hangs below the line and should.
//   sh tools/with-server.sh node tools/center-check.cjs      ONLY=home: one page   SAY=1 lists all   SHOTS=<folder> keeps what is off, large
const { SCENES, browserSide, stateOf, NOTES, SOCIAL, NOW } = require('./taps-check.cjs');
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { ONLY, SHOTS, SAY, BASE } = process.env;
/* [name, width, height, pixels per point, dark]; what may be off, in points: half a pixel is what a screen can't do better */
/* tall, so a whole page is in one picture */
const SCREENS = [['phone', 393, 2400, 3, false], ['computer', 1440, 1800, 1, true], ['computer sharp', 1440, 1800, 2, false]];
const MOST = (scale, kind) => (scale === 1 || kind === 'words' /* a line of words is put on a whole point here, also on a sharp screen */ ? 0.51 : 0.3);
const find = () => {
  const alpha = (colour) => { const all = colour.match(/[\d.]+/g) || []; return /^rgba?\(/.test(colour) ? Number(all[3] ?? 1) : 1; }, list = [];
  const painted = (one) => { const css = getComputedStyle(one); return (css.backgroundImage !== 'none' || alpha(css.backgroundColor) > 0.04 || (parseFloat(css.borderTopWidth) > 0 && parseFloat(css.borderLeftWidth) > 0 && alpha(css.borderTopColor) > 0.04)) && parseFloat(css.borderTopLeftRadius) >= 3; };
  for (const one of document.querySelectorAll('body *')) {
    if (one.closest('svg') || one.matches('input, textarea, img, canvas, .muscleSwatch') || !shownNow(one) || !painted(one)) continue;
    const { left, top, width, height } = one.getBoundingClientRect(); if (width < 9 || height < 9 || height > 52 || left < 0 || left + width > innerWidth) continue;
    const inside = [...one.querySelectorAll('*')]; if (one.querySelector('input') || inside.some((it) => !it.closest('svg') && painted(it))) continue;
    const words = one.textContent.trim(), icons = [...one.querySelectorAll('svg')].filter((svg) => !svg.querySelector('text') && svg.getClientRects().length);
    if (!words && icons.length !== 1) continue; if (words && icons.length > 0 && width < 60) continue;
    if (words && height > 1.95 * parseFloat(getComputedStyle(one).fontSize) * 1.6 && one.getClientRects().length > 1) continue;
    const kind = !words ? 'icon' : words.length <= 2 ? 'sign' : 'words';
    const leaves = kind === 'words' ? inside.concat(one).filter((it) => [...it.childNodes].some((node) => node.nodeType === 3 && node.data.trim())) : [];
    if (new Set(leaves.map((it) => Math.round(it.getBoundingClientRect().top / 8))).size > 1 && leaves.length > 1) continue; /* more lines */
    if (kind === 'words') { const lines = document.createRange(); lines.selectNodeContents(one); const tops = [...lines.getClientRects()].filter((box) => box.width).map((box) => box.top); if (Math.max(...tops) - Math.min(...tops) > 9) continue; }
    list.push({ one, kind, words, icon: icons[0], what: `${one.className?.baseVal ?? one.className ?? ''}`.trim() || one.tagName, action: one.dataset.action || '', box: null });
  }
  for (const { one, kind } of list) if (kind === 'words') { const walk = document.createTreeWalker(one, NodeFilter.SHOW_TEXT); let node, first = true; while ((node = walk.nextNode())) if (node.data.trim()) { if (node.parentElement.closest('svg')) continue; node.data = first ? 'H' : '\u200b'; first = false; } }
  list.forEach(({ one }) => { const edge = getComputedStyle(one); one.style.borderColor = edge.borderColor; one.style.boxShadow = edge.boxShadow; one.style.animation = 'none'; one.classList.add('inkCheck'); }); /* an edge in the colour of its words stays while they go */
  window.inkList = list; return list.length;
};
const measure = async ([withInk, without, scale]) => {
  const load = async (data) => { const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode(); const canvas = new OffscreenCanvas(image.width, image.height), ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.drawImage(image, 0, 0); return ctx; };
  const [a, b] = [await load(withInk), await load(without)];
  return inkList.map(({ one, kind, words, what, action }) => {
    /* a made-up sharp screen puts shapes on whole points, a real one on its own pixels */
    const box = one.getBoundingClientRect(), x0 = Math.round(box.left) * scale, y0 = Math.round(box.top) * scale, w = Math.round(box.right) * scale - x0, h = Math.round(box.bottom) * scale - y0;
    if (y0 < 0 || y0 + h > a.canvas.height || w < 1 || h < 1) return null;
    const p = a.getImageData(x0, y0, w, h).data, q = b.getImageData(x0, y0, w, h).data, ink = new Float32Array(w * h); let most = 0;
    for (let i = 0; i < ink.length; i++) { ink[i] = Math.abs(p[4 * i] - q[4 * i]) + Math.abs(p[4 * i + 1] - q[4 * i + 1]) + Math.abs(p[4 * i + 2] - q[4 * i + 2]); most = Math.max(most, ink[i]); }
    if (most < 40) return null;
    /* a faint speck apart from the letter is the browser drawing the round corner anew without it, not ink: the 1 in Trends stood right and failed three times of four (29 Dec) */
    const met = new Uint8Array(w * h);
    for (let i = 0; i < ink.length; i++) if (ink[i] && !met[i]) { const isle = [i]; met[i] = 1; let peak = 0; for (let k = 0; k < isle.length; k++) { const at = isle[k], x = at % w; peak = Math.max(peak, ink[at]); for (const dy of [-w, 0, w]) for (const dx of [-1, 0, 1]) { const to = at + dy + dx; if (x + dx >= 0 && x + dx < w && to >= 0 && to < ink.length && ink[to] && !met[to]) { met[to] = 1; isle.push(to); } } } if (peak < most * 0.2) for (const at of isle) ink[at] = 0; }
    const rows = new Float32Array(h), cols = new Float32Array(w);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = ink[y * w + x] / most; rows[y] = Math.max(rows[y], v); cols[x] = Math.max(cols[x], v); }
    /* an edge that covers half a pixel counts as half */
    const edges = (line) => { let from = line.findIndex((v) => v > 0.12), to = line.length - 1; while (line[to] <= 0.12) to--; return [from + 1 - Math.min(1, line[from]), to + Math.min(1, line[to])]; };
    const [left, right] = edges(cols), [top, bottom] = edges(rows);
    return { kind, words: words.slice(0, 24), what, action, x: ((left + right) / 2 - w / 2) / scale, y: ((top + bottom) / 2 - h / 2) / scale, at: [box.left, box.top, box.width, box.height] };
  }).filter(Boolean);
};
(async () => {
  const browser = await chromium.launch(), fails = new Map(), seen = new Set(); let errors = 0;
  const jobs = SCREENS.flatMap((screen) => SCENES.filter(([name]) => !ONLY || new RegExp(ONLY).test(name)).map((scene) => [screen, scene]));
  const look = async ([[screen, width, height, scale, dark], [name, hash, steps]]) => {
    const phone = width < 700, context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, hasTouch: phone, isMobile: phone, colorScheme: dark ? 'dark' : 'light', serviceWorkers: 'block', reducedMotion: 'reduce' }), page = await context.newPage();
    context.touchPart = name; /* tools/touch-hook.cjs */
    try {
      await page.addInitScript(browserSide, [stateOf('Somebody', 60), JSON.stringify(NOTES), SOCIAL, NOW]);
      await context.route('**/api/**', (route) => { const url = route.request().url(); return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d', 'cardio', 'notifications'] } : /friends|social/.test(url) ? SOCIAL : { admin: true, launched: ['friends', 'body3d', 'cardio', 'notifications'], cursor: 1, sessions: [], meta: null }) }); });
      await context.route((url) => !url.href.startsWith(BASE), (route) => route.abort());
      await page.goto(`${BASE}/${hash}`); await page.waitForFunction(() => window.__exodiaBooted && document.querySelector('.page, #draft') && view.isAdmin); await page.waitForTimeout(400);
      if (dark) await page.evaluate(() => { view.night = true; document.documentElement.classList.add('night'); });
      for (const step of steps) { if (step.startsWith('eval:')) await page.evaluate(step.slice(5)); else if (step.startsWith('type:')) await page.keyboard.type(step.slice(5)); else await page.evaluate((what) => document.querySelector(what)?.click(), step); await page.waitForTimeout(400); }
      await page.waitForTimeout(500);
        await page.evaluate(() => { window.requestAnimationFrame = () => 0; document.head.insertAdjacentHTML('beforeend', '<style id="inkStill">*, *::before, *::after { animation-play-state: paused !important; transition: none !important; caret-color: transparent !important; }</style>'); });
        if (await page.evaluate(find)) {
          const take = async () => (await page.screenshot()).toString('base64'), withInk = await take();
          await page.evaluate(() => document.head.insertAdjacentHTML('beforeend', '<style id="inkOff">.inkCheck, .inkCheck * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; } .inkCheck svg { visibility: hidden !important; }</style>'));
          const without = await take();
          for (const one of await page.evaluate(measure, [withInk, without, scale])) {
            const key = `${screen}|${one.what}|${one.kind === 'words' ? '' : one.words}|${one.action}`; if (seen.has(key)) continue; seen.add(key);
            const { x, y } = one, off = Math.abs(y) > MOST(scale, one.kind) || (one.kind !== 'words' && Math.abs(x) > (one.words.length === 2 ? 0.51 /* a 1 in front has air on its left */ : MOST(scale, one.kind)));
            const line = `${screen}, ${name}: ${one.kind} "${one.words}" in .${one.what.replace(/ inkCheck/, '')} ${one.action}: ${y > 0 ? 'low' : 'high'} ${Math.abs(y).toFixed(2)}${one.kind === 'words' ? '' : `, ${x > 0 ? 'right' : 'left'} ${Math.abs(x).toFixed(2)}`}`;
            if (SAY) console.log(`${off ? 'OFF ' : 'ok  '} ${line}`);
            if (off) { fails.set(key, line); if (SHOTS) { const [bx, by, bw, bh] = one.at; await page.evaluate(() => document.getElementById('inkOff').media = 'not all'); await page.screenshot({ path: path.join(SHOTS, `${fails.size}-${key.replace(/\W+/g, '-').slice(0, 60)}.png`), clip: { x: Math.max(0, bx - 6), y: Math.max(0, by - 6), width: bw + 12, height: bh + 12 } }).catch(() => {}); await page.evaluate(() => document.getElementById('inkOff').media = 'all'); } }
          }
        }
    } catch (error) { errors += 1; console.log(`FAIL ${screen}, ${name}: ${error.message.split('\n')[0]}`); }
    await context.close();
  };
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await look(jobs.shift()); }));
  await browser.close();
  for (const line of fails.values()) if (!SAY) console.log(`FAIL ${line}`);
  if (fails.size || errors) { console.log(`Centre check failed: ${fails.size} of ${seen.size} stand beside the middle.`); process.exit(1); }
  console.log(`Centre check passed: ${seen.size} letters, numbers, icons and buttons stand in the middle.`);
})();

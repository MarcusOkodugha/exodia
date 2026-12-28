// The brain with a mouse (Marcus, 25 Dec): resting on a part in the list unfolds its notes and turns the brain to it, inside the brain
// you fly there, nothing is picked, and no row moves away from under the mouse. Leaving the list folds it all again.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/hover-check.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Hover check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails++; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, more); };
const LOG = JSON.stringify({ version: 1, deviceId: 'hover-check', name: 'Inside test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' }), page = await context.newPage();
  page.on('pageerror', (error) => say(false, `error: ${error.message}`));
  await context.addInitScript((data) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); }, LOG);
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
  try {
    await page.goto(`${process.env.BASE}/#/`);
    await page.waitForFunction("typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 40000 });
    const calm = async () => { await page.waitForTimeout(200); await page.waitForFunction('!veilBusy', null, { timeout: 30000 }); await page.waitForTimeout(700); };
    await page.evaluate(() => { openNotes(); const made = ['work', 'work', 'work', 'work', 'work', 'todo', 'people', 'people', 'work', 'work', 'work', 'work', 'work', 'work', 'work', 'work'].map((place, i) => ({ id: `n${i}hover`, place, text: `Example number ${i}`, date: '2026-01-05', time: '10:00', at: 1767600000000 - i })); notes.splice(0, notes.length, ...made); view.brainNotes = notes; saveBrainNotes(); beadsNow(); brainOpen(); });
    await calm();
    const now = () => page.evaluate(() => ({ sel: view.brain.sel, peek, lit: body3d.brainState().sel, open: [...peeked].join(), face: inside ? [inside.view.turn, ...inside.eye] : null }));
    const spot = (what) => page.evaluate((one) => { const { left, top, height } = document.querySelector(`.brainList ${one}`).getBoundingClientRect(); return [left + 60, top + height / 2]; }, what);
    const rest = async (what, ms = 900) => { const at = await spot(what); await page.mouse.move(...at); await page.waitForTimeout(ms); const after = await spot(what); say(Math.abs(at[1] - after[1]) < 1, `${what} stays under the mouse`, `${at[1]} ${after[1]}`); };
    const row = (part) => `.muscleRow[data-brain-part="${part}"]`;
    /* Marcus, 27 Dec: two fingers turn the head from outside too, and it stands still where they left it */
    const way = () => page.evaluate('body3d.brainState().angle'); await page.mouse.move(60, 300); const stood = await way(); await page.mouse.wheel(120, 0); await page.waitForTimeout(400); const turned = await way(); await page.waitForTimeout(900); const stays = await way();
    say(Math.abs(turned - stood + 0.72) < 0.12 /* it turns by itself meanwhile */ && Math.abs(stays - turned) < 0.005 && (await now()).sel === null, 'outside: two fingers turn the head, and it stays there', JSON.stringify([stood, turned, stays]));
    for (const where of ['outside', 'inside']) {
      if (where === 'inside') { await page.evaluate('brainGo({ sel: null, note: null }); insideOpen()'); await page.waitForFunction('inside?.frame', null, { timeout: 40000 }); await calm(); }
      if (where === 'inside') { const cross = await page.evaluate(() => { const one = document.querySelector('.body3dOver .body3dClose'), box = one.getBoundingClientRect(), look = getComputedStyle(one), probe = document.createElement('i'); probe.style.color = 'var(--onRoom)'; document.body.append(probe); const bright = getComputedStyle(probe).color; probe.remove(); return one.contains(document.elementFromPoint(box.left + 24, box.top + 24)) && look.opacity === '1' && look.color === bright && /gradient/.test(look.backgroundImage); }); say(cross, 'inside: the cross is bright, on a dark spot of its own, over everything'); }
      /* Newest opens as the parts do, a few notes and the rest by scrolling (Marcus, 27 Dec) */
      await rest('.mindRow'); const newest = await page.evaluate(() => { const one = document.querySelector('.mindRow + .peekWhy .peekList'), end = one?.getBoundingClientRect(); return one && { ids: [...one.querySelectorAll('.inNote')].map((it) => it.dataset.brainNote).join(), want: mindNewest().map((it) => it.id).join(), tall: end.height, more: one.classList.contains('more'), all: view.brain.all || null, sel: view.brain.sel }; });
      say(newest && newest.ids === newest.want && newest.tall > 240 && newest.tall < 280 /* as many as this screen has room for (Marcus, 27 Dec) */ && newest.more && !newest.all && newest.sel === null, `${where}: resting on Newest unfolds the first few, nothing is picked`, JSON.stringify(newest));
      await rest('.mindRow + .peekWhy .inNote[data-brain-note="n1hover"]'); let on = await now(); say(on.peek?.note === 'n1hover' && on.peek.part === 0 && on.open === 'mind', `${where}: a note in Newest lights up in the brain`, JSON.stringify(on));
      await page.evaluate('syncBrainList()'); say(await page.evaluate("Boolean(document.querySelector('.mindRow.peek + .peekWhy.on'))"), `${where}: drawn again Newest stays unfolded`);
      await page.mouse.move(400, 860); await page.waitForTimeout(700); await page.waitForFunction("!document.querySelector('.brainList .peekWhy')", null, { timeout: 5000 }).catch(() => {});
      const from = await now();
      await rest(row(0)); let is = await now();
      say(is.sel === null && is.peek?.part === 0 && is.lit === 0 && is.open === '0', `${where}: resting on Projects shows it, nothing is picked`, JSON.stringify(is));
      const list = await page.evaluate(() => { const one = document.querySelector('.peekList'), rows = [...one.querySelectorAll('.inNote')], end = one.getBoundingClientRect().bottom, last = rows.at(8).getBoundingClientRect(); return { all: rows.length, half: last.top < end - 8 && last.bottom > end + 4, more: one.classList.contains('more'), clicks: document.querySelectorAll('.peekWhy button:not(.inNote, .noteTick)').length }; });
      say(list.all === 13 && list.half && list.more && !list.clicks, `${where}: all its notes are there, the ninth half in sight, nothing to click for more`, JSON.stringify(list));
      /* what the part is called: in its row and on the head itself (Marcus, 26 Dec) */
      const called = () => page.evaluate(() => { const tag = inside ? document.querySelector('.insideNames .said.on') : [...document.querySelectorAll('.partNames .part')].find((one) => one.style.opacity === '1'), box = tag?.getBoundingClientRect(); return { row: [...document.querySelectorAll('.brainList .muscleRow:is(.peek, .over) .muscleLatin')].filter((one) => getComputedStyle(one).opacity === '1').map((one) => one.textContent).join(), head: tag?.textContent, seen: Boolean(box && box.left > 0 && box.top > 0 && box.right < innerWidth && box.bottom < innerHeight) }; });
      const latin = await page.evaluate('BRAIN_PARTS[0].latin'); let said = await called(); say(said.row === latin && said.head === `Projects${latin}` && said.seen, `${where}: its name in the row and on the head`, JSON.stringify(said));
      await rest(row(4)); is = await now(); say(is.lit === 4 && is.open === '0,4', `${where}: the next part, the first stays unfolded`, JSON.stringify(is));
      if (from.face) say(is.face.some((v, i) => Math.abs(v - from.face[i]) > 0.005), 'inside: you fly there', JSON.stringify([from.face, is.face]));
      await rest('.inNote[data-brain-note="n1hover"]'); is = await now(); say(is.peek?.note === 'n1hover' && is.lit === 0, `${where}: resting on a note goes to it`, JSON.stringify(is));
      await page.mouse.move(400, 860); await page.waitForTimeout(700); await page.waitForFunction("!document.querySelector('.brainList .peekWhy')", null, { timeout: 5000 }).catch(() => {}); /* folded, also on a busy machine */ is = await now(); say(is.peek === null && is.open === '' && is.sel === null, `${where}: away from the list it folds`, JSON.stringify(is)); said = await called(); say(!said.head && !said.row, `${where}: and the names go`, JSON.stringify(said));
      await rest(row(0), 700); await page.mouse.wheel(0, 20); await page.waitForTimeout(300); const turned = await page.evaluate('document.querySelector(".peekList").scrollTop'); say(turned > 0, `${where}: the wheel over the row turns its notes`, String(turned));
      const words = await spot('.peekList .inNote[data-brain-note="n2hover"]'); await page.mouse.move(...words); await page.mouse.wheel(0, 400); await page.waitForTimeout(700); is = await now();
      const end = await page.evaluate(() => { const one = document.querySelector('.peekList'); return { top: one.scrollTop, left: one.scrollHeight - one.scrollTop - one.clientHeight, look: one.className }; }); say(is.sel === null && end.left < 1 && !/more/.test(end.look), `${where}: it scrolls right there to the last note, nothing is picked`, JSON.stringify([is, end]));
      await page.evaluate('syncBrainList()'); say(await page.evaluate('document.querySelector(".peekList").scrollTop') === end.top, `${where}: drawn again it stands where it was`);
      await page.evaluate('brainGo({ sel: null, note: null })'); await page.mouse.move(400, 860); await page.waitForTimeout(1200);
      await page.waitForFunction("!document.querySelector('.brainList .peekWhy')", null, { timeout: 5000 }); /* folded for good, also on a slow computer: only then is a row's place its own */
      await rest(row(1), 400); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(400); is = await now(); say(is.sel === 1, `${where}: a click picks it`, JSON.stringify(is));
      await page.mouse.move(400, 860); await page.waitForTimeout(600);
      /* a dot or a name in the brain itself: its note is read in the middle, as a click opens it (Marcus, 28 Dec) */
      await page.evaluate(() => { for (const id of ['n5hover', 'n6hover', 'n0hover']) for (let i = 0; i < 3; i++) { usedLast = ''; noteUsed(id); } brainGo({ sel: null, note: null }); namesOf(); }); await page.waitForTimeout(1200);
      const dot = await page.evaluate(() => { if (!inside) return (names?.list || []).filter((one) => Number(one.shown) > 0.5).map((one) => ({ id: one.id, x: one.x + one.wide / 2, y: one.y + NAME_TALL / 2 }))[0]; for (let y = 90; y < 700; y += 8) for (let x = 60; x < 940; x += 8) { const hit = insideHit(x, y); if (hit?.note && document.elementFromPoint(x, y)?.closest('.insideBox')) return { id: hit.note, x, y }; } return null; });
      say(dot, `${where}: a note to rest on`); if (dot) {
        const read = () => page.evaluate(() => ({ note: document.querySelector('.brainRead .bnNote')?.dataset.line || null, picked: view.brain.note, seen: inside ? true : Number(names?.list.find((one) => one.id === overName)?.shown || 0) > 0.5 }));
        for (const off of [2, 1, 0]) { await page.mouse.move(dot.x - off, dot.y); await page.waitForTimeout(110); } await page.waitForTimeout(500); let is = await read();
        say(is.note === dot.id && !is.picked && is.seen, `${where}: resting on a note in the brain reads it in the middle, nothing is picked and its name stays`, JSON.stringify([dot, is]));
        await page.mouse.move(400, 860); await page.waitForTimeout(1100); is = await read(); say(!is.note && !is.picked, `${where}: away from it, it is gone`, JSON.stringify(is));
      }
      await page.evaluate('peekShut(); brainGo({ sel: 1, note: null })'); await page.waitForTimeout(600); /* a part you rested on stays unfolded until the next */
    }
    /* still flying there, on a slow computer: what lies under the mouse is then somewhere else a moment later */
    await page.waitForFunction(() => { const at = [inside.view.turn, inside.view.up, ...inside.eye], was = window.stoodAt; window.stoodAt = at; return was && at.every((v, i) => Math.abs(v - was[i]) < 1e-4); }, null, { polling: 200, timeout: 8000 });
    const over = await page.evaluate(() => { for (const y of [400, 600, 680, 200]) for (let x = 200; x < 900; x += 60) { const part = insideHit(x, y) ? null : insideSection(x, y); if (part !== null && part !== 1) return { x, y, part }; } return null; });
    say(over, 'a part to rest on'); if (over) { await page.mouse.move(over.x, over.y); await page.waitForTimeout(150); await page.mouse.move(over.x + 1, over.y); await page.waitForTimeout(500); const is = await now(); say(is.open === String(over.part) && is.sel === 1 && await page.evaluate("document.documentElement.classList.contains('brainPoint')"), 'inside: resting on a part unfolds its row, and the pointer is a hand', JSON.stringify([over, is, await page.evaluate(([x, y]) => [document.elementFromPoint(x, y)?.className, overHead, overPart, document.documentElement.className], [over.x, over.y])])); }
    /* Marcus, 26 Dec: two fingers look around without a click, a pinch comes closer; what a part is called and what a note is tied to stand there before you rest on anything */
    const seat = () => page.evaluate(() => ({ turn: inside.view.turn, up: inside.view.up, eye: Math.hypot(...inside.eye.map((v, i) => v - EYE_AT[i])), sel: view.brain.sel }));
    await page.evaluate(([a, b]) => { notes.splice(0, notes.length); for (const [place, text] of [a, b]) addNote(text, { forced: place, onDay: false }); saveNotes(); beadsNow(); brainCentre(); }, [['training', 'Army exercise needs stronger legs'], ['work', 'Notify work about the army exercise']]);
    await page.mouse.move(560, 300); await page.waitForFunction('!inside.go', null, { timeout: 20000 }); await calm();
    const plain = await page.evaluate(() => ({ list: [...document.querySelectorAll('.brainList .muscleLatin')].filter((one) => getComputedStyle(one).opacity === '1').length, inside: [...document.querySelectorAll('.insideNames .part.on em')].map((one) => getComputedStyle(one).opacity).join() })); say(plain.list === 8 && /^1(,1)*$/.test(plain.inside), 'what every part is called stands there at once, in the list and in the brain', JSON.stringify(plain));
    const before = await seat(); await page.mouse.wheel(90, 60); await page.waitForTimeout(300); const looked = await seat(); say(looked.turn > before.turn + 0.02 && looked.up < before.up - 0.02 && looked.eye === before.eye && looked.sel === null, 'inside: two fingers look around, nothing is picked and you stay where you are', JSON.stringify([before, looked]));
    await page.keyboard.down('Control'); await page.mouse.wheel(0, -12); await page.waitForTimeout(500); await page.keyboard.up('Control'); const closer = await seat(); say(closer.eye > looked.eye + 0.003 && closer.turn === looked.turn && closer.up === looked.up, 'inside: a pinch comes closer', JSON.stringify([looked, closer]));
    await page.evaluate(() => { const note = notes.find((one) => one.place === 'work'); brainTo(note); insideFly(0, note.id); }); await page.waitForFunction("!inside.go && document.querySelector('.brainRead')", null, { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(400);
    const go = await page.evaluate(() => { const box = document.querySelector('.brainRead'), row = box?.querySelector('[data-note-link]'), at = row?.getBoundingClientRect(); return at && { x: at.left + at.width / 2, y: at.top + at.height / 2, words: row.textContent, to: row.dataset.noteLink }; }); say(go && /^Army exercise.*Movement/.test(go.words), 'inside: the note is read in the middle and says what it is tied to (Marcus, 28 Dec)', JSON.stringify(go));
    if (go) { await page.mouse.click(go.x, go.y); const at = await page.evaluate(() => [view.brain.note, Boolean(inside.go?.way)]); say(at[0] === go.to && at[1], 'inside: a click on it takes you along the line', JSON.stringify(at)); await page.waitForFunction('!inside.go', null, { timeout: 20000 }); }
    await page.evaluate(() => { const made = ['work', 'work', 'work', 'work', 'work', 'todo', 'people', 'people', 'work', 'work'].map((place, i) => ({ id: `n${i}hover`, place, text: `Example number ${i}`, date: '2026-01-05', time: '10:00', at: 1767600000000 - i })); notes.splice(0, notes.length, ...made); view.brainNotes = notes; saveBrainNotes(); beadsNow(); });
    /* a note is moved to another part without leaving the brain; the cursor stays while you choose */
    await page.evaluate(() => { const note = notes.find((one) => one.id === 'n6hover'); brainGo({ sel: partOf(note.place), note: null }); }); await calm();
    const words = await page.locator('.bnText[data-text="n6hover"]').boundingBox(); await page.mouse.click(words.x + 20, words.y + 8); await page.waitForTimeout(300);
    await page.click('[data-note-move="n6hover"]'); await page.waitForTimeout(300); say(await page.evaluate("writingIn()?.dataset.text") === 'n6hover', 'Move: the cursor stays in the note');
    await page.click('[data-note-to="n6hover"][data-place="ideas"]'); await calm(); const went = await page.evaluate(() => [notes.find((one) => one.id === 'n6hover').place, BRAIN_PARTS[view.brain?.sel]?.id, document.querySelectorAll('.bnTools').length]); say(went[0] === 'ideas' && went[1] === 'ideas' && !went[2], 'Move: the note is there and so are you', JSON.stringify(went));
    if (process.env.SAY) console.log('one look under the mouse, ms:', await page.evaluate(() => { const from = performance.now(); for (let i = 0; i < 20; i++) insideSection(300 + i * 10, 400); return (performance.now() - from) / 20; }));
  } catch (error) { say(false, `stopped: ${error.message.slice(0, 200)}`); }
  await browser.close();
  console.log(fails ? `Hover check: ${fails} things are wrong.` : 'Hover check passed: the mouse unfolds parts and flies to them, nothing is picked and no row moves away.');
  process.exit(fails ? 1 : 0);
})();

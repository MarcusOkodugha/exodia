// Memories (31-memory.js): an old picture comes back in Mind, never a locked one, a to-do or a receipt; the AI at Cloudflare gets a
// small copy without the camera's own data; nothing comes or goes while you are in Mind.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/memory-check.cjs      (OUT=<folder> keeps pictures)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, { OUT } = process.env;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Memory check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails++; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : JSON.stringify(more)?.slice(0, 400)); };
const LOG = JSON.stringify({ version: 1, deviceId: 'memory-check', name: 'Memory test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  for (const phone of [true, false]) {
    const where = phone ? 'phone' : 'computer', asked = [];
    const context = await browser.newContext({ viewport: phone ? { width: 393, height: 852 } : { width: 1440, height: 900 }, hasTouch: phone, isMobile: phone, deviceScaleFactor: OUT ? 2 : 1, serviceWorkers: 'block' }), page = await context.newPage();
    page.on('pageerror', (error) => say(false, `${where}: error: ${error.message}`));
    await context.addInitScript((data) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, LOG);
    await context.route('**/api/**', (route) => {
      const request = route.request(), url = request.url();
      if (/note-picture/.test(url)) { asked.push(request.postDataJSON()); return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ sees: 'Sunset over the sea', when: '', kind: 'memory' }) }); }
      if (/note-file/.test(url) && request.method() === 'GET') return route.fulfill({ status: 404, body: '{}' });
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) });
    });
    await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
    try {
      await page.goto(`${process.env.BASE}/#/`);
      await page.waitForFunction("typeof body3d !== 'undefined' && body3d?.brainState?.().ready && noteSyncOn()", null, { timeout: 60000 });
      const words = await page.evaluate(() => ['Mum at the lake, summer 1998', 'Trip 14 juli 2019', 'July 4, 2021 in the park', 'found from 2015', 'Costs 2015 kr', 'Buy 2000 screws', 'from 2090', 'Back 2024-02-30', 'Åre julen 2023'].map(pastSaid));
      say(words.join() === '1998-07,2019-07-14,2021-07-04,2015,,,,,2023-12', `${where}: the day your words say`, words);
      const calm = async () => { await page.waitForTimeout(300); await page.waitForFunction('!veilBusy', null, { timeout: 30000 }); await page.waitForTimeout(900); };
      /* a JPEG with the camera's day in it, 3 years back on another day */
      await page.evaluate(async () => {
        openNotes(); notes.splice(0, notes.length); view.brainNotes = notes;
        const canvas = document.createElement('canvas'); canvas.width = 2000; canvas.height = 1500; const pen = canvas.getContext('2d'), sky = pen.createLinearGradient(0, 0, 0, 900);
        for (const [at, colour] of [[0, '#27365f'], [0.5, '#c9697a'], [0.85, '#f5b06a'], [1, '#ffe0a0']]) sky.addColorStop(at, colour);
        pen.fillStyle = sky; pen.fillRect(0, 0, 2000, 900); pen.fillStyle = '#fff1c4'; pen.beginPath(); pen.arc(1000, 830, 95, 0, 7); pen.fill();
        const sea = pen.createLinearGradient(0, 900, 0, 1500); sea.addColorStop(0, '#b5747a'); sea.addColorStop(1, '#1c2748'); pen.fillStyle = sea; pen.fillRect(0, 900, 2000, 600);
        for (let i = 0; i < 60; i++) { pen.fillStyle = `rgba(255,226,170,${0.5 - i / 140})`; pen.fillRect(1000 - 60 - i * 5 * Math.abs(Math.sin(i * 2.3)), 905 + i * 9, 120 + i * 8 * Math.abs(Math.sin(i * 1.7)), 4); }
        pen.fillStyle = '#141a30'; pen.beginPath(); pen.moveTo(0, 900); pen.lineTo(0, 700); pen.quadraticCurveTo(300, 690, 620, 900); pen.fill();
        const plain = new Uint8Array(await (await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.95))).arrayBuffer());
        const text = '2023:08:12 20:41:00\0', tiff = new Uint8Array(64), looks = new DataView(tiff.buffer); looks.setUint16(0, 0x4949); looks.setUint16(2, 42, true); looks.setUint32(4, 8, true); looks.setUint16(8, 1, true); looks.setUint16(10, 0x8769, true); looks.setUint16(12, 4, true); looks.setUint32(14, 1, true); looks.setUint32(18, 26, true); looks.setUint16(26, 1, true); looks.setUint16(28, 0x9003, true); looks.setUint16(30, 2, true); looks.setUint32(32, 20, true); looks.setUint32(36, 44, true); for (let i = 0; i < 20; i++) tiff[44 + i] = text.charCodeAt(i);
        const head = new Uint8Array([0xff, 0xe1, 0, 72, 69, 120, 105, 102, 0, 0]);
        window.photo = () => new File([plain.slice(0, 2), head, tiff, plain.slice(2)], 'IMG_1.jpg', { type: 'image/jpeg' });
        for (const text of ['Ask about the new lamp', 'A map of ideas on the wall', 'Oden plan has great ramen', 'Felt calm after the long walk']) addNote(text);
        /* never: locked, a to-do, a receipt */
        const old = Date.now() - 400 * DAY;
        notes.push(...[{ id: 'locked1', place: 'thoughts', text: 'A locked old thought here', locked: true }, { id: 'todo1', place: 'todo', text: 'An old thing to do' }, { id: 'paper1', place: 'finds', text: 'Receipt', files: [{ id: 'paperfile', name: 'r.jpg', type: 'image/jpeg', w: 10, h: 10, kind: 'document', read: 1 }] }].map((note) => wholeNote({ ...note, at: old })));
        saveNotes();
      });
      say(await page.evaluate('memoryToday()') === null, `${where}: a locked note, a to-do and a receipt never come back`);
      await page.evaluate(async () => { brainOpen(); }); await calm();
      say(await page.locator('.bnMemory').count() === 0, `${where}: nothing old, nothing shown`);
      await page.evaluate(async () => { await filesTake([photo()]); const files = view.noteFiles; view.noteFiles = null; notes.unshift(wholeNote({ id: 'sea1', at: Date.now(), place: 'finds', text: filesName(files), files })); saveNotes(); syncBrainList(); picsSoon(0); });
      await page.waitForTimeout(1500);
      say(await page.locator('.bnMemory').count() === 0, `${where}: nothing comes in while you are there`);
      await page.evaluate('brainClose()'); await calm();
      await page.waitForFunction("notes.find((note) => note.id === 'sea1').files[0].read", null, { timeout: 30000 }).catch(() => {});
      const file = await page.evaluate(() => notes.find((note) => note.id === 'sea1').files[0]), sent = asked[0] && Buffer.from(asked[0].picture, 'base64');
      say(file.taken === '2023-08-12' && file.sees === 'Sunset over the sea' && file.read === 1, `${where}: the camera's day, and what the AI saw`, file);
      say(asked.length === 1 && asked[0].words === '' && sent.length < 300000 && !sent.includes('Exif'), `${where}: a small copy, without the camera's data, once`, [asked.length, sent?.length]);
      await page.evaluate('brainOpen()');
      await calm();
      const card = page.locator('.bnMemory');
      say(await card.count() === 1 && await page.evaluate(() => { const one = document.querySelector('.bnMemory'); return /3 years ago/.test(one.textContent) && /Sunset over the sea/.test(one.textContent) && /12 Aug 2023/.test(one.textContent); }), `${where}: it comes back in Mind`, await card.allTextContents());
      if (phone) say(await page.locator('.brainOne [data-line="sea1"]').count() === 0, 'phone: not a second time in the list under it');
      say(await page.waitForFunction(() => document.querySelector('.bnMemory img')?.naturalWidth > 0, null, { timeout: 5000 }).then(() => true, () => false), `${where}: with its picture`);
      if (OUT) await page.screenshot({ path: `${OUT}/${where}.png` });
      const tap = (what) => (phone ? page.locator(what).tap() : page.locator(what).click());
      await tap('.bnMemoryPic'); say(await page.waitForFunction(() => document.querySelector('.fileView.on img')?.naturalWidth > 1000, null, { timeout: 5000 }).then(() => true, () => false), `${where}: the picture opens large`);
      if (OUT) { await page.waitForTimeout(400); await page.screenshot({ path: `${OUT}/${where}-large.png` }); }
      await tap('.fileX'); await page.waitForTimeout(400);
      if (!phone) { const spot = await page.locator('.bnMemoryGo').boundingBox(); await page.mouse.move(spot.x + 30, spot.y + 40); await page.waitForTimeout(700); const after = await page.locator('.bnMemoryGo').boundingBox(); say(await page.evaluate(() => peek?.note === 'sea1') && after.y === spot.y, 'computer: resting on it flies there, it stays under the mouse', [spot, after]); }
      await tap('.bnMemoryGo'); await page.waitForTimeout(1300);
      say(await page.evaluate(() => view.brain.note === 'sea1' && view.brain.sel === partOf(notes.find((note) => note.id === 'sea1').place)), `${where}: its words take you to its place`, await page.evaluate(() => view.brain));
      if (OUT) await page.screenshot({ path: `${OUT}/${where}-there.png` });
      await page.evaluate(() => { document.activeElement.blur(); brainGo({ sel: null, note: null }); }); await page.waitForTimeout(500);
      await tap('.bnMemoryX'); await page.waitForTimeout(600);
      say(await card.count() === 0 && await page.evaluate(() => memoryForMind() === null), `${where}: put away, it stays away today`);
      say(await page.evaluate(() => { const kept = memoriesKept(); return memoryToday()?.note.id === 'sea1' && kept.id === 'sea1'; }), `${where}: asked again the same day, it is the same one`);
      await page.evaluate(() => { const note = notes.find((one) => one.id === 'sea1'); note.locked = true; });
      say(await page.evaluate('view.unlocked = true, memoryToday()') === null, `${where}: locked, it never comes back, even with locked notes shown`);
      await page.evaluate(() => { const note = notes.find((one) => one.id === 'sea1'); delete note.files[0].read; picsTries.clear(); return picsNext(); });
      say(asked.length === 1, `${where}: a locked note's picture is never sent`, asked.length);
    } catch (error) { say(false, `${where}: stopped: ${error.message.slice(0, 300)}`); }
    await context.close();
  }
  await browser.close();
  console.log(fails ? `Memory check: ${fails} things are wrong.` : 'Memory check passed: old pictures come back in Mind, locked ones never, nothing moves while you are there.');
  process.exit(fails ? 1 : 0);
})();

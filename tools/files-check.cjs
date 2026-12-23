// Pictures and files in a note (17g-files.js): chosen, pasted, opened large, on another device, and a locked note's never stay
// at Cloudflare. Run: sh tools/with-server.sh node tools/files-check.cjs. Exits 1 on any problem. tools/check.sh runs it.
const { chromium } = require('playwright');
const base = process.env.BASE;
const problems = [], says = (name, right, found) => { console.log(`${right ? 'ok  ' : 'FAIL'} ${name}${right ? '' : ` ${JSON.stringify(found)?.slice(0, 400)}`}`); if (!right) problems.push(name); };
(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await context.newPage(), kept = new Map(), errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  let letters = [];
  await page.route('**/api/**', (route) => {
    const request = route.request(), url = new URL(request.url()), id = url.searchParams.get('id'), say = (body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    if (url.pathname === '/api/letter') return say({ letters });
    if (url.pathname !== '/api/note-file') return say(url.pathname === '/api/sync' ? { admin: true, cursor: 1, sessions: [], meta: null } : {});
    if (request.method() === 'PUT') { kept.set(id, request.postDataBuffer()); return say({}); }
    if (request.method() === 'DELETE') { kept.delete(id); return say({}); }
    return kept.has(id) ? route.fulfill({ status: 200, body: kept.get(id) }) : route.fulfill({ status: 404, body: '{}' });
  });
  await page.route('https://cdn.jsdelivr.net/**', (route) => route.abort());
  await page.addInitScript(() => { if (!localStorage.getItem('exodia.v1')) { localStorage.setItem('exodia.v1', JSON.stringify({ version: 1, deviceId: 'files', name: 'Test', started: true, bests: {}, body: { kg: 90, sex: 'male', cm: 185 }, sessions: [{ date: '2026-12-01', cardio: 0, exercises: [{ name: 'Squat', sets: [{ kg: '100', reps: '5' }] }] }], log: [] })); localStorage.setItem('exodia.bodyAsked', '1'); } });
  await page.goto(`${base}/#/`);
  await page.waitForFunction(() => typeof noteSyncOn === 'function' && noteSyncOn(), null, { timeout: 20000 });
  await page.evaluate(() => { openNotes(); window.pictureMade = async (width, height, name) => { const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height; const pen = canvas.getContext('2d'); for (let at = 0; at < 300; at += 1) { pen.fillStyle = `hsl(${at * 37} 80% 50%)`; pen.fillRect((at * 97) % width, (at * 61) % height, 90, 90); } return new File([await new Promise((done) => canvas.toBlob(done))], name, { type: 'image/png' }); }; });
  const first = () => page.evaluate(() => notes[0]), until = (test, arg) => page.waitForFunction(test, arg, { timeout: 12000 }).then(() => true, () => false);
  await page.evaluate(async () => { await filesTake([await pictureMade(600, 1300, 'shot.png'), new File(['hello'], 'Rent_January.pdf', { type: 'application/pdf' })]); });
  says('they wait in the box', await until(() => document.querySelector('.fileChip note-pic img')), await page.evaluate(() => [view.noteFiles, view.status]));
  await page.locator('.dock [data-action="send"]').click();
  says('sent without words they are a note', await until(() => notes[0]?.files?.length === 2 && notes[0].text === '2 files'), await first());
  for (let wait = 0; wait < 10 && kept.size < 2; wait += 1) await page.waitForTimeout(1000);
  says('a copy for the other devices', kept.size === 2, [...kept.keys()]);
  await page.evaluate(() => { closeComposer(); render(); location.hash = '#/notes'; });
  await page.locator('.notesPage .notePic').click();
  says('opens large', await until(() => document.querySelector('.fileView.on img')?.naturalWidth === 600));
  await page.locator('[data-file-do="out"]').click(); says('removed', (await first()).files.length === 1, await first());
  await page.locator('[data-file-do="out"]').click(); says('and put back', (await first()).files.length === 2, await first());
  await page.locator('.fileX').click(); says('closes', await until(() => !document.querySelector('.fileView')));
  await page.evaluate(async () => { const box = document.querySelector('.noteText[data-id]'); box.focus(); const data = new DataTransfer(); data.items.add(await pictureMade(300, 200, 'image.png')); box.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true })); });
  says('pasted into a note', await until(() => notes[0].files.length === 3), await first());
  await page.evaluate(() => document.activeElement.blur());
  for (let wait = 0; wait < 10 && kept.size < 3; wait += 1) await page.waitForTimeout(1000);
  await page.evaluate(() => noteAction('note-lock-it', { dataset: { id: notes[0].id } }));
  for (let wait = 0; wait < 10 && kept.size; wait += 1) await page.waitForTimeout(1000);
  says('locked: every copy is taken away, the phone has them', kept.size === 0 && await page.evaluate(async () => (await Promise.all(notes[0].files.map((file) => fileGet(file.id)))).every(Boolean)), [...kept.keys()]);
  await page.evaluate(() => { view.unlocked = true; noteAction('note-lock-it', { dataset: { id: notes[0].id } }); });
  for (let wait = 0; wait < 10 && kept.size < 3; wait += 1) await page.waitForTimeout(1000);
  says('unlocked: copied again', kept.size === 3, [...kept.keys()]);
  await page.evaluate(async () => { for (const file of notes[0].files) await fileForget(file.id); smallUrls.clear(); localStorage.removeItem(FILES_KEY()); location.hash = '#/'; });
  await page.waitForTimeout(400); await page.evaluate(() => { location.hash = '#/notes'; });
  says('fetched on another device', await until(() => document.querySelectorAll('.notesPage note-pic img').length === 2));
  says('too big says so', await page.evaluate(async () => { await filesTake([new File([new Uint8Array(25 * 1048576)], 'film.bin')]); const right = /24 MB/.test(view.status) && !view.noteFiles; view.status = ''; return right; }));
  letters = [{ id: 'abcdef123456', text: 'Notes\nFinds: A list of questions', lines: { 1: ['First part', '1. One?'] }, files: { 1: [{ id: 'letter-abcdef123456', name: 'List.png', type: 'image/png', size: 9, w: 600, h: 1300 }] } }];
  kept.set('letter-abcdef123456', [...kept.values()][0]);
  await page.evaluate(() => { location.hash = '#/'; }); await page.waitForTimeout(300); await page.evaluate(() => lettersRead());
  says('a note put in for you comes with its lines and picture', await until(() => notes.some((note) => note.id === 'letter-abcdef123456-1' && note.place === 'finds' && note.lines?.length === 2 && note.files?.length === 1)), await first());
  says('no errors', !errors.length, errors);
  await browser.close();
  console.log(problems.length ? `Files check: ${problems.length} problem(s)` : 'Files check passed: 14 things about pictures and files in notes.');
  process.exit(problems.length ? 1 : 0);
})().catch((error) => { console.log(`FAIL ${error.message.slice(0, 400)}`); process.exit(1); });

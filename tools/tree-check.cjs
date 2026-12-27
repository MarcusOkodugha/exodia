// A tree in a picture becomes branches under its note (36-tree.js; Marcus picked them, 26 Dec): a new picture by itself, an old note with one
// tap. Every line can be written in, no line of yours is lost, Undo puts the note back, a locked note's picture is never sent. The AI is made up
// here; what the server makes of its answer is the real worker.
//   sh tools/with-server.sh node tools/tree-check.cjs      SHOTS=<folder> keeps pictures      THREE_DIR=… for the brain
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Tree check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : JSON.stringify(more)?.slice(0, 600)); };
const SAID = { title: 'Keep it or give it away', lines: [{ deep: 0, text: 'Is it broken?' }, { deep: 1, text: 'Yes: Can you fix it in an hour?' }, { deep: 2, text: 'Yes: Fix it today' }, { deep: 2, text: 'No: Ask for a price' }, { deep: 1, text: 'No: Do you use it every week?' }, { deep: 2, text: 'Yes: Keep it' }, { deep: 5, text: ' No:  Give it\naway ' }, { deep: 1, text: '' }] };
const server = async () => {
  const copy = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tree-')), 'worker.mjs');
  fs.writeFileSync(copy, fs.readFileSync(path.join(__dirname, '../src/worker.js'), 'utf8').replace(/^import Anthropic .*$/m, 'const Anthropic = class {};'));
  const worker = (await import(copy)).default, key = 'f'.repeat(32), sent = [];
  let answer = SAID; const env = { ADMIN_PROFILE: key, AI: { run: async (model, ask) => { sent.push({ model, ask }); return { response: JSON.stringify(answer) }; } } };
  const call = async (body) => { const text = JSON.stringify(body), out = await worker.fetch(new Request('https://x.test/api/note-picture', { method: 'POST', headers: { 'x-exodia-key': key, 'content-type': 'application/json', 'content-length': String(text.length) }, body: text }), env, { waitUntil: () => {} }); return { status: out.status, data: await out.json() }; };
  const read = await call({ picture: '/9j/AAAA', tree: true });
  say(read.status === 200 && read.data.lines.length === 7 && read.data.lines[6].deep === 3 && read.data.lines[6].text === 'No: Give it away', 'server: empty boxes go, no branch hangs in the air, spaces are tidy', read);
  say(sent.every(({ model }) => model.startsWith('@cf/')), 'server: only the AI at Cloudflare');
  say((await call({ picture: '/9j/AAAA', tree: true, locked: true })).status === 400, 'server: a locked note is refused');
  answer = { sees: 'A decision tree', when: '', kind: 'tree' }; const one = await call({ picture: '/9j/AAAA', words: '', today: '2026-12-26', written: '2026-12-26' });
  say(one.data.kind === 'document' && one.data.tree === true, 'server: a picture with a tree is said to be one', one);
  answer = { sees: 'A lake', when: '', kind: 'memory' }; say(!('tree' in (await call({ picture: '/9j/AAAA', today: '2026-12-26', written: '2026-12-26' })).data), 'server: a photo is not');
};
(async () => {
  await server();
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  await Promise.all([[393, false], [1440, true]].map(async ([wide, dark]) => {
    const phone = wide === 393, at = phone ? 'phone' : 'computer', asked = [];
    let found = { title: SAID.title, lines: SAID.lines.slice(0, 7).map((line, index) => (index === 6 ? { deep: 2, text: 'No: Give it away' } : line)) };
    const context = await browser.newContext({ viewport: { width: wide, height: phone ? 852 : 900 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: phone, isMobile: phone, serviceWorkers: 'block', colorScheme: dark ? 'dark' : 'light' }), page = await context.newPage();
    page.setDefaultTimeout(15000); page.on('pageerror', (error) => say(false, `${at}, error: ${error.message}`));
    await context.addInitScript((data) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, JSON.stringify({ version: 1, deviceId: 'tree-check', name: 'Tree test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } }));
    await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
    await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
    await context.route('**/api/**', (route) => {
      const url = route.request().url(), give = (body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
      if (/note-picture/.test(url)) { const body = route.request().postDataJSON(); asked.push(Boolean(body.tree)); return give(body.tree ? found : { sees: 'A decision tree', when: '', kind: 'document', tree: true }); }
      return give(/features/.test(url) ? { launched: ['friends', 'body3d'] } : /letter/.test(url) ? { letters: [] } : { admin: true, cursor: 1, sessions: [], meta: null });
    });
    const ev = (what, arg) => page.evaluate(what, arg), rest = (ms) => page.waitForTimeout(ms), shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `tree-${name}-${wide}.png`) }); };
    const until = (what, arg) => page.waitForFunction(what, arg, { timeout: 20000 }).then(() => true, () => false), press = (spot) => (phone ? page.tap(spot) : page.click(spot));
    try {
      await page.goto(`${process.env.BASE}/#/`);
      await page.waitForFunction("window.__exodiaBooted && view.isAdmin && notesOn() && brainOn() && noteSyncOn() && typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 60000 });
      const picture = () => ev(async () => { const paper = document.createElement('canvas'); paper.width = 900; paper.height = 640; const ink = paper.getContext('2d'); ink.fillStyle = '#fff'; ink.fillRect(0, 0, 900, 640); ink.fillStyle = '#222'; ink.font = '30px sans-serif'; ink.fillText('Is it broken?', 340, 80); ink.fillText('Yes: Can you fix it in an hour?', 40, 260); ink.fillText('No: Do you use it every week?', 460, 260); window.treePaper = new File([await new Promise((done) => paper.toBlob(done))], 'IMG_1.png', { type: 'image/png' }); });
      await picture();
      /* a new picture, sent without a word */
      await ev(async () => { openNotes(); notes = []; saveNotes(); await filesTake([treePaper]); sendNotes(); picsSoon(0); lastUserAt = 0; });
      say(await until(() => treeOf(notes[0])), `${at}: a new picture of a tree is drawn as branches by itself`, asked);
      say(await ev(() => notes[0].text === 'Keep it or give it away' && notes[0].lines.map((line) => line.deep).join('') === '0122122' && notes[0].files.length === 1), `${at}: with its own heading, and the picture still there`, await ev(() => notes[0]));
      /* the note he has: flat lines, a picture, and one line of his own */
      asked.length = 0;
      await ev(async () => { const old = Date.now() - 50 * 3600000; notes = [wholeNote({ id: 'old', place: 'finds', text: 'Decision tree', at: old, moved: true, lines: ['Is it broken?', 'Yes: can you fix it in an hour?', 'Yes: fix it today', 'No: ask for a price', 'Ask Sam about the lamp too'].map((text, index) => ({ at: old + index + 1, text })) })]; saveNotes(); await filesTake([treePaper], 'old'); notes[0].files[0].read = 1; saveNotes(); mindGo({ sel: partOf('finds'), note: null }); });
      await page.waitForFunction('view.brain'); await rest(300); await page.waitForFunction('!veilBusy', null, { timeout: 40000 }); await rest(900); await ev(() => { if (view.composer) { view.composer = false; } });
      const was = await ev(() => JSON.stringify([notes[0].text, notes[0].lines]));
      await press('.brainList [data-line="old"] .noteLineRow:nth-child(2) .noteText'); await rest(500);
      await ev(() => document.querySelector('.bnTools [data-note-tree]').click());
      say(await until(() => treeOf(notes[0])), `${at}: "Draw as branches" does it for a note you already have`, asked); await rest(700); await ev(() => clearTimeout(view.toastTimer));
      const drawn = await ev(() => ({ lines: notes[0].lines.map((line) => `${line.deep ?? '-'} ${line.text}`), rows: document.querySelectorAll('.brainList .noteLineRow.branch').length, bends: document.querySelectorAll('.brainList .treeBend').length, rails: document.querySelectorAll('.brainList .treeRail').length, times: document.querySelectorAll('.brainList .noteLineRow .noteTime').length }));
      say(drawn.lines.length === 8 && drawn.lines[7] === '- Ask Sam about the lamp too' && drawn.rows === 7 && drawn.bends === 6 && drawn.rails === 5, `${at}: every box has its branch, and a line of your own that the picture doesn't say stays under them`, drawn); await shot('drawn');
      say(await page.locator('.bnTools [data-note-tree]').count() === 0, `${at}: drawn once, it isn't offered again`);
      await press('.toast [data-action="undo-change"]'); await rest(500); say(await ev(() => JSON.stringify([notes[0].text, notes[0].lines])) === was, `${at}: Undo puts the lines back as they were`, await ev(() => notes[0].lines));
      /* writing in a branch */
      await ev(() => treeDraw('old', true)); await until(() => treeOf(notes[0])); await rest(600);
      const line = '.brainList [data-line="old"] .noteLineRow:nth-child(4) .noteText'; /* New decision stands above the first (38-decide.js) */ await press(line); await rest(300); await page.keyboard.press('End'); await page.keyboard.type(' at noon'); await ev(() => writingIn().blur()); await rest(500);
      say(await ev(() => notes[0].lines[2].text === 'Yes: Fix it today at noon' && notes[0].lines[2].deep === 2 && !notes[0].lines[2].look), `${at}: you write in a branch as in any line, and it stays where it hangs`, await ev(() => notes[0].lines[2])); await shot('written');
      /* nothing in the picture, and a locked note */
      found = { title: '', lines: [] }; const before = await ev(() => { delete notes[0].lines; notes[0].lines = [{ at: notes[0].at + 1, text: 'Mine' }]; saveNotes(); return JSON.stringify(notes[0].lines); });
      await ev(() => treeDraw('old', true)); say(await ev(() => JSON.stringify(notes[0].lines)) === before && /No branches/.test(await ev(() => view.toast?.title || '')), `${at}: no tree in it: it says so and the note is as it was`);
      asked.length = 0; await ev(() => { notes[0].locked = true; return treeDraw('old', true); }); say(!asked.length, `${at}: a locked note's picture is never sent`);
    } catch (error) { say(false, `${at}: ${error.message.split('\n').slice(0, 5).join(' ')}`); await shot('failed'); }
    await context.close();
  }));
  await browser.close();
  console.log(fails ? `${fails} failed` : 'All good'); process.exit(fails ? 1 : 0);
})();

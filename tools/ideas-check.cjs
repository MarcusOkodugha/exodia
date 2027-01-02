// A long text of ideas becomes whole notes (public/js/17i-ideas.js, noteSplit in src/worker.js). Marcus, 26 Dec: a pasted list became a
// note a line, "this can not happen". With made-up texts of 2,000 to 5,000 words in Swedish, English and both (tools/ideas-texts.cjs):
// every word ends in exactly one note, nothing is saved before one tap, one Undo takes all of it back, and the app closing, no
// internet, a slow or silly AI and pasting twice lose and double nothing. How well the real AI cuts is not proven here: it is made up.
//   sh tools/with-server.sh node tools/ideas-check.cjs        SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
const { make } = require('./ideas-texts.cjs');
const SHOTS = process.env.SHOTS, THREE = process.env.THREE_DIR || '/tmp/exodia-tools/node_modules/three';
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : JSON.stringify(more)?.slice(0, 500)); };
const flat = (words) => words.replace(/\s+/g, ' ').trim();
const LOG = JSON.stringify({ version: 1, deviceId: 'ideas-check', name: 'Ideas test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });

const worker = async () => {
  const copy = path.join(os.tmpdir(), `ideas-worker-${process.pid}.mjs`);
  fs.writeFileSync(copy, fs.readFileSync(path.join(__dirname, '../src/worker.js'), 'utf8').replace(/^import Anthropic .*$/m, 'const Anthropic = class {};'));
  const { default: app } = await import(copy); fs.rmSync(copy);
  const key = 'a'.repeat(32), seen = []; let answer = null;
  const env = { ADMIN_PROFILE: key, GEMINI_API_KEY: 'never', AI: { run: async (model, ask) => { seen.push({ model, ask }); if (answer instanceof Error) throw answer; return { response: answer }; } } };
  const was = global.fetch; let outside = 0; global.fetch = async () => { outside += 1; return new Response('{}'); };
  const ask = async (body, who = key) => { const response = await app.fetch(new Request('https://x.test/api/note-split', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': who }, body: JSON.stringify(body) }), env, { waitUntil() {} }); return [response.status, await response.json()]; };
  answer = { starts: [{ n: 3, place: 'todo' }, { n: 1, place: 'ideas' }, { n: 3, place: 'work' }, { n: 9, place: 'todo' }, { n: 2.5, place: 'todo' }, { n: 2, place: 'moon' }] };
  const [code, good] = await ask({ before: '', pieces: ['one', 'two', 'three'] });
  say(code === 200 && JSON.stringify(good.starts) === '[{"n":1,"place":"ideas"},{"n":2,"place":""},{"n":3,"place":"todo"}]', 'the server gives back only numbers that are there and places that exist', good);
  say(seen.every(({ model }) => model.startsWith('@cf/')) && !outside, 'only the AI at Cloudflare reads it', [seen.map(({ model }) => model), outside]);
  say((await ask({ pieces: ['a'], locked: true }))[0] === 400 && (await ask({ pieces: [] }))[0] === 400 && (await ask({ pieces: ['x'.repeat(700)] }))[0] === 400, 'locked, empty and too long are refused');
  answer = new Error('busy'); say((await ask({ pieces: ['a'] }))[0] === 502, 'an AI that is down is said so, so the phone cuts by itself');
  global.fetch = was;
};

const run = async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const open = async ({ desk = false, night = true, mind = false } = {}) => {
    const context = await browser.newContext({ viewport: desk ? { width: 1440, height: 900 } : { width: 393, height: 852 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: !desk, isMobile: !desk, serviceWorkers: 'block', colorScheme: night ? 'dark' : 'light' }), page = await context.newPage();
    const world = { mode: 'right', starts: [], text: '', asked: [], parsed: 0, errors: [], held: [] };
    page.on('pageerror', (error) => world.errors.push(error.message));
    await context.addInitScript((data) => { if (location.protocol === 'about:') return; if (localStorage.getItem('exodia.v1')) return; localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'hands,instant,paste,seethrough'); localStorage.setItem('exodia.bodyAsked', '1'); localStorage.setItem('exodia.bodyPill', 'done'); if (matchMedia('(prefers-color-scheme: dark)').matches) localStorage.setItem('exodia.night', '1'); }, LOG);
    await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
    if (mind) await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
    await context.route('**/api/**', async (route) => {
      const url = route.request().url(), reply = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) }).catch(() => {});
      if (/note-split/.test(url)) {
        const { pieces, before } = route.request().postDataJSON(); world.asked.push(pieces);
        if (world.mode === 'down') return reply({ error: 'x' }, 502);
        if (world.mode === 'silly') return reply({ starts: [{ n: 1, place: 'todo' }, { n: 900, place: 'x' }] });
        if (world.mode === 'slow') await new Promise((done) => world.held.push(done));
        /* the right answer, read from how the text was made */
        const begins = pieces.map((piece, at) => { const head = piece.split(' … ')[0]; return { n: at + 1, place: 'ideas', is: world.ideas.some((idea) => idea.startsWith(head) || head.startsWith(idea)) }; });
        return reply({ starts: begins.filter(({ is }) => is).map(({ n, place }) => ({ n, place })), before });
      }
      if (/import|parse|add/.test(url)) { world.parsed += 1; world.sent = route.request().postData(); return reply({ sessions: [{ date: '2026-02-03', exercises: [{ name: 'Squat', sets: [{ kg: 140, reps: 3 }] }] }], bests: [], body: {} }); }
      return reply(/features/.test(url) ? { launched: ['friends'] } : /letter/.test(url) ? { letters: [] } : { admin: true, cursor: 1, sessions: [], meta: null });
    });
    const ev = (what, arg) => page.evaluate(what, arg), up = () => page.waitForFunction('window.__exodiaBooted && view.isAdmin && notesOn()', null, { timeout: 60000 }), until = (what, ms = 15000) => page.waitForFunction(what, null, { timeout: ms }).then(() => true, () => false);
    /* without the 3D body, saving leads Home; the lane `mind` has it */
    const flatOnly = async () => { if (!mind) await page.waitForFunction("body3dState === 'failed' || ((body3dState = 'failed'), true)"); };
    await page.goto(`${process.env.BASE}/#/`); await up(); await flatOnly(); await ev(() => { openNotes(); render(); });
    const press = async (where) => { const one = page.locator(where).first(); await (desk ? one.click({ timeout: 8000 }) : one.tap({ timeout: 8000 })); await page.waitForTimeout(120); };
    /* as a real paste: the words come into the box at once, then the arrow */
    const paste = async (text) => { await press('#draft'); await ev((words) => { const box = document.getElementById('draft'); box.focus(); box.value = ''; document.execCommand('insertText', false, words); }, text); await page.waitForTimeout(250); await press('.dock [data-action="send"]'); };
    const shown = () => ev(() => cuts().flatMap((batch) => batch.parts.map((part) => cutText(batch, part)))), kept = () => ev(() => notes.map((note) => note.text));
    const again = async () => { await page.goto('about:blank'); await page.goto(`${process.env.BASE}/#/`); await up(); await flatOnly(); await page.waitForTimeout(1800); };
    const shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}-${desk ? 1440 : 393}${night ? '-dark' : ''}.png`) }); };
    const load = (made) => { world.ideas = made.ideas; return made.text; };
    return { context, page, world, ev, until, press, paste, shown, kept, again, shot, load, clear: () => ev(() => { notes = []; saveNotes(); cutList = []; keepCuts(); localStorage.removeItem(TEXTS_KEY()); view.cutDone = null; location.hash = '#/'; }) };
  };

  /* the phone alone: no word lost, whatever the text */
  const alone = async ({ ev }) => {
  for (const shape of ['headings', 'titles', 'dense', 'wall']) {
    const told = [];
    for (const [words, lang, seed] of [[2000, 'sv', 3], [2000, 'mix', 5], [3500, 'en', 7], [5000, 'mix', 9]]) {
      const made = make(shape, words, lang, seed), out = await ev(({ text, starts }) => { const from = performance.now(), batch = { text }, units = cutUnits(text), parts = cutParts(batch, units), got = new Set(parts.map((part) => part.from)), reach = new Set(units.map((unit) => unit.from)); return { ms: performance.now() - from, whole: cutWhole(text, parts), right: starts.filter((at) => got.has(at)).length, reach: starts.filter((at) => reach.has(at)).length, extra: parts.filter((part) => !starts.includes(part.from)).length, notes: parts.map((part) => cutText(batch, part)) }; }, made);
      told.push({ words: made.text.split(/\s+/).length, ideas: made.starts.length, ...out, same: flat(out.notes.join(' ')) === flat(made.text) });
    }
    say(told.every((one) => one.whole && one.same), `${shape}: every word in one note, in its order, untouched`, told.map(({ whole, same }) => [whole, same]));
    const sum = (key) => told.reduce((all, one) => all + one[key], 0);
    console.log(`     the phone alone finds ${sum('right')} of ${sum('ideas')} starts, ${sum('extra')} too many; the AI can choose ${sum('reach')}; at most ${Math.round(Math.max(...told.map(({ ms }) => ms)))} ms`);
    if (shape === 'headings' || shape === 'dense') say(sum('right') === sum('ideas') && sum('extra') === 0, `${shape}: every idea whole without any AI, its steps with it`, told.map(({ right, ideas, extra }) => [right, ideas, extra]));
    say(sum('reach') === sum('ideas'), `${shape}: every real start is one the AI can choose`, [sum('reach'), sum('ideas')]);
  }
  /* any mess: random lines, no word lost */
  const lost = await ev(() => { let seed = 5; const next = (many) => (seed = (seed * 16807) % 2147483647) % many, bits = ['# Head', '## Smaller', '1. one', '2. two', '  - deep', '- point', '', '', '---', 'To do:', 'Notes', 'A short title', 'A longer line that goes on for a while and says something about nothing at all, really.', 'och så vidare', 'Bench 100x5', '3) tre', 'IDEA 4', '***', 'why?', '\u2022 dot', 'Exodia: x', '[ ] box']; const bad = []; for (let round = 0; round < 3000; round += 1) { const text = Array.from({ length: 1 + next(14) }, () => bits[next(bits.length)]).join('\n'), listed = LIST_SAID.test(text), batch = { text, listed }; const parts = cutParts(batch, cutUnits(text, listed)); if (parts.length && !cutWhole(text, parts)) bad.push(text); } return bad.slice(0, 3); });
  say(!lost.length, 'three thousand messy texts: no word falls between two notes', lost);

  };
  /* pasted on Home: seen before saved, one tap, one Undo */
  const saving = (shape, words, lang) => async ({ page, world, ev, until, press, paste, shown, kept, shot, load, clear }) => {
  {
    await clear(); await page.waitForTimeout(200); world.asked = [];
    const made = make(shape, words, lang, 21), text = load(made);
    await paste(text); await until("view.route === 'ideas' && cuts()[0]?.state === 'ready'"); await page.waitForTimeout(400);
    const list = await shown();
    say(list.length === made.ideas.length && list.every((words, at) => words === made.ideas[at]), `${shape}, ${text.split(/\s+/).length} words: the notes are the ${made.ideas.length} ideas, letter for letter`, [list.length, made.ideas.length, list.find((words, at) => words !== made.ideas[at])]);
    say((await kept()).length === 0 && (await ev(() => view.draft)) === '', 'nothing is saved yet, and the box is empty');
    if (shape === 'titles') await shot('ideas');
    const pill = page.locator('.anatomyGo'); say((await pill.textContent()).includes(`Save ${made.ideas.length} notes`), 'the pill saves all of them', await pill.textContent());
    await ev(() => { const go = document.querySelector('.anatomyGo'); go.click(); go.click(); }); await until("view.route === 'home'"); await page.waitForTimeout(500);
    const now = await kept(); say(now.length === made.ideas.length && now.every((words, at) => words === made.ideas[at]), 'one tap (also a double one) saves each of them once, in their order', now.length);
    say(await ev((words) => cutTexts()[0]?.text === words && JSON.parse(localStorage.getItem(NOTES_KEY())).length === notes.length, text), 'the whole text is kept as it was');
    if (shape === 'titles') { await paste(text); await until("view.route === 'ideas' && cuts()[0]?.state === 'ready'"); say((await ev(() => cutCount())) === 0 && (await page.locator('.cutRow.old').count()) === made.ideas.length, 'pasted again later: all of them are here already, none is saved twice'); await press('.anatomyGo'); await page.waitForTimeout(400); say((await kept()).length === made.ideas.length, 'and saving that changes nothing', (await kept()).length); await ev(() => { notes = []; saveNotes(); }); await paste(text); await until("view.route === 'ideas' && cuts()[0]?.state === 'ready'"); await press('.anatomyGo'); await page.waitForTimeout(500); }
    await until('Boolean(view.toast?.cutBack) || Boolean(view.cutDone)'); await ev(() => cutBack()); await page.waitForTimeout(200);
    say((await kept()).length === 0 && (await shown()).length === made.ideas.length, 'one Undo takes all of them back, and the text waits again', [(await kept()).length, (await shown()).length]);
  }
  if (words > 4000) say(world.asked.length > 4 && world.asked.every((pieces) => pieces.length <= 80 && pieces.join('').length <= 16000 && pieces.every((piece) => piece.length <= 600)), 'a text of 5,000 words is asked about in parts the server takes', world.asked.map((pieces) => [pieces.length, pieces.join('').length]));

  };
  /* closing in the middle, pasting twice, no internet, a silly AI */
  const made = make('titles', 2000, 'sv', 33);
  const closing = async ({ page, world, ev, until, paste, shown, kept, again, shot, load, clear }) => {
  world.mode = 'slow'; const text = load(made);
  await paste(text); await until("view.route === 'ideas'"); say(await ev(() => cuts().length === 1 && cuts()[0].state === 'reading'), 'while the AI reads, the text waits'); await shot('ideas-reading');
  world.mode = 'right'; await again(); await until("cuts()[0]?.state === 'ready'");
  say((await shown()).length === made.ideas.length && (await ev(() => cuts()[0].text)) === text, 'closed while it was read: it is read again', (await shown()).length);
  say(/notes to save/.test(await page.locator('.anatomyGo').textContent()), 'and Home says that it waits');
  await again(); say((await shown()).length === made.ideas.length, 'closed before saving: it still waits');
  await paste(text); await page.waitForTimeout(400); say(await ev(() => cuts().length === 1 && view.route === 'ideas'), 'pasted twice: one text waits');
  await ev(() => { const { batches } = { batches: JSON.stringify(cuts()) }; cutSave(); localStorage.setItem(CUTS_KEY(), batches); }); await again(); await ev(() => cutSave()); await page.waitForTimeout(300);
  const twice = await kept(); say(twice.length === made.ideas.length && new Set(twice).size === twice.length, 'closed in the very moment of saving: every note once', twice.length);
  };
  const failing = async ({ context, page, world, ev, until, press, paste, shown, load, clear }) => {
  const text = load(made);
  for (const mode of ['down', 'silly']) { await clear(); world.mode = mode; await paste(text); await until("cuts()[0]?.state === 'ready'"); say(flat((await shown()).join(' ')) === flat(text) && (await shown()).length > made.ideas.length / 2, `an AI that is ${mode}: the phone cuts it, no word lost`, (await shown()).length); }
  await clear(); world.mode = 'right'; world.asked = []; await context.setOffline(true); await paste(text); await page.waitForTimeout(500);
  say(await ev(() => cuts()[0]?.state === 'ready') && !world.asked.length, 'no internet: cut at once, on the phone'); await context.setOffline(false);
  await clear(); world.mode = 'slow'; await paste(text); await until("view.route === 'ideas'"); await press('[data-cut="now"]'); const quick = (await shown()).length; world.held.splice(0).forEach((go) => go()); await page.waitForTimeout(500);
  say(quick > 5 && (await shown()).length === quick, 'Don\'t wait shows them at once, and a late answer moves nothing', [quick, (await shown()).length]);
  await clear(); world.mode = 'right'; world.asked = []; await ev(() => { view.noteForce = 'note'; view.noteLock = true; }); await paste(text); await page.waitForTimeout(500);
  say(!world.asked.length && await ev(() => cuts()[0]?.locked && cuts()[0].state === 'ready'), 'a locked text never leaves the phone', [world.asked.length, await ev(() => cuts()[0]?.state)]);
  await ev(() => cutSave()); await page.waitForTimeout(300); say(await ev(() => notes.length > 5 && notes.every((note) => note.locked)), 'and all its notes are locked');

  };
  /* the list that was cut into a note a line */
  const lists = async ({ page, world, ev, until, press, paste, shown, shot }) => {
  world.mode = 'down';
  await paste('Notes\nThe goal\n1. What is the goal of the thing I make?\n2. Which number says how it goes?\n3. If I doubled each number by itself, which one would change the end the most?\nThe method\n1. What can I do to move this number?\n2. (Guess) If I do this, the number will move.\n3. (Test) Do only that.\nBuy milk');
  await until("cuts()[0]?.state === 'ready'"); const list = await shown();
  say(list.length === 3 && list[0].startsWith('The goal\n1.') && list[1].endsWith('Do only that.') && list[2] === 'Buy milk', 'a pasted list: a heading and its steps are one note', list);
  /* join, split, another place */
  await press('.cutRow:nth-of-type(2) .noteMeta'); await page.waitForTimeout(350); await shot('ideas-open'); await press('[data-cut="join"]'); say((await shown()).length === 2 && (await shown())[0] === `${list[0]}\n${list[1]}`, 'Join puts two together', await shown());
  await press('[data-cut="split"]'); await shot('ideas-split'); await press('.cutSpot:nth-of-type(5)'); say(JSON.stringify(await shown()) === JSON.stringify(list), 'Split, and a tap on the line where the next one starts', await shown());
  await press('.cutRow:nth-of-type(1) .noteMeta'); if (!(await page.locator('[data-cut="place"][data-place="work"]').count())) await press('.cutRow:nth-of-type(1) .noteMeta'); await press('[data-cut="place"][data-place="work"]'); await ev(() => cutSave()); await page.waitForTimeout(300);
  say(await ev(() => notes.length === 3 && notes[0].place === 'work' && notes[0].moved), 'the place you tapped is where it goes');

  };
  /* training stays training */
  const training = async ({ page, world, ev, until, press, paste, shot, clear }) => {
  world.mode = 'down'; world.parsed = 0;
  const idea = 'A lamp that follows the sun, cold in the morning and warm at night, without an app and without a single button to press.', sets = 'Bench 100x5 100x5 105x3\nSquat 140x3 140x3', maybe = 'Squat felt light today\nSquat 120x5\nThe new shoes help me stand still.\nI should write down which shoes they are.';
  await paste([idea, sets, maybe, `${idea} Again, but for the stairs.`, 'Ring rörmokaren om kranen i köket och fråga vad en ny kostar, med och utan montering.', `${idea} And once more, for a tent.`].join('\n\n')); await until("cuts()[0]?.state === 'ready'"); await page.waitForTimeout(300);
  const kinds = await ev(() => cuts()[0].parts.map((part) => (part.log ? 'log' : part.ask ? 'ask' : 'note')).join()); say(kinds === 'note,log,ask,note,note,note', 'sets among ideas go to the log, and what is not certain is asked', kinds); await shot('ideas-training');
  await ev(() => cutSave()); await page.waitForTimeout(1200); say(await ev(() => notes.length === 5 && !notes.some((note) => /105x3/.test(note.text))) && await ev(() => state.sessions.some((session) => session.exercises.some((exercise) => /105/.test(JSON.stringify(exercise.sets)) || exercise.name === 'Squat'))), 'saved: the notes are notes, the sets are in the log', await ev(() => [notes.length, state.sessions.length, state.log.slice(-1)]));
  await ev(() => cutBack()); await page.waitForTimeout(400); say(await ev(() => notes.length === 0 && state.sessions.length === 1), 'one Undo takes back both', await ev(() => [notes.length, state.sessions.map((session) => session.date)]));
  await clear(); const past = Array.from({ length: 14 }, (unused, at) => `2026-0${1 + at % 9}-1${at % 9}\nBench 1${at % 9}0x5 100x5 100x5\nSquat 140x3 140x3\nPlank 1 min`).join('\n\n');
  await paste(past); await page.waitForTimeout(900); say(await ev(() => !cuts().length && !notes.length && view.route === 'home'), 'a pasted training history goes straight to the log, as always', await ev(() => [cuts().length, notes.length, view.route]));
  await clear(); await paste('A thought in one piece, just a bit longer than usual. '.repeat(14).trim()); await page.waitForTimeout(700); await page.locator('.dock .toMind').click(); await page.waitForTimeout(700); await page.locator('.dock [data-action="send"]').first().click(); await page.waitForTimeout(500); say(await ev(() => notes.length === 1 && !cuts().length), 'one long thought is one note, after Add to Mind', await ev(() => [notes.length, cuts().length]));
  await clear(); await paste('buy milk'); await page.waitForTimeout(700); await page.locator('.dock .toMind').click(); /* only a tap makes it a note, 2 Jan */ await page.waitForTimeout(700); await page.locator('.dock [data-action="send"]').first().click(); await page.waitForTimeout(300); say(await ev(() => notes.length === 1 && notes[0].text === 'Buy milk'), 'a short note lands after Add to Mind');
  };
  /* in Mind: pasted there, saved, back in Mind with one line that takes it back */
  const mind = async ({ page, world, ev, until, press, paste, shown, kept, shot, load }) => {
    if (!fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('     Mind skipped: set THREE_DIR to a local three@0.170.0.'); return; }
    await page.waitForFunction("body3d?.brainState?.().ready", null, { timeout: 90000 }); await ev(() => mindGo()); await until('view.brain && !veilBusy', 30000);
    const made = make('titles', 700, 'mix', 41); await paste(load(made)); await until("view.route === 'ideas' && !veilBusy && !view.brain && cuts()[0]?.state === 'ready'", 30000);
    say((await shown()).length === made.ideas.length, 'pasted in Mind: the same page', [(await shown()).length, made.ideas.length]);
    await press('.anatomyGo'); await until('view.brain && !veilBusy', 30000); await page.waitForTimeout(600);
    say((await page.locator('.cutSaid').textContent()).startsWith(`${made.ideas.length} notes saved`) && (await kept()).length === made.ideas.length, 'saved: you are in Mind, with all of them on top', await page.locator('.brainList').textContent()); await shot('ideas-saved');
    const over = await ev(() => { const { left, top, width, height } = document.querySelector('[data-cut="undo"]').getBoundingClientRect(); return document.elementFromPoint(left + width / 2, top + height / 2)?.outerHTML.slice(0, 200); }); if (!/undo/.test(over)) say(false, 'something lies over Undo', over);
    await press('[data-cut="undo"]'); await page.waitForTimeout(300); say((await kept()).length === 0 && /Taken back/.test(await page.locator('.cutSaid').textContent()), 'Undo there takes all of them back');
    await press('[data-cut="go"]'); await until("view.route === 'ideas' && !veilBusy", 30000); say((await shown()).length === made.ideas.length, 'and your text is one tap away');
  };
  const pictures = (settings) => async ({ page, until, paste, shot, load }) => { await paste(load(make('titles', 2000, 'mix', 21))); await until("cuts()[0]?.state === 'ready'"); await page.waitForTimeout(500); say(await page.locator('.anatomyGo').isVisible(), 'the pill that saves is in sight'); await shot('ideas'); };
  /* each on a phone of its own, a few at a time */
  const lanes = [[alone], [saving('titles', 2000, 'mix')], [saving('wall', 5000, 'mix')], [closing], [failing], [lists], [training], [mind, { mind: true }], [pictures(), { desk: true }], ...(SHOTS ? [[pictures(), { night: false }]] : [])];
  await Promise.all([0, 1, 2].map(async () => { while (lanes.length) { const [lane, settings] = lanes.shift(), phone = await open(settings); await lane(phone).catch((error) => say(false, 'stopped', error.message)); say(!phone.world.errors.length, 'no errors', phone.world.errors); await phone.context.close(); } }));
  await browser.close();
};
(async () => { await worker(); await run(); console.log(fails ? `${fails} failed` : 'Long texts become whole notes'); process.exit(fails ? 1 : 0); })().catch((error) => { console.log('FAIL', error.message.slice(0, 600)); process.exit(1); });

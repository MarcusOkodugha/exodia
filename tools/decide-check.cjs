// A decision tree you use (40-decide.js; Marcus, 27 Dec: "I type in what it is, and then we can drag it to different states, or it moves to
// different states automatically", "Show me the tree only"). His old note, a list with a picture, becomes the tree by itself with every word
// of it; a decision is typed in the box, dragged with a finger or a mouse, and moves on when you answer. The note here is made up.
//   sh tools/with-server.sh node tools/decide-check.cjs      SHOTS=<folder> keeps pictures      ONLY=393 one size      THREE_DIR=… for the brain
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Decide check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : JSON.stringify(more)?.slice(0, 700)); };
const TITLE = 'Decision-making tree: find what matters most', LINES = ['What holds it back', '1. What do I want more of?', '2. What are the parts of it?', '3. If I made each part better, which one would change most?', 'Try it out', '1. What could I do about that part?', '2. (Hypothesis) If I do this, that part gets this much better.', '3. (Test) Do only that for two weeks', '4. Is it supported, contradicted, or inconclusive?', '5. (If supported then keep it) What do I know now?', '6. When is it no longer worth more?'];
const DEEP = '01110111121';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  await Promise.all([[393, false], [1440, true]].filter(([wide]) => !process.env.ONLY || Number(process.env.ONLY) === wide).map(async ([wide, dark]) => {
    const phone = wide === 393, at = phone ? 'phone' : 'computer';
    const context = await browser.newContext({ viewport: { width: wide, height: phone ? 852 : 900 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: phone, isMobile: phone, serviceWorkers: 'block', colorScheme: dark ? 'dark' : 'light' }), page = await context.newPage();
    page.setDefaultTimeout(15000); page.on('pageerror', (error) => say(false, `${at}, error: ${error.message}`));
    await context.addInitScript((data) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); }, JSON.stringify({ version: 1, deviceId: 'decide-check', name: 'Tree test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } }));
    let letters = [], fit = null, asked = [];
    await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
    await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
    await context.route('**/api/**', async (route) => { const url = route.request().url(); if (/note-decide/.test(url)) { asked.push(route.request().postDataJSON()); await rest(2500); return route.fulfill(fit ? { status: 200, contentType: 'application/json', body: JSON.stringify(fit) } : { status: 502, body: '{}' }); } return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d'] } : /letter/.test(url) ? { letters } : { admin: true, cursor: 1, sessions: [], meta: null }) }); });
    const ev = (what, arg) => page.evaluate(what, arg), rest = (ms) => page.waitForTimeout(ms), shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `decide-${name}-${wide}.png`) }); };
    const until = (what, arg) => page.waitForFunction(what, arg, { timeout: 20000 }).then(() => true, () => false), press = (spot) => (phone ? page.tap(spot) : page.click(spot));
    await context.addInitScript(() => { window.hintNow = () => { const hint = document.querySelector('.dock .hint'), over = getComputedStyle(hint, '::before').content; return over && over !== 'none' && over !== 'normal' ? JSON.parse(over) : hint.textContent; }; });
    const stands = () => ev(() => { const note = notes[0], line = decisionsOf(note)[0], steps = treeSteps(note); return line && (line.step ? steps.findIndex((one) => one.at === line.step) : -1); });
    const answer = async (words) => { await page.fill('#draft', words); await press('.promptButtons .send'); await rest(700); };
    try {
      await page.goto(`${process.env.BASE}/#/`);
      await page.waitForFunction("window.__exodiaBooted && view.isAdmin && notesOn() && brainOn() && noteSyncOn() && typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 60000 });
      /* his old note: a flat list and a picture */
      await ev(([title, lines]) => { openNotes(); const old = Date.now() - 50 * 3600000; notes = [wholeNote({ id: 'old', place: 'finds', text: title, at: old, moved: true, lines: lines.map((text, index) => ({ at: old + index + 1, text })), files: [{ id: `f${'0'.repeat(24)}`, name: 'IMG_1.png', type: 'image/png', size: 9, w: 900, h: 600, read: 1 }] })]; saveNotes(); }, [TITLE, LINES]);
      say(await until(() => treeReady() || notes[0].decide), `${at}: his old note becomes the tree by itself`);
      const now = await ev(() => ({ words: notes[0].lines.map((line) => line.text), deep: notes[0].lines.map((line) => line.deep).join(''), files: notes[0].files || null }));
      say(JSON.stringify(now.words) === JSON.stringify(LINES) && now.deep === DEEP && !now.files, `${at}: every word of it, each on its branch, and the picture is off the note`, now);
      await ev(() => mindGo({ sel: partOf('finds'), note: null })); await page.waitForFunction('view.brain'); await rest(300); await page.waitForFunction('!veilBusy', null, { timeout: 40000 }); await rest(900);
      say(await ev(() => document.querySelectorAll('.brainList .noteLineRow.branch').length === 11 && !document.querySelector('.brainList .noteFiles, .brainList .noteTime')), `${at}: only the tree shows, no picture and no times`); await shot('tree');
      /* a decision that isn't about a number gets a few simple questions, answered with taps (Marcus, 28 Dec: "It doesn't fit on everything") */
      const kinds = await ev(() => ['How do we grow our sales?', 'Hur får jag fler kunder?', 'Should I do a course?', 'Should I go to the party or not?', 'Train or plane to Malmö?', 'Ska jag köpa en cykel?', 'Where do we eat on Friday?', 'Should I call the client today?', 'Paris, Rome or Berlin'].map((text) => ownKind(text) || 'tree').join());
      say(kinds === 'tree,tree,do,do,pick,buy,pick,do,pick', `${at}: the questions that fit are picked from the words`, kinds);
      say(await ev(() => choicesIn('Paris, Rome or Berlin?').join() === 'Paris,Rome,Berlin' && choicesIn('Should I take the train or fly?').join() === 'Take the train,Fly'), `${at}: what stands between "or" can be tapped`, await ev(() => choicesIn('Should I take the train or fly?')));
      const whole = await ev(() => ['do', 'pick', 'buy'].every((own) => ['yes', 'no'].every((way) => { const line = { own, step: 1, fit: { options: ['A', 'B'] } }, steps = ownSteps(line); let at = 0, n = 0; while (at >= 0 && n < 9) { n += 1; const ways = answersAt(steps, at); if (steps[at].last) return ways.every((one) => one.to === -1) && steps[at].at === (way === 'yes' ? 4 : 8) && n === ({ do: 4, pick: 3, buy: 3 }[own] + (way === 'no' ? own === 'do' ? 2 : 3 : 0)); at = ways.length ? ways.find((one) => one.word === way).to : stepAfter(steps, at); } return false; })));
      say(whole, `${at}: every way through ends, in 3 or 4 answers when it can be undone and 6 when it can't`);
      const chips = () => ev(() => [...document.querySelectorAll('.ownRow.now .chip')].map((one) => one.textContent)), own = () => ev(() => { const line = decisionsOf(notes[0]).findLast((one) => one.own); return line && { own: line.own, step: line.step, trail: line.trail || [] }; }), pick = async (words) => { await press(`.ownRow.now .chip:has-text("${words}")`); await rest(500); };
      fit = { kind: 'do', undo: 'yes', options: [], want: ['Play for friends', 'Relax'], try: ['One lesson', 'Borrow a piano'], else: ['Sing'], wrong: ['No time'] };
      await press('[data-decide="new"]'); await rest(500); await answer('Should I learn the piano?');
      const before = await ev(() => { const row = document.querySelector('.ownRow.now'), box = row.getBoundingClientRect(); return { top: box.top, high: box.height, chips: row.querySelectorAll('.chip').length, next: document.querySelector('.brainList [data-step]:not([data-own])').getBoundingClientRect().top }; });
      say(await until(() => document.querySelectorAll('.ownRow.now .chip').length === 2), `${at}: Exodia's answers come`, await chips()); await rest(300);
      const after = await ev(() => { const box = document.querySelector('.ownRow.now').getBoundingClientRect(); return { top: box.top, high: box.height, next: document.querySelector('.brainList [data-step]:not([data-own])').getBoundingClientRect().top }; });
      say(before.chips === 0 && Math.abs(before.top - after.top) < 1 && Math.abs(before.high - after.high) < 1 && Math.abs(before.next - after.next) < 1, `${at}: and nothing moves when they do`, { before, after }); await shot('own-first');
      await pick('Relax'); say(JSON.stringify(await own()) === '{"own":"do","step":3,"trail":[[1,"Relax"],[2,"Yes",1]]}', `${at}: a tap answers, and Exodia fills in that it can be undone`, await own());
      say(await ev(() => document.querySelectorAll('.ownRow .made').length === 1), `${at}: with its dotted line`); await shot('own-filled');
      await pick('One lesson'); say(/^Yes,No$/.test((await chips()).join()) && await ev(() => /70%/.test(document.querySelector('.ownRow.now .stepAsk').textContent)), `${at}: then only yes or no is left`, await chips()); await shot('own-last');
      await press('.ownRow .stepSaid[data-to="2"]'); await rest(500); await pick('No'); say((await own()).step === 5 && (await chips()).join() === 'Sing', `${at}: Exodia's answer changes with a tap, and other questions follow`, await own());
      await pick('Sing'); await pick('Do it'); await answer('?'); say((await own()).step === 8, `${at}: "?" goes on without an answer`, await own());
      await answer('ja'); await rest(400); say((await own()).step === 0 && await ev(() => document.querySelector('.decideEnd .decision').textContent.includes('Should I learn the piano?')), `${at}: decided`, await own()); await shot('own-decided');
      await press('.decideEnd .decisionName'); await rest(500); say(await ev(() => document.querySelector('.decideEnd .decision').innerText.split('\n').at(-1) === 'Yes'), `${at}: closed it says what you decided`, await ev(() => document.querySelector('.decideEnd .decision').innerText));
      /* without the AI, with what to choose between, and a tree that doesn't fit */
      fit = null; await press('[data-decide="new"]'); await rest(500); await answer('Train or plane to Malmö?'); say(await until(() => document.querySelectorAll('.ownRow.now .chip').length === 4), `${at}: without the AI there are answers to tap, too`);
      await press('.ownRow.now [data-decide="next"]'); await rest(500); await pick('Yes'); say((await chips()).join() === 'Train,Plane to Malmö', `${at}: one of the things you named ends it`, await chips()); await pick('Train');
      await press('[data-decide="new"]'); await rest(500); await answer('How do we grow our sales?'); await answer('?'); say((await own()).step === 1 && await ev(() => decisionsOf(notes[0]).at(-1).own === 'pick'), `${at}: "?" in the tree brings the simple questions`, await own());
      await press('.ownRow.now [data-decide="tree"]'); await rest(500); say(await ev(() => { const line = decisionsOf(notes[0]).at(-1); return !line.own && line.step === treeSteps(notes[0])[1].at; }), `${at}: and Use the tree goes back`);
      say(asked.length === 3 && asked.every((one) => Object.keys(one).sort().join() === 'said,text'), `${at}: only the decision and what you said about it was sent`, asked);
      const lockedAsk = asked.length; await ev(async () => { notes[0].locked = true; const line = decisionsOf(notes[0])[1]; delete line.fit; await ownAsk(notes[0].id, line.at); delete notes[0].locked; }); say(asked.length === lockedAsk, `${at}: never from a locked note`);
      await ev(() => { decideOff(); notes[0].lines = notes[0].lines.filter((line) => Number.isInteger(line.deep)); saveNotes(); syncBrainList(); });
      /* typed in */
      await press('[data-decide="new"]'); await rest(500);
      say(await ev(() => /New decision/.test(document.querySelector('.dock .contextChip')?.textContent || '') && hintNow() === 'Type a decision'), `${at}: New decision: the box asks what it is`, await ev(() => document.querySelector('.dock').innerText)); await shot('new');
      await answer('How do I get more customers?');
      say(await ev(() => decisionsOf(notes[0]).length === 1 && notes.length === 1 && decisionsOf(notes[0])[0].text === 'How do I get more customers?') && await stands() === 1, `${at}: it stands at the first question`, await ev(() => notes[0].lines.at(-1))); await shot('typed');
      /* it moves by itself */
      await answer('More time at home'); say(await ev(() => hintNow() === 'What are the parts of it?' && [...document.querySelectorAll('.stepSaid')].map((one) => one.textContent).join() === 'More time at home'), `${at}: the box asks that question, the answer stands under its own`, await ev(() => hintNow())); say(await stands() === 2, `${at}: an answer moves it to the next step by itself`, await stands());
      await answer('Work, sleep'); await answer('Work'); say(await stands() === 5, `${at}: past a heading, into the next part`, await stands());
      await answer('Ask for four days'); await answer('An evening more a week'); await answer('Done'); say(await stands() === 8, `${at}: at the question with branches`, await stands());
      await answer('hard to say'); say(await stands() === 8, `${at}: an answer that names no branch leaves it there`);
      await answer('It is not supported'); say(await stands() === 8, `${at}: "not supported" is not "supported"`); await shot('branches');
      await answer('supported'); say(await stands() === 9, `${at}: "supported" takes that branch`, await stands());
      await press('.decision.open [data-decide="next"]'); await rest(600); say(await stands() === 10, `${at}: Next step does the same without words`, await stands());
      await press('.decision.open [data-decide="next"]'); await rest(600); say(await stands() === -1 && await ev(() => Boolean(document.querySelector('.decideEnd .decision'))), `${at}: after the last step it is decided`); say(await until(() => { const one = document.querySelector('.decision'), box = one.getBoundingClientRect(); return box.top > 0 && box.bottom <= listEnd((scrollerOf(one) || document.documentElement).getBoundingClientRect(), box) + 1; }), `${at}: and it is in sight`); say(await ev(() => !view.noteAdd && hintNow() === 'Write in Finds'), `${at}: and the box asks nothing more`, await ev(() => hintNow())); await shot('decided');
      say(await ev(() => decisionsOf(notes[0])[0].trail.length === 9), `${at}: every answer is kept`, await ev(() => decisionsOf(notes[0])[0].trail));
      await press('.decision.open [data-decide="again"]'); await rest(600); say(await stands() === 1, `${at}: Start again`);
      /* the ways back out of the tree's question */
      const ways = await ev(() => answersAt(treeSteps(notes[0]), 8).map(({ word, to }) => `${word} ${to}`)); say(ways.join() === 'supported 9,contradicted 6,inconclusive 7', `${at}: contradicted goes back to the hypothesis, inconclusive to the test`, ways);
      /* dragged */
      await press('.decisionName'); await rest(500); say(await ev(() => !view.decide && !view.noteAdd && !document.querySelector('.dock .contextChip')), `${at}: a second tap closes it and lets the box go`);
      const scroller = await ev(() => { const box = document.querySelector('.decisionName'); box.scrollIntoView({ block: 'center' }); return scrollerOf(box)?.className || 'page'; }); await rest(500);
      const from = await page.locator('.decisionName').boundingBox(), rows = await ev(() => [...document.querySelectorAll('.brainList [data-step]')].map((row) => row.getBoundingClientRect().top)), goal = await page.locator('.brainList [data-step]').nth(2).boundingBox();
      const x = from.x + 30, y = from.y + 15, to = goal.y + goal.height / 2, cdp = await context.newCDPSession(page), touch = (type, tx, ty) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: tx, y: ty, id: 1 }] });
      if (phone) await touch('touchStart', x, y); else { await page.mouse.move(x, y); await page.mouse.down(); }
      let off = 0;
      for (let step = 1; step <= 10; step += 1) { const px = x + step * 2, py = y + (to - y) * step / 10; if (phone) await touch('touchMove', px, py); else await page.mouse.move(px, py); const near = await page.waitForFunction((want) => Math.abs(document.querySelector('.decision').getBoundingClientRect().top - want) < 3, from.y + py - y, { timeout: 700 }).then(() => 0, () => 1); if (step > 1) off += near; }
      await rest(100); say(!off, `${at}: it follows the ${phone ? 'finger' : 'mouse'}`, { off, scroller });
      say(await ev((was) => document.querySelectorAll('.dropHere').length === 1 && [...document.querySelectorAll('.brainList [data-step]')].every((row, index) => Math.abs(row.getBoundingClientRect().top - was[index]) < 1), rows), `${at}: the line under it is lit and nothing else moves`); await shot('drag');
      if (phone) await touch('touchEnd'); else await page.mouse.up(); await rest(700);
      say(await stands() === 3 && await ev(() => view.brain?.sel === partOf('finds') && !view.decide), `${at}: let go, it stands there, and nothing else happened`, await stands());
      /* away and back, a set, the way out */
      await press('.decisionName'); await rest(500); await press('[data-decide="remove"]'); await rest(500); say(await ev(() => !decisionsOf(notes[0]).length && notes[0].lines.length === 11), `${at}: Remove takes only the decision`);
      await press('.toast [data-action="undo-change"]'); await rest(500); say(await stands() === 3, `${at}: Undo brings it back`);
      await press('.decisionName'); await rest(400); await ev(() => brainClose()); await page.waitForFunction('!view.brain && !veilBusy', null, { timeout: 30000 }); say(await ev(() => !view.decide && !view.noteAdd), `${at}: out of Mind the box is your log again`);
      /* on its day in the calendar, the light or the dark page: the same tree */
      await ev(() => dayGo(noteOn(notes[0]).iso, notes[0].id)); say(await until(() => document.querySelector('.noteRow .decisionName')), `${at}: the same tree on its day in the calendar`); await rest(900); await press('.noteRow .decisionName'); await rest(600); say(await ev(() => Boolean(document.querySelector('.noteRow .decision.open')) && hintNow().length > 3 && !document.querySelector('.dock .lockBtn')), `${at}: and it opens there too`); await shot('day'); await ev(() => { decideOff(); render(); });
      /* a yes and no tree, and one that asks nothing */
      const yes = await ev(() => { const steps = [[0, 'Is it broken?'], [1, 'Yes: Can you fix it in an hour?'], [2, 'Yes: Fix it today'], [2, 'No: Ask for a price'], [1, 'No: Keep it']].map(([deep, text], index) => ({ at: index + 1, deep, text })); return [answersAt(steps, 0).map((one) => `${one.name} ${one.to}`).join(), stepAfter(steps, 2), firstStep(steps), decidesOn({ lines: [{ at: 1, deep: 0, text: 'Team' }, { at: 2, deep: 1, text: 'Sales' }] })]; });
      say(JSON.stringify(yes) === '["Yes 1,No 4",-1,0,false]', `${at}: Yes and No lead along their branches, a leaf is the end, a chart that asks nothing takes no decisions`, yes);
      /* the note is gone: it comes back out of the letter */
      letters = [{ id: 'x', text: `Notes\nIdeas: Something else\nFinds: ${TITLE}`, lines: { 2: LINES } }];
      await ev(async () => { notes = []; saveNotes(); await treeFromLetter(); }); say(await ev(() => notes.length === 1 && notes[0].id === 'decision-tree' && notes[0].place === 'finds' && notes[0].lines.map((line) => line.deep).join('')) === DEEP, `${at}: a tree that is gone is put in again, whole`, await ev(() => notes[0]));
    } catch (error) { say(false, `${at}: ${error.message.split('\n').slice(0, 5).join(' ')}`); await shot('failed'); }
    await context.close();
  }));
  await browser.close();
  console.log(fails ? `${fails} failed` : 'All good'); process.exit(fails ? 1 : 0);
})();

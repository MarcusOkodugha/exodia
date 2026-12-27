'use strict';
// A decision tree you use (Marcus, 27 Dec: "Have it interactive, so when I have a decision to make, I type in what it is, and then we can drag
// it to different states, or it moves to different states automatically"). The tree is the note's own branches (36-tree.js); any tree that asks
// something takes decisions. A decision is one more line of the note, so it is saved, found and on your other devices like the rest:
//   { at, text, step, trail }   step: the `at` of the line it stands at, 0 when it is decided. trail: [[step, what you answered], …]
// It moves by itself when you answer the step it stands at: on to the next line, or along the branch your answer names. Dragging puts it anywhere.
// Which way it goes is read out of the tree's own words on the phone, never by an AI.
//
// view.decide: { note, line }: the decision that is open, line 0 while you type a new one. The box then writes to it, through view.noteAdd.

Object.assign(view, { decide: null });
const treeSteps = (note) => (note.lines || []).filter((line) => Number.isInteger(line.deep));
const decisionsOf = (note) => (note.lines || []).filter((line) => Number.isInteger(line.step));
const decidesOn = (note) => notesOn() && treeOf(note) && treeSteps(note).some((line) => line.text.includes('?'));
const deciding = () => (view.decide && view.noteAdd === view.decide.note ? view.decide : null);
const decideOff = () => { if (deciding()) { view.noteAdd = null; view.noteAddAuto = false; } view.decide = null; };

/* ---------- which way it goes ---------- */
const NUMBERED = /^\d+[.)]\s*/;
const OUTCOMES = /((?:[\p{L}-]+,\s+)+(?:[\p{L}-]+\s+)?(?:or|eller)\s+[\p{L}-]+)\s*\?\s*$/iu; /* "… supported, contradicted, or inconclusive?" */
const outcomesIn = (text) => (OUTCOMES.exec(text)?.[1] || '').split(/,\s*|\s+/).map(fold).filter((word) => word && !/^(or|eller)$/.test(word));
const ifSaid = (text) => fold(/^\(?\s*(?:if|om)\s+([\p{L}-]+)/iu.exec(text.replace(NUMBERED, ''))?.[1] || '');
const parentAt = (steps, index) => { for (let at = index - 1; at >= 0; at -= 1) if (steps[at].deep < steps[index].deep) return at; return -1; };
// The answer that leads to this line, or '' when it simply comes next: "Yes: …", or "(If supported …" under a question that names it.
const answerTo = (steps, index) => {
  const { text } = steps[index], yes = TREE_SAID.exec(text)?.[1], up = parentAt(steps, index), word = ifSaid(text);
  return yes ? fold(yes) : up >= 0 && word && outcomesIn(steps[up].text).includes(word) ? word : '';
};
const isHeading = (steps, index) => { const { deep, text } = steps[index]; return !deep && steps[index + 1]?.deep > 0 && !text.includes('?') && !NUMBERED.test(text) && !answerTo(steps, index + 1); };
// The line after this one: a branch that needs another answer is passed, with all that hangs from it. -1: the tree ends here.
const stepAfter = (steps, index) => {
  for (let at = index + 1; at < steps.length; at += 1) {
    if (answerTo(steps, at)) { const { deep } = steps[at]; while (steps[at + 1]?.deep > deep) at += 1; continue; }
    if (!isHeading(steps, at)) return at;
  }
  return -1;
};
const firstStep = (steps) => Math.max(0, steps.findIndex((line, index) => !isHeading(steps, index)));
// The answers a step takes, each with where it leads. An outcome the tree names without a branch of its own goes back, as the method says:
// contradicted to the hypothesis, inconclusive to the test.
const BACK = [[/contradict|reject|refut|motsag/, /\bhypoth?es/i], [/inconclusive|unclear|oklar/, /\(\s*test|^\s*(?:\d+[.)]\s*)?test\b/i]];
const answersAt = (steps, index) => {
  const kids = steps.map((line, at) => at).filter((at) => at > index && parentAt(steps, at) === index && answerTo(steps, at));
  const names = [...new Set([...outcomesIn(steps[index].text), ...kids.map((at) => answerTo(steps, at))])];
  if (!kids.length && !names.length) return [];
  return names.map((name) => {
    const kid = kids.find((at) => answerTo(steps, at) === name), rule = BACK.find(([said]) => said.test(name))?.[1], back = rule ? steps.findLastIndex((line, at) => at < index && rule.test(line.text)) : -1;
    return { name: name[0].toUpperCase() + name.slice(1), word: name, to: kid ?? (back >= 0 ? back : stepAfter(steps, index)) };
  });
};
// The one answer your words name; "not supported" is not "supported".
const answerIn = (text, answers) => {
  const words = wordsIn(text), said = answers.filter(({ word }) => words.some((one, at) => one === word && !/^(not|inte|isn't|isn’t|never)$/.test(words[at - 1] || '')));
  return said.length === 1 ? said[0] : null;
};

/* ---------- drawn ---------- */
const stepIndex = (steps, line) => { const at = steps.findIndex((one) => one.at === line.step); return at < 0 ? firstStep(steps) : at; };
const decisionHtml = (note, line, steps) => {
  const open = view.decide?.note === note.id && view.decide.line === line.at, act = (what, words, more = '') => `<button class="textBtn" data-decide="${what}" data-id="${note.id}" data-at="${line.at}"${more}>${words}</button>`;
  let acts = '';
  if (open) {
    const at = line.step ? stepIndex(steps, line) : -1, answers = at < 0 ? [] : answersAt(steps, at);
    acts = `<div class="decisionActs">${at < 0 ? act('again', 'Start again') : answers.length ? answers.map((one, index) => act('answer', esc(one.name), ` data-way="${index}"`)).join('') : act('next', stepAfter(steps, at) < 0 ? 'Decided' : 'Next step')}${act('remove', 'Remove')}</div>`;
  }
  return `<div class="decision${open ? ' open' : ''}" data-decision="${line.at}"><button class="decisionName" data-decide="pick" data-id="${note.id}" data-at="${line.at}" aria-expanded="${open}">${esc(line.text)}</button>${acts}</div>`;
};
// The lines under a note, the same in every list. A tree that asks something also holds your decisions, each under the step it stands at.
const linesHtml = (note, words = [], lines = note.lines || []) => {
  if (!decidesOn(note)) return lines.map((line) => lineHtml(line, words, note.id, note.lines)).join('');
  const steps = treeSteps(note), mine = decisionsOf(note), rest = note.lines.filter((line) => !steps.includes(line) && !mine.includes(line)), done = mine.filter((line) => !line.step);
  const picked = view.decide?.note === note.id && mine.find((line) => line.at === view.decide.line), said = (line) => { const last = (picked?.trail || []).findLast(([step]) => step === line.at)?.[1]; return last ? `<p class="stepSaid">${esc(last)}</p>` : ''; }; /* the open one's answers stand under their own questions */
  const here = (index) => mine.filter((line) => line.step && stepIndex(steps, line) === index).map((line) => decisionHtml(note, line, steps)).join('');
  return `<div class="decideNew"><button class="textBtn" data-decide="new" data-id="${note.id}">New decision</button></div>${steps.map((line, index) => lineHtml(line, words, note.id, steps, isHeading(steps, index) ? '' : ` data-step="${line.at}"`, said(line) + here(index))).join('')}${mine.length ? `<div class="decideEnd" data-step="0"><p>Decided</p>${done.map((line) => decisionHtml(note, line, steps)).join('')}</div>` : ''}${rest.map((line) => lineHtml(line, words, note.id, rest)).join('')}`;
};
const decideShow = () => { if (view.brain) syncBrainList(); redraw(); brainHint(); };
const decisionBox = (at) => document.querySelector(`[data-decision="${at}"]`);
/* how far down the list can be seen: to the box where the box lies over it, on the computer to its own end */
const listEnd = (room, box) => { const dock = document.querySelector('.dock')?.getBoundingClientRect(); return Math.min(room.bottom, innerHeight, dock && dock.left < box.right && dock.right > box.left ? dock.top : innerHeight); };
// Always in sight, with its question above it: the list goes along.
const decideSeen = (box, now = box.getBoundingClientRect()) => {
  const list = scrollerOf(box) || document.scrollingElement, room = list.getBoundingClientRect(), top = Math.max(0, room.top) + 90, under = now.bottom + 16 - listEnd(room, now), go = now.top < top ? now.top - top : under > 0 ? Math.min(under, now.top - top) : 0;
  if (go) list.scrollBy({ top: go, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
};
// What changes its place glides there from where it was.
const decideGlide = (at, change) => {
  const was = decisionBox(at)?.getBoundingClientRect();
  change(); saveNotes(); decideShow();
  const box = decisionBox(at), now = box?.getBoundingClientRect();
  if (!box) return;
  decideSeen(box, now);
  if (reducedMotion.matches) return;
  if (was) box.animate([{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)` }, { transform: 'none' }], { duration: 420, easing: GLIDE }); else growIn(box);
};

/* ---------- from the box ---------- */
const decideHint = () => { const { note: id, line: at } = deciding(), note = notes.find((one) => one.id === id), line = note?.lines?.find((one) => one.at === at); if (!line) return 'Type a decision'; const steps = treeSteps(note); return line.step ? steps[stepIndex(steps, line)].text.replace(NUMBERED, '') : ''; };
const decideChip = () => { const { note: id, line: at } = deciding(), line = notes.find((one) => one.id === id)?.lines?.find((one) => one.at === at); return [line ? 'Deciding' : 'New decision', line?.text || '', 'note-stop', 'Stop']; };
const decidePick = (note, at) => { view.decide = { note: note.id, line: at }; view.noteAdd = note.id; view.noteAddAuto = Boolean(at); /* a set typed here still goes to your log */ view.meeting = null; };
const wayOn = (steps, line, to) => { line.step = to < 0 ? 0 : steps[to].at; if (to < 0) { view.noteAdd = null; view.noteAddAuto = false; } }; /* decided: the box asks nothing more */
// What you typed or said: a new decision, or the answer to the step it stands at. True when it was taken.
const decideTake = (raw) => {
  const { note: id, line: at } = deciding() || {}, note = notes.find((one) => one.id === id), text = note && tidyNote(raw);
  if (!text || !decidesOn(note)) return false;
  const steps = treeSteps(note), line = note.lines.find((one) => one.at === at);
  if (!line) { const made = { at: Date.now(), text, step: steps[firstStep(steps)].at }; decideGlide(made.at, () => { note.lines.push(made); decidePick(note, made.at); }); return true; }
  decideGlide(at, () => {
    (line.trail ||= []).push([line.step, text]);
    if (!line.step) return;
    const from = stepIndex(steps, line), answers = answersAt(steps, from), said = answerIn(text, answers);
    if (said || !answers.length) wayOn(steps, line, said ? said.to : stepAfter(steps, from)); /* an answer that names no branch is kept, and the branches wait for a tap */
  });
  return true;
};

/* ---------- taps ---------- */
let decideDrag = null, decideDropped = -1000;
document.addEventListener('click', (event) => {
  const hit = event.target.closest?.('[data-decide]');
  if (!hit) return;
  event.preventDefault(); event.stopImmediatePropagation();
  if (performance.now() - decideDropped < 400) return;
  const note = notes.find((one) => one.id === hit.dataset.id), at = Number(hit.dataset.at), line = note?.lines?.find((one) => one.at === at), { decide } = hit.dataset;
  if (!note) return;
  const box = writingIn(); if (box) { if (box.matches('.bnText')) leaveNote(); box.blur(); }
  if (decide === 'new') { view.draft = ''; decidePick(note, 0); decideShow(); if (!view.brain) { openChat(); view.sheetH = SHEET_PEEK; view.focusDraft = true; render(); view.focusDraft = false; } document.getElementById('draft')?.focus({ preventScroll: true }); return; }
  if (!line) return;
  const steps = treeSteps(note), from = stepIndex(steps, line);
  if (decide === 'pick') { if (view.decide?.line === at) decideOff(); else { decidePick(note, at); if (!line.step) { view.noteAdd = null; view.noteAddAuto = false; } } decideShow(); const open = view.decide && decisionBox(at); if (open) decideSeen(open); return; }
  if (decide === 'remove') {
    const was = { lines: note.lines, edited: note.edited };
    decideOff(); note.lines = note.lines.filter((one) => one !== line); saveNotes();
    view.treeWas = { id: note.id, was }; view.toast = { kind: 'rep', title: 'Decision removed', undo: true, treeBack: true }; clearTimeout(view.toastTimer); view.toastTimer = setTimeout(() => clearToast(), 6000);
    decideShow(); return;
  }
  decideGlide(at, () => {
    if (decide === 'again') { line.step = steps[firstStep(steps)].at; delete line.trail; decidePick(note, at); return; }
    const way = decide === 'answer' ? answersAt(steps, from)[Number(hit.dataset.way)] : null;
    if (way) (line.trail ||= []).push([line.step, way.name]);
    wayOn(steps, line, way ? way.to : stepAfter(steps, from));
  });
}, true);
window.addEventListener('hashchange', decideOff);

/* ---------- dragging ---------- */
// It follows the finger from the first moment and lands on the line under it, which is lit; nothing else moves until you let go.
const dragPlace = () => {
  const drag = decideDrag, { x, y, box, from, scroller } = drag;
  box.style.transform = `translate(${x - from.x}px, ${y - from.y + (scroller?.scrollTop || 0) - from.top}px)`;
  let best = null, near = Infinity;
  for (const row of drag.rows) { const { top, bottom } = row.getBoundingClientRect(), far = y < top ? top - y : y > bottom ? y - bottom : 0; if (far < near) { near = far; best = row; } }
  if (best !== drag.over) { drag.over?.classList.remove('dropHere'); best?.classList.add('dropHere'); if (drag.over) buzz(4); drag.over = best; }
};
const dragEdge = () => { /* near the top or bottom the list goes on under it */
  const drag = decideDrag;
  if (!drag?.on) return;
  const room = drag.scroller?.getBoundingClientRect();
  if (room) { const top = Math.max(0, room.top) + 56, bottom = listEnd(room, drag.box.getBoundingClientRect()) - 56, step = drag.y < top ? -Math.min(12, (top - drag.y) / 5) : drag.y > bottom ? Math.min(12, (drag.y - bottom) / 5) : 0; if (step) { drag.scroller.scrollTop += step; dragPlace(); } }
  drag.frame = requestAnimationFrame(dragEdge);
};
const dragEnd = (keep) => {
  const drag = decideDrag; decideDrag = null;
  if (!drag?.on) return;
  cancelAnimationFrame(drag.frame); decideDropped = performance.now(); drag.over?.classList.remove('dropHere');
  const note = notes.find((one) => one.id === drag.note), line = note?.lines?.find((one) => one.at === drag.at), to = Number(drag.over?.dataset.step);
  if (keep && line && drag.box.isConnected && to !== line.step) { decideGlide(drag.at, () => { line.step = to; }); return; } /* it is measured where you let go, still lifted */
  const { transform } = drag.box.style; drag.box.style.transform = ''; drag.box.classList.remove('lifted');
  if (!reducedMotion.matches) drag.box.animate([{ transform }, { transform: 'none' }], { duration: 260, easing: GLIDE });
};
document.addEventListener('pointerdown', (event) => {
  const name = event.target.closest?.('.decisionName');
  if (!name || event.button || decideDrag) return;
  partSwipe = null; /* the page under it stays */
  const box = name.closest('.decision'), scroller = scrollerOf(box) || document.scrollingElement, at = uiPoint(event);
  decideDrag = { id: event.pointerId, box, name, scroller, note: name.dataset.id, at: Number(name.dataset.at), from: { ...at, top: scroller?.scrollTop || 0 }, ...at, on: false, over: null };
});
document.addEventListener('pointermove', (event) => {
  const drag = decideDrag;
  if (!drag || event.pointerId !== drag.id) return;
  Object.assign(drag, uiPoint(event));
  if (!drag.on) {
    if (Math.hypot(drag.x - drag.from.x, drag.y - drag.from.y) < 6) return;
    if (!drag.box.isConnected) { decideDrag = null; return; }
    drag.on = true; drag.rows = [...drag.box.closest('.noteLines, .bnLines').querySelectorAll('[data-step]')];
    drag.name.setPointerCapture?.(drag.id); drag.box.classList.add('lifted'); buzz(8); drag.frame = requestAnimationFrame(dragEdge);
  }
  dragPlace();
}, { passive: true });
document.addEventListener('pointerup', (event) => { if (event.pointerId === decideDrag?.id) dragEnd(true); });
document.addEventListener('pointercancel', (event) => { if (event.pointerId === decideDrag?.id) dragEnd(false); });

/* ---------- the tree Marcus asked for ---------- */
// "Just build a tree and put it in … Show me the tree only" (27 Dec). A note that is already a numbered list becomes the tree on the device,
// word for word: a heading is a trunk, its numbers hang from it, "(If …" hangs from the question that names it. Its picture leaves the note
// (the file goes a week later, as any picture taken out of a note). Once: note.decide says it is done. If the note is gone it comes back out
// of the letter it came in (25-travels.js), so nothing of it stands in this public repo.
const TREE_OWN = /^decision[- ]making tree\b/i, TREE_ID = 'decision-tree';
const treeDeepen = (lines) => {
  let names = [], was = 0;
  lines.forEach((line, index) => {
    const numbered = NUMBERED.test(line.text), heads = !numbered && /^1[.)]\s/.test(lines[index + 1]?.text || '');
    line.deep = heads ? 0 : names.includes(ifSaid(line.text)) ? 2 : numbered ? 1 : Math.max(1, was);
    const found = outcomesIn(line.text); if (found.length) names = found; if (heads) names = [];
    was = line.deep;
  });
};
const treeOwn = (note) => {
  if (!treeOf(note)) treeDeepen(note.lines);
  if (note.files) { note.picWas = note.files; delete note.files; }
  note.decide = 1; saveNotes();
};
let treeAsked = false;
const treeFromLetter = async () => {
  treeAsked = true;
  const key = NOTES_KEY();
  let sent = []; try { sent = (await (await fetch('/api/letter', { headers: { 'x-exodia-key': syncState.profile } })).json()).letters || []; } catch { treeAsked = false; return; }
  for (const { text = '', lines = {} } of sent) {
    const rows = text.replace(LIST_SAID, '').split('\n').map((row) => row.replace(/^\s*[-•–]\s+/, '').trim()).filter(Boolean), at = rows.findIndex((row) => TREE_OWN.test(row.replace(/^finds:\s*/i, ''))), under = lines[at + 1];
    if (at < 0 || !under?.length || key !== NOTES_KEY() || notes.some((note) => TREE_OWN.test(note.text)) || noteKnown(TREE_ID)) continue;
    const now = Date.now(), note = wholeNote({ id: TREE_ID, at: now, text: rows[at].replace(/^finds:\s*/i, ''), place: 'finds', moved: true, lines: under.map((line, index) => ({ at: now + index + 1, text: line })) });
    notes.unshift(note); treeOwn(note); return;
  }
};
const treeStart = performance.now();
const treeReady = () => {
  if (!view.isAdmin || !notesOn() || view.sandbox || view.brain || veilBusy || view.draft || editing()) return false;
  openNotes();
  const note = notes.find((one) => !one.locked && TREE_OWN.test(one.text));
  if (note) { if (!note.decide && note.lines?.length > 4) treeOwn(note); return Boolean(note.decide); }
  if (!treeAsked && noteSyncOn() && noteSyncRead().met && !noteWaiting && !noteKnown(TREE_ID) && performance.now() - treeStart > 12000 && navigator.onLine) treeFromLetter(); /* only when your notes have come in and it isn't among them */
  return false;
};
/* never beside a tap, and only in the first minutes: then it waits for the next opening */
const treeTimer = setInterval(() => { if (Date.now() - lastUserAt < 1500) return; if (treeReady() || performance.now() - treeStart > 180000) clearInterval(treeTimer); }, 1000);

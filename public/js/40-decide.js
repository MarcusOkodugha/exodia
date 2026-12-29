'use strict';
// A decision tree you use (Marcus, 27 Dec: "Have it interactive, so when I have a decision to make, I type in what it is, and then we can drag
// it to different states, or it moves to different states automatically"). The tree is the note's own branches (36-tree.js); any tree that asks
// something takes decisions. A decision is one more line of the note, so it is saved, found and on your other devices like the rest:
//   { at, text, step, trail }   step: the `at` of the line it stands at, 0 when it is decided. trail: [[step, what you answered], …]
// It moves by itself when you answer the step it stands at: on to the next line, or along the branch your answer names. Dragging puts it anywhere.
// Which way it goes is read out of the tree's own words on the phone, never by an AI.
//
// Not every decision fits that tree (Marcus, 28 Dec: "It doesn't fit on everything … it should be able to auto-pivot to a more generic version",
// "keep it simple", "I don't have to write as much"). Typed into Marcus's own tree, only a decision about growing a number takes the tree's questions; any other
// gets a few simple ones of its own (line.own), one at a time under it, with answers to tap. See "simple questions" below.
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
  const names = [...new Set([...(steps[index].ways || []), ...outcomesIn(steps[index].text), ...kids.map((at) => answerTo(steps, at))])];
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

/* ---------- simple questions ---------- */
// Two methods known to work, in as few taps as they allow. Jeff Bezos: can you undo it? Then about 70% sure is enough and you go; if not, take your
// time. Taking your time is WRAP, from Chip and Dan Heath's book Decisive: more options than yes or no, try it small, what you would tell your
// best friend, what could go wrong. The way through is fixed here; the AI at Cloudflare (/api/note-decide) only fills in: answers to
// tap, and whether it can be undone, which is marked as Exodia's and changed with a tap. Without it the plain answers in OWN_PICKS stand there.
//   line.own: 'do' (yes or no), 'pick' (one of several) or 'buy'      line.fit: { want, try, else, wrong, options: [words to tap], undo: 'yes' | 'no' }
// A step here has a small number; the tree's steps are times, so line.trail can hold both. A third value in it, 1, says Exodia answered.
const OWN_PICKS = { want: ['Money', 'Time', 'Learn something', 'Less stress'], try: ['An hour of it', 'One week', 'A small part first'], else: ['Do nothing', 'Something smaller', 'Ask someone who did it'], wrong: ['It costs too much', 'It takes too long', 'I stop caring'], friend: ['Do it', 'Leave it'], spare: ['Borrow one', 'Find it used', 'Use what I have'] };
const ownSteps = ({ own, fit = {}, step }) => {
  const pick = own === 'pick', buy = own === 'buy', ends = buy ? 'Do you buy it?' : pick ? 'Which one?' : 'Do you do it?', end = pick ? { picks: 'options' } : { ways: ['yes', 'no'] };
  return [
    { at: 1, deep: 0, text: 'What do you want most out of it?', picks: 'want' },
    ...(pick && (step === 9 || !(fit.options?.length > 1)) ? [{ at: 9, deep: 0, text: 'Which ones do you choose between?' }] : []),
    { at: 2, deep: 0, text: buy ? 'Can you send it back or sell it on?' : 'Can you undo it if it turns out wrong?', ways: ['yes', 'no'] },
    ...(own === 'do' ? [{ at: 3, deep: 1, text: 'Yes: What is the smallest way to try it?', picks: 'try' }] : []),
    { at: 4, deep: own === 'do' ? 2 : 1, text: `${own === 'do' ? '' : 'Yes: '}You can undo it, so about 70% sure is enough. ${ends}`, ...end, last: true },
    { at: 5, deep: 1, text: buy ? 'No: What else would do the job?' : 'No: What else could you do?', picks: buy ? 'spare' : 'else' },
    { at: 6, deep: 2, text: pick ? 'Which one would you tell your best friend to take?' : 'What would you tell your best friend to do?', picks: pick ? 'options' : 'friend' },
    { at: 7, deep: 2, text: 'What could make it go wrong?', picks: 'wrong' },
    { at: 8, deep: 2, text: `You can’t undo it, so take your time. ${ends}`, ...end, last: true }
  ];
};
const stepsOf = (note, line) => (line?.own ? ownSteps(line) : treeSteps(note));
const ownSaid = (line) => (line.trail || []).filter(([step]) => step < 100);
const someOf = (words, list) => words.some((word) => list.has(word));
const GROW_WHAT = new Set('sales revenue conversion conversions customers customer clients client leads churn retention profit margin margins traffic signups subscribers followers bookings growth funnel throughput omsättning försäljning försäljningen kunder leads vinst vinsten marginal marginalen trafik tillväxt följare bokningar'.split(' '));
const GROW_HOW = new Set('grow increase improve raise boost scale double more higher lower stuck reduce öka förbättra höja sänka dubbla fler mer växa'.split(' '));
const PICK_FIRST = new Set('what which where who when how vad vilken vilket vilka var vart vem när hur'.split(' ')), BUY = new Set('buy buying order purchase köpa köp beställa'.split(' '));
const ORS = /\s*(?:[,;\n]|\s(?:or|eller)\s)\s*/i;
/* "train or plane": what stands between the words, when each is short enough to tap */
const choicesIn = (text) => {
  const plain = text.replace(/^.*?:\s*/, '').replace(/[?.!]+\s*$/, '').replace(/^\s*(?:should|shall|do|will|could|can|ska|bör|skall)\s+(?:i|we|jag|vi)\s+/i, '');
  const found = [...new Set(plain.split(ORS).map((one) => one.replace(/^(?:or|eller)\s+/i, '').trim()).filter(Boolean))];
  return found.length > 1 && found.length < 7 && found.every((one) => one.length < 40) ? found.map((one) => one[0].toUpperCase() + one.slice(1)) : [];
};
const orNot = /[\s,](?:or|eller)\s+(?:not|no|inte|ej|nej)\b/i;
// Which questions fit, from the words alone, so it is there at once. '' for the tree's own.
const ownKind = (text, always = false) => {
  const words = wordsIn(text);
  if (!always && someOf(words, GROW_WHAT) && someOf(words, GROW_HOW)) return '';
  if (/\s(?:or|eller)\s/i.test(text) && !orNot.test(text)) return 'pick';
  return PICK_FIRST.has(words[0]) ? 'pick' : someOf(words, BUY) ? 'buy' : 'do';
};
const ownStart = (line) => { line.own = ownKind(line.text, true); const options = line.own === 'pick' && /\s(?:or|eller)\s/i.test(line.text) ? choicesIn(line.text) : []; if (options.length) line.fit = { ...line.fit, options }; line.step = 1; };
// Back to a question you had: what came after it is asked again.
const ownBack = (line, to) => { const from = (line.trail || []).findIndex(([step]) => step === to); if (from >= 0) line.trail = line.trail.filter(([step], index) => step > 100 || index < from); line.step = to; };
const NOT_KNOWN = /^(?:\?+|(?:i )?(?:don['’]?t|do not) know|no idea|not sure|idk|vet (?:ej|inte)|ingen aning)[.!?]*$/i;
const yesNo = (text) => text.replace(/^(?:ja|japp|jo|yeah|yep|yup|sure)(?![\p{L}])/iu, 'yes').replace(/^(?:nej|nä|nope|nah)(?![\p{L}])/iu, 'no');
const ownAsking = new Set();
/* what to tap: null while Exodia is still reading, then its place stands empty and nothing moves when they come */
const picksAt = (line, { at, picks }) => (!picks ? [] : line.fit?.[picks]?.length ? line.fit[picks] : at === 1 && ownAsking.has(line.at) ? null : OWN_PICKS[picks] || []);
const ownAsk = async (id, at) => {
  const from = NOTES_KEY(), here = () => { const note = from === NOTES_KEY() && notes.find((one) => one.id === id && !one.locked), line = note && note.lines?.find((one) => one.at === at && one.own); return line || null; }, line = here();
  if (!line || line.fit?.undo || ownAsking.has(at) || !noteSyncOn() || !navigator.onLine) return;
  ownAsking.add(at);
  const shown = () => { if (!ownAsking.delete(at)) return; const now = here(); if (now?.step === 1 && deciding()?.line === at) decideShow(); }, late = setTimeout(shown, 4000);
  let found = null;
  try { const response = await timedFetch('/api/note-decide', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ text: line.text, said: (line.trail || []).filter(([step]) => step > 100).map(([, words]) => words).join('. ').slice(0, 600) }) }, 12000); if (response?.ok) found = await response.json(); } catch { /* the plain answers stand there */ }
  for (let i = 0; i < 20 && ownAsking.has(at) && Date.now() - lastUserAt < 400; i += 1) await new Promise((done) => setTimeout(done, 100)); /* never under a finger */
  clearTimeout(late);
  const now = here();
  if (now?.step && found) {
    const { kind, ...fit } = found, seen = now.step === 1 && ownAsking.has(at) ? '' : ownSteps(now).find((step) => step.at === now.step)?.picks; /* what you are looking at stays as it is */
    if (now.step === 1 && now.own !== 'pick' && ['do', 'pick', 'buy'].includes(kind) && (kind !== 'pick' || fit.options?.length > 1)) now.own = kind;
    for (const [key, value] of Object.entries(fit)) if (key !== seen && value?.length && !(key === 'options' && (now.fit?.options || now.step !== 1))) (now.fit ||= {})[key] = value;
    saveNotes();
  }
  shown();
};

/* ---------- drawn ---------- */
const stepIndex = (steps, line) => { const at = steps.findIndex((one) => one.at === line.step); return at < 0 ? firstStep(steps) : at; };
const decisionHtml = (note, line, steps) => {
  const open = view.decide?.note === note.id && view.decide.line === line.at, act = (what, words, more = '') => `<button class="textBtn" data-decide="${what}" data-id="${note.id}" data-at="${line.at}"${more}>${words}</button>`;
  let acts = '';
  if (open) {
    const at = line.step ? stepIndex(steps, line) : -1, answers = at < 0 ? [] : answersAt(steps, at);
    if (!line.own || at < 0) acts = `<div class="decisionActs">${at < 0 ? act('again', 'Start again') : answers.length ? answers.map((one, index) => act('answer', esc(one.name), ` data-way="${index}"`)).join('') : act('next', stepAfter(steps, at) < 0 ? 'Decided' : 'Next step')}${at >= 0 && note.decide ? act('simple', 'Simple questions') : ''}${act('remove', 'Remove')}</div>`;
  }
  if (line.own && !line.step) { const end = ownSaid(line).at(-1); if (end && !open) acts = `<p class="stepSaid">${esc(end[1])}</p>`; }
  return `<div class="decision${open ? ' open' : ''}" data-decision="${line.at}"><button class="decisionName" data-decide="pick" data-id="${note.id}" data-at="${line.at}" aria-expanded="${open}">${esc(line.text)}</button>${acts}</div>`;
};
// A decision with simple questions: its name, and while it is open the questions so far hang under it, the one it stands at last.
const ownHtml = (note, line) => {
  const card = decisionHtml(note, line, ownSteps(line));
  if (view.decide?.note !== note.id || view.decide.line !== line.at) return card;
  const steps = ownSteps(line), said = ownSaid(line), rows = steps.filter((step) => step.at === line.step || said.some(([at]) => at === step.at)).map((step) => ({ ...step, deep: 1 }));
  const act = (what, words, more = '') => `<button class="textBtn" data-decide="${what}" data-id="${note.id}" data-at="${line.at}"${more}>${words}</button>`, chip = (what, words, more) => `<button class="chip" data-decide="${what}" data-id="${note.id}" data-at="${line.at}"${more}><span class="chipFace">${esc(words)}</span></button>`;
  const under = (step) => {
    if (step.at !== line.step) { const [, words, made] = said.findLast(([at]) => at === step.at); return `<button class="stepSaid" data-decide="back" data-id="${note.id}" data-at="${line.at}" data-to="${step.at}" aria-label="${esc(words)}${made ? ', by Exodia' : ''}. Tap to change"><span${made ? ' class="made"' : ''}>${esc(words)}</span></button>`; }
    const at = steps.findIndex((one) => one.at === step.at), answers = answersAt(steps, at), picks = answers.length ? [] : picksAt(line, step);
    const chips = answers.length ? answers.map((one, index) => chip('answer', one.name, ` data-way="${index}"`)) : (picks || []).map((words) => chip('take', words, ` data-words="${esc(words)}"`));
    return `${chips.length || !picks ? `<div class="decidePicks">${chips.join('')}</div>` : ''}<div class="decisionActs">${step.ways || step.last ? '' : act('next', 'Skip')}${act('tree', 'Use the tree')}${act('remove', 'Remove')}</div>`;
  };
  return `${card}<div class="ownRows">${rows.map((step, index) => `<div class="noteLineRow branch ownRow${step.at === line.step ? ' now' : ''}" data-step="${step.at}" data-own="${line.at}" style="--deep:1">${treeRails(rows, index)}<p class="stepAsk">${esc(step.text.replace(/^(?:Yes|No): /, ''))}</p>${under(step)}</div>`).join('')}</div>`;
};
// The lines under a note, the same in every list. A tree that asks something also holds your decisions, each under the step it stands at.
const linesHtml = (note, words = [], lines = note.lines || []) => {
  if (!decidesOn(note)) return lines.map((line) => lineHtml(line, words, note.id, note.lines)).join('');
  const steps = treeSteps(note), mine = decisionsOf(note), rest = note.lines.filter((line) => !steps.includes(line) && !mine.includes(line)), done = mine.filter((line) => !line.step);
  const picked = view.decide?.note === note.id && mine.find((line) => line.at === view.decide.line), said = (line) => { const last = (picked?.trail || []).findLast(([step]) => step === line.at)?.[1]; return last ? `<p class="stepSaid">${esc(last)}</p>` : ''; }; /* the open one's answers stand under their own questions */
  const here = (index) => mine.filter((line) => line.step && !line.own && stepIndex(steps, line) === index).map((line) => decisionHtml(note, line, steps)).join('');
  return `<div class="decideNew"><button class="textBtn" data-decide="new" data-id="${note.id}">New decision</button></div>${mine.filter((line) => line.own && line.step).map((line) => ownHtml(note, line)).join('')}${steps.map((line, index) => lineHtml(line, words, note.id, steps, isHeading(steps, index) ? '' : ` data-step="${line.at}"`, said(line) + here(index))).join('')}${mine.length ? `<div class="decideEnd" data-step="0"><p>Decided</p>${done.map((line) => (line.own ? ownHtml(note, line) : decisionHtml(note, line, steps))).join('')}</div>` : ''}${rest.map((line) => lineHtml(line, words, note.id, rest)).join('')}`;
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
  const asks = document.querySelector(`.ownRow.now[data-own="${at}"]`), box = decisionBox(at), now = box?.getBoundingClientRect();
  if (!box) return;
  if (asks) { decideSeen(asks); if (!reducedMotion.matches) growIn(asks); return; } /* its name stays, the next question grows in under it */
  decideSeen(box, now);
  if (reducedMotion.matches) return;
  if (was) box.animate([{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)` }, { transform: 'none' }], { duration: 420, easing: GLIDE }); else growIn(box);
};

/* ---------- from the box ---------- */
const decideHint = () => { const { note: id, line: at } = deciding(), note = notes.find((one) => one.id === id), line = note?.lines?.find((one) => one.at === at); if (!line) return 'Type a decision'; const steps = stepsOf(note, line); return line.step ? steps[stepIndex(steps, line)].text.replace(line.own ? /^(?:Yes|No): / : NUMBERED, '') : ''; };
const decideChip = () => { const { note: id, line: at } = deciding(), line = notes.find((one) => one.id === id)?.lines?.find((one) => one.at === at); return [line ? 'Deciding' : 'New decision', line?.text || '', 'note-stop', 'Stop']; };
const decidePick = (note, at) => { view.decide = { note: note.id, line: at }; view.noteAdd = note.id; view.noteAddAuto = Boolean(at); /* a set typed here still goes to your log */ view.meeting = null; };
const wayOn = (steps, line, to) => {
  line.step = to < 0 ? 0 : steps[to].at;
  if (line.own && line.step === 2 && line.fit?.undo) { const now = ownSteps(line), at = now.findIndex((step) => step.at === 2), way = answersAt(now, at).find((one) => one.word === line.fit.undo); (line.trail ||= []).push([2, way.name, 1]); wayOn(now, line, way.to); return; } /* Exodia filled it in: a tap on it changes it */
  if (to < 0) { view.noteAdd = null; view.noteAddAuto = false; } /* decided: the box asks nothing more */
};
// What you typed or said: a new decision, or the answer to the step it stands at. True when it was taken.
const decideTake = (raw) => {
  const { note: id, line: at } = deciding() || {}, note = notes.find((one) => one.id === id), text = note && tidyNote(raw);
  if (!text || !decidesOn(note)) return false;
  const line = note.lines.find((one) => one.at === at), steps = stepsOf(note, line);
  if (!line) {
    const made = { at: Date.now(), text, step: steps[firstStep(steps)].at }, own = note.decide && ownKind(text);
    if (own) ownStart(made);
    decideGlide(made.at, () => { note.lines.push(made); decidePick(note, made.at); if (own) ownAsk(note.id, made.at); }); return true;
  }
  if (NOT_KNOWN.test(text) && line.step && (line.own || note.decide)) {
    if (!line.own) { decideGlide(at, () => { ownStart(line); ownAsk(note.id, at); }); return true; } /* the tree doesn't fit it: the simple ones */
    const from = stepIndex(steps, line), { ways, last } = steps[from];
    if (last) return true;
    decideGlide(at, () => { if (ways) (line.trail ||= []).push([line.step, 'No']); wayOn(steps, line, ways ? answersAt(steps, from).find((one) => one.word === 'no').to : stepAfter(steps, from)); }); /* you don't know if it can be undone: then take your time */
    return true;
  }
  decideGlide(at, () => {
    const from = stepIndex(steps, line), answers = line.step ? answersAt(steps, from) : [], said = answerIn(line.own ? yesNo(text) : text, answers);
    (line.trail ||= []).push([line.step, line.own && said && !/\s/.test(text) ? said.name : text]);
    if (!line.step) return;
    if (line.step === 9 && line.own) { const options = choicesIn(text); (line.fit ||= {}).options = options.length ? options : [text]; }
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
  const steps = stepsOf(note, line), from = stepIndex(steps, line);
  if (decide === 'take') { decideTake(hit.dataset.words); return; }
  if (decide === 'pick') { if (view.decide?.line === at) decideOff(); else { decidePick(note, at); if (!line.step) { view.noteAdd = null; view.noteAddAuto = false; } } decideShow(); const open = view.decide && decisionBox(at); if (open) decideSeen(open); return; }
  if (decide === 'remove') {
    const was = { lines: note.lines, edited: note.edited };
    decideOff(); note.lines = note.lines.filter((one) => one !== line); saveNotes();
    view.treeWas = { id: note.id, was }; view.toast = { kind: 'rep', title: 'Decision removed', undo: true, treeBack: true }; clearTimeout(view.toastTimer); view.toastTimer = setTimeout(() => clearToast(), 6000);
    decideShow(); return;
  }
  decideGlide(at, () => {
    if (decide === 'back') { ownBack(line, Number(hit.dataset.to)); decidePick(note, at); return; }
    if (decide === 'simple') { ownStart(line); decidePick(note, at); ownAsk(note.id, at); return; }
    if (decide === 'tree') { const tree = treeSteps(note); delete line.own; line.step = tree[firstStep(tree)].at; decidePick(note, at); return; }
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
  const note = notes.find((one) => one.id === drag.note), line = note?.lines?.find((one) => one.at === drag.at), to = Number(drag.over?.dataset.step), own = Boolean(drag.over?.dataset.own);
  if (keep && line && drag.box.isConnected && to !== line.step) { decideGlide(drag.at, () => { if (own) ownBack(line, to); else { if (to) delete line.own; line.step = to; } }); return; } /* it is measured where you let go, still lifted */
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
    drag.on = true; drag.rows = [...drag.box.closest('.noteLines, .bnLines').querySelectorAll('[data-step]')].filter((row) => !row.dataset.own || Number(row.dataset.own) === drag.at);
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
  if (!treeAsked && noteTravels() && noteSyncRead().met && !noteWaiting && !noteKnown(TREE_ID) && performance.now() - treeStart > 12000 && navigator.onLine) treeFromLetter(); /* only when your notes have come in and it isn't among them */
  return false;
};
/* never beside a tap, and only in the first minutes: then it waits for the next opening */
const treeTimer = setInterval(() => { if (Date.now() - lastUserAt < 1500) return; if (treeReady() || performance.now() - treeStart > 180000) clearInterval(treeTimer); }, 1000);

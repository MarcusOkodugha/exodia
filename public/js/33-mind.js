'use strict';
// Your notes live in one place, the brain (Marcus, 26 Dec: the Notes page is gone, "it is supposed to be inside the brain view and be
// easy to use"). What that page could do and the brain could not is here, with the brain's own list, dots, lines and gestures: every
// note newest first, finding one, everything about a person, place or topic, the notes growing day by day, what is done. Never build a
// page or a map of its own for notes again.
//
// view.brain.find: { query, tag }: only those notes are in the list and lit in the brain. view.brain.all: every note, on the computer.

Object.assign(view, { notePick: null, placeOpen: false, heardSoFar: '' });

/* ---------- the way in, from anywhere ---------- */
let mindSoon = 0;
const mindGo = (into = { sel: null, note: null }) => {
  clearTimeout(mindSoon);
  if (veilBusy) { mindSoon = setTimeout(() => mindGo(into), 40); return; } /* the dark is still on its way: the tap waits for it */
  if (!brainOn() || body3dState === 'failed') { mindMissed(into); return; }
  document.activeElement?.blur?.();
  if (earth) { if (view.brain) brainGo(into); else brainLeft = into; doorGo('brain'); return; } /* from the map: in the same dark */
  if (view.brain) { brainGo(into); return; }
  const drawn = view.composer || view.menu;
  view.composer = false; view.menu = false;
  if (drawn) render();
  brainOpen(into);
};
// The brain can't be drawn on this phone right now: the note is still one tap away, on its day in the calendar.
const mindMissed = ({ note: id }) => { const note = notes.find((one) => one.id === id); if (note) dayGo(noteOn(note).iso, note.id); else if (location.hash !== '#/') location.hash = '#/'; };
// from: the note it was tapped under.
const mindNote = (note, from = null) => { if (view.brain) brainTo(note, from); else mindGo({ sel: partOf(note.place), note: note.id, from }); };
const askNotes = (query, tag = '') => {
  view.lastFind = { query, key: findKey(query), at: Date.now() };
  Object.assign(view, { draft: '', noteForce: null, notePick: null, afterNote: null });
  const box = document.getElementById('draft'); if (box) { box.value = ''; fitDraft(box); }
  mindGo({ sel: null, note: null, find: { query, tag } });
  syncDock(); paintSlash();
};

/* ---------- what is in the list ---------- */
const hasTag = (note, tag) => (tag.startsWith('t-') ? note.topic === tag.slice(2) : note.tags?.some((one) => one.id === tag));
let foundWere = { key: '', list: [] };
const mindFound = () => {
  const { query, tag, live } = view.brain.find, key = `${query}|${tag}|${Boolean(live)}|${notesStamp}|${view.unlocked}|${brainNotes().length}`;
  if (foundWere.key !== key) foundWere = { key, list: tag ? byDay(brainNotes().filter((note) => hasTag(note, tag))) : view.brain.find.live ? findNotes(query, brainNotes()) : ((list) => (list.length ? list : findNotes(query, brainNotes())))(matchNotes(query, brainNotes())) };
  return foundWere.list;
};
// Newest, or one part with what is done at its end: a page at a time as you scroll, so the first ones are there at once. Nothing
// to unfold (Marcus, 26 Dec: minimum clicks).
const MIND_FIRST = 12, MIND_MORE = 12, MIND_AHEAD = 1800; /* px: a few at a time and well ahead, so the hardest flick never meets the end or a slow moment */
let mindShown = MIND_FIRST, mindWas = MIND_FIRST; /* and in the part you were in before */
const mindNewest = () => inProjects(byTouch(brainNotes().filter(listed)));
const mindList = () => (view.brain.find ? mindFound() : mindNewest());
const doneIn = (part) => brainNotes().filter((note) => note.place === BRAIN_PARTS[part].id && note.done && !doneHere.has(note.id));
const mindPart = (part) => { const list = [...(notesOn() && BRAIN_PARTS[part].id === 'work' ? projNotes() : notesIn(part)).filter((note) => !note.done || doneHere.has(note.id)), ...doneIn(part)]; return notesOn() && BRAIN_PARTS[part].id === 'training' ? trainingFirst(list) : list; };
const mindHere = () => (view.brain.sel === null ? mindList() : mindPart(view.brain.sel));
const mindSeen = () => { const list = mindHere(); mindShown = Math.max(mindShown, list.findIndex((note) => note.id === view.brain.note) + 1); return list.slice(0, mindShown); };
const mindKey = () => (view.brain?.find ? `find ${view.brain.find.query}` : view.brain?.all ? 'all' : view.brain?.sel ?? null);
const mindSaid = () => (growing ? growing.said : String((view.brain.find ? mindFound() : mindNewest()).length));
const mindTool = () => (view.brain.find ? `<button class="mindTool" data-mind="clear" aria-label="Back to all notes">${ICONS.close}</button>` : ''); /* watching them grow is the opening of the brief (37-brief.js; Marcus, 26 Dec: "maybe we don't have the play, and we have one thing called brief") */
// The computer has room for the parts under each other; this row stands above them.
const mindRow = () => {
  const { find, all } = view.brain, open = Boolean(find || all), list = open ? mindSeen() : [];
  return `<div class="muscleRow mindRow${open ? ' picked open' : peeked.has('mind') ? ' peek' : ''}" style="--rowc:var(--onRoom)" data-mind="${find ? 'clear' : 'all'}" role="button" tabindex="0" aria-expanded="${open}"><i class="muscleSwatch bnSwatch"></i><span class="mindName">${find ? esc(find.query) : 'Newest'}</span><span class="mindEnd">${open ? mindTool() : ''}<span class="num mindCount">${growing ? esc(growing.said) : mindList().length}</span>${ICONS.chevRight}</span></div>${open ? `<div class="b3dWhy on" data-block="mind"><div class="b3dWhyIn mindAll">${find ? '' : cutLine()}${partNotes('mind', list) || '<p class="bnQuiet">Nothing about that yet</p>'}</div></div>` : peeked.has('mind') ? peekBlock('mind', true) : ''}`;
};
const mindMore = () => {
  if (!view.brain || view.brain.body || brainLive || (desktopQuery.matches && mindKey() === null)) return;
  const list = mindHere();
  if (mindShown >= list.length) return;
  const lines = document.querySelectorAll('.brainList .bnNote:not(.peekList *)'), last = lines[lines.length - 1], box = last?.closest('.bnPage, .brainList');
  if (!last || last.getBoundingClientRect().top > box.getBoundingClientRect().bottom + MIND_AHEAD) return;
  const from = mindShown; mindShown += MIND_MORE;
  const shown = new Set([...lines].map((line) => line.dataset.line));
  const one = last.closest('.brainOne'), back = one && !view.brain.find && memoryCard() && view.memory?.note.id; /* it stands on top as a memory, not a second time further down */
  const rows = list.slice(from, mindShown).filter((note) => !shown.has(note.id) && note.id !== back), added = view.brain.sel !== null && BRAIN_PARTS[view.brain.sel].id === 'work' ? inGroups(rows, (note) => noteLine(note), brainNotes().find((note) => note.id === last.dataset.line), 'work') : rows.map((note) => noteLine(note)).join('');
  last.insertAdjacentHTML('afterend', added);
  if (one?.page) one.page = `${one.page.slice(0, -'</div>'.length)}${added}</div>`; /* as brainPage() would write it */
  if (frontAt) frontAt.push(...frontLines(box, [...box.querySelectorAll('.bnNote:not(.peekList *)')].slice(lines.length)));
};
let moreAsked = false;
const mindMoreSoon = () => { if (moreAsked) return; moreAsked = true; requestAnimationFrame(() => { moreAsked = false; mindMore(); }); };
document.addEventListener('scroll', ({ target }) => { if (target.classList?.contains('bnPage') || target.classList?.contains('brainList')) mindMoreSoon(); }, { capture: true, passive: true });

/* ---------- everything about someone, somewhere or something ---------- */
// Under an open note: Sara, Hornstull, Food, when more than one note is about it. A tap shows them all, in the list and in the brain.
const aboutLinks = (note) => {
  const about = [...(note.tags || []).map((tag) => [tag.id, tag.name]), ...(note.topic && TOPICS[note.topic] ? [[`t-${note.topic}`, TOPICS[note.topic][0]]] : [])];
  return about.map(([tag, name]) => { const many = brainNotes().filter((one) => hasTag(one, tag)).length; return many > 1 ? `<button class="bnLink bnLinkRow more about" data-mind="about" data-tag="${esc(tag)}" data-name="${esc(name)}"><span>${esc(name)}</span><em>${many} notes</em>${ICONS.chevRight}</button>` : ''; }).join('');
};

/* ---------- your notes grow, day by day ---------- */
const GROW_MS = 7000, GROW_STEP = 120, GROW_DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' });
let growing = null; /* { from, list, shown, at, said } */
const growSaid = () => { const said = mindSaid(); document.querySelectorAll('.brainOne nav .num, .mindRow .mindCount').forEach((line) => { line.textContent = said; }); const list = document.querySelector('.brainOne'); if (list) dotsMeasure(list); };
const mindGrowEnd = () => { if (!growing) return; cancelAnimationFrame(growing.frame); growing = null; if (view.brain) { beadsNow(); syncBrainList(); } };
const mindGrow = (long = GROW_MS) => {
  if (growing) { mindGrowEnd(); return; }
  const list = [...brainNotes()].sort((one, two) => one.at - two.at);
  if (list.length < 2) return;
  if (view.brain.sel !== null || view.brain.note) brainGo({ sel: null, note: null, all: view.brain.all });
  const run = growing = { from: performance.now(), list, shown: 0, at: -GROW_STEP, frame: 0, said: '' }, first = list[0].at, span = Date.now() - first, pairs = notePairs();
  const step = (now) => {
    if (growing !== run || !view.brain) return;
    const share = Math.min(1, (now - run.from) / long), day = first + span * share;
    let shown = run.shown; while (shown < list.length && list[shown].at <= day) shown += 1;
    if (share === 1) { mindGrowEnd(); return; }
    if (shown !== run.shown && now - run.at >= GROW_STEP) { run.shown = shown; run.at = now; body3d.brainNotes(list.slice(0, shown).map((note) => ({ id: note.id, section: partOf(note.place) })), pairs, list[shown - 1].id, true); }
    run.said = GROW_DAY.format(new Date(day)); growSaid();
    run.frame = requestAnimationFrame(step);
  };
  run.said = GROW_DAY.format(new Date(first)); syncBrainList();
  run.frame = requestAnimationFrame(step);
};

document.addEventListener('click', (event) => {
  const hit = view.brain && event.target.closest?.('[data-mind]');
  if (!hit) return;
  event.preventDefault(); event.stopImmediatePropagation();
  if (performance.now() - swipedAt < 60) return;
  const { mind, tag, name } = hit.dataset, { element } = writing || {};
  if (element) { leaveNote(); element.blur(); }
  if (mind === 'clear') brainGo({ sel: null, note: null });
  else if (mind === 'all') brainGo({ sel: null, note: null, all: !view.brain.all });
  else if (mind === 'about') brainGo({ sel: null, note: null, find: { query: name, tag } });
}, true);

/* ---------- where a note goes: suggested while you write or speak, yours to choose ---------- */
// One pill in the box, everywhere: it says where the note will land and follows your words. A tap shows every place; what you pick
// stays until the note is sent (Marcus, 26 Dec). view.notePick: the place you picked. view.placeOpen: the places are out.
const placeGoes = (text) => (boxDay(text) ? 'training' : placeFound(text));
/* the workout the words in the box will be added to, or null; its name stands on the pill instead of the place */
const boxDay = (text) => { const speaking = view.listening || Boolean(view.voiceBlob), said = speaking ? view.heardSoFar || '' : view.draft; return view.noteAdd || view.meeting ? null : dayTakes(text, placeFound(text), { asked: noteAsked(said), locked: stripped(said).locked, pick: view.notePick || '', forced: typeof view.brain?.sel === 'number' ? 'part' : '' }); };
const placeName = (text) => { const day = boxDay(text); return day ? (day.date === todayIso() ? workoutName(day.date) : dayLabel(day.date)) /* the whole name would push the buttons out */ : placeOf(placeFound(text)).name; };
const placeFound = (text) => {
  if (view.notePick) return view.notePick === 'day' ? 'training' : view.notePick;
  if (saysTodo(text)) return 'todo';
  if (placeNamed(text)) return 'work'; /* the project and group it names, as addNote has it */
  if (typeof view.brain?.sel === 'number') return BRAIN_PARTS[view.brain.sel].id;
  if (earthOn() && flightLine(text)) return 'finds';
  const { place } = sortNote(text);
  return PROJECT_SAID.test(text) ? projectPlace(place) : view.noteFiles?.some(isPic) && place === 'thoughts' ? 'memories' : place;
};
const placePill = (id, name, says) => `<button class="modelTag destTag${id === 'training' && name !== placeOf(id).name ? ' dayTag' : ''}" data-action="note-pick-open" aria-expanded="${Boolean(view.placeOpen)}" aria-label="${says}. Tap to choose where it goes">${id ? dot(id) : ''}<span>${name}</span>${ICONS.chev}</button>`;
const placePicks = () => {
  if (!view.placeOpen) return '';
  const speaking = view.listening || Boolean(view.voiceBlob), where = speaking ? (view.noteForce === 'training' ? null : 'note') : destination(), text = speaking ? view.heardSoFar || '' : stripped(view.draft).text;
  const day = noteSession(), now = where !== 'note' || (!speaking && noteMaybe()) ? 'training log' : boxDay(text) ? 'day' : text.length > 2 || view.notePick ? placeGoes(text) : '';
  return `<div class="placePicks${day ? ' withDay' : ''}" role="group" aria-label="Where it goes">${day ? `<button class="chip" data-action="note-pick" data-place="day" aria-pressed="${now === 'day'}"><span class="chipFace">${dot('training')}${workoutName(day.date)}</span></button><div class="placeMore">` : ''}${PLACES.map((place) => `<button class="chip" data-action="note-pick" data-place="${place.id}" aria-pressed="${now === place.id}"><span class="chipFace">${dot(place.id)}${place.name}</span></button>`).join('')}<button class="chip" data-action="note-pick" data-place="log" aria-pressed="${now === 'training log'}"><span class="chipFace">${dot('log')}Training log</span></button>${day ? '</div>' : ''}</div>`;
};
const placeForget = () => { view.notePick = null; view.placeOpen = false; };
document.addEventListener('input', (event) => { if (event.target.id === 'draft' && !event.target.value.trim() && (view.notePick || view.placeOpen)) placeForget(); }, true);

// While you speak, Whisper hears what you have said so far when you pause, so the pill can say where it is going before you
// are done. Only that: the words themselves come from the whole recording, as always. A few times a recording at most.
const HEAR_FIRST = 1800, HEAR_AGAIN = 5000, HEAR_MOST = 3;
let hearRun = null; /* { recorder, times, at } */
const hearSoFar = async () => {
  if (!recording || !notesOn() || !navigator.onLine || ['admin', 'feedback', 'friend', 'together'].includes(view.route)) return;
  const { recorder, chunks } = recording, now = Date.now();
  if (hearRun?.recorder !== recorder) hearRun = { recorder, times: 0, at: 0, busy: false };
  const run = hearRun;
  if (run.busy || run.times >= HEAR_MOST || now - (view.listeningAt || now) < HEAR_FIRST || now - run.at < HEAR_AGAIN) return;
  Object.assign(run, { busy: true, at: now, times: run.times + 1 });
  try {
    await new Promise((done) => { recorder.addEventListener('dataavailable', () => setTimeout(done, 0), { once: true }); recorder.requestData(); setTimeout(done, 600); });
    const audio = await wavBase64(new Blob(chunks, { type: recorder.mimeType }));
    const response = await timedFetch('/api/transcribe', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ audio, notes: true, names: voiceNames() }) }, 8000);
    const { text = '' } = response.ok ? await response.json() : {};
    if (recording?.recorder !== recorder || !text.trim()) return;
    view.heardSoFar = text.trim(); syncDock(); paintSlash(); if (view.brain) brainDraft();
  } catch { /* no suggestion this time; the recording is not touched */ } finally { run.busy = false; }
};

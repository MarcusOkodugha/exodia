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
const mindList = () => (view.brain.find ? mindFound() : everyOn() && !desktopQuery.matches ? everyList() : mindNewest());
const doneIn = (part) => brainNotes().filter((note) => note.place === BRAIN_PARTS[part].id && note.done && !doneHere.has(note.id));
const mindPart = (part) => { const list = [...(notesOn() && BRAIN_PARTS[part].id === 'work' ? projNotes() : notesIn(part)).filter((note) => !note.done || doneHere.has(note.id)), ...doneIn(part)]; return notesOn() && BRAIN_PARTS[part].id === 'training' ? trainingFirst(list) : list; };
/* ---------- every category open at once (Marcus, 2 Jan: "button close to category section where you can expand everything so you can start
   viewing, overview, editing and actually using the notes") ---------- */
// Nothing of its own: on the computer every row of the list stands open as a row the mouse unfolded, whole (30-hover.js), on the phone Newest's page
// goes through the categories one after another. It stays as you left it. everyShut: what you folded away meanwhile, a part or a group in Projects.
const everyShut = new Set(), EVERY_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="up" d="M7 9l5-5 5 5"/><path class="down" d="M7 15l5 5 5-5"/></svg>';
const EVERY_AT = () => ({ top: 0, shown: Infinity, whole: true });
const everyOn = () => Boolean(view.brain && (view.mindEvery ??= Boolean(kept('exodia.mindEvery'))) && !view.brain.body && !view.brain.find && !brief);
const everyHas = (index) => typeof index === 'number' && everyOn() && !everyShut.has(index) && mindPart(index).length > 0;
const everyKeep = () => { if (!desktopQuery.matches || !everyOn()) return; for (const index of BRAIN_PARTS.keys()) { if (everyHas(index) && view.brain.sel !== index) { peeked.add(index); peekAt.set(index, EVERY_AT()); } } mindShown = Infinity; };
const everyList = () => [...BRAIN_PARTS.keys()].flatMap((index) => mindPart(index));
const everyRows = (list, before = null) => {
  let out = '', from = 0;
  while (from < list.length) {
    const { place } = list[from], part = partOf(place), same = before?.place === place; let to = from; while (to < list.length && list[to].place === place) to += 1;
    if (!same) out += `<p class="everyHead" style="--rowc:var(${BRAIN_PARTS[part].color})"><i></i>${BRAIN_PARTS[part].name}</p>`;
    out += inGroups(list.slice(from, to), (note) => noteLine(note), same ? before : null, place); before = list[to - 1]; from = to;
  }
  return out;
};
const everyTool = (here = true) => { const on = here && everyOn(); return notesOn() && brainNotes().length > 1 ? `<button class="mindTool everyTool" data-mind="every" aria-pressed="${on}" aria-label="${on ? 'Close all notes' : 'Open all notes'}">${EVERY_ICON}<span>${on ? 'Close all' : 'Open all'}</span></button>` : ''; }; /* here: false in one part on the phone, where a tap goes to all of them */
const everyEdge = (side) => side.classList.toggle('up', side.scrollTop > 1); /* scrolled: the words go out softly under it */
document.addEventListener('scroll', ({ target }) => { if (desktopQuery.matches && target.classList?.contains('brainList')) everyEdge(target); }, { capture: true, passive: true });
/* on the computer it stands over the list, level with the cross, so it stays in reach however far you have scrolled */
const everyDraw = () => {
  const html = desktopQuery.matches && view.body3dOpen && view.brain && !view.brain.body && !view.brain.find ? everyTool() : '', had = document.querySelector('body > .everyTool');
  if (had?.outerHTML === html) return;
  if (!html) { had?.remove(); return; }
  if (had) had.outerHTML = html; else document.body.insertAdjacentHTML('beforeend', html);
};
const everySet = (on) => {
  view.mindEvery = on; keep('exodia.mindEvery', on ? '1' : ''); everyShut.clear();
  if (!desktopQuery.matches) { brainGo({ sel: null, note: null }); mindShown = MIND_FIRST; syncBrainList(); if (inside) insideHome(); const page = document.querySelector('.brainOne .bnPage'), grab = document.querySelector('.brainOne .grabber'); if (page) page.scrollTop = 0; if (grab) { const it = grabOf(grab); it.set(on ? it.most : it.usual, true); grabSave(); } return; }
  if (on) { for (const index of BRAIN_PARTS.keys()) if (everyHas(index)) peekOpen(index); everyDraw(); return; }
  for (const index of peeked) peekAt.set(index, EVERY_AT()); /* they fold from the height they have */
  brainGo({ sel: null, note: null }); peekShut(); const side = document.querySelector('.b3dList.brainList'); if (side) side.scrollTop = 0;
};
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
  const rows = list.slice(from, mindShown).filter((note) => !shown.has(note.id) && note.id !== back), added = one && view.brain.sel === null && everyOn() ? everyRows(rows, brainNotes().find((note) => note.id === last.dataset.line)) : view.brain.sel !== null && BRAIN_PARTS[view.brain.sel].id === 'work' ? inGroups(rows, (note) => noteLine(note), brainNotes().find((note) => note.id === last.dataset.line), 'work') : rows.map((note) => noteLine(note)).join('');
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
  else if (mind === 'every') everySet(hit.getAttribute('aria-pressed') !== 'true');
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
  const chip = (id, name, on) => `<button class="chip" data-action="note-pick" data-place="${id}" aria-pressed="${on}"><span class="chipFace">${dot(id === 'day' ? 'training' : id)}${name}</span></button>`;
  return `<div class="placePicks" role="group" aria-label="Where it goes"><div class="placeRow"><div class="placeTrack"><i class="placeDrop" aria-hidden="true"></i>${day ? chip('day', workoutName(day.date), now === 'day') : ''}${PLACES.map((place) => chip(place.id, place.name, now === place.id)).join('')}${chip('log', 'Training log', now === 'training log')}</div></div></div>`;
};
// The pill itself is the row (Marcus, 2 Jan: "when selecting category in pill it is weird how categories are shown somewhere else than the pill, maybe
// they should scroll, have liquid motion"): it flows out to the send button with the places in it, scrolling under your finger, a drop of light
// runs to the one you are on, and what you pick flows back into a pill. What it lies over steps aside meanwhile, nothing else moves.
const PLACE_FLOW = { duration: 420, easing: 'cubic-bezier(0.22, 1.12, 0.36, 1)' };
let placeWas = null, placeOn = null, placeOut = null; /* the row as it was last drawn: { left, drop }; the place under the mouse; what you picked, on its way back into the pill */
const placeDropTo = (row, chip, flow = true) => {
  const drop = row.querySelector('.placeDrop'); if (!drop) return;
  const to = chip ? [chip.offsetLeft, chip.offsetWidth] : null, was = drop.at; drop.at = to; if (placeWas) placeWas.drop = to;
  if (String(was) === String(to) && drop.style.left) return;
  drop.style.opacity = to ? '1' : '0'; if (!to) return;
  drop.style.left = `${to[0]}px`; drop.style.width = `${to[1]}px`;
  if (!flow || !was || String(was) === String(to) || reducedMotion.matches) return;
  /* its front goes first and its tail follows, so it stretches on the way as a drop does */
  const now = drop.getAnimations().length ? [drop.offsetLeft, drop.offsetWidth] : was, left = Math.min(now[0], to[0]), wide = Math.max(now[0] + now[1], to[0] + to[1]) - left, px = ([at, width]) => ({ left: `${at}px`, width: `${width}px` });
  drop.getAnimations().forEach((one) => one.cancel());
  drop.animate([{ ...px(now), easing: 'cubic-bezier(0.3, 0, 0.5, 1)' }, { ...px([left, wide]), offset: 0.38, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }, px(to)], { duration: 360 });
};
const placeStands = (row) => row.querySelector(`[data-place="${placeOn}"]`) || row.querySelector('[aria-pressed="true"]');
const placeFlow = (chip) => { const row = document.querySelector('.dock .placeRow'); placeOn = chip?.dataset.place || null; if (row) placeDropTo(row, placeStands(row)); }; /* under the mouse; away from it, back to where it goes now */
// After every drawing of the box: the row stands where it stood, or flows out of the pill if it just came.
const placeDrawn = () => {
  const box = document.querySelector('.dock .placePicks'), row = box?.firstElementChild;
  if (!box) { if (placeOut) placeBack(); placeWas = placeOn = null; return; }
  const on = row.querySelector('[aria-pressed="true"]');
  if (row.drawn) { placeDropTo(row, placeStands(row)); return; }
  row.drawn = true; sideways(row, row); row.addEventListener('scroll', () => { if (placeWas) placeWas.left = row.scrollLeft; }, { passive: true });
  if (placeWas) { row.scrollLeft = placeWas.left; row.querySelector('.placeDrop').at = placeWas.drop; placeDropTo(row, placeStands(row)); return; }
  if (on) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2; /* the place it is in now stands in the middle, so you see that it goes on both ways */
  placeDropTo(row, on, false); placeWas = { left: row.scrollLeft, drop: row.querySelector('.placeDrop').at };
  const pill = box.parentElement.querySelector('.destTag'); if (pill && !reducedMotion.matches) placeMoves(box, pill, on, false);
};
// Between the pill and the row, either way: the glass grows or closes at its right end, the words travel so the picked one stands on the pill's own.
const placeMoves = (box, pill, on, back) => {
  const from = box.getBoundingClientRect(), { width, left } = pill.getBoundingClientRect(), face = on?.getBoundingClientRect(), dx = face ? left - face.left : 0;
  const steps = (one, two) => (back ? [two, one] : [one, two]);
  box.animate(steps({ clipPath: `inset(0 ${Math.max(0, from.width - width)}px 0 0 round 18px)` }, { clipPath: 'inset(0 0 0 0 round 18px)' }), back ? { duration: 300, easing: GLIDE } : PLACE_FLOW);
  return box.querySelector('.placeTrack').animate(steps({ transform: `translateX(${dx}px)` }, { transform: 'none' }), back ? { duration: 300, easing: GLIDE } : PLACE_FLOW);
};
const placeTaken = (chip) => { const box = chip.closest('.dock .placePicks'); placeOut = box && !reducedMotion.matches ? { box: box.cloneNode(true), left: box.firstElementChild.scrollLeft, place: chip.dataset.place, was: box.querySelector('.placeDrop').at } : null; };
// The choice is made at once; what flows back is only its picture, over the new pill.
const placeBack = () => {
  const { box, left, place, was } = placeOut, slot = document.querySelector('.dock .destSlot'), pill = slot?.querySelector('.destTag'); placeOut = null;
  if (!pill) return;
  box.classList.add('going'); box.inert = true; box.setAttribute('aria-hidden', 'true'); for (const one of box.querySelectorAll('button')) { one.removeAttribute('data-action'); one.tabIndex = -1; one.setAttribute('aria-pressed', String(one.dataset.place === place)); }
  slot.closest('.promptBar').append(box); const row = box.firstElementChild, on = row.querySelector('[aria-pressed="true"]'); row.scrollLeft = left; row.querySelector('.placeDrop').at = was; placeDropTo(row, on);
  const end = placeMoves(box, pill, on, true), bar = [...slot.children, ...document.querySelectorAll('.dock .promptButtons > :not(.send)')]; for (const one of bar) one.animate([{ opacity: 0 }, { opacity: 0, offset: one === pill ? 0.99 : 0.4 }, { opacity: 1 }], { duration: 300 });
  end.onfinish = end.oncancel = () => box.remove();
};
/* a tap anywhere else puts the places away, and does what it does */
document.addEventListener('click', ({ target }) => { if (view.placeOpen && !target.closest?.('.placePicks, .destTag') && target.isConnected) { placeRests(); view.placeOpen = false; if (view.brain && peek && !peekIn) peekShow(null); syncDock(); } });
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

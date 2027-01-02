'use strict';
// The brain with a mouse (Marcus, 25 Dec): as much as possible without a click. Rest on a part in the list and it unfolds its
// newest notes while the brain turns and lights that part; rest on a note and you go to its dot; rest on a part of the brain and
// its row unfolds. Inside the brain it is the same, and you fly there. A click picks it, as before. Computer only. Beta `brain`.
//
// Nothing slides away under the mouse: a row that unfolded stays so for as long as the mouse is in the list. There is nothing to
// click for the rest (Marcus, 26 Dec: "Just scroll down would suffice"): all its notes are in it, from as many on as the screen has room for with the last half in sight,
// so you see that it goes on, and it scrolls right there ("you think there's only 3 things. There are 6", 26 Dec).
const REST_STILL = 130, PEEK_REST = REST_STILL, PEEK_AWAY = 240, PEEK_CROSS = 600 /* the way over from a dot to its note in the list */, PEEK_FOLD = 280; /* ms: resting on a row, gone from the list, folding (0.26 s in styles.css) */
// What the mouse is on shows at once, in the very next picture (Marcus, 28 Dec: "I hover quickly on my mouse … the figure should react instantly. No
// latency"): only the row it is on now, nothing waits in line. When the page moves under a mouse that lies still (a scroll, a row that unfolds, a
// redraw) it still has to rest there, and so does what moves rows: unfolding.
let mouseSpot = [-1, -1], mouseMoved = false, mouseMovedAt = 0;
const mouseMoves = (event) => {
  if (event.pointerType !== 'mouse') return;
  if (event.clientX !== mouseSpot[0] || event.clientY !== mouseSpot[1]) { mouseSpot = [event.clientX, event.clientY]; mouseMoved = true; mouseMovedAt = event.timeStamp; }
  else if (event.timeStamp !== mouseMovedAt) mouseMoved = false; /* the same move tells it twice: over, then move */
};
for (const type of ['pointerover', 'pointermove']) window.addEventListener(type, mouseMoves, { capture: true, passive: true });
let peek = null; /* { part, note }: what the brain shows while the mouse rests on it. Nothing is picked by it */
const peeked = new Set(); /* the rows the mouse unfolded */
let peekTimer = 0, peekOpens = 0 /* the row that unfolds */, peekGone = 0, peekIn = false;
/* Newest is a row as the others (Marcus, 27 Dec: "I want it to open like the other ones", "you don't have to open all of it on hover"): 'mind' */
const peekStop = () => { clearTimeout(peekTimer); clearTimeout(peekOpens); };
const peekKey = (row) => (row?.matches('.mindRow') ? 'mind' : Number(row?.dataset.brainPart ?? NaN)), peekNotes = (index) => (index === 'mind' ? mindNewest() : mindPart(index));
/* What stands under a row, the same for the click and the mouse (Marcus, 28 Dec, the fifth time he asked: "why do I still have to click on
   projects to see it this way, when I hover it looks so bad"): whole words, places, times, what each note is tied to. Never a list of its own for the mouse. */
const partNotes = (index, notes, resting = false, before = null) => { const draw = (note) => noteLine(note, resting); return index === 'mind' ? notes.map(draw).join('') : inGroups(notes, draw, before, BRAIN_PARTS[index].id); };
/* The mouse only gives it an end while you rest: as far as the rows below stay in sight, and it scrolls there (Marcus, 27 Dec: "the default for
   how much it expands is too small on the computer", "you don't have to open all of it on hover"). whole: opened by a click before, folds when the mouse leaves. */
const peekBlock = (index, on) => {
  const notes = peekNotes(index), { shown = MIND_FIRST, top = 0, whole = false } = peekAt.get(index) || {};
  return `<div class="b3dWhy peekWhy${on ? ' on' : ''}" data-block="${index}" style="--rowc:var(${index === 'mind' ? '--onRoom' : BRAIN_PARTS[index].color})"><div class="b3dWhyIn peekList${index === 'mind' ? ' mindAll' : ''}${whole ? ' whole' : ''}${top > 1 ? ' up' : ''}">${partNotes(index, notes.slice(0, shown), true) || (index === 'mind' ? '' : `<p class="b3iHead">${BRAIN_PARTS[index].why}</p>`)}</div></div>`;
};
const peekAt = new Map(); /* part: { top, shown, whole }: how far down its notes you are, also after the list is drawn again */
const peekKept = (side) => { for (const list of side.querySelectorAll('.peekList')) { list.scrollTop = peekAt.get(peekKey(list.closest('.peekWhy').previousElementSibling))?.top || 0; peekMore(list); } };
const peekRoom = () => Math.max(240, innerHeight - 430); /* px, the same in brain.css: the rows of all parts stay in sight */
const peekEdge = (list) => { list.classList.toggle('up', list.scrollTop > 1); list.classList.toggle('more', !list.classList.contains('whole') && list.scrollTop + peekRoom() < list.scrollHeight - 1); }; /* by its room, as it may still be unfolding */
/* more of its notes, a page at a time: well ahead while it scrolls, and as many as its room takes from the start */
const peekMore = (list, ahead = 0) => {
  const index = peekKey(list.closest('.peekWhy').previousElementSibling), notes = peekNotes(index), at = peekAt.get(index) || {};
  let { shown = MIND_FIRST } = at;
  while (shown < notes.length && list.scrollTop + peekRoom() + ahead > list.scrollHeight) { shown = peekNext(list); if (ahead) break; }
  peekAt.set(index, { ...at, top: list.scrollTop, shown }); peekEdge(list);
};
const peekNext = (list) => { /* one page more; 0 when all of them stand there */
  const index = peekKey(list.closest('.peekWhy').previousElementSibling), notes = peekNotes(index), at = peekAt.get(index) || {}, { shown = MIND_FIRST } = at;
  if (shown >= notes.length) return 0;
  list.insertAdjacentHTML('beforeend', partNotes(index, notes.slice(shown, shown + MIND_MORE), true, notes[shown - 1])); peekAt.set(index, { ...at, shown: shown + MIND_MORE }); return shown + MIND_MORE;
};
document.addEventListener('scroll', ({ target }) => { if (target.classList?.contains('peekList')) peekMore(target, MIND_AHEAD); }, { capture: true, passive: true });
/* A click elsewhere in the list: what was open stays unfolded until the mouse leaves, so the row under it doesn't jump up (Rule 1). */
const peekStays = (was, side) => {
  const index = was === 'all' ? 'mind' : was, block = typeof index === 'number' || index === 'mind' ? side.querySelector(`.b3dWhy[data-block="${index}"]:not(.peekWhy)`) : null;
  if (!block || !peekIn || view.brain.find || peekPicked(index) || !(peeked.has(mindKey()) || (view.brain.all && peeked.has('mind')))) return;
  peeked.add(index); peekAt.set(index, { top: 0, shown: mindWas, whole: true });
};
/* A click in a note the mouse unfolded: its part stays open and you write right there, as in a part you clicked. */
const peekWrite = (line, x, y) => {
  const { line: id } = line.dataset, index = peekKey(line.closest('.peekWhy').previousElementSibling), side = line.closest('.brainList'), top = line.getBoundingClientRect().top;
  brainGo({ sel: index === 'mind' ? null : index, note: id, ...(index === 'mind' ? { all: true } : {}) });
  for (const block of side.querySelectorAll('.b3dWhy')) block.getAnimations().forEach((one) => one.finish());
  const now = side.querySelector(`.bnNote[data-line="${CSS.escape(id)}"]:not(.peekList *)`);
  if (!now) return;
  side.scrollTop += now.getBoundingClientRect().top - top;
  writeAt(now.querySelector('.bnText'), x, y + now.getBoundingClientRect().top - top);
};
document.addEventListener('mousedown', (event) => { if (event.target.closest?.('.peekList .bnNote') && !event.target.closest('input')) event.preventDefault(); }, true);
// The wheel over the part's own row turns its notes too.
document.addEventListener('wheel', ({ target, deltaY, deltaMode }) => { const row = target.closest?.('.brainList .muscleRow.peek'), list = row?.nextElementSibling?.querySelector('.peekList.more, .peekList.up'); if (list) list.scrollTop += deltaY * (deltaMode ? 30 : 1); }, { passive: true });
const peekRow = (index) => document.querySelector(index === 'mind' ? '.brainList .mindRow' : `.brainList .muscleRow[data-brain-part="${index}"]`);
const peekPicked = (index) => (index === 'mind' ? Boolean(view.brain.all || view.brain.find) : view.brain.sel === index);
const peekWriting = () => { const { activeElement: at } = document; return Boolean(at?.closest?.('.brainList') && (at.isContentEditable || at.matches('input'))); };
const peekOpen = (index) => {
  const row = peekRow(index);
  if (!row || peeked.has(index) || peekPicked(index)) return;
  peeked.add(index); if (everyHas(index)) peekAt.set(index, EVERY_AT()); else peekAt.delete(index); row.classList.add('peek');
  let block = row.nextElementSibling?.matches('.peekWhy') ? row.nextElementSibling : null; /* still folding: it turns around */
  if (block) { clearTimeout(block.folded); block.classList.add('on'); peekEdge(block.firstElementChild); return; }
  row.insertAdjacentHTML('afterend', peekBlock(index, false)); block = row.nextElementSibling;
  requestAnimationFrame(() => requestAnimationFrame(() => { if (!peeked.has(index) || !block.isConnected) return; block.classList.add('on'); }));
  peekMore(block.firstElementChild);
};
const peekShut = (keep = null) => {
  for (const index of [...peeked]) {
    if (index === keep || everyHas(index)) continue;
    peeked.delete(index);
    const row = peekRow(index), block = row?.nextElementSibling;
    row?.classList.remove('peek');
    if (block?.matches('.peekWhy')) { block.classList.remove('on'); block.folded = setTimeout(() => block.remove(), PEEK_FOLD); }
  }
};
const peekEnd = () => { peekStop(); clearTimeout(peekGone); peek = null; dotShow(null); peekIn = false; peeked.clear(); overPart = -1; partSays(); };
// Shows it in the brain. Gone from the list: the light goes back to what is picked, and the head stays the way it turned.
const peekShow = (next) => {
  if (next?.part === peek?.part && next?.note === peek?.note) return;
  const was = peek; peek = next;
  brainShow(); namesOf(); partSays();
  if (next) { if (inside) insideFly(next.part, next.note, true); else if (next.note) body3d?.brainAt?.(next.note); }
  else if (was && view.brain.sel === null && !inside) body3d?.brainLook?.(was.part);
};
const peekable = (event) => event.pointerType === 'mouse' && !event.buttons && view.brain && !view.brain.body && desktopQuery.matches && !veilBusy;
const peekLeft = () => { if (!peekIn) return; peekIn = false; peekStop(); peekGone = setTimeout(() => { if (!view.brain || peekWriting()) return; peekShut(); peekShow(null); }, PEEK_AWAY); };
const peekCan = () => Boolean(view.brain) && !view.brain.body && !veilBusy && !peekWriting();
const peekSoon = (run) => { if (mouseMoved) { if (peekCan()) run(); } else peekTimer = setTimeout(() => { if (peekCan()) run(); }, PEEK_REST); };
const peekUnfoldAfter = (part) => { if (!everyOn() /* there a click folds one away, the mouse moves nothing */ && !peeked.has(part) && !peekPicked(part)) peekOpens = setTimeout(() => { if (peekCan()) peekOpen(part); }, PEEK_REST); }; /* it pushes the rows under it down: only once you rest */
document.addEventListener('pointerover', (event) => {
  if (!peekIn && !event.target.closest?.('.brainList')) return;
  if (!event.target.closest?.('.brainList')) { peekLeft(); return; }
  if (!peekable(event)) return;
  clearTimeout(peekGone); peekStop(); peekIn = true;
  const { target } = event, block = target.closest('.b3dWhy'), row = target.closest('[data-brain-part], .mindRow') || block?.previousElementSibling;
  const tied = target.closest('[data-note-link], [data-tie]'), other = tied && view.brainNotes.find((one) => one.id === (tied.dataset.noteLink || tied.dataset.tie));
  if (other) { peekSoon(() => peekShow({ part: partOf(other.place), note: other.id })); return; } /* what it goes with: you see where it is */
  const line = target.closest('[data-brain-note]')?.dataset.brainNote || target.closest('.bnNote')?.dataset.line, part = peekKey(row);
  const memory = target.closest('[data-memory], .bnMemoryPic'), remembered = memory && view.brainNotes.find((one) => one.id === (memory.dataset.memory || memory.dataset.note));
  if (remembered) { peekSoon(() => peekShow({ part: partOf(remembered.place), note: remembered.id })); return; } /* a memory: you fly to it, no row unfolds above it */
  if (target.closest('.mindAll .bnNote:not(.peekList *)')) { const y = event.clientY; peekSoon(() => { if (peek) peekShow(null); mouseAt = y; noteFront(true); }); return; } /* Newest: the note you rest on is the one you are at (21-brain.js) */
  if (Number.isNaN(part)) return;
  if (part === 'mind') { const note = line && view.brainNotes.find((one) => one.id === line); if (!peekPicked(part)) { peekSoon(() => peekShow(note ? { part: partOf(note.place), note: note.id } : null)); peekUnfoldAfter(part); } return; }
  peekSoon(() => peekShow({ part, note: line || null })); peekUnfoldAfter(part);
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => peekLeft());
document.addEventListener('pointerdown', () => peekStop(), { capture: true, passive: true }); /* nothing unfolds between press and release */
// The mouse is on a part of the brain itself (-1: beside it): its row lights up and unfolds. It stays unfolded on the way to the
// list, until you rest on another part.
const brainOver = (part) => {
  overPart = view.brain && !view.brain.body ? part : -1; partSays();
  if (!desktopQuery.matches || !view.brain || view.brain.body || peekIn) return;
  peekStop();
  document.querySelectorAll('.brainList .muscleRow.over').forEach((row) => row.classList.remove('over'));
  if (part < 0 || dotRead) return; /* on a dot its own part stands open (42-read.js) */
  peekRow(part)?.classList.add('over');
  peekTimer = setTimeout(() => { if (!view.brain || view.brain.body || veilBusy || peekIn || dotRead || peekWriting()) return; peekShut(part); peekOpen(part); }, PEEK_REST);
};
// What the part under the mouse is called, on the head itself (Marcus, 26 Dec: "hard to see what things are called, motor cortex and
// those. On hover, you should still be able to see them. Also on the actual head"): its name and the brain's own name for it, on the
// part, as the names inside the brain look. From a row in the list or from the head; inside, the name that hangs there says it too.
let overPart = -1, partSaying = null, partTags = null;
const partTag = (part) => {
  if (!partTags?.box.isConnected) { const box = document.createElement('div'); box.className = 'brainNames partNames'; box.setAttribute('aria-hidden', 'true'); document.body.appendChild(box); partTags = { box, of: new Map() }; }
  let one = partTags.of.get(part);
  if (!one) { const { name, latin, color } = BRAIN_PARTS[part], tag = document.createElement('span'); tag.className = 'part'; tag.style.setProperty('--place', `var(${color})`); tag.innerHTML = `${name}<em>${latin}</em>`; partTags.box.appendChild(tag); one = { tag, wide: tag.offsetWidth, tall: tag.offsetHeight }; partTags.of.set(part, one); }
  return one;
};
const partSays = () => {
  pointSays();
  const at = !view.brain || view.brain.body || !desktopQuery.matches ? null : peek ? (peek.note ? null : peek.part) : overPart >= 0 && !dotUnder() /* its name would push the note's own away from under the mouse */ ? overPart : null;
  if (inside) for (const one of inside.list || []) if (one.tag && !one.note) one.tag.classList.toggle('said', one.part === at);
  const part = inside ? null : at;
  if (!view.brain && partTags) { partTags.box.remove(); partTags = null; partSaying = null; body3d?.brainPart?.(null, partPut); return; } /* out of the mind nothing of it stays (tools/leave-check.cjs) */
  if (part === partSaying) return;
  if (partSaying !== null) partTag(partSaying).tag.style.opacity = '0';
  partSaying = part;
  body3d?.brainPart?.(part, partPut);
};
let partArea = null; /* where it lies: a note's name under it steps aside (27-rooms.js) */
const partPut = (spot) => {
  partArea = null;
  if (partSaying === null) { body3d?.brainRoom?.('part', null); return; }
  const { tag, wide, tall } = partTag(partSaying);
  tag.style.opacity = spot ? '1' : '0'; if (!spot) { body3d.brainRoom('part', null); return; }
  const x = Math.max(8, Math.min(innerWidth - wide - 8, spot.x - wide / 2)), y = Math.max(8, spot.y - tall / 2);
  tag.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; partArea = [x, y, x + wide, y + tall]; body3d.brainRoom('part', partArea);
};
// The hand says it can be clicked: over a part, a dot or a note's name on the head. The name under it lights up.
let overHead = false, overName = null, overDot = null; /* the mouse is on the picture; on this note's name; on its dot (body3d.js) */
// The note of the dot or name under the mouse opens in the list, as a click opens it (Marcus, 28 Dec; dotShow in 42-read.js). The brain stays as it is: turning would
// take the dot away from under the mouse. A click goes there.
const dotUnder = () => (overHead && view.brain && !view.brain.body && !veilBusy ? overName || (inside ? inside.overNote : overDot) || null : null);
let dotWas = null;
const dotRests = () => { const now = dotUnder(); if (now === dotWas) return; dotWas = now; partSays(); if (overHead) restTo(dotRest, now, document.documentElement); };
const pointSays = () => document.documentElement.classList.toggle('brainPoint', Boolean(view.brain && overHead && (overName || overPart >= 0)));
document.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse' || !view.brain) return;
  overHead = !event.buttons && !view.brain.body && Boolean(event.target.closest?.('.body3dOver canvas, .insideBox')); overName = overHead && !inside ? nameUnder(event) : null; pointSays(); dotRests();
  for (const one of names?.list || []) one.tag.classList.toggle('under', one.id === overName);
}, { capture: true, passive: true });
// A row that was unfolded and is now opened, or the other way round, grows from the height it had.
const peekHeights = (list) => new Map([...list.querySelectorAll('.b3dWhy[data-block]')].map((block) => [block.dataset.block, block.offsetHeight]));
const peekGrow = (list, were) => { if (!reducedMotion.matches) for (const block of list.querySelectorAll('.b3dWhy.on[data-block]')) { const was = were.get(block.dataset.block), now = block.offsetHeight; if (was && Math.abs(was - now) > 1) block.animate([{ height: `${was}px` }, { height: `${now}px` }], { duration: 260, easing: 'ease' }); } };
const muscleOf = (row) => row.dataset.muscle || (row.matches('.fleshEntry') ? 'flesh' : null);
// The list of muscles the same (Marcus, 28 Dec: "when I hover in this list, it also shows that muscle", "Hover and click should be the same"):
// the body shows the muscle, or CNS, exactly as after a click. Its text comes with the click only, so no row moves under the mouse.
let musclePeek = null; /* a muscle, 'brain' for CNS, 'flesh' for Anatomy */
let musclePeekOn = ''; /* the page it was lit on; empty once a click or a raised finger took over */
const muscleShow = (key) => {
  if (key === musclePeek) return;
  const was = musclePeek; musclePeek = key; musclePeekOn = key ? view.route : '';
  if (was === 'flesh') fleshShown(Boolean(key));
  const at = key === 'flesh' ? fleshRests() : key || view.musclePick || null, now = Boolean(key); /* at once; away from the list it goes back softly */
  if (document.querySelector('[data-body3d]')) body3d?.setSelected(at, now);
  if (document.querySelector('[data-beside]')) bodyBeside?.setSelected(at, now);
  muscleRows(at, key);
};
const muscleRows = (at, key) => {
  for (const box of document.querySelectorAll('.muscles')) box.classList.toggle('picking', Boolean(at));
  for (const row of document.querySelectorAll('.muscleRow:is([data-action="pick-muscle"], .fleshEntry)')) row.classList.toggle('rests', muscleOf(row) === key);
};
// A redraw (a sync, a friend) while the mouse lies still: what it rests on stays lit. Every redraw put the light back to what was clicked, so it went
// out under the mouse until you moved it (2 Jan). picked: what stands lit without the mouse.
const muscleHeld = () => Boolean(musclePeek && musclePeekOn === view.route && !view.brain && !brief && muscleRest.can());
const muscleLit = (picked) => (!muscleHeld() ? picked : musclePeek === 'flesh' ? fleshRests() : musclePeek);
const muscleStays = () => { if (muscleHeld()) muscleRows(musclePeek === 'flesh' ? view.musclePick === 'brain' : true, musclePeek); };
// The pill in the box that says where your words go (Marcus, 28 Dec: "it should be easier to select, maybe hover or something, on what
// category"): rest on it and every place stands there, rest on a place and its part of the brain lights up, one click and it goes there.
let placeCame = [-1, -1]; /* where the mouse was when they came up: a click right there is still a click on the pill */
let placeRest = false, placeTimer = 0; /* the places are out only because the mouse rests there */
const placeRests = () => { clearTimeout(placeTimer); const was = placeRest && view.placeOpen; placeRest = false; return was; }; /* a click on the pill: they stay */
const placeOver = (event) => {
  if (event.pointerType !== 'mouse' || event.buttons || !desktopQuery.matches) return;
  const pill = event.target.closest?.('.destTag[data-action="note-pick-open"]'), row = event.target.closest?.('.placePicks'), chip = event.target.closest?.('.placePicks .chip');
  if (view.placeOpen && !(chip && !mouseMoved)) placeFlow(chip); /* the drop runs along under the mouse */
  if (!pill && !row && !placeRest) return;
  clearTimeout(placeTimer);
  if (chip && !mouseMoved) return; /* the places came up under a mouse that lies still */
  if (chip && view.brain && !view.brain.body && !veilBusy) { const part = partOf(chip.dataset.place === 'day' ? 'training' : chip.dataset.place); const show = () => { if (view.brain) peekShow(part < 0 ? null : { part, note: null }); }; if (mouseMoved) show(); else placeTimer = setTimeout(show, PEEK_REST); return; }
  if (pill && !view.placeOpen) placeTimer = setTimeout(() => { if (veilBusy) return; placeRest = view.placeOpen = true; placeCame = [...mouseSpot]; syncDock(); }, PEEK_REST);
  else if (placeRest && !pill && !row) placeTimer = setTimeout(() => { if (!placeRest) return; placeRest = view.placeOpen = false; if (peek && !peekIn) peekShow(null); syncDock(); }, PEEK_AWAY * 2); /* time to cross from the pill to the row */
};
document.addEventListener('pointerover', placeOver, { passive: true });
document.addEventListener('pointermove', (event) => { if (view.placeOpen && !placeOn && mouseMoved && event.target.closest?.('.placePicks .chip')) placeOver(event); }, { passive: true }); /* it moved on within the place that came up under it */
document.addEventListener('pointerdown', () => clearTimeout(placeTimer), { capture: true, passive: true });

// On Home's Mind card the same (Marcus, 26 Dec: "when I hover on the Mind card … reuse that functionality even there"): rest on a note
// and its part of your head lights up, turns to you and says its name where the count stands; the note itself stands at the right, as after a click (43-shows.js). Away from it all is as it was.
const cardShow = (part) => {
  if (headLive) body3d?.brainPeek?.(part);
  const row = document.querySelector('.brainCard .oneHead'), count = row?.querySelector('.brainCount'), was = row?.querySelector('.landName.rests');
  if (!count) return;
  if (was) was.remove();
  count.classList.toggle('under', part !== null);
  if (part !== null) partNamed(row, count, part).classList.add('rests');
};

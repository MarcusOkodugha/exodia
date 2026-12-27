'use strict';
// The brain with a mouse (Marcus, 25 Dec): as much as possible without a click. Rest on a part in the list and it unfolds its
// newest notes while the brain turns and lights that part; rest on a note and you go to its dot; rest on a part of the brain and
// its row unfolds. Inside the brain it is the same, and you fly there. A click picks it, as before. Computer only. Beta `brain`.
//
// Nothing slides away under the mouse: a row that unfolded stays so for as long as the mouse is in the list. There is nothing to
// click for the rest (Marcus, 26 Dec: "Just scroll down would suffice"): all its notes are in it, from as many on as the screen has room for with the last half in sight,
// so you see that it goes on, and it scrolls right there ("you think there's only 3 things. There are 6", 26 Dec).
const PEEK_MORE = 30, PEEK_REST = 130, PEEK_AWAY = 240, PEEK_FOLD = 280; /* ms: resting on a row, gone from the list, folding (0.26 s in styles.css) */
let peek = null; /* { part, note }: what the brain shows while the mouse rests on it. Nothing is picked by it */
const peeked = new Set(); /* the rows the mouse unfolded */
let peekTimer = 0, peekGone = 0, peekIn = false;
/* Newest is a row as the others (Marcus, 27 Dec: "I want it to open like the other ones", "you don't have to open all of it on hover"): 'mind' */
const peekKey = (row) => (row?.matches('.mindRow') ? 'mind' : Number(row?.dataset.brainPart ?? NaN)), peekNotes = (index) => (index === 'mind' ? mindNewest() : notesIn(index));
/* as many notes as the screen has room for, so the rows below stay in sight (Marcus, 27 Dec: "the default for how much it expands is too small on the computer") */
const peekRows = () => Math.max(5, Math.min(20, Math.floor((innerHeight - 620) / 30)));
const peekBlock = (index, on) => {
  const notes = peekNotes(index), rows = peekRows(), long = notes.length > rows, { shown = PEEK_MORE, top = 0 } = peekAt.get(index) || {};
  return `<div class="b3dWhy peekWhy${on ? ' on' : ''}" data-block="${index}"><div class="b3dWhyIn">${notes.length ? `<div class="peekList${long ? ' long more' : ''}${top > 1 ? ' up' : ''}"${long ? ` style="--rows:${rows}"` : ''}>${notes.slice(0, shown).map(noteTap).join('')}</div>` : `<p class="b3iHead">${BRAIN_PARTS[index].why}</p>`}</div></div>`;
};
const peekAt = new Map(); /* part: { top, shown }: how far down its notes you are, also after the list is drawn again */
const peekKept = (side) => { for (const [index, { top }] of peekAt) { const list = side.querySelector(`.peekWhy[data-block="${index}"] .peekList`); if (list) { list.scrollTop = top; peekEdge(list); } } };
const peekEdge = (list) => { list.classList.toggle('up', list.scrollTop > 1); list.classList.toggle('more', list.scrollTop + list.clientHeight < list.scrollHeight - 1); };
document.addEventListener('scroll', ({ target: list }) => {
  if (!list.classList?.contains('peekList')) return;
  const index = peekKey(list.closest('.peekWhy').previousElementSibling), was = peekAt.get(index)?.shown || PEEK_MORE, near = list.scrollTop + list.clientHeight > list.scrollHeight - 300, notes = near ? peekNotes(index) : [], shown = notes.length > was ? was + PEEK_MORE : was;
  if (shown > was) list.insertAdjacentHTML('beforeend', notes.slice(was, shown).map(noteTap).join(''));
  peekAt.set(index, { top: list.scrollTop, shown }); peekEdge(list);
}, { capture: true, passive: true });
// The wheel over the part's own row turns its notes too.
document.addEventListener('wheel', ({ target, deltaY, deltaMode }) => { const row = target.closest?.('.brainList .muscleRow.peek'), list = row?.nextElementSibling?.querySelector('.peekList.more, .peekList.up'); if (list) list.scrollTop += deltaY * (deltaMode ? 30 : 1); }, { passive: true });
const peekRow = (index) => document.querySelector(index === 'mind' ? '.brainList .mindRow' : `.brainList .muscleRow[data-brain-part="${index}"]`);
const peekPicked = (index) => (index === 'mind' ? Boolean(view.brain.all || view.brain.find) : view.brain.sel === index);
const peekWriting = () => { const { activeElement: at } = document; return Boolean(at?.closest?.('.brainList') && (at.isContentEditable || at.matches('input'))); };
const peekOpen = (index) => {
  const row = peekRow(index);
  if (!row || peeked.has(index) || peekPicked(index)) return;
  peeked.add(index); peekAt.delete(index); row.classList.add('peek');
  let block = row.nextElementSibling?.matches('.peekWhy') ? row.nextElementSibling : null; /* still folding: it turns around */
  if (block) { clearTimeout(block.folded); block.classList.add('on'); return; }
  row.insertAdjacentHTML('afterend', peekBlock(index, false)); block = row.nextElementSibling;
  requestAnimationFrame(() => requestAnimationFrame(() => { if (peeked.has(index)) block.classList.add('on'); }));
};
const peekShut = (keep = null) => {
  for (const index of [...peeked]) {
    if (index === keep) continue;
    peeked.delete(index);
    const row = peekRow(index), block = row?.nextElementSibling;
    row?.classList.remove('peek');
    if (block?.matches('.peekWhy')) { block.classList.remove('on'); block.folded = setTimeout(() => block.remove(), PEEK_FOLD); }
  }
};
const peekEnd = () => { clearTimeout(peekTimer); clearTimeout(peekGone); peek = null; peekIn = false; peeked.clear(); overPart = -1; partSays(); };
// Shows it in the brain. Gone from the list: the light goes back to what is picked, and the head stays the way it turned.
const peekShow = (next) => {
  if (next?.part === peek?.part && next?.note === peek?.note) return;
  const was = peek; peek = next;
  brainShow(); partSays();
  if (next) { if (inside) insideFly(next.part, next.note, true); else if (next.note) body3d?.brainAt?.(next.note); }
  else if (was && view.brain.sel === null && !inside) body3d?.brainLook?.(was.part);
};
const peekable = (event) => event.pointerType === 'mouse' && !event.buttons && view.brain && !view.brain.body && desktopQuery.matches && !veilBusy;
const peekLeft = () => { if (!peekIn) return; peekIn = false; clearTimeout(peekTimer); peekGone = setTimeout(() => { if (!view.brain || peekWriting()) return; peekShut(); peekShow(null); }, PEEK_AWAY); };
document.addEventListener('pointerover', (event) => {
  if (!peekIn && !event.target.closest?.('.brainList')) return;
  if (!event.target.closest?.('.brainList')) { peekLeft(); return; }
  if (!peekable(event)) return;
  clearTimeout(peekGone); clearTimeout(peekTimer); peekIn = true;
  const { target } = event, block = target.closest('.b3dWhy'), row = target.closest('[data-brain-part], .mindRow') || block?.previousElementSibling;
  const line = target.closest('[data-brain-note]')?.dataset.brainNote || target.closest('.bnNote')?.dataset.line, part = peekKey(row);
  const memory = target.closest('[data-memory], .bnMemoryPic'), remembered = memory && view.brainNotes.find((one) => one.id === (memory.dataset.memory || memory.dataset.note));
  if (remembered) { peekTimer = setTimeout(() => { if (view.brain && !view.brain.body && !veilBusy && !peekWriting()) peekShow({ part: partOf(remembered.place), note: remembered.id }); }, PEEK_REST); return; } /* a memory: you fly to it, no row unfolds above it */
  if (target.closest('.mindAll .bnNote')) { const y = event.clientY; peekTimer = setTimeout(() => { if (!view.brain || view.brain.body || veilBusy || peekWriting()) return; if (peek) peekShow(null); mouseAt = y; noteFront(true); }, PEEK_REST); return; } /* Newest: the note you rest on is the one you are at (21-brain.js) */
  if (Number.isNaN(part)) return;
  if (part === 'mind') { const note = line && view.brainNotes.find((one) => one.id === line); if (!peekPicked(part)) peekTimer = setTimeout(() => { if (!view.brain || view.brain.body || veilBusy || peekWriting()) return; peekOpen(part); peekShow(note ? { part: partOf(note.place), note: note.id } : null); }, PEEK_REST); return; }
  peekTimer = setTimeout(() => { if (!view.brain || view.brain.body || veilBusy || peekWriting()) return; peekOpen(part); peekShow({ part, note: line || null }); }, PEEK_REST);
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => peekLeft());
document.addEventListener('pointerdown', () => clearTimeout(peekTimer), { capture: true, passive: true }); /* nothing unfolds between press and release */
// The mouse is on a part of the brain itself (-1: beside it): its row lights up and unfolds. It stays unfolded on the way to the
// list, until you rest on another part.
const brainOver = (part) => {
  overPart = view.brain && !view.brain.body ? part : -1; partSays();
  if (!desktopQuery.matches || !view.brain || view.brain.body || peekIn) return;
  clearTimeout(peekTimer);
  document.querySelectorAll('.brainList .muscleRow.over').forEach((row) => row.classList.remove('over'));
  if (part < 0) return;
  peekRow(part)?.classList.add('over');
  peekTimer = setTimeout(() => { if (!view.brain || view.brain.body || veilBusy || peekIn || peekWriting()) return; peekShut(part); peekOpen(part); }, PEEK_REST);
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
  const at = !view.brain || view.brain.body || !desktopQuery.matches ? null : peek ? (peek.note ? null : peek.part) : overPart >= 0 ? overPart : null;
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
let overHead = false, overName = null; /* the mouse is on the picture; on this note's name */
const pointSays = () => document.documentElement.classList.toggle('brainPoint', Boolean(view.brain && overHead && (overName || overPart >= 0)));
document.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse' || !view.brain) return;
  overHead = !event.buttons && !view.brain.body && Boolean(event.target.closest?.('.body3dOver canvas, .insideBox')); overName = overHead && !inside ? nameUnder(event) : null; pointSays();
  for (const one of names?.list || []) one.tag.classList.toggle('under', one.id === overName);
}, { capture: true, passive: true });
// A row that was unfolded and is now opened, or the other way round, grows from the height it had.
const peekHeights = (list) => new Map([...list.querySelectorAll('.b3dWhy[data-block]')].map((block) => [block.dataset.block, block.offsetHeight]));
const peekGrow = (list, were) => { if (!reducedMotion.matches) for (const block of list.querySelectorAll('.b3dWhy.on[data-block]')) { const was = were.get(block.dataset.block), now = block.offsetHeight; if (was && Math.abs(was - now) > 1) block.animate([{ height: `${was}px` }, { height: `${now}px` }], { duration: 260, easing: 'ease' }); } };
// On Home's Mind card the same (Marcus, 26 Dec: "when I hover on the Mind card … reuse that functionality even there"): rest on a note
// and its part of your head lights up, turns to you and says its name where the count stands. Away from it all is as it was.
let cardPeek = null, cardTimer = 0;
const cardShow = (part) => {
  cardPeek = part; body3d?.brainPeek?.(part);
  const row = document.querySelector('.brainCard .oneHead'), count = row?.querySelector('.brainCount'), was = row?.querySelector('.landName.rests');
  if (!count) return;
  if (was) was.remove();
  count.classList.toggle('under', part !== null);
  if (part !== null) partNamed(row, count, part).classList.add('rests');
};
document.addEventListener('pointerover', (event) => {
  if (event.pointerType !== 'mouse' || event.buttons || (view.route !== 'home' && cardPeek === null)) return;
  const line = !view.brain && !veilBusy && headLive && event.target.closest?.('.brainCard :is(.inNoteRow, .inNote)'), id = line && (line.dataset.brainNote || line.querySelector('[data-brain-note]')?.dataset.brainNote);
  const note = id && view.brainNotes.find((one) => one.id === id), part = note ? partOf(note.place) : null;
  clearTimeout(cardTimer);
  if (part === cardPeek && (part === null || document.querySelector('.landName.rests'))) return;
  cardTimer = setTimeout(() => cardShow(view.brain ? null : part), part === null ? PEEK_AWAY : PEEK_REST);
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { clearTimeout(cardTimer); if (cardPeek !== null) cardTimer = setTimeout(() => cardShow(null), PEEK_AWAY); });

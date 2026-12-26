'use strict';
// The brain with a mouse (Marcus, 25 Dec): as much as possible without a click. Rest on a part in the list and it unfolds its
// newest notes while the brain turns and lights that part; rest on a note and you go to its dot; rest on a part of the brain and
// its row unfolds. Inside the brain it is the same, and you fly there. A click picks it, as before. Computer only. Beta `brain`.
//
// Nothing slides away under the mouse: a row that unfolded stays so for as long as the mouse is in the list. There is nothing to
// click for the rest (Marcus, 26 Dec: "Just scroll down would suffice"): scroll on over it and the part opens, all its notes in it.
const PEEK_NOTES = 3, PEEK_REST = 130, PEEK_AWAY = 240, PEEK_FOLD = 280; /* ms: resting on a row, gone from the list, folding (0.26 s in styles.css) */
let peek = null; /* { part, note }: what the brain shows while the mouse rests on it. Nothing is picked by it */
const peeked = new Set(); /* the rows the mouse unfolded */
let peekTimer = 0, peekGone = 0, peekIn = false;
const peekBlock = (index, on) => {
  const notes = notesIn(index);
  return `<div class="b3dWhy peekWhy${on ? ' on' : ''}" data-block="${index}"><div class="b3dWhyIn">${notes.length ? notes.slice(0, PEEK_NOTES).map(noteTap).join('') : `<p class="b3iHead">${BRAIN_PARTS[index].why}</p>`}</div></div>`;
};
const peekRow = (index) => document.querySelector(`.brainList .muscleRow[data-brain-part="${index}"]`);
const peekWriting = () => { const { activeElement: at } = document; return Boolean(at?.closest?.('.brainList') && (at.isContentEditable || at.matches('input'))); };
const peekOpen = (index) => {
  const row = peekRow(index);
  if (!row || peeked.has(index) || view.brain.sel === index) return;
  peeked.add(index); row.classList.add('peek');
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
const peekEnd = () => { clearTimeout(peekTimer); clearTimeout(peekGone); peek = null; peekIn = false; peeked.clear(); };
// Shows it in the brain. Gone from the list: the light goes back to what is picked, and the head stays the way it turned.
const peekShow = (next) => {
  if (next?.part === peek?.part && next?.note === peek?.note) return;
  const was = peek; peek = next;
  brainShow();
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
  const { target } = event, block = target.closest('.b3dWhy'), row = target.closest('[data-brain-part]') || block?.previousElementSibling;
  const line = target.closest('[data-brain-note]')?.dataset.brainNote || target.closest('.bnNote')?.dataset.line, part = Number(row?.dataset.brainPart ?? NaN);
  const memory = target.closest('[data-memory], .bnMemoryPic'), remembered = memory && view.brainNotes.find((one) => one.id === (memory.dataset.memory || memory.dataset.note));
  if (remembered) { peekTimer = setTimeout(() => { if (view.brain && !view.brain.body && !veilBusy && !peekWriting()) peekShow({ part: partOf(remembered.place), note: remembered.id }); }, PEEK_REST); return; } /* a memory: you fly to it, no row unfolds above it */
  if (target.closest('.mindAll .bnNote') && !line.startsWith('new')) { const y = event.clientY; peekTimer = setTimeout(() => { if (!view.brain || view.brain.body || veilBusy || peekWriting()) return; if (peek) peekShow(null); mouseAt = y; noteFront(true); }, PEEK_REST); return; } /* Newest: the note you rest on is the one you are at (21-brain.js) */
  if (Number.isNaN(part)) return;
  peekTimer = setTimeout(() => { if (!view.brain || view.brain.body || veilBusy || peekWriting()) return; peekOpen(part); peekShow({ part, note: line && line !== 'new' ? line : null }); }, PEEK_REST);
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => peekLeft());
document.addEventListener('wheel', ({ target, deltaY }) => { if (peek && deltaY > 3 && mindKey() === null && !veilBusy && target.closest?.('.brainList .muscleList > :not(.mindRow)')) brainGo({ sel: peek.part, note: null }); }, { passive: true });
document.addEventListener('pointerdown', () => clearTimeout(peekTimer), { capture: true, passive: true }); /* nothing unfolds between press and release */
// The mouse is on a part of the brain itself (-1: beside it): its row lights up and unfolds. It stays unfolded on the way to the
// list, until you rest on another part.
const brainOver = (part) => {
  if (!desktopQuery.matches || !view.brain || view.brain.body || peekIn) return;
  clearTimeout(peekTimer);
  document.querySelectorAll('.brainList .muscleRow.over').forEach((row) => row.classList.remove('over'));
  if (part < 0) return;
  peekRow(part)?.classList.add('over');
  peekTimer = setTimeout(() => { if (!view.brain || view.brain.body || veilBusy || peekIn || peekWriting()) return; peekShut(part); peekOpen(part); }, PEEK_REST);
};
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

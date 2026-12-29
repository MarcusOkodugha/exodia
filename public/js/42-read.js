// What you open in the brain is read in the list and nowhere else, and a new note flies to its place: your words, what they come down to, then only its title.

/* ---------- a note opens in the list ---------- */
// On the computer it stood under the middle of the brain too for a day (28 Dec: "Mainly, you're in the center"), and that was the same thing twice
// (Marcus, 29 Dec: "We don't need to see the same thing in the middle as what we see on the right side. It's just confusing"). Its row in the list is
// the one place: what it could go with and what you can do with it open right under it. On the phone it is as it was.
const noteTools = (note) => `${tieCould(note)}<div class="bnTools">${noteActs(note, true)}</div>`;
const openHere = (note) => desktopQuery.matches && notesOn() && Boolean(view.brain) && !view.brain.body && view.brain.note === note.id;
const underGone = (list) => { for (const one of list?.querySelectorAll('.bnNote > :is(.bnTools, .tieCould)') || []) one.remove(); };
// The mouse on a dot or a name in the brain opens it there as a click does (Marcus, 28 Dec: "I could hover and see what I could connect it to"). Nothing
// is picked and the brain stays as it is, or the dot would go from under the mouse. A row you rest on in the list opens at the click: the rows
// under it would move away from the mouse.
let dotRead = null, dotOpen = null, dotGroup = false; /* the note of that dot; its row; it stands there only because its group is closed (projRows in 46-projects.js) */
const dotShut = () => { if (!dotOpen) return; dotOpen.classList.remove('on'); underGone(dotOpen); dotOpen = null; };
const dotPicked = () => { dotRead = null; dotOpen = null; dotGroup = false; }; /* you picked something: the mouse's own is over */
const dotShow = (id, again = false) => { /* again: the list was drawn meanwhile */
  const note = id && brainNotes().find((one) => one.id === id), was = dotRead; dotRead = note ? id : null;
  if (was !== dotRead || again) dotShut();
  if (!again && dotGroup && was !== dotRead) { dotGroup = false; syncBrainList(); if (note) return; }
  if (!note) { if (was && overPart >= 0) brainOver(overPart); return; }
  const part = partOf(note.place); if (view.brain.note === id) return;
  peekShut(part); peekOpen(part);
  const list = document.querySelector('.brainList'), at = () => list?.querySelector(`.bnNote[data-line="${CSS.escape(id)}"]`), box = () => peekRow(part)?.nextElementSibling?.querySelector('.peekList');
  while (box() && !at() && peekNext(box()));
  if (!at()) { if (box()) peekDraw(); else if (!again) { dotGroup = true; syncBrainList(); return; } }
  dotOpen = at(); if (!dotOpen) return;
  dotOpen.classList.add('on'); underGone(dotOpen); dotOpen.insertAdjacentHTML('beforeend', noteTools(note)); if (box()) peekEdge(box());
  setTimeout(() => { if (dotRead === id && dotOpen?.isConnected) dotOpen.scrollIntoView({ block: 'nearest', behavior: reducedMotion.matches ? 'auto' : 'smooth' }); }, PEEK_FOLD); /* its part has folded out by then */
};
// You connected it to one under "Could go with": the row stays under the mouse until you leave them, then the list is drawn with the new link.
const tieHeld = () => Boolean(document.querySelector('.brainList .tieCould.held:hover'));
const tieHold = (panel) => { if (panel.matches('.held')) return; panel.classList.add('held'); panel.addEventListener('pointerleave', () => { panel.classList.remove('held'); syncBrainList(); }, { once: true }); };
document.addEventListener('pointerdown', (event) => { if (!event.target.closest?.('.tieCould')) document.querySelectorAll('.tieCould.held').forEach((one) => one.classList.remove('held')); }, { capture: true, passive: true });
// A click beside it or Escape closes it.
const readShut = () => { const { brain } = view; if (!desktopQuery.matches || !brain?.note || brain.body || brainLive || flying || time?.host === 'brain') return false; if (writing) finishNote(); brainGo({ ...view.brain, note: null }); return true; };
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !event.target.closest?.('[contenteditable], input, textarea') && readShut()) { event.preventDefault(); event.stopImmediatePropagation(); } }, true);

// Delete on the keyboard takes the note with the line beside it, while you write nowhere; Undo as everywhere (Marcus, 29 Dec: "deleting it should be easy").
const noteMarked = () => { const list = document.querySelector('.b3dList.brainList'); return list && (list.classList.contains('going') ? list.querySelector('.bnNote.here') : list.querySelector('.bnNote.on') || list.querySelector('.bnNote:hover')); };
document.addEventListener('keydown', (event) => {
  if (!['Delete', 'Backspace'].includes(event.key) || event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.target.closest?.('input, textarea, select, [contenteditable]')) return;
  if (!desktopQuery.matches || !notesOn() || !view.brain || view.brain.body || view.menu || writing || brainLive || flying || brief || fileSeen) return;
  const id = noteMarked()?.dataset.line, note = id && notes.find((one) => one.id === id);
  if (!note) return;
  event.preventDefault(); event.stopImmediatePropagation();
  document.querySelectorAll(`.brainList [data-line="${CSS.escape(id)}"]`).forEach((one) => one.remove()); setTimeout(() => noteGone(note), 0);
}, true);

/* ---------- a new note flies to its place ---------- */
// Marcus, 28 Dec: "I should really see where it goes inside the brain with the text, and then I see what it summarized it as, and then I see only
// the title. That should be the animation, and I should also see it go to the right sidebar on the computer." The words themselves move: what isn't
// in the summary steps out and the rest close up, once more for the title, and that lands by its dot, on the computer in the list at the same time.
// The note is saved before any of it starts. The next tap or key ends it at once.
let flying = null, flown = null; /* on its way; the last one that landed: its title stays by its dot */
const FLY = { up: 620, read: 650, close: 420, land: 720 };
const flyKept = (words, said) => { /* which of its words are in the shorter one, in order */
  const bare = (word) => word.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''), kept = new Set(); let from = 0;
  for (const word of said.split(/\s+/)) { const at = words.findIndex((one, index) => index >= from && bare(one) === bare(word)); if (at >= 0) { kept.add(at); from = at + 1; } }
  return kept;
};
/* what it comes down to: its first thought, as you said it */
const flyFirst = (words) => {
  let long = 0, end = 0;
  for (const word of words) { if (long && long + word.length > 60) break; long += word.length + 1; end += 1; if (/[.,!?;:]$/.test(word) && long > 20) break; }
  while (end > 1 && NAME_SMALL.test(words[end - 1])) end -= 1;
  return Array.from({ length: end }, (_, at) => at);
};
// On the map it goes to the point where you wrote it, else to Mind's own icon in the box; the row under the timeline is its list.
const earthNoted = (note) => {
  if (view.brain) view.brain = { ...view.brain, sel: partOf(note.place), note: null };
  earthTrips(); groundPoints(); timeVisit(isoOf(note.at), note); syncDock();
  flying = reducedMotion.matches ? null : note.id; if (flying) noteFly(note);
};
const flySpot = (id) => {
  if (earth) {
    const note = notes.find((one) => one.id === id), spot = note && whereOfNote(note)?.spot, at = spot && earthPut(earthBall(spot)), door = document.querySelector('.dock [data-door="brain"]')?.getBoundingClientRect();
    return at?.front && at.x > 0 && at.x < innerWidth - 60 && at.y > 40 && at.y < innerHeight * 0.7 ? { x: at.x + 10, y: at.y - 10 } : door ? { x: door.left, y: door.top } : null;
  }
  const one = inside ? inside.list?.find((it) => it.note === id) : names?.list.find((it) => it.id === id), at = inside ? one?.spot : one?.dot; return at ? { x: at.x + (inside ? 14 : one.dx ?? NAME_GAP), y: at.y + (inside ? -10 : one.dy ?? -NAME_TALL / 2) } : null; };
const flyEnd = () => { flying = null; document.documentElement.classList.remove('noteFlying'); document.querySelector('.noteFly')?.remove(); };
const noteFly = async (note) => {
  document.querySelector('.noteFly')?.remove();
  const id = note.id, from = document.querySelector('.dock .promptBar')?.getBoundingClientRect(), all = note.text.trim().split(/\s+/), words = all.slice(0, 44), title = shortName(note.text);
  if (!from || !title || note.locked) { flyEnd(); return; }
  const box = document.createElement('div'), room = earth ? from.left + from.width / 2 : desktopQuery.matches ? mindMid() : innerWidth / 2, wide = Math.min(520, innerWidth - 48), on = () => flying === id && box.isConnected, rest = (ms) => new Promise((done) => setTimeout(done, ms));
  box.className = 'noteFly'; box.setAttribute('aria-hidden', 'true'); box.style.width = `${wide}px`;
  box.innerHTML = words.map((word) => `<span>${esc(word)}</span>`).join(' ') + (all.length > words.length ? ' <span>…</span>' : '');
  document.body.append(box); document.documentElement.classList.add('noteFlying');
  const spans = [...box.children], tall = box.offsetHeight, x = room - wide / 2, y = earth ? Math.round(earth.stage[1] - tall / 2) : Math.round(innerHeight * (desktopQuery.matches ? 0.5 : 0.56)) - (desktopQuery.matches ? 0 : tall / 2), soft = 'cubic-bezier(0.22, 0.8, 0.26, 1)';
  box.style.left = `${x}px`; box.style.top = `${y}px`;
  /* the words that stay go to their new places, the others fade where they stand */
  const closeUp = (kept, ms) => {
    const were = spans.map((span) => span.getBoundingClientRect());
    spans.forEach((span, at) => { if (kept.has(at) || span.hidden) return; const ghost = span.cloneNode(true); Object.assign(ghost.style, { position: 'fixed', left: `${were[at].left}px`, top: `${were[at].top}px` }); ghost.className = 'out'; box.append(ghost); ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms * 0.6, fill: 'forwards' }).onfinish = () => ghost.remove(); });
    spans.forEach((span, at) => { if (!kept.has(at)) span.hidden = true; });
    spans.forEach((span, at) => { if (span.hidden) return; const now = span.getBoundingClientRect(); span.animate([{ transform: `translate(${were[at].left - now.left}px, ${were[at].top - now.top}px)` }, { transform: 'none' }], { duration: ms, easing: soft }); });
  };
  box.animate([{ transform: `translate(${from.left + 16 - x}px, ${from.top + 12 - y}px)`, opacity: 0.4 }, { opacity: 1, offset: 0.3 }, { transform: 'none', opacity: 1 }], { duration: FLY.up, easing: soft });
  const rowNow = () => document.querySelector(earth ? `.timeline .timeNote[data-id="${CSS.escape(id)}"]` : `.b3dList [data-line="${CSS.escape(id)}"]`), last = flyKept(words, title), some = new Set([...flyFirst(words), ...last]);
  await rest(FLY.up + FLY.read); if (!on()) return;
  if (note.text.trim().length > 62 && some.size > last.size) { closeUp(some, FLY.close); await rest(FLY.close + FLY.read); if (!on()) return; }
  if (last.size && last.size < spans.length) { closeUp(last, FLY.close); const first = spans.find((span) => !span.hidden); first.textContent = first.textContent.charAt(0).toUpperCase() + first.textContent.slice(1); await rest(FLY.close + 260); if (!on()) return; }
  const shown = spans.filter((span) => !span.hidden), start = shown[0]?.getBoundingClientRect(), spot = flySpot(id), row = rowNow(), side = desktopQuery.matches && row?.querySelector('.bnText, .cut')?.getBoundingClientRect(), small = 14 / 18;
  const go = (one, to) => one.animate([{ transform: 'none' }, { transform: `translate(${to.x - start.left}px, ${to.y - start.top}px) scale(${small})` }], { duration: FLY.land, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', fill: 'forwards' });
  box.style.transformOrigin = `${start.left - x}px ${start.top - y}px`;
  if (side?.width) { const twin = box.cloneNode(true); twin.classList.add('twin'); document.body.append(twin); go(twin, { x: side.left, y: side.top }).onfinish = () => { twin.remove(); if (row.isConnected) row.animate([{ background: 'color-mix(in srgb, var(--rowc, var(--clay)) 34%, transparent)' }, { background: 'transparent' }], { duration: 1100, easing: 'ease-out' }); }; }
  if (spot) go(box, spot); else box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
  await rest(FLY.land); if (on()) flyEnd();
};
for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, () => { if (flying) { flyEnd(); document.querySelector('.noteFly.twin')?.remove(); } }, { capture: true, passive: true });

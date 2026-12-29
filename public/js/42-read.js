// What you open in the brain is read in the center (Marcus, 28 Dec: "I think it should be in the center. Under should be stuff", "that's the
// secondary place to look" about the right side), and a new note flies to its place: your words, what they come down to, then only its title.

/* ---------- read in the center ---------- */
// On the phone the list already stands in the middle. On the computer a dot, a name or a link opens the note under the middle of the brain,
// outside and inside; its row at the right is only lit. The same note, drawn by the same noteLine(), so everything in it works the same.
// Writing in the list itself stays there (inList). With the timeline open the day stands in the middle already (35-timeline.js).
const reading = () => { const { brain } = view; return desktopQuery.matches && brain?.note && !brain.inList && !brain.body && !brainLive && !flying && !brief?.way /* the brief says it, one step at a time */ && time?.host !== 'brain' ? brain.note : null; };
// The mouse on a note shows it there too, without a click (Marcus, 28 Dec: "I could hover and see what I could connect it to. I don't have to
// click it"): the very same, with what it goes with. Away from it, it is gone or what you had open is back; a click makes it stay.
let peekRead = null; /* that note */
const readNow = () => (peekRead && desktopQuery.matches && view.brain && !view.brain.body && !writing && !brainLive && !flying && time?.host !== 'brain' ? peekRead : reading());
const readPeek = (id) => { if (id !== peekRead) { peekRead = id; readSync(); } };
let readUnder = null; /* the mouse is on a dot where it would stand: it stands under the mouse, nothing covers what you rest on */
let readArea = null; /* where it lies: names step aside (27-rooms.js) and the dust goes quiet, outside (body3d.js) and inside (29-inside.js) */
const readRoom = () => {
  const box = document.querySelector('.brainRead'), at = box?.firstElementChild.getBoundingClientRect();
  readArea = at?.height && !brief?.year /* never seen in the Wrap */ ? [at.left - 10, at.top - 4, at.right + 10, at.bottom + 4] : null;
  body3d?.brainRoom?.('read', inside ? null : readArea); if (inside) { if (readArea) inside.rooms.set('read', readArea); else inside.rooms.delete('read'); }
};
const readPut = (box) => {
  const x = mindMid(), wide = Math.min(560, 2 * (innerWidth - (document.documentElement.classList.contains('timeOn') ? 58 : mindWide()) - 20 - x), 2 * (x - 20)), half = Math.round(innerHeight * 0.5) + (inside ? 60 : 0), top = peekRead && readUnder && Math.abs(readUnder[0] - x) < wide / 2 + 10 ? Math.max(half, readUnder[1] + 26) : half, low = document.querySelector('.findOver, .dock .promptBar')?.getBoundingClientRect().top || innerHeight - 140;
  Object.assign(box.style, { left: `${Math.round(x - wide / 2)}px`, width: `${Math.round(wide)}px`, top: `${top}px`, maxHeight: `${Math.max(120, Math.round(low - 14 - top))}px` });
};
const readSync = () => {
  const id = readNow(), note = id && brainNotes().find((one) => one.id === id), old = document.querySelector('.brainRead');
  if (!note) { if (old) { old.classList.replace('brainRead', 'brainReadGone'); old.classList.remove('brainList'); old.inert = true; old.animate([{ opacity: 1 }, { opacity: 0 }], 160).onfinish = () => old.remove(); readRoom(); } return; }
  const box = old || document.createElement('div'), html = `${noteLine(note, true)}<button class="iconBtn readShut" data-read-shut aria-label="Close the note">${ICONS.close}</button>`, could = tieCould(note), page = html + could, was = box.dataset.read;
  if (!old) { box.className = 'brainList brainRead'; document.body.append(box); new ResizeObserver(readRoom).observe(box); }
  readPut(box);
  if (tieStill && was === id) box.page = page;
  else if (box.page !== page) {
    box.page = page; box.dataset.read = id; const top = box.scrollTop; box.innerHTML = html; if (was === id) box.scrollTop = top;
    box.querySelector('.bnNote').insertAdjacentHTML('beforeend', `${could}<div class="bnTools">${noteActs(note, true)}</div>`);
    if (was !== id && !reducedMotion.matches) box.firstElementChild.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: was ? 0 : 120, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)', fill: 'backwards' });
  }
  readRoom();
};
const readShut = () => { if (peekRead && peekRead !== view.brain?.note) { peekShow(null); readPeek(null); return true; } if (!reading() || !view.brain) return false; if (writing) finishNote(); brainGo({ ...view.brain, note: null }); return true; };
document.addEventListener('click', (event) => { if (event.target.closest?.('[data-read-shut]')) { event.preventDefault(); event.stopImmediatePropagation(); readShut(); } }, true);
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !event.target.closest?.('[contenteditable], input, textarea') && readShut()) { event.preventDefault(); event.stopImmediatePropagation(); } }, true);
addEventListener('resize', () => { const box = document.querySelector('.brainRead'); if (box) { readPut(box); readRoom(); } });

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

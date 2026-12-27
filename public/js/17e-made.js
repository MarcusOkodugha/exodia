'use strict';
// What Exodia made, and what you typed or said (Marcus, 22 Dec): a quiet dotted line under exactly the words Exodia filled
// in, changed or worked out. Tap one: it's right, pick another, type the right one, or tell Exodia what to change. Then it
// is yours and the line is gone. One mark for the notes, the brain and the map: madeWords() draws the words, madePanel()
// is what opens under them, the taps are handled here.
//
// Kept on the note: filled { 'Gdańsk': 'exodia' } for a word that Exodia put in, said for your own words where the spelling
// was fixed, moved when you chose the place yourself, dueOk when you set or agreed to the day.

/* ---------- what is Exodia's on this note ---------- */
const partAt = (note, line) => (line ? (note.lines || []).find((one) => String(one.at) === String(line)) : note);
const splitWords = (text) => String(text).match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || [];
// Words the spelling changed: [{ now, was }]. Words only taken away ("um", a correction) leave nothing to point at.
const fixedWords = (part) => {
  if (!part?.said) return [];
  const was = splitWords(part.said), now = splitWords(part.text), low = (word) => word.toLowerCase();
  if (was.length === now.length) return now.map((word, at) => ({ now: word, was: was[at] })).filter((one) => low(one.now) !== low(one.was));
  const old = new Set(was.map(low)), left = new Set(now.map(low)), gone = was.filter((word) => !left.has(low(word)));
  return now.filter((word) => !old.has(low(word))).map((word) => ({ now: word, was: gone.find((one) => slips(low(one), low(word)) < 3) })).filter((one) => one.was);
};
// The day is Exodia's when it was worked out ("on Saturday"), not when you said the date itself.
const dueSaid = (text) => { const due = dueIn(text); return due ? text.slice(due.from, due.to).trim() : ''; };
const dueMade = (note) => Boolean(note.due && !note.until && !note.under && !note.done && note.dueOk === undefined && (note.dayBy || dueSaid(note.text) && !/\d\s*(?:st|nd|rd|th)?\s+\p{L}{3}/iu.test(dueSaid(note.text))));
const placeMade = (note) => !note.moved && !note.meeting && !note.under;
const wordAt = (word, flags = 'gu') => new RegExp(`(?<![\\p{L}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, flags);

/* ---------- the mark ---------- */
// In a note's own words the mark is only a look: a tap there puts the cursor in the word like anywhere else (Marcus,
// 23 Dec), and what Exodia did to it is said on the line below. On a place or a day the mark is a button.
const madeTag = (note, kind, inside, { word = '', line = '' } = {}) => {
  const about = `data-id="${esc(note.id)}"${word ? ` data-word="${esc(word)}"` : ''}${line ? ` data-at="${line}"` : ''}`;
  return word ? `<span class="made" data-made="${kind}" ${about}>${inside}</span>` : `<span class="made" data-made="${kind}" ${about} role="button" tabindex="0" aria-label="${esc(inside.replace(/<[^>]+>/g, ''))}, by Exodia. Tap to change">${inside}</span>`;
};
// A word it isn't sure of: your word, untouched, and the offer after it. The offer is drawn by CSS, so it is never part of
// the words, never copied, and never in the way of the cursor.
const maybeTag = (note, inside, { word, line, says, to = '' }) => `<span class="maybe" data-maybe="${esc(says)}" data-id="${esc(note.id)}" data-word="${esc(word)}"${to ? ` data-to="${esc(to)}"` : ''}${line ? ` data-at="${line}"` : ''}>${inside}</span>`;
// The words of a note (or of one line in it) with the mark on Exodia's. show: how the rest is drawn.
const madeWords = (note, text = note.text, { show = esc, line = '' } = {}) => {
  const part = partAt(note, line), cut = lookShown(part, text, show), marks = new Map(), swap = view.madeSwap, offer = part && text === part.text ? offerIn(note, part) : null;
  for (const { now } of fixedWords(part)) marks.set(now, 'fix');
  for (const word of Object.keys(note.filled || {})) marks.set(word, 'word');
  if (offer) marks.set(offer.word, 'maybe');
  if (swap?.id === note.id && swap.line === String(line)) marks.set(swap.to, 'undo');
  if (!marks.size) return cut(0, text.length);
  const any = new RegExp([...marks.keys()].sort((one, two) => two.length - one.length).map((word) => wordAt(word).source).join('|'), 'gu');
  let out = '', from = 0, asked = false;
  /* never inside a link */
  const links = [...text.matchAll(/https?:\/\/\S+/g)].map((hit) => [hit.index, hit.index + hit[0].length]);
  for (const hit of text.matchAll(any)) {
    if (links.some(([start, end]) => hit.index >= start && hit.index < end)) continue;
    const [word] = hit, kind = marks.get(word), quiet = kind === 'maybe' || kind === 'undo';
    if (quiet && asked) continue;
    asked ||= quiet;
    out += (hit.index > from ? cut(from, hit.index) : '') + (quiet ? maybeTag(note, cut(hit.index, hit.index + word.length), { word, line, ...(kind === 'undo' ? { says: 'Undo' } : { says: `${offer.to}?`, to: offer.to }) }) : madeTag(note, kind, cut(hit.index, hit.index + word.length), { word, line }));
    from = hit.index + word.length;
  }
  return out + (from < text.length ? cut(from, text.length) : '');
};
const maybeButton = (note, part) => { const offer = offerIn(note, part); return offer ? `<button class="toastAct" data-maybe-take="${esc(offer.to)}" data-id="${esc(note.id)}" data-word="${esc(offer.word)}"${part === note ? '' : ` data-at="${part.at}"`} aria-label="Change ${esc(offer.word)} to ${esc(offer.to)}">${esc(offer.to)}?</button>` : ''; };
// A note on the map: the same words to write in as everywhere, and nothing around them.
const mapNote = (note, at, list) => `${noteTick(note)}<p class="tripNote noteText${(list || [note]).some(hasTick) ? ' ticks' : ''}" ${editable} data-id="${esc(note.id)}">${madeWords(note, note.text, { show: noteWords })}</p>${noteFiles(note)}${madePanel(note)}`;
const madePlace = (note, name) => (placeMade(note) ? madeTag(note, 'place', esc(name)) : esc(name));
const madeDue = (note, words) => (dueMade(note) ? madeTag(note, 'due', esc(words)) : esc(words));

/* ---------- what opens under it ---------- */
const madeInput = (at, timed) => localTime(at).slice(0, timed ? 16 : 10);
const madePanel = (note) => {
  const open = view.madeFor;
  if (open?.id !== note.id || (note.locked && !view.unlocked && view.afterNote !== note.id)) return '';
  if (open.done) return `<div class="madePanel"><p class="madeSays"><span>${esc(open.done)}</span><button class="textBtn" data-made-do="undo">Undo</button></p></div>`;
  const { kind, word } = open, part = partAt(note, open.line), was = kind === 'fix' ? fixedWords(part).find((one) => one.now === word)?.was || '' : '';
  /* about a word in the text: one line, since you can type in the word itself */
  if (word && !open.form) {
    const near = kind === 'maybe' ? offerIn(note, part) : null;
    if (kind === 'maybe' && near?.word !== word) return '';
    const does = kind === 'maybe' ? `${[near.to, near.near].filter((one, at, all) => one && one !== word && all.indexOf(one) === at).map((one) => `<button class="textBtn" data-made-do="take" data-to="${esc(one)}">${esc(one)}</button>`).join('')}${note.locked ? '' : '<button class="textBtn" data-made-do="ask">Ask Exodia</button>'}<button class="textBtn" data-made-do="keep">Keep it</button>`
      : `${kind === 'fix' ? `<button class="textBtn" data-made-do="back">Put back “${esc(was)}”</button>` : ''}<button class="textBtn" data-made-do="ok">That’s right</button>${note.locked ? '' : '<button class="textBtn" data-made-do="form">Tell Exodia</button>'}`;
    return `<div class="madePanel madeLine"><p class="madeSays"><span>${esc(open.note || (kind === 'maybe' ? `“${word}” is new to Exodia` : kind === 'fix' ? `Exodia changed “${was}”` : `Exodia filled in ${word}`))}</span></p>${open.busy ? '' : `<div class="madeDoes">${does}</div>`}</div>`;
  }
  const says = kind === 'word' ? `Exodia filled in ${word}` : kind === 'fix' ? `Exodia changed “${was}” to “${word}”` : kind === 'place' ? `Exodia put this in ${whereOf(note)}` : `Exodia read “${(note.dayBy || dueSaid(note.text)).replace(/^(?:on|by|på|till)\s+/i, '')}” as ${dueText(note)}`;
  const picks = kind === 'place' ? `<div class="notePlaces" role="group" aria-label="Put it in">${PLACES.map((place) => `<button class="chip" data-made-do="place" data-place="${place.id}" aria-pressed="${note.place === place.id}"><span class="chipFace">${dot(place.id)}${place.name}</span></button>`).join('')}</div>`
    : kind === 'due' ? `<label class="madeDay"><span>Another day</span><input type="${note.timed ? 'datetime-local' : 'date'}" value="${madeInput(note.due, note.timed)}" data-made-day></label>`
      : kind === 'fix' ? `<button class="textBtn clay" data-made-do="back">Put back “${esc(was)}”</button>` : '';
  return `<div class="madePanel"><p class="madeSays"><span>${esc(says)}</span><button class="textBtn" data-made-do="ok">That’s right</button></p>${picks}
    <form class="madeSay"><input type="text" value="${esc(open.said || '')}" placeholder="${kind === 'place' || kind === 'due' ? 'Or tell Exodia what to change' : 'Type the right one, or tell Exodia'}" aria-label="Type the right one, or tell Exodia what to change" autocomplete="off" enterkeyhint="send" maxlength="300"${open.busy ? ' readonly' : ''}><button class="madeGo" aria-label="Change it"${open.busy ? ' disabled' : ''}>${ICONS.up}</button></form>
    <p class="noteSaid madeNote" role="status">${esc(open.note || '')}</p></div>`;
};
const madeDraw = (grow = false) => {
  if (earth?.pick) earthTold();
  if (view.brain) syncBrainList(); else render();
  if (!grow) return;
  const panel = document.querySelector('.madePanel');
  /* opened behind the box: it comes up into sight */
  panel?.scrollIntoView({ block: 'nearest', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  growIn(panel);
};
const madeOpen = (mark) => {
  const { made: kind, id, word = '', at: line = '' } = mark.dataset, now = view.madeFor;
  document.activeElement?.blur?.();
  view.madeFor = now && !now.done && now.id === id && now.kind === kind && now.word === word && now.line === line ? null : { id, kind, word, line };
  if (view.brain) view.brain = { ...view.brain, note: id };
  setTimeout(() => madeDraw(Boolean(view.madeFor)), 0); /* after what you were writing is saved */
};

/* ---------- changing it ---------- */
const madeReread = (note) => {
  note.tags = tagsIn(fullText(note)); note.topic = topicAt(fullText(note), note.place);
  for (const word of Object.keys(note.filled || {})) if (!wordAt(word).test(fullText(note))) delete note.filled[word];
  if (note.filled && !Object.keys(note.filled).length) delete note.filled;
  dateNote(note);
};
// Everything goes through here: the note as it was is kept for Undo.
const madeChange = (note, change, done) => {
  const was = JSON.stringify(note);
  change(note);
  if (done && JSON.stringify(note) === was) return false;
  if (done) note.edited = Date.now();
  view.madeFor = done ? { id: note.id, done, was } : null;
  saveNotes(); madeDraw();
  return true;
};
const putWord = (note, line, from, to) => {
  const part = partAt(note, line);
  if (part.said && !fixedWords(part).some((one) => one.now === from)) part.said = part.said.replace(wordAt(from, 'iu'), () => to);
  part.text = part.text.replace(wordAt(from, 'u'), () => to);
  delete note.filled?.[from];
  madeReread(note);
};
// The word is yours now: your own words are kept as if you had written it that way.
const fixIsMine = (part, was, now) => { part.said = part.said.replace(wordAt(was, 'u'), () => now); if (part.said.toLowerCase() === part.text.toLowerCase() || !fixedWords(part).length && splitWords(part.said).length === splitWords(part.text).length) delete part.said; };
const setDue = (note, at, timed) => { for (const key of ['until', 'timedTo', 'from', 'to', 'dated', 'dayBy']) delete note[key]; if (at) Object.assign(note, { due: at, timed }); else { delete note.due; delete note.timed; } note.dueOk = dueSaid(note.text); };
const setPlace = (note, place) => { learn(note, place); note.place = place; note.moved = true; note.topic = topicAt(fullText(note), place); };
const madeRight = (note) => {
  const { kind, word, line } = view.madeFor, part = partAt(note, line);
  madeChange(note, () => {
    if (kind === 'word') { delete note.filled[word]; if (!Object.keys(note.filled).length) delete note.filled; }
    else if (kind === 'fix') { const one = fixedWords(part).find((each) => each.now === word); if (one) fixIsMine(part, one.was, one.now); }
    else if (kind === 'place') { note.moved = true; learn(note, note.place); }
    else { note.dueOk = dueSaid(note.text); delete note.dayBy; }
  });
};
const SAYS_IT = /^(?:no[,.]?\s+|nej[,.]?\s+)?(?:(?:it|that)(?:['’]s| is| was)|it should be|should be|i (?:meant|said|wrote)|det (?:var|är|ska vara)|jag (?:menade|skrev|sa))\s+/i;
const DO_WORD = /^(?:remove|delete|take|change|make|add|fix|move|put|write|skip|drop|ta|gör|ändra|flytta|lägg|skriv)(?!\p{L})/iu;
// What you typed in the panel. The phone does what it understands by itself; only the rest is asked of the AI.
const madeTell = async (note, said, asked = false) => {
  const open = view.madeFor, { kind, word, line } = open, low = fold(said);
  if (kind === 'due') {
    if (/^(?:no (?:day|date)|none|remove (?:it|the (?:day|date))|inget datum|ta bort(?: den| datumet)?)$/.test(low)) { madeChange(note, () => setDue(note, 0), 'The day is gone'); return; }
    const due = spanIn(said) ? null : dueIn(said);
    if (due) { madeChange(note, () => setDue(note, due.at, due.timed), 'Changed') || madeRight(note); return; }
  }
  if (kind === 'place') { const place = PLACES.find((one) => low.includes(fold(one.name)) || new RegExp(`\\b${one.id}s?\\b`).test(low)); if (place && wordsIn(said).length < 7) { madeChange(note, () => setPlace(note, place.id), `Now in ${place.name}`); return; } }
  if (word && !asked && !DO_WORD.test(said)) {
    const led = SAYS_IT.test(said);
    let bare = said.replace(SAYS_IT, '').replace(/[,\s]+(?:not|inte)\s.*$/i, '').replace(/[.!]+$/, '').trim();
    if (bare && splitWords(bare).length <= (led ? 4 : 3)) {
      if (/^\p{Lu}/u.test(word) && /^\p{Ll}/u.test(bare)) bare = bare[0].toUpperCase() + bare.slice(1);
      const part = partAt(note, line), one = kind === 'fix' && fixedWords(part).find((each) => each.now === word);
      if (bare === word) { madeRight(note); return; }
      madeChange(note, () => { if (one) part.said = part.said.replace(wordAt(one.was, 'u'), () => bare); putWord(note, line, word, bare); if (one && part.said.toLowerCase() === part.text.toLowerCase()) delete part.said; }, `Changed to ${bare}`);
      return;
    }
  }
  const stay = (words) => { if (view.madeFor !== open) return; open.busy = false; open.note = words; madeDraw(); };
  if (!asked) open.said = said;
  if (note.locked) { stay('A locked note stays on this device, so Exodia’s AI never reads it. Type the right word here instead.'); return; }
  open.busy = true; open.note = 'Exodia is on it…'; madeDraw();
  const part = partAt(note, line), was = part.text;
  try {
    const response = await timedFetch('/api/note-change', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ text: was, place: note.place, day: note.due ? madeInput(note.due, note.timed) : '', about: kind === 'place' ? 'its place' : kind === 'due' ? 'its day' : word, said, today: todayIso() }) }, 30000);
    const out = await response.json().catch(() => ({}));
    if (!response.ok) { stay(out.error || 'That didn’t go through. Try again.'); return; }
    const mine = notes.find((one) => one.id === note.id), here = mine && partAt(mine, line);
    if (!here || here.text !== was || mine.locked || view.madeFor !== open) return; /* you changed it meanwhile: yours stays */
    const changed = madeChange(mine, () => {
      if (typeof out.text === 'string' && out.text.trim() && out.text !== was) {
        here.text = out.text.trim(); delete here.said;
        /* words that are neither in the note nor in what you said are Exodia's */
        const known = new Set([...splitWords(was), ...splitWords(said)].map(fold));
        for (const fresh of splitWords(here.text)) if (!known.has(fold(fresh)) && fresh.length > 2) (mine.filled ||= {})[fresh] = 'exodia';
        madeReread(mine);
      }
      if (PLACES.some((place) => place.id === out.place) && out.place !== mine.place) setPlace(mine, out.place);
      if (typeof out.day === 'string' && out.day !== (mine.due ? madeInput(mine.due, mine.timed) : '')) { const at = out.day ? new Date(out.day.length > 10 ? out.day : `${out.day}T00:00`).getTime() : 0; if (!out.day || at) setDue(mine, at, out.day.length > 10); }
    }, 'Exodia changed it');
    if (!changed) stay(asked ? `Exodia would leave “${word}” as it is` : 'Nothing changed. Say it another way?');
  } catch (error) { stay(error.timedOut ? 'No answer. Try again.' : 'No internet. Try again when you have it, or type the right word.'); }
};

/* ---------- taps ---------- */
const madeNote = () => notes.find((one) => one.id === view.madeFor?.id);
const inWords = (mark) => Boolean(mark?.closest('[contenteditable]'));
const MARK = '.made:not([data-word])';
// The offer is what comes after the word, so a tap on the word itself is still a tap in the text.
const onOffer = (event) => {
  const word = event.target.closest?.('.maybe');
  if (!word) return null;
  const range = document.createRange(); range.selectNodeContents(word);
  const last = [...range.getClientRects()].at(-1);
  return last && event.clientX > last.right + 2 && event.clientY > last.top - 8 && event.clientY < last.bottom + 8 ? word : null;
};
const takeMaybe = (note, line, word, to) => {
  const was = JSON.stringify(note);
  keepWord(to); wroteNow.add(note.id);
  putWord(note, line, word, to);
  view.madeSwap = { id: note.id, line: String(line), word, to, was };
  view.madeFor = null;
  saveNotes();
  if (view.brain || earth?.pick) madeDraw(); else redraw();
};
const leaveWords = () => { const at = document.activeElement; if (at?.isContentEditable || at?.matches?.('.madeSay input')) { const open = view.madeFor; at.blur(); view.madeFor = open; } };
// Under the words, without drawing them again: the cursor stays where you put it.
const madeBeside = (mark) => {
  const text = mark?.closest('[contenteditable]'), now = view.madeFor, note = mark && notes.find((one) => one.id === mark.dataset.id);
  const next = note ? { id: note.id, kind: mark.dataset.made || 'maybe', word: mark.dataset.word, line: mark.dataset.at || '' } : null;
  if (now?.id === next?.id && now?.word === next?.word && document.querySelector('.madePanel')) return;
  document.querySelectorAll('.madePanel').forEach((panel) => panel.remove());
  view.madeFor = next;
  if (!next || !madePanel(note)) return;
  const row = text.closest('.bnNote, .noteRow'), open = row?.querySelector('.noteOpened, .bnMore');
  if (open) open.insertAdjacentHTML('beforebegin', madePanel(note)); else if (row) row.insertAdjacentHTML('beforeend', madePanel(note)); else text.insertAdjacentHTML('afterend', madePanel(note));
  growIn(document.querySelector('.madePanel'));
};
for (const kind of ['pointerdown', 'mousedown']) document.addEventListener(kind, (event) => {
  if (view.madeSwap && kind === 'pointerdown' && !onOffer(event)) view.madeSwap = null; /* gone the next time the note is drawn */
  if (event.target.closest?.(`${MARK}, .madePanel button, [data-maybe-take]`) || onOffer(event)) { if (kind === 'mousedown') event.preventDefault(); event.stopPropagation(); }
}, true);
document.addEventListener('focusout', (event) => {
  if (event.target.isContentEditable && view.madeFor?.word && !view.madeFor.busy && !view.madeFor.done && !event.relatedTarget?.closest?.('.madePanel')) view.madeFor = null;
}, true);
document.addEventListener('input', (event) => {
  const { word, id, line } = view.madeFor || {};
  if (!word || !event.target.isContentEditable || wordAt(word).test(event.target.textContent)) return;
  if ((event.target.dataset.id || event.target.dataset.text) === id && (event.target.dataset.line || '') === line) madeBeside(null);
});
document.addEventListener('click', (event) => {
  const offer = onOffer(event), take = event.target.closest?.('[data-maybe-take]');
  if (offer || take) {
    event.preventDefault(); event.stopImmediatePropagation();
    const { id, word, to = take?.dataset.maybeTake, at: line = '' } = (offer || take).dataset, note = notes.find((one) => one.id === id);
    leaveWords();
    if (note && to) takeMaybe(note, line, word, to);
    else if (note && view.madeSwap) { const back = JSON.parse(view.madeSwap.was); keepWord(view.madeSwap.word); view.madeSwap = null; madeChange(note, () => { for (const key of Object.keys(note)) delete note[key]; Object.assign(note, back); }); }
    return;
  }
  const mark = event.target.closest?.(MARK), panel = event.target.closest?.('.madePanel'), text = event.target.closest?.('.noteText, .bnText');
  if (text && inWords(text) && !panel) {
    const word = event.target.closest('.made, .maybe');
    if (getSelection()?.isCollapsed !== false) madeBeside(word && text.contains(word) ? word : null);
    return;
  }
  if (mark && !panel) { event.preventDefault(); event.stopImmediatePropagation(); madeOpen(mark); return; }
  if (!panel) return;
  const act = event.target.closest('[data-made-do]')?.dataset, note = madeNote();
  if (event.target.closest('.madeGo')) { event.stopImmediatePropagation(); return; } /* the form sends itself */
  event.stopImmediatePropagation();
  if (!act || !note || view.madeFor.busy) return;
  leaveWords();
  const { word, line } = view.madeFor;
  if (act.madeDo === 'take') { takeMaybe(note, line, word, act.to); return; }
  if (act.madeDo === 'keep') { keepWord(word); view.madeFor = null; madeDraw(); return; }
  if (act.madeDo === 'ask') { madeTell(note, `Is “${word}” misspelled, or a name that was heard wrong? Put it right from what the rest of the note is about. Leave it if you are not sure.`, true); return; }
  if (act.madeDo === 'form') { view.madeFor.form = true; madeDraw(); document.querySelector('.madeSay input')?.focus({ preventScroll: true }); return; }
  if (act.madeDo === 'ok') { if (view.madeFor.kind !== 'due' || !dayPicked()) madeRight(note); }
  else if (act.madeDo === 'place') { if (act.place === note.place) madeRight(note); else madeChange(note, () => setPlace(note, act.place), `Now in ${placeOf(act.place).name}`); }
  else if (act.madeDo === 'back') { const part = partAt(note, line), one = fixedWords(part).find((each) => each.now === word); if (one) madeChange(note, () => { keepWord(one.was); putWord(note, line, word, one.was); if (part.said?.toLowerCase() === part.text.toLowerCase()) delete part.said; }, `“${one.was}” is back`); }
  else if (act.madeDo === 'undo') { const was = JSON.parse(view.madeFor.was); madeChange(note, () => { for (const key of Object.keys(note)) delete note[key]; Object.assign(note, was); }); }
}, true);
// The day is taken when you leave the picker, never while you are still turning it.
const dayPicked = () => {
  const box = document.querySelector('[data-made-day]'), note = madeNote(), value = box?.value, at = value && new Date(value.length > 10 ? value : `${value}T00:00`).getTime();
  return Boolean(note && at && at !== note.due && value !== madeInput(note.due, note.timed) && madeChange(note, () => setDue(note, at, value.length > 10), 'Changed'));
};
document.addEventListener('focusout', (event) => { if (event.target.matches?.('[data-made-day]')) setTimeout(dayPicked, 0); else if (event.target.matches?.('.madeSay input') && !view.brain && !earth) setTimeout(() => { if (!document.activeElement?.closest?.('.madePanel')) render(); }, 0); /* what waited while you typed */ });
document.addEventListener('submit', (event) => {
  if (!event.target.matches?.('.madeSay')) return;
  event.preventDefault(); event.stopImmediatePropagation();
  const box = event.target.querySelector('input'), said = box.value.trim(), note = madeNote();
  if (!said || !note || view.madeFor.busy) return;
  box.blur();
  madeTell(note, said);
}, true);
document.addEventListener('input', (event) => { if (event.target.matches?.('.madeSay input') && view.madeFor) { event.stopPropagation(); view.madeFor.said = event.target.value; } }, true);
document.addEventListener('keydown', (event) => {
  if (event.target.matches?.('.madeSay input, [data-made-day]')) { event.stopPropagation(); if (event.key === 'Enter' && event.target.dataset.madeDay !== undefined) { event.preventDefault(); event.target.blur(); } if (event.key === 'Escape') { event.target.blur(); view.madeFor = null; madeDraw(); } return; }
  if ((event.key === 'Enter' || event.key === ' ') && event.target.matches?.(MARK)) { event.preventDefault(); event.stopImmediatePropagation(); madeOpen(event.target); }
}, true);

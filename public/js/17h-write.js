'use strict';
// Writing in a note, as in Apple's Notes (Marcus, 25 Dec): Enter is a new line, a list goes on by itself, words can be bold
// and a line bigger, and a picture goes in from the same row. One way of writing for the calendar, the map,
// the brain and the note on a training day. The box shows which note you are in, as it does for a training day; on a phone only its row of buttons
// stays, on top of the keyboard.
//
// The words are the browser's own to edit (the cursor, picking, undo, the iPhone's menu), so nothing here moves the cursor.
// Kept on the note: text as always, and look { b: [[from, to]], h: [[from, to]], of } for bold and bigger; `of` is the text
// it was made for, so words changed elsewhere (spelling, another device) keep their look.


/* ---------- how words look ---------- */
const lookOf = (part) => {
  const { look, text } = part || {};
  if (!look) return { b: [], h: [] };
  const was = look.of ?? text;
  if (was === text) return { b: look.b || [], h: look.h || [] };
  const least = Math.min(was.length, text.length);
  let head = 0, tail = 0;
  while (head < least && was[head] === text[head]) head += 1;
  while (tail < least - head && was[was.length - 1 - tail] === text[text.length - 1 - tail]) tail += 1;
  const to = (at, end) => (at <= head ? at : at >= was.length - tail ? at + text.length - was.length : end ? text.length - tail : head);
  const moved = (list) => (list || []).map(([from, until]) => [to(from), to(until, true)]).filter(([from, until]) => until > from);
  return { b: moved(look.b), h: moved(look.h) };
};
const keepLook = (part, { b, h }) => { if (b.length || h.length) part.look = { ...(b.length ? { b } : {}), ...(h.length ? { h } : {}), of: part.text }; else { part.look = undefined; delete part.look; } };
// The words from one place to another, as `show` draws them, with their look around them. A link is never cut in two.
const lookShown = (part, text, show) => {
  if (!part?.look || part.text !== text) return (from, to) => show(text.slice(from, to));
  const { b, h } = lookOf(part), links = [...text.matchAll(/https?:\/\/\S+/g)].map((hit) => [hit.index, hit.index + hit[0].length]);
  const cuts = [...new Set([...b, ...h].flat())].filter((at) => !links.some(([from, to]) => at > from && at < to)).sort((one, two) => one - two);
  const has = (list, at) => list.some(([from, to]) => at >= from && at < to);
  return (from, to) => {
    let out = '', at = from;
    for (const end of [...cuts.filter((cut) => cut > from && cut < to), to]) {
      let words = show(text.slice(at, end));
      if (has(b, at)) words = `<b>${words}</b>`;
      if (has(h, at)) words = `<font size="5">${words}</font>`;
      out += words; at = end;
    }
    return out;
  };
};

/* ---------- reading what stands in the box ---------- */
const boxRead = (box) => {
  let text = '';
  const pieces = [], b = [], h = [];
  const mark = (list, from, to) => { if (to <= from) return; if (list.at(-1)?.[1] === from) list.at(-1)[1] = to; else list.push([from, to]); };
  const add = (node, words, bold, big) => { const from = text.length; text += words; pieces.push({ node, from, length: words.length }); if (bold) mark(b, from, text.length); if (big) mark(h, from, text.length); };
  const walk = (parent, bold, big) => {
    for (const node of parent.childNodes) {
      if (node.nodeType === 3) { add(node, node.data.replace(/\u00a0/g, ' '), bold, big); continue; }
      if (node.nodeType !== 1) continue;
      if (node.matches('a.noteLink')) { add(node, node.getAttribute('href'), bold, big); continue; }
      const block = /^(DIV|P|LI|H\d)$/.test(node.tagName);
      if (node.tagName === 'BR') { if (!(parent !== box && /^(DIV|P|LI|H\d)$/.test(parent.tagName) && node === parent.lastChild)) add(node, '\n', false, false); continue; }
      if (block && node.previousSibling && !(node.previousSibling.nodeName === 'BR')) add(node, '\n', false, false);
      const weight = node.style.fontWeight, size = node.tagName === 'FONT' ? node.getAttribute('size') : '', drawn = node.style.fontSize;
      walk(node, /^(B|STRONG)$/.test(node.tagName) || (weight ? weight === 'bold' || Number(weight) > 500 : bold), size ? Number(size) > 3 : drawn ? /^(x-large|large)$/.test(drawn) || parseFloat(drawn) > 17 : big);
    }
  };
  walk(box, false, false);
  return { text, b, h, pieces };
};
// As it is saved: no empty ends.
const boxWords = (box) => {
  const { text, b, h } = boxRead(box), clean = text.trim(), off = text.length - text.trimStart().length;
  const fit = (list) => list.map(([from, to]) => [Math.max(0, from - off), Math.min(clean.length, to - off)]).map(([from, to]) => { while (to > from && clean[to - 1] === '\n') to -= 1; while (from < to && clean[from] === '\n') from += 1; return [from, to]; }).filter(([from, to]) => to > from && clean.slice(from, to).trim());
  return { text: clean, b: fit(b), h: fit(h) };
};
const spotOf = ({ pieces, text }, node, off) => {
  const same = node.nodeType === 3 && pieces.find((piece) => piece.node === node);
  if (same) return same.from + Math.min(off, same.length);
  const next = node.childNodes[off];
  for (const piece of pieces) {
    if (next ? piece.node === next || next.contains(piece.node) || next.compareDocumentPosition(piece.node) & 4 : node.compareDocumentPosition(piece.node) & 4 && !node.contains(piece.node)) return piece.from;
  }
  return text.length;
};
const pointOf = (box, { pieces }, at) => {
  for (const { node, from, length } of pieces) {
    if (node.nodeType === 3 && at >= from && at <= from + length) return [node, at - from];
    if (node.nodeType !== 3 && at <= from) return [node.parentNode, [...node.parentNode.childNodes].indexOf(node)];
  }
  return [box, box.childNodes.length];
};
const picked = (box, read) => { const chosen = getSelection(); if (!chosen.rangeCount || !box.contains(chosen.anchorNode)) return null; const one = spotOf(read, chosen.anchorNode, chosen.anchorOffset), two = spotOf(read, chosen.focusNode, chosen.focusOffset); return [Math.min(one, two), Math.max(one, two)]; };
const pick = (box, from, to = from) => { const read = boxRead(box); getSelection().setBaseAndExtent(...pointOf(box, read, from), ...pointOf(box, read, to)); };

/* ---------- bold, bigger, new lines ---------- */
const doneBy = (what, value) => { document.execCommand('styleWithCSS', false, false); return document.execCommand(what, false, value); };
const isBig = () => Number(document.queryCommandValue('fontSize')) > 3;
const makeBold = () => { doneBy('bold'); writeState(); };
// Bigger is for the whole line, as a heading in Notes; a second time is back to plain.
const makeBig = (box) => {
  const read = boxRead(box), at = picked(box, read);
  if (!at) return;
  const from = read.text.lastIndexOf('\n', at[0] - 1) + 1, stop = read.text.indexOf('\n', at[1]), to = stop < 0 ? read.text.length : stop;
  const lies = (spot) => read.h.some(([start, end]) => spot >= start && spot < end), size = (from === to ? isBig() : lies(from)) ? '3' : '5';
  if (from === to) doneBy('fontSize', size);
  else { pick(box, from, to); doneBy('fontSize', size); pick(box, ...at); }
  writeState();
};
const LIST_LINE = /^(\s*)([-•*–]|(\d{1,3})([.)]))(\s+)(.*)$/;
const lineBreak = (box) => {
  const read = boxRead(box), at = picked(box, read);
  if (!at) return;
  const from = read.text.lastIndexOf('\n', at[0] - 1) + 1, stop = read.text.indexOf('\n', at[0]), line = read.text.slice(from, stop < 0 ? undefined : stop), list = at[0] === at[1] && at[0] - from > 1 && line.match(LIST_LINE);
  if (list && !list[6].trim()) { pick(box, from, from + line.length); doneBy('delete'); return; } /* Enter on an empty point ends the list */
  const big = at[0] === from + line.length && isBig();
  doneBy('insertLineBreak');
  if (big) doneBy('fontSize', '3'); /* after a bigger line comes plain text */
  if (list && at[0] >= from + line.length - list[6].length) doneBy('insertText', `${list[1]}${list[3] ? `${Number(list[3]) + 1}${list[4]}` : list[2]}${list[5]}`);
};
let breaking = false;
document.addEventListener('beforeinput', (event) => {
  const box = event.target.closest?.(WRITES);
  if (!box) return;
  const kind = event.inputType;
  if (/^(insertParagraph|insertLineBreak)$/.test(kind) && !breaking) { event.preventDefault(); breaking = true; try { lineBreak(box); } finally { breaking = false; } }
  else if (/^format(?!Bold|FontSize|Remove)/.test(kind)) event.preventDefault(); /* only bold and bigger are kept */
  else if (kind === 'insertFromDrop') { /* dropped in: the words, never another page's look */
    const words = event.dataTransfer?.getData('text/plain'), [spot] = event.getTargetRanges?.() || [];
    if (!words) return;
    event.preventDefault();
    if (spot) getSelection().setBaseAndExtent(spot.startContainer, spot.startOffset, spot.endContainer, spot.endOffset);
    doneBy('insertHTML', esc(words));
  }
}, true);
document.addEventListener('paste', (event) => {
  const box = event.target.closest?.(WRITES), words = event.clipboardData?.getData('text/plain').replace(/\r\n?/g, '\n');
  if (!box || (notesOn() && event.clipboardData.files.length && (!words.trim() || /^https?:\S+$/.test(words.trim())))) return; /* a picture: 17g-files.js */
  event.preventDefault(); event.stopImmediatePropagation();
  doneBy('insertHTML', esc(words));
}, true);
// The keys of Notes on a Mac. Every other key is the browser's own.
const writeKey = (event, box) => {
  if (event.isComposing) return;
  const command = event.metaKey || event.ctrlKey, key = event.key.toLowerCase();
  if (event.key === 'Escape' || (command && event.key === 'Enter')) { event.preventDefault(); writeDone(box); }
  else if (command && event.shiftKey && (key === 'h' || key === 't')) { event.preventDefault(); makeBig(box); }
  else if (command && !event.shiftKey && !event.altKey && key === 'b') { event.preventDefault(); makeBold(); }
  else if (event.key === 'Tab' && !command && !event.altKey && !event.shiftKey) { event.preventDefault(); doneBy('insertText', '\t'); }
};

/* ---------- saving ---------- */
// Saved while you write, so nothing is lost if the phone closes Exodia; what follows from the words waits until you leave.
let writeFrom = null, writeTimer = 0;
const HALF_KEY = () => `exodia.notes.half.${syncState?.profile || 'new'}`;
const partOfBox = (box) => { if (box.dataset.day) { const part = dayPart(box.dataset.day); return [part, part]; } const id = box.dataset.id || box.dataset.text, note = (view.brainNotes || notes).find((one) => one.id === id); return [note, note && (box.dataset.line ? note.lines?.find((line) => String(line.at) === box.dataset.line) : note)]; };
const lookSame = (part, words) => { const now = lookOf(part); return JSON.stringify([now.b, now.h]) === JSON.stringify([words.b, words.h]); };
const writeKeep = () => {
  clearTimeout(writeTimer); writeTimer = 0;
  const box = writingIn();
  if (!box || view.sandbox) return;
  const words = boxWords(box), [note, part] = partOfBox(box);
  if (!note) { /* a new one is a note once you leave it; until then its words wait here */
    const locked = stripped(words.text).locked;
    try { if (words.text && !locked) localStorage.setItem(HALF_KEY(), JSON.stringify({ ...words, at: Date.now() })); else localStorage.removeItem(HALF_KEY()); } catch { /* it is still on the page */ }
    return;
  }
  if (!part || !words.text || (words.text === part.text && lookSame(part, words))) return;
  const was = part.text;
  part.text = words.text; keepLook(part, words); if (!part.day) note.edited = Date.now();
  if (part.day) { save(); return; }
  if (part === note) dayFollows(note, was);
  if (view.brain && box.matches('.bnText')) saveBrainNotes(); else saveNotes();
};
const halfGone = () => { try { localStorage.removeItem(HALF_KEY()); } catch { /* nothing kept */ } };
// Exodia was closed in the middle of a new note: it is a note now.
let halfNote = null;
const halfRead = () => { try { halfNote = JSON.parse(localStorage.getItem(HALF_KEY()) || 'null'); } catch { halfNote = null; } };
const halfBack = () => {
  if (!halfNote?.text || view.sandbox) return;
  if (writingIn() || !notesOn()) { setTimeout(halfBack, 3000); return; }
  const was = halfNote; halfNote = null;
  halfGone(); openNotes();
  const { noteAdd, meeting, noteFiles } = view; Object.assign(view, { noteAdd: null, meeting: null, noteFiles: null });
  const note = addNote(was.text, { onDay: false });
  note.text = was.text; delete note.said; keepLook(note, was);
  Object.assign(view, { noteAdd, meeting, noteFiles }); saveNotes(); renderSoon();
};
setTimeout(() => { halfRead(); setTimeout(halfBack, 2500); }, 0);
// Leaving the box. What it says is on the note; true when anything changed since you came.
const writeEnd = (box) => {
  clearTimeout(writeTimer); writeTimer = 0;
  const words = boxWords(box), [note, part] = partOfBox(box), from = writeFrom?.box === box ? writeFrom : null;
  if (from) writeFrom = null;
  if (!part || !words.text) return false;
  const was = from ? from.text : part.text, changed = words.text !== was, styled = !lookSame(part, words) || (from && from.look !== JSON.stringify(part.look));
  if (changed && part.day) part.text = words.text;
  else if (changed) { const kept = part.text; part.text = was; wroteOver(note, part, words.text); part.text = words.text; if (part === note) dayFollows(note, kept); }
  if (changed || styled) { keepLook(part, words); if (!part.day) note.edited = Date.now(); }
  if (changed && notesOn() && !part.day) { note.tags = tagsIn(fullText(note)); note.topic = topicAt(fullText(note), note.place); dateNote(note); }
  return changed || styled;
};
const writeDraw = (box) => { const [note, part] = partOfBox(box); if (part?.day) box.innerHTML = lookShown(part, part.text, noteWords)(0, part.text.length); else if (part) box.innerHTML = box.matches('.bnText') ? madeWords(note) : box.dataset.line ? lineWords(note, part) : madeWords(note, part.text, { show: noteWords }); };
const writeDone = (box) => { if (box.matches('.bnText')) { finishNote(); return; } if (box.dataset.day) { box.blur(); return; } keepEdit(true); if (box.closest('.noteRow')?.id === `note-${view.noteOpen2}`) view.noteOpen2 = null; /* done with it: it closes, as in the mind */ box.blur(); };
document.addEventListener('focusin', (event) => {
  const box = event.target.closest?.(WRITES);
  if (box && writeFrom?.box !== box) { const [, part] = partOfBox(box); writeFrom = { box, text: part?.text || '', look: JSON.stringify(part?.look) }; }
  writeRow();
}, true);
document.addEventListener('focusout', (event) => { if (event.target.closest?.(WRITES)) setTimeout(writeRow, 0); });
document.addEventListener('input', (event) => { if (!event.target.closest?.(WRITES)) return; if (!writeTimer) writeTimer = setTimeout(writeKeep, 900); writeSeen(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) writeKeep(); });
addEventListener('pagehide', writeKeep);

/* ---------- the row of buttons, in the box ---------- */
const writeTools = () => '<button class="roundBtn soft writeBtn" data-write="big" aria-pressed="false" aria-label="Bigger">Aa</button><button class="roundBtn soft writeBtn" data-write="bold" aria-pressed="false" aria-label="Bold"><b>B</b></button>' + (partOfBox(writingIn())[0] ? `<button class="roundBtn soft writeBtn writeOut" data-write="delete" aria-label="Delete the note">${ICONS.trash}</button>` : '');
/* Delete takes the whole note the box names, however long it is and whichever of its lines you are in (Marcus, 26 Dec: "I want to delete the whole thing. There's no easy way") */
const doneIcon = () => ICONS.check.replace('width="14" height="14" viewBox="0 0 24 24"', 'width="20" height="20" viewBox="0 0.25 24 24"'); /* the one Done, where the box speaks and sends and where a day's pencil stood */
const writeEnds = () => `<div class="promptButtons"><button class="roundBtn send writeDone" data-write="done" aria-label="Done">${doneIcon()}</button></div>`;
const writeOut = (box) => {
  const [note] = partOfBox(box);
  if (note?.day) { box.textContent = ''; box.blur(); return; } /* the day takes it from here, with its own Undo */
  if (box.matches('.bnText')) leaveNote();
  box.blur();
  if (note) noteGone(note);
};
/* the same chip as for a training day being edited (otherChip in 11-dock.js); its × leaves the note */
const writeNow = () => {
  const box = writingIn(), [note] = box ? partOfBox(box) : [];
  if (!box) return '';
  const [kind, label] = note?.day ? ['Editing', `Note · ${dayLabel(note.day)}`] : note ? ['Editing', note.text.split('\n')[0].slice(0, 120)] : ['New note', ''];
  return `<div class="contextChip noteNow"><span class="contextKind">${kind}</span><span class="contextLabel">${esc(label)}</span></div>`;
};
let writeShown = false;
const writeRow = () => {
  const box = writingIn(), dock = document.querySelector('.dock'), prompt = dock?.querySelector('.prompt');
  if (!prompt || (!box && !writeShown)) return;
  writeShown = Boolean(box);
  dock.classList.toggle('noteWriting', writeShown);
  prompt.querySelector('.noteNow')?.remove();
  if (box) { prompt.querySelector('.hint')?.insertAdjacentHTML('beforebegin', writeNow()); const now = prompt.querySelector('.noteNow .contextLabel'); now?.classList.toggle('cut', now.scrollWidth > now.clientWidth + 1); }
  syncDock(); fitKeyboard(); writeState();
};
const writeState = () => {
  const box = writingIn(), big = document.querySelector('.dock [data-write="big"]');
  if (!box || !big) return;
  big.setAttribute('aria-pressed', String(isBig()));
  document.querySelector('.dock [data-write="bold"]').setAttribute('aria-pressed', String(document.queryCommandState('bold')));
};
document.addEventListener('selectionchange', () => { if (writeShown && writingIn()) { writeState(); writeSeen(); } });
// The line you write on stays above the row of buttons.
const writeSeen = () => requestAnimationFrame(() => {
  const box = writingIn(), chosen = getSelection();
  if (!box || !chosen.rangeCount || !document.documentElement.classList.contains('notePad')) return;
  const range = chosen.getRangeAt(0).cloneRange(); range.collapse(false);
  const spot = range.getClientRects()[0] || range.startContainer.childNodes?.[range.startOffset]?.getBoundingClientRect?.() || (box.childNodes.length ? null : box.getBoundingClientRect());
  const over = spot ? spot.bottom + 24 - document.querySelector('.dock').getBoundingClientRect().top : 0;
  if (over > 1) (scrollerOf(box) || window).scrollBy({ top: over, behavior: 'instant' });
});
// The note the + goes to: the one you are in, else the one the box adds to.
const writePlus = () => {
  const box = writingIn();
  if (!box) { if (view.noteAdd && !view.draft.trim()) { filePick(view.noteAdd); return true; } return false; }
  let [note] = partOfBox(box);
  if (note?.day) { filePick(`day-${note.day}`); return true; }
  if (!note && boxWords(box).text) note = leaveNote();
  filePick(note?.id || '');
  return true;
};
document.addEventListener('mousedown', (event) => { if (writingIn() && event.target.closest?.('.dock .plusBtn, .dock [data-write], .dock .promptBar, .bnTools')) event.preventDefault(); }, true); /* the cursor and the keyboard stay */
document.addEventListener('click', (event) => {
  const tool = event.target.closest?.('[data-write]'), box = writingIn();
  if (tool) {
    event.preventDefault(); event.stopImmediatePropagation();
    if (!box) return;
    if (tool.dataset.write === 'done') writeDone(box); else if (tool.dataset.write === 'delete') writeOut(box); else if (tool.dataset.write === 'bold') makeBold(); else makeBig(box);
  } else if (event.target.closest?.('.dock .plusBtn') && notesOn() && writePlus()) { event.preventDefault(); event.stopImmediatePropagation(); }
}, true);
// From a note straight to the box: what you type there is added to it, unless it is a set. Left empty, it is let go again.
document.addEventListener('pointerdown', (event) => {
  const box = event.target.id === 'draft' && notesOn() && writingIn(), [note] = box ? partOfBox(box) : [];
  if (note && !note.day && !view.draft.trim() && !view.editContext) { view.decide = null; view.noteAdd = note.id; view.noteAddAuto = true; brainHint(); }
}, true);
const addLetGo = () => { if (view.noteAddAuto && !deciding()) { view.noteAdd = null; view.noteAddAuto = false; return true; } return false; };
document.addEventListener('focusout', (event) => { if (event.target.id === 'draft' && view.noteAddAuto) setTimeout(() => { if (document.activeElement?.id !== 'draft' && !view.draft.trim() && !document.hidden && document.hasFocus() && addLetGo()) render(); }, 250); });
window.addEventListener('hashchange', addLetGo);

/* ---------- a tap beside the words ---------- */
// The cursor goes to the nearest letter, as in Notes, also from the space around a note.
// The first tap into a note never leaves the cursor before its first letter (Marcus, 28 Dec: "sometimes my cursor goes to the left side of the E,
// which is so annoying"): there it goes after the last word. Once you are in the note it goes exactly where you tap.
let writeWasIn = null;
document.addEventListener('pointerdown', () => { writeWasIn = document.activeElement; }, true);
document.addEventListener('click', (event) => {
  const box = event.target.closest?.('.noteText[contenteditable], .bnText'), picked = getSelection();
  if (!box || box === writeWasIn || document.activeElement !== box || !picked.isCollapsed || !box.contains(picked.anchorNode)) return;
  const before = document.createRange(); before.selectNodeContents(box); before.setEnd(picked.anchorNode, picked.anchorOffset);
  if (!before.toString()) writeAtEnd(box);
}, true);
// A tap beside, on nothing that does something itself, is Done (Marcus, 29 Dec: "we don't have to even click done ... click on the side or something").
document.addEventListener('click', (event) => {
  const box = writeWasIn?.closest?.(WRITES), { target } = event;
  if (!box || box.matches('.bnText') || !event.isTrusted || !getSelection().isCollapsed || target.closest?.('.noteRow, .dayWords, .dock, .asideIn, button, a, input, textarea, select, label, canvas, [role="button"], [data-action], [contenteditable]')) return;
  if (document.activeElement === box) writeDone(box);
  if (view.noteOpen2 && box.dataset.id === view.noteOpen2) { view.noteOpen2 = null; render(); }
});
const writeAt = (box, x, y) => {
  const room = box.getBoundingClientRect(), at = [Math.max(room.left + 1, Math.min(room.right - 1, x)), Math.max(room.top + 2, Math.min(room.bottom - 2, y))];
  if (y > room.bottom || x < room.left - 1) { writeAtEnd(box); return; } /* beside the words: after the last one, never before the first letter (Marcus, 28 Dec) */
  box.focus({ preventScroll: true });
  const spot = document.caretPositionFromPoint?.(...at), range = spot ? null : document.caretRangeFromPoint?.(...at), node = spot?.offsetNode || range?.startContainer;
  if (node && box.contains(node)) getSelection().collapse(node, spot ? spot.offset : range.startOffset); else writeAtEnd(box);
};
const BESIDE = 'button, a, input, [contenteditable], [data-action], .noteFiles, .madePanel, .tiePanel, .tieCould, .ownRows, .bnTools, .bnMore, .bnLinks, .decision, .decideEnd';
const wordsBeside = (event) => {
  if (event.defaultPrevented || event.button || event.target.closest?.(BESIDE) || getSelection()?.isCollapsed === false) return null;
  return event.target.closest?.('.noteFace, .noteLineRow')?.querySelector('.noteText') || event.target.closest?.('.dayNote')?.querySelector('.dayWords') || (writingIn() && event.target.closest?.('.brainList .bnNote')?.querySelector('.bnText')) || null;
};
/* at the press: leaving the note you were in draws the page, and the click would find nothing left to land on */
for (const kind of ['mousedown', 'click']) document.addEventListener(kind, (event) => { const words = wordsBeside(event); if (!words || (kind === 'click' && words === writingIn())) return; if (kind === 'mousedown') event.preventDefault(); writeAt(words, event.clientX, event.clientY); });

/* ---------- the note on a training day ---------- */
// It lives on the day itself (session.note, and noteLook for bold and bigger). The same words in the mind (a note with onDay)
// follow when they change here, and the other way round. Its pictures are that note's.
const dayPart = (date) => (sessionFor(date) ? {
  day: date,
  get text() { return sessionFor(date)?.note || ''; },
  set text(words) { const session = sessionFor(date); if (!session) return; dayTold(date, session.note || '', words); if (words) session.note = words; else delete session.note; },
  get look() { return sessionFor(date)?.noteLook; },
  set look(look) { const session = sessionFor(date); if (!session) return; if (look) session.noteLook = look; else delete session.noteLook; }
} : null);
const dayNotesOf = (date) => (notesOn() ? notes.filter((note) => note.onDay === date && !note.locked) : []);
const dayTold = (date, was, now) => {
  const note = was !== now && dayNotesOf(date).find((one) => one.text && was.includes(one.text));
  if (!note) return;
  const from = was.indexOf(note.text), before = was.slice(0, from), after = was.slice(from + note.text.length);
  const words = now.startsWith(before) && now.endsWith(after) && now.length > before.length + after.length ? now.slice(before.length, now.length - after.length).trim() : '';
  if (words && words !== note.text) { note.text = words; note.edited = Date.now(); delete note.said; saveNotes(); }
};
const dayFollows = (note, was) => {
  const session = !note.locked && was && note.text !== was && note.onDay && sessionFor(note.onDay);
  if (session && session.note?.includes(was)) { session.note = session.note.replace(was, () => note.text); save(); }
};
const dayPictures = (date) => dayNotesOf(date).map(noteFiles).join('');
// The note its pictures lie in: the one with these words, else one made for them.
const dayHome = (date) => {
  const words = sessionFor(date)?.note || '', was = dayNotesOf(date).find((note) => note.files?.length || (note.text && words.includes(note.text)));
  if (was) return was.id;
  const note = wholeNote({ id: newId(), at: date === todayIso() ? Date.now() : new Date(`${date}T12:00`).getTime(), text: words || `Pictures from ${dayLabel(date)}`, place: 'training', topic: topicAt(words, 'training'), tags: tagsIn(words), moved: true, onDay: date });
  notes.unshift(note); saveNotes();
  return note.id;
};
// Taken away with its day's note, and back with it when you tap Undo.
let dayGone = null; /* { date, note } */
const dayBack = () => { const words = dayGone && sessionFor(dayGone.date)?.note; if (!words) return; const { date, note } = dayGone; dayGone = null; if (dayNotesOf(date).length) return; if (!words.includes(note.text)) note.text = words; notes.unshift(note); saveNotes(); };
// The page is drawn when you leave the words, but never between a press and its release: the button would be gone under it.
let pressOn = false;
const dayDrawn = () => { if (!pressOn) { render(); return; } addEventListener('pointerup', () => setTimeout(render, 0), { once: true }); };
document.addEventListener('pointerdown', () => { pressOn = true; }, true);
for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, () => { pressOn = false; }, true);
document.addEventListener('focusout', (event) => {
  const box = event.target.closest?.('.dayWords');
  if (!box || !box.isConnected) return;
  const date = box.dataset.day, session = sessionFor(date), words = boxWords(box).text, had = writeFrom?.box === box ? writeFrom.text : session?.note || '';
  if (view.noteNew === date) view.noteNew = null;
  if (!words) {
    writeFrom = null; clearTimeout(writeTimer); writeTimer = 0;
    if (session?.note) { const same = dayNotesOf(date).find((note) => note.text === session.note && !note.files?.length && !note.lines?.length); if (same) { dayGone = { date, note: same }; notes = notes.filter((note) => note !== same); saveNotes(); } }
    if (session?.note) changeWithUndo(`Removed the note ${onDay(date)}`, () => { delete session.note; delete session.noteLook; }, 'Remove note');
  } else {
    if (writeEnd(box)) { save(); if (words !== had) addLog('Note', [`Note ${onDay(date)}: ${words.length > 60 ? `${words.slice(0, 60)}…` : words}`], { manual: true, tap: true, merge: `note:${date}` }); }
    if (words !== had && notesOn() && brainOn() && !view.sandbox) dayHome(date); /* it is in the brain too, like every note (Marcus, 26 Dec: one way) */
    writeDraw(box);
  }
  setTimeout(() => { if (!writingIn()) dayDrawn(); }, 0);
});
document.addEventListener('keydown', (event) => { const box = event.target.closest?.('.dayWords'); if (box) { event.stopPropagation(); writeKey(event, box); } }, true);
// + Note on a day you edit: the cursor in its note.
const dayWrite = (date) => {
  const find = () => document.querySelector(`#session-${date} .dayWords, .dayWords[data-day="${date}"]`);
  if (!find()) { view.noteNew = date; view.open.add(date); render(); }
  const box = find();
  if (box) { writeAtEnd(box); if (!padUp()) box.scrollIntoView({ block: 'nearest' }); }
};

'use strict';
// A tree, chart or outline in a picture, drawn as branches under its note (Marcus, 26 Dec: "It would be good if it visualized it somehow";
// he picked branches over the picture alone and over boxes). A line under a note can say how deep it stands: line.deep, 0 for a trunk. The
// lines stay ordinary lines: you tap one and write (17b-notes.js draws them, 17h-write.js keeps them).
//
// A new picture that holds a tree is drawn by itself once the picture is read (31-memory.js). One you already have: "Draw as branches" under
// the note. Read by the AI at Cloudflare alone (noteTree in src/worker.js), never a locked note's. No line of yours is lost: what the picture
// doesn't say stays under the branches, and Undo puts everything back.

const treeOf = (note) => Boolean(note?.lines?.some((line) => Number.isInteger(line.deep)));
// The rails in front of a line: one for every branch that goes on below it, and the bend it hangs from itself.
const treeRails = (lines, index) => {
  const { deep = 0 } = lines[index];
  if (!deep) return '';
  const goesOn = (level) => { for (const { deep: next = 0 } of lines.slice(index + 1)) { if (next < level) return false; if (next === level) return true; } return false; };
  let out = '';
  for (let level = 1; level <= deep; level += 1) if (goesOn(level)) out += `<i class="treeRail" style="--at:${level}"></i>`;
  return `${out}<i class="treeBend" style="--at:${deep}"></i>`;
};
// "Yes: …" and "No: …" say which way a branch goes: that word in the note's own colour.
const TREE_SAID = /^(yes|no|ja|nej)(?=[\s:,.–-]|$)[:,.]?/i;
const treeWords = (html) => html.replace(TREE_SAID, (said) => `<span class="treeSaid">${said}</span>`);

/* ---------- read out of a picture ---------- */
const treePlain = (text) => fold(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// The branches first, then your own lines that the picture doesn't say. A line counts as said when nearly all its words are in the picture.
const treeInto = (note, found) => {
  const said = new Set(found.flatMap(({ text }) => treePlain(text).split(' '))), last = Math.max(note.at, ...(note.lines || []).map((line) => line.at));
  const mine = (note.lines || []).filter((line) => { const words = treePlain(line.text).split(' ').filter(Boolean); return line.look || line.files || words.filter((word) => said.has(word)).length < words.length * 0.9; });
  let at = Math.max(last, Date.now() - found.length - 1);
  note.lines = [...found.map(({ deep, text }) => ({ at: (at += 1), text, deep })), ...mine.map((line) => { const { deep, ...rest } = line; return rest; })];
  note.edited = Date.now(); note.tags = tagsIn(fullText(note)); note.topic = topicAt(fullText(note), note.place);
};
const treeAsk = async (file) => {
  const row = await fileRow(file), image = row && await pictureOf(new Blob([row.bytes], { type: row.type }));
  if (!image) return null;
  const picture = await pictureSent(image, 1536, 0.85);
  const response = picture && await timedFetch('/api/note-picture', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ picture, tree: true }) }, 60000);
  if (!response?.ok) return null;
  const out = await response.json(), lines = (out.lines || []).filter((line) => line.text);
  return lines.length > 2 && lines.some((line) => line.deep) ? { title: out.title || '', lines } : null;
};
const treePic = (note) => (notesOn() && noteSyncOn() && !note.locked && !treeOf(note) && !note.meeting ? note.files?.find((file) => isPic(file) && (file.kind !== 'memory' || note.lines?.length)) : null);
let treeBusy = '';
const treeDraw = async (id, byYou) => {
  const from = NOTES_KEY(), here = () => (from === NOTES_KEY() ? notes.find((note) => note.id === id && !note.locked) : null), file = here() && treePic(here());
  if (!file || treeBusy) return;
  treeBusy = id;
  if (byYou) { view.toast = { kind: 'rep', title: 'Reading the picture…', undo: false, redo: false, text: 'The branches come under the note' }; clearTimeout(view.toastTimer); redraw(); }
  let found = null; try { found = await treeAsk(file); } catch { /* said below */ }
  treeBusy = '';
  if (!byYou) for (let i = 0; i < 600 && (view.brain || writingIn() || Date.now() - lastUserAt < 700); i++) await new Promise((done) => setTimeout(done, 500)); /* never under a finger or while you write */
  else for (let i = 0; i < 600 && writingIn(); i++) await new Promise((done) => setTimeout(done, 500));
  const note = here();
  if (!note || treeOf(note) || (!byYou && note.lines?.length)) return;
  if (!found) {
    if (byYou) { view.toast = { kind: 'rep', title: navigator.onLine ? 'No branches found in that picture' : 'That needs internet', text: 'Your note is as it was' }; view.toastTimer = setTimeout(() => clearToast(), 6000); redraw(); }
    return;
  }
  const was = { lines: note.lines, text: note.text, edited: note.edited, tags: note.tags, topic: note.topic };
  if (found.title && note.text === filesName(note.files)) note.text = found.title;
  treeInto(note, found.lines); saveNotes();
  if (byYou) { view.treeWas = { id, was }; view.toast = { kind: 'rep', title: 'Drawn as branches', undo: true, treeBack: true }; clearTimeout(view.toastTimer); view.toastTimer = setTimeout(() => clearToast(), 8000); }
  if (view.brain) syncBrainList();
  redraw();
};
const treeBack = () => {
  const { id, was } = view.treeWas || {}, note = notes.find((one) => one.id === id);
  view.toast = null; view.treeWas = null;
  if (note) { Object.assign(note, was, { edited: Date.now() }); if (!was.lines) delete note.lines; saveNotes(); }
  render();
};
document.addEventListener('click', (event) => {
  const { noteTree } = event.target.closest?.('[data-note-tree]')?.dataset || {};
  if (!noteTree) return;
  event.preventDefault(); event.stopImmediatePropagation();
  const box = writingIn(); if (box) { if (box.matches('.bnText')) leaveNote(); box.blur(); }
  treeDraw(noteTree, true);
}, true);

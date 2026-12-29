'use strict';
// Your notes on all your devices (Marcus's yes, 22 Dec): each note is saved in Exodia's database and fetched on your other
// devices. A locked note never leaves the device it was locked on: locking one that was already saved erases its words there.
//
// The device's own list stays the one you see and write in, so notes work without internet and saving never waits.
// What the server has is remembered per note: u its version, f how the note looked then, t its words then. A note that looks
// different is sent; sent holds its words on the way there until the answer comes. A note that is gone without being deleted here (storage cleared) is fetched again, never deleted.
const NOTESYNC_KEY = () => `exodia.notesync.${syncState?.profile || 'new'}`;
const noteSyncOn = () => notesOn() && Boolean(view.isAdmin || (view.launched || []).includes('notes')) && Boolean(syncState?.profile) && !view.sandbox;
/* everyone else's notes stay on the device they were written on while a typed name still opens a log (notesTravel in src/worker.js) */
const noteTravels = () => noteSyncOn() && Boolean(view.isAdmin || (view.launched || []).includes('notesync'));
const noteSyncRead = () => { try { const kept = JSON.parse(localStorage.getItem(NOTESYNC_KEY()) || '{}'); return { cursor: kept.cursor || 0, met: kept.met || 0, had: kept.had || {}, gone: kept.gone || {}, sent: kept.sent || {} }; } catch { return { cursor: 0, met: 0, had: {}, gone: {}, sent: {} }; } };
const noteSyncWrite = (kept) => { try { localStorage.setItem(NOTESYNC_KEY(), JSON.stringify(kept)); return true; } catch { return false; } };
// Each device reads flights and places out of the words by itself, so those stay out.
// Memories came on 26 Dec: a device still on an older version doesn't know the place, so it travels as a thought with its zone beside it.
const noteToSend = (note) => { const { trip, tripNo, zone, ...rest } = note; return rest.place === 'memories' ? { ...rest, place: 'thoughts', zone: 'memories' } : rest; };
const noteArrived = ({ zone, ...rest }) => (zone === 'memories' && rest.place === 'thoughts' ? { ...rest, place: 'memories' } : rest);
// How a note looks, whatever order its fields came in; days and hours are written from `due` and `at` on every device.
const notePrint = (note) => { const { date, time, ...rest } = noteToSend(note); if (rest.due) { delete rest.from; delete rest.to; } return fingerprint(JSON.stringify(Object.keys(rest).sort().filter((key) => rest[key] !== undefined).map((key) => [key, rest[key]]))); };
// A list Claude sends has the same ids on every device: one that was changed, locked or deleted elsewhere never comes twice.
const noteKnown = (id) => notes.some((note) => note.id === id) || (noteTravels() && Boolean(noteSyncRead().had[id]));
const NOTE_ID = /^[\w-]{1,64}$/;

/* ---------- what changed here ---------- */
let noteIdsWere = null, noteSyncTimer = 0, noteSyncing = null;
// After every save: a note that was in the list and no longer is was deleted here.
const noteSaved = () => {
  if (!noteTravels()) { if (noteSyncOn()) filesSoon(); return; }
  const key = NOTES_KEY(), ids = new Set(notes.map((note) => note.id));
  if (noteIdsWere?.key === key) {
    const lost = [...noteIdsWere.ids].filter((id) => !ids.has(id)), back = [...ids].filter((id) => !noteIdsWere.ids.has(id));
    if (lost.length || back.length) { const kept = noteSyncRead(); for (const id of lost) if (kept.had[id]) kept.gone[id] = 1; for (const id of back) delete kept.gone[id]; noteSyncWrite(kept); }
  }
  noteIdsWere = { key, ids };
  clearTimeout(noteSyncTimer);
  noteSyncTimer = setTimeout(syncNotes, 900);
  filesSoon();
};
const noteChanges = (kept) => {
  const changes = [], here = new Set(notes.map((note) => note.id));
  for (const id of Object.keys(kept.gone)) if (!here.has(id) && kept.had[id] && kept.had[id].f !== null) changes.push({ id, base: kept.had[id].u, data: null });
  for (const note of [...notes].reverse()) {
    const had = kept.had[note.id];
    if (!NOTE_ID.test(note.id)) continue;
    if (note.locked) { if (had && had.f && had.f !== 'locked') changes.push({ id: note.id, base: had.u, locked: true, t: fingerprint(note.text) }); continue; }
    const f = notePrint(note);
    if (had?.f === f) continue;
    const data = noteToSend(note);
    if (JSON.stringify(data).length > 60000) continue;
    changes.push({ id: note.id, base: had?.u || 0, data, f, t: fingerprint(note.text) });
  }
  return changes.slice(0, 60);
};

/* ---------- what other devices changed ---------- */
// Both sides wrote on the same note: nothing you wrote is dropped. Lines from both; if both changed the words, yours stay
// and the other version becomes a line under it. Never what says nothing new (Marcus, 27 Dec: "Why do we say it two times?"): Exodia closed
// before the answer came, so the words this device had sent itself (own) came back as if someone else wrote them.
const noteMerged = (mine, theirs, had, own = []) => {
  const lines = new Map([...(theirs.lines || []), ...(mine.lines || [])].map((line) => [line.at, line]));
  const merged = { ...theirs, ...mine, at: Math.min(mine.at || theirs.at, theirs.at || mine.at), ...(mine.edited || theirs.edited ? { edited: Math.max(mine.edited || 0, theirs.edited || 0) } : {}) };
  if (mine.text !== theirs.text) {
    if (had?.t && fingerprint(mine.text) === had.t) { merged.text = theirs.text; for (const key of ['said', 'due', 'timed', 'until', 'timedTo', 'from', 'to', 'dated', 'tags', 'topic', 'look']) { delete merged[key]; if (theirs[key] !== undefined) merged[key] = theirs[key]; } }
    else if (fingerprint(theirs.text) !== had?.t && !own.includes(fingerprint(theirs.text)) && ![...lines.values()].some((line) => line.text === theirs.text)) lines.set(Date.now() + lines.size, { at: Date.now() + lines.size, text: theirs.text });
  }
  if (mine.files || theirs.files) { const read = new Map((theirs.files || []).map((file) => [file.id, file])); for (const file of mine.files || []) read.set(file.id, { ...read.get(file.id), ...file }); merged.files = [...read.values()]; } /* what one device read in a picture stays */
  if (lines.size) merged.lines = [...lines.values()].sort((one, two) => one.at - two.at);
  return onceOnly(merged);
};
const noteBecomes = (note, next) => { const { trip, tripNo } = note; for (const key of Object.keys(note)) delete note[key]; Object.assign(note, next, trip ? { trip } : {}, tripNo !== undefined ? { tripNo } : {}); return wholeNote(note); };
const takeNoteRows = (rows, cursor) => {
  const kept = noteSyncRead();
  let changed = false;
  const first = !kept.met;
  for (const { id, seq, data } of rows) {
    const had = kept.had[id], mine = notes.find((note) => note.id === id);
    if (!NOTE_ID.test(id) || (had && had.u >= seq)) continue;
    if (data === null) {
      /* a listed note this device never sent, deleted elsewhere, goes too unless something was added to it here */
      if (mine && !mine.locked && (had ? had.f === notePrint(mine) : id.startsWith('letter-') && !mine.lines && !mine.said)) { notes = notes.filter((note) => note !== mine); changed = true; }
      kept.had[id] = { u: seq, f: null };
      delete kept.gone[id];
      continue;
    }
    if (data.locked) {
      if (mine && !mine.locked) { mine.locked = true; changed = true; }
      kept.had[id] = { u: seq, f: 'locked', t: mine ? fingerprint(mine.text) : null };
      delete kept.gone[id];
      continue;
    }
    if (typeof data.text !== 'string') continue;
    const theirs = noteArrived({ ...data, id });
    if (mine?.locked && had?.f !== 'locked') { kept.had[id] = { u: seq, f: 'words' }; continue; } /* locked here just now: the words there go next */
    if (mine) {
      const locked = mine.locked;
      if (locked && fingerprint(mine.text) !== had.t && mine.text !== theirs.text) { mine.id = newId(); notes.push(wholeNote(theirs)); } /* unlocked elsewhere, changed here: yours stays locked, as its own note */
      else if (locked || had?.f === notePrint(mine)) noteBecomes(mine, theirs);
      else noteBecomes(mine, noteMerged(mine, theirs, had, kept.sent[id]));
    } else {
      /* written or pasted on both devices before they knew of each other: one note */
      const twin = first && notes.find((note) => !note.locked && !kept.had[note.id] && note.text === theirs.text && (note.date || '') === (theirs.date || ''));
      if (twin) { for (const note of notes) if (note.under === twin.id) note.under = id; noteBecomes(twin, noteMerged(twin, theirs, null)); twin.id = id; } else notes.push(wholeNote(theirs));
    }
    changed = true;
    delete kept.gone[id]; delete kept.sent[id];
    kept.had[id] = { u: seq, f: notePrint(wholeNote(theirs)), t: fingerprint(theirs.text) };
  }
  kept.cursor = Math.max(kept.cursor, cursor);
  kept.met = 1;
  if (changed) {
    notes.sort((one, two) => two.at - one.at);
    noteIdsWere = null; /* these came and went by themselves, not by a tap here */
    saveNotes();
    /* only when the list itself is safely kept does the device count as having it */
    let safe = false;
    try { safe = JSON.parse(localStorage.getItem(NOTES_KEY()) || '[]').length === notes.length; } catch { safe = false; }
    if (!safe) return false;
  }
  noteSyncWrite(kept);
  return changed;
};

// Nothing moves while you look: what another device wrote shows when you open Exodia or change page, never under your
// finger. Until then it waits here, and is fetched again if Exodia closes first.
let noteWaiting = null, noteTouched = false;
const notesArrive = (redraw = true) => {
  if (!noteWaiting || noteWaiting.key !== NOTES_KEY() || !noteTravels()) { noteWaiting = null; return; }
  const { rows, cursor } = noteWaiting;
  noteWaiting = null;
  if (!takeNoteRows(rows, cursor)) return;
  respell(); lateTries = 0; lateToDay();
  if (redraw) renderSoon();
};
for (const kind of ['pointerdown', 'keydown']) document.addEventListener(kind, () => { noteTouched = true; }, { capture: true, passive: true });
window.addEventListener('hashchange', () => { if (!editing()) notesArrive(false); });

/* ---------- the round trip ---------- */
const syncNotes = async (leaving = false) => {
  clearTimeout(noteSyncTimer);
  if (!noteTravels() || !navigator.onLine) return;
  if (noteSyncing) { if (!leaving) noteSyncTimer = setTimeout(syncNotes, 1500); return; }
  openNotes();
  const key = NOTES_KEY();
  if (noteIdsWere?.key !== key) noteIdsWere = { key, ids: new Set(notes.map((note) => note.id)) };
  const kept = noteSyncRead(), here = new Set(notes.map((note) => note.id));
  let lost = false;
  for (const [id, had] of Object.entries(kept.had)) if (!here.has(id) && !kept.gone[id] && had.f && had.f !== 'locked' && had.f !== 'words') { delete kept.had[id]; lost = true; }
  if (lost) { kept.cursor = 0; noteSyncWrite(kept); }
  /* the first time, a device looks at what is there before it sends, so the same note never comes twice */
  const changes = kept.met ? noteChanges(kept) : [];
  for (const { id, data, t } of changes) if (data) kept.sent[id] = [...(kept.sent[id] || []).filter((one) => one !== t), t].slice(-6);
  if (changes.length) noteSyncWrite(kept);
  let again = false;
  noteSyncing = (async () => {
    const body = JSON.stringify({ since: kept.cursor, changes: changes.map(({ id, base, data, locked }) => ({ id, base, ...(locked ? { locked: true } : { data }) })) });
    const response = await timedFetch('/api/notes', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body, ...(leaving && body.length < 60000 ? { keepalive: true } : {}) }, 25000);
    if (!response.ok || key !== NOTES_KEY()) return;
    const { saved = {}, rows = [], cursor = 0 } = await response.json();
    if (key !== NOTES_KEY()) return;
    const now = noteSyncRead();
    let sent = 0;
    for (const change of changes) {
      if (!saved[change.id]) continue;
      sent += 1;
      now.had[change.id] = { u: saved[change.id], f: change.locked ? 'locked' : change.data ? change.f : null, t: change.t }; delete now.sent[change.id];
      if (!change.data && !change.locked) delete now.gone[change.id];
    }
    noteSyncWrite(now);
    noteWaiting = { key, rows, cursor };
    const shows = rows.some((row) => !(now.had[row.id]?.u >= row.seq));
    if (!shows) { now.cursor = Math.max(now.cursor, cursor); now.met = 1; noteSyncWrite(now); noteWaiting = null; }
    else if (!noteTouched && !editing() && !view.brain && !view.composer) notesArrive();
    const then = noteSyncRead();
    again = (sent > 0 || !kept.met) && Boolean(then.met) && noteChanges(then).length > 0;
  })().catch(() => {}).finally(() => { noteSyncing = null; if (again) noteSyncTimer = setTimeout(syncNotes, 300); });
  return noteSyncing;
};
/* what the list holds from the start, so a note deleted in the first second counts as deleted */
setTimeout(() => { if (!noteTravels()) return; openNotes(); noteIdsWere ||= { key: NOTES_KEY(), ids: new Set(notes.map((note) => note.id)) }; }, 0);
setTimeout(syncNotes, 1500);
setInterval(() => { if (!document.hidden) syncNotes(); }, 60000);
window.addEventListener('online', () => syncNotes());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (noteTravels() && noteChanges(noteSyncRead()).length) syncNotes(true); return; }
  noteTouched = false;
  if (!editing()) notesArrive();
  syncNotes();
});

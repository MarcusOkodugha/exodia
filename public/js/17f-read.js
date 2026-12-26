'use strict';
// Exodia reads a note once more after it has landed (Marcus, 23 Dec: "land as fast as possible, be as smart as possible"):
// a name heard wrong, the right place, the day it is about. The note is saved and in its place before any of this; no
// internet, a slow or an empty AI changes nothing. What it changes carries the usual mark (17e-made.js).
//
// Sent: the words of that one note, once, to the AI at Cloudflare (noteRead in src/worker.js). Never a locked note, never a
// link, never a note the phone already understands. What you typed is never changed, only offered; what you said is put
// right, since you never saw it written.

const READ_KEY = () => `exodia.notes.read.${syncState?.profile || 'new'}`;
let readList = null, readFor = '', readTimer = 0, readBusy = false, saidAloud = false;
const toRead = () => { if (readFor !== READ_KEY()) { readFor = READ_KEY(); try { readList = JSON.parse(localStorage.getItem(readFor) || '[]'); } catch { readList = []; } if (!Array.isArray(readList)) readList = []; } return readList; };
const keepRead = () => { try { localStorage.setItem(READ_KEY(), JSON.stringify(readList)); } catch { /* this visit only */ } };
const taughtPlace = (text) => { const map = learned(); return wordsIn(text).some((word) => map[word]); };
// The phone understood it all by itself: a to-do, typed, with only words it knows.
const readClear = (note) => (note.moved || TODO_START.test(note.text)) && splitWords(note.text).every((word) => knownWord(word.toLowerCase()));
const readSoon = (note, spoken = false) => {
  if (!notesOn() || !noteSyncOn() || note.locked || note.trip || note.text.length > 1500 || splitWords(note.text).length < 2 || (earthOn() && flightLine(note.text)) || (!spoken && readClear(note))) return;
  const today = `${todayIso()} `, count = Number((localStorage.getItem('exodia.notes.readToday') || '').split(today)[1]) || 0;
  if (count >= 120) return; /* the free amount is shared with the mic */
  try { localStorage.setItem('exodia.notes.readToday', today + (count + 1)); } catch { return; }
  toRead().push({ id: note.id, text: note.text, spoken, at: Date.now(), tries: 0, next: 0 });
  readList = readList.slice(-30); keepRead(); readStep(0);
};
const readStep = (wait) => { clearTimeout(readTimer); readTimer = setTimeout(readNext, wait); };
const readNext = async () => {
  if (readBusy || !notesOn()) return;
  if (!noteSyncOn()) { if (toRead().length) readStep(15000); return; }
  const from = READ_KEY(), list = toRead(), drop = (one) => { readList = toRead().filter((each) => each !== one); keepRead(); };
  for (const one of [...list]) {
    const note = notes.find((each) => each.id === one.id);
    if (!note || note.locked || note.text !== one.text || Date.now() - one.at > DAY) drop(one); /* gone, locked, or yours by now */
    else if (one.out && readQuiet(note, one)) { drop(one); readTake(note, one); }
  }
  const one = navigator.onLine && toRead().find((each) => !each.out && each.next <= Date.now());
  if (one) {
    readBusy = true;
    try {
      const response = await timedFetch('/api/note-read', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ text: one.text.replace(/https?:\/\/\S+/g, '…'), spoken: one.spoken, today: todayIso() }) }, 25000);
      if (response.ok) one.out = await response.json(); else throw new Error(String(response.status));
    } catch { one.tries += 1; one.next = Date.now() + [15000, 120000, 1200000][one.tries - 1]; if (one.tries > 3) drop(one); }
    readBusy = false;
    if (from === READ_KEY()) keepRead();
  }
  const left = toRead();
  if (left.length) readStep(left.some((each) => each.out) || left.some((each) => !each.out && each.next <= Date.now()) ? 400 : 15000);
};
// Nothing changes under a finger, while you write, or in the part of the brain you are looking at.
const readQuiet = (note, { out }) => {
  if (document.hidden || writingIn() || view.madeFor || turn || veilBusy || Date.now() - lastUserAt < 700 || document.activeElement?.matches?.('.madePanel input')) return false;
  const leaves = view.brain && !view.brain.body && typeof view.brain.sel === 'number' && readPlace(note, out) && partOf(note.place) === view.brain.sel;
  return !leaves;
};
const readPlace = (note, { place }) => (place && place !== note.place && place !== 'training' && note.place !== 'training' && !note.moved && !note.meeting && !note.project && note.place !== 'memories' && !surePlace(note.text) && !note.until && !/(?<!\p{L})exodia(?!\p{L})/iu.test(note.text) && !TODO_START.test(note.text) && !taughtPlace(note.text) ? place : '');
// Only a word that sounds like the one it replaces: a slip or two, never another word.
const soundsLike = (from, to) => { const bare = (word) => fold(word).replace(/[^\p{L}\p{N}]/gu, ''), one = bare(from), two = bare(to), far = slips(one, two); return far < 3 && far <= Math.max(one.length, two.length) / 2; };
const readTake = (note, { out, spoken }) => {
  const was = JSON.stringify(note), place = readPlace(note, out);
  for (const { from, to, sure } of out.fixes || []) {
    const [stood] = note.text.match(wordAt(from, 'iu')) || [];
    if (!stood || stood === to || mine().has(stood.toLowerCase()) || !soundsLike(stood, to)) continue;
    const same = fold(stood) === fold(to);
    /* typed, not sure, or a name with its capital: it is only offered */
    if (!spoken || !sure || (/^\p{Lu}/u.test(stood) && !note.text.startsWith(stood))) { if (!same) (note.offers ||= {})[stood] = to; continue; }
    if (!same) note.said ||= note.text;
    note.text = note.text.replace(wordAt(stood, 'u'), () => to);
    if (!same && note.said) for (const word of splitWords(to)) if (!fixedWords(note).some((one) => one.now === word) && !wordAt(word, 'iu').test(note.said)) (note.filled ||= {})[word] = 'exodia';
  }
  if (place) { note.place = place; note.topic = topicAt(fullText(note), place); }
  if (out.day && !note.due && !note.until && note.dueOk === undefined && !note.under) { const timed = out.day.length > 10, at = new Date(timed ? out.day : `${out.day}T00:00`).getTime(); if (at) Object.assign(note, { due: at, timed, from: out.day, dayBy: out.dayWords }); }
  if (JSON.stringify(note) === was) return;
  madeReread(note);
  saveNotes(); noteMap?.changed();
  if (!view.brain) renderQuiet();
};
window.addEventListener('online', () => readStep(500));
document.addEventListener('visibilitychange', () => { if (!document.hidden) readStep(800); });
setTimeout(() => readStep(0), 4000);

/* ---------- the mic knows your names ---------- */
// Names in your own notes (never a locked one's), so the mic hears "Kang" and not "can".
const voiceNames = () => {
  if (!notesOn()) return [];
  const count = new Map(), add = (name) => count.set(name, (count.get(name) || 0) + 1);
  for (const note of notes.slice(0, 200)) if (!note.locked) { note.tags?.forEach((tag) => add(tag.name)); for (const [, name] of fullText(note).matchAll(/(?<=[\p{Ll},]\s)(\p{Lu}\p{Ll}{2,})/gu)) if (!DAYNAMES.test(name)) add(name); }
  return [...count].sort((one, two) => two[1] - one[1]).slice(0, 30).map(([name]) => name);
};

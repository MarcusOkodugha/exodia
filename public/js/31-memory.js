'use strict';
// Memories (Marcus, 26 Dec): an old picture or note comes back in Mind now and then, as in Google Photos. Betas `brain` and
// `notes`. A memory is at least thirty days old: by the day you wrote or the picture shows, the day the camera kept, or the
// day of the note. A to-do, a project, a receipt or a locked note never comes back.
//
// memoryToday() is the one way to pick a memory; the morning brief asks it too. It gives { note, file, when, ago, said } or
// null, and the same one all day on this device.
//
// Pictures are read by the AI at Cloudflare (/api/note-picture in src/worker.js), with Marcus's yes: what is in it and when it
// is from. It gets a small copy, without where it was taken, once, a while after the note is saved; saving never waits. Never a
// locked note's. On the file: taken (the camera's day), sees (a few words), when ("1998", "2019-07" or a day), kind (memory or
// document), read (1 when it is done).
const MEMORY_OLD = 30, MEMORY_REST = 60, MEMORY_EVERY = 3; /* days: old enough, before the same one comes again, between two in Mind */
const memoryOn = () => brainOn() && notesOn();

/* ---------- when it is from ---------- */
const PAST_MONTH = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, maj: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12, spring: 4, våren: 4, summer: 7, sommaren: 7, autumn: 10, fall: 10, hösten: 10, winter: 1, vintern: 1, christmas: 12, julen: 12 };
const PAST_NAMES = 'jan(?:uar[yi])?|feb(?:ruar[yi])?|mar(?:ch|s)?|apr(?:il)?|may|maj|june?|juni|july?|juli|aug(?:ust[i]?)?|sept?(?:ember)?|o[ck]t(?:ober)?|nov(?:ember)?|dec(?:ember)?';
const PAST_DAY = new RegExp(`(?<!\\p{L})(?:(\\d{1,2})(?:st|nd|rd|th|:e)?\\s+(?:of\\s+)?(${PAST_NAMES})|(${PAST_NAMES})\\s+(\\d{1,2})(?:st|nd|rd|th)?),?\\s+((?:19|20)\\d\\d)(?!\\d)`, 'iu');
const PAST_PART = new RegExp(`(?<!\\p{L})(${PAST_NAMES}|spring|våren|summer|sommaren|autumn|fall|hösten|winter|vintern|christmas|julen)\\s+(?:of\\s+|in\\s+)?((?:19|20)\\d\\d)(?!\\d)`, 'iu');
const PAST_YEAR = /(?<!\p{L})(?:in|from|since|back in|year|året|från|sedan|år)\s+((?:19|20)\d\d)(?![\d.,]|\s*(?:kg|kr|sek|m|km|kcal|x|×))/iu;
// A day in the past that your own words say: "14 July 2019", "summer 2019", "from 1998". As much of it as you said.
const pastSaid = (text) => {
  const now = todayIso(), right = (when) => (when && when <= now.slice(0, when.length) && when >= '1900' ? when : '');
  const iso = text.match(/(?<!\d)((?:19|20)\d\d)-(\d\d)-(\d\d)(?!\d)/);
  if (iso && isoDate(new Date(+iso[1], iso[2] - 1, +iso[3])) === iso[0]) return right(iso[0]);
  const day = text.match(PAST_DAY), month = (name) => PAST_MONTH[name.toLowerCase()] || PAST_MONTH[name.toLowerCase().slice(0, 3)];
  if (day) { const at = `${day[5]}-${pad(month(day[2] || day[3]))}-${pad(day[1] || day[4])}`; if (isoDate(parseIso(at)) === at) return right(at); }
  const part = text.match(PAST_PART);
  if (part) return right(`${part[2]}-${pad(month(part[1]))}`);
  return right(text.match(PAST_YEAR)?.[1] || '');
};
// What a note's words say comes first, then what the picture shows, the camera's day, and the day of the note.
const memoryWhen = (note, file = null) => pastSaid(fullText(note)) || file?.when || file?.taken || (noteOn(note).iso <= todayIso() ? noteOn(note).iso : isoOf(note.at));
const memoryDays = (when) => { const [year, month = 12, day = 28] = when.split('-').map(Number); return Math.round((parseIso(todayIso()) - new Date(year, month - 1, day)) / 86400000); }; /* counted from the end of what is said, never more than it is */
const agoSaid = (when) => {
  const [year, month, day] = when.split('-').map(Number), [thisYear, thisMonth, thisDay] = todayIso().split('-').map(Number), many = (count, word) => `${count} ${word}${count === 1 ? '' : 's'} ago`;
  if (!month) return many(thisYear - year, 'year');
  const months = (thisYear - year) * 12 + thisMonth - month - (day && day > thisDay ? 1 : 0);
  return months >= 12 ? many(Math.floor(months / 12), 'year') : many(Math.max(1, months), 'month');
};
const whenSaid = (when) => { const [year, month, day] = when.split('-').map(Number); return [day, month && CAL_MONTHS[month - 1], year].filter(Boolean).join(' '); };

/* ---------- which one ---------- */
const MEMORY_KEY = () => `exodia.memories.${syncState?.profile || 'new'}`;
const memoriesKept = () => { try { return { shown: {}, ...JSON.parse(localStorage.getItem(MEMORY_KEY()) || '{}') }; } catch { return { shown: {} }; } };
const memoriesKeep = (kept) => { try { localStorage.setItem(MEMORY_KEY(), JSON.stringify(kept)); } catch { /* it may come once more */ } };
const memoryOf = (note) => {
  if (!note || note.locked || note.done || note.meeting || note.under || ['todo', 'work'].includes(note.place)) return null;
  const file = (note.files || []).find((one) => isPic(one) && one.kind !== 'document') || null;
  if (!file && (note.files?.length || note.place === 'training' || (note.text.replace(/https?:\/\/\S+/g, '').match(/\p{L}{2,}/gu) || []).length < 3)) return null;
  const when = memoryWhen(note, file);
  return memoryDays(when) >= MEMORY_OLD ? { note, file, when, ago: agoSaid(when), said: whenSaid(when) } : null;
};
/* the same day in another year, or the same day in another month: to the day only when the day is known */
const memoryYearly = ({ when }) => when.length === 10 && when.slice(5) === todayIso().slice(5);
const memoryToday = () => {
  if (!memoryOn() || view.sandbox) return null;
  openNotes();
  const kept = memoriesKept(), today = todayIso();
  if (kept.day === today) { const same = memoryOf(notes.find((note) => note.id === kept.id)); if (same) return same; }
  const all = notes.map(memoryOf).filter(Boolean);
  if (!all.length) return null;
  const since = ({ note }) => (kept.shown[note.id] ? memoryDays(kept.shown[note.id]) : 9999), chance = ({ note }) => parseInt(fingerprint(`${today}${note.id}`).slice(-5), 36) % 100;
  const worth = (one) => (memoryYearly(one) ? 1000 : 0) + (one.file ? 60 : 0) + chance(one);
  const rested = all.filter((one) => since(one) >= MEMORY_REST), pick = (rested.length ? rested : all).sort((one, other) => (rested.length ? worth(other) - worth(one) : since(other) - since(one)))[0];
  Object.assign(kept, { day: today, id: pick.note.id, fresh: rested.length > 0 }); kept.shown[pick.note.id] = today;
  for (const id of Object.keys(kept.shown)) if (memoryDays(kept.shown[id]) > 400) delete kept.shown[id];
  memoriesKeep(kept);
  return pick;
};
// Mind shows one now and then: every third day, on the very day a year or more later, and never one you saw lately. It is
// decided when you go in, so nothing comes or goes while you are there.
const memoryForMind = () => {
  if (!memoryOn() || view.sandbox) return null;
  const kept = memoriesKept(), today = todayIso();
  if (kept.away === today) return null;
  const one = memoryToday(), now = memoriesKept();
  if (!one || !now.fresh || !(kept.mind === today || !kept.mind || memoryDays(kept.mind) >= MEMORY_EVERY || memoryYearly(one))) return null;
  if (now.mind !== today) memoriesKeep({ ...now, mind: today });
  return one;
};

/* ---------- how it looks ---------- */
const memoryWords = ({ note, file }) => (file?.sees && note.text === filesName(note.files) ? file.sees : note.text);
const memoryCard = () => {
  const one = view.memory && memoryOf(notes.find((note) => note.id === view.memory.note.id));
  if (!one || view.brain?.note === one.note.id) return '';
  const { note, file, ago, said } = one, part = BRAIN_PARTS[partOf(note.place)] || BRAIN_PARTS[0];
  return `<div class="bnMemory${file ? ' pic' : ''}" style="--rowc:var(${part.color})">${file ? `<button class="bnMemoryPic" data-file-open="${esc(file.id)}" data-note="${esc(note.id)}" aria-label="Open the picture"><note-pic data-file="${esc(file.id)}"></note-pic></button>` : ''}<button class="bnMemoryGo" data-memory="${esc(note.id)}"><b>${ago}</b><span>${esc(memoryWords(one))}</span><em class="num">${said}</em></button>${noteSpot(note)}<button class="bnMemoryX" data-memory-away aria-label="Put this memory away">${ICONS.close}</button></div>`;
};
document.addEventListener('click', (event) => {
  const hit = event.target.closest?.('[data-memory], [data-memory-away]');
  if (!hit || !view.brain) return;
  event.preventDefault(); event.stopImmediatePropagation();
  if (hit.dataset.memory) { const note = notes.find((one) => one.id === hit.dataset.memory); if (note) brainTo(note); return; }
  memoriesKeep({ ...memoriesKept(), away: todayIso() }); view.memory = null;
  const card = hit.closest('.bnMemory'), gone = () => { card.remove(); frontAt = null; syncBrainList(); };
  if (reducedMotion.matches) gone(); else card.animate([{ height: `${card.offsetHeight}px`, opacity: 1 }, { height: '0px', opacity: 0, marginBottom: '0px' }], { duration: 220, easing: 'ease' }).onfinish = gone;
}, true);

/* ---------- pictures, read once ---------- */
// The camera's own day, from the picture as you chose it (Exif, in a JPEG or an iPhone's HEIC). Read on the phone.
const takenOf = async (blob) => {
  try {
    const bytes = new Uint8Array(await blob.slice(0, 1048576).arrayBuffer()), looks = new DataView(bytes.buffer);
    let at = -1;
    for (let i = 0; i < bytes.length - 20; i++) if (bytes[i] === 69 && bytes[i + 1] === 120 && bytes[i + 2] === 105 && bytes[i + 3] === 102 && !bytes[i + 4] && !bytes[i + 5]) { const order = looks.getUint16(i + 6); if (order === 0x4949 || order === 0x4d4d) { at = i + 6; break; } }
    if (at < 0) return '';
    const small = looks.getUint16(at) === 0x4949, find = (from, tag) => { const count = looks.getUint16(at + from, small); for (let i = 0; i < count; i++) { const row = at + from + 2 + i * 12; if (looks.getUint16(row, small) === tag) return looks.getUint32(row + 8, small); } return 0; };
    const more = find(looks.getUint32(at + 4, small), 0x8769), text = more && find(more, 0x9003);
    const day = text ? String.fromCharCode(...bytes.subarray(at + text, at + text + 10)).replace(/:/g, '-') : '';
    return /^(19|20)\d\d-\d\d-\d\d$/.test(day) && isoDate(parseIso(day)) === day && day <= todayIso() ? day : '';
  } catch { return ''; } /* cut off, or no such picture */
};
// A smaller copy for the AI. Drawn again, so nothing the camera wrote goes along.
const pictureSent = async (image, most, quality) => {
  const { naturalWidth: w, naturalHeight: h } = image, scale = Math.min(1, most / Math.max(w, h)), small = await drawn(image, [0, 0, w, h], w * scale, h * scale, quality);
  return small ? new Promise((done) => { const reader = new FileReader(); reader.onload = () => done(String(reader.result).split(',')[1]); reader.onerror = () => done(''); reader.readAsDataURL(small); }) : '';
};
const PICS_A_DAY = 40; /* on this device: the free amount is shared with the mic and the notes */
let picsTimer = 0, picsBusy = false;
const picsTries = new Map();
const picsSoon = (wait = 2500) => { clearTimeout(picsTimer); picsTimer = setTimeout(picsNext, wait); };
const picsNext = async () => {
  if (picsBusy || !memoryOn() || !noteSyncOn() || !navigator.onLine || document.hidden) return;
  openNotes();
  const from = NOTES_KEY(), today = `${todayIso()} `, count = Number((localStorage.getItem('exodia.notes.picsToday') || '').split(today)[1]) || 0;
  if (count >= PICS_A_DAY) return;
  const next = notes.filter((note) => !note.locked).flatMap((note) => (note.files || []).map((file) => [note, file])).find(([, file]) => isPic(file) && !file.read && !making.has(file.id) && (picsTries.get(file.id) || 0) < 3);
  if (!next) return;
  const [{ id: noteId }, { id }] = next;
  const here = () => { const note = from === NOTES_KEY() && notes.find((one) => one.id === noteId); return note && !note.locked ? [note, note.files?.find((one) => one.id === id)] : []; };
  picsBusy = true; picsTries.set(id, (picsTries.get(id) || 0) + 1);
  let wait = 2500;
  try {
    const row = await fileRow(next[1]), image = row && await pictureOf(new Blob([row.bytes], { type: row.type }));
    if (!image) { wait = 20000; return; }
    const taken = next[1].taken || await takenOf(new Blob([row.bytes])), picture = await pictureSent(image, 896, 0.8), [note] = here();
    if (!note || !picture) return; /* locked or gone meanwhile: nothing is sent */
    localStorage.setItem('exodia.notes.picsToday', today + (count + 1));
    const words = note.text === filesName(note.files) ? '' : fullText(note).replace(/https?:\/\/\S+/g, '…').slice(0, 600);
    const response = await timedFetch('/api/note-picture', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ picture, words, today: todayIso(), written: isoDate(new Date(note.at)) }) }, 40000);
    if (!response.ok) throw new Error(String(response.status));
    const out = await response.json();
    for (let i = 0; i < 600 && (view.brain || writingIn() || Date.now() - lastUserAt < 700); i++) await new Promise((done) => setTimeout(done, 500)); /* never under a finger or while you write */
    const [now, file] = here();
    if (!file) return;
    Object.assign(file, { read: 1, ...(taken ? { taken } : {}), ...(out.sees ? { sees: out.sees } : {}), ...(out.when ? { when: out.when } : {}), kind: out.kind === 'document' ? 'document' : 'memory' });
    memoryPlace(now); saveNotes();
    if (out.tree && !now.lines?.length) treeDraw(now.id, false); /* a tree or chart: drawn as branches (36-tree.js) */
  } catch { wait = 60000; } finally { picsBusy = false; picsSoon(wait); }
};
// Old pictures belong in Memories, once Mind has that part. Only a note that Exodia placed by itself, never one you moved.
const memoryPlace = (note) => { if (partOf('memories') >= 0 && !note.moved && !view.brain && ['finds', 'thoughts'].includes(note.place) && note.files?.some(isPic) && memoryOf(note)) note.place = 'memories'; };
setTimeout(() => picsSoon(0), 12000);
window.addEventListener('online', () => picsSoon());
document.addEventListener('visibilitychange', () => { if (!document.hidden) picsSoon(5000); });

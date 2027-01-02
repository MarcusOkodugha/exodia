'use strict';
// Pictures and files in a note, as in iPhone Notes (Marcus, 23 Dec): chosen, pasted or dropped, in a new note or one you
// have. The file is kept on the phone first (IndexedDB), so it lands at once and opens without internet; a copy goes to
// Exodia's own storage at Cloudflare for your other devices (/api/note-file). Never a locked
// note's: locking takes the copy away again, once this phone holds the file itself. A picture is read once by the AI at
// Cloudflare, so it can come back as a memory (Marcus's yes, 26 Dec; 31-memory.js); any other file never meets an AI.
//
// On the note: files [{ id, name, type, size, w, h, and for a picture what 31-memory.js adds }]. A picture keeps its place on the page from the first frame.

const FILE_LIMIT = 24 * 1048576, FILE_KEEP = 7 * DAY;
const PIC_TALL = 148; /* px, as in notes.css */
const isPic = (file) => /^image\//.test(file.type || '');
const picShape = (file) => Math.max(0.75, Math.min(1.9, file.w && file.h ? file.w / file.h : 1));

/* ---------- kept on the phone ---------- */
let fileBase = null;
const filesOpen = () => (fileBase ||= new Promise((done, fail) => {
  const open = indexedDB.open('exodia-files', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('files', { keyPath: 'id' });
  open.onsuccess = () => { open.result.onclose = () => { fileBase = null; }; done(open.result); };
  open.onerror = () => { fileBase = null; fail(open.error); };
}));
const filesDo = async (mode, act) => {
  const base = await filesOpen();
  return new Promise((done, fail) => {
    const deal = base.transaction('files', mode), asked = act(deal.objectStore('files'));
    deal.oncomplete = () => done(asked.result); deal.onerror = () => fail(deal.error); deal.onabort = () => fail(deal.error);
  });
};
const filePut = (row) => filesDo('readwrite', (store) => store.put(row));
const fileGet = (id) => filesDo('readonly', (store) => store.get(id)).catch(() => null);
const fileForget = (id) => filesDo('readwrite', (store) => store.delete(id)).catch(() => {});
// have: on this phone. up: a copy is at Cloudflare. drop: its copy has to go. lost: in no note since then.
const FILES_KEY = () => `exodia.notefiles.${syncState?.profile || 'new'}`;
const filesKept = () => { let kept = {}; try { kept = JSON.parse(localStorage.getItem(FILES_KEY()) || '{}'); } catch { /* starts over */ } return { have: {}, up: {}, drop: {}, lost: {}, ...kept }; };
const filesKeep = (change) => { const kept = filesKept(); change(kept); try { localStorage.setItem(FILES_KEY(), JSON.stringify(kept)); } catch { /* the next round finds out again */ } };

/* ---------- making a picture small enough ---------- */
const drawn = (image, [x, y, w, h], width, height, quality) => new Promise((done) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width)); canvas.height = Math.max(1, Math.round(height));
  const pen = canvas.getContext('2d');
  pen.fillStyle = 'white'; pen.fillRect(0, 0, canvas.width, canvas.height); pen.imageSmoothingQuality = 'high';
  pen.drawImage(image, x, y, w, h, 0, 0, canvas.width, canvas.height);
  canvas.toBlob((blob) => { canvas.width = 0; done(blob); }, 'image/jpeg', quality);
});
const pictureOf = async (blob) => {
  const url = URL.createObjectURL(blob), image = new Image();
  try { await new Promise((done, fail) => { image.onload = done; image.onerror = fail; image.src = url; }); return image.naturalWidth ? image : null; } catch { return null; } finally { setTimeout(() => URL.revokeObjectURL(url), 20000); }
};
// A video's own first picture, so a clip from a workout stands among the pictures and not as a name in a list (Marcus, 2 Jan).
const clipOf = (blob) => new Promise((done) => {
  const url = URL.createObjectURL(blob), video = document.createElement('video'), end = (answer) => { clearTimeout(late); video.removeAttribute('src'); video.load(); URL.revokeObjectURL(url); done(answer); }, late = setTimeout(() => end(null), 8000);
  Object.assign(video, { muted: true, playsInline: true, preload: 'auto' });
  video.onerror = () => end(null); video.onloadeddata = () => { video.currentTime = Math.min(0.1, (video.duration || 1) / 2); };
  video.onseeked = async () => { const w = video.videoWidth, h = video.videoHeight; if (!w || !h) { end(null); return; } const shape = picShape({ w, h }), cutW = Math.min(w, h * shape), cutH = Math.min(h, w / shape), tall = Math.min(PIC_TALL * 3, cutH), small = await drawn(video, [(w - cutW) / 2, 0, cutW, cutH], tall * shape, tall, 0.8).catch(() => null); end(small ? { w, h, long: Math.round(video.duration) || 0, small: await small.arrayBuffer() } : null); };
  video.src = url;
});
const isClip = (file) => /^video\//.test(file.type || '') && file.w > 0, looksPic = (file) => isPic(file) || isClip(file);
// The small one on the page is cut the way it is shown: the top of a tall screenshot, the middle of a wide one.
const smallOf = async (image) => {
  const w = image.naturalWidth, h = image.naturalHeight, shape = picShape({ w, h }), cutW = Math.min(w, h * shape), cutH = Math.min(h, w / shape), tall = Math.min(PIC_TALL * 3, cutH);
  return (await drawn(image, [(w - cutW) / 2, 0, cutW, cutH], tall * shape, tall, 0.8))?.arrayBuffer() || null;
};
const newFile = () => `f${[...crypto.getRandomValues(new Uint8Array(12))].map((byte) => byte.toString(16).padStart(2, '0')).join('')}`;
const SHOWN_AS_IS = /^image\/(jpeg|png|webp|gif)$/;
// First its name and shape, which takes no time, so it has its place at once; then the work.
const fileMet = async (picked) => {
  const looks = /^image\//.test(picked.type) || /\.(heic|heif|jpe?g|png|webp|gif)$/i.test(picked.name), image = looks ? await pictureOf(picked) : null;
  if (picked.size > FILE_LIMIT && !image) throw new Error(`${picked.name} is ${Math.round(picked.size / 1048576)} MB. A note takes files up to 24 MB.${/^video\//.test(picked.type) ? ' Trim the video first.' : ''}`);
  const clip = /^video\//.test(picked.type) ? await clipOf(picked) : null;
  const type = image && !SHOWN_AS_IS.test(picked.type) ? 'image/jpeg' : !image && looks ? 'application/octet-stream' : picked.type || 'application/octet-stream'; /* a kind this browser can't show is kept as a file */
  return { image, clip, meta: { id: newFile(), name: String(picked.name || 'Picture').slice(0, 120), type, size: picked.size, ...(image ? { w: image.naturalWidth, h: image.naturalHeight } : clip ? { w: clip.w, h: clip.h, long: clip.long } : {}) } };
};
const fileMade = async (picked, { image, clip, meta }) => {
  const taken = image ? await takenOf(picked) : ''; /* before it is made smaller: that takes the camera's day away */
  let blob = picked, { type, w, h } = meta;
  if (image && type !== 'image/gif' && (picked.size > 700000 || picked.type !== type)) {
    const scale = Math.min(1, 2800 / Math.max(w, h)), smaller = await drawn(image, [0, 0, w, h], w * scale, h * scale, 0.86);
    if (smaller && (smaller.size < picked.size || picked.type !== type)) { blob = smaller; type = 'image/jpeg'; w = Math.round(w * scale); h = Math.round(h * scale); }
  }
  if (blob.size > FILE_LIMIT) throw new Error(`${meta.name} is ${Math.round(blob.size / 1048576)} MB. A note takes files up to 24 MB.`);
  try { await filePut({ id: meta.id, type, name: meta.name, bytes: await blob.arrayBuffer(), small: image ? await smallOf(image) : clip?.small || null }); } catch { throw new Error('This phone has no room for the file, so it is not in the note.'); }
  filesKeep((kept) => { kept.have[meta.id] = 1; });
  return { type, size: blob.size, ...(image ? { w, h } : {}), ...(taken ? { taken } : {}) };
};

/* ---------- into a note ---------- */
// While you write in the note: its pictures under the words, and nothing else is touched.
const filesUnder = (id) => {
  const note = notes.find((one) => one.id === id), text = writingIn(), row = text?.closest('.noteRow, .bnNote') || text?.parentElement;
  if (note && text?.dataset.day) { if (note.onDay !== text.dataset.day) return; while (row.nextElementSibling?.matches('.noteFiles')) row.nextElementSibling.remove(); row.insertAdjacentHTML('afterend', dayPictures(note.onDay)); return; }
  if (!note || (text.dataset.id || text.dataset.text) !== id) return;
  const old = row.querySelector('.noteFiles'), html = noteFiles(note), next = row.querySelector('.madePanel, .noteOpened, .bnMore, .bnTools');
  if (old) old.outerHTML = html; else if (html) (next ? next.insertAdjacentHTML('beforebegin', html) : row.insertAdjacentHTML('beforeend', html));
};
const filesDraw = () => { if (earth?.pick) earthTold(); if (view.brain) { syncBrainList(); render(); } else redraw(); };
const filesName = (files) => { const pics = files.filter(isPic).length; return files.length === 1 && !pics ? files[0].name.replace(/\.[a-z0-9]{1,6}$/i, '').replace(/_+/g, ' ').trim() || 'File' : pics === files.length ? (pics === 1 ? 'Picture' : `${pics} pictures`) : `${files.length} files`; };
// id: the note they go in. None: they wait in the box for words, or just ↑.
const filesTake = async (picked, id = '') => {
  if (id.startsWith('day-')) id = dayHome(id.slice(4));
  const from = NOTES_KEY();
  view.status = '';
  let failed = '';
  const met = [];
  for (const one of picked.slice(0, FILE_MAX)) {
    let file;
    try { file = await fileMet(one); } catch (error) { failed = error.message; continue; }
    if (from !== NOTES_KEY()) return;
    met.push([one, file]); making.add(file.meta.id);
    const note = id && notes.find((each) => each.id === id);
    if (note) { (note.files ||= []).push(file.meta); note.edited = Date.now(); }
    else { view.noteFiles = [...(view.noteFiles || []), file.meta]; if (!view.noteAdd && !view.meeting) view.noteForce = 'note'; }
  }
  if (picked.length > FILE_MAX) failed = `The first ${FILE_MAX} are in. Add the rest after these.`;
  view.status = failed;
  if (!id && view.noteFiles?.length && !view.brain && !earth) { view.showQuick = false; view.quickHidden = true; if (!view.composer) openChat(); view.sheetH = SHEET_PEEK; }
  /* words you are writing somewhere stay as they are: the note shows its picture when you leave them */
  if (!writingIn() && !writing) filesDraw(); else if (id) filesUnder(id);
  /* now the work; sent meanwhile, the note already has its picture's place */
  for (const [one, file] of met) {
    const { id: made } = file.meta;
    try { const kept = await fileMade(one, file); making.delete(made); const stands = fileNamed(made); if (stands) Object.assign(stands, kept); document.querySelectorAll(`note-pic[data-file="${made}"]`).forEach((pic) => pic.fill(0)); }
    catch (error) {
      making.delete(made);
      for (const note of notes) if (note.files?.some((each) => each.id === made)) { note.files = note.files.filter((each) => each.id !== made); if (!note.files.length) delete note.files; }
      view.noteFiles = (view.noteFiles || []).filter((each) => each.id !== made); if (!view.noteFiles.length) view.noteFiles = null;
      view.status = error.message; if (!writingIn() && !writing) filesDraw(); else if (id) filesUnder(id);
    }
  }
  if (met.length && from === NOTES_KEY()) { saveNotes(); picsSoon(); }
};
// Called by addNote (17b-notes.js) with the note the box just made.
const filesInto = (note) => {
  const files = view.noteFiles;
  if (!files?.length) return;
  note.files = [...(note.files || []), ...files]; note.edited = Date.now(); view.noteFiles = null; view.notePics = null;
};
// Where a picture goes when no note was pointed at: a new note, except training files and the gym's own recordings on Home.
const noteTakesAll = () => notesOn() && (Boolean(view.brain || earth) || Boolean(view.noteFiles?.length) || destination() === 'note');
const TRAINING_FILE = /\.(csv|tsv|txt|json|xlsx?|ods|numbers|zip|md)$/i;
const filesToNotes = (files) => {
  if (!notesOn() || view.onboard || ['admin', 'feedback', 'friend', 'together'].includes(view.route)) return files;
  const all = noteTakesAll(), mine = files.filter((file) => all || !(TRAINING_FILE.test(file.name) || /^(text|video)\//.test(file.type) || /\.(mov|mp4|m4v)$/i.test(file.name)));
  if (mine.length) { view.notePics = all ? null : mine.filter(isPicture); filesTake(mine); }
  return files.filter((file) => !mine.includes(file));
};
const notePicker = (() => {
  const input = document.createElement('input');
  Object.assign(input, { type: 'file', multiple: true, className: 'sr', tabIndex: -1, id: 'notePicker' });
  input.setAttribute('aria-hidden', 'true');
  document.body.append(input);
  input.addEventListener('change', () => { const files = [...input.files], { note } = input.dataset; input.value = ''; if (files.length) filesTake(files, note); });
  return input;
})();
const filePick = (id = '') => { notePicker.dataset.note = id; notePicker.click(); };
const noteUnder = (target) => target?.closest?.('.bnNote[data-line]')?.dataset.line || target?.closest?.('.noteText[data-id]')?.dataset.id || target?.closest?.('.noteRow[id]')?.id.slice(5) || ((day) => (day ? `day-${day}` : ''))(target?.closest?.('.dayNote')?.querySelector('.dayWords').dataset.day);
/* pasted in a note's words, or dropped on a note: that note's */
document.addEventListener('paste', (event) => {
  const files = [...(event.clipboardData?.files || [])], id = notesOn() && files.length ? noteUnder(event.target) : '', text = event.clipboardData?.getData('text/plain').trim();
  if (!id || (text && !/^https?:\S+$/.test(text))) return;
  event.preventDefault(); event.stopImmediatePropagation(); filesTake(files, id);
}, true);
document.addEventListener('drop', (event) => {
  const files = [...(event.dataTransfer?.files || [])], id = notesOn() && files.length ? noteUnder(event.target) : '';
  if (!id) return;
  event.preventDefault(); event.stopImmediatePropagation(); dragDepth = 0; document.body.classList.remove('dropping'); filesTake(files, id);
}, true);

/* ---------- how it looks ---------- */
const fileSize = (size) => (size >= 1048576 ? `${(size / 1048576).toFixed(1).replace(/\.0$/, '')} MB` : `${Math.max(1, Math.round(size / 1024))} kB`);
const fileKind = (file) => (file.name.match(/\.([a-z0-9]{1,5})$/i)?.[1] || 'File').toUpperCase();
const noteFiles = (note) => (note.files?.length ? `<div class="noteFiles">${note.files.map((file) => (looksPic(file)
  ? `<button class="notePic" data-file-open="${esc(file.id)}" data-note="${esc(note.id)}" aria-label="Open ${esc(file.name)}" style="aspect-ratio:${picShape(file).toFixed(3)}"><note-pic data-file="${esc(file.id)}"></note-pic>${isClip(file) ? `<span class="clipLong num">${Math.floor((file.long || 0) / 60)}:${String((file.long || 0) % 60).padStart(2, '0')}</span>` : ''}</button>`
  : `<button class="noteDoc" data-file-open="${esc(file.id)}" data-note="${esc(note.id)}"><span class="noteDocIcon">${ICONS.clip}</span><span class="noteDocName">${esc(file.name)}</span><span class="noteDocSize num">${esc(fileKind(file))} · ${fileSize(file.size)}</span></button>`)).join('')}</div>` : '');
const filesSay = (note) => (note.files?.length ? ` · ${filesName(note.files).replace(/^Picture$/, '1 picture')}` : '');
const noteFileChips = () => (view.noteFiles || []).map((file) => `<div class="contextChip fileChip"><span class="contextKind">${isPic(file) ? `<note-pic data-file="${esc(file.id)}"></note-pic>` : ICONS.clip}</span><span class="contextLabel">${esc(file.name)}</span><button class="contextX" data-file-out="${esc(file.id)}" aria-label="Remove ${esc(file.name)}">${ICONS.close}</button></div>`).join('');
const visitsOffer = () => (view.notePics?.length && view.noteFiles?.length ? '<div class="sitUpPicks"><button class="chip" data-file-visits><span class="chipFace">Read as visits instead</span></button></div>' : '');

// A small picture fills itself in wherever it is drawn; drawn again, it is there at once.
const smallUrls = new Map();
const fileFetched = async (file) => {
  if (!noteTravels() || !navigator.onLine) return null;
  const response = await timedFetch(`/api/note-file?id=${file.id}`, { headers: { 'x-exodia-key': syncState.profile } }, 60000).catch(() => null);
  if (!response?.ok) return null;
  const bytes = await response.arrayBuffer(), image = isPic(file) ? await pictureOf(new Blob([bytes], { type: file.type })) : null, row = { id: file.id, type: file.type, name: file.name, bytes, small: image ? await smallOf(image) : isClip(file) ? (await clipOf(new Blob([bytes], { type: file.type })))?.small || null : null };
  await filePut(row).then(() => filesKeep((kept) => { kept.have[file.id] = 1; kept.up[file.id] = 1; }), () => {});
  return row;
};
const fetching = new Map(), making = new Set(); /* being made on this phone: nowhere else yet */
const fileRow = async (file) => {
  const row = await fileGet(file.id);
  if (row || making.has(file.id)) return row || null;
  if (!fetching.has(file.id)) fetching.set(file.id, fileFetched(file).finally(() => fetching.delete(file.id)));
  return fetching.get(file.id);
};
const fileNamed = (id) => { for (const note of notes) for (const file of note.files || []) if (file.id === id) return file; return (view.noteFiles || []).find((file) => file.id === id) || null; };
customElements.define('note-pic', class extends HTMLElement {
  connectedCallback() { this.fill(0); }
  async fill(tries) {
    const { file: id } = this.dataset;
    if (!smallUrls.has(id)) {
      const file = fileNamed(id), row = file && await fileRow(file).catch(() => null);
      if (row && !smallUrls.has(id)) smallUrls.set(id, URL.createObjectURL(new Blob([row.small || row.bytes], { type: row.small ? 'image/jpeg' : row.type })));
      /* on its way from your other device */
      if (!row) { if (file && tries < 3) setTimeout(() => { if (this.isConnected) this.fill(tries + 1); }, [8000, 30000, 70000][tries]); return; }
    }
    if (!this.isConnected || this.firstChild) return;
    const image = new Image(); image.decoding = 'sync'; image.alt = ''; image.draggable = false; image.src = smallUrls.get(id); this.append(image);
  }
});

/* ---------- opened large ---------- */
let fileSeen = null;
const fileShut = () => { if (!fileSeen) return; const { box, url, back } = fileSeen; fileSeen = null; box.classList.remove('on'); setTimeout(() => { box.remove(); URL.revokeObjectURL(url); }, 200); if (back?.isConnected) back.focus?.({ preventScroll: true }); };
const fileShare = async (file, blob, url) => {
  const whole = new File([blob], file.name, { type: file.type });
  if (navigator.canShare?.({ files: [whole] })) { try { await navigator.share({ files: [whole] }); return; } catch (error) { if (error.name === 'AbortError') return; } }
  const link = document.createElement('a'); link.href = url; link.download = file.name; link.click();
};
const fileOpen = async (id, noteId, back) => {
  const file = fileNamed(id);
  if (!file || fileSeen) return;
  const box = document.createElement('div'), pic = isPic(file), video = /^video\//.test(file.type);
  box.className = 'fileView'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', file.name);
  box.innerHTML = `<div class="fileStage">${pic ? '' : `<p class="fileCard">${ICONS.clip}<b>${esc(file.name)}</b><span class="num">${esc(fileKind(file))} · ${fileSize(file.size)}</span></p>`}</div><button class="fileX" data-file-do="shut" aria-label="Close">${ICONS.close}</button><div class="fileActs"><button data-file-do="share">${pic || video || !desktopQuery.matches ? 'Share' : 'Open'}</button><button data-file-do="out">Remove</button></div>`;
  document.body.append(box);
  const seen = { box, file, noteId, back, blob: null, url: '', zoom: 1, x: 0, y: 0 };
  fileSeen = seen;
  requestAnimationFrame(() => box.classList.add('on'));
  const row = await fileRow(file).catch(() => null);
  if (fileSeen !== seen) return;
  if (!row) { box.querySelector('.fileStage').innerHTML = `<p class="fileCard">${navigator.onLine ? 'Still on your other device. It comes here once that one has been online.' : 'It comes here when you are online.'}</p>`; return; }
  seen.blob = new Blob([row.bytes], { type: file.type }); seen.url = URL.createObjectURL(seen.blob);
  if (!pic && !video) return;
  const shown = document.createElement(pic ? 'img' : 'video');
  if (video) Object.assign(shown, { controls: true, playsInline: true }); else { shown.alt = file.name; shown.draggable = false; }
  shown.src = seen.url; box.querySelector('.fileStage').replaceChildren(shown);
  if (pic) zoomable(seen, shown);
};
// Two fingers zoom around the point between them, one moves it, a double tap zooms in and out, a pull down closes.
const zoomable = (seen, image) => {
  const stage = seen.box.querySelector('.fileStage'), down = new Map();
  let start = null, lastTap = 0;
  const put = (smooth = false) => { image.style.transition = smooth ? 'transform 0.22s ease' : 'none'; image.style.transform = `translate3d(${seen.x}px,${seen.y}px,0) scale(${seen.zoom})`; };
  const within = () => { const roomX = Math.max(0, (image.offsetWidth * seen.zoom - stage.clientWidth) / 2), roomY = Math.max(0, (image.offsetHeight * seen.zoom - stage.clientHeight) / 2); seen.x = Math.max(-roomX, Math.min(roomX, seen.x)); seen.y = Math.max(-roomY, Math.min(roomY, seen.y)); };
  const middle = () => { const all = [...down.values()], x = all.reduce((sum, one) => sum + one.x, 0) / all.length - stage.clientWidth / 2, y = all.reduce((sum, one) => sum + one.y, 0) / all.length - stage.clientHeight / 2; return { x, y, far: all.length > 1 ? Math.hypot(all[0].x - all[1].x, all[0].y - all[1].y) : 0 }; };
  const begin = () => { start = down.size ? { ...middle(), zoom: seen.zoom, px: seen.x, py: seen.y } : null; };
  const zoomTo = (zoom, at, from) => { seen.x = at.x - (from.x - from.px) * (zoom / from.zoom); seen.y = at.y - (from.y - from.py) * (zoom / from.zoom); seen.zoom = zoom; };
  stage.addEventListener('pointerdown', (event) => { stage.setPointerCapture(event.pointerId); down.set(event.pointerId, { x: event.clientX, y: event.clientY }); seen.moved = down.size > 1 || false; begin(); });
  stage.addEventListener('pointermove', (event) => {
    if (!down.has(event.pointerId)) return;
    down.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const at = middle();
    if (Math.hypot(at.x - start.x, at.y - start.y) > 6) seen.moved = true;
    if (down.size > 1) zoomTo(Math.max(0.8, Math.min(8, start.zoom * (at.far / Math.max(1, start.far)))), at, start);
    else if (seen.moved) { seen.x = start.px + (seen.zoom > 1 ? at.x - start.x : 0); seen.y = start.py + at.y - start.y; if (seen.zoom > 1) within(); }
    put();
  });
  const up = (event) => {
    if (!down.delete(event.pointerId)) return;
    if (down.size) { begin(); return; }
    if (seen.zoom <= 1.01 && seen.moved && seen.y > 90 && event.type === 'pointerup') { fileShut(); return; }
    if (!seen.moved && event.type === 'pointerup') {
      const now = performance.now();
      if (now - lastTap < 320) { const at = { x: event.clientX - stage.clientWidth / 2, y: event.clientY - stage.clientHeight / 2 }; if (seen.zoom > 1.01) Object.assign(seen, { zoom: 1, x: 0, y: 0 }); else zoomTo(Math.max(2.5, stage.clientWidth / image.offsetWidth), at, { ...at, zoom: seen.zoom, px: seen.x, py: seen.y }); lastTap = 0; } else lastTap = now;
    }
    if (seen.zoom < 1) seen.zoom = 1;
    within(); put(true); start = null;
  };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', (event) => { event.preventDefault(); const at = { x: event.clientX - stage.clientWidth / 2, y: event.clientY - stage.clientHeight / 2 }; if (event.ctrlKey || seen.zoom <= 1) zoomTo(Math.max(1, Math.min(8, seen.zoom * Math.exp(-event.deltaY / 200))), at, { ...at, zoom: seen.zoom, px: seen.x, py: seen.y }); else { seen.x -= event.deltaX; seen.y -= event.deltaY; } within(); put(); }, { passive: false });
};
const fileDo = (what, button) => {
  const seen = fileSeen;
  if (!seen) return;
  if (what === 'shut') { fileShut(); return; }
  if (what === 'share') { if (!seen.blob) return; if (button.textContent === 'Open' && seen.file.type === 'application/pdf') window.open(seen.url, '_blank'); else fileShare(seen.file, seen.blob, seen.url); return; }
  const note = notes.find((one) => one.id === seen.noteId);
  if (!note) return;
  /* taken away, and back with the same button for as long as it is open */
  if (seen.out === undefined) { seen.out = note.files.findIndex((file) => file.id === seen.file.id); note.files.splice(seen.out, 1); if (!note.files.length) delete note.files; }
  else { (note.files ||= []).splice(seen.out, 0, seen.file); delete seen.out; }
  button.textContent = seen.out === undefined ? 'Remove' : 'Put back'; seen.box.classList.toggle('out', seen.out !== undefined);
  saveNotes(); filesDraw();
};
document.addEventListener('keydown', (event) => { if (!fileSeen) return; event.stopImmediatePropagation(); if (event.key === 'Escape') { event.preventDefault(); fileShut(); } }, true);
document.addEventListener('click', (event) => {
  const hit = event.target.closest?.('[data-file-open], [data-file-do], [data-file-out], [data-file-visits], [data-note-file]');
  if (!hit) return;
  const { fileOpen: open, fileDo: does, fileOut: out, noteFile, note } = hit.dataset;
  if (open) fileOpen(open, note, hit);
  else if (does) fileDo(does, hit);
  else if (noteFile !== undefined) filePick(noteFile);
  else if (out) { view.noteFiles = view.noteFiles.filter((file) => file.id !== out); if (!view.noteFiles.length) { view.noteFiles = null; view.notePics = null; if (!view.draft.trim()) view.noteForce = null; } redraw(); }
  else { const files = view.notePics; Object.assign(view, { noteFiles: null, notePics: null, noteForce: null }); readVisits(files); }
});

/* ---------- on your other devices ---------- */
let filesTimer = 0, filesBusy = false;
const filesSoon = (wait = 1500) => { clearTimeout(filesTimer); filesTimer = setTimeout(filesRound, wait); };
// Locked here: the copy goes. Another device's lock is that device's to act on, since it may not hold the file yet.
const filesLocked = (note) => { if (note.files?.length) { filesKeep((kept) => { for (const { id } of note.files) if (note.locked) kept.drop[id] = 1; else delete kept.drop[id]; }); filesSoon(300); } };
const filesRound = async () => {
  if (filesBusy) { filesSoon(3000); return; }
  if (!noteSyncOn() || view.sandbox) return;
  openNotes();
  const from = FILES_KEY(), headers = { 'x-exodia-key': syncState.profile }, same = () => from === FILES_KEY();
  const held = () => new Map([...notes, view.goneNote, view.brainGone?.note, { files: view.noteFiles || [] }, fileSeen ? { files: [fileSeen.file] } : null].filter(Boolean).flatMap((note) => (note.files || []).map((file) => [file.id, { file, note }])));
  const send = (id, method, body) => timedFetch(`/api/note-file?id=${id}`, { method, headers: { ...headers, ...(body ? { 'content-type': 'application/octet-stream' } : {}) }, ...(body ? { body } : {}) }, 120000);
  const kept = filesKept(), all = held(), now = Date.now();
  filesBusy = true;
  try {
    for (const id of Object.keys({ ...kept.have, ...kept.up })) {
      if (all.has(id)) { if (kept.lost[id]) filesKeep((one) => { delete one.lost[id]; }); continue; }
      if (!kept.lost[id]) { filesKeep((one) => { one.lost[id] = now; }); continue; }
      if (now - kept.lost[id] < FILE_KEEP) continue; /* a deleted note can still come back */
      if (kept.up[id]) { if (!navigator.onLine || !(await send(id, 'DELETE')).ok) continue; }
      await fileForget(id);
      if (same()) filesKeep((one) => { for (const key of ['have', 'up', 'drop', 'lost']) delete one[key][id]; });
    }
    if (!navigator.onLine || !noteTravels()) return;
    for (const id of Object.keys(kept.drop)) {
      const one = held().get(id);
      if (one && !one.note.locked) { filesKeep((each) => { delete each.drop[id]; }); continue; }
      /* never the only copy: the phone holds it first */
      if (one && !(await fileGet(id)) && !(await fileFetched(one.file))) continue;
      if (one && !(await fileGet(id))) continue;
      if ((await send(id, 'DELETE')).ok && same()) filesKeep((each) => { delete each.drop[id]; delete each.up[id]; });
    }
    for (const [id, { note }] of all) {
      if (!note.id || note.locked || filesKept().up[id] || !filesKept().have[id] || !notes.includes(note)) continue;
      const row = await fileGet(id);
      if (!row || note.locked) continue;
      const response = await send(id, 'PUT', row.bytes);
      if (!same()) return;
      if (response.ok) filesKeep((each) => { each.up[id] = 1; if (note.locked) each.drop[id] = 1; });
      else throw new Error(String(response.status));
    }
  } catch { filesSoon(120000); } finally { filesBusy = false; }
};
setTimeout(() => filesSoon(0), 6000);
window.addEventListener('online', () => filesSoon());
document.addEventListener('visibilitychange', () => { if (!document.hidden) filesSoon(4000); });

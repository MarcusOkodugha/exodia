'use strict';
// Changing the log: rename, undo, dates, what the AI changed, variants.

const startRename = (date, name) => {
  // Renaming from an edited day goes back to editing that day afterwards.
  view.renaming = { date, name, editContext: view.editContext || null };
  view.fixing = null;
  view.replyTo = null;
  view.editContext = null;
  view.composerDate = date;
  view.draft = name;
  openChat();
  view.showQuick = false;
  view.quickHidden = true;
  view.focusDraft = true;
  view.selectDraft = true;
  render();
};
const stopRename = () => {
  if (!view.renaming) return;
  const { editContext } = view.renaming;
  view.renaming = null;
  view.draft = '';
  if (editContext && view.editDay === editContext.date) {
    const session = sessionFor(editContext.date);
    view.editContext = session ? { ...editContext, names: session.exercises.map((exercise) => exercise.name) } : null;
  }
};
const finishRename = (to) => {
  const { date, name } = view.renaming || {};
  stopRename();
  const target = exerciseNameFor(to);
  if (!date || !target || target === name) {
    closeComposer();
    render();
    return;
  }
  changeWithUndo(`${name} is now ${target}`, () => renameExercise(date, name, target), `Rename ${name} to ${target}`);
  save();
  if (view.editContext?.date === date) view.editContext.names = (sessionFor(date)?.exercises || []).map((exercise) => exercise.name);
  if (view.editContext) {
    // Still editing that day: the box stays pointed at it, closed, with the Editing chip.
    view.composer = false;
    view.draft = '';
    if (!desktopQuery.matches) document.activeElement?.blur();
    glowFor([{ date, name: target }]);
    render();
    return;
  }
  closeComposer();
  if (!desktopQuery.matches) document.activeElement?.blur();
  glowFor([{ date, name: target }]);
  render();
};
// Renaming: every lift you could mean, the ones that fit what you typed first. Tap one, or send what you typed.
const renamePicks = () => {
  const typed = view.draft.trim();
  const from = view.renaming.name;
  const query = typed.toLowerCase() === from.toLowerCase() ? '' : typed;
  const saved = view.draft;
  view.draft = query;
  const names = [...pickList(), ...morePicks()].filter((name) => name !== from);
  view.draft = saved;
  // While the old name is still in the box, its own variants (Seated Overhead Press for Overhead Press) come first.
  const words = from.toLowerCase().split(/\s+/);
  const near = query ? [] : names.filter((name) => words.every((word) => name.toLowerCase().includes(word)));
  const list = [...near, ...names.filter((name) => !near.includes(name))];
  const own = query && !list.some((name) => name.toLowerCase() === exerciseNameFor(query).toLowerCase());
  const button = (name) => {
    const last = lastSetsFor(name, view.renaming.date);
    return `<button class="pick" data-action="rename-to" data-name="${esc(name)}"><span style="flex:1;min-width:0"><span class="pickName">${esc(name)}</span><span class="pickLast num">${last ? `Last ${last[0].kg} × ${last[0].reps} · ${setCount(last.length)}` : 'New'}</span></span></button>`;
  };
  const custom = own ? `<button class="pick" data-action="rename-to" data-name="${esc(exerciseNameFor(query))}"><span style="flex:1;min-width:0"><span class="pickName">Rename to “${esc(exerciseNameFor(query))}”</span></span></button>` : '';
  // Lifts that fit come first; your own words as a new name sit under them (or alone when nothing fits).
  return `<div class="picks">${list.map(button).join('')}${custom}</div>${query ? restHtml([...list, from], button) : ''}`;
};
const closeComposer = () => {
  if (view.brain || earth) placeForget(); else noteLetGo();
  stopRename();
  view.fixing = null;
  if (!view.draft.trim()) view.asked = null;
  view.composer = false;
  view.composerDate = null;
  view.dayPicked = false;
  view.draft = '';
  view.voiceBlob = null;
  view.status = '';
  view.focusDraft = desktopQuery.matches;
  stopRecording();
};

let recording = null;

const voiceStore = (mode, run) => new Promise((resolve, reject) => {
  const open = indexedDB.open('exodia-voice', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('notes');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const request = run(open.result.transaction('notes', mode).objectStore('notes'));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  };
});
const keepVoice = (id, blob) => voiceStore('readwrite', (store) => store.put(blob, id)).catch(() => null);
const loadVoice = (id) => voiceStore('readonly', (store) => store.get(id)).catch(() => null);
const dropVoice = (id) => voiceStore('readwrite', (store) => store.delete(id)).catch(() => null);
/* Talking when the phone puts the app away (a call, the app swiped off): what was said so far is kept on the phone, and if
   the app was closed it goes to the AI like any voice note the next time it opens (22 Dec: it was gone without a word).
   The recording itself is not touched while you're in the app. */
const RECORDING_KEY = 'exodia.recording';
const dropRecording = () => { try { localStorage.removeItem(RECORDING_KEY); } catch { /* private mode */ } dropVoice('recording'); };
const keepRecording = () => {
  if (!recording || recording.recorder.state === 'inactive' || view.sandbox || view.route === 'admin' || view.route === 'feedback') return;
  const { recorder, chunks } = recording, date = view.composerDate || todayIso(), known = Boolean(view.dayPicked || view.editContext);
  recorder.addEventListener('dataavailable', () => {
    const blob = new Blob(chunks, { type: recorder.mimeType });
    if (recording?.recorder !== recorder || blob.size < 4000) return;
    try { localStorage.setItem(RECORDING_KEY, JSON.stringify({ at: Date.now(), date, known })); } catch { return; }
    keepVoice('recording', blob);
  }, { once: true });
  try { recorder.requestData(); } catch { /* the phone already ended it */ }
};
document.addEventListener('visibilitychange', () => { if (document.hidden) keepRecording(); });
const liveLine = () => view.live || (view.listening && !recording ? 'Starting the mic…' : view.speaking ? 'Hearing you…' : 'Listening…'); /* "Listening" only once it really records (Marcus, 1 Dec: it missed the first words) */

// The phone's own speech-to-text is not used at all: it garbles gym talk, and it used to land in the box as if it were
// the user's own correction. Only the recording counts; Whisper and Gemini listen to it on the server.
const startLiveText = () => {};

const stopRecording = async () => {
  if (!recording) {
    // Stopped while the phone was still handing over the microphone: nothing was recorded.
    view.micAttempt = null;
    view.listening = false;
    view.speaking = false;
    return null;
  }
  const { recorder, context, frame, timer, done, chunks, recognizer } = recording;
  recording = null;
  dropRecording();
  try {
    recognizer?.stop();
  } catch {
    // already stopped
  }
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  try {
    if (recorder.state !== 'inactive') recorder.stop(); else micRelease();
  } catch {
    // the phone already ended it
  }
  context.close().catch(() => null);
  view.listening = false;
  view.speaking = false;
  // If the phone never says the recording stopped, go on after 3 s with what came in, instead of waiting for ever.
  return Promise.race([done, new Promise((resolve) => setTimeout(() => { micRelease(); resolve(new Blob(chunks, { type: recorder.mimeType })); }, 3000))]);
};

// The wave's bars follow the voice (Marcus, 30 Nov): its loudness, smoothed a little, drives their height.
const voiceLevel = (wave, level) => {
  if (!wave) return;
  const next = Math.min(1, level * 9);
  wave.lvNow = (wave.lvNow || 0) * 0.55 + next * 0.45;
  wave.style.setProperty('--lv', wave.lvNow.toFixed(3));
};
// The microphone is on only while Exodia listens, so the phone's own orange dot and the box always say the same (23 Dec: it was
// kept for 2 minutes after, and the dot said recording while the box didn't).
// iPhone never keeps the Allow of an app on the Home Screen past a visit (WebKit bug 327237). Within a visit it holds for 10
// minutes after the last recording when the question came from a tap, but only 1 minute when it came from a finger landing. So on iPhone
// the mic is asked for by the tap itself and nothing else.
const APPLE_TOUCH = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
let micKeep = null;
let micWarming = null;
const micStream = async () => {
  if (micKeep && micKeep.stream.getAudioTracks().some((track) => track.readyState === 'live')) { clearTimeout(micKeep.timer); return micKeep.stream; }
  if (micWarming) return micWarming;
  micWarming = navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => { micKeep = { stream, timer: 0 }; return stream; }).finally(() => { micWarming = null; });
  return micWarming;
};
// Elsewhere the mic starts warming the moment a finger touches the mic button, before the tap completes, so it's recording by
// the time you start talking (Marcus, 1 Dec). A touch that becomes a scroll lets it go again.
document.addEventListener('pointerdown', (event) => {
  if (APPLE_TOUCH || !event.target.closest?.('[data-action="mic"]') || recording || !navigator.mediaDevices?.getUserMedia) return;
  micStream().then(() => micRelease(1500)).catch(() => {});
}, { capture: true, passive: true });
// Lets the microphone go, unless something still listens: a recording, one about to start, the welcome page, Hey Exodia's wave.
const micRelease = (wait = 0) => {
  const kept = micKeep;
  if (!kept) return;
  clearTimeout(kept.timer);
  const stop = () => {
    if (micKeep !== kept || recording || view.micAttempt || onboardRecorder || (wakeLevel && !wakeLevel.stop)) return;
    kept.stream.getTracks().forEach((track) => track.stop());
    micKeep = null;
  };
  if (wait) kept.timer = setTimeout(stop, wait); else stop();
};
const watchLevel = (stream, context) => {
  const analyser = context.createAnalyser();
  analyser.fftSize = 512;
  context.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  let lastLoud = 0;
  const tick = () => {
    if (!recording) return;
    analyser.getFloatTimeDomainData(samples);
    const level = Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length);
    if (level > 0.03) lastLoud = performance.now();
    voiceLevel(document.querySelector('.prompt .wave'), level); /* the bars follow how loud you speak */
    const speaking = performance.now() - lastLoud < 500;
    if (lastLoud && performance.now() - lastLoud > 450) hearSoFar(); /* a pause: where is this going? (33-mind.js) */
    if (speaking !== view.speaking) {
      view.speaking = speaking;
      document.querySelector('.prompt .wave')?.classList.toggle('speaking', speaking);
      const line = document.querySelector('.prompt .liveText');
      if (line) line.textContent = liveLine();
    }
    recording.frame = requestAnimationFrame(tick);
  };
  tick();
};

const startListening = async () => {
  if (!desktopQuery.matches) document.activeElement?.blur();
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    view.status = 'Use the mic on your keyboard.';
    view.focusDraft = true;
    render();
    return;
  }
  const context = new AudioContext();
  // The mic answers the moment it is tapped: the listening look is on screen before the phone has handed over the
  // microphone (the first time it asks for it). A refusal puts it back; Stop or ✕ before it was ready ends it.
  const attempt = {};
  view.micAttempt = attempt;
  view.live = ''; view.heardSoFar = '';
  view.listening = true;
  view.listeningAt = Date.now();
  view.status = '';
  // The box shows it's listening right where it is; the panel stays as it was (Marcus, 28 Nov: no full-screen panel
  // for the mic).
  render();
  let stream;
  try {
    stream = await micStream();
  } catch {
    context.close();
    if (view.micAttempt !== attempt) return;
    view.micAttempt = null;
    view.listening = false;
    view.status = 'Allow the microphone to talk to Exodia.';
    render();
    return;
  }
  if (view.micAttempt !== attempt || !view.listening || recording) {
    micRelease();
    context.close().catch(() => null);
    return;
  }
  view.micAttempt = null;
  const recorder = new MediaRecorder(stream);
  const chunks = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size) chunks.push(event.data);
  };
  const done = new Promise((resolve) => {
    recorder.onstop = () => {
      micRelease();
      resolve(new Blob(chunks, { type: recorder.mimeType }));
      if (recording?.recorder === recorder) stopMic(); /* the phone took the microphone (a call): the box stops too, what was said waits in it */
    };
  });
  recorder.start();
  recording = { recorder, context, done, chunks, frame: 0, timer: setTimeout(send, 360000) };
  oneWindow('recording', () => done); /* another window never takes it for one that was cut off */
  { const line = document.querySelector('.prompt .liveText'); if (line) line.textContent = liveLine(); } /* now it says Listening */
  watchLevel(stream, context);
  startLiveText();
};

// Stop: what was said waits in the box. Stopped before the phone handed over the microphone there is nothing to say about it.
const stopMic = async () => {
  const started = Boolean(recording);
  const blob = await stopRecording();
  view.voiceBlob = blob?.size > 4000 ? blob : null;
  if (started && !view.voiceBlob) view.status = 'Didn’t catch anything. Talk a little longer and try again.';
  view.live = '';
  view.focusDraft = desktopQuery.matches;
  render();
};

const wavBase64 = async (blob) => {
  const decoder = new AudioContext();
  const audio = await decoder.decodeAudioData(await blob.arrayBuffer());
  decoder.close();
  const rate = 16000;
  const offline = new OfflineAudioContext(1, Math.ceil(audio.duration * rate), rate);
  const source = offline.createBufferSource();
  source.buffer = audio;
  source.connect(offline.destination);
  source.start();
  const samples = (await offline.startRendering()).getChannelData(0);
  const wav = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const write = (offset, text) => [...text].forEach((character, index) => wav.setUint8(offset + index, character.charCodeAt(0)));
  write(0, 'RIFF');
  wav.setUint32(4, 36 + samples.length * 2, true);
  write(8, 'WAVEfmt ');
  wav.setUint32(16, 16, true);
  wav.setUint16(20, 1, true);
  wav.setUint16(22, 1, true);
  wav.setUint32(24, rate, true);
  wav.setUint32(28, rate * 2, true);
  wav.setUint16(32, 2, true);
  wav.setUint16(34, 16, true);
  write(36, 'data');
  wav.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, index) => wav.setInt16(44 + index * 2, Math.max(-1, Math.min(1, sample)) * 0x7fff, true));
  const dataUrl = await new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(new Blob([wav], { type: 'audio/wav' }));
  });
  return dataUrl.split(',')[1];
};

// Someone telling Exodia about themselves: a height in cm, an age, male or female. Such a note goes the import way, so
// those facts are kept and lifts with no date land as bests.
const SAYS_BODY = /\b(1[4-9]\d|2[0-2]\d)\s*cm\b|\b[1-9]\d\s*(years?\s*old|yrs?\s*old|yo|y\/o|år)\b|\b(male|female)\b|\b(i'?m|i am|jag är)\s+(a\s+|en\s+)?(man|woman|guy|girl|kille|tjej)\b/i;
// <bodyweight> (tools/note-check.cjs reads this block)
// Bodyweight said in a note (Marcus, 30 Nov: "PR 240 kg and bw 93"): "bw 93", "bodyweight 92.5 kg", "vikt 90" at the
// start of a clause. "Dips bw 12" (BW as the load) is never it: bw sits mid-clause there and 12 is no bodyweight.
const BW_SAID = /(^|[,;.\n]\s*|\b(?:and|och|my|min|i|jag)\s+|(?<=\d)\s+|\b(?:\d{1,2}(?:st|nd|rd|th)?\.?\s*(?:jan|feb|mar|apr|maj|may|jun|jul|aug|sep|okt|oct|nov|dec)[a-z]*\.?(?:\s*\d{4})?|(?:jan|feb|mar|apr|maj|may|jun|jul|aug|sep|okt|oct|nov|dec)[a-z]*\.?\s*\d{1,2}(?:st|nd|rd|th)?|today|idag|yesterday|igår|\d{1,2}\/\d{1,2})[,:]?\s+)(?:bw|body ?weight|bodyweight|weighed|weigh|kroppsvikt|vikt|vägde)\s*(?:[:=]|\b(?:is|was|är|var)\b)?\s*(\d{2,3}(?:[.,]\d)?)\s*(?:kg|kilo)?(?=$|[\s,;.])/i;
// The other way round too: "log 99 kg body weight", "93 kg bw", "vikt 90" (Marcus, 30 Nov).
const BW_SAID_AFTER = /(^|[,;.\n]\s*|\b(?:and|och|log|logga|my|min)\s+|\b(?:today|idag|yesterday|igår)[,:]?\s+)(\d{2,3}(?:[.,]\d)?)\s*(?:kg|kilo)?\s*(?:bw|body ?weight|bodyweight|kroppsvikt)\b/i;
const bodyweightIn = (text) => {
  const found = BW_SAID.exec(String(text || '')) || BW_SAID_AFTER.exec(String(text || ''));
  const kg = found ? Number(found[2].replace(',', '.')) : 0;
  if (!(kg >= 35 && kg <= 250)) return null;
  /* "bw 40 pushups", "vikt 180 5 reps": a lift or reps right after it means a load, not a bodyweight (2 Dec) */
  const after = text.slice(found.index + found[0].length);
  if (/^\s*(\d|(?!(?:kg|kilos?|today|idag|yesterday|igår|and|och|then|sen)\b)\p{L})/iu.test(after)) return null;
  /* Swedish bare "vikt" is any weight ("knäböj 3x5 vikt 100"): bodyweight only alone or after min/jag; kroppsvikt always */
  if (/^vikt$/i.test((found[0].match(/\b(vikt|kroppsvikt|bw|body ?weight|bodyweight|weighed|weigh|vägde)\b/i) || [])[1] || '') && !(/^\s*$/.test(text.slice(0, found.index) + found[1].replace(/\b(min|jag)\b/i, '').replace(/[\s,;.]/g, '')) || /\b(min|jag)\s*$/i.test(found[1]))) return null;
  const rest = `${text.slice(0, found.index)} ${/^[,;.\n]|^(and|och|log|logga|my|min|i|jag)\b/i.test(found[1].trim()) || !found[1].trim() ? '' : found[1]} ${text.slice(found.index + found[0].length)}`.replace(/\s+/g, ' ').replace(/^[\s,;.]+|[\s,;.]+$/g, '').replace(/\s+(and|och)$/i, '').trim();
  return { kg, rest };
};
// </bodyweight>
// Saved per day in body.log (synced with the body); a weight said for today is also the one you have now. Settings stay
// the truth for now: any day from today on uses them; an earlier day uses what you said on it or the last time before.
// A new weight from today on: the weight you had (Settings) stays on every earlier day (Marcus, 30 Nov: "if I had
// 100 kg in Settings all that time, I had that bodyweight").
const bodyLogWith = (body, date, kg) => {
  const log = { ...(body?.log || {}) }, today = todayIso(), old = Number(body?.kg) || 0;
  if (old && old !== kg && date >= today && !Object.keys(log).some((day) => day < date)) log[[...state.sessions.map((session) => session.date)].sort()[0] || addDays(today, -365)] = old;
  log[date] = kg;
  return log;
};
const noteBodyweight = (date, kg) => {
  state.body = { ...(state.body || {}), log: bodyLogWith(state.body, date, kg) };
  if (date >= todayIso() || !(Number(state.body.kg) > 0)) state.body.kg = kg;
  save();
};
const bodyweightOn = (date) => {
  const log = state.body?.log || {};
  if (date >= todayIso()) return Number(state.body?.kg) || 0;
  const at = Object.keys(log).filter((day) => day <= date).sort().at(-1);
  return at ? Number(log[at]) : Number(state.body?.kg) || 0;
};
const DAY_WORDS = /\b(yesterday|today|mon|tue|wed|thu|fri|sat|sun)[a-z]*\b|\b(last|ago|on the)\b|\d{1,2}(st|nd|rd|th)\b|\d{1,2}\/\d{1,2}/i;

// Where the writing skeleton goes until the AI answers: English and Swedish day words ("igår", "i fredags").
const SWEDISH_DAYS = ['söndag', 'måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag'];
// "October 21", "21st of Oct", "21 oktober 2025": that day (last year's when it would be in the future).
const MONTH_WORDS = ['jan(?:uary|uari)?', 'feb(?:ruary|ruari)?', 'mar(?:ch|s)?', 'apr(?:il)?', 'ma[jy]', 'jun[ei]?', 'jul[yi]?', 'aug(?:ust|usti)?', 'sept?(?:ember)?', 'o[ck]t(?:ober)?', 'nov(?:ember)?', 'dec(?:ember)?'];
const monthDate = (text) => {
  const words = MONTH_WORDS.join('|');
  const match = String(text || '').toLowerCase().match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th|e|:e)?(?:\\s+of)?\\s+(${words})\\b\\.?(?:\\s+(\\d{4}))?\\b|\\b(${words})\\b\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+(\\d{4}))?`));
  if (!match) return null;
  const [day, month, year] = match[1] ? [match[1], match[2], match[3]] : [match[5], match[4], match[6]];
  const index = MONTH_WORDS.findIndex((word) => new RegExp(`^(?:${word})$`).test(month));
  if (index === -1 || Number(day) < 1 || Number(day) > 31) return null;
  const pad = (value) => String(value).padStart(2, '0');
  let iso = `${year || todayIso().slice(0, 4)}-${pad(index + 1)}-${pad(day)}`;
  if (!year && iso > todayIso()) iso = `${Number(iso.slice(0, 4)) - 1}${iso.slice(4)}`;
  return isoDate(parseIso(iso)) === iso ? iso : null;
};
const guessDate = (text, fallback) => {
  text = String(text || '');
  const named = monthDate(text);
  if (named) return named;
  if (/\b(day before yesterday|förrgår)/i.test(text)) return addDays(todayIso(), -2);
  if (/\byesterday\b|\bi\s?går(?![a-zåäö])/i.test(text)) return addDays(todayIso(), -1);
  const swedish = SWEDISH_DAYS.findIndex((day) => text.toLowerCase().includes(day));
  const weekday = swedish !== -1 ? swedish : ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].findIndex((day) => new RegExp(`\\b${day}[a-z]*\\b`, 'i').test(text));
  if (weekday === -1) return fallback;
  const back = (new Date().getDay() - weekday + 7) % 7 || 7;
  return addDays(todayIso(), -back);
};

// The words that name a day taken out ("walk 30 min yesterday" → "walk 30 min"), so the rest can be read on the phone.
const withoutDay = (text) => String(text || '')
  .replace(/\b(the\s+)?day before yesterday\b|\bförrgår\b|\byesterday\b|\bi\s?går(?![a-zåäö])|\b(today|idag)\b/gi, ' ')
  .replace(/\b(?:on\s+|last\s+|i\s+)?(monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues?|wed|thur?s?|fri|sat|sun|måndags?|tisdags?|onsdags?|torsdags?|fredags?|lördags?|söndags?)\b/gi, ' ')
  .replace(/^[\s,.;]+|[\s,.;]+$/g, '').replace(/\s+/g, ' ').trim();
const EDIT_WORDS = /\b(remove|delete|undo|change|edit|fix|wrong|instead|ta bort|radera|ändra|byt)\b/i;

/* What is logged stays unless the note asks for a change (27 Dec: a new friend's three lifts were gone after adding a workout;
   the AI answered a note that only added sets with "replace" or "remove"). Sets it would drop are kept beside the new ones; a
   day or lift it would remove is asked about first, or left alone when the note adds something; a workout moves only on your word. */
const ASKS_CHANGE = new RegExp(`${EDIT_WORDS.source}|\\b(should be|make it|was|not|actually|set \\d|clear|erase|get rid|take away|scratch|drop|cancel|skip(ped)?|swap|switch|replace|rather|in place of|didn['’]?t|never|no|ska vara|var|inte|egentligen|rensa|släng|ångra)\\b`, 'i');
const ASKS_MOVE = /\b(move|moved|switch|swap|wrong|instead|actually|that was|those were|this was|should be|flytta|byt|egentligen|det var)\b/i;
const keepLogged = (result, words) => {
  const adds = Boolean(result.exercises?.length || result.cardioMinutes || result.replace?.length);
  if (result.move?.length && adds && !ASKS_MOVE.test(words)) result.move = [];
  if (ASKS_CHANGE.test(words)) return true;
  /* an answer to Exodia's question fills in the sets it asked about; those may be replaced */
  if (!view.editContext && !askedOpen()) for (const target of result.replace || []) {
    const name = findExerciseName(target.exercise) || titleCase(target.exercise);
    const had = sessionFor(loggedDay(target.date, name))?.exercises.find((exercise) => exercise.name === name)?.sets || [];
    const left = [...target.sets], same = (one, two) => Number(one.kg) === Number(two.kg) && Number(one.reps) === Number(two.reps) && Number(one.sec || 0) === Number(two.sec || 0);
    const lost = had.filter((set) => { const at = left.findIndex((one) => same(one, set)); if (at >= 0) left.splice(at, 1); return at < 0; });
    if (lost.length) target.sets = [...lost, ...target.sets];
  }
  if (!result.remove?.length) return true;
  if (adds) { result.remove = []; return true; }
  return false;
};

// Put the days of one step back the way it stored them, and return how they look now (for the opposite step).
const replay = (step) => {
  const now = {};
  for (const [date, json] of Object.entries(step.before)) {
    now[date] = lastSaved[date] ?? null;
    state.sessions = state.sessions.filter((item) => item.date !== date);
    if (json) state.sessions.push(JSON.parse(json));
  }
  replaying = true;
  save();
  replaying = false;
  glowFor(Object.keys(step.before).filter((date) => view.open.has(date)).map((date) => ({ date, name: null })));
  return { at: Date.now(), title: step.title, before: now };
};
const stepToast = (title, text) => {
  view.toast = { kind: 'rep', title, text, undo: undoSteps.length > 0, redo: redoSteps.length > 0 };
  clearTimeout(view.toastTimer);
  view.toastTimer = setTimeout(clearToast, 8000);
};
const undoStep = () => {
  const step = undoSteps.pop();
  if (!step) return clearToast(); /* nothing to undo: no banner at all (Marcus, 5 Dec: "why would we ever show this") */
  redoSteps.push(replay(step));
  stepToast(`Undid${step.title ? `: ${step.title}` : ' the last change'}`, undoSteps.length ? 'Undo again to go further back' : 'That was the oldest change');
};
const redoStep = () => {
  const step = redoSteps.pop();
  if (!step) return clearToast();
  undoSteps.push(replay(step));
  stepToast(`Redid${step.title ? `: ${step.title}` : ' the change'}`, redoSteps.length ? 'Redo again for the next one' : 'Back to the latest');
};

// "change the last set of hammer curls to 15 kg instead of 17.5", "make set 2 of deadlift 100 kg", "the first set of
// squat was 8 reps": one set of one lift on a known day. Only when the lift, the set and the new number are all plain;
// anything else goes to the AI.
const ORDINAL_SET = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8 };
const localSetEdit = (text, date) => {
  const session = date && sessionFor(date);
  const words = ` ${String(text || '').toLowerCase().replace(/[’']s\b/g, '')} `;
  if (!session || !/\bset\b/.test(words) || !/\b(change|make|should be|was|instead|fix|correct)\b/.test(words)) return null;
  const named = session.exercises.filter((exercise) => {
    const name = exercise.name.toLowerCase();
    return new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')}(e?s)?\\b`).test(words);
  });
  if (named.length !== 1) return null;
  const exercise = named[0];
  const count = exercise.sets.length;
  const nth = words.match(/\bset (\d+)\b/) || words.match(/\b(\d+)(?:st|nd|rd|th) set\b/);
  const word = words.match(/\b(first|second|third|fourth|fifth|sixth|seventh|eighth) set\b/);
  const index = /\blast set\b/.test(words) ? count - 1 : nth ? Number(nth[1]) - 1 : word ? ORDINAL_SET[word[1]] - 1 : -1;
  if (index < 0 || index >= count) return null;
  const kgMatch = words.match(/\b(?:to|make it|be|was|is)\s+(\d+(?:[.,]\d+)?)\s*(?:kg|kgs|kilos?)\b/) || words.match(/\b(\d+(?:[.,]\d+)?)\s*(?:kg|kgs|kilos?)\s+instead\b/);
  const repsMatch = words.match(/\b(?:to|be|was|is|did|for)\s+(\d+)\s*reps?\b/);
  // A single weight named, not as the old one ("from 17.5", "instead of 17.5"): that's the new weight.
  const weights = [...words.matchAll(/(\bfrom |\binstead of )?\b(\d+(?:[.,]\d+)?)\s*(?:kg|kgs|kilos?)\b/g)].filter((match) => !match[1]);
  const kg = kgMatch ? kgMatch[1] : weights.length === 1 ? weights[0][2] : null;
  if (!kg && !repsMatch) return null;
  return { date, exercise, index, kg: kg ? kg.replace(',', '.') : null, reps: repsMatch ? repsMatch[1] : null };
};
const applySetEdit = (edit, said) => {
  const set = edit.exercise.sets[edit.index];
  const was = `${set.kg} × ${set.reps || '?'}`;
  const kg = edit.kg ?? set.kg;
  const reps = edit.reps ?? set.reps;
  changeWithUndo(`${edit.exercise.name} set ${edit.index + 1}: ${was.replace(' × ', '\u00a0×\u00a0')}\u00a0→ ${kg}\u00a0×\u00a0${reps || '?'}`, () => {
    set.kg = String(kg);
    set.reps = String(reps ?? '');
    set.edited = true;
  }, said);
  save();
  view.open.add(edit.date);
  glowFor([{ date: edit.date, name: edit.exercise.name }]);
  view.scrollTarget = edit.date;
  view.focusLanded = '.exercise.glow';
};
const changeWithUndo = (title, change, tapped = title) => {
  const before = JSON.stringify(state.sessions);
  change();
  state.sessions = state.sessions.filter((session) => session.exercises.length || session.cardio);
  addLog(tapped, [title], { manual: true, tap: true });
  view.toast = { kind: 'rep', title, text: 'Undo puts it back', undo: before };
  clearTimeout(view.toastTimer);
  view.toastTimer = setTimeout(() => {
    clearToast();
  }, 12000);
};

const moveSession = (source, to) => {
  const target = sessionFor(to);
  if (!target) {
    source.date = to;
    return;
  }
  for (const exercise of source.exercises) {
    const same = target.exercises.find((item) => item.name === exercise.name);
    if (same) same.sets.push(...exercise.sets);
    else target.exercises.push(exercise);
  }
  joinCardio(target, cardioParts(source)); /* with its name: only the minutes moved before, as plain Movement */
  source.exercises = [];
  setCardioParts(source, []);
};

const condenseSets = (sets, name = '') => {
  const parts = [];
  for (const set of sets.filter((item) => item.kg !== '' && item.reps !== '')) {
    const text = `${setWords(name, set)}${set.rpe ? ` @${set.rpe}` : ''}${set.warmup ? ' w' : ''}`;
    const last = parts.at(-1);
    if (last && last.text === text) last.count += 1;
    else parts.push({ text, count: 1 });
  }
  return parts.map(({ text, count }) => (count > 1 ? `${text} ×${count}` : text)).join(' · ');
};

const resultDetail = (touched) => {
  const days = new Map();
  for (const { date, name } of touched) {
    if (!days.has(date)) days.set(date, new Set());
    if (name) days.get(date).add(name);
  }
  return [...days].map(([date, names]) => {
    const session = sessionFor(date);
    if (!session) return '';
    const rows = session.exercises.filter((exercise) => !names.size || names.has(exercise.name)).map((exercise) => [exercise.name, condenseSets(exercise.sets, exercise.name)]);
    if (!names.size && session.cardio) rows.push([movementKind(session), humanMinutes(session.cardio)]);
    return `<p class="toastDay">${dayLabel(date)}</p>${rows.map(([name, sets]) => `<div class="toastRow"><span class="toastLift">${esc(name)}</span><span class="toastSets num">${esc(sets)}</span></div>`).join('')}`;
  }).join('');
};

// Whatever just landed is brought into view: on Home the page glides to that day (a quick smooth scroll, never a wait),
// and from Add your data you're taken to Home onto the newest day that came in. Nothing moves if it's already in view.
const revealDay = (dates) => {
  const date = [...new Set(dates)].filter(Boolean).sort().pop();
  if (!date) return;
  // Logged from any page (Trends, a friend, Import): Home opens on the day, so you see it land (Marcus, 28 Nov).
  if (view.route !== 'home') location.hash = '#/';
  const go = (tries = 0) => {
    const card = document.getElementById(`session-${date}`);
    if (!card) return tries < 10 && setTimeout(() => go(tries + 1), 60);
    // The new sets, not the top of a long day: the part that glows is what you look for.
    const target = card.querySelector('.exercise.glow') || card;
    // Below the banner with Undo, never under it.
    const box = target.getBoundingClientRect(), top = Math.max(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top')) || 60, (document.querySelector('.toast')?.getBoundingClientRect().bottom || 0) + 12);
    const dock = document.querySelector('.dock')?.getBoundingClientRect().top || innerHeight;
    if (box.top >= top && box.bottom <= dock - 8) return; // already fully in view
    const room = dock - top, y = scrollY + box.top - top - Math.max(16, (room - Math.min(box.height, room)) / 2);
    pageFree(); scrollTo({ top: Math.max(0, y), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  requestAnimationFrame(() => go());
};
const showResult = (did, touched, before = null) => {
  buzz(10); /* it landed */
  glowFor(touched);
  revealDay(touched.map((item) => item.date));
  const detail = resultDetail(touched);
  const named = touched.filter((item) => item.name);
  const edit = named.length ? { date: named[0].date, names: [...new Set(named.filter((item) => item.date === named[0].date).map((item) => item.name))] } : null;
  // No banner (Marcus, 28 Nov): Undo sits next to what was added, on its day, and takes back the whole note (every
  // set, or the whole day if the day was new). A new best still gets its banner.
  if (view.toast?.pr) { /* a PR banner only says tap to see it; Undo is in the day's top bar */ }
  else if (view.toast?.name && ['max', 'rep'].includes(view.toast.kind)) Object.assign(view.toast, { detail, edit });
  /* Something taken away leaves no lift to put the day's Undo beside: the same banner as a delete by tap (27 Dec) */
  else if (before && !touched.length && undoSteps.length && /^Removed /.test(did[0] || '')) {
    view.toast = { kind: 'rep', title: did[0], text: 'Undo puts it back', undo: before };
    clearTimeout(view.toastTimer);
    view.toastTimer = setTimeout(clearToast, 12000);
  }
  else { view.toast = null; clearTimeout(view.toastTimer); }
  if (before && edit) {
    view.justAdded = { date: edit.date, name: edit.names[0], dates: [...new Set(touched.map((item) => item.date))], at: Date.now() };
    undoSoon();
    const step = undoSteps.at(-1);
    if (step && !step.title) step.title = did[0]; // its own step, so a quick edit after it isn't undone with it
  }
};

const note = (title, text) => {
  view.toast = { kind: 'rep', title, text };
  requestAnimationFrame(render);
  setTimeout(() => {
    clearToast();
  }, 3500);
};

const loggedDay = (date, exercise) => {
  const has = (session) => session.exercises.length && (!exercise || session.exercises.some((item) => item.name === exercise));
  if (sessionFor(date) && has(sessionFor(date))) return date;
  // Only when the AI seems to have picked the wrong week ("on Monday" → last week's Monday): look for the same weekday
  // within 7 days of the date. Never further: that used to change a day months or years away.
  const weekday = parseIso(date).getDay();
  const near = (session) => Math.abs(parseIso(session.date) - parseIso(date)) <= 7 * 86400000;
  return sortedSessions().find((session) => session.date <= todayIso() && parseIso(session.date).getDay() === weekday && near(session) && has(session))?.date || date;
};

// A lift's name as Exodia writes it: a library name or alias, else the StrengthLog spelling, else the words in title case.
const exerciseNameFor = (typed) => findExerciseName(typed) || strengthLogName(titleCase(String(typed || '')));
// One day's lift gets another name; its sets stay. If that day already has the new lift, the sets join it.
const renameExercise = (date, from, to) => {
  const session = sessionFor(date);
  const exercise = session?.exercises.find((item) => item.name === from);
  const name = exerciseNameFor(to);
  if (!exercise || !name || name === from) return false;
  const same = session.exercises.find((item) => item !== exercise && item.name === name);
  if (same) {
    same.sets.push(...exercise.sets);
    session.exercises = session.exercises.filter((item) => item !== exercise);
  } else exercise.name = name;
  view.open.add(date);
  return name;
};
const applyEdits = (result) => {
  const done = [];
  for (const target of result.remove || []) {
    const exerciseName = target.exercise ? findExerciseName(target.exercise) || titleCase(target.exercise) : null;
    const item = { ...target, date: loggedDay(target.date, exerciseName) };
    const session = sessionFor(item.date);
    if (!session) continue;
    if (item.exercise) {
      const name = findExerciseName(item.exercise) || titleCase(item.exercise);
      if (!session.exercises.some((exercise) => exercise.name === name)) continue;
      session.exercises = session.exercises.filter((exercise) => exercise.name !== name);
      done.push(`Removed ${name} from ${dayLabel(item.date)}`);
    } else {
      session.exercises = [];
      session.cardio = 0;
      delete session.cardioName;
      done.push(`Removed ${dayLabel(item.date)}`);
    }
    if (session.exercises.length === 0 && !session.cardio) state.sessions = state.sessions.filter((other) => other !== session);
  }
  for (const target of result.replace || []) {
    const name = findExerciseName(target.exercise) || titleCase(target.exercise);
    const item = { ...target, date: loggedDay(target.date, name) };
    const session = ensureSession(item.date);
    const sets = item.sets.map((set) => ({ kg: String(set.kg), reps: Number(set.reps) > 0 ? String(set.reps) : '', ...(Number(set.sec) > 0 ? { sec: String(set.sec) } : {}), ...(set.rpe ? { rpe: Number(set.rpe) } : {}), ...(set.warmup ? { warmup: true } : {}), edited: true }));
    const exercise = session.exercises.find((other) => other.name === name);
    if (exercise) exercise.sets = sets;
    else session.exercises.push({ name, sets });
    view.open.add(item.date);
    done.push(`Updated ${name} ${onDay(item.date)}`);
  }
  for (const target of result.rename || []) {
    const from = findExerciseName(target.from) || titleCase(target.from);
    const date = loggedDay(target.date, from);
    if (renameExercise(date, from, target.to)) done.push(`Renamed ${from} to ${exerciseNameFor(target.to)} ${onDay(date)}`);
  }
  const moving = (result.move || []).map((target) => {
    const name = target.exercise ? findExerciseName(target.exercise) || titleCase(target.exercise) : null;
    const from = loggedDay(target.from, name);
    const session = sessionFor(from);
    if (!session) return null;
    const exercises = name ? session.exercises.filter((exercise) => exercise.name === name) : [...session.exercises];
    const cardio = name ? [] : cardioParts(session);
    if (exercises.length === 0 && !cardio.length) return null;
    return { from, to: target.to, name, session, exercises, cardio };
  }).filter(Boolean);
  for (const item of moving) {
    item.session.exercises = item.session.exercises.filter((exercise) => !item.exercises.includes(exercise));
    if (!item.name) setCardioParts(item.session, []);
  }
  for (const item of moving) {
    const target = ensureSession(item.to);
    for (const exercise of item.exercises) {
      const same = target.exercises.find((other) => other.name === exercise.name);
      if (same) same.sets.push(...exercise.sets);
      else target.exercises.push(exercise);
    }
    if (item.cardio.length) joinCardio(target, item.cardio);
    view.open.add(item.to);
    done.push(`Moved ${item.name || 'workout'} from ${dayLabel(item.from)} to ${dayLabel(item.to)}`);
  }
  state.sessions = state.sessions.filter((session) => session.exercises.length || session.cardio);
  if (done.length) save();
  return done;
};

const describeRemoval = (result) => (result.remove || []).map((target) => {
  const name = target.exercise ? findExerciseName(target.exercise) || titleCase(target.exercise) : null;
  const day = loggedDay(target.date, name);
  return name ? `${name} from ${dayLabel(day)}` : dayLabel(day);
}).join(', ');

const addLog = (said, did, extra = {}) => {
  view.anatomyCheck = true; /* something landed: maybe the muscles can be rated now (showAnatomyOnce) */
  const replaced = view.replacing;
  view.replacing = null;
  const previous = (state.log || [])[0];
  const merged = extra.merge && previous?.merge === extra.merge && Date.now() - previous.at < 120000 ? previous.at : null;
  const words = String(said || '').slice(0, 2000);
  /* A tap (Add set, Edit numbers, Quick add, a note) is no message: it never shows in the chat as something you said
     (Marcus, 5 Dec: "who added that, I never said it"). It's still saved and undoable; only the log line is gone. */
  if (extra.tap) {
    save();
    const step = undoSteps.at(-1);
    if (step && !replaying && Date.now() - step.at < 1500) step.title = String(did?.[0] || said || '').slice(0, 80);
    return;
  }
  // Something didn't go through: open the panel on the chat (not Quick add) so the reason is right there.
  if (OFF_LINE.test(did?.[0] || '')) {
    noteUse('stuck', did[0]);
    view.quickHidden = true;
    view.showQuick = false;
    if (typeof view.sheetH === 'number' && view.sheetH <= SHEET_SMALL + 4) view.sheetH = null;
  }
  // A voice note's words are the "said"; keep a flag instead of a second copy.
  const { heard, ...rest } = extra;
  const voice = heard && heard === words ? { voice: true } : heard ? { heard } : {};
  state.log = [{ at: Date.now(), said: words, did, ...rest, ...voice }, ...(state.log || []).filter((entry) => entry.at !== replaced && entry.at !== merged)].slice(0, 80);
  // The log syncs as one record; keep it well under the server's size limit by dropping the oldest entries.
  while (state.log.length > 10 && JSON.stringify(state.log).length > 200000) state.log.pop();
  save();
  // The log line names the undo step that was just made ("Added Squat to Today").
  const step = undoSteps.at(-1);
  if (step && !replaying && Date.now() - step.at < 1500 && !OFF_LINE.test(did?.[0] || '')) step.title = String(did?.[0] || said || '').slice(0, 80);
};

const describeAdd = (result, day) => result.cardioTotal && !result.exercises?.length ? `${movementName(result.cardioName)} is now ${humanMinutes(cardioSaid(result).minutes)} ${onDay(day)}` : `Added ${[...(result.exercises || []).map((exercise) => `${findExerciseName(exercise.name) || titleCase(exercise.name)} ${setCount(exercise.sets.length)}`), ...(result.cardioMinutes ? [`${result.cardioName ? movementName(result.cardioName) : 'movement'} ${(({ name, minutes, ...rest }) => cardioAmount({ minutes, ...cardioFar({ name, ...rest, effort: 0 }) }))(cardioSaid(result))}`] : [])].join(', ')} to ${dayLabel(day)}`;

// Your words win over the AI's guess: when the note spells out a more specific lift ("incline dumbbell press") than the
// one the AI returned ("Incline Bench Press", whose only word in the note is "incline"), use the one you spelled out.
// A note that names both ("incline bench 80, incline dumbbell 30") keeps both.
const sharpenNames = (result, words) => {
  // Speech-to-text hears "seated" as cedar, seeded, sated or "seat it" before a lift.
  const said = ` ${String(words || '').toLowerCase().replace(/[^\p{L}\s]/gu, ' ').replace(/\s+/g, ' ')} `.replace(/ (?:cedars?|seeded|sated|seat it|seed it) (?=(?:overhead|ohp|press|military|barbell|dumbbell|db|shoulder|leg|calf|cable|row|chest|machine) )/g, ' seated ');
  const spelled = LIBRARY.flatMap((entry) => [entry.name.toLowerCase(), ...entry.aliases].filter((alias) => said.includes(` ${alias} `)).map((alias) => ({ entry, alias })));
  const sharpen = (raw) => {
    const name = findExerciseName(raw) || raw;
    const entry = LIBRARY.find((item) => item.name === name);
    const own = entry ? [entry.name.toLowerCase(), ...entry.aliases] : [name.toLowerCase()];
    const better = spelled.filter((item) => item.entry.name !== name && own.some((word) => item.alias.includes(word) && item.alias.length > word.length)).sort((first, second) => second.alias.length - first.alias.length)[0];
    if (!better) return raw;
    const ownSpelled = spelled.filter((item) => item.entry.name === name).map((item) => item.alias);
    return ownSpelled.some((alias) => !better.alias.includes(alias)) ? raw : better.entry.name;
  };
  for (const exercise of result.exercises || []) exercise.name = sharpen(exercise.name);
  for (const target of result.replace || []) target.exercise = sharpen(target.exercise);
};
const applyResult = (result, date, said, heard = '') => {
  sharpenNames(result, `${said} ${heard}`);
  if (!result.sure && !keepLogged(result, `${said} ${heard}`)) {
    view.confirm = { result, date, said, heard, text: describeRemoval(result) };
    view.scrollTarget = null;
    return;
  }
  // Safety net while editing a day: sets said plainly ("75 kg T-bar 10 reps") are new sets. If the AI wants to
  // replace sets but nothing asked for a change, add them instead, so earlier sets are never overwritten.
  if (view.editContext && result.replace?.length && !EDIT_WORDS.test(`${said} ${heard}`) && !/\b(should be|make it|was|not|actually|set \d|ska vara|var|inte|egentligen)\b/i.test(`${said} ${heard}`)) {
    result.exercises = [...(result.exercises || []), ...result.replace.filter((item) => item.sets?.length).map((item) => ({ name: item.exercise, sets: item.sets }))];
    if (!result.date) result.date = result.replace[0].date;
    result.replace = [];
  }
  // A variant you said ("situps upside down") that the AI logged as the plain lift: Exodia asks once whether to add
  // it as its own lift or log it as the plain one. A variant already in your log goes straight in under its own name;
  // one you chose to log plain is never asked about again.
  const variants = [];
  for (const exercise of result.exercises || []) {
    const variant = String(exercise.variant || '').trim().replace(/\s+/g, ' ').slice(0, 60);
    delete exercise.variant;
    if (!variant || liftName(variant) === liftName(exercise.name)) continue;
    const own = findExerciseName(variant);
    if (own) {
      exercise.name = own;
      continue;
    }
    if ((state.variantNo || []).includes(liftName(variant))) continue;
    variants.push({ date: result.date || date, name: strengthLogName(findExerciseName(exercise.name) || titleCase(exercise.name)), variant, sets: exercise.sets.length });
  }
  const before = JSON.stringify(state.sessions);
  // Sets logged with unknown reps (the "?" sets) are completed by the answer, not kept beside it.
  for (const exercise of result.exercises || []) {
    const session = sessionFor(result.date || date);
    const waiting = session?.exercises.find((item) => item.name === (findExerciseName(exercise.name) || exercise.name) && item.sets.length && item.sets.every((set) => !Number(set.reps)));
    if (waiting && exercise.sets.every((set) => Number(set.reps) > 0)) session.exercises = session.exercises.filter((item) => item !== waiting);
  }
  const did = applyEdits(result);
  if (result.label) {
    const day = sessionFor(result.date || date) || result.exercises?.length ? result.date || date : loggedDay(result.date || date, null);
    const target = sessionFor(day) || (result.exercises?.length || result.cardioMinutes ? ensureSession(day) : null);
    if (target) {
      target.label = result.label;
      save();
      did.push(`Named ${dayLabel(day)} “${result.label}”`);
    }
  }
  if (result.exercises?.length || result.cardioMinutes) {
    const day = result.date || date;
    land(result, day);
    did.push(describeAdd(result, day));
  } else view.scrollTarget = null;
  // A note goes on the day it's about; with no training that day, on the latest day logged before it.
  if (result.note?.trim()) {
    const day = result.date || date;
    const target = sessionFor(day) || sortedSessions().find((session) => session.date <= day && session.exercises.length) || null;
    if (target) {
      const note = result.note.trim().slice(0, 600);
      target.note = target.note ? `${target.note}\n${note}` : note;
      view.open.add(target.date);
      save();
      did.push(`Note ${onDay(target.date)}: ${note.length > 60 ? `${note.slice(0, 60)}…` : note}`);
    } else did.push('Not logged: no session to put the note on yet. Log the training first, then add the note.');
  }
  if (result.accessoriesMinutes) {
    const day = result.date || date;
    const session = sessionFor(day) || ensureSession(day);
    session.accessories = result.accessoriesMinutes;
    session.accPicked = true;
    save();
    did.push(`Accessories ${humanMinutes(result.accessoriesMinutes)} ${onDay(day)}`);
  }
  // When the AI only echoes the whole note back, say it plainly instead of repeating it: the words are already in the bubble.
  // Nothing to log plus a question: it is a question back to them, never feedback (feedback comes as result.feedback).
  if (did.length === 0) throw Object.assign(new Error(result.unclear && result.unclear.length <= 80 ? `Didn't understand: ${result.unclear}.` : result.unclear ? "Didn't understand that one. It's saved, so Marcus can run it through a stronger Exodia." : 'Nothing to log in that. Fix it and send again.'), { unclear: true, question: result.unclear || '', fill: result.fill || '', guess: result.guess || '', engine: result.engine || '', raw: JSON.stringify(result).slice(0, 1500) });
  if (result.unclear) {
    did.push(`Didn't understand: ${result.unclear}`);
  }
  showResult(did, [
    ...(result.exercises || []).map((exercise) => ({ date: result.date || date, name: findExerciseName(exercise.name) || titleCase(exercise.name) })),
    ...(result.replace || []).map((target) => {
      const name = findExerciseName(target.exercise) || titleCase(target.exercise);
      return { date: loggedDay(target.date, name), name };
    }),
    ...(result.rename || []).map((target) => ({ date: target.date, name: exerciseNameFor(target.to) })),
    ...(result.move || []).map((target) => ({ date: target.to, name: target.exercise ? findExerciseName(target.exercise) || titleCase(target.exercise) : null }))
  ], before);
  addLog(said, did, { heard: heard.slice(0, 2000), raw: JSON.stringify(result).slice(0, 1500), ...(result.engine ? { by: result.engine } : {}) });
  if (variants.length) view.variantAsk = [...(view.variantAsk || []), ...variants];
};
// "Add variant": the sets just logged move from the plain lift to the variant (earlier sets of the plain lift that
// day stay). "Log as Sit-Up": they stay, and that variant isn't asked about again.
const answerVariant = (yes) => {
  const [ask, ...rest] = view.variantAsk || [];
  view.variantAsk = rest.length ? rest : null;
  if (!ask) return;
  if (!yes) {
    state.variantNo = [...new Set([...(state.variantNo || []), liftName(ask.variant)])].slice(-50);
    save();
    return;
  }
  const session = sessionFor(ask.date);
  const plain = session?.exercises.find((item) => item.name === ask.name);
  if (!plain) return;
  const name = exerciseNameFor(ask.variant);
  if (plain.sets.length > ask.sets) {
    const moved = plain.sets.splice(plain.sets.length - ask.sets);
    const same = session.exercises.find((item) => item.name === name);
    if (same) same.sets.push(...moved);
    else session.exercises.splice(session.exercises.indexOf(plain) + 1, 0, { name, sets: moved });
    view.open.add(ask.date);
  } else if (!renameExercise(ask.date, ask.name, ask.variant)) return;
  checkPr(name, ask.date);
  save();
  syncNow();
};

// A weight far over your best is most likely a slip (1025 for 102.5), so Exodia asks before it calls it a PR (22 Dec).
// The set is saved as typed either way: nothing waits for the answer. Far over = more than half again your best
// estimate from every other day, and 20 kg; a lift with no other days only asks above 500 kg.
const KG_OK_KEY = 'exodia.kgOk';
const kgOk = () => { try { return JSON.parse(localStorage.getItem(KG_OK_KEY)) || []; } catch { return []; } };
const kgKey = (name, kg) => `${liftName(name)}|${kg}`;
const askAboutKg = (exercise, date) => {
  const { name } = exercise;
  const others = liftDayIndex(name).filter((day) => day.date !== date).flatMap((day) => day.sets);
  const heaviest = Math.max(Number(state.bests?.[name]) || 0, ...others.map((set) => Number(set.kg)));
  const best = Math.max(heaviest, ...others.map((set) => setEstimate(set)));
  const limit = best > 0 ? Math.max(best * 1.5, best + 20) : 500;
  const fine = kgOk();
  const odd = validSets(exercise).find((set) => !isHold(set) && Number(set.kg) > limit && !fine.includes(kgKey(name, Number(set.kg))));
  if (!odd) { if (view.kgAsk?.name === name && view.kgAsk.date === date) view.kgAsk = null; return false; }
  const kg = Number(odd.kg), slip = Math.round(kg * 10) / 100;
  view.kgAsk = { name, date, kg, reps: odd.reps, best: heaviest, fix: kg !== 1000 /* the server cuts anything above to 1000, so the real number isn't known */ && best > 0 && slip >= best * 0.3 && slip <= best * 1.15 ? slip : null };
  return true;
};
/* Only while a set with that weight is still there: undone, deleted or changed, and the question goes too. */
const kgAskNow = () => {
  const ask = view.kgAsk;
  if (ask && !sessionFor(ask.date)?.exercises.some((exercise) => exercise.name === ask.name && exercise.sets.some((set) => Number(set.kg) === ask.kg))) view.kgAsk = null;
  return view.kgAsk;
};
const answerKg = (right) => {
  const ask = kgAskNow();
  view.kgAsk = null;
  memoSaved = null; /* its PR counts again */
  if (!ask) return;
  const exercise = sessionFor(ask.date).exercises.find((item) => item.name === ask.name);
  if (right) {
    try { localStorage.setItem(KG_OK_KEY, JSON.stringify([...kgOk(), kgKey(ask.name, ask.kg)].slice(-50))); } catch { /* asked again next time */ }
  } else if (ask.fix) {
    changeWithUndo(`${ask.name} ${ask.kg} kg\u00a0→ ${ask.fix} kg`, () => { for (const set of exercise.sets) if (Number(set.kg) === ask.kg) { set.kg = String(ask.fix); set.edited = true; } });
    save();
  } else {
    if (view.route !== 'home') location.hash = '#/';
    view.open.add(ask.date);
    view.scrollTarget = ask.date;
    view.focusSet = { date: ask.date, name: ask.name, set: exercise.sets.findIndex((set) => Number(set.kg) === ask.kg) };
    return;
  }
  checkPr(ask.name, ask.date);
};

const YES = /^(yes|yeah|yep|ja|japp|sure|do it|confirm|ok)\b/i;
const NO = /^(no|nope|nej|cancel|stop|don't)\b/i;

const answerConfirm = (yes) => {
  const pending = view.confirm;
  view.confirm = null;
  if (!pending) return;
  if (!yes) {
    addLog(pending.said, ['Cancelled, nothing removed']);
    return;
  }
  try {
    applyResult({ ...pending.result, sure: true }, pending.date, pending.said, pending.heard);
  } catch (error) {
    view.status = error.message;
  }
};

const land = (result, date) => {
  const existing = sessionFor(date);
  const isNew = !existing || (existing.exercises.length === 0 && !existing.cardio);
  const names = addEntries(result, date);
  view.fresh = { date, isNew, names, at: Date.now() };
  view.scrollTarget = date;
  view.focusLanded = '.exercise.glow';
  setTimeout(() => {
    if (view.fresh && view.fresh.names === names) view.fresh = null;
  }, 1800);
};

// Import. Tables (CSV, TSV, Excel, OpenDocument, JSON, rows pasted from a spreadsheet, zips of those) are read right here
// on the phone: no AI and no size worries. Only free text (notes, messages) goes to the AI, in parts.
const FILE_BYTES = 50 * 1024 * 1024;
const AI_TEXT_LIMIT = 400000;
const unzip = async (buffer, wanted) => {
  const bytes = new Uint8Array(buffer);
  const view32 = new DataView(buffer);
  let end = bytes.length - 22;
  while (end >= 0 && view32.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error('Could not open that file. Try CSV or Excel.');
  const count = view32.getUint16(end + 10, true);
  let at = view32.getUint32(end + 16, true);
  const files = {};
  const decoder = new TextDecoder();
  for (let index = 0; index < count; index += 1) {
    const method = view32.getUint16(at + 10, true);
    const size = view32.getUint32(at + 20, true);
    const nameLength = view32.getUint16(at + 28, true);
    const extra = view32.getUint16(at + 30, true);
    const comment = view32.getUint16(at + 32, true);
    const local = view32.getUint32(at + 42, true);
    const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength));
    at += 46 + nameLength + extra + comment;
    if (!wanted(name)) continue;
    const start = local + 30 + view32.getUint16(local + 26, true) + view32.getUint16(local + 28, true);
    const data = bytes.subarray(start, start + size);
    files[name] = method === 0 ? decoder.decode(data) : await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  }
  return files;
};
const xmlText = (xml) => xml.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const xlsxToText = (files) => {
  const strings = [...(files['xl/sharedStrings.xml'] || '').matchAll(/<si[ >][\s\S]*?<\/si>/g)].map((match) => xmlText([...match[0].matchAll(/<t[^>]*>[\s\S]*?<\/t>/g)].map((part) => part[0]).join('')));
  const styles = files['xl/styles.xml'] || '';
  const custom = {};
  for (const match of styles.matchAll(/<numFmt [^>]*numFmtId="(\d+)"[^>]*formatCode="([^"]*)"/g)) custom[match[1]] = match[2];
  // Mac Excel can count dates from 1904: those serials are 1462 days smaller.
  const epoch = /date1904="(1|true)"/.test(files['xl/workbook.xml'] || '') ? 24107 : 25569;
  const isDateFormat = (id) => (id >= 14 && id <= 22) || (id >= 45 && id <= 47) || (custom[id] !== undefined && /[dmy]/i.test(custom[id].replace(/"[^"]*"|\[[^\]]*\]|\\./g, '')));
  const xfs = (styles.match(/<cellXfs[\s\S]*?<\/cellXfs>/) || [''])[0];
  const dateStyle = [...xfs.matchAll(/<xf [^>]*numFmtId="(\d+)"/g)].map((match) => isDateFormat(Number(match[1])));
  const out = [];
  // Sheets in the workbook's own order, each under its name ("### Sheet 2 of 7: Day 6-10"): programs often keep a week or a block per sheet.
  const rels = {};
  for (const match of (files['xl/_rels/workbook.xml.rels'] || '').matchAll(/<Relationship [^>]*>/g)) {
    const id = (match[0].match(/Id="([^"]+)"/) || [])[1];
    const target = (match[0].match(/Target="([^"]+)"/) || [])[1];
    if (id && target) rels[id] = `xl/${target.replace(/^\/?xl\//, '').replace(/^\//, '')}`;
  }
  const named = [...(files['xl/workbook.xml'] || '').matchAll(/<sheet [^>]*>/g)].map((match) => ({ title: xmlText((match[0].match(/name="([^"]*)"/) || [])[1] || ''), path: rels[(match[0].match(/r:id="([^"]+)"/) || [])[1]] })).filter((sheet) => files[sheet.path]);
  const sheets = named.length ? named : Object.keys(files).filter((key) => key.startsWith('xl/worksheets/') && key.endsWith('.xml')).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map((path, index) => ({ title: `Sheet${index + 1}`, path }));
  for (const [index, sheet] of sheets.entries()) {
    const name = sheet.path;
    const before = out.length;
    if (sheets.length > 1) out.push(`### Sheet ${index + 1} of ${sheets.length}: ${sheet.title}`);
    for (const row of files[name].matchAll(/<row[ >][\s\S]*?<\/row>/g)) {
      const cells = [];
      for (const cell of row[0].matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const attrs = cell[1];
        const ref = (attrs.match(/r="([A-Z]+)\d+"/) || [])[1];
        const type = (attrs.match(/t="(\w+)"/) || [])[1];
        const style = Number((attrs.match(/s="(\d+)"/) || [])[1] || 0);
        const raw = (cell[2]?.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
        let value = '';
        if (type === 's') value = strings[Number(raw)] ?? '';
        else if (type === 'inlineStr') value = xmlText(cell[2] || '');
        else if (raw !== undefined) value = type === 'str' || type === 'e' ? xmlText(raw) : dateStyle[style] && Number(raw) > 1 ? new Date(Math.round((Number(raw) - epoch) * 86400000)).toISOString().slice(0, 10) : raw;
        if (ref) {
          const column = [...ref].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0) - 1;
          while (cells.length < column) cells.push('');
        }
        cells.push(String(value).replace(/[\t\r\n]+/g, ' ').trim());
      }
      if (cells.some(Boolean)) out.push(cells.join('\t').replace(/\t+$/, ''));
    }
    if (out.length === before + 1) out.pop();
  }
  return out.join('\n');
};

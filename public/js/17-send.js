'use strict';
// Sending a note or voice to the AI and landing the result.

// A request that was still "Sending…" when the app closed never got its answer: show that, with Try again.
for (const run of state.claudeRuns || []) {
  if (run.status === 'sending' && Date.now() - run.at > 60000) Object.assign(run, { status: 'failed', error: 'The app closed before the answer came. Check Admin in a minute before trying again.' });
}

// A question back comes up where you'll see it, with the answer half written: the box holds everything that was
// caught with ___ where a number is missing (the first one selected, so you just type it), and when Exodia has a
// likely full reading it asks "Did you mean …?" so one tap on Yes logs it.
const askFor = (fill, guess) => {
  if (fill && /___/.test(fill)) {
    view.draft = fill;
    view.selectBlank = true;
  }
  view.askGuess = guess || null;
  view.focusDraft = true;
  view.promptFlash = Date.now();
};
// Meanwhile a stronger model takes a slower, closer look at the same note. If it works the note out before you've
// answered, it's logged and the question goes away; once you've answered (or asked something else), it's dropped.
const secondTry = ({ text, audio, live, heard, date, asked }) => {
  if (!text && !audio) return;
  parseWithAi(text, audio, live || '', { ...(heard ? { heard } : {}), strong: true }).then((result) => {
    const logs = Boolean(result.exercises?.length || result.cardioMinutes || result.accessoriesMinutes);
    if (!logs || result.unclear || view.asked !== asked) return;
    view.asked = null;
    view.askGuess = null;
    view.status = '';
    if (view.draft === asked.fill) view.draft = '';
    applyResult(result, result.date || date, result.transcript || heard || text, heard || '');
    /* no "Worked it out" banner: what landed is already in the chat and on the day (Marcus, 5 Dec) */
    save();
    render();
  }).catch(() => {});
};
let nameWatch = null;
// Their own log, on this phone: joined, the start screen gone, and a "Welcome back, Romi".
const welcomeBack = async (key, name) => {
  if (view.onboard) Object.assign(view.onboard, { busy: true, status: 'Opening your log…' });
  render();
  if (await joinProfile(key)) {
    view.onboard = null;
    state.started = true;
    save();
    view.toast = { kind: 'rep', title: `Welcome back, ${state.name || name}`, text: 'Your log is here, the same as on your other device.' };
    location.hash = '#/';
    return render();
  }
  if (view.onboard) Object.assign(view.onboard, { busy: false, status: 'Could not reach Exodia. Check your internet and try again.' });
  return render();
};
// Who has a name: { key } for someone's log, { taken } for one that can't be handed out, { free } otherwise.
// No connection counts as free, so starting never gets stuck.
// Busy (many people joining on one Wi-Fi) is asked again, never read as a free name: that made a second, empty
// profile with a returning person's name (2 Dec).
const nameOwner = (name, tries = 0, ask = false) => timedFetch('/api/name', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ name, ...(ask ? { ask } : {}) }) }, 10000)
  .then((response) => (response.ok ? response.json() : response.status === 429 && tries < 3 ? new Promise((done) => setTimeout(done, 2500)).then(() => nameOwner(name, tries + 1, ask)) : { free: true }))
  .catch(() => ({ free: true }));
let sentContext = null;
// Only the words of a recording (Whisper), asked twice before giving up.
const heardWords = async (voice, tries = 0) => {
  try {
    const response = await timedFetch('/api/transcribe', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ audio: await wavBase64(voice), notes: true, names: voiceNames(), known: [...new Set(state.sessions.flatMap((session) => session.exercises.map((exercise) => exercise.name)))].slice(0, 40) }) }, 20000);
    const body = await response.json().catch(() => ({}));
    if (response.ok && body.text) return String(body.text).trim();
  } catch { /* once more below */ }
  return tries ? '' : heardWords(voice, tries + 1);
};
const send = async () => {
  view.askGuess = null;
  if (view.renaming) {
    finishRename(view.draft.trim() || view.renaming.name);
    return;
  }
  // ↑ before the phone handed over the microphone: there is no recording, so the listening look just ends.
  if (!recording && view.listening) stopRecording();
  // /admin from any box, and anything in the Admin page's box, goes to the builder before anything is awaited: the
  // request is on screen at once, and a recording that is still finishing goes along as a promise.
  const typed = view.draft.trim();
  const toAdmin = view.isAdmin && !view.files?.length && view.route !== 'admin' && /^\/admin(\s|$)/i.test(typed);
  if (toAdmin || (view.isAdmin && !view.files?.length && view.route === 'admin' && !/^\/(feedback|note)(\s|$)/i.test(typed))) {
    const rest = typed.replace(/^\/admin\s*/i, '');
    const voice = recording ? stopRecording() : view.voiceBlob;
    view.voiceBlob = null;
    view.live = '';
    view.draft = '';
    if (toAdmin) {
      if (location.hash !== '#/admin') location.hash = '#/admin';
      view.route = 'admin';
    }
    if (rest || voice) return sendToClaude(rest, voice);
    if (!desktopQuery.matches) document.activeElement?.blur();
    render();
    return;
  }
  const recorded = recording ? await stopRecording() : view.voiceBlob;
  view.voiceBlob = null;
  const live = (view.live || '').trim();
  view.live = '';
  const voice = recorded?.size > 4000 ? recorded : null;
  let text = expandShortcuts([view.draft.trim(), voice ? '' : live].filter(Boolean).join(' '));
  if ((view.brain || earth) && voice && !view.files?.length) return sayNote(view.draft.trim(), voice, live);
  // A file waiting in the box goes with whatever you typed or said: a voice note becomes the file's note.
  if (view.files?.length) {
    // Files import into your log, so they go from Home, where the result shows (Admin and Feedback have no chat).
    if (view.route === 'admin' || view.route === 'feedback') location.hash = '#/';
    const files = view.files;
    view.files = [];
    view.draft = '';
    if (!desktopQuery.matches) document.activeElement?.blur();
    let note = text;
    if (voice) {
      view.status = 'Listening to your note…';
      render();
      try {
        const response = await timedFetch('/api/transcribe', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ audio: await wavBase64(voice) }) });
        const body = await response.json().catch(() => ({}));
        if (response.ok && body.text) note = [text, body.text].filter(Boolean).join(' ');
      } catch {
        // no note from the recording; the file still goes in
      }
      view.status = '';
    }
    return runFiles(files, note);
  }
  // With notes on, what you said is written down first: a note is saved here and never reaches the training AI.
  let preHeard = '';
  if (notesOn() && voice?.size && !view.files?.length && !view.fixing && !['admin', 'feedback'].includes(view.route) && navigator.onLine && !/^\//.test(text)) {
    view.status = 'Writing down what you said…';
    render();
    const keep = `voice-${Date.now()}`;
    keepVoice(keep, voice).catch(() => {});
    preHeard = await heardWords(voice);
    view.status = '';
    const whole = [text, preHeard].filter(Boolean).join(' ');
    if (!preHeard) {
      openChat();
      addLog(text || 'Voice note', ['Not logged: Could not hear that. Your recording is saved, tap Try again.'], { voiceId: keep });
      render();
      return;
    }
    dropVoice(keep);
    if (sendSpoken(whole)) { if (view.retryVoice) dropVoice(view.retryVoice); view.retryVoice = null; return; }
  }
  if (!text && !voice?.size && view.noteFiles?.length && notesOn() && sendNotes()) return; /* a picture without words */
  if (!text && !voice?.size) {
    /* a mic tapped twice by accident (under 1.5 s) just ends; no "Not logged" line (21 Dec) */
    if (recorded && Date.now() - (view.listeningAt || 0) > 1500) {
      openChat();
      addLog('Voice note', [`Not logged: no sound recorded (${Math.round(recorded.size / 1024)} KB)`]);
    }
    render();
    return;
  }
  // /help from any box opens Help.
  if (/^\/help(\s|$)/i.test(text) || /^help\??$/i.test(text)) {
    view.draft = '';
    if (!desktopQuery.matches) document.activeElement?.blur();
    closeTray();
    location.hash = '#/help';
    return;
  }
  // /sun from any box: the Earth, on the day you name (23-earth.js).
  if (earthOn() && /^\/(sun|earth)(\s|$)/i.test(text)) {
    view.draft = '';
    closeTray();
    render();
    earthOpen(earthSaid(text));
    return;
  }
  if (!voice && findSend()) return; /* a search opens what it found (45-find.js) */
  // /search from any box: the rest is searched like the search field (sessions, lifts, PRs, notes), shown in the
  // sidebar on a computer and in the menu on a phone; /search alone opens the field.
  if (/^\/search(\s|$)/i.test(text)) {
    const rest = text.replace(/^\/search\s*/i, '').trim();
    view.draft = '';
    closeTray();
    if (!desktopQuery.matches) { document.activeElement?.blur(); view.menu = true; }
    searchFor(rest);
    render();
    requestAnimationFrame(() => { const field = document.getElementById('search'); if (field && !rest) field.focus(); });
    return;
  }
  // Not training: a note, or finding one (17b-notes). Nothing about it goes to the log, Admin or friends.
  if (notesOn() && !voice && sendNotes()) return;
  const mind = notesOn() && plainlyNote(text); /* you chose Mind, and there is no internet to write it down yet */
  view.noteForce = null; view.noteYes = false;
  // /feedback from any box, for anyone: the rest goes to Marcus as feedback.
  if (/^\/feedback(\s|$)/i.test(text)) {
    const rest = text.replace(/^\/feedback\s*/i, '');
    if (!rest && !voice) {
      view.draft = '';
      render();
      return;
    }
    return sendFeedback(rest, voice);
  }
  if (view.route === 'feedback') return sendFeedback(text, voice);
  // /note (or a typed "Note: …"): the rest is a note for a session, never sets. It lands on the phone at once: on the day
  // being edited or picked, else today's, else the latest one (14 Dec: "Note: banded aprox + 20kg" went to the AI for
  // 16 s and was lost).
  if (/^\/note(\s|$)/i.test(text) || (!voice && /^note\s*:/i.test(text))) {
    const rest = text.replace(/^\/note\s*|^note\s*:\s*/i, '');
    if (!rest && !voice) {
      view.draft = '';
      render();
      return;
    }
    const picked = view.editContext?.date || (view.dayPicked ? view.composerDate : null);
    const latest = sortedSessions().find((session) => session.date <= todayIso() && (session.exercises.length || session.cardio));
    const named = guessDate(rest, null);
    const day = [picked, named, todayIso()].find((one) => one && sessionFor(one)) || latest?.date;
    const target = day && sessionFor(day);
    if (target && rest && !voice) {
      const note = rest.trim().slice(0, 600);
      view.sentAt = Date.now();
      target.note = target.note ? `${target.note}\n${note}` : note;
      view.open.add(day);
      view.draft = '';
      save();
      const did = [`Note ${onDay(day)}: ${note.length > 60 ? `${note.slice(0, 60)}…` : note}`];
      view.scrollTarget = day;
      view.focusLanded = '.dayNote';
      addLog(text, did, { by: 'phone' });
      if (!desktopQuery.matches) document.activeElement?.blur();
      render();
      return;
    }
    text = `Note: ${rest}`;
    if (view.route === 'admin') location.hash = '#/';
  }
  const date = view.editContext?.date || view.composerDate || todayIso();
  const pinned = view.editContext?.date || null;
  // "bw 93" anywhere in a typed note: that day's bodyweight is saved and the rest logs as usual. A note that only says
  // a weight and a date ("12 jun bw 88") is done right here.
  const bodySaid = !voice && !view.fixing ? bodyweightIn(text) : null;
  if (bodySaid) {
    const when = view.editContext?.date || guessDate(text, date);
    const bodyBefore = JSON.stringify(state.body || null);
    noteBodyweight(when, bodySaid.kg);
    const said = `Bodyweight ${bodySaid.kg} kg ${onDay(when)}`;
    text = bodySaid.rest;
    const leftover = text.replace(/\b(today|idag|yesterday|igår|on|the|den|i)\b/gi, ' ').replace(/\b\d{1,2}(st|nd|rd|th)?\.?\s*(jan|feb|mar|apr|maj|may|jun|jul|aug|sep|okt|oct|nov|dec)[a-z]*\.?(\s*\d{4})?\b/gi, ' ').replace(/\b(jan|feb|mar|apr|maj|may|jun|jul|aug|sep|okt|oct|nov|dec)[a-z]*\.?\s*\d{1,2}(st|nd|rd|th)?\b/gi, ' ').replace(/\b(mon|tue|wed|thu|fri|sat|sun|mån|tis|ons|tor|fre|lör|sön)[a-zäö]*\b/gi, ' ').replace(/\d{1,2}\/\d{1,2}/g, ' ').replace(/[\s,;.]+/g, '');
    if (!leftover) {
      view.draft = '';
      view.status = '';
      addLog(`${bodySaid.kg} kg`, [said], { by: 'phone' });
      /* One line with Undo, like every other change (Marcus, 5 Dec) */
      view.toast = { kind: 'rep', title: said, undo: true, bodyUndo: { before: bodyBefore } };
      clearTimeout(view.toastTimer);
      view.toastTimer = setTimeout(() => clearToast(), 6000);
      if (!desktopQuery.matches) document.activeElement?.blur();
      render();
      return;
    }
  }
  // One set changed in plain words ("change the last set of hammer curls to 15 kg"): done right here, no AI.
  const setEdit = !voice && !view.fixing ? localSetEdit(text, view.editContext?.date || guessDate(text, null)) : null;
  if (setEdit) {
    view.draft = '';
    view.status = '';
    view.sentAt = Date.now();
    if (!desktopQuery.matches) document.activeElement?.blur();
    applySetEdit(setEdit, text);
    render();
    return;
  }
  // Long text, rows pasted from a spreadsheet (they come with tabs), or someone telling Exodia about themselves (height,
  // age) is a history to import: everything clear goes in at once, lifts with no date as bests (Marcus, 29 Nov).
  if (!voice && (text.length > 600 || (/\t/.test(view.draft) && view.draft.trim().includes('\n')) || SAYS_BODY.test(text)) && !view.fixing && !view.editContext) {
    const pasted = view.draft;
    view.draft = '';
    if (!desktopQuery.matches) document.activeElement?.blur();
    const rows = pasted.trim().split('\n').length;
    return runImport(pasted.trim(), /\t/.test(pasted) ? `Pasted from a spreadsheet · ${rows} rows` : `${text.slice(0, 120)}${text.length > 120 ? '…' : ''}`, () => {
      view.draft = pasted;
    });
  }
  if (!voice && view.confirm && (YES.test(text) || NO.test(text))) {
    answerConfirm(YES.test(text));
    closeComposer();
    render();
    return;
  }
  // "today" changes nothing when the note lands on today anyway.
  const dayless = date === todayIso() ? text.replace(/\b(today|idag)\b/gi, ' ').trim() : text;
  /* an answer to a question goes to the AI, which fills the waiting sets; read here it added them a second time (2 Dec) */
  /* Editing a day (the chip in the box) no longer sends simple lines to the AI: they land on that day at once, like any
     other day (Marcus, 5 Dec: "simple lifts don't land as fast": "Hammer curl 15x12 20x12" waited for the AI). */
  const readHere = (line) => parseLocally(line) || parseLocally(devLines(line)) || parseLocally(spokenAsTyped(line)) || parseLocally(devLines(spokenAsTyped(line)));
  let local = !view.fixing && !voice && !askedOpen() && !DAY_WORDS.test(dayless) && !EDIT_WORDS.test(dayless) && !/rpe|@/i.test(dayless) ? readHere(dayless) : null; // typed with commas ("bench 100x5, 105x3") reads like spoken
  // A day named in a simple line ("walk 30 min yesterday", "bench 100x5 friday"): the day words out, the rest read here,
  // and it lands on that day (they all waited on the AI before).
  let landOn = date;
  if (!local && !view.fixing && !voice && !askedOpen() && !EDIT_WORDS.test(dayless) && !/rpe|@/i.test(dayless) && !view.editContext) {
    const named = guessDate(dayless, null);
    const bare = named && named <= todayIso() ? withoutDay(dayless) : '';
    if (bare && !DAY_WORDS.test(bare)) {
      local = readHere(bare);
      if (local) landOn = named;
    }
  }
  // On the Mac without the server: simple lines still log on the computer; anything else says so instead of waiting.
  if (!local && LOCAL_DEV && !(await apiReachable())) {
    local = voice ? null : parseLocally(devLines(text));
    if (!local) {
      view.status = 'Needs the server. Here only simple lines log, like "bench 100x5" or "squat 140 5".';
      render();
      return;
    }
  }
  if (local) {
    const before = JSON.stringify(state.sessions);
    view.draft = '';
    view.status = '';
    if (!desktopQuery.matches) document.activeElement?.blur();
    view.sentAt = Date.now();
    land(local, landOn);
    showResult([describeAdd(local, landOn)], local.exercises.map(({ name }) => ({ date: landOn, name })), before);
    addLog(text, [describeAdd(local, landOn)], { raw: JSON.stringify(local).slice(0, 1500), by: 'phone' });
    showChat();
    if (view.route === 'home') view.sheetH = SHEET_PEEK;
    render();
    scrollChat();
    return;
  }
  // A question about Exodia itself is answered here, at once, from HOW_ANSWERS. It used to go to the AI, which found no
  // workout in it, or to Marcus as feedback.
  const how = !voice && !view.fixing && !askedOpen() && !view.confirm ? howAnswer(text) : null;
  if (how) {
    view.draft = '';
    view.status = '';
    addLog(text, [how]);
    showChat();
    render();
    scrollChat();
    return;
  }
  // Just a lift's name, no numbers ("Decline Sit Up", "Pull-Up"): it stays in the box with the question, so the numbers
  // go after it. It went to the AI, which filed it as an idea (Romi, 30 Nov-7 Dec, six times).
  const bareLift = !voice && !view.fixing && !askedOpen() && !/\d/.test(text) && text.split(/\s+/).length <= 4 ? typedLift(text) : null;
  if (bareLift) {
    view.draft = `${bareLift} `;
    view.status = shownBodyweight(bareLift) ? `${bareLift}: how many reps?` : `${bareLift}: weight and reps, like 60x8`;
    view.focusDraft = true;
    render();
    return;
  }
  if (!navigator.onLine && !view.fixing) {
    view.draft = '';
    view.status = '';
    if (!desktopQuery.matches) document.activeElement?.blur();
    await queueLater({ prompt: text, said: text || live || 'Voice note', date: guessDate(text || live, date), known: Boolean(guessDate(text || live, null) || view.dayPicked || view.editContext || view.editDay), live, voice, mind });
    render();
    closeTray();
    return;
  }
  // The day is only certain when you picked it (a day's + Exercise, the day chips, editing a day) or named it ("yesterday");
  // otherwise what's on its way waits at the top, under no day, until the answer says where it goes.
  // The iPhone's live dictation is often wrong, so it's never shown: a voice note shows Whisper's words as soon as
  // they're back (a second or two), and only those.
  const named = guessDate(text, null);
  const known = Boolean(view.dayPicked || view.editContext || view.editDay || named);
  const pending = { date: named || date, known, label: text || 'your voice note', text: text || 'Voice note' };
  view.pending.push(pending);
  const held = view.fixing ? null : holdNote({ prompt: text, said: text || live || 'Voice note', date: pending.date, known, live, voice });
  view.sentAt = Date.now();
  view.draft = '';
  view.status = '';
  view.scrollTarget = known ? pending.date : 'incoming';
  view.focusLanded = '.ghost';
  // Sent from another page: Home opens, so the words show on the day the moment Whisper has them (Marcus, 28 Nov).
  if (!['home', 'admin', 'feedback'].includes(view.route) && !view.fixing) location.hash = '#/';
  if (!desktopQuery.matches) document.activeElement?.blur();
  showChat();
  if (view.route === 'home') view.sheetH = SHEET_PEEK;
  render();
  scrollChat();
  let heard = '';
  let done = false;
  let audio;
  let early = '';
  try {
    audio = voice?.size ? await wavBase64(voice).catch(() => Promise.reject(new Error('Could not read the recording. Try again.'))) : undefined;
    const fixing = view.fixing;
    view.lastSaid = text;
    sentContext = noteContext();
    // Whisper first, on its own: your words show in the bubble and on the day right away, then go along to the AI.
    if (audio) {
      try {
        const response = preHeard ? { ok: true, json: async () => ({ text: preHeard }) } : await timedFetch('/api/transcribe', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ audio, known: [...new Set(state.sessions.flatMap((session) => session.exercises.map((exercise) => exercise.name)))].slice(0, 40) }) }, 20000);
        const body = await response.json().catch(() => ({}));
        if (response.ok && body.text) {
          early = body.text;
          pending.text = [text, early].filter(Boolean).join(' ');
          const when = guessDate(early, null);
          if (when && !pending.known) Object.assign(pending, { date: when, known: true });
          // Bodyweight said in it ("bw 93"): saved for that day at once, and the rest goes on as a note without it.
          const earlyBody = !fixing ? bodyweightIn(pending.text) : null;
          if (earlyBody) noteBodyweight(pending.date, earlyBody.kg);
          if (earlyBody && !/\d/.test(spokenAsTyped(earlyBody.rest))) {
            addLog(early, [`Bodyweight ${earlyBody.kg} kg ${onDay(pending.date)}`], { by: 'phone' });
            if (view.retryVoice) dropVoice(view.retryVoice);
            view.retryVoice = null;
            done = view.pending.length === 1;
            return;
          }
          // Said like a typed note ("squat 120 for 5"): it lands now, as fast as typing, without waiting for the AI.
          const plain = spokenAsTyped(earlyBody ? earlyBody.rest : pending.text);
          const quick = !fixing && !DAY_WORDS.test(plain) && !EDIT_WORDS.test(plain) && !/rpe|@/i.test(plain) ? parseLocally(plain) || parseLocally(devLines(plain)) : null;
          if (quick) {
            const before = JSON.stringify(state.sessions);
            land(quick, pending.date);
            showResult([describeAdd(quick, pending.date)], quick.exercises.map(({ name }) => ({ date: pending.date, name })), before);
            addLog(early, [describeAdd(quick, pending.date)], { raw: JSON.stringify(quick).slice(0, 1500), by: 'phone' });
            if (view.retryVoice) dropVoice(view.retryVoice);
            view.retryVoice = null;
            done = view.pending.length === 1;
            return;
          }
          render();
          scrollChat();
        }
      } catch {
        // no words yet: the AI still gets the recording and hears it itself
      }
    }
    const result = await parseWithAi(fixing ? `Correct an earlier note. Earlier note: "${fixing.said}". It was logged as: ${fixing.did}. Corrected note: ${text ? `"${text}"` : 'in the audio'}. Change what was logged so it matches the corrected note: use replace for changed sets, remove for things that should not be there, move for a wrong day, and exercises only for things that were not logged at all before.` : setsSaid(text), audio, voice ? live : '', early ? { heard: early } : null);
    heard = result.transcript || '';
    /* Editing a day and the note names no other day: it lands on that day, whatever date the AI guessed (14 Dec review). */
    if (pinned && !fixing && result.date && result.date !== pinned && !result.move?.length && !guessDate(`${text} ${heard}`, null)) result.date = pinned;
    // Bodyweight said in a voice note ("bw 93", "body weight 99 kilos"): saved for that day like a typed one, never
    // logged as a lift (Marcus said Yes, 30 Nov; it had been typed notes only).
    const voiceBody = voice && !fixing ? bodyweightIn(heard || early) : null;
    const voiceBodyDay = voiceBody ? guessDate(heard || early, result.date || date) : '';
    if (voiceBody) {
      noteBodyweight(voiceBodyDay, voiceBody.kg);
      result.exercises = (result.exercises || []).filter((one) => !/^(body ?weight|bw)$/i.test(String(one.name || '').trim()));
    }
    const said = fixing ? `Fix: ${text}` : heard || text;
    // Feedback only when they say "feedback" or "feature"; everything else in this box is training.
    if (result.feedback && !/\b(feedback|feature)\b/i.test(`${text} ${result.transcript || ''}`)) delete result.feedback;
    const logsSomething = Boolean(result.exercises?.length || result.cardioMinutes || result.remove?.length || result.replace?.length || result.move?.length || result.rename?.length || result.accessoriesMinutes || result.label || result.note);
    // A request, not a workout (Romi, 26 Nov: "Bro, kan du ändra så att…"): no numbers, a full sentence asking for
    // something. It goes to Marcus as feedback by itself instead of "Nothing to log".
    const asksForSomething = !logsSomething && !voice && !fixing && !/\d/.test(said) && said.trim().split(/\s+/).length >= 5 && /\?|\b(kan du|kan ni|can you|could you|please|snälla|lägg till|add|make|gör|fixa?|want|vill|should|borde|bro|wish|önskar|feature|idea|idé)\b/i.test(said);
    if (voiceBody && !logsSomething) { addLog(said, [`Bodyweight ${voiceBody.kg} kg ${onDay(voiceBodyDay)}`], { by: 'phone' }); view.asked = null; }
    else if (asksForSomething) await routeFeedback(said, said);
    else if (result.feedback && !logsSomething) await routeFeedback(result.feedback, said);
    else if (view.confirm && (YES.test(said) || NO.test(said))) answerConfirm(YES.test(said));
    else if (result.remove?.length && voice) {
      view.confirm = { result, date, said, heard, text: describeRemoval(result) };
      view.scrollTarget = null;
    } else applyResult(result, date, said, voice ? heard : '');
    // A question about part of the note (missing reps): above the box where it's seen, and sent with the next note so
    // the answer completes it.
    if (result.unclear && logsSomething) {
      view.asked = { question: result.unclear, said, at: Date.now(), fill: result.fill || '' };
      view.status = result.unclear;
      askFor(result.fill, '');
    } else if (logsSomething) view.asked = null;
    if (result.feedback && logsSomething) routeFeedback(result.feedback, said).catch((error) => addLog(said, [`Feedback not sent: ${error.message}`]));
    if (view.editDay !== view.editContext?.date) view.editContext = null;
    view.fixing = null;
    if (view.retryVoice) dropVoice(view.retryVoice);
    view.retryVoice = null;
    done = !view.confirm && !result.unclear && !view.draft.trim() && !view.listening && view.pending.length === 1;
  } catch (error) {
    // A friend's note the AI has a question about: the question shows above the box with an example answer in it, nothing
    // is logged, and the note goes along with their answer.
    if (error.question && (text || heard) && !view.isAdmin && !view.sandbox && !view.fixing) {
      view.asked = { question: error.question, said: text || heard, at: Date.now(), fill: error.fill || '' };
      view.draft = '';
      view.status = error.question;
      openChat();
      view.sheetH = SHEET_PEEK;
      askFor(error.fill, error.guess);
      secondTry({ text, audio, live, heard: heard || early, date, asked: view.asked });
      return;
    }
    // Busy or offline: it waits and tries again by itself; nothing for the person to do.
    if (error.later && !view.fixing) {
      await queueLater({ prompt: text, said: text || heard || error.heard || live || 'Voice note', date: pending.date, known: pending.known, live, voice, heard: heard || error.heard || '', context: sentContext || noteContext() });
      return;
    }
    const spoken = heard || error.heard || '';
    const rescue = error.unclear && spoken && !view.fixing ? localSetEdit(spoken, view.editContext?.date || guessDate(spoken, null)) : null;
    if (rescue) {
      applySetEdit(rescue, spoken);
      return;
    }
    view.composerDate = date === todayIso() ? null : date;
    openChat();
    const voiceId = voice ? `voice-${Date.now()}` : null;
    if (voiceId) keepVoice(voiceId, voice);
    const words = text || heard || error.heard || live || 'Voice note';
    // A question back (nothing could be logged without it): above the box, with an example answer in the box, and the
    // note goes along with the answer so "10" is enough.
    if (error.question) {
      view.asked = { question: error.question, said: words, at: Date.now(), fill: error.fill || '' };
      view.status = error.question;
      askFor(error.fill, error.guess);
      secondTry({ text, audio, live, heard: heard || early || error.heard || '', date, asked: view.asked });
    } else if (!view.draft.trim() && words !== 'Voice note') view.draft = words;
    view.promptFlash = Date.now();
    view.focusDraft = true;
    const kept = voice && !error.unclear ? (words !== 'Voice note' ? ' Your words are saved, tap Try again.' : ' Your recording is saved, tap Try again.') : '';
    addLog(words, [`Not logged: ${error.message}${kept}`], { ...(voiceId ? { voiceId } : {}), ...(voice && !text && words !== 'Voice note' ? { heard: words } : {}), ...(error.engine ? { by: error.engine, raw: error.raw } : {}) });
  } finally {
    dropHeld(held);
    view.pending = view.pending.filter((item) => item !== pending);
    /* closes the keyboard only if it's the note box's: a set box you're fixing keeps it (21 Dec: 1025 became 10 kg + "25" in the box) */
    if (done && !desktopQuery.matches && document.activeElement?.id === 'draft') document.activeElement.blur();
    if (view.composer && !view.showQuick) showChat();
    render();
    scrollChat();
  }
};

// Whisper writes what was said as a sentence ("Bench 120 for one."): without the full stops, commas and number words it
// reads like a typed note, so the phone can log it on its own.
const SPOKEN_NUMBERS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, ninety: 90, två: 2, tre: 3, fyra: 4, fem: 5, sju: 7, åtta: 8, nio: 9, tio: 10, tolv: 12, femton: 15, tjugo: 20, trettio: 30, fyrtio: 40, femtio: 50, sextio: 60, nittio: 90 };
const spokenAsTyped = (said) => String(said || '').toLowerCase()
  .replace(/[.,!?;:]+(?=\s|$)/g, ' ')
  .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|ninety|tolv)\b|(?<![\p{L}])(två|tre|fyra|fem|sju|åtta|nio|tio|femton|tjugo|trettio|fyrtio|femtio|sextio|nittio)(?![\p{L}])/gu, (word) => String(SPOKEN_NUMBERS[word]))
  .replace(/\b(times|gånger)\b/g, 'x')
  .replace(/\s+/g, ' ').trim();

// Taps that change what's shown keep the thing you tapped under your finger: its place on screen is noted before the
// redraw and the page (or the panel it sits in) is shifted back by however much it moved.
const KEEP_STILL = new Set(['pick-trend', 'trend-more', 'cal-all', 'range', 'toggle-line', 'muscle-mode', 'web-now', 'level-info', 'pick-week', 'toggle-exodia', 'accessories', 'toggle-info', 'pick-point', 'toggle-session', 'home-more', 'said-open']);
const scrollerOf = (element) => {
  for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) return node;
  }
  return null;
};
const anchorOf = (target) => {
  const keys = ['action', 'name', 'date', 'index', 'mode', 'days', 'now', 'level', 'where', 'line', 'from', 'at'];
  const selector = keys.filter((key) => target.dataset[key] !== undefined).map((key) => `[data-${key}="${CSS.escape(target.dataset[key])}"]`).join('');
  return { selector, right: Boolean(target.closest('.right')), top: target.getBoundingClientRect().top };
};
// A "show more" button sits under what it opens, so keeping the button still would carry you to the bottom of
// everything it just opened (Show every year landed on 2021). Opening one keeps the top of that list still instead,
// so you read on from where you were; more days on Home simply appear under the ones you've seen.
const OPENS_ABOVE = { 'cal-all': '.calCard .calStats', 'trend-more': '.liftList', 'home-more': null };
const stillPoint = (action, target) => {
  const opening = (action === 'cal-all' && !view.calAll) || (action === 'trend-more' && !view.trendMore) || action === 'home-more';
  if (!opening || !(action in OPENS_ABOVE)) return anchorOf(target);
  const top = OPENS_ABOVE[action] && document.querySelector(OPENS_ABOVE[action]);
  return top ? { selector: OPENS_ABOVE[action], right: Boolean(top.closest('.right')), top: top.getBoundingClientRect().top } : null;
};
const keepAnchor = (anchor) => {
  const found = [...document.querySelectorAll(anchor.selector)].find((element) => Boolean(element.closest('.right')) === anchor.right);
  if (!found) return;
  const moved = found.getBoundingClientRect().top - anchor.top;
  if (Math.abs(moved) < 1) return;
  const scroller = scrollerOf(found);
  if (scroller) scroller.scrollTop += moved;
  else window.scrollBy(0, moved);
};
// An opened day glides to the middle of the screen (or, if it's taller than the screen, its top just under the bar).
// Your last own touch, scroll or key: a result that lands while you're doing something else never moves the page.
let lastUserAt = 0;
for (const type of ['pointerdown', 'wheel', 'touchmove', 'keydown']) document.addEventListener(type, () => { lastUserAt = Date.now(); }, { capture: true, passive: true });
const userBusy = () => Date.now() - lastUserAt < 1500 && lastUserAt > (view.sentAt || 0) + 400;
// What's on its way (the counting rows) and then what landed (the glowing lifts, or the day) is brought fully into
// view between the top bar or toast and the box. The open panel (and its dimming) folds to its peek first,
// unless you're typing in it. Anything taller than the room shows from its top.
const focusLanded = (date, selector = '.exercise.glow', again = true, tries = 0) => {
  const card = document.getElementById(`session-${date}`);
  if (userBusy()) return;
  // Sent from another page: Home is on its way (revealDay), so wait for the day to be there.
  if (!card || view.route !== 'home') { if (tries < 15) setTimeout(() => focusLanded(date, selector, again, tries + 1), 80); return; }
  if (again && view.composer && !sheetPeek() && !view.draft.trim()) {
    setSheet(SHEET_PEEK, true);
    setTimeout(() => focusLanded(date, selector, false), 320);
    return;
  }
  const parts = [...card.querySelectorAll(selector)];
  const boxes = (parts.length ? parts : [card]).map((element) => element.getBoundingClientRect());
  const target = { top: Math.min(...boxes.map((box) => box.top)), bottom: Math.max(...boxes.map((box) => box.bottom)) };
  const topBar = document.querySelector('.topbar')?.getBoundingClientRect().bottom || 0;
  const toast = document.querySelector('.toast')?.getBoundingClientRect().bottom || 0;
  const top = Math.max(topBar, toast, desktopQuery.matches ? 12 : 0) + 12;
  const dock = document.querySelector('.dock');
  const bottom = (dock ? dock.getBoundingClientRect().top : window.innerHeight) - 16;
  const need = target.bottom - target.top;
  const shift = need > bottom - top || target.top < top ? target.top - top : target.bottom > bottom ? target.bottom - bottom : 0;
  if (Math.abs(shift) < 4) return;
  const scroller = scrollerOf(card);
  pageFree(); (scroller || window).scrollBy({ top: shift, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
};
const centreDay = (date) => {
  const card = document.getElementById(`session-${date}`);
  if (!card) return;
  const rect = card.getBoundingClientRect();
  const box = { top: rect.top, height: dayHeights.get(card) || rect.height };
  const top = desktopQuery.matches ? 24 : 72;
  const room = window.innerHeight - top - 120;
  const shift = box.height < room ? box.top + box.height / 2 - (top + room / 2) : box.top - top;
  const scroller = scrollerOf(card);
  pageFree(); if (scroller) scroller.scrollBy({ top: shift, behavior: 'smooth' });
  else window.scrollBy({ top: shift, behavior: 'smooth' });
};

// Days and rows glide instead of jumping. A day that opens or closes goes from its old height to its new one, so the
// days under it slide along; closing, what it showed stays inside and fades while the day folds up over it. Its final
// height is kept for centreDay, which runs while it is still growing.
const dayHeights = new WeakMap();
const GLIDE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const dayBefore = (date) => {
  const card = document.getElementById(`session-${date}`);
  if (!card || !card.animate || reducedMotion.matches) return null;
  return { date, height: card.offsetHeight, closing: view.open.has(date) ? card.cloneNode(true) : null };
};
const glideDay = (before) => {
  const card = document.getElementById(`session-${before.date}`);
  if (!card) return;
  const height = card.offsetHeight;
  if (Math.abs(height - before.height) < 2) return;
  dayHeights.set(card, height);
  card.classList.add('gliding');
  let ghost = null;
  if (before.closing) {
    // A still copy of the open day, nothing in it tappable or findable, under the day's own head.
    ghost = document.createElement('div');
    ghost.className = 'dayGhost';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.append(...before.closing.childNodes);
    for (const element of ghost.querySelectorAll('*')) {
      for (const name of [...element.getAttributeNames()]) if (name === 'id' || name === 'for' || name === 'name' || name.startsWith('data-') || name.startsWith('aria-')) element.removeAttribute(name);
      if (element.matches('input, textarea, button, a')) element.setAttribute('tabindex', '-1');
      // Copies would play their arrival animations again.
      element.classList.remove('landing', 'glow', 'enter');
    }
    ghost.querySelector('.editHint')?.remove();
    card.append(ghost);
    // The copy is gone before the closed day's one-line summary fades in, so the two never sit on top of each other.
    ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, easing: 'ease-out', fill: 'forwards' });
    card.querySelector(':scope > .daySummary')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, delay: 110, easing: 'ease-out', fill: 'backwards' });
  }
  const animation = card.animate([{ height: `${before.height}px` }, { height: `${height}px` }], { duration: 260, easing: GLIDE });
  const done = () => {
    card.classList.remove('gliding');
    ghost?.remove();
    dayHeights.delete(card);
  };
  animation.finished.then(done, done);
};

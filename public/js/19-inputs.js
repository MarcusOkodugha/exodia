'use strict';
// Typing and other input events, drop and paste, invites, start-up calls.

let friendSearchTimer = null;
// What a kg or reps box holds as a number: "100kg" is 100, "102,5" is 102.5, "5+3" is 5, letters are nothing. Kept as
// typed before, "100kg" made the set drop out of every total without a word (22 Dec).
/* A number you tap has the cursor after it (Marcus, 28 Dec), so a whole new one typed there landed on the old: 102.5 on 100 was
   100102.5 kg, with a PR (1 Jan). The moment the two together are more than anyone lifts, or no weight at all, what you typed is the number. Changing the end
   (0, a decimal, backspace) is as it was. */
const TOO_MUCH = { kg: () => 500, reps: (plain) => (plain ? 30 : 100) };
let numberAt = '', numberTyped = 0; /* the box you typed in last, and when: a redraw that puts the cursor back in it is no new tap */
const boxOf = ({ dataset }) => [dataset.date, dataset.exercise, dataset.set, dataset.field].join('|');
document.addEventListener('focusin', ({ target }) => {
  if (!TOO_MUCH[target.dataset?.field]) return;
  if (boxOf(target) === numberAt && Date.now() - numberTyped < 4000) return;
  target.stood = target.value;
});
/* tapped again with the cursor already in it: it can stand between two digits now (32 on 30 became 3320) */
document.addEventListener('click', ({ target }) => { if (TOO_MUCH[target.dataset?.field]) target.stood = target.value; });
const numberAnew = (box, event, plain) => {
  const { stood } = box, many = stood && event.inputType === 'insertText' ? box.value.length - stood.length : 0, end = box.selectionStart;
  const typed = many > 0 && end >= many ? box.value.slice(end - many, end) : '', added = typed && box.value.slice(0, end - many) + box.value.slice(end) === stood ? typed : '';
  numberAt = boxOf(box);
  numberTyped = Date.now();
  if (!/^[1-9]/.test(added)) { box.stood = ''; return; }
  const both = Number(numberIn(box.value)), nothing = /[.,]/.test(stood) && (both * 4) % 1 !== 0; /* 97.51: no such weight */
  if (!(both > TOO_MUCH[box.dataset.field](plain) || nothing)) return;
  box.value = added;
  box.setSelectionRange(added.length, added.length);
  box.stood = '';
  box.anew = true;
};
/* the browser may not see a number put in this way as changed: say it when you leave the box */
document.addEventListener('change', ({ target }) => { target.anew = false; }, true);
document.addEventListener('focusout', ({ target }) => { if (target.anew) target.dispatchEvent(new Event('change', { bubbles: true })); });
const numberIn = (text) => (String(text).replace(',', '.').match(/\d+(?:\.\d*)?|\.\d+/) || [''])[0];
// "L " at the start of a line becomes "Lat Pulldown " in place, before the frame is drawn, so nothing flickers; the
// caret lands after the space. One Backspace right after puts "L" back and that "L " is left alone from then on.
const completeShortcut = (box, event) => {
  const before = view.autoDraft === view.draft ? view.draft : null;
  const undo = view.autoUndo;
  view.autoUndo = null;
  let value = box.value;
  const caret = box.selectionStart;
  const marks = (before === null ? [] : view.autoNames || []).map((mark) => ({ ...mark }));
  const delta = value.length - (before ?? value).length;
  for (const mark of marks) if (value.slice(mark.at, mark.at + mark.name.length) !== mark.name && value.slice(mark.at + delta, mark.at + delta + mark.name.length) === mark.name) mark.at += delta;
  let kept = marks.filter((mark) => value.slice(mark.at, mark.at + mark.name.length) === mark.name);
  const end = undo ? undo.at + undo.name.length : -1;
  if (undo && event.inputType === 'deleteContentBackward' && caret === end && value === `${before.slice(0, end)}${before.slice(end + 1)}`) {
    value = `${value.slice(0, undo.at)}${undo.short}${value.slice(end)}`;
    box.value = value;
    box.setSelectionRange(undo.at + undo.short.length, undo.at + undo.short.length);
    view.autoDeclined = { at: undo.at, short: undo.short };
    kept = kept.filter((mark) => mark.at !== undo.at);
  } else if (event.inputType === 'insertText' && event.data === ' ' && caret === box.selectionEnd && !/^\//.test(value) && view.route !== 'admin' && view.route !== 'feedback') {
    const at = value.lastIndexOf('\n', caret - 2) + 1;
    const short = value.slice(at, caret - 1);
    const name = SHORTCUT_NO_SPACE.has(short.toUpperCase()) ? '' : SHORTCUTS[short.toUpperCase()];
    const declined = view.autoDeclined && view.autoDeclined.at === at && view.autoDeclined.short === short;
    if (name && !declined) {
      value = `${value.slice(0, at)}${name} ${value.slice(caret)}`;
      box.value = value;
      box.setSelectionRange(at + name.length + 1, at + name.length + 1);
      kept = kept.filter((mark) => mark.at !== at).concat({ at, name });
      view.autoUndo = { at, name, short };
    }
  }
  if (view.autoDeclined && value.slice(view.autoDeclined.at, view.autoDeclined.at + view.autoDeclined.short.length) !== view.autoDeclined.short) view.autoDeclined = null;
  view.autoNames = kept;
  view.autoDraft = value;
};
document.addEventListener('input', (event) => {
  const target = event.target;
  if (target.classList?.contains('fxFailNote')) { (view.failNotes ||= {})[target.dataset.at] = target.value; return; }
  if (target.id === 'planTime' && view.together) { view.together.calTime = target.value; target.parentElement?.classList.toggle('blank', !target.value); return; }
  if (target.id?.startsWith('calEmail-') && view.together) {
    (view.together.calEmails ||= {})[target.dataset.handle] = target.value;
    /* After Invite sent, a new email wakes the button as Add to calendar, without a redraw */
    const plan = togetherPlan();
    const button = document.querySelector('.tgSendForm .tgCta');
    if (button && plan && !isDraft(plan)) {
      const typed = view.together.inviteNote;
      const noteChanged = plan.edited || (typed !== undefined && typed.replace(/\s+/g, ' ').trim() !== (plan.note || ''));
      const calOnly = !noteChanged && calendarPending(plan);
      button.disabled = !(noteChanged || calOnly);
      button.classList.toggle('sent', button.disabled);
      button.textContent = calOnly ? 'Add to calendar' : noteChanged ? 'Notify again' : 'Invite sent';
    }
    return;
  }
  if (target.id === 'planInviteNote' && view.together) {
    view.together.inviteNote = target.value;
    // After sending, typing a different note turns the button into Notify again, without a redraw.
    const button = target.form?.querySelector('.tgCta');
    const plan = togetherPlan();
    if (button && plan && !isDraft(plan)) {
      const changed = plan.edited || target.value.replace(/\s+/g, ' ').trim() !== (plan.note || '');
      button.disabled = !changed;
      button.classList.toggle('sent', !changed);
      button.textContent = changed ? 'Notify again' : 'Invite sent';
    }
    return;
  }
  if (target.id === 'friendSearch') {
    const q = target.value;
    view.friendSearch = { q, people: view.friendSearch?.people || [], loading: true };
    clearTimeout(friendSearchTimer);
    friendSearchTimer = setTimeout(() => {
      if (q.trim().length < 2) {
        view.friendSearch = { q, people: [] };
        render();
        return;
      }
      socialPost('/api/friends', { action: 'search', q })
        .then(({ data }) => {
          if (view.friendSearch?.q !== q) return;
          view.friendSearch = { q, people: data.people || [] };
          render();
        })
        .catch(() => {
          view.friendSearch = { q, people: [] };
          view.friendNote = "You're offline. Search works when you're back.";
          render();
        });
    }, 250);
    render();
    return;
  }
  if (target.hasAttribute('data-share-name')) {
    view.shareName = target.value.slice(0, 30);
    const linkText = target.closest('.card').querySelector('.muted');
    if (linkText) linkText.textContent = inviteLink(view.shareName);
    const qr = target.closest('.card').querySelector('.qrCode');
    if (qr) qr.outerHTML = qrSvg(inviteLink(view.shareName));
    return;
  }
  if (target.dataset.onboard && view.onboard) {
    const key = target.dataset.onboard;
    view.onboard[key] = target.value;
    const filled = Boolean(target.value.trim());
    // The glow stays on a required field only while it's empty.
    if (key === 'first' || key === 'last') target.classList.toggle('needs', !filled);
    if (key === 'kg') target.closest('.bodyField')?.classList.toggle('needs', !filled);
    if (view.onboard.status && !onboardMissing().length) { view.onboard.status = ''; document.querySelector('.onboardStatus')?.remove(); }
    if (key !== 'first' && key !== 'last') return;
  }
  if (target.id === 'onboardLast' && view.onboard) {
    view.onboard.last = target.value;
    view.onboard.name = `${view.onboard.first || ''} ${view.onboard.last}`.trim();
    view.onboard.nameChecked = false;
    return;
  }
  if (target.id === 'onboardName' || target.id === 'onboardData') {
    if (target.id === 'onboardName' && onboardV2()) {
      view.onboard.first = target.value;
      view.onboard.name = `${view.onboard.first} ${view.onboard.last || ''}`.trim();
      view.onboard.nameChecked = false;
      return;
    }
    view.onboard[target.id === 'onboardName' ? 'name' : 'data'] = target.value;
    if (target.id === 'onboardName') {
      view.onboard.nameChecked = false;
      // A name someone already has opens their log by itself, a moment after typing stops; no Enter needed.
      clearTimeout(nameWatch);
      const typed = target.value.trim();
      if (typed.length >= 2) nameWatch = setTimeout(() => nameOwner(typed).then((owner) => {
        if (owner.key && view.onboard && !view.onboard.busy && view.onboard.name.trim() === typed) welcomeBack(owner.key, typed);
      }), 700);
    }
    if (target.id === 'onboardData') fitDraft(target);
    const prompt = document.querySelector('.onboardPrompt');
    const filled = view.onboard.data.trim().length > 0 || Boolean(view.onboard.file);
    if (target.id === 'onboardData' && prompt && prompt.classList.contains('hasText') !== filled) {
      render();
      document.getElementById('onboardData')?.setSelectionRange(target.value.length, target.value.length);
    }
    return;
  }
  if (target.id === 'search') {
    view.search.query = target.value;
    view.search.answer = target.value.trim() ? searchAnswer(target.value) : null;
    view.search.local = target.value.trim() && !view.search.answer ? searchLocal(target.value) : [];
    view.search.ai = [];
    view.search.loading = false;
    searchSeq += 1;
    clearTimeout(searchTimer);
    if (target.value.trim().length >= 3 && !view.search.answer) searchTimer = setTimeout(runAiSearch, 700);
    paintSearch();
    return;
  }
  if (target.id === 'draft') {
    const wasNote = view.noteForce, wasLock = view.noteLock;
    if (notesOn() && noteKeys(target, event)) { view.draft = target.value; } else { if (!view.noteForce && !view.noteAdd && !view.meeting) completeShortcut(target, event); view.draft = target.value; }
    if (!target.value && wasNote === 'training') view.noteForce = null;
    if (!target.value && wasNote === 'note' && event.inputType?.startsWith('delete') && !view.brain && !earth) noteLetGo(); /* all of it wiped out: the next thing is training again */
    if (!target.value.trim()) view.noteYes = false;
    if (view.noteHeld && target.value !== view.noteHeld) { view.noteHeld = null; view.noteYes = false; view.status = ''; document.querySelector('.dockStatus')?.remove(); } /* the line about the words as they were (17b-notes) */
    if (target.value) view.afterNote = null;
    if (view.noteForce !== wasNote || view.noteLock !== wasLock) { view.focusDraft = true; view.composer = true; if (typeof view.sheetH !== 'number') view.sheetH = SHEET_SMALL; render(); view.focusDraft = false; return; }
    keepDraft();
    if (!view.composer) {
      view.composer = true; if (view.nameSized) view.nameSized = false; if (view.liftGroup) view.liftGroup = null;
      view.sheetH = SHEET_SMALL;
      if (!view.composerDate) view.composerDate = todayIso();
    }
    fitDraft(target);
    syncDock();
    paintSlash();
    return;
  }
  if (target.dataset.field) {
    const session = sessionFor(target.dataset.date);
    const exercise = session.exercises[Number(target.dataset.exercise)];
    const index = Number(target.dataset.set);
    const group = exercise.sets.slice(index, index + (Number(target.dataset.count) || 1));
    const field = target.dataset.field;
    if (field === 'rpe') {
      const rpe = parseFloat(target.value.replace(',', '.'));
      const warm = /^\s*w/i.test(target.value); // W in the @ box marks a warm-up; a number or nothing makes it a working set
      for (const set of group) {
        if (rpe >= 1 && rpe <= 10) set.rpe = rpe;
        else delete set.rpe;
        if (warm) set.warmup = true;
        else delete set.warmup;
      }
      save();
      refreshSetCells(session, Number(target.dataset.exercise));
      return;
    }
    const bw = shownBodyweight(exercise.name) || isTimedLift(exercise.name) || exercise.sets.some(isHold);
    if (field === 'sec') {
      const sec = holdSeconds(target.value);
      for (const set of group) {
        delete set.copied;
        if (sec > 0) { set.sec = String(sec); set.reps = String(Math.max(1, Number(set.reps) || 1)); } else { delete set.sec; set.reps = ''; }
        if (set.kg === '') set.kg = '0';
        set.edited = true;
      }
      save();
      refreshSetCells(session, Number(target.dataset.exercise));
      return;
    }
    if (TOO_MUCH[field]) numberAnew(target, event, !bw && Number(exercise.sets[index].kg) > 0);
    for (const set of group) delete set.copied; /* your own number: no longer theirs */
    if (!exercise.theirs && !exercise.sets.some((set) => set.copied)) delete exercise.from;
    keepPlaces(session, exercise); /* the grey sets of last time stay where they are */
    const previous = exercise.sets[index][field];
    // Bodyweight work: an empty weight box is your bodyweight (BW), not a missing number.
    const typed = numberIn(target.value);
    for (const set of group) set[field] = field === 'kg' && bw && typed === '' ? '0' : typed;
    if (field === 'reps' && bw) for (const set of group) if (set.kg === '') set.kg = '0';
    // Later sets that still have the old weight follow a new one (filling in sets copied from last time), but never
    // while the box is empty mid-typing, and never sets you added or typed yourself.
    if (field === 'kg' && typed === '' && !bw) {
      save();
      refreshSetCells(session, Number(target.dataset.exercise));
      return;
    }
    if (field === 'kg') {
      for (const set of group) set.edited = true;
      for (let next = index + group.length; next < exercise.sets.length; next += 1) {
        if (!exercise.sets[next].edited && exercise.sets[next].kg === previous) {
          exercise.sets[next].kg = exercise.sets[index].kg;
          const box = document.querySelector(`input[data-field="kg"][data-date="${target.dataset.date}"][data-exercise="${target.dataset.exercise}"][data-set="${next}"]`);
          if (box) box.value = exercise.sets[next].kg;
        }
      }
    }
    save();
    refreshSetCells(session, Number(target.dataset.exercise));
  }
});

document.addEventListener('change', (event) => {
  const target = event.target;
  if (target.dataset.cardioDate && target.dataset.cardioField) {
    const session = sessionFor(target.dataset.cardioDate);
    const parts = session ? cardioParts(session) : [];
    const part = parts[Number(target.dataset.index)];
    const raw = target.value.trim().replace(',', '.');
    const value = raw === '' ? 0 : Number(raw);
    if (part && Number.isFinite(value) && value >= 0) {
      const distance = target.dataset.cardioField === 'distance';
      const next = distance ? Math.round(swims(part.name) ? value : value * 1000) : Math.round(value);
      const fine = distance ? next <= 1000000 : next === 0 || (next >= 10 && next <= 100);
      const key = distance ? 'meters' : 'effort';
      if (fine && (Number(part[key]) || 0) !== next) {
        const words = distance ? (next ? humanMeters(next) : 'no distance') : next ? `${next}% effort` : 'no effort';
        changeWithUndo(`${part.name} ${words} ${onDay(session.date)}`, () => setCardioParts(session, parts.map((item) => (item === part ? rideBoth({ ...item, [key]: next, ...(distance && !(next && item.aboutTime) ? { guess: false } : {}) }) : item))), distance ? 'Change distance' : 'Change effort');
        save();
      }
    }
    render();
    return;
  }
  if (target.dataset.cardioDate) {
    const session = sessionFor(target.dataset.cardioDate);
    const minutes = Math.round(Number(target.value));
    if (session && minutes > 0 && minutes <= 600) {
      const parts = cardioParts(session);
      const part = parts[Number(target.dataset.index)];
      if (part && part.minutes !== minutes) {
        changeWithUndo(`${part.name} ${humanMinutes(minutes)} ${onDay(session.date)}`, () => setCardioParts(session, parts.map((item) => (item === part ? rideBoth({ ...item, minutes, guess: false }) : item))), 'Change cardio time');
        save();
      }
    }
    render();
    return;
  }
  if (target.dataset.dayLabel) {
    const session = sessionFor(target.dataset.dayLabel);
    if (session) {
      if (target.value.trim()) session.label = target.value.trim().slice(0, 40);
      else delete session.label;
      addLog('Name day', [session.label ? `Named ${dayLabel(session.date)} “${session.label}”` : `Removed the name of ${dayLabel(session.date)}`], { manual: true, tap: true });
      save();
      render();
    }
    return;
  }
  if (target.hasAttribute('data-name-input')) {
    const name = target.value.trim().slice(0, 40);
    const before = state.name || '';
    if (!name || name.toLowerCase() === before.toLowerCase()) {
      state.name = name || before;
      save();
      render();
      return;
    }
    // A name is an account, so someone else's can't be taken.
    nameOwner(name).then((owner) => {
      if (owner.taken || (owner.key && owner.key !== syncState.profile)) {
        view.toast = { kind: 'rep', title: `${name} is taken`, text: 'Names are accounts here. Pick another one.' };
        render();
        return;
      }
      state.name = name;
      save();
      render();
    });
    return;
  }
  if (target.dataset.field) {
    const session = sessionFor(target.dataset.date);
    const exercise = session.exercises[Number(target.dataset.exercise)];
    const set = exercise.sets[Number(target.dataset.set)];
    // A row emptied to be retyped stays while you're still in it (kg → reps → back); it only goes once you leave it
    // (the focus has moved by the next tick, so that's when it's decided).
    if (set && set.kg === '' && set.reps === '') {
      const row = target.closest('.setRow');
      setTimeout(() => {
        if (row && row.contains(document.activeElement)) return;
        const now = sessionFor(target.dataset.date)?.exercises[Number(target.dataset.exercise)];
        const still = now?.sets[Number(target.dataset.set)];
        if (!still || still.kg !== '' || still.reps !== '') return;
        now.sets.splice(Number(target.dataset.set), 1);
        const day = sessionFor(target.dataset.date);
        if (!now.sets.length) day.exercises.splice(Number(target.dataset.exercise), 1);
        if (!day.exercises.length && !day.cardio) state.sessions = state.sessions.filter((item) => item !== day);
        save();
        render();
      }, 30);
      return;
    }
    const removed = false;
    if (removed) exercise.sets.splice(Number(target.dataset.set), Number(target.dataset.count) || 1);
    if (exercise.sets.length === 0) session.exercises.splice(Number(target.dataset.exercise), 1);
    if (session.exercises.length === 0 && !session.cardio) state.sessions = state.sessions.filter((item) => item !== session);
    const changed = exercise.sets[Number(target.dataset.set)];
    if (changed && changed.kg !== '' && changed.reps !== '') addLog('Edit numbers', [`${exercise.name} set ${Number(target.dataset.set) + 1} is now ${setWords(exercise.name, changed)}${changed.rpe ? ` @${changed.rpe}` : ''} ${onDay(session.date)}`], { manual: true, tap: true, merge: `set:${session.date}:${exercise.name}:${target.dataset.set}` });
    checkPr(exercise.name, session.date);
    save();
    // Going from kg to reps (a tap or Tab) fires this first. Redrawing then would swap the box being typed in and drop
    // the phone's keyboard, so while the next box is another set's, the redraw waits until you leave the numbers.
    if (removed) render();
    else setTimeout(() => {
      if (document.activeElement?.matches?.('.page input[data-field]')) view.renderOnBlur = true;
      else render();
    });
  } else if (target.dataset.action === 'import-file' && target.files[0]) {
    const picked = target.files[0];
    target.value = '';
    view.showQuick = false;
    attachFile(picked);
  } else if (target.dataset.action === 'onboard-file' && target.files[0] && view.onboard) {
    const picked = target.files[0];
    target.value = '';
    readFileText(picked).then((text) => {
      view.onboard.file = { name: picked.name, text };
      view.onboard.status = '';
      render();
    }).catch((error) => {
      view.onboard.status = error.message || 'Could not read that file. Try saving it as CSV.';
      render();
    });
  } else if (target.dataset.action === 'import' && target.files[0]) {
    target.files[0].text().then((text) => {
      const restored = JSON.parse(text);
      if (!Array.isArray(restored.sessions)) throw new Error('Not an Exodia backup');
      state = { ...restored, deviceId: state.deviceId };
      save();
      render();
    }).catch((error) => alert(error.message));
  }
});

// Drop or paste a file anywhere on the page: it goes through the same reader as the paperclip.
const takeFile = (picked) => {
  if (view.onboard) {
    readFileText(picked).then((text) => {
      view.onboard.file = { name: picked.name, text };
      view.onboard.status = '';
      render();
    }).catch((error) => {
      view.onboard.status = error.message || 'Could not read that file. Try saving it as CSV.';
      render();
    });
    return;
  }
  attachFile(picked);
};
// Move to a date from the picker (any past day, not just the last three weeks).
// A lift's name typed right on the lift while editing a day: Enter or leaving the field renames it, with Undo.
const renameInPlace = (input) => {
  const from = input.dataset.rename;
  const date = input.dataset.renameDate;
  const typed = input.value.trim();
  const to = typed ? exerciseNameFor(typed) : '';
  if (!to || to === from || !sessionFor(date)?.exercises.some((exercise) => exercise.name === from)) {
    input.value = from;
    return;
  }
  input.dataset.rename = to;
  changeWithUndo(`${from} is now ${to}`, () => renameExercise(date, from, to), `Rename ${from} to ${to}`);
  save();
  if (view.editContext?.date === date) view.editContext.names = (sessionFor(date)?.exercises || []).map((exercise) => exercise.name);
  glowFor([{ date, name: to }]);
  render();
};
document.addEventListener('keydown', (event) => {
  const input = event.target.closest?.('input[data-rename]');
  if (!input) return;
  if (event.key === 'Enter') { event.preventDefault(); input.blur(); }
  if (event.key === 'Escape') { input.value = input.dataset.rename; input.blur(); }
});
document.addEventListener('focusout', (event) => {
  const input = event.target.closest?.('input[data-rename]');
  if (input && !redrawing) renameInPlace(input);
});
// The iPhone asks "Undo Typing" with two buttons when it is shaken, or just picked up, as long as it remembers something you typed,
// also long after it was sent or saved (Marcus, 28 Dec: "its tow buttons get stuck at the top and i have to close exodia"). No page may
// close that question or switch it off, so once you are done writing the iPhone is left with nothing to ask about: a frame that goes
// away makes Safari's engine forget what was typed (FrameLoader::closeURL in WebKit). While you write, shaking still takes back your
// words; Exodia's own Undo is another thing (01-core). Never while a finger is down: that could lose a tap. Held by tools/safari-check.cjs.
let typedIn = null, typedWords = false, typedTimer = 0, fingerIsDown = false, fingerLeft = -9999;
const hasWords = (field) => Boolean(field.value ?? field.textContent);
const forgetTyping = () => {
  clearTimeout(typedTimer); typedIn = null;
  const frame = document.createElement('iframe');
  frame.hidden = true;
  document.documentElement.appendChild(frame);
  frame.remove();
};
/* A box left without a finger may be the iPhone's question itself taking over while you write: it gets time for your answer. */
const forgetSoon = () => {
  clearTimeout(typedTimer);
  if (typedIn) typedTimer = setTimeout(() => {
    if (fingerIsDown) return; /* the finger lifting starts it again */
    if (typedIn === document.activeElement && (hasWords(typedIn) || !typedWords)) return; /* still writing */
    forgetTyping();
  }, typedIn === document.activeElement || performance.now() - fingerLeft < 1000 ? 600 : 4000);
};
if (APPLE_TOUCH) {
  document.addEventListener('input', ({ target }) => { typedIn = target; typedWords = hasWords(target); }, true);
  document.addEventListener('pointerdown', () => { fingerIsDown = true; clearTimeout(typedTimer); }, { capture: true, passive: true });
  for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, () => { fingerIsDown = false; fingerLeft = performance.now(); forgetSoon(); }, { capture: true, passive: true });
  for (const type of ['focusout', 'keyup']) document.addEventListener(type, forgetSoon, true);
  document.addEventListener('visibilitychange', () => { fingerIsDown = false; if (document.hidden && typedIn) forgetTyping(); });
}
// Pick a date: the iPhone's date wheel sends a change on every turn, so the day only moves once the wheel is closed
// (14 Dec: a day moved while still choosing).
document.addEventListener('focusout', (event) => {
  const input = event.target.closest?.('input[data-move-from]');
  if (input && input.dataset.picked) moveByPicker(input);
});
document.addEventListener('change', (event) => {
  const input = event.target.closest?.('input[data-move-from]');
  if (!input) return;
  input.dataset.picked = '1';
  if (document.activeElement !== input) moveByPicker(input);
});
const moveByPicker = (input) => {
  delete input.dataset.picked;
  if (!input.value || input.value === input.dataset.moveFrom || input.value > todayIso()) return;
  const session = sessionFor(input.dataset.moveFrom);
  if (!session) return;
  const to = input.value;
  view.editDay = null;
  view.moveDay = null;
  changeWithUndo(`Moved ${dayLabel(session.date)} to ${dayLabel(to)}`, () => moveSession(session, to), `Move to ${dayLabel(to)}`);
  glowFor([{ date: to, name: null }]);
  view.open.add(to);
  view.scrollTarget = to;
  render();
};
const hasFiles = (event) => [...(event.dataTransfer?.types || [])].includes('Files');
let dragDepth = 0;
document.addEventListener('dragenter', (event) => {
  if (!hasFiles(event)) return;
  dragDepth += 1;
  document.body.classList.add('dropping');
});
document.addEventListener('dragleave', (event) => {
  if (!hasFiles(event)) return;
  dragDepth = Math.max(0, dragDepth - 1);
  if (!dragDepth) document.body.classList.remove('dropping');
});
document.addEventListener('dragover', (event) => {
  if (hasFiles(event)) event.preventDefault();
});
document.addEventListener('drop', (event) => {
  dragDepth = 0;
  document.body.classList.remove('dropping');
  const files = [...(event.dataTransfer?.files || [])];
  if (!files.length) {
    // A link dragged out of Google Drive or Sheets: the app can't open it, so say how to get the file.
    const link = event.dataTransfer?.getData('text/uri-list') || '';
    if (/docs\.google\.com|drive\.google\.com/.test(link)) {
      event.preventDefault();
      openChat();
      addLog('Google link', ['Not logged: Exodia can’t open Google Drive links. In Sheets choose File → Download → Excel (.xlsx) or CSV, then drop that file here.']);
      render();
    }
    return;
  }
  event.preventDefault();
  takeFiles(files);
});
document.addEventListener('paste', (event) => {
  const files = [...(event.clipboardData?.files || [])];
  // Training pasted as text: on the first screen it goes in by itself once you've seen it land in the box; in the box
  // later the send button pulses until you send (new people didn't know a paste still needed a tap).
  const pasted = files.length ? '' : event.clipboardData?.getData('text') || '';
  if (pasted.trim().length > 15 && /\d/.test(pasted)) {
    if (event.target.id === 'onboardData') setTimeout(() => { const go = document.querySelector('[data-action="onboard-start"]'); if (go && view.onboard?.data.trim() && !view.onboard.busy) { go.disabled = false; go.click(); } }, 700);
    else if (event.target.id === 'draft') setTimeout(() => document.querySelector('.dock .roundBtn.send[data-action="send"]')?.classList.add('nudge'), 150);
  }
  if (!files.length) return;
  event.preventDefault();
  takeFiles(files);
});

// The orange copy of the text scrolls with the box, so a long message never drifts from the cursor.
document.addEventListener('scroll', (event) => {
  if (event.target.id !== 'draft') return;
  const mirror = document.querySelector('.promptMirror');
  if (mirror) mirror.scrollTop = event.target.scrollTop;
}, true);
document.addEventListener('keydown', (event) => {
  // See how you grew open: ← and → step one training day back or on.
  if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && !event.metaKey && !event.altKey && growHere(growOn) && !event.target.closest?.('input, textarea, [contenteditable]')) {
    growHere(() => {
      const scroll = document.querySelector('.growScroll'), days = growDays(), at = days.indexOf(growDate());
      const day = days[Math.max(0, Math.min(days.length - 1, at + (event.key === 'ArrowLeft' ? -1 : 1)))];
      if (scroll && day) { event.preventDefault(); growScrollTo(scroll, day, true); }
    });
    return;
  }
  // Enter in the context box of a message that didn't go through: Yes, build it.
  if (event.key === 'Enter' && event.target.classList?.contains('fxFailNote')) { event.preventDefault(); event.target.closest('.fxFail')?.querySelector('[data-action="fail-build"]')?.click(); return; }
  if (event.key === 'Escape' && view.squadFull) { view.squadFull = false; viewBack(); render(); return; }
  if (event.key === 'Escape' && view.musclePick) pickMuscle(null);
  else if (event.key === 'Escape' && view.aside && asideFits() && !view.composer && !editing()) asideShut();
  if (event.target.id === 'search' && event.key === 'Enter') {
    event.preventDefault();
    clearTimeout(searchTimer);
    runAiSearch();
    return;
  }
  if (event.target.id === 'draft' && event.key === 'Tab' && !event.shiftKey && (liftGuess() || cardioGuess() || shortGuess() || numberGuess())) { event.preventDefault(); takeGuess(); return; }

  if (event.target.id === 'draft' && event.key === 'Tab' && slashOffer().length) {
    event.preventDefault();
    document.querySelector('.slashList .slashSuggest')?.click();
    return;
  }
  if (event.target.id === 'draft' && event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    /* a half-typed command ("/no") with one match completes like Tab instead of going to the AI (21 Dec) */
    if (/^\/[a-z]+$/i.test(view.draft) && slashOffer().length === 1 && slashOffer()[0][0] !== view.draft.toLowerCase()) { document.querySelector('.slashList .slashSuggest')?.click(); return; }
    send();
  }
  // ⌘Z / Ctrl+Z undoes, with Shift it redoes, when you are not typing in a field.
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z' && !event.target.closest('input, textarea, [contenteditable]')) {
    if (view.toast?.noteBack && !event.shiftKey) { event.preventDefault(); noteIn(); return; } /* the note you just deleted */
    event.preventDefault();
    if (event.shiftKey) redoStep();
    else undoStep();
    render();
    return;
  }
  if (event.key === 'Escape' && (view.menu || view.composer)) {
    view.menu = false;
    view.composer = false;
    document.activeElement?.blur();
    render();
    return;
  }
  const typing = event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey;
  if (typing && !event.target.closest('input, textarea, select, [contenteditable]')) document.getElementById('draft')?.focus();
});

const route = (event) => {
  const name = missionWay(event); if (name === null) return; /* the mission lies over the page, or was just closed: the page stays as it is */
  // A body opened full screen belongs to the page it was opened on; leaving the page closes it.
  const back = view.brain && mindFrom?.hash === location.hash ? mindFrom.top : null; /* the browser's Back out of Mind, to the page it was opened from */
  if (view.brain) leaveBrain();
  body3d?.collapse();
  view.body3dOpen = false;
  document.querySelector('.b3dList')?.remove();
  if (view.moment && name !== 'trends') { view.moment = null; momentOff(); } /* away from it another way than Done: it still waits */
  if (name === 'notes') { history.replaceState(null, '', '#/'); route(); if (notesOn()) { if (typeof mindGo === 'undefined') addEventListener('DOMContentLoaded', () => mindGo(), { once: true }); else mindGo(); } return; } /* the Notes page of before 26 Dec: your notes live in the brain */
  const profile = name.match(/^me\/([a-f0-9]{32})$/);
  if (profile) {
    history.replaceState(null, '', '#/');
    joinProfile(profile[1]).then(render);
    view.route = 'home';
    render();
    return;
  }
  // Leaving Home remembers how far down you were; coming back puts you there again, not at the top.
  // Kept while you scroll (homeKept), never read here: on the browser's Back the page already stands where the other page was, and Home
  // took that over and opened scrolled down (Marcus, 27 Dec: "for no reason when you never did it").
  const planDay = name.match(/^together\/(\d{4}-\d{2}-\d{2})$/);
  if (planDay) {
    startTogether();
    view.together.date = planDay[1] < todayIso() ? todayIso() : planDay[1];
    view.together.chosen = true;
    view.togetherWith = true;
    history.replaceState(null, '', '#/together');
    loadSocial();
    syncTogether();
    if (planDay[1] < todayIso()) view.whenTo = planDay[1];
    route();
    view.togetherWith = null;
    if (planDay[1] < todayIso()) { view.visitOpen = planDay[1]; view.whenTo = planDay[1]; render(); }
    return;
  }
  const friendPage = name.match(/^friend\/([a-f0-9]{16})$/);
  const wasRoute = view.route;
  view.route = friendPage ? 'friend' : ['trends', 'you', 'log', 'admin', 'feedback', 'import', 'help', 'friends', 'together', 'notifications', ...(notesOn() ? ['ideas'] : [])].includes(name) ? name : 'home';
  view.friendHandle = friendPage ? friendPage[1] : null;
  /* what was open on one page never carries to the next: a picked muscle, the (i)s, the level info (2 Dec) */
  if (wasRoute !== view.route && (view.aside || wasRoute === 'trends' || view.route === 'trends')) view.rightTo = wasRoute === 'trends' || view.route === 'trends' ? 0 : view.asideFrom || 0; /* the computer's right side: Trends where it stood, another content from its top */
  if (wasRoute !== view.route || friendPage) { if (view.aside) view.aside = null; view.musclePick = null; view.sumWhy = false; view.levelInfo = null; view.anatomyMin = 0; }
  if (view.route !== 'you') view.setupNote = false;
  if (view.toast?.undo && wasRoute && wasRoute !== view.route) view.toast = null;
  if (['friends', 'together', 'friend', 'notifications'].includes(view.route)) loadSocial();
  if (view.route === 'notifications') markInvitesSeen();
  if (view.route === 'together') markPlansSeen();
  if (view.route === 'friends') loadEveryone();
  if (view.route === 'together' && wasRoute !== 'together') {
    view.whenScroll = null;
    view.visitOpen = null;
    if (!view.togetherWith) startTogether();
    view.togetherWith = null;
  }
  noteUse('view', view.route);
  if (view.route !== 'log') {
    view.logDate = null;
    view.logLift = null;
  }
  if (view.route === 'admin') view.adminRows = null;
  view.menu = false;
  scrollPage(0);
  render();
  // Arrived by a swipe: the new page slides in from that side.
  if (view.pageEnter) {
    document.querySelector('main.page')?.classList.add(`enter-${view.pageEnter}`);
    view.pageEnter = null;
  }
  if (view.route === 'home' && view.homeScroll && !view.trendScroll) scrollPage(view.homeScroll);
  if (view.route === 'log' || (view.route === 'admin' && view.adminTab === 'chat')) scrollPage(scroller().scrollHeight);
  if (back !== null) scrollPage(back);
};
// Send invite (a draft) or Notify again (a sent plan that changed): everyone in it hears once, with the typed note.
document.addEventListener('submit', (event) => {
  if (!event.target.closest('.tgSendForm')) return;
  event.preventDefault();
  const note = (document.getElementById('planInviteNote')?.value || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  const plan = togetherPlan();
  // Nobody picked yet: the people to pick from light up once, right where they are.
  if (!plan || !plan.members.some((member) => !member.me)) {
    document.querySelectorAll('.tgWho .tgP:not(.me)').forEach((person, index) => person.animate([{ transform: 'none' }, { transform: 'translateY(-5px)' }, { transform: 'none' }], { duration: 420, delay: index * 60, easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)' }));
    document.querySelectorAll('.tgWho .tgP:not(.me):not(.on)').forEach((person) => person.animate([{ opacity: 0.38, filter: 'grayscale(1)' }, { opacity: 1, filter: 'grayscale(0)' }, { opacity: 0.38, filter: 'grayscale(1)' }], { duration: 1100, easing: 'ease-in-out' }));
    return;
  }
  document.activeElement?.blur?.();
  const draft = isDraft(plan);
  /* Only a new email after Invite sent: put it in the calendar, tell nobody in Exodia again */
  if (!draft && !plan.edited && note === (plan.note || '') && calendarPending(plan)) { calendarSend(plan, note); view.together.calEmails = undefined; render(); return; }
  Object.assign(plan, { sent: true, edited: false, note, noteBy: note ? 'me' : '' });
  view.together.inviteNote = undefined;
  const me = plan.members.find((member) => member.me);
  if (me && draft) me.going = 'yes';
  render();
  togetherSend({ action: draft ? 'send' : 'notify', note });
  calendarSend(plan, note);
});
window.addEventListener('hashchange', route);
const homeKept = ({ target }) => { if ((target === document || target.id === 'app') && pageMoved() && view.route === 'home' && /^#?\/?$/.test(location.hash)) view.homeScroll = scroller().scrollTop; };
document.addEventListener('scroll', homeKept, { passive: true, capture: true });
/* Exodia at the top, when you are far down Home: you see the page travel up to its start (Marcus, 1 Jan). From another page it is the way Home, as
   before; under Mind, the map or anything else that covers Home it does nothing. Held by tools/leave-check.cjs. */
document.addEventListener('click', (event) => {
  const name = event.target.closest?.('.brand, .sideBrand, .drawerBrand, [data-menu="home"]');
  if (!name || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || view.route !== 'home' || !/^#?\/?$/.test(location.hash) || pageCovered() || scroller().scrollTop < 1) return;
  event.preventDefault();
  if (view.menu) { view.menu = false; render(); }
  pageFree(); scroller().scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
});
desktopQuery.addEventListener('change', render);
view.focusDraft = desktopQuery.matches;
// /Patrik: an invite with a name. Fill it in on a fresh device and say hello by name.
const invitedName = (() => {
  let name = '';
  try { name = decodeURIComponent(location.pathname.slice(1)).replace(/\/$/, ''); } catch { return ''; }
  return /^\p{L}[\p{L}\- ]{0,29}$/u.test(name) && !['join', 'marcus', 'api', 'me'].includes(name.toLowerCase()) ? name.replace(/-/g, ' ') : '';
})();
if (invitedName) {
  history.replaceState(null, '', `/${location.hash}`);
  if (!state.name && !state.started && state.sessions.length === 0) {
    view.invited = invitedName;
    view.onboard = { name: invitedName, data: '' };
  }
}
announceBuilds();
watchBuilds();
// A private /me/ link. From the home screen it is the owner's own app, so it opens straight away. In a browser it may
// be a link someone passed on (Romy's link sent to Adam), so ask first and say whose it is.
const linkedProfile = location.pathname.match(/^\/me\/([a-f0-9]{32})\/?$/);
const standalone = navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
if (linkedProfile && linkedProfile[1] !== syncState.profile) {
  if (standalone) joinProfile(linkedProfile[1]).then(render);
  else {
    view.linkOffer = { key: linkedProfile[1], name: '', days: 0 };
    fetch('/api/sync', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': linkedProfile[1] }, body: JSON.stringify({ peek: true }) })
      .then((response) => (response.ok ? response.json() : null))
      .then((body) => {
        if (body && view.linkOffer) Object.assign(view.linkOffer, { name: body.name || '', days: body.days || 0 });
        render();
      })
      .catch(() => null);
  }
}
// ?demo (the portfolio's iframe): example data held in memory only, so it never saves over a real log or syncs.
if (new URLSearchParams(location.search).has('demo')) {
  view.preview = true;
  // Marcus's real training (from /api/demo), opening on Trends; made-up example data only if that can't load.
  state = { version: 1, deviceId: state.deviceId, sessions: [], bests: {}, name: '', started: true, demo: true };
  if (!location.hash) history.replaceState(null, '', '#/trends');
  fetch('/api/demo').then((response) => (response.ok ? response.json() : Promise.reject(new Error('no demo'))))
    .then((data) => {
      if (!data.sessions?.length) throw new Error('no demo');
      Object.assign(state, { sessions: data.sessions, ...(data.body ? { body: data.body } : {}) });
      view.realDemo = true;
      // Opens on the deadlift chart: the lift that shows the most (the latest squat can be a light 20 × 10).
      if (!view.trendOpen) view.trendOpen = 'Deadlift';
    })
    .catch(() => Object.assign(state, { sessions: demoSessions(52), body: { kg: 85, sex: 'male' } }))
    .finally(() => {
      lastSaved = localJson();
      lastMeta = metaJson();
      // The log arriving isn't a new Exodia hit: no celebration over the demo.
      view.wasHit = undefined;
      render();
    });
  Object.assign(view, { onboard: null, linkOffer: null, open: new Set() });
  lastSaved = localJson();
  lastMeta = metaJson();
}
applyFlavor();
const resume = (() => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(RESUME_KEY) || 'null');
    sessionStorage.removeItem(RESUME_KEY);
    return saved && Date.now() - saved.at < 3600000 ? saved : null; /* an iPhone asleep halfway finishes loading when you come back */
  } catch {
    return null;
  }
})();
if (resume) Object.assign(view, { open: new Set(resume.open || []), plusAt: resume.plusAt || null, trendOpen: resume.trendOpen ?? view.trendOpen, trendMore: Boolean(resume.trendMore), saidOpen: resume.saidOpen || null, ...(resume.draft ? { draft: resume.draft } : {}), ...(resume.log ? { changeLog: { ...resume.log, at: 0 } } : {}), updateTapped: Boolean(resume.tapped) });
if (resume?.says) modelSays(); /* it was writing what Exodia 2.0 is: it still does */
if (view.changeLog) loadChanges(); /* it was open when a newer version came: still there */
if (!view.draft) {
  try {
    const kept = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    if (kept?.text && Date.now() - kept.at < 24 * 3600000) { view.draft = kept.text; if (!resume && Date.now() - kept.at > 300000) noteLeft(kept.text); }
  } catch {
    /* nothing kept */
  }
}
route();
// The page and the menu (its own scroll, the friends list) come back exactly where they were, in the first frame.
const putBack = () => { scrollPage(resume.scroll || 0); ['.drawer', '.side', '#drawerList', '.fxScroll', '.right'].forEach((sel, index) => { const box = document.querySelector(sel); if (box && resume.menuTops?.[index]) box.scrollTop = resume.menuTops[index]; }); };
if (resume?.menu && !desktopQuery.matches) { Object.assign(view, { menu: true, menuShown: true }); render(); } /* route() closes the menu: open it again, already in place, no slide */
if (resume?.aside && asideFits()) { Object.assign(view, { aside: resume.aside, asideFrom: resume.asideFrom || 0, musclePick: resume.aside.kind === 'muscle' ? resume.aside.key : null }); render(); } /* the computer: the same details on the right */
if (resume?.rolled?.length) { rolledLate = { hash: location.hash, at: Date.now(), boxes: resume.rolled }; lateBack(document.getElementById('app')); }
if (resume) { putBack(); requestAnimationFrame(putBack); }
if (resume?.earth) earthBack(resume.earth);
if (resume?.time) timeOpen(earth ? null : resume.time);
// Back from loading a new version: fade in once the page is drawn and in place.
requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('resuming')));
// The 3D body takes a moment to build (three.js, the model, then the figure), so it starts as soon as the first
// screen is up, while the phone is idle, and is ready by the time Trends opens instead of appearing late.
// It waits until the first screen has settled, so it never competes with the opening itself.
// A page that shows a figure (Trends, a friend, the computer's right side) still starts it at once, from its slot.
setTimeout(() => (window.requestIdleCallback || ((run) => setTimeout(run, 400)))(() => { if (body3dOn()) loadBody3d(); }, { timeout: 4000 }), 2500);
noteUpdate();
pointManifest();
syncNow();
setInterval(() => {
  if (!document.hidden) syncNow();
}, 15000);
/* Past midnight with the app still open, the page said Today over yesterday, and a note typed the next morning landed on
   yesterday (22 Dec). The new day starts by itself; a day you picked, or one you're editing, stays. */
let openDay = todayIso();
const newDay = () => {
  if (openDay === todayIso()) return;
  if (view.composerDate === openDay && !view.dayPicked && !view.editContext) view.composerDate = null;
  openDay = todayIso();
  view.open.add(openDay);
  renderSoon();
};
setInterval(newDay, 20000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) newDay(); });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) syncNow();
});
window.addEventListener('online', () => syncNow());
/* A set box you're typing in stays in sight (Marcus, 7 Dec: + put the new set under the box and the number pad). Once
   the keyboard is up (and the box lifted with it), the page scrolls just enough to show the row above the box; checked
   again while the keyboard slides in. Never past the top bar. */
const keepEditInView = (input, under = Infinity) => {
  if (document.activeElement !== input || desktopQuery.matches || plusBusy()) return; /* never while + is being tapped */
  const vv = window.visualViewport;
  const dockTop = document.querySelector('.dock')?.getBoundingClientRect().top || Infinity;
  /* Clear of the box's 64 px fade too, not just the box. */
  const floor = Math.min(dockTop - 64, vv ? vv.offsetTop + vv.height : window.innerHeight, under) - 8;
  const row = (input.closest('.setRow') || input).getBoundingClientRect();
  const shift = row.bottom > floor ? Math.min(row.bottom - floor, row.top - 110) : 0;
  if (shift > 4) (scrollerOf(input) || window).scrollBy({ top: shift, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
};
document.addEventListener('focusin', (event) => {
  const input = event.target.closest?.('input.pill');
  if (!input) return;
  if (!input.caretKept) setTimeout(() => {
    if (document.activeElement === input) input.setSelectionRange(input.value.length, input.value.length);
  }, 60);
  for (const wait of [80, 380, 700]) setTimeout(() => keepEditInView(input), wait);
});

// On a computer the bar also answers the trackpad or scroll wheel: scroll up over it to make the panel taller.
document.addEventListener('wheel', (event) => {
  const grab = event.target.closest?.('.dock .grabber');
  if (!grab) return;
  event.preventDefault();
  const sheet = grab.closest('.sheet');
  const dockBox = document.querySelector('.dock .prompt')?.getBoundingClientRect();
  const most = Math.max(SHEET_PEEK, (dockBox ? dockBox.top : window.innerHeight) - 72);
  setSheet(Math.round(Math.max(SHEET_PEEK, Math.min(most, sheet.offsetHeight - event.deltaY))));
}, { passive: false });
/* Tapping the clay rest of a lift's name in the box takes it (Marcus, 5 Dec): the box lies over the text it mirrors, so
   the tap is matched against where the glowing part is drawn. */
document.addEventListener('click', (event) => {
  if (event.target.id !== 'draft' || !(liftGuess() || cardioGuess() || shortGuess() || numberGuess())) return;
  const ghost = document.querySelector('.promptMirror .liftGhost');
  const spot = ghost?.getBoundingClientRect();
  if (!spot || !spot.width) return;
  const key = document.querySelector('.promptMirror .shortKey')?.getBoundingClientRect();
  const right = key?.width ? Math.max(spot.right, key.right) : spot.right;
  const x = event.clientX, y = event.clientY;
  if (x >= spot.left - 6 && x <= right + 16 && y >= spot.top - 8 && y <= spot.bottom + 8) takeGuess();
});

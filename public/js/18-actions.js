'use strict';
// Every tap: the main click handler (data-action="…").

// Something new in a day grows in from nothing, so the rows under it slide down instead of jumping.
const growIn = (element) => {
  if (!element?.animate || reducedMotion.matches) return;
  const height = element.offsetHeight;
  element.animate([{ height: '0px', opacity: 0 }, { height: `${height}px`, opacity: 1 }], { duration: 240, easing: GLIDE });
};
// A short pop on what just changed: the new set's numbers, or the count that went up ("2×" to "3×").
const popOnce = (elements) => {
  if (reducedMotion.matches) return;
  for (const element of elements) element?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' });
};
/* + on a set, tapped as fast as you like (Marcus, 22 Dec: "I want my finger to be ready"). The + stays in the row it was
   tapped in and the new rows come under it, so it never leaves the finger. Only that lift is touched in the tap itself;
   everything round it (the day's tonnes, banner, the box) is drawn once the tapping stops. */
const PLUS_REST = 500; /* the tapping has stopped */
let plusTimer = 0, plusAt = 0, plusBox = null;
const plusBusy = () => Date.now() - plusAt < PLUS_REST;
/* Puts what changed in a card into the card that's there: same elements, same finger, same caret. */
const patchNode = (old, fresh) => {
  if (old.nodeType !== 1) { if (old.data !== fresh.data) old.data = fresh.data; return; }
  if (old.isEqualNode(fresh)) return;
  for (const { name, value } of fresh.attributes) {
    if (name === 'inputmode' || old.getAttribute(name) === value) continue;
    old.setAttribute(name, name === 'class' && old.classList.contains('tucked') ? `${value} tucked` : value);
  }
  if (old.matches('input') && old !== document.activeElement && old.value !== fresh.value) old.value = fresh.value;
  /* the new sets: taken out of the fresh lift, put in under the last one once the rest is up to date */
  const rowsIn = (lift) => (lift.matches('.exercise') ? [...lift.querySelectorAll(':scope > .setSwipe')] : []);
  const had = rowsIn(old), more = had.length ? rowsIn(fresh).slice(had.length) : [];
  more.forEach((row) => row.remove());
  const olds = [...old.childNodes], news = [...fresh.childNodes];
  if (olds.length !== news.length || olds.some((node, index) => node.nodeName !== news[index].nodeName)) old.replaceChildren(...news);
  else olds.forEach((node, index) => patchNode(node, news[index]));
  if (more.length) rowsIn(old).at(-1).after(...more);
};
const patchDay = (session, lift = null) => {
  const card = document.getElementById(`session-${session.date}`);
  if (!card || view.route !== 'home' || !shownCards || document.querySelector('.dock .sheet')) return false;
  const made = document.createElement('template');
  /* in the tap only the lift itself; the whole day once the tapping stops */
  if (lift !== null) {
    const old = card.querySelectorAll(':scope > .exercise')[lift];
    if (!old) return false;
    made.innerHTML = renderExercise(session, session.exercises[lift], lift);
    patchNode(old, made.content.firstElementChild);
    return true;
  }
  const html = renderSession(session);
  made.innerHTML = html;
  patchNode(card, made.content.firstElementChild);
  shownCards.set(card.id, html);
  steadyCards.set(card.id, html);
  return true;
};
/* A button under the rows ("+ Set") stays put on the screen while the new row opens above it: the page follows. */
const pinWhile = (button, top) => {
  const until = Date.now() + 300;
  const step = () => {
    if (!button.isConnected) return;
    const moved = button.getBoundingClientRect().top - top, holder = scrollerOf(button);
    if (Math.abs(moved) >= 0.5) { if (holder) holder.scrollTop += moved; else window.scrollBy(0, moved); }
    if (Date.now() < until) requestAnimationFrame(step);
  };
  step();
};
const caretIn = (box) => { box.focus({ preventScroll: true }); box.setSelectionRange?.(box.value.length, box.value.length); };
const plusRest = () => {
  clearTimeout(plusTimer);
  if (!plusAt) return;
  plusAt = 0;
  const { date, exercise, set, wait } = plusBox || {};
  plusBox = null;
  for (const one of document.querySelectorAll(`input[inputmode="none"]:not([data-set="${set}"])`)) one.inputMode = 'decimal'; /* sets added on the way */
  const session = sessionFor(date);
  if (session) patchDay(session);
  render();
  const box = document.querySelector(`.page input[data-field="kg"][data-date="${date}"][data-exercise="${exercise}"][data-set="${set}"]`);
  if (!box) return;
  /* moved on to another box meanwhile: leave it alone */
  const on = document.activeElement;
  if (on !== box && !(wait && on?.matches?.(`.page input[data-date="${date}"][data-exercise="${exercise}"]`))) return;
  if (on !== box) caretIn(box);
  const waited = box.inputMode === 'none';
  if (waited) {
    box.inputMode = 'decimal';
    if (/Android/.test(navigator.userAgent)) { box.blur(); caretIn(box); } /* Android only looks at it when the caret arrives */
    /* a phone that didn't open its number pad: no caret left standing without one, a tap on the number opens it */
    setTimeout(() => { if (document.activeElement === box && !padUp()) box.blur(); }, 1200);
  }
  if (matchMedia('(pointer: coarse)').matches) keepEditInView(box, padTop()); /* one move, together with the pad, not after it */
  for (const wait of [380, 700]) setTimeout(() => keepEditInView(box), wait);
};
/* The new weight gets the caret and the number pad (Marcus, 5 Dec), at once when the pad opens clear of the + and the
   new row. Else it waits until the tapping stops, so the pad never comes up under the finger. */
const caretSoon = (box, low) => {
  const fits = !matchMedia('(pointer: coarse)').matches || low < padTop() - 8;
  const typing = document.activeElement?.matches?.('.page input[data-field]') && document.activeElement.inputMode !== 'none';
  if (!fits && typing) plusBox.wait = true;
  else { if (!fits) box.inputMode = 'none'; caretIn(box); }
};
const tapPlus = (target, session) => {
  const { date } = session, at = target.dataset.exercise, exercise = session.exercises[Number(at)];
  if (!exercise) return;
  const waits = (exercise.theirs || waitsGrey(session, exercise)) && document.querySelector(`#session-${date} .lastTap[data-exercise="${at}"]`);
  if (waits) return tapLast(waits, session); /* nothing logged there yet: + takes the grey set, as anywhere */
  const top = plusBusy() && plusBox?.exercise === at && plusBox.top !== undefined ? plusBox.top : target.getBoundingClientRect().top; /* where the first tap was: no drifting by half pixels */
  const rows = exercise.sets.length;
  buzz(8);
  /* Following last time's sets: the next one from last time (the working set after the warm-ups), else a copy of the last. */
  const prev = exercise.theirs ? null : lastSetsFor(exercise.name, date);
  const follows = prev && rows < prev.length && exercise.sets.every((set, index) => Number(set.kg) === Number(prev[index].kg));
  /* On the way up by your plates it is the step in grey; the same weight twice is your working set, and + goes on with it. */
  const kgs = exercise.sets.map((set) => Number(set.kg)), step = kgs.at(-1) > kgs[0] && kgs.at(-1) === kgs.at(-2) ? null : nextUp(session, exercise);
  const lines = liftRows(session, exercise).length, grey = Boolean(step) || (follows && lastFor(session, exercise).length > 0); /* it takes the grey set's own row */
  const last = step || (follows ? prev[rows] : null) || exercise.sets.at(-1) || { kg: '', reps: '' };
  view.plusAt ??= {};
  view.plusAt[`${date}|${exercise.name}`] = plusRow(date, exercise);
  /* a number typed just before is its own Undo, and so is each set */
  const title = `Added a ${exercise.name} set ${onDay(date)}`, typed = undoSteps.at(-1);
  if (typed && !typed.title) typed.title = `Changed ${exercise.name} ${onDay(date)}`;
  changeWithUndo(title, () => exercise.sets.push({ kg: last.kg, reps: last.reps, ...(isHold(last) ? { sec: last.sec } : {}), ...(grey ? { ...(step ? {} : { was: rows }), ...(last.warmup ? { warmup: true } : {}) } : {}), edited: true }), 'Add set');
  const spot = anchorOf(target);
  if (!patchDay(session, Number(at))) render();
  const button = target.isConnected ? target : [...document.querySelectorAll(spot.selector)].find((one) => one.matches('.rowPlus') === target.matches('.rowPlus'));
  const box = setRowsOf(document.getElementById(`session-${date}`), at).at(-1);
  plusAt = Date.now();
  plusBox = { date, exercise: at, set: rows, top };
  clearTimeout(plusTimer);
  plusTimer = setTimeout(plusRest, PLUS_REST);
  if (!box) return;
  caretSoon(box, Math.max(top + target.offsetHeight, box.closest('.setRow').getBoundingClientRect().bottom - (button?.matches('.rowPlus') ? 0 : 40)));
  if (undoSteps.length) undoSteps.at(-1).title = title; /* leaving the number just typed renamed it */
  const more = liftRows(session, exercise).length > lines;
  popAddedSet({ date, exercise: at, rows, grown: more && !grey });
  if (more && grey) growIn(greyOf(box));
  if (button && !button.matches('.rowPlus')) pinWhile(button, top);
};
/* One of last time's sets, tapped: it turns into a set of today in the same row, and the next one grows in under it. The day
   round it is drawn once the tapping stops, as after a +. */
/* The next one from last time, under the set that just went in. */
const greyOf = (box) => box?.closest('.exercise').querySelector('.lastSwipe');
const tapLast = (target, session) => {
  const at = Number(target.dataset.at), index = Number(target.dataset.index), lift = Number(target.dataset.exercise), exercise = session.exercises[lift];
  /* always the numbers you saw, also when the number above was changed just before; at -1 is a step up by your plates */
  const set = exercise && (at < 0 ? { kg: target.dataset.kg, reps: target.dataset.reps, ...(target.closest('.lastRow').querySelector('.rpeText').textContent ? { warmup: true } : {}) } : lastFor(session, exercise)[at]);
  if (!set) return;
  buzz(8);
  const plus = `${session.date}|${exercise.name}`, typed = undoSteps.at(-1);
  if (index <= view.plusAt?.[plus]) view.plusAt[plus] += 1;
  if (typed && !typed.title) typed.title = `Changed ${exercise.name} ${onDay(session.date)}`;
  const { kg, reps, sec } = set, warmup = target.closest('.lastRow').querySelector('.rpeText').textContent === 'W';
  changeWithUndo(`Added a ${exercise.name} set ${onDay(session.date)}`, () => exercise.sets.splice(index, waitsGrey(session, exercise) ? 1 : 0, { kg: String(kg), reps: String(reps), ...(isHold(set) ? { sec } : {}), ...(warmup ? { warmup } : {}), ...(at < 0 ? {} : { was: at }), edited: true }), 'Add set');
  if (!patchDay(session, lift)) render();
  plusAt = Date.now();
  plusBox = { date: session.date, exercise: String(lift), set: index };
  clearTimeout(plusTimer);
  plusTimer = setTimeout(plusRest, PLUS_REST);
  const box = setRowsOf(document.getElementById(`session-${session.date}`), lift)[index], row = box?.closest('.setRow');
  if (!row) return;
  caretSoon(box, row.getBoundingClientRect().bottom); /* after the number, to change it right away (Marcus, 28 Dec) */
  if (undoSteps.length) undoSteps.at(-1).title = `Added a ${exercise.name} set ${onDay(session.date)}`; /* leaving a number just typed renamed it */
  popOnce(row.querySelectorAll('.pill'));
  growIn(greyOf(row));
  row.style.pointerEvents = 'none'; /* a double tap never lands on the number or the + that came under the finger */
  setTimeout(() => { row.style.pointerEvents = ''; }, 350);
};
/* A tap on the waiting number itself opens the pad right away. */
document.addEventListener('pointerdown', (event) => { if (event.target.matches?.('input[inputmode="none"]')) event.target.inputMode = 'decimal'; }, true);
const setRowsOf = (root, exercise) => (root ? [...root.querySelectorAll(`input[data-field="kg"][data-exercise="${exercise}"]`)] : []);
const popAddedSet = ({ date, exercise, rows, grown = true }) => {
  const boxes = setRowsOf(document.getElementById(`session-${date}`), exercise);
  const row = boxes.at(-1)?.closest('.swipe');
  const face = row?.querySelector('.setRow');
  if (!face) return;
  if (boxes.length > rows) {
    if (grown) growIn(row);
    popOnce(face.querySelectorAll('.pill'));
  } else popOnce([face.querySelector('.setNo')]);
};
// A deleted set, lift or cardio row slides off to the left and closes up before it goes, so what was under it glides
// up into its place; the last thing in a lift takes the lift with it, the last thing in a day the whole day.
const liftRowsWithout = (session, exercise, at, count) => { const all = exercise.sets; exercise.sets = all.filter((_, index) => index < at || index >= at + count); const rows = liftRows(session, exercise).length; exercise.sets = all; return rows; };
let rowLeaving = false;
let sendTapAt = 0; /* when send was last tapped: the mic in its spot waits a moment */
const leavingRow = (action, target) => {
  const session = sessionFor(target.dataset.date);
  if (!session) return null;
  const card = target.closest('.session');
  const onlyThing = (exercises, cardio) => exercises === 0 && cardio === 0;
  if (action === 'delete-set') {
    const exercise = session.exercises[Number(target.dataset.exercise)];
    if (!exercise) return null;
    const emptied = exercise.sets.length <= (Number(target.dataset.count) || 1);
    if (!emptied) {
      /* last time's set comes back in the same row: nothing slides */
      const at = Number(target.dataset.set), without = liftRowsWithout(session, exercise, at, Number(target.dataset.count) || 1);
      return without === liftRows(session, exercise).length ? null : target.closest('.swipe');
    }
    return onlyThing(session.exercises.length - 1, Number(session.cardio) || 0) ? card : target.closest('.exercise');
  }
  if (action === 'delete-exercise') return onlyThing(session.exercises.length - 1, Number(session.cardio) || 0) ? card : target.closest('.exercise');
  return !session.exercises.length && cardioParts(session).length <= 1 ? card : target.closest('.swipe');
};
/* Remove beside "From Friend" takes only their sets when some of the lift's sets are your own */
const onlyTheirs = (target, exercise) => target.matches('.fromDel') && exercise?.sets.some((set) => !set.copied && !isBlank(set));
const slideAway = (element, done) => {
  rowLeaving = true;
  const finish = () => {
    if (!rowLeaving) return;
    rowLeaving = false;
    done();
  };
  const face = element.matches('.swipe') ? element.querySelector(':scope > .swipeFace') : null;
  const style = getComputedStyle(element);
  element.style.pointerEvents = 'none';
  element.style.overflow = 'hidden';
  if (face) face.animate([{ transform: getComputedStyle(face).transform }, { transform: 'translateX(-60%)' }], { duration: 180, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' });
  else element.animate([{ transform: 'none' }, { transform: 'translateX(-24px)' }], { duration: 180, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' });
  const full = { height: `${element.offsetHeight}px`, paddingTop: style.paddingTop, paddingBottom: style.paddingBottom, marginTop: style.marginTop, marginBottom: style.marginBottom, borderTopWidth: style.borderTopWidth, borderBottomWidth: style.borderBottomWidth };
  const none = { height: '0px', paddingTop: '0px', paddingBottom: '0px', marginTop: '0px', marginBottom: '0px', borderTopWidth: '0px', borderBottomWidth: '0px' };
  element.animate([{ ...full, opacity: 1 }, { ...full, opacity: 0, offset: 0.4 }, { ...none, opacity: 0 }], { duration: 300, easing: 'ease-in-out', fill: 'forwards' });
  // Timed rather than waiting on the animation, so a redraw in the middle (a sync) can never hold the delete back.
  setTimeout(finish, 300);
};
const deleteRow = (action, target) => {
  // A number box still open would get the next set's value typed into it once the rows move up.
  if (document.activeElement?.matches?.('input[data-field]')) document.activeElement.blur();
  const date = target.dataset.date;
  const session = sessionFor(date);
  if (!session) return;
  if (action === 'delete-set') {
    const exercise = session.exercises[Number(target.dataset.exercise)];
    const set = exercise?.sets[Number(target.dataset.set)];
    if (!set) return;
    // A row can stand for several identical sets ("3× 30 × 10"); deleting the row deletes all of them.
    const count = Number(target.dataset.count) || 1;
    const plus = `${date}|${exercise.name}`; /* the + keeps its row when one above it goes */
    if (Number(target.dataset.set) < view.plusAt?.[plus]) view.plusAt[plus] -= count;
    changeWithUndo(`Deleted ${exercise.name} ${count > 1 ? `${count}× ` : ''}${setWords(exercise.name, set)} ${onDay(date)}`, () => {
      exercise.sets.splice(Number(target.dataset.set), count);
      if (exercise.sets.length === 0) session.exercises.splice(Number(target.dataset.exercise), 1);
    }, 'Delete set');
  } else if (action === 'delete-exercise') {
    const exercise = session.exercises[Number(target.dataset.exercise)];
    if (!exercise) return;
    if (onlyTheirs(target, exercise)) return changeWithUndo(`Removed ${exercise.from}'s sets of ${exercise.name} ${onDay(date)}`, () => theirsGone(exercise), 'Remove copied sets');
    changeWithUndo(`Deleted ${exercise.name} ${onDay(date)}`, () => session.exercises.splice(Number(target.dataset.exercise), 1), 'Delete exercise');
  } else if (action === 'remove-cardio') {
    const parts = cardioParts(session);
    const index = target.dataset.index === undefined ? -1 : Number(target.dataset.index);
    const gone = parts[index]?.name || 'cardio';
    changeWithUndo(`Removed ${gone === 'Movement' ? 'movement' : gone} ${onDay(date)}`, () => setCardioParts(session, index >= 0 ? parts.filter((part, at) => at !== index) : []), 'Remove cardio');
  }
};

// Tapping a lift's name while typing keeps the keyboard up (the name goes into the box).
document.addEventListener('mousedown', (event) => {
  if (event.target.closest(`[data-action="fill-name"], [data-action="add-set"], [data-action="log-last"]`)) event.preventDefault();
  /* the second tap of a double one, on a row that just took last time's set: the caret stays in it */
  else if (plusBusy() && event.target.closest('.setSwipe') && !event.target.closest('input, button')) event.preventDefault();
});
// A tapped muscle lights up on the body and in the list, the rest fades back. Tap it again, or anywhere else, to clear.
function pickMuscle(key) {
  view.musclePick = key; musclePeekOn = '';
  if (body3d && document.querySelector('[data-body3d]') && !(view.route === 'together' && view.together?.picking)) body3d.setSelected(key);
  if (document.querySelector('[data-beside]')) bodyBeside?.setSelected(key);
  for (const box of document.querySelectorAll('.muscles')) box.classList.toggle('picking', Boolean(key));
  for (const item of document.querySelectorAll('[data-action="pick-muscle"], .brainEntry')) item.classList.toggle('picked', item.dataset.muscle === key);
  fleshShown();
  syncB3dWhy();
  if (asideRoute() && key !== 'brain') { if (key) asideOpen('muscle', key); else if (view.aside?.kind === 'muscle') asideGone(); } /* the computer's right side */
  if (view.squadFull) { view.pickAt = Date.now(); render(); } // the info beside the full screen squad follows the muscle
}

const dayTraining = (date) => { const session = sessionFor(date); return Boolean(session && (session.exercises.length || session.cardio > 0)); };
// Opens a day on Home and brings it into the middle at the next redraw.
const homeDay = (date) => {
  view.open.add(date);
  view.menu = false;
  view.scrollTarget = date;
  // Home draws the newest days first; an older day asks it to draw down to that day.
  const index = sortedSessions().filter((item) => item.exercises.length > 0 || item.cardio > 0).findIndex((item) => item.date === date);
  if (index >= 0) view.homeCount = Math.max(view.homeCount || HOME_PAGE, index + 5);
};

// Exodia builder fixes a friend's message that didn't go through; extra is what Marcus added in its box.
const fixFor = (who, said, did, at, extra = '') => {
  const day = new Date(Number(at)).toISOString().slice(0, 10);
  askClaude(`Fix this for ${who}. ${who} sent this in Exodia on ${day} and it didn't go through: "${said}" (Exodia answered: ${did}).${extra ? ` Marcus adds: ${extra}` : ''} Work out what they meant. If they want something in the app changed, build it following CLAUDE.md and push. If it was training to log, write it into their log in D1 with wrangler: find their profile with SELECT id FROM profiles WHERE json_extract(meta,'$.name')='${who}'; read the days involved first; bump profiles.seq by one and write each changed day with updated = now in ms and seq = the new profiles.seq; keep every set they didn't mention. Never put their data in the repo. When it's done, put a done card on their phone as CLAUDE.md says under "Done card", with what they asked in their own words and one line on what's done and how to use it. If it's not clear what they meant, change nothing and say what you need.`).catch(() => {});
  if (state.claudeRuns?.[0]) Object.assign(state.claudeRuns[0], { fixFor: `${who}|${at}`, label: `Fix for ${who}: “${said}”${extra ? ` · ${extra}` : ''}` }); /* the banner shows this, not the whole instruction */
  save();
};
document.addEventListener('click', (event) => {
  if (event.isTrusted && event.target.closest?.('[data-action], button, a[href], .chip')) buzz(6); /* every tap answers under the finger */
  // Full screen squad: a tap on the space round the figures (not on them or a control) closes it.
  if (view.squadFull && (event.target.matches('[data-stage]') || event.target.matches('.tgStage.full .tgHead, .tgStage.full .tgNames'))) { view.squadFull = false; viewBack(); render(); return; }
  // A tap beside the figures (not on them, not a control) puts the view back to normal size and level (Marcus, 29 Nov).
  if ((view.route === 'trends' || view.route === 'together') && !event.target.closest('.body3dSlot, .body3dOver, .b3dList, .body3dInfo, .tgInfo, button, a, input, textarea, select, label, [data-action]')) viewBack();
  if (view.musclePick && !(view.aside?.kind === 'muscle' && asideFits()) && !event.target.closest('[data-action="pick-muscle"], .body3dSlot, .body3dOver, .b3dList, .body3dInfo, .tgInfo, .muscles, .b3dWhy')) pickMuscle(null); /* a tap on the open info, while reading it, keeps it open */
  if (view.editDay && !event.target.closest(`#session-${view.editDay}`) && !event.target.closest('.dock')) {
    if (view.editContext?.date === view.editDay) view.editContext = null;
    view.editDay = null;
    if (!event.target.closest('[data-action]')) {
      render();
      return;
    }
  }
  const changeLog = document.querySelector('.newsLog'), logWas = Boolean(view.changeLog);
  if (view.changeLog && changeLog && !event.target.closest('.newsLog')) { logShut(); changeLog.classList.add('pillAway'); setTimeout(() => changeLog.remove(), 220); } /* read: gone with a tap beside it, which still does what it was for */
  // The Copy pill (a friend logged something). A tap beside it is a no for that friend for the rest of the day, even
  // when they log more (Marcus, 30 Nov: it asked too many times). Only a tap within 1.5 s of it showing, before it
  // could be read, puts it aside until you're next on Home, once. The tap still does what it was for.
  const copyPill = document.querySelector('.anatomyGo[data-pill^="copy-"]');
  if (copyPill && !event.target.closest('.anatomyGo')) {
    const handle = copyPill.dataset.pill.slice(5).split(':')[0], day = `${handle}:${todayIso()}`;
    let aside = {};
    try { aside = JSON.parse(kept('exodia.copyAside') || '{}'); } catch {}
    const again = view.copyAgain, quick = !again && Date.now() - (view.pillAt || 0) < 1500 && !aside[day];
    if (quick) { keep('exodia.copyAside', JSON.stringify({ [day]: 1 })); view.copySnoozed = handle; } else pillGone(copyPill.dataset.pill);
    view.copyOpen = null;
    if (quick || !copyFlies(copyPill, handle, again?.date)) copyPill.classList.add('pillAway');
    setTimeout(() => copyPill.remove(), 220);
  }
  const insideDock = Boolean(event.target.closest('.dock')) && !event.target.closest('.menuBar'); /* the bar under the box (55-menus.js) goes somewhere, it doesn't open the box */
  if (view.composer && !insideDock && !event.target.closest('[data-action]')) {
    closeTray();
    return;
  }
  if (view.composer && !insideDock) view.composer = false;
  if (insideDock && !event.target.closest('[data-action]') && !view.composer) {
    view.composer = true;
    view.sheetH = SHEET_SMALL;
    if (!view.composerDate) view.composerDate = todayIso();
    syncDock();
    document.getElementById('draft')?.focus();
    return;
  }
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;
  noteUse('tap', action);
  // A friend's "1 error": straight to what didn't go through on their page.
  if (action === 'friend-fails') {
    event.preventDefault();
    const go = () => document.getElementById('fails')?.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    if (location.hash === `#/friend/${target.dataset.handle}`) go();
    else { location.hash = `#/friend/${target.dataset.handle}`; setTimeout(go, 120); }
    return;
  }
  if (action === 'stuck-open') {
    view.stuckOpen = view.stuckOpen === Number(target.dataset.at) ? null : Number(target.dataset.at);
    render();
    return;
  }
  // Fix it on someone's message that didn't go through: Exodia builder works out what they meant, builds or logs it,
  // and puts a done card on their phone (CLAUDE.md, "Done card").
  // Yes, build it / No, seen on a friend's message that didn't go through: it leaves the list at once and for good
  // (the server remembers it as handled); Yes also sends it to Exodia builder with what you typed in its box.
  if (action === 'fail-seen' || action === 'fail-build') {
    const { handle, at } = target.dataset;
    const friend = friendByHandle(handle);
    if (action === 'fail-build') {
      const { who, said, did } = target.dataset;
      const extra = String(view.failNotes?.[at] || document.getElementById(`failNote-${at}`)?.value || '').trim();
      fixFor(who, said, did, at, extra);
    }
    if (friend?.admin) {
      friend.admin.failed = (friend.admin.failed || []).filter((entry) => String(entry.at) !== String(at));
      friend.admin.errors = friend.admin.failed.filter((entry) => !entry.fixed).length;
    }
    if (view.failNotes) delete view.failNotes[at];
    socialPost('/api/friends', { action: 'fail-seen', handle, at: Number(at) }).catch(() => {});
    render();
    return;
  }
  if (action === 'fix-for') {
    const { who, said, did, at } = target.dataset;
    fixFor(who, said, did, at);
    render();
    return;
  }
  if (action === 'add-note') { dayWrite(target.dataset.date); return; }
  if (action === 'dash-filter') {
    view.dashFilter = target.dataset.filter;
    render();
    return;
  }
  if (action === 'admin-tab') {
    view.adminTab = target.dataset.tab;
    try { localStorage.setItem('exodia.adminTab', view.adminTab); } catch { /* private mode */ }
    render();
    scrollPage(view.adminTab === 'chat' ? scroller().scrollHeight : 0);
    return;
  }
  if (action === 'admin-dash') {
    view.adminDashOpen = !view.adminDashOpen;
    render();
    return;
  }
  const date = target.dataset.date;
  const session = date ? sessionFor(date) : null;
  const anchor = KEEP_STILL.has(action) ? stillPoint(action, target) : null;
  if (action === 'import') return;
  if ((action === 'delete-set' || action === 'delete-exercise' || action === 'remove-cardio') && session) {
    if (rowLeaving) return;
    const row = reducedMotion.matches || onlyTheirs(target, session.exercises[Number(target.dataset.exercise)]) ? null : leavingRow(action, target);
    if (!row?.animate) deleteRow(action, target);
    else {
      slideAway(row, () => {
        deleteRow(action, target);
        render();
      });
      return;
    }
    render();
    return;
  }
  const dayGlide = action === 'toggle-session' && date ? dayBefore(date) : null;
  if (action === 'add-set' && session) return tapPlus(target, session);
  if (action === 'log-last' && session) return tapLast(target, session);
  // A day in the calendar opens right under it: a logged day as its full card (sets, edit), a gym visit as a small
  // card with the gym, time and how long. Tap it again (or the ×) to close it.
  if (action === 'visit-day') {
    view.visitOpen = view.visitOpen === target.dataset.date ? null : target.dataset.date;
    /* on the computer's right side: what you trained opens on Home, in the middle, the rest of the day under the calendar */
    if (view.visitOpen && target.closest('.right') && dayTraining(date)) { homeDay(date); if (view.route !== 'home') { location.hash = '#/'; return; } }
    render();
    // Fully in view, above the box at the bottom (scrollIntoView doesn't know about the box).
    requestAnimationFrame(() => {
      const card = document.querySelector('.dayAll, .visitCard, .calDayCard');
      if (!card) return;
      const box = card.getBoundingClientRect();
      const floor = card.closest('.right') ? window.innerHeight - 16 : (document.querySelector('.dock')?.getBoundingClientRect().top || window.innerHeight) - 16;
      // Its bottom comes into view, but never so far that its own top (the date) goes under the bar.
      const shift = box.bottom > floor ? Math.min(box.bottom - floor, box.top - 110) : 0;
      if (shift > 0) (scrollerOf(card) || window).scrollBy({ top: shift, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    });
    return;
  }
  if (action === 'aside-close') { asideShut(); return; }
  if (action === 'visit-close') {
    view.visitOpen = null;
    render();
    return;
  }
  if (action === 'visit-add') {
    const date = target.dataset.date;
    view.visitOpen = null;
    openChat();
    view.composerDate = date;
    view.dayPicked = true;
    view.sheetH = SHEET_PEEK;
    view.focusDraft = true;
    render();
    return;
  }
  if (action === 'pick-file') {
    filePicker.click();
    return;
  }
  if (action === 'onboard-mic' && view.onboard) return startOnboardMic();
  if (action === 'onboard-stop' && view.onboard) return stopOnboardMic();
  if (action === 'onboard-unfile' && view.onboard) {
    view.onboard.file = null;
    render();
    return;
  }
  if (view.linkOffer?.ask && (action === 'link-own' || action === 'link-open')) return askPick(action === 'link-open');
  if (view.linkOffer?.byName && (action === 'link-own' || action === 'link-open')) return loginByNamePick(action === 'link-open');
  if (action === 'link-own' && view.linkOffer) {
    view.linkOffer = null;
    history.replaceState(null, '', `/${location.hash}`);
    pointManifest();
    render();
    return;
  }
  if (action === 'link-open' && view.linkOffer) {
    const { key } = view.linkOffer;
    view.linkOffer = null;
    render();
    joinProfile(key).then(render);
    return;
  }
  if (action === 'start-fresh') return startFresh();
  if (action.startsWith('login-')) return loginAction(action);
  if (action === 'split-pick' && view.splitAsk) return pickSplit(target.dataset.name);
  if (action === 'undo-change' && view.toast?.treeBack) { treeBack(); return; }
  if (action === 'undo-change' && view.toast?.noteBack) { noteIn(); return; }
  if (action === 'lift-guess') { takeGuess(); return; }
  if (action === 'sit-up-angle') {
    const box = document.getElementById('draft');
    view.draft = view.draft.replace(SIT_UP_WORDS, (words) => `${target.dataset.angle} ${words}`);
    if (box) { box.value = view.draft; fitDraft(box); box.focus(); box.setSelectionRange(view.draft.length, view.draft.length); }
    paintSlash();
    return;
  }
  if (action === 'slash-admin') {
    const box = document.getElementById('draft');
    view.draft = `${target.dataset.cmd || '/admin'} `;
    if (box) {
      box.value = view.draft;
      fitDraft(box);
      box.focus();
      box.setSelectionRange(view.draft.length, view.draft.length);
    }
    paintSlash();
    return;
  }
  if (action === 'toggle-left') {
    // The panel holds one thing at a time: what waits on Marcus, or the developer list (Marcus, 25 Dec: "super confusing").
    view.leftOpen = view.leftOpen ? false : target.dataset.panel || 'waiting';
    view.devFold = null;
    if (view.leftOpen) { /* on the computer Admin's buttons open it right under themselves */
      const under = desktopQuery.matches && target.matches('.adminLeftBtn') && target.getBoundingClientRect();
      view.panelAt = under ? `top:${Math.round(under.bottom + 8)}px;left:${Math.round(under.right - 400)}px` : '';
    }
    render();
    return;
  }
  if (action === 'left-panel') {
    view.leftOpen = target.dataset.panel;
    render();
    return;
  }
  if (action === 'left-item') {
    const index = /^f/.test(target.dataset.index) ? target.dataset.index : Number(target.dataset.index);
    view.leftItem = view.leftItem === index ? null : index;
    render();
    return;
  }
  if (action === 'left-reply') {
    const item = leftItems()[Number(target.dataset.index)];
    if (!item) return;
    // The item shows up in the chat, then your reply goes to Claude together with it.
    view.replyTo = { title: item.title.replace(/^Decide:\s*/i, ''), why: item.why };
    addLog(`Exodia asked: ${view.replyTo.title}. ${item.why}`, ['Reply below with your follow-up.'], { manual: true });
    view.leftOpen = false;
    view.leftItem = null;
    view.draft = '';
    view.focusDraft = true;
    // The box opens with "Replying to …" in it, so it's clear what the words go with.
    view.composer = true;
    view.sheetH = SHEET_SMALL;
    if (location.hash !== '#/admin') location.hash = '#/admin';
    view.route = 'admin';
    render();
    return;
  }
  if (action === 'left-answer') {
    const item = leftItems()[Number(target.dataset.index)];
    if (!item) return;
    const answer = target.dataset.answer === 'yes' ? 'Yes' : 'No';
    askClaude(`Marcus decided: ${answer} to "${item.title.replace(/^Decide:\s*/i, '')}" (${item.why}). Do what that answer means, and update public/TODO.md: take this item off "Waiting on Marcus".`)
      .then(() => {
        try {
          localStorage.setItem('exodia.answered', JSON.stringify({ ...answeredLeft(), [item.title]: Date.now() }));
        } catch {
          // storage blocked: the item stays until TODO.md drops it
        }
        view.leftItem = null;
        render();
      })
      .catch((error) => note('Answer not sent', error.message));
    return;
  }
  if (action === 'onboard-demo') return startDemo();
  if (action === 'onboard-bring' && view.onboard) {
    view.onboard.bring = !view.onboard.bring;
    render();
    if (view.onboard.bring) {
      document.getElementById('onboardData')?.focus({ preventScroll: true });
      // Small phones: the how-to sits where the box now covers it, so bring it up above the box.
      requestAnimationFrame(() => document.querySelector('.onboardMove')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
    }
    return;
  }
  if (action === 'setup-done') {
    if (pushPre()) turnPush(true);
    view.setupNote = false;
    location.hash = '#/';
    render();
    return;
  }
  // Two taps, so a tap that lands on the pill by mistake never throws the example away.
  if (action === 'end-demo') {
    if (!view.endDemoAsk) {
      view.endDemoAsk = true;
      setTimeout(() => {
        view.endDemoAsk = false;
        render();
      }, 4000);
      return render();
    }
    view.endDemoAsk = false;
    return endDemo();
  }
  if (action === 'reload-app') return reloadInPlace();
  if ((action === 'onboard-start' || action === 'onboard-blank') && view.onboard) {
    // First name, last name and bodyweight first: the first one missing gets the keyboard, the rest keep glowing.
    const missing = onboardMissing();
    if (missing.length) {
      view.onboard.status = `Add your ${missing.length > 1 ? `${missing.slice(0, -1).join(', ')} and ${missing.at(-1)}` : missing[0]}.`;
      render();
      const first = document.querySelector('.onboard .onboardField.needs, .onboard .bodyField.needs input');
      first?.focus();
      first?.closest('.bodyField, .onboardNames')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    const name = view.onboard.name.trim();
    // A name someone already has opens their log: same person, new phone, deleted app or a fresh link.
    if (name && !view.onboard.nameChecked) {
      view.onboard.busy = true;
      view.onboard.status = 'Checking your name…';
      render();
      nameOwner(name).then(async (owner) => {
        view.onboard.busy = false;
        view.onboard.status = '';
        if (owner.login) { /* that log opens with its own login; two people may share a name, so a second tap on Done goes on */
          view.onboard.nameChecked = true;
          view.onboard.other = !owner.bare;
          view.onboard.status = owner.bare ? `There is already a log for ${name}. Is it yours? Open Exodia where you have it and add your login in Settings, then log in here. Not yours? Tap Done again.` : `There is already a log for ${name}, with a login of its own. Not yours? Tap Done again.`;
          return render();
        }
        if (owner.ask) return askOffer(name);
        if (owner.taken) {
          view.onboard.status = `${name} is taken. Use another name, or open your own link.`;
          return render();
        }
        if (owner.key && loginDoorOn()) return loginByName(owner.key, name);
        if (owner.key) return welcomeBack(owner.key, name);
        view.onboard.nameChecked = true;
        render();
        document.querySelector(`[data-action="${action}"]`)?.click();
      });
      return;
    }
    if (name) state.name = name.slice(0, 40);
    // The body, the same way Settings keeps it; the best lifts you typed land on today as singles.
    const o = view.onboard;
    const holder = document.createElement('div');
    holder.innerHTML = `<input class="bodyKg" value="${esc(onboardBody('kg'))}"><input class="bodyCm" value="${esc(onboardBody('cm'))}"><input class="bodyAge" value="${esc(onboardBody('age'))}">`;
    keepBody(holder);
    try { localStorage.setItem('exodia.bodyAsked', '1'); } catch { /* the banner may ask once more */ }
    const best = ONBOARD_BEST.map(([key, lift]) => [lift, Math.round(Number(String(o[key] || '').replace(',', '.')) * 2) / 2]).filter(([, kg]) => kg >= 20 && kg <= 500);
    if (best.length) {
      const day = ensureSession(todayIso());
      if (!day.exercises.length) day.accessories = 0;
      day.label ||= 'Best lifts';
      for (const [lift, kg] of best) day.exercises.push({ name: lift, sets: [{ kg: String(kg), reps: '1', edited: true }] });
    }
    state.started = true;
    /* They stand in the log like anything you type, and are where your log starts: Undo stops after them and never takes them
       away (27 Dec: a new friend's three lifts were gone, and nowhere in the log). */
    if (best.length) {
      const typed = { exercises: best.map(([name, kg]) => ({ name, sets: [{ kg, reps: 1 }] })) };
      addLog(best.map(([lift, kg]) => `${lift} ${kg}`).join(', '), [describeAdd(typed, todayIso())], { raw: JSON.stringify(typed), by: 'phone' });
      undoSteps = [];
    } else save();
    dropOnboard();
    loginTie();
    if (!view.sandbox) keep(HOME_KEY, 'waiting'); /* how to keep Exodia on the Home Screen, after their first set (homePill) */
    if (!view.sandbox) keep('exodia.highlightsSeen', HIGHLIGHTS.map(([id]) => id).join(',')); /* everything is new to someone who just came in: "New: …" is for what comes after today (Marcus, 28 Dec: easier for new people) */
    // A file and typed notes are read on their own: a table is read on the phone, notes go to the AI.
    const parts = action === 'onboard-blank' ? [] : [view.onboard.file?.text, view.onboard.data.trim()].filter((part) => part?.trim());
    // Notifications start on and the phone asks once, inside this tap (as the old setup step's Done did).
    if (pushRow() && pushState() === 'off' && typeof Notification !== 'undefined' && Notification.permission === 'default') turnPush(true);
    if (!parts.length) {
      view.onboard = null;
      location.hash = '#/';
      render();
      return;
    }
    view.onboard.busy = true;
    view.onboard.status = '';
    render();
    const summary = [];
    parts.reduce((done, part) => done.then(() => importText(part, (index, total, note) => {
      view.onboard.status = note || (total > 1 ? `Reading part ${index + 1} of ${total}…` : '');
      render();
    }).then((did) => summary.push(...(Array.isArray(did) ? did : [])))), Promise.resolve())
      .then(() => {
        view.onboard = null;
        // Always say what came in (new people never saw a confirmation: the next screen opened straight away).
        const said = summary.filter((line) => typeof line === 'string' && line.trim());
        view.toast = said.length ? { kind: 'rep', title: said[0], text: said.slice(1).join(' · ') || 'Your training is in. Trends shows it now.' } : { kind: 'info', title: 'Nothing was added', text: 'Exodia found no workouts in that. Try a file from your app, or a day like "Bench 100 × 5".' };
        location.hash = '#/';
      })
      .catch((error) => {
        view.onboard.busy = false;
        view.onboard.status = `${error.message} Your text is still here.`;
      })
      .finally(render);
    return;
  }
  if (action === 'copy-ai') {
    navigator.clipboard.writeText(aiInstructions()).then(() => {
      view.copiedAi = true;
      render();
      setTimeout(() => {
        view.copiedAi = false;
        render();
      }, 1600);
    });
    return;
  }
  if (action === 'feedback-claude') {
    const item = view.adminFeedback?.find((entry) => entry.id === Number(target.dataset.id));
    if (!item) return;
    askClaude(`${item.kind === 'bug' ? 'Fix this bug' : 'Build this idea'} from Exodia feedback: ${item.title}. ${item.details}`)
      .then(() => {
        item.status = 'planned';
        fetch('/api/admin', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ id: item.id, status: 'planned' }) });
      })
      .catch(() => {});
    return;
  }
  if (action === 'admin-reload') {
    view.adminRows = null;
    view.adminError = '';
    render();
    return;
  }
  // Tap a muscle (on the body or in the list): it lights up in both, the rest fades back. Tap it again to clear.
  if (action === 'feature-launch') {
    const launch = target.dataset.launch === '1';
    if (launch && target.dataset.name === 'release' && !view.releaseSure) { view.releaseSure = Date.now(); setTimeout(() => { view.releaseSure = 0; if (view.route === 'admin') render(); }, 6000); render(); return; }
    if (launch && target.dataset.name === 'release' && Date.now() - view.releaseSure < 700) return; /* a double tap is one tap */
    view.releaseSure = 0;
    fetch('/api/features', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ name: target.dataset.name, launch }) })
      .then((response) => response.json())
      .then((data) => {
        if (data.beta) view.beta = data.beta;
        view.launched = data.launched || view.launched;
        render();
      })
      .catch(() => {});
    return;
  }
  if (['area-yes', 'area-no', 'area-switch'].includes(action)) { areaTap(action); return; }
  if (['friend-ask', 'friend-accept', 'friend-decline', 'friend-cancel', 'friend-remove', 'friend-share', 'friend-hide'].includes(action)) {
    // A quick second tap on the same row (the button just changed under the finger) is ignored for a second.
    const tapKey = `${action}|${target.dataset.handle || target.dataset.key || ''}`;
    const rowKey = target.dataset.handle || target.dataset.key || '';
    if (rowKey && view.friendTap?.row === rowKey && Date.now() - view.friendTap.at < 1000 && view.friendTap.key !== tapKey) return;
    view.friendTap = { row: rowKey, key: tapKey, at: Date.now() };
    if (target.disabled) return;
    /* Remove asks once: the first tap turns it into "Remove?" for 3 s, the second removes (one tap unfriended at once). */
    if (action === 'friend-remove' && view.removeSure?.handle !== target.dataset.handle) {
      view.removeSure = { handle: target.dataset.handle };
      target.textContent = 'Remove?';
      clearTimeout(view.removeTimer);
      view.removeTimer = setTimeout(() => { view.removeSure = null; document.querySelectorAll('[data-action="friend-remove"]').forEach((button) => { button.textContent = 'Remove'; }); }, 3000);
      return;
    }
    if (action === 'friend-remove') view.removeSure = null;
    const step = { 'friend-ask': 'ask', 'friend-accept': 'accept', 'friend-decline': 'decline', 'friend-cancel': 'decline', 'friend-remove': 'remove', 'friend-share': 'sharing', 'friend-hide': 'hide' }[action];
    if (step === 'hide') {
      if (view.everyone) view.everyone = view.everyone.filter((row) => row.handle !== target.dataset.handle);
      if (view.friendSearch?.people) view.friendSearch.people = view.friendSearch.people.filter((row) => row.handle !== target.dataset.handle);
    }
    const body = { action: step, handle: target.dataset.handle };
    if (step === 'sharing') {
      const key = target.dataset.key;
      const on = !view.social?.me?.shares?.[key];
      body.settings = { [key]: on };
      if (view.social?.me) view.social.me.shares = { ...view.social.me.shares, [key]: on };
    }
    // Shown at once; the server's answer replaces it.
    for (const row of [...(view.friendSearch?.people || []), ...(view.everyone || [])]) if (row.handle === target.dataset.handle) row.status = step === 'ask' ? (row.status === 'asks' ? 'friends' : 'asked') : step === 'accept' ? 'friends' : 'none';
    target.disabled = true;
    view.friendNote = '';
    render();
    socialPost('/api/friends', body)
      .then(({ ok, data }) => {
        if (ok) keepSocial(data);
        else view.friendNote = data?.error === 'Not found' ? 'That person is not findable any more.' : data?.error || 'Exodia could not do that. Try again.';
        if (view.together) syncTogether();
      })
      .catch(() => {
        view.friendNote = "You're offline. Nothing changed, try again when you're back.";
        loadSocial();
      })
      .finally(render);
    return;
  }
  if (action === 'together-with') {
    view.togetherWith = target.dataset.handle;
    startTogether(target.dataset.handle);
    return;
  }
  /* the faces of who you trained with, on the day itself: that day in Train together, where someone who was forgotten is added */
  if (action === 'day-together') { location.hash = `#/together/${target.dataset.date}`; return; }
  if (action === 'together-was') { const day = visitedDay(); if (day) wasSet(day, target.dataset.handle, !wasThere(day).has(target.dataset.handle)); return; }
  if (action === 'together-person') {
    const together = view.together;
    const handle = target.dataset.handle;
    const adding = !together.people.has(handle);
    if (adding) together.people.add(handle);
    else together.people.delete(handle);
    together.added = null;
    if (adding) justAdded(handle);
    together.shine = adding ? handle : null; together.shineAt = Date.now(); /* their picture shines once as they join (Marcus, 30 Nov: not all the time) */
    together.conflict = null;
    render();
    togetherSend({ action: adding ? 'add' : 'remove', handle });
    return;
  }
  /* Undo beside "Romi added": the last one tapped comes off again, and hears nothing about it */
  if (action === 'together-undo') {
    const together = view.together, added = together.added;
    if (!added) return;
    if (added.past) { wasSet(added.date, added.handle, false); return; }
    together.people.delete(added.handle);
    together.added = null; together.shine = null; together.conflict = null;
    render();
    togetherSend(() => (added.folded ? { action: 'list' } : added.joined ? { action: 'leave' } : { action: 'remove', handle: added.handle, undo: true }));
    return;
  }
  if (action === 'together-kind') {
    const together = view.together;
    const kind = target.dataset.kind;
    const plan = togetherPlan();
    together.conflict = null;
    // The figures switch to Workout, so what you picked shows on everyone at once.
    if (!aura && KIND_MUSCLES[kind] && together.show !== 'focus') { together.show = 'focus'; together.showAt = Date.now(); }
    if (plan && plan.kind !== kind) {
      // Someone else picked it: ask first. Your own pick just changes (nobody is told until Notify again).
      if (plan.by !== 'me') together.conflict = { plan, wanted: kind };
      else {
        together.kind = kind;
        togetherSend({ action: 'kind', kind, version: plan.version });
      }
    } else together.kind = kind;
    render();
    return;
  }
  if (action === 'together-confirm') {
    const together = view.together;
    const plan = togetherPlan() || together.conflict?.plan;
    together.kind = target.dataset.kind;
    together.conflict = null;
    render();
    if (plan) togetherSend({ action: 'kind', kind: target.dataset.kind, version: plan.version, confirm: true });
    return;
  }
  if (action === 'together-next') {
    const together = view.together;
    together.chosen = false;
    together.added = null;
    together.conflict = null;
    together.note = '';
    view.visitOpen = null;
    view.whenScroll = null;
    if (!nextPlan()) {
      together.date = todayIso();
      together.people = new Set();
      together.kind = null;
    }
    render();
    return;
  }
  if (action === 'together-move') {
    const together = view.together;
    const from = togetherPlan(target.dataset.from);
    if (!from) return;
    together.kind = from.kind;
    together.chosen = true;
    render();
    togetherSend({ action: 'move', date: from.date, to: together.date });
    return;
  }
  if (action === 'together-keep') {
    const together = view.together;
    together.kind = together.conflict?.plan.kind || together.kind;
    together.conflict = null;
    render();
    return;
  }
  if (action === 'pr-show') {
    clearToast();
    momentOpen();
    return;
  }
  if (action === 'copy-hide') {
    keep('exodia.copyHidden', [...kept('exodia.copyHidden').split('|').filter(Boolean), target.dataset.key].slice(-20).join('|'));
    render();
    return;
  }
  if (action === 'news-close') {
    keep('exodia.highlightsSeen', HIGHLIGHTS.map(([id]) => id).join(','));
    view.newsOpen = false;
    render();
    return;
  }
  if (action === 'missed-open') { missedOpen(target.dataset.id); return; }
  if (action === 'levelup-go') { momentOpen(); return; }
  if (action === 'moment-done') { momentDone(); return; }
  if (action === 'anatomy-go') {
    view.scrollTo = { route: 'trends', sel: '.trendsPage .anatomySwitch' };
    location.hash = '#/trends';
    return;
  }
  if (action === 'grow-open' && view.brain && !view.brain.body && !growHere(growOn)) brainBody(); /* the muscles are what grew: out to the whole body first */
  if (action === 'grow-open' && doorsOn()) { const beside = !time && target.closest('[data-beside]'); if (beside) besideOpen(); if (time) timeClose(); else timeOpen(); if (beside && time) time.full = false; return; } /* the one timeline (35-timeline.js); from the body beside Home that body flies out, and goes back when it closes */
  if (action === 'grow-open' && growHere(growToggleInPlace)) return;
  /* Total and Symmetry's (i): opens in place under them, like a muscle row; nothing else redraws */
  if (action === 'tons-why') {
    view.tonsWhy = !view.tonsWhy;
    for (const box of document.querySelectorAll('.tonsWhy')) box.classList.toggle('on', view.tonsWhy);
    for (const button of document.querySelectorAll('.tonsSum')) button.setAttribute('aria-expanded', String(view.tonsWhy));
    return;
  }
  if (action === 'sum-why') {
    view.sumWhy = !view.sumWhy;
    for (const box of document.querySelectorAll('.sumWhy')) box.classList.toggle('on', view.sumWhy);
    for (const button of document.querySelectorAll('[data-action="sum-why"]')) button.setAttribute('aria-expanded', String(view.sumWhy));
    lastPageHtml = '';
    return;
  }
  if (action === 'copy-open') {
    const handle = target.closest('[data-handle]')?.dataset.handle || null, again = view.copyAgain;
    if (again) { copyFlies(target.closest('.anatomyGo'), again.handle, again.date); view.copyAgain = null; } /* its head closes it: back to where it waits */
    view.copyOpen = view.copyOpen && (!handle || view.copyOpen === handle) ? null : handle;
    render();
    return;
  }
  if (action === 'home-tip') {
    if (view.homeOpen) pillGone('home'); else view.homeOpen = true;
    render();
    return;
  }
  if (action === 'news-open') {
    view.newsOpen = !view.newsOpen;
    if (!view.newsOpen) keep('exodia.highlightsSeen', HIGHLIGHTS.map(([id]) => id).join(',')); /* read and closed: done */
    render();
    return;
  }
  if (action === 'log-shut') {
    logShut();
    render();
    return;
  }
  if (action === 'news-go') {
    const log = Boolean(view.changeLog);
    if (log) logShut();
    view.newsOpen = false;
    view.flashNews = log ? 'log' : 'big'; /* the big things, or the list of versions, glow orange once in Settings, so the eye lands there */
    setTimeout(() => { view.flashNews = ''; }, 2500);
    view.scrollTo = { route: 'you', sel: log ? '.whatsNewGlow' : '.whatsNewHead' };
    location.hash = '#/you';
    return;
  }
  if (action === 'body-go') {
    view.bodyEdit = true;
    location.hash = '#/you';
    return;
  }
  if (action === 'visits-go') {
    view.scrollTo = { route: 'trends', sel: '.trendsPage .calHead' };
    if (view.route === 'trends') render(); else location.hash = '#/trends';
    return;
  }
  if (action === 'toast-link') {
    const link = view.toast?.link;
    view.toast = null;
    if (link) location.hash = link;
    render();
    return;
  }
  if (action === 'toast-go') {
    const date = view.toast?.go;
    view.toast = null;
    startTogether();
    if (date) view.together.date = date;
    syncTogether();
    // Opening Train together normally starts on today; this one opens on the planned day.
    view.together.chosen = true;
    view.togetherWith = true;
    location.hash = '#/together';
    render();
    return;
  }
  if (action === 'beside-open') { besideOpen(); return; }
  if (action === 'body3d-expand') {
    body3d?.expand(Number(target.dataset.index) || 0);
    view.body3dOpen = true;
    drawOver();
    return;
  }
  if (action === 'together-aura') {
    if (aura) auraStop();
    else auraStart();
    return;
  }
  // Tap the version: fetch the newest one and load it now (Marcus, 29 Nov: handy while building; everyone else still
  // gets updates quietly while Exodia is out of sight).
  if (action === 'update-now') {
    updateFromPill(true); /* already the newest: a fresh load anyway, same page, same scroll, menu still open (Marcus, 29 Nov) */
    return;
  }
  if (action === 'hand-guide') {
    if (document.querySelector('.handGuide')) document.querySelector('.handGuide').remove(); else handGuide();
    return;
  }
  if (action === 'hand-guide-close') {
    document.querySelector('.handGuide')?.remove();
    return;
  }
  if (action === 'look-toggle') {
    if (lookMode) lookStop(); else lookStart().then(() => render());
    render();
    return;
  }
  if (action === 'hands-toggle') {
    if (hands) handsStop(); else { lookStop(); handsStart().then(() => render()); }
    render();
    return;
  }
  if (action === 'tilt-toggle') {
    if (inside) { insideMotion(); return; }
    if (tilt) tiltStop(); else tiltStart();
    render();
    return;
  }
  if (action === 'squad-full') {
    view.squadFull = !view.squadFull;
    view.squadFullAt = Date.now();
    if (!view.squadFull) viewBack();
    render();
    return;
  }
  if (action === 'together-aura-mute') {
    if (!aura) return;
    aura.muted = !aura.muted;
    aura.audio.muted = aura.muted;
    if (aura.synth) aura.synth.mute(aura.muted);
    render();
    return;
  }
  if (action === 'together-open-show') {
    view.together.openShow = target.dataset.show;
    render();
    return;
  }
  if (action === 'together-show') {
    const pick = target.dataset.show;
    view.together.showAt = Date.now();
    if (pick === 'aura') {
      if (!aura) auraStart();
      return;
    }
    // An opened figure while Aura plays: the music and the drops go on, the figure wears what you picked.
    if (aura && view.body3dOpen) {
      aura.look = pick;
      render();
      return;
    }
    if (aura) auraStop(true);
    view.together.show = pick;
    render();
    return;
  }
  if (action === 'body3d-height') {
    view.bodyEdit = true;
    location.hash = '#/you';
    return;
  }
  if (action === 'dark-toggle') {
    darkSet(view.night ? 'off' : 'all');
    /* the page was drawn anew: its switch starts where the old one stood, so the knob glides over */
    const row = document.querySelector('[data-action="dark-toggle"]');
    if (row) { row.setAttribute('aria-checked', String(!view.night)); row.getAnimations?.({ subtree: true }).forEach((one) => one.finish()); row.setAttribute('aria-checked', String(Boolean(view.night))); }
    return;
  }
  if (action === 'wake-toggle') {
    try { localStorage.setItem(WAKE_KEY, wakeOn() ? '0' : '1'); } catch {}
    wakeRefused = 0;
    render();
    wakeSync(); /* from the tap itself: the phone asks for the microphone now */
    return;
  }
  if (action === 'model-info') {
    const latest = pillOpens() && Date.now() - (view.updateSaidAt || 0) > 500 && !logWas; /* wide with the time in it: the latest changes; the card open already: that tap closed it */
    modelSays();
    if (latest) logLatest();
    updateFromPill(); /* every tap (Marcus, 26 Dec) */
    return;
  }
  if (action === 'dev-colours') {
    view.leftOpen = false; /* from Admin's Colours button or the Developer list (Marcus never found it in the old dev menu) */
    render();
    labColours();
    return;
  }
  if (action === 'dev-3d') {
    location.href = '/lab/playground.html';
    return;
  }
  // The new hit animations live in the Playground until one is picked; these open it playing that one.
  if (action === 'dev-hit') {
    location.href = `/lab/playground.html?play=${target.dataset.hit}`;
    return;
  }
  if (action === 'push-hits') {
    setPushHits(!pushHits());
    return;
  }
  if (action === 'push-toggle') {
    if (view.push === 'asking') return;
    if (pushPre()) {
      view.pushPre = false;
      render();
      return;
    }
    view.pushOfferGone = true;
    turnPush(view.push !== 'on');
    return;
  }
  if (action === 'invite-going') {
    const plan = (view.social?.plans || []).find((one) => one.date === target.dataset.date && !isDraft(one));
    const going = plan?.members.find((member) => member.me)?.going === 'yes';
    answerInvite(target.dataset.date, going ? 'no' : 'yes', target);
    return;
  }
  if (action === 'together-copy') {
    const date = target.dataset.date || view.together?.date || todayIso();
    const friend = withByHandle(target.dataset.handle, date);
    /* one lift (tap its line) or everything you don't have yet (Copy all, the Home pill); from a friend's page, a day of
       theirs (data-from) copies to your today */
    const day = friendDay(friend, target.dataset.from || date);
    const lifts = target.dataset.cardio ? [] : [...copyable(day, date), ...laterSets(day, date)].filter((exercise) => !target.dataset.lift || exercise.name === target.dataset.lift);
    const cardio = target.dataset.lift ? [] : copyableCardio(day, date).filter((part) => !target.dataset.cardio || part.name === target.dataset.cardio);
    if (!friend || (!lifts.length && !cardio.length)) return;
    if (lifts.length && !target.dataset.from) copyUsed(friend.handle, date); /* used: it doesn't wait in Notifications */
    if (!lifts.length) { /* only their walk (or run, or football): it joins your day's cardio */
      changeWithUndo(`Copied ${friend.name}'s ${cardio.length === 1 ? cardio[0].name.toLowerCase() : 'cardio'} to ${dayLabel(date)}`, () => { const session = ensureSession(date); setCardioParts(session, [...cardioParts(session), ...cardio.map(({ name, minutes, meters }) => ({ name, minutes, ...(meters ? { meters } : {}) }))]); }, `Copy ${friend.name}`);
      // Undo sits on the row itself for a minute, where the + was (Marcus, 30 Nov: the banner over the list was ugly).
      if (view.route === 'together') {
        clearToast();
        view.copyUndo = { handle: friend.handle, names: cardio.map((part) => part.name), at: Date.now() };
        setTimeout(() => { if (view.copyUndo && Date.now() - view.copyUndo.at >= 60000) { view.copyUndo = null; render(); } }, 60050);
      }
      render();
      return;
    }
    const logName = (exercise) => strengthLogName(findExerciseName(exercise.name) || titleCase(exercise.name));
    const plain = (set) => ({ kg: set.kg, reps: set.reps, ...(Number(set.sec) > 0 ? { sec: set.sec } : {}) });
    const later = lifts.length === 1 && lifts[0].later ? lifts[0] : null;
    /* Copy all puts them in grey and logs nothing (Marcus, 2 Jan), as + in Quick add; what they log later for a lift that stands so joins it there */
    const greys = date === todayIso() ? lifts.filter((exercise) => !target.dataset.lift || sessionFor(date)?.exercises.some((one) => one.name === logName(exercise) && one.theirs)) : [], logged = lifts.filter((exercise) => !greys.includes(exercise));
    changeWithUndo(later ? `Added ${friend.name}'s last ${later.sets.length === 1 ? 'set' : `${later.sets.length} sets`} of ${later.name} to ${dayLabel(date)}` : `Copied ${friend.name}'s ${lifts.length === 1 ? lifts[0].name : 'workout'} to ${dayLabel(date)}`, () => {
      const had = new Map((sessionFor(date)?.exercises || []).map((exercise) => [exercise.name, exercise.sets.length])); /* what you already logged stays exactly as it is */
      for (const exercise of greys) theirsWait(date, logName(exercise), exercise.later ? exercise.sets.map(plain) : markWarmups(logName(exercise), exercise.sets.map(plain), date), friend.name.split(' ')[0], day.exercises.find((one) => one.name === exercise.name).sets.length);
      if (logged.length) addEntries({ exercises: logged.map((exercise) => ({ name: exercise.name, sets: exercise.later ? exercise.sets.map(plain) : markWarmups(logName(exercise), exercise.sets.map(plain), date) })) }, date); /* warm-ups by your strength, not theirs */
      // Copied sets stay marked as theirs until you type your own number in them (Marcus, 30 Nov), and aren't "typed
      // by you", so a new weight in the first one carries down the ones still at their weight.
      const copied = new Set(logged.map(logName));
      for (const exercise of sessionFor(date)?.exercises || []) if (copied.has(exercise.name)) {
        exercise.from = friend.name.split(' ')[0];
        exercise.shared = true; /* stays when you type your own numbers: laterSets counts by it */
        for (const set of exercise.sets.slice(had.get(exercise.name) || 0)) { set.copied = true; delete set.edited; }
      }
      if (cardio.length) { const session = ensureSession(date); setCardioParts(session, [...cardioParts(session), ...cardio.map(({ name, minutes, meters }) => ({ name, minutes, ...(meters ? { meters } : {}) }))]); }
    }, `Copy ${friend.name}`);
    // Your day opens in Edit with the copied lifts glowing, ready for your own weights and reps.
    const session = sessionFor(date);
    view.open.add(date);
    view.editDay = date;
    view.menuEnter = true;
    if (session) view.editContext = { date, names: session.exercises.map((exercise) => exercise.name), label: dayKind(session) };
    glowFor(lifts.map((exercise) => ({ date, name: findExerciseName(exercise.name) || titleCase(exercise.name) })));
    // Already Home before the hash changes, so going there keeps the Undo message.
    view.route = 'home';
    location.hash = '#/';
    render();
    // The lift you just copied lands just under the header (the open Copy card sits at the bottom, so it never hides
    // it); a whole workout lands with the day's name on top.
    requestAnimationFrame(() => {
      const card = document.getElementById(`session-${date}`);
      const spot = later ? session?.exercises.findIndex((exercise) => exercise.name === logName(later)) : -1;
      const lift = spot >= 0 ? card?.querySelector(`[data-exercise="${spot}"]`)?.closest('.exercise') : lifts.length === 1 ? [...(card?.querySelectorAll('.exercise.fromFriend') || [])].at(-1) : null;
      const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top')) || 60;
      const at = lift || card;
      if (at) scrollPage(scroller().scrollTop + at.getBoundingClientRect().top - top - (lift ? 96 : 64)); // under the Undo message
    });
    return;
  }
  if (action === 'together-leave') {
    view.together.people = new Set();
    view.together.kind = null;
    render();
    togetherSend({ action: 'leave' });
    return;
  }
  if (action === 'together-date') {
    const together = view.together;
    if (together.date === target.dataset.date) return;
    // Another day just opens that day: a plan never moves by itself (that's "Move your … day here").
    together.date = target.dataset.date;
    together.added = null;
    together.inviteNote = undefined;
    together.chosen = true;
    together.conflict = null;
    together.note = '';
    view.visitOpen = null;
    together.people = new Set();
    together.kind = null;
    syncTogether();
    render();
    return;
  }
  if ((action === 'pick-muscle' || action === 'together-pick') && view.route === 'together' && view.together?.picking) {
    const plan = togetherPlan();
    if (!plan) return;
    // A row for a muscle on the side you can't see turns your figure to it, and it stays there.
    const key = target.dataset.muscle;
    if (action === 'together-pick' && body3d?.facing && view.body3dOpen) {
      const back = BACK_MUSCLES.has(key);
      if (back !== (body3d.facing() === 'back')) body3d.setMode({ pick: true, face: back ? Math.PI : 0 });
    }
    togetherMuscle(plan, key, true);
    return;
  }
  if (action === 'together-muscle-off') {
    const plan = togetherPlan();
    if (plan) togetherMuscle(plan, target.dataset.muscle, false);
    return;
  }
  if (action === 'together-muscle-undo') {
    const plan = togetherPlan();
    if (plan) togetherMuscleUndo(plan);
    return;
  }
  if (action === 'together-muscles') {
    view.together.picking = !view.together.picking;
    view.together.muscleSaid = null;
    // Picking opens your own figure full screen (it stops turning); Done closes it again.
    if (view.together.picking) {
      setTimeout(() => {
        const mine = Math.max(0, view.squadMe ?? 0);
        if (!body3d) return;
        body3d.expand(mine);
        view.body3dOpen = true;
        render();
      }, 60);
    } else if (view.body3dOpen) {
      view.body3dOpen = false;
      body3d?.collapse();
    }
    const plan = togetherPlan();
    // Start from the day's usual muscles on screen; nothing is saved for everyone until a muscle is tapped.
    if (view.together.picking && plan && !plan.muscles?.length && KIND_MUSCLES[plan.kind]) plan.muscles = [...KIND_MUSCLES[plan.kind]];
    render();
    return;
  }
  if (action === 'pick-muscle') {
    const key = target.dataset.muscle;
    if (key === 'brain') { if (inBrainNow()) { brainBody(); pickMuscle('brain'); } /* Mind's own icon: out to the whole body with the cord and nerves lit */ else nervesTap(); return; } /* the row and the icon as the brain itself: once is on, again goes in (Marcus, 28 Dec: "When I click CNS and I click it again, the brain thing should really open") */
    pickMuscle(view.musclePick === key ? null : key);
    return;
  }
  if (action === 'muscle-mode') {
    if (view.muscleMode === target.dataset.mode) return;
    view.muscleMode = target.dataset.mode;
    // The knob slides over first, then the body recolours.
    const segment = target.closest('.segment');
    segment?.querySelector('.segmentKnob')?.classList.toggle('on', view.muscleMode === 'recovery');
    segment?.querySelectorAll('.segmentOption').forEach((option) => option.setAttribute('aria-pressed', String(option === target)));
    try {
      localStorage.setItem('exodia.muscleMode', view.muscleMode);
    } catch {
      // not remembered: fine
    }
    const anchor = anchorOf(target);
    /* the other side never makes the page shorter, even with a panel open on this side (2 Dec): the page keeps the taller */
    const box = segment?.parentElement;
    view.anatomyMin = Math.max(view.anatomyMin || 0, box ? box.getBoundingClientRect().height : 0);
    return setTimeout(() => {
      lastPageHtml = '';
      render();
      keepAnchor(anchor);
    }, 230);
  }
  if (action === 'body-sex') {
    view.bodySex = target.dataset.sex;
    document.querySelectorAll('[data-action="body-sex"]').forEach((chip) => chip.setAttribute('aria-pressed', String(chip.dataset.sex === target.dataset.sex)));
    target.closest('.segment')?.querySelector('.segmentKnob')?.classList.toggle('on', target.dataset.sex === 'female');
    // Takes effect at once (after the knob has slid), as long as a bodyweight is known.
    if (keepBody(target.closest('.bodyForm'))) setTimeout(render, 260);
    return;
  }
  if (action === 'body-edit') {
    view.bodyEdit = true;
    return render();
  }
  if (action === 'body-save') {
    const kg = Number(String(target.closest('.bodyForm')?.querySelector('.bodyKg')?.value || '').replace(',', '.'));
    const sex = view.bodySex || state.body?.sex;
    const cmText = String(target.closest('.bodyForm')?.querySelector('.bodyCm')?.value || '').trim();
    const cm = Math.round(Number(cmText.replace(',', '.')));
    if (!(kg >= 30 && kg <= 250) || !sex || (cmText && !(cm >= 120 && cm <= 230))) {
      view.bodyError = !(kg >= 30 && kg <= 250) ? 'Type your bodyweight in kg, like 85.' : !sex ? 'Pick Male or Female.' : 'Type your height in cm, like 180.';
      return render();
    }
    // Height is optional; it lines people up by height in Train together.
    const weight = Math.round(kg * 10) / 10;
    state.body = { ...(state.body || {}), kg: weight, sex, ...(cm >= 120 && cm <= 230 ? { cm } : {}), ...(state.body?.kg && state.body.kg !== weight ? { log: bodyLogWith(state.body, todayIso(), weight) } : {}) };
    view.bodyEdit = false;
    view.bodyError = '';
    save();
    syncNow();
    return render();
  }
  if (action === 'claude-retry') {
    const run = (state.claudeRuns || []).find((entry) => String(entry.at) === target.dataset.at);
    if (run && run.status === 'failed' && run.said && !/^Voice note/.test(run.said)) askClaude(run.said, run).catch(() => {});
    return;
  }
  if (action === 'feedback-status') {
    const item = view.adminFeedback?.find((entry) => entry.id === Number(target.dataset.id));
    if (!item) return;
    item.status = target.dataset.status;
    render();
    fetch('/api/admin', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ id: item.id, status: item.status }) });
    return;
  }
  if (action === 'toggle-toast' && view.toast) {
    view.toast.open = !view.toast.open;
    view.toast.pinned = view.toast.open;
    target.closest('.toast').classList.toggle('open', view.toast.open);
    target.setAttribute('aria-expanded', String(view.toast.open));
    clearTimeout(view.toastTimer);
    if (!view.toast.open) view.toastTimer = setTimeout(clearToast, 4000);
    return;
  }
  if (action === 'dismiss-toast') {
    askLeave();
    view.toast = null;
  } else if (action === 'done-log') {
    if (view.toast?.draft) { view.draft = view.toast.draft; try { localStorage.setItem('exodia.anatomyNudge', 'next'); } catch {} } /* the lift they log next brings the See your anatomy pill */
    view.toast = null;
    openChat();
    view.focusDraft = true;
    view.sheetH = SHEET_PEEK;
  } else if (action === 'undo-change') {
    view.menu = false;
    view.copyUndo = null;
    /* A bodyweight note is undone by putting the body back as it was */
    if (view.toast?.bodyUndo) { state.body = JSON.parse(view.toast.bodyUndo.before) || undefined; if (!state.body) delete state.body; save(); clearToast(); }
    else undoStep();
  } else if (action === 'redo-change') {
    view.menu = false;
    redoStep();
  } else if (action === 'delete-day' && session) {
    view.editDay = null;
    changeWithUndo(`Deleted ${dayLabel(date)}`, () => {
      session.exercises = [];
      session.cardio = 0;
    }, 'Delete day');
  } else if (action === 'edit-day') {
    view.editDay = view.editDay === date ? null : date;
    view.moveDay = null;
    view.menuEnter = Boolean(view.editDay);
    view.fixing = null;
    if (view.editDay && session) view.editContext = { date, names: session.exercises.map((exercise) => exercise.name), label: dayKind(session) };
    else if (view.editContext?.date === date) view.editContext = null;
  } else if (action === 'log-day') {
    view.logDate = date;
    view.editDay = null;
    /* Leaving the edited day for the Log ends editing: the box no longer says Editing (14 Dec review: it stayed) */
    view.editContext = null;
    location.hash = '#/log';
    return;
  } else if (action === 'log-lift') {
    view.logLift = target.dataset.name;
    view.logDate = null;
    location.hash = '#/log';
    return;
  } else if (action === 'log-all') {
    view.logDate = null;
    view.logLift = null;
  } else if (action === 'move-open') {
    view.moveDay = view.moveDay === date ? null : date;
  } else if (action === 'move-day' && session) {
    view.moveDay = null;
    const to = target.dataset.to;
    view.editDay = null;
    changeWithUndo(`Moved ${dayLabel(date)} to ${dayLabel(to)}`, () => moveSession(session, to), `Move to ${dayLabel(to)}`);
    glowFor([{ date: to, name: null }]);
    view.open.add(to);
    view.scrollTarget = to;
  }
  if (action === 'dev-fold') view.devFold = view.devFold === target.dataset.fold ? null : target.dataset.fold;
  else if (action === 'dev-push') return sendTestPush(target.dataset.handle);
  else if (action === 'dev-exodia') {
    view.leftOpen = false;
    view.exodiaStyle = target.dataset.style;
    view.devHit = true;
    view.wasHit = false;
    if (view.route !== 'home') location.hash = '#/';
    scrollPage(0);
  } else if (action === 'dev-normal') {
    view.leftOpen = false;
    view.devHit = false;
    view.celebrating = false;
    document.querySelectorAll('.exodiaShow').forEach((show) => show.click());
    document.documentElement.classList.remove('exodiaBlue');
  } else if (action === 'dev-newuser') return enterSandbox();
  else if (action === 'dev-exit') return exitSandbox();
  else if (action === 'open-log') {
    // The Log page is reached from the open box (no Log button in the menu any more).
    closeTray();
    location.hash = '#/log';
    return;
  } else if (action === 'open-menu') view.menu = true;
  else if (action === 'close-menu') view.menu = false;
  else if (action === 'open-composer') {
    view.trayEnter = !view.composer;
    view.composer = true;
    view.composerDate = target.dataset.date || todayIso();
    view.dayPicked = Boolean(target.dataset.date);
    view.focusDraft = true;
  } else if (action === 'composer-day') {
    view.composerDate = date;
    view.dayPicked = true;
    view.focusDraft = true;
  }
  else if (action === 'toggle-exodia') {
    view.exodiaOpen = !view.exodiaOpen;
    view.rulesEnter = view.exodiaOpen;
  }
  else if (action === 'toggle-info') view.info = !view.info;
  else if (SHOWS[action] && !['visit-day', 'open-trend'].includes(action)) Object.assign(view, SHOWS[action](target.dataset)); /* the mouse shows the same (43-shows.js) */
  else if (action === 'level-info') {
    const level = Number(target.dataset.level);
    const where = target.dataset.where;
    const wasOpen = view.levelInfo?.where === where;
    view.levelInfo = wasOpen && (view.levelInfo.level === level || !level) ? null : { where, level };
    view.levelInfoEnter = Boolean(view.levelInfo) && !wasOpen;
  }
  else if (action === 'confirm-yes') answerConfirm(true);
  else if (action === 'guess-yes' && view.askGuess) {
    view.draft = view.askGuess;
    view.askGuess = null;
    view.asked = null;
    view.status = '';
    send();
    return;
  } else if (action === 'guess-no') {
    view.askGuess = null;
    view.focusDraft = true;
    view.selectBlank = true;
  }
  else if (action === 'import-yes') answerImport(true);
  else if (action === 'variant-yes') answerVariant(true);
  else if (action === 'variant-no') answerVariant(false);
  else if (action === 'kg-right') answerKg(true);
  else if (action === 'kg-fix') answerKg(false);
  else if (action === 'outlier-yes') answerOutliers(true);
  else if (action === 'outlier-no') answerOutliers(false);
  else if (action === 'import-no') answerImport(false);
  else if (action === 'clear-reply') view.replyTo = null;
  else if (action === 'unfile') view.files = (view.files || []).filter((file, index) => index !== Number(target.dataset.index));
  else if (action === 'retry-said') {
    const entry = state.log?.[Number(target.dataset.index)];
    if (!entry) return;
    if (view.draft.trim() && view.draft !== entry.said) {
      view.status = 'Send or clear what you are typing first.';
      render();
      return;
    }
    view.replacing = entry.at;
    view.draft = entry.said;
    return send();
  }
  else if (action === 'said-builder') {
    // The same builder that changes the app fixes the log: it reads what was said and writes it into the database.
    const entry = state.log?.[Number(target.dataset.index)];
    if (!entry) return;
    askClaude(`Data fix, not an app change. Marcus said this in the app and it didn't go through: "${entry.said}" (on ${new Date(entry.at).toISOString().slice(0, 10)}, the app replied: ${entry.did.join(' ')}). Make his log match what he meant, in D1 with wrangler: find his profile with SELECT id FROM profiles WHERE json_extract(meta,'$.name')='Marcus'; read the days involved first; then bump profiles.seq by one and write each changed day with updated = now in ms and seq = the new profiles.seq (a removed day has data NULL). Keep sets he didn't mention. Never put his data in the repo. Reply with exactly what changed. If it's not clear what he meant, change nothing and say what you need.`).catch(() => {});
    return;
  }
  else if (action === 'said-feedback') {
    const entry = state.log?.[Number(target.dataset.index)];
    if (!entry) return;
    view.replacing = entry.at;
    return routeFeedback(entry.said, entry.said).catch((error) => addLog(entry.said, [`Feedback not sent: ${error.message}`])).finally(render);
  }
  else if (action === 'retry-voice') {
    const voiceId = target.dataset.voice;
    return loadVoice(voiceId).then((blob) => {
      if (!blob) {
        view.status = 'That recording is on another device, or was already sent.';
        render();
        return;
      }
      view.voiceBlob = blob;
      view.retryVoice = voiceId;
      view.replacing = state.log?.find((entry) => entry.voiceId === voiceId)?.at ?? null;
      return send();
    });
  }
  else if (action === 'edit-added' && view.toast?.edit) {
    view.editContext = view.toast.edit;
    view.composerDate = view.toast.edit.date;
    view.focusDraft = desktopQuery.matches;
    view.toast = null;
  } else if (action === 'clear-day') {
    view.composerDate = todayIso();
  } else if (action === 'rename-lift') {
    startRename(target.dataset.date, target.dataset.name);
    return;
  } else if (action === 'clear-rename') {
    stopRename();
    closeComposer();
  } else if (action === 'rename-to') {
    finishRename(target.dataset.name);
    return;
  } else if (action === 'clear-edit') {
    if (view.editContext && view.editContext.date === view.editDay) view.editDay = null;
    view.editContext = null;
    view.fixing = null;
    view.replacing = null;
  }
  else if (action === 'said-open') {
    const entry = saidEntry(target);
    if (!entry) return;
    /* a recording nobody could hear has no words to use: a tap sends it once more, as before */
    if (!saidWords(entry)) { target.closest('.chatItem').querySelector('[data-action="retry-voice"]')?.click(); return; }
    const key = `${target.dataset.from}${entry.at}`;
    view.saidOpen = view.saidOpen === key ? null : key;
    const panel = target.closest('.sheetBody');
    if (panel) delete panel.dataset.rest; /* the panel doesn't settle again under your finger */
    render();
    keepAnchor(anchor);
    if (view.saidOpen) growIn(document.querySelector('.saidActs'));
    return;
  }
  else if (action === 'said-copy') {
    const entry = saidEntry(target);
    if (entry) navigator.clipboard?.writeText(saidWords(entry)).then(() => { target.textContent = 'Copied'; }, () => note('Not copied', 'The browser said no. Put it in the box instead.'));
    return;
  }
  else if (action === 'said-box') {
    const entry = saidEntry(target);
    if (!entry) return;
    /* what you are typing stays, the old words come under it */
    const typed = view.draft.trimEnd();
    view.draft = typed ? `${typed}\n${saidWords(entry)}` : saidWords(entry);
    view.saidOpen = null;
    if (target.dataset.from === 'log' && notesOn()) view.noteForce = 'training';
    openChat();
    view.focusDraft = true;
  }
  else if (action === 'said-again') {
    const entry = saidEntry(target);
    if (!entry) return;
    if (view.draft.trim()) {
      view.status = 'Send or clear what you are typing first.';
      render();
      return;
    }
    /* A new message of its own: never the answer to a question, a correction or a note. Undo on the day takes it back, as for any message. */
    view.saidOpen = null;
    view.fixing = null;
    view.replacing = null;
    view.asked = null;
    if (notesOn()) view.noteForce = 'training';
    view.draft = saidWords(entry);
    return send();
  }
  else if (action === 'said-edit') {
    const entry = saidEntry(target);
    if (!entry) return;
    const failed = OFF_LINE.test(entry.did[0] || ''), words = saidWords(entry);
    if (view.draft.trim() && view.draft !== words) {
      view.status = 'Send or clear what you are typing first.';
      render();
      return;
    }
    view.fixing = failed ? null : { said: entry.said, did: entry.did.join('; ') };
    view.replacing = failed ? entry.at : null;
    view.editContext = null;
    view.saidOpen = null;
    view.draft = words;
    openChat();
    view.focusDraft = true;
    view.selectDraft = true;
  }
  else if (action === 'close-chat') {
    closeTray();
    return;
  } else if (action === 'sheet-toggle') {
    if (Date.now() - (view.sheetDragged || 0) < 400) return;
    const line = event.target.closest('.grabber[data-grab]');
    if (line) { grabTap(line); return; }
    setSheet(sheetFull() ? SHEET_SMALL : Math.round(preferredSheet()), true);
    return;
  } else if (action === 'sheet-top') {
    if (!sheetAtTop()) view.sheetBefore = document.querySelector('.dock .sheet')?.getBoundingClientRect().height || SHEET_SMALL;
    setSheet(sheetAtTop() ? Math.round(view.sheetBefore || SHEET_SMALL) : window.innerHeight, true);
    return;
  } else if (action === 'lift-group') {
    liftGroupGo(target);
    return;
  } else if (action === 'all-lifts') {
    const body = target.closest('.sheetBody'), sheet = body.closest('.sheet');
    delete body.dataset.rest; /* it doesn't settle back to the top */
    setSheet(Math.max(sheet.offsetHeight, Math.round(preferredSheet())), true);
    body.scrollTo({ top: body.querySelector('.restLifts').offsetTop - target.offsetHeight - body.offsetTop - 12, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    return;
  } else if (action === 'sheet-size') {
    setSheet(sheetFull() ? SHEET_SMALL : Math.round(preferredSheet()), true);
    return;
  }
  else if (action === 'confirm-no') answerConfirm(false);
  else if (action === 'pick-point') view.chartPick = view.chartPick === date ? null : date;
  else if (action === 'toggle-line') view.lines = { lift: view.lines?.lift !== false, est: view.lines?.est !== false, [target.dataset.line]: view.lines?.[target.dataset.line] === false };
  else if (action === 'toggle-session') {
    view.plusAt = null; /* the + is back on the last set the next time a day opens */
    if (view.open.has(date)) {
      view.open.delete(date);
      if (view.route === 'trends' && view.visitOpen === date) view.visitOpen = null; /* the day under the calendar: its arrow closes it too */
      /* Closing the day you're editing ends editing, chip and all (it stayed, and the next note went to that day) */
      if (view.editDay === date) { view.editDay = null; view.moveDay = null; if (view.editContext?.date === date) view.editContext = null; }
    } else {
      view.open.add(date);
      view.opening = date;
    }
  }
  else if (action === 'open-trend') {
    view.trendOpen = target.dataset.name;
    /* from a muscle opened full screen: it closes first, as when you leave the page */
    if (view.brain) leaveBrain();
    if (view.body3dOpen) { view.body3dOpen = false; body3d?.collapse(); }
    if (view.squadFull) view.squadFull = false;
    if (view.route !== 'trends' && asideFits()) { /* the computer: Trends stands beside it already, with the day you clicked it on marked */
      Object.assign(view, SHOWS['open-trend'](target.dataset));
      if (view.aside) { view.aside = null; view.musclePick = null; asideDraw(0); } else { render(); document.querySelector('.right')?.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' }); }
      return;
    }
    view.trendScroll = target.dataset.name;
    if (target.dataset.chart) view.trendScrollChart = true; /* from a muscle: its chart and next level come on screen */
    view.menu = false;
    if (view.route !== 'trends') {
      location.hash = '#/trends';
      return;
    }
  } else if (action === 'show-exodia') {
    view.exodiaOpen = true;
    view.menu = false;
    if (view.route !== 'home') {
      location.hash = '#/';
      return;
    }
  } else if (action === 'prefill') {
    if (view.draft.trim() && view.draft !== target.dataset.text) {
      view.status = 'Send or clear what you are typing first.';
      render();
      return;
    }
    view.composer = true;
    view.composerDate = todayIso();
    view.draft = target.dataset.text;
    view.status = '';
    view.focusDraft = true;
  } else if (action === 'pick-builder') {
    view.adminBuilder = Number(target.dataset.slot);
    fetch('/api/admin', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ builder: view.adminBuilder }) }).catch(() => {});
  } else if (action === 'jump-session') {
    homeDay(date);
    if (view.route !== 'home') {
      location.hash = '#/';
      return;
    }
  } else if (action === 'toggle-trend') view.trendOpen = view.trendOpen === target.dataset.name ? '' : target.dataset.name;
  else if (action === 'trend-more') view.trendMore = !view.trendMore;
  else if (action === 'home-more') view.homeCount = (view.homeCount || HOME_PAGE) + 60;
  else if (action === 'grow-open') {
    view.growOpen = growHere(growOn) ? null : growHere(growKey);
    view.growEnter = Boolean(view.growOpen);
    view.growDate = null;
    growPrevMuscles = null; /* the first day it opens on just shows; only moving to another day wipes */
    view.body3dGlide = true;
  }
  else if (action === 'grow-day') {
    const scroll = document.querySelector('.growScroll');
    if (scroll) growHere(() => growScrollTo(scroll, target.dataset.date, true));
    return;
  }
  else if (action === 'cal-all') {
    view.calAll = !view.calAll;
    view.calEnter = view.calAll;
  }
  else if (action === 'accessories' && session) {
    session.accessories = accessoriesOf(session) === Number(target.dataset.minutes) ? 0 : Number(target.dataset.minutes);
    session.accPicked = true;
    addLog(`Accessories ${target.textContent.trim()}`, [session.accessories ? `Accessories ${session.accessories} min ${onDay(date)}` : `No accessories ${onDay(date)}`], { manual: true, tap: true, merge: `acc:${date}` });
  } else if (action === 'quick-all') {
    view.quickAll = !view.quickAll;
    const body = document.querySelector('.sheetBody');
    if (body) {
      body.innerHTML = sheetBody();
      // Showing every lift brings Quick add's top into view; showing fewer goes back to the bottom.
      const quick = body.querySelector('.quickAdd');
      body.scrollTop = view.quickAll && quick ? quick.offsetTop - body.offsetTop - 8 : restingScroll(body);
    } else render();
    return;
  } else if (action === 'hide-quick') {
    view.showQuick = false;
    view.quickHidden = true;
    render();
    return;
  } else if (action === 'open-quick' && noteTakesAll()) {
    filePick(); /* + where you write notes: a picture or a file */
    return;
  } else if (action === 'open-quick') {
    // Opens calm, like tapping the box: the latest message, then Import and the first lifts; the arrow shows them all.
    openChat();
    // Up to half the screen (Marcus, 28 Nov: it covered three quarters): the log peeks, then Quick add's rows.
    const promptTop = document.querySelector('.dock .prompt')?.getBoundingClientRect().top || window.innerHeight - 110;
    view.sheetH = desktopQuery.matches ? Math.max(SHEET_SMALL, Math.round(Math.min(preferredSheet(), window.innerHeight * 0.6))) : Math.max(200, Math.round(promptTop - 8 - window.innerHeight / 2));
    view.quickHalf = !desktopQuery.matches;
    view.showQuick = true;
    view.quickHidden = false;
    if (!desktopQuery.matches) document.activeElement?.blur();
    render();
    scrollChat();
    calloutQuick();
    return;
  } else if (action === 'fill-name') {
    // The lift's name goes in the box with a space after it, so you just keep writing ("… 30 3x10").
    view.draft = `${target.dataset.name} `;
    view.focusDraft = true;
    render();
    const draft = document.getElementById('draft');
    draft?.focus();
    draft?.setSelectionRange(draft.value.length, draft.value.length);
    return;
  } else if (action === 'pick' || action === 'create') {
    const name = action === 'create' ? titleCase(target.dataset.name) : target.dataset.name;
    const day = view.editContext?.date || view.composerDate || todayIso();
    lastSwipe = Date.now(); // a double tap must not fall through to the day underneath once the panel closes
    // Added a moment ago in this same panel: a second tap takes it off again (Undo is on the toast either way).
    const key = `${day}|${name}`;
    const session = sessionFor(day);
    if (view.addedNow?.has(key) && session?.exercises.some((exercise) => exercise.name === name)) {
      buzz(8);
      changeWithUndo(`Took ${name} off ${dayLabel(day)}`, () => { session.exercises = session.exercises.filter((exercise) => exercise.name !== name); }, `Remove ${name}`);
      view.addedNow.delete(key);
      save();
      holdQuickPlace();
      render();
      return;
    }
    // Already on that day from before: nothing is added again, the page just goes to it.
    if (session?.exercises.some((exercise) => exercise.name === name)) {
      closeComposer();
      glowFor([{ date: day, name }]);
      revealDay([day]);
      render();
      return;
    }
    const last = usualStart(name, day);
    // Warm-ups by markWarmups: a big lift's easy sets at the start (under 80% of your strength), nothing else.
    changeWithUndo(`Added ${name} to ${dayLabel(day)}`, () => addEntries({ exercises: [{ name, sets: last && !(day === todayIso()) ? markWarmups(name, last.map((set) => ({ kg: set.kg, reps: set.reps })), day) : [{ kg: '', reps: '', ...(day === todayIso() ? { waits: true } : {}) }] }] }, day), `Add ${name}`);
    // You see it land (Marcus, 28 Nov): the panel steps aside, the lift sits in view on its day with the first weight
    // box ready to type in, and Undo waits next to its name instead of a banner over what you're doing.
    buzz(8);
    view.toast = null;
    clearTimeout(view.toastTimer);
    closeComposer();
    view.focusDraft = false;
    view.open.add(day);
    view.justAdded = { date: day, name, dates: [day], at: Date.now() };
    undoSoon();
    glowFor([{ date: day, name }]);
    save();
    render();
    focusAdded(day, name);
    return;
  } else if (action === 'added-undo') {
    view.justAdded = null;
    undoStep();
    // The lift goes away where you tapped; no banner to say so.
    view.toast = null;
    clearTimeout(view.toastTimer);
  } else if (action === 'pick-cardio') {
    const day = view.editContext?.date || view.composerDate || todayIso();
    changeWithUndo(`Added movement 30 min to ${dayLabel(day)}`, () => addEntries({ exercises: [], cardioMinutes: 30 }, day), 'Add cardio');
    buzz(8);
    holdQuickPlace();
  } else if (action === 'mic') {
    /* send turns into the mic in the same spot: a double tap on send never starts the mic (21 Dec) */
    if (!view.listening && Date.now() - sendTapAt < 700) return;
    return view.listening ? send() : startListening();
  } else if (action === 'stop-mic') {
    return stopMic();
  } else if (action === 'cancel-mic') {
    return stopRecording().then(() => {
      placeForget(); view.heardSoFar = ''; if (!view.draft.trim()) view.noteForce = null; /* where it would have gone goes with it */
      view.live = '';
      view.voiceBlob = null;
      render();
    });
  } else if (action === 'send') { sendTapAt = Date.now(); return send(); }
  else if (action === 'hide-banner') {
    view.bannerHidden = Number(target.dataset.at);
    return render();
  }
  else if (action === 'copy-invite') {
    navigator.clipboard.writeText(inviteLink(view.isAdmin ? view.shareName || '' : '')).then(() => {
      view.copiedInvite = true;
      render();
      setTimeout(() => {
        view.copiedInvite = false;
        render();
      }, 1600);
    });
    return;
  } else if (action === 'share-invite') {
    const link = 'mine' in target.dataset ? inviteBy() : inviteLink(view.isAdmin ? view.shareName || '' : '');
    if (navigator.share) navigator.share({ title: 'Exodia', text: 'Try Exodia, a training log you talk to.', url: link }).catch(() => {});
    else navigator.clipboard.writeText(link).then(() => {
      view.copiedInvite = true;
      render();
      setTimeout(() => {
        view.copiedInvite = false;
        render();
      }, 1600);
    });
    return;
  } else if (action === 'computer-copy' || action === 'computer-share') {
    const link = `${location.origin}/`;
    if (action === 'computer-share' && navigator.share) navigator.share({ title: 'Exodia', url: link }).catch(() => {});
    else navigator.clipboard.writeText(link).then(() => {
      view.copiedComputer = true;
      render();
      setTimeout(() => {
        view.copiedComputer = false;
        render();
      }, 1600);
    });
    return;
  } else if (action === 'copy-link') {
    navigator.clipboard.writeText(profileLink()).then(() => {
      view.copied = true;
      render();
      setTimeout(() => {
        view.copied = false;
        render();
      }, 1600);
    });
    return;
  } else if (action === 'join-link') {
    const key = (document.getElementById('join-link')?.value || '').match(/[a-f0-9]{32}/);
    if (!key) {
      view.linkNote = 'That link does not look right.';
    } else {
      view.linkNote = 'Joining…';
      render();
      return joinProfile(key[0]).then((joined) => {
        view.linkNote = joined ? 'Done. This device now shows the same lifts.' : 'Could not reach Exodia. Check your internet and try again.';
        render();
      });
    }
  } else if (action === 'export') {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `exodia-backup-${todayIso()}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
    return;
  }
  render();
  if (anchor) keepAnchor(anchor);
  if (dayGlide) glideDay(dayGlide);
  if (action === 'toggle-session' && view.open.has(date)) requestAnimationFrame(() => centreDay(date));
});


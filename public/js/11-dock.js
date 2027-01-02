'use strict';
// The box at the bottom: Quick add, the chat panel, slash commands, layout helpers.

// A lift already on that day shows a clay check instead of the plus, so you see what you've added while you keep
// tapping (Quick add stays open, like StrengthLog's add exercise).
// Quick add holds still while you tap lift after lift: the log above it grows with each one, so the panel scrolls by
// exactly that much after the redraw.
const holdQuickPlace = () => {
  const top = document.querySelector('.dock .sheet .quickAdd')?.getBoundingClientRect().top;
  if (top === undefined) return;
  requestAnimationFrame(() => {
    const quick = document.querySelector('.dock .sheet .quickAdd');
    const body = quick?.closest('.sheetBody');
    if (!body) return;
    body.scrollTop += quick.getBoundingClientRect().top - top;
    body.dataset.rest = String(body.scrollTop);
  });
};
const pickButton = (name, date) => {
  const last = lastSetsFor(name, date);
  const on = Boolean(sessionFor(date)?.exercises.some((exercise) => exercise.name === name));
  return `<button class="pick${on ? ' on' : ''}" data-action="pick" data-name="${esc(name)}" aria-pressed="${on}" aria-label="${on ? `${esc(name)} is ${onDay(date)}` : `Add ${esc(name)} to ${dayLabel(date)}`}"><span style="flex:1;min-width:0"><span class="pickName">${esc(name)}</span><span class="pickLast num">${last ? `Last ${last[0].kg} × ${last[0].reps} · ${setCount(last.length)}` : 'New'}</span></span><span class="plusDot" aria-hidden="true">${on ? ICONS.check : ICONS.plus}</span></button>`;
};
/* While the box catches up with one key the answer is the same all the way through: worked out once (syncDock). */
let dockPass = null;
const inPass = (key, compute) => { if (!dockPass) return compute(); if (!dockPass.has(key)) dockPass.set(key, compute()); return dockPass.get(key); };
const nameQuery = () => inPass('name', nameQueryNow);
const nameQueryNow = () => {
  const text = view.draft.trim();
  return text && !/\d/.test(text) && text.split(/\s+/).length <= 3 && !view.fixing && !view.editContext && (!notesOn() || !destination() && (view.noteForce === 'training' || liftGuessAny() || typedLift(text))) ? text : '';
};

const pendingChat = () => view.pending.map((pending) => `<div class="chatItem"><div class="bubbleIn">${esc(pending.text)}</div><div class="bubbleOut" role="status"><p>${writingLine(pending.progress || '')}</p>${pendingHint(pending, 'p')}</div></div>`).join('');

// + says "here": Quick add lights up softly, then settles. Import from a file is always marked in clay (styles/box.css).
const calloutQuick = () => requestAnimationFrame(() => {
  if (reducedMotion.matches) return;
  for (const element of [document.querySelector('.sheet .quickAdd')]) {
    if (!element) continue;
    element.classList.remove('callout');
    void element.offsetWidth;
    element.classList.add('callout');
    element.addEventListener('animationend', () => element.classList.remove('callout'), { once: true });
  }
});
/* Quick add in groups (Marcus, 28 Dec, picked from pictures): Yours is what you do, the others every lift of that kind, A to Z. A lift that
   fits none of them (a sit-up) stands in Yours. Changing group moves nothing: the panel and the list never get shorter by it (liftGroupGo). */
const LIFT_GROUPS = [['yours', 'Yours'], ['push', 'Push'], ['pull', 'Pull'], ['legs', 'Legs'], ['arms', 'Arms']];
const GROUP_OF = { chest: 'push', shoulders: 'push', upperBack: 'pull', rearDelts: 'pull', traps: 'pull', lowerBack: 'pull', quads: 'legs', glutes: 'legs', hamstrings: 'legs', adductors: 'legs', calves: 'legs', biceps: 'arms', triceps: 'arms', forearms: 'arms' };
const liftGroup = (name) => libraryEntry(name)?.piece || GROUP_OF[musclesFor(name)?.[1]?.[0]] || null;
const quickPicks = () => {
  const date = view.editContext?.date || view.composerDate || todayIso(), group = view.liftGroup;
  if (group) return everyLift().filter((name) => liftGroup(name) === group).map((name) => pickButton(name, date)).join('');
  return `<button class="pick importPick" data-action="pick-file"><span style="flex:1"><span class="pickName">Import a file</span><span class="pickLast">A StrengthLog or Strong export, notes, Excel or CSV</span></span><span class="plusDot" aria-hidden="true">${ICONS.clip}</span></button>${renderPicks()}${quickExtras()}`;
};
const quickAdd = () => `<div class="quickAdd"${view.liftGroup ? ` style="min-height:${view.liftRoom}px"` : ''}><div class="liftGroups" role="group" aria-label="Quick add">${LIFT_GROUPS.map(([id, label]) => `<button class="chip" data-action="lift-group" data-group="${id}" aria-pressed="${(view.liftGroup || 'yours') === id}"><span class="chipFace">${label}</span></button>`).join('')}</div><div class="picks">${quickPicks()}</div></div>`;
const liftGroupGo = (button) => {
  const quick = button.closest('.quickAdd'), sheet = button.closest('.sheet'), id = button.dataset.group;
  view.liftRoom = Math.max(view.liftGroup ? view.liftRoom : 0, quick.offsetHeight);
  view.liftGroup = id === 'yours' ? null : id;
  if (sheet && typeof view.sheetH !== 'number') { view.sheetH = sheet.offsetHeight; sheet.style.height = `${view.sheetH}px`; }
  quick.style.minHeight = `${view.liftRoom}px`;
  for (const chip of quick.querySelectorAll('.liftGroups .chip')) chip.setAttribute('aria-pressed', String(chip === button));
  quick.querySelector('.picks').innerHTML = quickPicks();
};

// On Admin and Feedback the panel above the box shows that page's own conversation, never training or exercises.
const typingBubble = () => `<div class="bubbleOut" role="status"><p>${writingLine()}</p></div>`;
const feedbackChat = () => `${(state.feedback || []).map((item) => `<div class="chatItem">${saidBubble(item, 'feedback', esc(item.said))}<div class="bubbleOut"><p>Sent to Marcus · ${item.kind === 'bug' ? 'Bug' : 'Idea'}: ${esc(item.title)}</p></div></div>`).join('')}${view.pending.filter((pending) => pending.feedback).map((pending) => `<div class="chatItem"><div class="bubbleIn">${esc(pending.text)}</div>${typingBubble()}</div>`).join('')}` || '<p class="empty">Say or type an idea or a bug.</p>';

// Quick add gets the whole panel when it shows; the log stays on the Log page.
// The open box shows your log with Quick add under it, also while you type (only a lift name switches to picks).
const quickShown = () => !view.renaming && !nameQuery() && !notesHere() && (view.showQuick || !view.quickHidden);

const sheetBody = () => (view.route === 'feedback' ? `<div class="chat">${feedbackChat()}</div>`
  : view.renaming
  ? renamePicks()
  : notesHere()
  ? notePanel()
  : nameQuery()
  ? `<div class="picks">${renderPicks()}</div>${restHtml(pickList(), (name) => fillButton(name, view.editContext?.date || view.composerDate || todayIso()))}`
  : quickShown()
  // Your log runs above Quick add in the same scroll: the panel opens on Quick add with the latest messages just above
  // it, and you scroll up for older ones (tap one for what you can do with it). A small line says the log is up there.
  ? `${(view.route !== 'admin' && ((state.log || []).length || view.pending.length)) ? `<div class="chat quickLog">${chatList((state.log || []).map((entry, index) => ({ entry, index })).slice(0, 60).reverse(), true)}${pendingChat()}</div><p class="logHint"><span class="logWords">${ICONS.up}Your log<span aria-hidden="true">·</span>more below<span class="logDown">${ICONS.up}</span></span></p>` : ''}${quickAdd()}`
  : `<div class="chat">${chatList((state.log || []).map((entry, index) => ({ entry, index })).reverse(), true)}${pendingChat()}</div>`);

// The panel above the box opens small (a peek), with a bar that bounces once or twice to say "pull me".
// Drag the bar: let go anywhere and it stays that tall; a quick flick up snaps to the usual size, a flick down closes.
const SHEET_PEEK = 30;
// Tapping the box opens the panel this tall: the latest messages, then Quick add's first rows.
let SHEET_SMALL = 300;
const sheetSmall = () => typeof view.sheetH === 'number' && view.sheetH > SHEET_PEEK + 4 && view.sheetH <= SHEET_SMALL + 4;
const sheetStyle = () => (view.route === 'admin' && quickShown() ? ` style="height:auto;max-height:min(${SHEET_SMALL}px,var(--sheet-room, 100vh))"` : typeof view.sheetH === 'number' ? ` style="height:${view.sheetH}px;max-height:var(--sheet-room, none)"` : '');
const sheetPeek = () => typeof view.sheetH === 'number' && view.sheetH <= SHEET_PEEK + 4;
const preferredSheet = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sheet-h')) || window.innerHeight * 0.6;
const setSheet = (height, animate = false) => {
  view.sheetH = height;
  const sheet = document.querySelector('.dock .sheet');
  if (!sheet) return;
  /* While you type a lift's name the panel is as tall as its matches, until you size it yourself: then it stays there
     (Marcus, 28 Dec: "Resizing here doesn't seem to work"). */
  const names = Boolean(nameQuery() || view.renaming);
  if (names && typeof height === 'number' && !view.nameSized) { view.nameSized = true; sheet.style.height = `${sheet.offsetHeight}px`; sheet.classList.add('sized'); void sheet.offsetHeight; }
  sheet.classList.toggle('peek', sheetPeek());
  sheet.classList.toggle('small', sheetSmall());
  const sizeBtn = sheet.querySelector('[data-action="sheet-size"]');
  if (sizeBtn) sizeBtn.outerHTML = sizeButton();
  const topBtn = sheet.querySelector('[data-action="sheet-top"]');
  if (topBtn) topBtn.outerHTML = topButton();
  sheet.style.transition = animate && !reducedMotion.matches ? 'height 0.28s cubic-bezier(0.2, 0.8, 0.2, 1)' : 'none';
  sheet.style.height = typeof height === 'number' ? `${height}px` : '';
  sheet.style.maxHeight = typeof height === 'number' ? 'var(--sheet-room, none)' : '';
  if (!sheetPeek() && !names) scrollChat(); /* the list of lifts stays where you scrolled it */
};
// Next to "Quick add": an arrow up makes the panel full size, an arrow down takes it back to the small size.
const sheetFull = () => typeof view.sheetH !== 'number' || view.sheetH > SHEET_SMALL + 4;
const sizeButton = () => `<button class="sizeBtn${sheetFull() ? ' full' : ''}" data-action="sheet-size" aria-label="${sheetFull() ? 'Make smaller' : 'Show more'}">${ICONS.chev}</button>`;
// Top right, inside the grabber's own row (no space of its own): one small arrow takes the panel all the way up, the
// same arrow brings it back (Marcus, 28 Nov: the Full log pill wasted the top).
const sheetAtTop = () => typeof view.sheetH === 'number' && view.sheetH >= window.innerHeight - 4;
const topButton = () => `<button class="sheetTop${sheetAtTop() ? ' up' : ''}" data-action="sheet-top" aria-label="${sheetAtTop() ? 'Make smaller' : 'Open all the way'}">${ICONS.chev}</button>`;
const renderSheet = () => `<div class="sheet${notesHere() ? ' noteMode' : ''}${quickShown() ? ' quickMode' : ''}${nameQuery() || view.renaming ? ' nameMode' : ''}${view.nameSized ? ' sized' : ''}${sheetPeek() ? ' peek' : ''}${sheetSmall() ? ' small' : ''}" role="group" aria-label="Chat"${sheetStyle()}>
  <button class="grabber" data-action="sheet-toggle" aria-label="${sheetPeek() ? 'Show more' : 'Show less'}"></button>
  ${topButton()}
  <div class="sheetBody scroll" data-mode="${nameQuery() ? `q:${esc(nameQuery())}` : notesHere() ? `n:${esc(view.draft)}` : quickShown() ? 'quick' : 'chat'}">${sheetBody()}</div>
</div>`;

/* The same line for what is not the panel (20-gestures.js). */
const grabLine = (what) => `<button class="grabber" data-action="sheet-toggle" data-grab="${what}" aria-label="Show more or less text"></button>`;

const openChat = () => {
  // The first time the panel opens: where the arrow that opens it all the way is.
  if (!view.composer) tipOnce('top', 'The arrow top right opens it all the way');
  if (!view.composer) view.trayEnter = true;
  // Every fresh open shows both again: the log and Quick add.
  if (!view.composer) view.quickHidden = false;
  if (!view.composer) SHEET_SMALL = 300; // shorter, so more of the page shows above (Marcus, 28 Nov)
  if (!view.composer) view.addedNow = new Set();
  if (!view.composer && view.nameSized) view.nameSized = false;
  if (!view.composer && view.liftGroup) view.liftGroup = null;
  view.composer = true;
  if (!view.composerDate) view.composerDate = todayIso();
};

// After sending, the conversation opens small right above the box: the note at once, then the reply sliding in,
// newest at the bottom; scroll up for older ones. A tap outside closes it as usual.
const showChat = () => {
  openChat();
  view.showQuick = false;
  view.quickHidden = true;
  if (typeof view.sheetH !== 'number' || view.sheetH <= SHEET_PEEK + 4) view.sheetH = SHEET_SMALL;
};
// The chat sits at the bottom of the panel (newest last). With Quick add, the latest messages sit in a short strip
// above it (newest showing, scroll it for older) and Quick add stays in full view under it.
// Where the panel rests when it opens: the chat at its newest message; with Quick add, the "Your log" line just under
// the middle, so the latest messages show above it and Quick add's first rows below.
// Quick add always keeps its heading and about two rows in view (150 px), however short the panel is; the log gets the rest.
// With Quick add: the first three picks (Import and your top two lifts) sit fully in view at the bottom, and the
// chat gets what's above them, never less than CHAT_PEEK; a panel too short for both grows (up to the room there is).
const CHAT_PEEK = 64;
// Layout positions (offsets), so it also holds when the phone is turned and the app is drawn rotated.
const offsetY = (element) => {
  let y = 0;
  for (let node = element; node; node = node.offsetParent) y += node.offsetTop;
  return y;
};
const inBody = (body, element, edge) => offsetY(element) - offsetY(body) + (edge === 'bottom' ? element.offsetHeight : 0);
const quickEnd = (body) => {
  const picks = body.querySelectorAll('.quickAdd .picks .pick');
  return picks.length ? inBody(body, picks[Math.min(2, picks.length - 1)], 'bottom') + 10 : 0;
};
const restingScroll = (body) => {
  // Renaming, and searching for a lift by name, open at the top of the list: the best match first, in view (Marcus,
  // 30 Nov: on Android the results opened scrolled to the bottom and the top result had to be scrolled up to).
  if (view.renaming || nameQuery() || notesHere()) return 0;
  const hint = body.querySelector('.logHint');
  // Quick add with no log yet opens at its top, so Import and the first lifts show.
  if (!hint) return body.querySelector('.quickAdd') ? 0 : body.scrollHeight;
  const end = quickEnd(body);
  if (!end) return Math.max(0, hint.offsetTop - body.offsetTop - Math.round(Math.max(body.clientHeight * 0.35, body.clientHeight - 150)));
  // Quick add gets the panel: only a peek of your log (its last line) sits above it; scroll up for the rest
  // (Marcus, 23 Nov: like StrengthLog's add exercise, the lifts are what you see).
  return Math.max(0, Math.min(body.scrollHeight - body.clientHeight, Math.round(inBody(body, hint, 'top') - CHAT_PEEK)));
};
const fitQuick = (body) => {
  const hint = body.querySelector('.logHint');
  const sheet = body.closest('.sheet');
  const end = quickEnd(body);
  if (!hint || !sheet || !end || !sheetSmall() || (view.quickHalf && view.showQuick)) return; // + on a phone stays at half the screen
  const short = end - (inBody(body, hint, 'top') - CHAT_PEEK) - body.clientHeight;
  if (short <= 2) return;
  const room = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sheet-room')) || window.innerHeight;
  const height = Math.round(Math.min(room, sheet.offsetHeight + short));
  if (height <= sheet.offsetHeight + 2) return;
  SHEET_SMALL = height;
  view.sheetH = height;
  sheet.style.height = `${height}px`;
};
const scrollChat = (again = true) => {
  const body = document.querySelector('.sheetBody');
  if (!body) return;
  fitQuick(body);
  body.scrollTop = restingScroll(body);
  body.dataset.rest = String(body.scrollTop);
  // The panel's content settles a moment after it opens (fonts, wrapping): settle again then, unless you've scrolled it.
  if (again) for (const wait of [350, 900]) setTimeout(() => {
    const now = document.querySelector('.dock .sheetBody');
    if (now && view.composer && now.dataset.rest && Math.abs(now.scrollTop - Number(now.dataset.rest)) < 4) scrollChat(false);
  }, wait);
};
// The iPhone keyboard shrinks the panel after it opened; settle it again unless you've scrolled it yourself.
const resettle = () => {
  const body = document.querySelector('.dock .sheetBody');
  if (body && view.composer && body.dataset.rest && Math.abs(body.scrollTop - Number(body.dataset.rest)) < 4) scrollChat();
};

const animateChat = (opening) => {
  const dock = document.querySelector('.dock');
  const sheet = dock?.querySelector('.sheet');
  if (!sheet || reducedMotion.matches) return Promise.resolve();
  const hidden = `inset(${sheet.offsetHeight + 8}px 0px 0px 0px round 20px 20px 0px 0px)`;
  const shown = 'inset(0px 0px 0px 0px round 20px 20px 0px 0px)';
  const timing = opening ? { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' } : { duration: 180, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' };
  document.querySelector('.chatScrim')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: timing.duration, direction: opening ? 'normal' : 'reverse', fill: 'forwards' });
  sheet.querySelector('.sheetBody').animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { ...timing, direction: opening ? 'normal' : 'reverse' });
  return dock.animate(opening ? [{ clipPath: hidden }, { clipPath: shown }] : [{ clipPath: shown }, { clipPath: hidden }], timing).finished.catch(() => null);
};

/* The note you are writing in, and what counts as one (17h-write.js). */
const WRITES = '.noteText[contenteditable], .bnText, .dayWords';
const writingIn = () => document.activeElement?.closest?.(WRITES) || null;
const promptButtons = () => {
  if (writingIn()) return writeEnds();
  if (view.listening) return `<div class="promptButtons"><button class="roundBtn stopBtn" data-action="stop-mic" aria-label="Stop listening">${ICONS.stop}</button><button class="roundBtn send" data-action="send" aria-label="Log it">${ICONS.up}</button></div>`;
  const hasText = view.draft.trim().length > 0 || Boolean(view.voiceBlob) || Boolean(view.files?.length || view.noteFiles?.length);
  return `<div class="promptButtons">${hasText
    ? `<button class="roundBtn soft" data-action="mic" aria-label="Speak">${ICONS.mic}</button><button class="roundBtn send" data-action="send" aria-label="Log it">${ICONS.up}</button>`
    : `${doorsHtml()}<button class="roundBtn send" data-action="mic" aria-label="Speak">${ICONS.mic}</button>`}</div>`;
};

const fileChips = () => (view.files || []).map((file, index) => `<div class="contextChip fileChip"><span class="contextKind">${ICONS.clip}</span><span class="contextLabel">${esc(file.name)}</span><button class="contextX" data-action="unfile" data-index="${index}" aria-label="Remove ${esc(file.name)}">${ICONS.close}</button></div>`).join('');
const contextChip = () => {
  const chips = fileChips() + (notesOn() ? noteFileChips() : '') + otherChip();
  return chips ? `<div class="promptChips">${chips}</div>` : '';
};
const otherChip = () => {
  const [kind, label, action, aria] = noteChip() ? noteChip() : view.renaming ? ['Renaming', `${view.renaming.name} · ${dayLabel(view.renaming.date)}`, 'clear-rename', 'Stop renaming']
    : view.replyTo ? ['Replying to', view.replyTo.title, 'clear-reply', 'Stop replying']
    : view.fixing ? ['Fixing', 'an earlier message', 'clear-edit', 'Stop fixing']
    : view.editContext ? ['Editing', `${view.editContext.label || view.editContext.names.join(', ') || 'Workout'} · ${dayLabel(view.editContext.date)}`, 'clear-edit', 'Stop editing']
    : view.composerDate && view.composerDate !== todayIso() ? ['Adding to', dayLabel(view.composerDate), 'clear-day', 'Add to today instead'] : [];
  return kind ? `<div class="contextChip"><span class="contextKind">${kind}</span><span class="contextLabel">${esc(label)}</span>${view.editContext && view.editContext.date === view.editDay && action === 'clear-edit' ? '' : `<button class="contextX" data-action="${action}" aria-label="${aria}">${ICONS.close}</button>`}</div>` : '';
};

// Admin and Feedback show everything on the page itself, so the box never opens a panel over them.
/* A first day's Home already is Quick add: the box doesn't open the same list on top of it. */
const quickOnPage = () => view.route === 'home' && !state.sessions.some((session) => session.exercises.length || session.cardio) && !view.pending.length && !(state.log || []).length && !view.draft.trim();
const showSheet = () => view.composer && !quickOnPage() && ((view.route !== 'admin' && view.route !== 'feedback') || Boolean(view.showQuick));

// /admin typed in any box turns clay (the box can't colour part of its own text, so a copy sits behind it) and is suggested while you type "/".
// Slash commands in the box turn red: /admin (Marcus only) sends the rest to Claude to build; /feedback (anyone)
// sends the rest as feedback to Marcus. Typing "/" or the start of one offers it.
const SLASHES = [['/admin', 'Send this to Exodia', true], ['/note', 'Add a note to a session', false], ['/search', 'Search your training and notes', false], ['/feedback', 'Send this as feedback', false], ['/help', 'How Exodia works', false]];
const slashes = () => { const all = earthOn() ? [...SLASHES.slice(0, 3), ['/earth', 'Daylight on any day, and where you have been', false], ...SLASHES.slice(3)] : SLASHES; return notesOn() ? all.flatMap((one) => (one[0] === '/note' ? [['/note', 'Save as a note (or N and space)', false], ['/lock', 'Save a locked note', false]] : [one])) : all; };
const slashCommand = () => slashes().find(([cmd, , admin]) => (!admin || view.isAdmin) && new RegExp(`^\\${cmd}(\\s|$)`, 'i').test(view.draft))?.[0] || '';
const slashOn = () => Boolean(slashCommand());
// One or two letters for the most logged lifts (Marcus, 29 Nov). "B120" sends as Bench Press 120; "L " at the start of
// a line completes in place to "Lat Pulldown " in clay, and one Backspace right after takes it back to "L".
// L is Lat Pulldown (Marcus, 30 Nov: logged on 86 days by 9 people since August; Lateral Raise on 12), LR Lateral Raise.
// Not AB or PB: a line starting "ab wheel" or "pb 140" would turn into a lift name (2 Dec).
const SHORTCUTS = { B: 'Bench Press', S: 'Squat', D: 'Deadlift', DB: 'Dumbbell Bench Press', IDB: 'Incline Dumbbell Press', DC: 'Dumbbell Curl', PBP: 'Pause Bench Press', ABD: 'Hip Abduction Machine', TB: 'T-Bar Row', CR: 'Calf Raise', MP: 'Machine Shoulder Press', SL: 'Seated Leg Curl', H: 'Hammer Curl', L: 'Lat Pulldown', LR: 'Lateral Raise', IB: 'Incline Bench Press', OHP: 'Overhead Press', C: 'Barbell Curl', P: 'Pull-Up', CU: 'Chin-Up', R: 'Barbell Row', LP: 'Lat Pulldown', LE: 'Leg Extension', LC: 'Seated Leg Curl', LG: 'Leg Press', F: 'Cable Fly', T: 'Triceps Pushdown', HT: 'Hip Thrust', RDL: 'Romanian Deadlift' };
// Two-letter shortcuts that start ordinary notes ("db row 30x10", "sl rdl", "cr 20") complete only when glued to a weight
// ("DB30 10"), never on a space (2 Dec).
const SHORTCUT_NO_SPACE = new Set(['DB', 'DC', 'TB', 'CR', 'MP', 'SL']);
const SHORTCUT_GLUED = new RegExp(`(^|[\\s;,])(${Object.keys(SHORTCUTS).sort((one, two) => two.length - one.length).join('|')})(\\d+(?:[.,]\\d+)?)(?=$|[\\s;,x])`, 'gim');
// "B120" alone is a single (like a pasted weight with no reps); "B120 5" or "B120x5" keeps its reps.
const expandShortcuts = (text) => /^\//.test(text) ? text : text.replace(SHORTCUT_GLUED, (whole, lead, short, number, offset, all) => {
  const name = SHORTCUTS[short.toUpperCase()];
  const rest = all.slice(offset + whole.length);
  /* "C2 row 20 min", "D1 squat 140x5": a small number with a word after is a name, not a load (2 Dec) */
  if (Number(String(number).replace(',', '.')) < 10 && /^\s+\p{L}/u.test(rest)) return whole;
  const lone = /^\s*($|[\n;,])/.test(rest) || /^\s+(?!(?:kg|kilos?|reps?|x|for|sets?|bw)\b)\p{L}/iu.test(rest);
  return `${lead}${name} ${number}${lone && !shownBodyweight(name) ? 'x1' : ''}`;
});
// Completed names stay clay while the text around them is what the completion left (view.autoDraft).
const autoMarks = () => (view.autoDraft === view.draft ? view.autoNames || [] : []).filter(({ at, name }) => view.draft.slice(at, at + name.length) === name && (at === 0 || view.draft[at - 1] === '\n') && /^($|[\s])/.test(view.draft.slice(at + name.length, at + name.length + 1)));
// Typing a lift's name in full (Marcus, 30 Nov: "if somebody doesn't know and starts typing lat pull down anyway"):
// from three letters at the start of a line, the most logged lift whose words start that way shows faded after what you
// typed, and as a chip over the box. A tap on it, or Tab, puts the name in (clay, like a shortcut) and you go on with
// the weight; it never sends or logs anything by itself. Your own most logged lift wins, then the library's order.
const liftUse = () => remember('liftUse', () => { const use = new Map(); for (const session of state.sessions) for (const exercise of session.exercises) use.set(exercise.name, (use.get(exercise.name) || 0) + 1); return use; });
const liftGuess = () => (destination() ? null : liftGuessAny()); /* a note, not a lift */
const liftGuessAny = () => {
  if (/^\//.test(view.draft) || view.route === 'admin' || view.route === 'feedback' || view.listening) return null;
  const box = document.getElementById('draft');
  if (box && document.activeElement === box && box.selectionEnd !== view.draft.length) return null; /* only at the end of what you're writing */
  const at = view.draft.lastIndexOf('\n') + 1, typed = view.draft.slice(at);
  if (!/^[a-z][a-z -]{2,}$/i.test(typed) || / {2}$/.test(typed)) return null;
  const words = typed.toLowerCase().trim().split(/[\s-]+/);
  const fits = (text) => { const parts = text.toLowerCase().split(/[\s-]+/); return words.every((word, index) => parts[index]?.startsWith(word)); };
  if (autoMarks().some((mark) => mark.at === at)) return null;
  const use = liftUse();
  const names = [...new Set([...LIBRARY.map((entry) => entry.name), ...use.keys()])];
  const hits = names.filter((name) => name.toLowerCase() !== typed.trim().toLowerCase() && (fits(name) || (libraryEntry(name)?.aliases || []).some(fits)));
  hits.sort((one, two) => (use.get(two) || 0) - (use.get(one) || 0));
  return hits[0] ? { at, typed, name: hits[0] } : null;
};
/* Short cardio that won't count on the recovery body offers "intense" faded after it (Marcus, 7 Dec: "bike 10 min" → Tab
   or tap → "bike 10 min intense", which turns the legs red). Long or always-hard cardio (a run, football) needs no offer. */
const cardioGuess = () => {
  if (destination()) return null;
  if (/^\//.test(view.draft) || view.route === 'admin' || view.route === 'feedback' || view.listening) return null;
  const box = document.getElementById('draft');
  if (box && document.activeElement === box && box.selectionEnd !== view.draft.length) return null;
  const at = view.draft.lastIndexOf('\n') + 1, typed = view.draft.slice(at);
  if (!/\d\s*[a-zåäö]+ ?$|[a-zåäö] ?$/i.test(typed) || / {2}$/.test(typed) || CARDIO_HARD.test(typed.toLowerCase()) || CARDIO_EASY.test(typed.toLowerCase())) return null;
  const said = parseCardio(typed.toLowerCase().trim());
  if (!said?.cardioName || !CARDIO_RULES.some(([pattern]) => pattern.test(said.cardioName.toLowerCase())) || cardioIntense({ name: said.cardioName, minutes: said.cardio })) return null;
  return { add: / $/.test(typed) ? 'intense' : ' intense' };
};
/* Shortcuts show before they're taken (Marcus, 21 Dec: "users don't see that b space is bench"): a line that is just a
   shortcut ("b", "ohp") shows the lift's name faded with a space key after it, like the box's examples do. */
const shortGuess = () => {
  if (view.noteForce || view.noteAdd || view.meeting) return null;
  if (/^\//.test(view.draft) || view.route === 'admin' || view.route === 'feedback' || view.listening) return null;
  const box = document.getElementById('draft');
  if (box && document.activeElement === box && box.selectionEnd !== view.draft.length) return null;
  const at = view.draft.lastIndexOf('\n') + 1, typed = view.draft.slice(at);
  const key = typed.toUpperCase();
  if (!/^[a-z]{1,3}$/i.test(typed) || !SHORTCUTS[key] || SHORTCUT_NO_SPACE.has(key)) return null;
  if (view.autoDeclined && view.autoDeclined.at === at && view.autoDeclined.short.toUpperCase() === key) return null;
  return { at, typed, name: SHORTCUTS[key] };
};
/* A lift's name and a space ("Bench Press "): last time's numbers show faded, tap (Tab) and send (Marcus, 21 Dec: "more
   auto-complete so stuff lands faster"). Today's last set first, else last time's heaviest. */
const numberGuess = () => {
  if (/^\//.test(view.draft) || view.route === 'admin' || view.route === 'feedback' || view.listening) return null;
  const box = document.getElementById('draft');
  if (box && document.activeElement === box && box.selectionEnd !== view.draft.length) return null;
  const at = view.draft.lastIndexOf('\n') + 1, typed = view.draft.slice(at);
  if (!/^\S.*\S $/.test(typed)) return null;
  const name = findExerciseName(typed.trim());
  if (!name || name.toLowerCase() !== typed.trim().toLowerCase() && !autoMarks().some((mark) => mark.at === at)) return null;
  const today = (sessionFor(view.editContext?.date || view.composerDate || todayIso())?.exercises || []).filter((exercise) => exercise.name === name).flatMap(validSets).filter((set) => !isHold(set));
  const before = (lastSetsFor(name) || []).filter((set) => !isHold(set) && !set.warmup);
  const set = today.at(-1) || before.reduce((top, one) => (!top || Number(one.kg) > Number(top.kg) ? one : top), null);
  if (!set || !(Number(set.reps) > 0)) return null;
  /* a plus says it's added weight: "Pull-Up 5x8" would read as 5 sets */
  const kg = Number(set.kg) > 0 ? `${isBodyweightLift(name) ? '+' : ''}${set.kg}` : isBodyweightLift(name) ? 'bw' : '';
  if (!kg) return null;
  return { add: `${kg}x${set.reps}` };
};
const keyHint = () => (matchMedia('(hover: none)').matches ? 'tap' : 'tab');
const liftGhost = () => { const slash = /^\/[a-z]+$/i.test(view.draft) ? slashOffer()[0]?.[0] : ''; if (slash && slash !== view.draft.toLowerCase()) return slash.slice(view.draft.length); /* "/he" shows "lp" faded, like a lift */ const hard = cardioGuess(); if (hard) return hard.add; const short = shortGuess(); if (short) return short.name.toLowerCase().startsWith(short.typed.toLowerCase()) ? short.name.slice(short.typed.length) : ` → ${short.name}`; const numbers = numberGuess(); if (numbers) return numbers.add; const guess = liftGuess(); if (!guess) return ''; const rest = guess.name.toLowerCase().startsWith(guess.typed.toLowerCase()) ? guess.name.slice(guess.typed.length) : ` → ${guess.name}`; return rest; };
const takeGuess = () => {
  const box = document.getElementById('draft');
  const shortcut = shortGuess();
  if (shortcut) {
    const marks = autoMarks();
    view.draft = `${view.draft.slice(0, shortcut.at)}${shortcut.name} `;
    view.autoNames = [...marks, { at: shortcut.at, name: shortcut.name }];
    view.autoDraft = view.draft;
    if (box) { box.value = view.draft; fitDraft(box); box.focus(); box.setSelectionRange(view.draft.length, view.draft.length); }
    paintSlash();
    return true;
  }
  const numbers = numberGuess();
  if (numbers) {
    const marks = autoMarks();
    view.draft = `${view.draft}${numbers.add}`;
    view.autoNames = marks;
    view.autoDraft = view.draft;
    if (box) { box.value = view.draft; fitDraft(box); box.focus(); box.setSelectionRange(view.draft.length, view.draft.length); }
    paintSlash();
    return true;
  }
  const hard = cardioGuess();
  if (hard) {
    view.draft = `${view.draft}${hard.add} `;
    if (box) { box.value = view.draft; fitDraft(box); box.focus(); box.setSelectionRange(view.draft.length, view.draft.length); }
    paintSlash();
    return true;
  }
  const guess = liftGuess();
  if (!guess) return false;
  const marks = autoMarks();
  view.draft = `${view.draft.slice(0, guess.at)}${guess.name} `;
  view.autoNames = [...marks, { at: guess.at, name: guess.name }];
  view.autoDraft = view.draft;
  if (box) { box.value = view.draft; fitDraft(box); box.focus(); box.setSelectionRange(view.draft.length, view.draft.length); }
  paintSlash();
  return true;
};
const mirrorOn = () => Boolean(noteMirror()) || slashOn() || autoMarks().length > 0 || Boolean(liftGhost());
// "/" lists every command; "/h" narrows it; the bare word ("help", "feedback") offers its command too, Tab takes it.
const slashOffer = () => {
  const typed = view.draft.trim().toLowerCase();
  const allowed = slashes().filter(([cmd, , admin]) => !admin || view.isAdmin);
  if (/^\/[a-z]*$/.test(view.draft.toLowerCase())) return allowed.filter(([cmd]) => cmd.startsWith(view.draft.toLowerCase()));
  return /^[a-z]{4,}$/.test(typed) && !view.noteForce ? allowed.filter(([cmd]) => cmd.slice(1).startsWith(typed)) : [];
};
// Exodia 2.0: a tap on the name looks for a newer version (updateFromPill in 12-shell) and the box writes what it is where its
// examples are typed. The box never grows for it, and 1.0 is nowhere any more (Marcus, 26 Dec: "I don't no longer want bottom front
// box to expand when clicking Exodia 2.0"; the card from 29 Nov is gone). No arrow on the pill, like Claude's (Marcus, 30 Nov).
// The numbers are measured (29 Nov): 81 of 159 real training notes (50.9%) are read on the phone, about 0.007 ms each on
// a computer; the AI took a median 9.4 s on six live notes (1.3 to 10.9 s).
const MODEL_LINES = [{ lead: '100,000× faster', rest: ' than 1.0' }, 'Half your notes log at once,', 'on your phone; the AI reads the rest'];
/* Its first line is the version with its day and time, whole. A tap while it writes lets it write on. */
const modelSays = () => {
  verShow();
  if (typewriter.own) return;
  const version = versionText();
  typewriter.own = version ? [version, ...MODEL_LINES] : MODEL_LINES;
  Object.assign(typewriter, { index: 0, length: 0, fading: false, text: '', html: '', back: typewriter.index });
  tickTypewriter();
};
// Sit-ups typed without an angle (Marcus, 30 Nov): 45° and Vertical (90°) as one-tap picks over the box. Nothing picked
// logs normal sit-ups, so the fast way stays fast.
const SIT_UP_WORDS = /\bsit[ -]?ups?\b|\bsitups?\b/i;
const sitUpOffer = () => (!/^\//.test(view.draft) && SIT_UP_WORDS.test(view.draft) && !/\b45\b|45°|vertical|\b90\b|decline|hanging|ghd|inverted|roman chair|weighted/i.test(view.draft) && view.route !== 'admin' && view.route !== 'feedback');
const slashSuggest = () => slashOffer().length > 0 || sitUpOffer() || Boolean(noteOffers()) || Boolean(findOver());
/* The lift guess is no chip over the box any more: the rest of the name glows clay in the box itself, tap it to take it
   (Marcus, 5 Dec). Tab still takes it on a keyboard. */
const slashListHtml = () => findOver() + noteOffers() + (sitUpOffer() ? '<div class="sitUpPicks"><span>Sit-ups</span><button class="chip" data-action="sit-up-angle" data-angle="45°"><span class="chipFace">45°</span></button><button class="chip" data-action="sit-up-angle" data-angle="vertical (90°)"><span class="chipFace">Vertical (90°)</span></button></div>' : '') + (slashOffer().length ? `<div class="sitUpPicks liftPick slashPicks">${slashOffer().map(([cmd, what]) => `<button class="chip slashSuggest" data-action="slash-admin" data-cmd="${cmd}" aria-label="${cmd}: ${what}"><span class="chipFace">${cmd}</span></button>`).join('')}<span>${slashOffer().length === 1 ? esc(slashOffer()[0][1]) : 'tap one'}</span></div>` : '');
const slashHtml = () => {
  const noted = noteMirror();
  if (noted) return noted;
  const cmd = slashCommand();
  if (cmd) return `<span class="slashCmd">${esc(view.draft.slice(0, cmd.length))}</span>${esc(view.draft.slice(cmd.length))}\u200b`;
  const marks = autoMarks().sort((one, two) => one.at - two.at);
  const ghost = liftGhost() ? `<span class="liftGhost">${esc(liftGhost())}</span>${shortGuess() ? '<span class="shortKey">space</span>' : numberGuess() || liftGuess() ? `<span class="shortKey">${keyHint()}</span>` : ''}` : '';
  if (!marks.length) return ghost ? `${esc(view.draft)}${ghost}\u200b` : '';
  let html = '';
  let from = 0;
  for (const { at, name } of marks) {
    html += `${esc(view.draft.slice(from, at))}<span class="slashCmd">${esc(name)}</span>`;
    from = at + name.length;
  }
  return `${html}${esc(view.draft.slice(from))}${ghost}\u200b`;
};
const paintSlash = () => {
  const prompt = document.querySelector('.prompt');
  if (!prompt) return;
  prompt.classList.toggle('slashOn', mirrorOn());
  const mirror = prompt.querySelector('.promptMirror');
  if (mirror) {
    mirror.innerHTML = slashHtml();
    /* the rest of a word never makes the box taller: no room, no offer */
    const text = document.getElementById('draft');
    if (destination() && text && mirror.scrollHeight > text.offsetHeight + 2) mirror.querySelectorAll('.shortKey, .liftGhost').forEach((part) => { if (mirror.scrollHeight > text.offsetHeight + 2) part.remove(); });
    mirror.scrollTop = document.getElementById('draft')?.scrollTop || 0;
  }
  const list = document.querySelector('.slashList');
  if (list) {
    const html = slashListHtml();
    if (list.innerHTML !== html) list.innerHTML = html;
    list.hidden = !html;
  }
};
// Over the Admin box: how your latest request is going (sending, failed with Try again, building, live) for 10
// minutes, so a request never seems to vanish; otherwise what the box does.
const adminDockLine = () => {
  const run = (state.claudeRuns || [])[0];
  if (run?.status === 'sending') return writingLine('Sending to Exodia builder');
  if (buildingNow()) return writingLine('Exodia is building');
  if (run && Date.now() - (run.doneAt || run.at) < 10 * 60000) return runStatus(run);
  return 'Exodia builds whatever you write or say here';
};
/* When the version you run was put out, in Stockholm time, is what stands beside the pill and what a tap on it says; the number isn't always
   needed (Marcus, 28 Dec: "I need to see the damn time that update was ... you don't have to show me v912 always"). Today: the time. Else the day with it. */
const shippedAt = () => remember(`shippedAt|${view.appBuilt || ''}|${todayIso()}`, () => { const built = view.appBuilt || ''; return !/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(built) ? [] : [...(built.slice(0, 10) === todayIso() ? [] : [new Date(`${built.slice(0, 10)}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })]), built.slice(11, 16)]; }); /* worked out once, not in every redraw */
/* Its room is there from the first frame, so nothing shifts when the time is known. It lights up for a few seconds as you come in (verShow in 12-shell). */
const modelVer = () => (!(view.appVersion || installedVersion()) ? '' : `<span class="modelVer num" aria-hidden="true">${shippedAt().map((line) => `<span>${line}</span>`).join('')}</span>`);
/* The one word in the pill: what a tap on it is doing (updateSay in 12-shell), else Update when a newer one is ready. */
const pillWord = () => view.updateSays || (view.updateReady ? 'Update' : '');
/* Done looking, it says the time too, and the pill grows to the right over what stands beside it, as far as there is room; no button moves. */
const pillSays = () => {
  const word = pillWord(), when = shippedAt();
  if (!/^(Newest|Updated)$/.test(word) || !when.length) return [word];
  const time = when.join(' '), version = view.appVersion || installedVersion();
  return [`${word} · ${time} · v${version} · What's new`, `${word} · ${time} · What's new`, `${word} · ${time} · v${version}`, `${word} · ${time}`, ...(when.length > 1 ? [time] : [`${word} ${time}`]), when.at(-1)];
};
/* Wide, with the time in it, a tap on it opens the latest changes, the orange card (Marcus, 28 Dec: "when it's expanded, click to see the latest
   changes with the orange thing again"): an arrow up says so, with the words where there is room. A tap that comes as the word does is still one to look. */
const pillOpens = () => /^(Newest|Updated)$/.test(view.updateSays || '') && Boolean(view.appVersion);
const PILL_ARROW = 15;
const pillFit = () => {
  const arrow = pillOpens() ? PILL_ARROW : 0, says = pillSays(), pill = says.length > 1 && document.querySelector('.dock .modelTag[data-action="model-info"]'), end = pill && document.querySelector('.dock .promptButtons');
  if (!end) return { says: says.at(-1), wide: 0 };
  const probe = document.createElement('button'); probe.className = 'modelTag pillProbe'; pill.parentElement.appendChild(probe);
  const room = end.getBoundingClientRect().left - pill.getBoundingClientRect().left - 6, own = view.pillOwn = pill.dataset.wide ? view.pillOwn : pill.offsetWidth;
  let found = { says: says.at(-1), wide: 0 };
  if (arrow) probe.style.padding = '0 12px';
  for (const one of says) { probe.textContent = one; const wide = Math.ceil(probe.getBoundingClientRect().width) + arrow; if (wide <= Math.max(room, one === says.at(-1) ? own : 0)) { found = { says: one, wide: wide > own ? wide : 0, arrow: arrow && Math.round((Math.max(wide, own) - wide) / 2) + 12 }; break; } }
  probe.remove(); return found;
};
const pillLabel = () => (view.updateSays ? `Exodia 2.0, ${(view.pillFit?.says || view.updateSays).replace(" · What's new", '')}${view.pillFit?.arrow ? ', see what\'s new' : ''}` : 'Exodia 2.0, update now');
const modelButton = () => { const fit = view.updateSays && view.pillFit, says = fit?.says || pillWord(); return `<button class="modelTag${pillWord() ? ' ready' : ''}" data-action="model-info"${pillWord() ? ` data-word="${pillWord()}" data-says="${says}" aria-label="${pillLabel()}"` : ''}${fit?.arrow ? ' data-opens' : ''}${fit?.wide ? ` data-wide="${fit.wide}"` : ''}${fit?.wide || fit?.arrow ? ` style="${fit.wide ? `width:${fit.wide}px;margin-right:${view.pillOwn - fit.wide}px;` : ''}${fit.arrow ? `--arrow:${fit.arrow}px` : ''}"` : ''}>Exodia <span class="modelVersion">2.0</span></button>${modelVer()}`; };
const renderDock = () => `<div class="dock${showSheet() ? ' open' : ''}${writingIn() ? ' noteWriting' : ''}">${showSheet() ? renderSheet() : ''}
  ${anatomyPill()}
  ${view.outlierAsk?.length && !view.importConfirm ? `<div class="confirm" role="alertdialog" aria-label="Check a set"><p>${esc(outlierText())}</p><div class="confirmRow"><button class="textBtn" data-action="outlier-no">Leave out</button><button class="confirmYes" data-action="outlier-yes">Add it</button></div></div>` : ''}
  ${view.importConfirm ? `<div class="confirm" role="alertdialog" aria-label="Confirm import"><p>${esc(importConfirmText())}</p>${view.importConfirm.unclear ? `<p class="confirmNote">${esc(view.importConfirm.unclear)}</p>` : ''}<div class="confirmRow"><button class="textBtn" data-action="import-no">Cancel</button><button class="confirmYes" data-action="import-yes">Add it</button></div></div>` : ''}
  ${view.variantAsk?.length && !view.confirm && !view.importConfirm ? `<div class="confirm" role="alertdialog" aria-label="Variant"><p>You said <b>${esc(view.variantAsk[0].variant)}</b>. Add it as its own variant, or log it as ${esc(view.variantAsk[0].name)}?</p><div class="confirmRow pair"><button class="confirmNo" data-action="variant-no">Log as ${esc(view.variantAsk[0].name)}</button><button class="confirmYes" data-action="variant-yes">Add variant</button></div></div>` : ''}
  ${kgAskNow() && !view.confirm && !view.importConfirm && !view.variantAsk?.length ? `<div class="confirm" role="alertdialog" aria-label="Check the weight"><p><b>${esc(view.kgAsk.name)} ${view.kgAsk.kg} kg × ${esc(view.kgAsk.reps)}</b>, is that right?${view.kgAsk.best ? ` Your heaviest is ${view.kgAsk.best} kg.` : ''}</p><div class="confirmRow pair"><button class="confirmNo" data-action="kg-right">Yes, ${view.kgAsk.kg} kg</button><button class="confirmYes" data-action="kg-fix">${view.kgAsk.fix ? `Make it ${view.kgAsk.fix} kg` : 'Change it'}</button></div></div>` : ''}
  ${view.askGuess && askedOpen() && !view.confirm ? `<div class="confirm askGuess" role="alertdialog" aria-label="Did you mean"><p>Did you mean <b>${esc(view.askGuess)}</b>?</p><div class="confirmRow"><button class="textBtn" data-action="guess-no">No, I'll fill it in</button><button class="confirmYes" data-action="guess-yes">Yes, log it</button></div></div>` : ''}
  ${view.confirm ? `<div class="confirm" role="alertdialog" aria-label="Confirm removal"><p>Remove ${esc(view.confirm.text)}?</p><div class="confirmRow"><button class="textBtn" data-action="confirm-no">Cancel</button><button class="confirmYes" data-action="confirm-yes">Yes, remove</button></div></div>` : ''}
  ${view.status && !(askedOpen() && view.status === view.asked.question) ? `<p class="dockStatus" role="status">${esc(view.status)}</p>` : ''}${view.route === 'admin' && view.isAdmin ? `<p class="dockStatus" role="status">${adminDockLine()}</p>` : ''}
  <div class="slashList"${slashSuggest() ? '' : ' hidden'}>${slashListHtml()}</div>
  <div class="prompt${view.promptFlash && Date.now() - view.promptFlash < 2600 ? ' flash' : ''}${mirrorOn() ? ' slashOn' : ''}${view.draft.trim() ? ' hasText' : ''}${view.listening ? ' listening' : ''}${contextChip() ? ' hasChip' : ''}" style="--flashAt:-${view.promptFlash ? Math.min(2600, Date.now() - view.promptFlash) : 0}ms">
    ${contextChip()}
    <label for="draft" class="sr">Type or say what you did</label>
    <div class="promptMirror" aria-hidden="true">${slashHtml()}</div>
    ${grabLine('box')}
    <textarea id="draft" class="promptInput" rows="1" enterkeyhint="send" autocomplete="off" autocorrect="off" spellcheck="false" placeholder=" ">${esc(view.draft)}</textarea>
    ${writeNow()}${view.listening
      ? `<span class="hint live" aria-hidden="true"><span class="liveText">${esc(liveLine())}</span></span>`
      : view.voiceBlob && !view.draft.trim() ? '<span class="hint live" aria-hidden="true"><span class="liveText">Voice note ready · tap ↑ to log it</span></span>'
      : view.files?.length && !view.draft.trim() ? '<span class="hint live" aria-hidden="true"><span class="liveText">Add a note (like when it started) or tap ↑</span></span>'
      : noteHint() ? `<span class="hint noteHint" aria-hidden="true">${noteHint()}</span>`
      : askedOpen() && !view.draft.trim() ? `<span class="hint live" aria-hidden="true"><span class="liveText">${esc(view.asked.question)}</span></span>` // the question sits in the box, not on a line of its own above it
      : `<span class="hint${typewriter.fading ? ' fading' : ''}${typewriter.own ? ' says' : ''}" aria-hidden="true">${typewriter.html || hintHtml(typewriter.text)}</span>`}
    <div class="promptBar">${view.listening ? `<button class="roundBtn soft" data-action="cancel-mic" aria-label="Discard what you said">${ICONS.close}</button>${notesOn() ? `<span class="destSlot">${destHtml()}</span>` : ''}<span class="wave lv${view.speaking ? ' speaking' : ''}" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>` : `${state.sessions.length ? '<button class="roundBtn soft plusBtn" data-action="open-quick" aria-label="Quick add">' + ICONS.plus + '</button>' : `<button class="roundBtn soft plusBtn" data-action="pick-file" aria-label="Add a file with your training">${ICONS.clip}</button>`}<span class="destSlot">${destHtml()}</span>${wakeOn() && !view.listening ? '<span class="wave lv wakeWave" aria-hidden="true" title="Hey Exodia is listening"><i></i><i></i><i></i><i></i><i></i></span>' : ''}`}${promptButtons()}</div>
  </div>${menuBar()}
</div>`;

const fitDraft = (draft) => {
  // Empty: its natural one-line height, no measuring (measuring forces the whole page to lay out before it's drawn).
  if (!draft.value) { draft.style.height = ''; draft.classList.remove('overflowing'); return; }
  draft.style.height = 'auto';
  draft.style.height = `${draft.scrollHeight}px`;
  // Taller than the box allows: the text scrolls inside, with a soft fade at the edge instead of a hard cut.
  const whole = draft.scrollHeight, cut = whole > draft.clientHeight + 2;
  draft.classList.toggle('overflowing', cut);
  /* the line to drag stands there only while there is more text than the box usually shows */
  draft.closest('.prompt')?.classList.toggle('canGrab', cut || whole > 138);
};

const syncDock = () => { dockPass = new Map(); try { syncDockNow(); } finally { dockPass = null; } };
const syncDockNow = () => {
  const dock = document.querySelector('.dock');
  const prompt = dock?.querySelector('.prompt');
  if (!prompt) return;
  prompt.classList.toggle('hasText', view.draft.trim().length > 0);
  const buttons = prompt.querySelector('.promptButtons'); // the first screen's box has none
  const dest = prompt.querySelector('.destSlot');
  if (dest) { const html = destHtml(); if (dest.dataset.html !== html) { dest.innerHTML = html; dest.dataset.html = html; placeDrawn(); } }
  if (buttons) { const html = promptButtons(); if (buttons.shownHtml !== html) { buttons.outerHTML = html; prompt.querySelector('.promptButtons').shownHtml = html; } }
  const sheet = dock.querySelector('.sheet');
  if (showSheet() && (!sheet || sheet.classList.contains('leaving'))) {
    sheet?.remove();
    document.querySelector('.chatScrim')?.remove();
    dock.getAnimations().forEach((animation) => animation.cancel());
    dock.classList.add('open');
    dock.insertAdjacentHTML('afterbegin', renderSheet());
    dock.insertAdjacentHTML('beforebegin', '<div class="chatScrim"></div>');
    tuckCards();
    scrollChat();
    animateChat(true);
  } else if (showSheet()) {
    sheet.classList.toggle('quickMode', quickShown());
    sheet.classList.toggle('nameMode', Boolean(nameQuery() || view.renaming));
    const body = sheet.querySelector('.sheetBody');
    sheet.classList.toggle('noteMode', Boolean(notesHere()));
    const mode = nameQuery() ? `q:${nameQuery()}` : notesHere() ? `n:${view.draft}` : quickShown() ? 'quick' : 'chat';
    if (body.dataset.mode !== mode) {
      if (mode.startsWith('q:') && sheetPeek()) setSheet(null);
      body.dataset.mode = mode;
      body.innerHTML = sheetBody();
      scrollChat();
    }
  } else if (sheet && !sheet.classList.contains('leaving')) {
    sheet.classList.add('leaving');
    animateChat(false).then(() => {
      if (showSheet() || !sheet.isConnected) return;
      sheet.remove();
      document.querySelector('.chatScrim')?.remove();
      dock.classList.remove('open');
      dock.getAnimations().forEach((animation) => animation.cancel());
      tuckCards();
    });
  }
  tuckCards();
};

// About one in four is a command, its /word typed in clay like a command you type yourself; never the first.
// Shortcut demos (Marcus, 29 Nov): the box types "b", the b glows clay, a space fills in "Bench Press", then the set.
const shortDemo = (short, rest) => ({ short, name: SHORTCUTS[short.toUpperCase()], rest });
const exampleWhy = (why, go, say) => `<span class="hintWhy" data-action="note-example" data-go="${go}" data-say="${esc(say)}">${why}${ICONS.chevRight}</span>`;
const demoFrames = ({ short, name, rest, keys, say, why, go, lead }) => lead ? [...`${lead}${rest}`].map((letter, at) => ({ html: `<span class="slashCmd">${esc(lead.slice(0, at + 1))}</span>${esc(rest.slice(0, Math.max(0, at + 1 - lead.length)))}`, delay: at + 1 === lead.length + rest.length ? 3400 : 70 + Math.random() * 60 })) : say ? [
  ...[...say].map((letter, at) => ({ html: esc(say.slice(0, at + 1)), delay: at + 1 === say.length ? 500 : 70 + Math.random() * 60 })),
  { html: `${esc(say)}${exampleWhy(why, go, say)}`, delay: 6000 }
] : keys ? [
  { html: `<span class="shortGlow">${keys}</span>`, delay: 700 }, { html: `<span class="shortGlow">${keys}</span><span class="shortKey">space</span>`, delay: 900 },
  { html: `<span class="slashCmd">${keys === 'n' ? 'Note' : 'Locked note'}</span>`, delay: 700 },
  ...[...rest].map((letter, at) => ({ html: `<span class="slashCmd">${keys === 'n' ? 'Note' : 'Locked note'}</span> ${esc(rest.slice(0, at + 1))}`, delay: at + 1 === rest.length ? 500 : 70 + Math.random() * 60 })),
  { html: `<span class="slashCmd">${keys === 'n' ? 'Note' : 'Locked note'}</span> ${esc(rest)}${exampleWhy(why, go, rest)}`, delay: 6000 }
] : [
  ...[...short].map((letter, at) => ({ html: `<span class="shortGlow">${esc(short.slice(0, at + 1))}</span>`, delay: at + 1 === short.length ? 900 : 180 })),
  /* the space key itself, so people see what fills the name in (Marcus, 8 Dec) */
  { html: `<span class="shortGlow">${esc(short)}</span><span class="shortKey">space</span>`, delay: 900 },
  { html: `<span class="slashCmd">${esc(name[0])}</span><span class="slashCmd shortFill">${esc(name.slice(1))}</span>`, delay: 700 },
  ...[...rest].map((letter, at) => ({ html: `<span class="slashCmd">${esc(name)}</span>${esc(rest.slice(0, at + 1))}`, delay: at + 1 === rest.length ? 3400 : 70 + Math.random() * 60 })),
];
const noteDemo = (keys, rest, why, go) => ({ keys, rest, why, go });
const exampleSize = (example) => typeof example === 'string' ? example.length : demoFrames(example).length;
const EXAMPLES = ['Bench 100 kg 3x5, then rows 60 kg 3x10', shortDemo('b', ' 120 5'), 'Squat 140 for 5, 5 and 5 at RPE 8', 'Deadlift 200 x 3 yesterday', '/note felt heavy today, try a wider grip next time', 'Pull-ups 3x8, dips 3x12', 'Paste notes from any app, even years of them', 'Incline dumbbell 32 kg 3x10 last Friday', 'Walked 40 min', '/search my heaviest deadlift', shortDemo('l', ' 60 10'), 'Plank 1 min 30', 'Dips bw+20 3x8', '/help for tips and exports', 'Bench 110 squat 150 deadlift 210', 'Ran 5 km in 24 min', shortDemo('ohp', ' 60 8'), 'Curls 15 kg 3x12, hammer curls after', 'Leg press 200 4x12', shortDemo('d', ' 180 3'), 'Bodyweight 84 kg', 'Type / to see every command'];
// The hint is a span over the box, so the /word in it can take the same clay look as .slashCmd.
const hintHtml = (text) => esc(text).replace(/(^|\s)(\/[a-z]*)/i, '$1<span class="slashCmd">$2</span>');
// After a few logged days people know what the box does, so the typing examples step aside for one quiet line.
const QUIET_HINT = 'Log training, paste notes, give feedback';
/* Everyone sees the whole range now and then (Marcus, 21 Dec: "show a big variation of examples"): the quiet line only
   every few examples, shortcuts typed out with their space key in between. */
const KNOWN_EXAMPLES = [QUIET_HINT, shortDemo('b', ' 120 5'), 'Bench 100 kg 3x5, then rows 60 kg 3x10', '/note their benches felt worse than Eleiko', 'Squat 140 for 5, 5 and 5 at RPE 8', shortDemo('s', ' 140 5'), QUIET_HINT, 'Deadlift 200 x 3 yesterday', 'Hammer curl 18x10 20x8', shortDemo('ohp', ' 60 8'), 'Type / to see every command', 'Yesterday bw 99', QUIET_HINT, shortDemo('l', ' 60 10'), 'Dips bw 12, 10, 8', 'Plank 1 min 30', 'Bench 110 squat 150 deadlift 210', shortDemo('rdl', ' 140 8'), QUIET_HINT, 'Ran 5 km in 24 min', 'Football 90 min', 'Bike 20 min intense', shortDemo('d', ' 180 3'), 'Leg press 200 4x12', QUIET_HINT, 'Pull-ups 3x8, dips 3x12', shortDemo('h', ' 18 10'), 'Incline dumbbell 32 kg 3x10 last Friday', 'Paste notes from any app, even years of them', '/search my heaviest deadlift', 'Dips bw+20 3x8'];
/* A note example says in a few quiet words what it does, and a tap on those words does it (Marcus, 22 Dec: "good food?"
   alone "doesn't say anything"). The question is one your own notes answer; with no notes yet there is none. */
const findExample = () => remember(`findExample|${notesStamp}|${view.unlocked}`, () => ['good food', ...seenNotes().flatMap((note) => note.tags.map((tag) => tag.name))].find((words) => words.length < 16 && matchNotes(words).length) || '');
const noteExamples = () => {
  const find = findExample();
  return [noteDemo('n', 'call mum', 'saves a note', 'write'), ...(find ? [{ say: `${find}?`, why: 'finds your note', go: 'find' }] : []), { say: 'Buy milk', why: 'saved in To do', go: 'write' }, noteDemo('n l', 'only me', 'stays hidden', 'lock'), { say: 'Good food, Odenplan', why: 'saved in Finds', go: 'write' }];
};
/* with notes on, a note example between the training ones */
const boxExamples = () => {
  if (!notesOn()) return KNOWN_EXAMPLES;
  const noteOnes = noteExamples();
  return KNOWN_EXAMPLES.flatMap((one, at) => (at % 3 === 0 ? [noteOnes[(at / 3) % noteOnes.length], one] : [one]));
};
const knowsTheBox = () => state.sessions.filter((session) => session.exercises?.length).length >= 5;
const typewriter = { text: '', html: '', index: 0, length: 0, fading: false, timer: 0, tips: [], own: null, back: 0 }; /* own: lines it writes once, then the examples go on where they were (modelSays) */
// A one-time tip takes the box's grey hint for a few seconds each line, then the examples carry on.
const showBoxTip = (lines) => {
  typewriter.tips = [...lines];
  clearTimeout(typewriter.timer);
  typewriter.timer = setTimeout(tickTypewriter, 300);
};
setTimeout(() => (window.requestIdleCallback || setTimeout)(preloadHands), 2000); // after the opening, never during it

const tickTypewriter = () => {
  clearTimeout(typewriter.timer); // one clock only, however it was started
  // People who know the box get the quiet line, held still, with a command typed out in orange between.
  const examples = typewriter.own || (wake && view.route !== 'feedback' && view.route !== 'admin' ? ['Say “Exodia bench 100 for 5”'] : view.route === 'feedback' ? FEEDBACK_EXAMPLES : view.route === 'admin' ? CLAUDE_EXAMPLES : knowsTheBox() ? boxExamples() : EXAMPLES);
  typewriter.index %= examples.length;
  let delay = 70 + Math.random() * 60;
  const hintNow = document.querySelector('.dock:not(.onboardDock) .prompt .hint:not(.live):not(.noteHint)');
  if (Date.now() - (view.wakeLiveAt || 0) < 2500 || hintNow?.classList.contains('wakeProblem')) { typewriter.timer = setTimeout(tickTypewriter, 500); return; } /* Hey Exodia's words are showing */
  hintNow?.classList.toggle('says', Boolean(typewriter.own));
  if (typewriter.tips.length && hintNow && !typewriter.own) {
    typewriter.fading = false;
    typewriter.length = 0;
    typewriter.html = '';
    hintNow.classList.remove('fading');
    typewriter.text = typewriter.tips.shift();
    hintNow.innerHTML = hintHtml(typewriter.text);
    typewriter.timer = setTimeout(tickTypewriter, 5000);
    return;
  }
  const size = () => exampleSize(examples[typewriter.index]);
  if (typewriter.own && typewriter.index === examples.length - 1 && (typewriter.fading || (reducedMotion.matches && typewriter.length))) { /* written: the examples again */
    Object.assign(typewriter, { own: null, index: typewriter.back, length: 0, fading: false, text: '', html: '' });
    if (hintNow) { hintNow.classList.remove('fading', 'says'); hintNow.innerHTML = ''; }
    typewriter.timer = setTimeout(tickTypewriter, reducedMotion.matches ? 0 : 600);
    return;
  }
  if (reducedMotion.matches) {
    if (!typewriter.own || typewriter.length) typewriter.index = (typewriter.index + 1) % examples.length;
    typewriter.length = size();
    delay = 4500;
  } else if (typewriter.fading) {
    typewriter.fading = false;
    typewriter.length = 0;
    typewriter.index = (typewriter.index + 1) % examples.length;
    delay = 600;
  } else if (examples[typewriter.index] === QUIET_HINT && typewriter.length < QUIET_HINT.length) {
    typewriter.length = QUIET_HINT.length;
    delay = 9000;
  } else if (typewriter.length < size()) {
    typewriter.length += 1;
    if (typewriter.length === size()) delay = 3400;
  } else {
    typewriter.fading = true;
    delay = 800;
  }
  const example = examples[typewriter.index];
  if (typeof example === 'string') {
    typewriter.text = example.slice(0, typewriter.length);
    typewriter.html = '';
  } else {
    const frames = demoFrames(example);
    const frame = typewriter.length ? frames[typewriter.length - 1] : null;
    /* the fill-in plays once, on the frame right after the space; reduced motion shows the finished line */
    typewriter.text = frame ? example.say || `${example.name || ''}${example.rest}` : '';
    typewriter.html = frame ? (reducedMotion.matches ? frames[frames.length - 1].html : frame.html) : '';
    if (frame && !typewriter.fading && (example.why || typewriter.length < frames.length)) delay = frame.delay;
  }
  const hint = document.querySelector('.dock:not(.onboardDock) .prompt .hint:not(.live):not(.noteHint)');
  if (hint) {
    hint.classList.toggle('fading', typewriter.fading);
    hint.innerHTML = typewriter.html || hintHtml(typewriter.text);
  }
  typewriter.timer = setTimeout(tickTypewriter, delay);
};

const setVar = (name, value) => {
  if (document.documentElement.style.getPropertyValue(name) !== value) document.documentElement.style.setProperty(name, value);
};

// iOS web apps can't lock rotation, so in phone landscape the whole UI turns back to portrait.
// Only the phone itself being sideways counts: an open keyboard also makes the window wider than tall,
// and turning the app then put the box under the keyboard and moved every tap.
const turnQuery = window.matchMedia('(orientation: landscape) and (pointer: coarse) and (max-height: 520px)');
const coarseQuery = window.matchMedia('(pointer: coarse)');
let turn = 0;
const phoneSideways = () => {
  if (!coarseQuery.matches || Math.min(screen.width, screen.height) > 520) return false;
  const angle = screen.orientation?.angle ?? window.orientation;
  if (typeof angle === 'number') return angle % 180 !== 0;
  return screen.width > screen.height;
};
const turnUi = () => {
  const angle = screen.orientation?.angle ?? window.orientation ?? 0;
  turn = phoneSideways() ? (angle === 90 ? -90 : 90) : 0;
  const root = document.documentElement;
  root.classList.toggle('turned', Boolean(turn));
  root.dataset.turn = turn;
  /* Opened while sideways, iOS can hand over the window size mid-turn (3 Dec: the page filled a third of the
     screen). Sideways the window is always wider than tall, so a short width is stale: use the screen's long side. */
  const long = Math.max(screen.width, screen.height);
  const width = turn && window.innerWidth < window.innerHeight * 1.3 ? long : window.innerWidth;
  setVar('--vw', `${width}px`);
  setVar('--vh', `${window.innerHeight}px`);
};
/* The size settles a moment after a turn or a launch; measure again then. */
const turnSettle = () => { turnUi(); requestAnimationFrame(turnUi); setTimeout(turnUi, 300); setTimeout(turnUi, 900); };
const scroller = () => (turn ? document.getElementById('app') : document.scrollingElement);
// Out of anything that covers the page (Mind, the map, the timeline or the body full screen, the brief, the Wrapped) the page stands where you
// left it (Marcus, 30 Dec: "finding myself scroll down on the home page without me actually having scrolled down. After being inside the
// mind and stuff"). The iPhone moves the page for its keyboard, also under a cover and while the keyboard goes away after it. pageAt is
// your own place: what happens under a cover, or right after it without a finger, never counts. Held by tools/leave-check.cjs.
let pageAt = 0, pageLeft = -1e9, pageClear = -1e9, pageGoes = -1e9, pageWaits = false; /* pageLeft: the cover went; pageClear: the dark over it had lifted, over a second later on a slow phone; pageGoes: Exodia itself takes you somewhere */
const pageCovered = () => Boolean(view.brain || (typeof earth !== 'undefined' && earth) || (typeof brief !== 'undefined' && brief) || (view.body3dOpen && document.querySelector('.body3dOver.on')));
const pageFree = () => { pageGoes = Date.now(); };
const scrollPage = (top) => { scroller().scrollTo(0, top); pageAt = scroller().scrollTop; };
const pageHold = () => { if (pageCovered()) { requestAnimationFrame(pageHold); return; } pageWaits = false; pageLeft = Date.now(); if (Math.abs(scroller().scrollTop - pageAt) > 1) scrollPage(pageAt); };
/* true: this scroll is yours (or Exodia's own way to what you logged) */
const pageMoved = () => {
  if (Date.now() - pageGoes > 1500) {
    if (pageCovered()) { if (!pageWaits) { pageWaits = true; requestAnimationFrame(pageHold); } return false; }
    if (view.route === 'home' && Date.now() - (pageClear - pageLeft < 4000 ? Math.max(pageLeft, pageClear) : pageLeft) < 1200 && lastUserAt < pageLeft) { if (Math.abs(scroller().scrollTop - pageAt) > 1) scrollPage(pageAt); return false; }
  }
  pageAt = scroller().scrollTop; return true;
};
const uiPoint = (event) => turn === -90 ? { x: -event.clientY, y: event.clientX } : turn === 90 ? { x: event.clientY, y: -event.clientX } : { x: event.clientX, y: event.clientY };
const uiBox = (el) => {
  const box = el.getBoundingClientRect();
  if (turn === -90) return { top: box.left, bottom: box.right, height: box.width };
  if (turn === 90) return { top: window.innerWidth - box.right, bottom: window.innerWidth - box.left, height: box.width };
  return box;
};
turnSettle();
turnQuery.addEventListener('change', turnSettle);
screen.orientation?.addEventListener('change', turnSettle);
window.addEventListener('orientationchange', turnSettle);
window.addEventListener('pageshow', turnSettle);
window.visualViewport?.addEventListener('resize', turnUi);
window.addEventListener('resize', () => { turnUi(); fitNames(); placeTopRight(); });

const SHORTER = [[/\bExtensions?\b/, 'Ext.'], [/\b(Single|One)[ -]Arm\b/i, '1-Arm'], [/\bDumbbell\b/, 'DB'], [/\bBarbell\b/, 'BB'], [/\bOverhead\b/, 'OH'], [/\bMachine\b/, 'Mach.'], [/\bIncline\b/, 'Inc.'], [/\bDecline\b/, 'Dec.'], [/\bAbduction\b/, 'Abd.'], [/\bAdduction\b/, 'Add.'], [/\bRomanian Deadlift\b/, 'RDL']];
// All names are written first and measured together, one shortening step at a time for all of them, so a page with
// a hundred names costs a few layouts instead of one per name (it was most of the opening time on Home).
/* What still doesn't fit fades out at the edge, never "…" (Marcus, 25 Dec: the soft cut everywhere, one way): .cut
   is set only on a line that really is too long. Names of exercises are shortened first. */
const CUTS = '.dayLift, .exName, .liftName, .liftItemText, .tgName, .tgAddedName, .dayNoteText';
/* A row that scrolls sideways fades the same way on the side where there is more, as much as is hidden there (28 px at most). */
const SIDE_ROWS = '.tgWho, .dayActions, .placeRow, .days, .calScroll, .wnScroll';
const sidesOf = (row) => {
  const room = row.scrollWidth - row.clientWidth, at = Math.abs(row.scrollLeft), far = Math.max(0, room - at);
  const [left, right] = (row.classList.contains('calScroll') ? [far, at] : [at, far]).map((hidden) => (room > 1 ? Math.min(28, Math.round(hidden)) : 0));
  return { row, left, right };
};
const drawSides = ({ row, left, right }) => {
  const now = `${left} ${right}`;
  if ((row.dataset.sides || '0 0') === now) return;
  row.dataset.sides = now;
  row.style.setProperty('--cutLeft', `${left}px`);
  row.style.setProperty('--cutRight', `${right}px`);
};
document.addEventListener('scroll', (event) => { if (event.target.matches?.(SIDE_ROWS)) drawSides(sidesOf(event.target)); }, { capture: true, passive: true });
const fitNames = () => {
  let todo = [];
  for (const el of document.querySelectorAll('.dayLift, .exName, .liftName, .liftItemText')) {
    if (el.childElementCount) continue;
    if (!el.dataset.full) el.dataset.full = el.textContent;
    if (el.textContent !== el.dataset.full) el.textContent = el.dataset.full;
    todo.push({ el, name: el.dataset.full, step: 0 });
  }
  while (todo.length) {
    todo = todo.filter((one) => one.el.scrollWidth > one.el.clientWidth + 1);
    for (const one of todo) {
      while (one.step < SHORTER.length && !SHORTER[one.step][0].test(one.name)) one.step++;
      if (one.step >= SHORTER.length) { one.done = true; continue; }
      one.name = one.name.replace(...SHORTER[one.step++]);
      one.el.textContent = one.name;
      one.el.title = one.el.dataset.full;
    }
    todo = todo.filter((one) => !one.done);
  }
  if (typeof placeDrawn === 'function') placeDrawn(); /* 33-mind.js */
  /* all read first, then written: one layout however many there are */
  const lines = [...document.querySelectorAll(CUTS)].map((el) => [el, el.scrollWidth > el.clientWidth + 1]), rows = [...document.querySelectorAll(SIDE_ROWS)].map(sidesOf);
  for (const [el, cut] of lines) if (el.classList.contains('cut') !== cut) el.classList.toggle('cut', cut);
  rows.forEach(drawSides);
  if (typeof auraNameFit === 'function') auraNameFit(); /* a window that changes size while the app still starts: 13-friends.js isn't there yet */
};

// Top right, right to left: the Trends/Home icon, then the red pill, then the dev button, each tight against the
// next one, measured from where the icon really is (the bar is centred on wider windows, so fixed offsets drifted).
const placeTopRight = () => {
  const pill = document.querySelector('.leftPill');
  const devs = [...document.querySelectorAll('.devBtn')].filter((button) => !button.closest('.side'));
  let edge;
  // Computer: the dot sits in the sidebar beside the name (styles/admin.css), nothing to line up.
  if (desktopQuery.matches) {
    if (pill) pill.style.right = '';
    return;
  } else {
    const icon = document.querySelector('.topbarInner > .bellBtn') || document.querySelector('.topbarInner > .iconBtn:last-child');
    if (!icon) return;
    if (turn) return;
    edge = icon.getBoundingClientRect().left;
  }
  if (pill) {
    const width = pill.getBoundingClientRect().width;
    pill.style.right = `${Math.round(window.innerWidth - edge + (desktopQuery.matches ? 0 : 2))}px`;
    edge -= width + (desktopQuery.matches ? 0 : 2);
  }
  for (const dev of devs) {
    const inBar = getComputedStyle(dev).position === 'absolute' && dev.offsetParent;
    const right = inBar ? dev.offsetParent.getBoundingClientRect().right : window.innerWidth;
    dev.style.left = 'auto';
    dev.style.right = `${Math.round(right - edge + 2)}px`;
  }
};
// Phone: the back figure shifts a few pixels so its head sits right under the Exodia logo in the header as you scroll,
// a hint that the head can become Exodia.
// Measured on the drawn page, not worked out from sizes, so it holds in Safari and Chrome alike and after the header's
// font has loaded: the shift needed is the logo's centre minus where the head is now, plus the shift it already has.
const alignBackHead = () => {
  const back = document.querySelectorAll('.page .bodyFig')[1];
  const logo = document.querySelector('.brand .logo') || document.querySelector('.logo');
  if (!back) return;
  if (desktopQuery.matches || !logo) {
    back.style.transform = '';
    return;
  }
  const head = back.querySelector('[data-head]')?.getBoundingClientRect();
  const mark = logo.getBoundingClientRect();
  if (!head?.width || !mark.width) return;
  const now = Number(back.dataset.shift) || 0;
  const shift = now + (mark.x + mark.width / 2) - (head.x + head.width / 2);
  if (Math.abs(shift) > 24 || Math.abs(shift - now) < 0.1) return;
  back.dataset.shift = shift.toFixed(2);
  back.style.transform = `translateX(${shift.toFixed(2)}px)`;
};
// The strength web: its outer ring's centre goes to the screen's centre (phone), measured the same way.
const centreWeb = () => {
  const web = document.querySelector('.page svg.web');
  const ring = web?.querySelector('.webRing.tierElite');
  if (!web || !ring) return;
  if (desktopQuery.matches) {
    web.style.transform = '';
    return;
  }
  const box = ring.getBoundingClientRect();
  if (!box.width) return;
  const now = Number(web.dataset.shift) || 0;
  const shift = now + window.innerWidth / 2 - (box.x + box.width / 2);
  if (Math.abs(shift) > 40 || Math.abs(shift - now) < 0.1) return;
  web.dataset.shift = shift.toFixed(2);
  web.style.transform = `translateX(${shift.toFixed(2)}px)`;
};
let alignFrame = 0;
const alignSoon = () => {
  if (alignFrame) return;
  alignFrame = requestAnimationFrame(() => {
    alignFrame = 0;
    alignBackHead();
    centreWeb();
  });
};
window.addEventListener('scroll', alignSoon, { passive: true });
document.getElementById('app')?.addEventListener('scroll', alignSoon, { passive: true });
// The figure moves a little once the text font has loaded; line it up again then.
document.fonts?.ready.then(alignSoon);
document.fonts?.addEventListener?.('loadingdone', alignSoon);
/* corner false: render() places the top right itself, last of all: it moves things, and measuring after it laid the page out twice */
const tuckCards = (corner = true) => {
  if (corner) placeTopRight();
  alignBackHead();
  centreWeb();
  const dock = document.querySelector('.dock');
  if (!dock) return;
  const sheet = dock.querySelector('.sheet');
  const box = dockBox(dock);
  /* the page's sizes are read before anything is written, and the three are written together: each on its own made the browser work out every style once more (26 Dec, Edit a day) */
  const wide = desktopQuery.matches, quick = quickShown(), tall = turn ? window.innerWidth : window.visualViewport?.height || window.innerHeight;
  // Never taller than the room under the top bar: on a small phone with the keyboard up, Import from a file stays in sight.
  const room = tall - box - 64;
  if (!document.documentElement.classList.contains('notePad')) setVar('--dock-h', `${box}px`);
  setVar('--sheet-room', `${Math.max(60, Math.round(room))}px`);
  setVar('--sheet-h', `${Math.round(Math.max(Math.min(180, room), Math.min(720, tall - box - (wide ? 64 : quick ? 80 : Math.max(120, tall * 0.24)))))}px`);
  const line = uiBox(dock).bottom - box;
  // The Exodia card is never tucked: measured at a bad moment (keyboard opening, a turn, a redraw mid-scroll) it was
  // marked as under the box and stayed invisible at the top of Home.
  /* all read first, then written: one layout however many days there are */
  const cards = [...document.querySelectorAll('.page .card:not(.exodiaCard)')].map((card) => { const { top, height } = uiBox(card); return [card, height <= 140 && line - top < height]; });
  for (const [card, tucked] of cards) if (card.classList.contains('tucked') !== tucked) card.classList.toggle('tucked', tucked);
};
document.addEventListener('scroll', (event) => { if (!event.target.closest?.('.timeStrip')) requestAnimationFrame(tuckCards); }, { passive: true, capture: true }); /* the days of the timeline move nothing of the page under them */
window.addEventListener('resize', tuckCards);
// iPhone: the keyboard covers the page instead of shrinking it, so the box is lifted by exactly the part the keyboard
// hides (--kb). Android shrinks the page itself, so --kb stays 0 there.
let padHeight = 0; /* the number pad as last seen on this phone */
const typingSet = () => Boolean(document.activeElement?.matches?.('.page input[data-field]'));
/* Writing in a note, only the box's row of buttons comes up on the keyboard (17h-write.js). */
const typingNote = () => Boolean(document.activeElement?.matches?.('.noteText[contenteditable], .bnText, .dayWords, .madePanel input'));
const padUp = () => Boolean(window.visualViewport && window.innerHeight - window.visualViewport.height > 80);
/* Where the number pad starts, or will start once it opens (an iPhone's with its bar is about 336 px until one was seen). */
const padTop = () => { const vv = window.visualViewport; return padUp() ? vv.offsetTop + vv.height : window.innerHeight - (padHeight || Math.min(336, window.innerHeight * 0.45)); };
let boxOff = 0; /* how far the box stood from the keyboard once it was measured: 0 where the phone's own numbers fit */
const fitKeyboard = () => {
  const viewport = window.visualViewport;
  if (!viewport || turn) return;
  const hidden = Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop));
  if (hidden > 80 && viewport.offsetTop < 1) padHeight = hidden;
  if (hidden <= 80) boxOff = 0;
  /* Changing a set's numbers: the box stays down behind the number pad. Lifted, it covered the very row you were in (22 Dec). */
  const writes = Boolean(writingIn()), lift = typingSet() || (typingNote() && !writes) ? 0 : Math.max(0, hidden + boxOff);
  setVar('--kb', `${lift}px`);
  document.documentElement.classList.toggle('keyboard', lift > 80);
  if (document.documentElement.classList.toggle('notePad', writes && hidden > 80)) writeSeen();
};
// The iPhone can leave out the keyboard's last movement, and the box stayed behind the keyboard (Marcus, 30 Dec: "Cant se promt box
// whilt typing"). So while you type in it, where it stands is measured and put right. Held by tools/keyboard-check.cjs.
const boxSeen = () => {
  if (turn || !padUp() || document.activeElement?.id !== 'draft') return false;
  fitKeyboard();
  const dock = document.querySelector('.dock'), viewport = window.visualViewport;
  const off = dock ? Math.round(dock.getBoundingClientRect().bottom - viewport.offsetTop - viewport.height) : 0;
  if (Math.abs(off) > 2) { boxOff += off; fitKeyboard(); }
  return true;
};
document.addEventListener('focusin', fitKeyboard); /* from a set to the box with the keyboard still up */
document.addEventListener('focusin', ({ target }) => { if (target.id === 'draft') for (const wait of [400, 700, 1100]) setTimeout(boxSeen, wait); }); /* the keyboard is up after about 0.3 s */
for (const type of ['resize', 'scroll']) window.visualViewport?.addEventListener(type, () => requestAnimationFrame(() => {
  fitKeyboard();
  tuckCards();
  resettle();
}));
document.addEventListener('focusout', () => setTimeout(fitKeyboard, 60));
// The box must always be there. It has gone missing now and then (left lifted by a keyboard that's gone, left clipped
// by a closing animation, or not drawn after a page change), so it's checked often and put right: missing → drawn,
// lifted with no keyboard open → back down, clipped with nothing animating → clip cleared.
const ensureDock = () => {
  if (onboarding() || view.splitAsk || view.linkOffer || (view.route === 'friend' && featureOn('friends'))) return;
  const dock = document.querySelector('.dock');
  if (!dock) {
    render();
    return;
  }
  const typing = document.activeElement?.matches?.('input, textarea, [contenteditable]');
  const lifted = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--kb')) || 0;
  if (!typing && lifted > 0) {
    setVar('--kb', '0px');
    document.documentElement.classList.remove('keyboard');
  }
  if (!dock.getAnimations().some((animation) => animation.playState === 'running')) {
    if (getComputedStyle(dock).clipPath !== 'none') dock.getAnimations().forEach((animation) => animation.cancel());
    dock.style.clipPath = '';
    // iOS can leave the visible screen shifted after the keyboard closes; the box is then drawn below what you see
    // while still inside the window, so measure against what is visible and settle the shift.
    const vv = window.visualViewport;
    if (!typing && vv && vv.offsetTop > 1) window.scrollTo(window.scrollX, window.scrollY);
    const floor = vv ? vv.offsetTop + vv.height : window.innerHeight;
    const seen = boxSeen(), box = dock.getBoundingClientRect();
    if (box.height < 20 || (!seen && !typingSet() && !typingNote() && box.top > Math.min(window.innerHeight, floor) - 20) || box.bottom < 40) {
      setVar('--kb', '0px');
      render();
    }
  }
};
setInterval(() => { if (document.visibilityState === 'visible') ensureDock(); }, 1500);
for (const type of ['pageshow', 'hashchange', 'orientationchange', 'focusout']) window.addEventListener(type, () => setTimeout(ensureDock, 350));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(ensureDock, 350); });

const onboarding = () => view.route === 'home' && (Boolean(view.onboard?.busy || view.onboard?.status) || (!state.name && !state.started && state.sessions.length === 0));

const ONBOARD_EXAMPLES = [
  'Mon 28 Oct\nBench 100 × 5, 5, 5\nIncline dumbbell 30s for 10',
  'Date,Exercise,Weight,Reps\n2026-10-28,Squat,140,5\n2026-10-28,Squat,140,5',
  'Last week I deadlifted 220 for 3,\nbench was 100 for 5 paused,\nand I ran 25 minutes on Friday',
  'Leg day 24/10\nHack squat 200×8, 200×8, 200×6\nLeg extension 70×12, 70×12'
];
const onboardExample = { index: 0, fading: false };


'use strict';
// A day on Home: sessions, set rows, the waiting rows while the AI reads.

// Typing in a set's kg or reps: every row of that lift gets its PR, % and e1RM again (a heavier set can take the PR
// from a later one, and later sets follow a new weight), with the box you're in left alone.
const refreshSetCells = (session, exerciseIndex) => {
  const exercise = session.exercises[exerciseIndex];
  if (!exercise) return;
  const cells = setCells(session, exercise);
  for (const box of document.querySelectorAll(`input[data-field="kg"][data-date="${session.date}"][data-exercise="${exerciseIndex}"]`)) {
    const set = exercise.sets[Number(box.dataset.set)];
    const cell = box.closest('.setRow')?.querySelector('.pct');
    if (!set || !cell) continue;
    const html = cells(set);
    if (cell.innerHTML !== html) cell.innerHTML = html;
  }
  /* the next step in grey follows the number you type, in its own row */
  const step = document.querySelector(`.lastTap[data-kg][data-date="${session.date}"][data-exercise="${exerciseIndex}"]`)?.closest('.lastSwipe'), up = step && nextUp(session, exercise);
  if (up) { const made = document.createElement('template'); made.innerHTML = greyRow(session, exercise, exerciseIndex, { at: -1, set: up, index: exercise.sets.length }); patchNode(step, made.content.firstElementChild); }
};

// The lift you just added from Quick add: its first weight box gets the keyboard (inside the tap, so phones raise it)
// and the lift is scrolled to just under the top bar, where the keyboard can't cover it.
const focusAdded = (date, name) => {
  const session = sessionFor(date);
  const index = session?.exercises.findIndex((exercise) => exercise.name === name) ?? -1;
  if (index < 0) return;
  const sets = session.exercises[index].sets;
  const at = Math.max(0, sets.findIndex((set) => set.kg === '') >= 0 ? sets.findIndex((set) => set.kg === '') : sets.findIndex((set) => !set.warmup));
  const box = document.querySelector(`input[data-field="kg"][data-date="${date}"][data-exercise="${index}"][data-set="${at}"]`) || document.querySelector(`.lastTap[data-date="${date}"][data-exercise="${index}"]`);
  if (!box) return;
  if (box.matches('input')) { box.focus({ preventScroll: true }); box.select?.(); } /* last time's set in grey waits for a tap: no number pad yet */
  const lift = box.closest('.exercise');
  const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top')) || 60;
  const scrollBox = scrollerOf(lift) || null;
  const y = lift.getBoundingClientRect().top - top - 12;
  if (scrollBox) scrollBox.scrollBy({ top: y, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  else window.scrollBy({ top: y, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
};
const justAddedHere = (date, name) => Boolean(view.justAdded && view.justAdded.date === date && view.justAdded.name === name && Date.now() - view.justAdded.at < 120000);
// Undo in the day's top bar (Marcus, 30 Nov): once, on the newest day the note touched, and it takes back everything the
// note did, on every day; it goes after a minute.
const UNDO_MS = 60000;
/* The day's Undo takes back that note only: once any later change is made it goes (it undid the latest change, wherever
   it was; 14 Dec review). steps is the undo count when it first shows. */
const undoDay = () => { const added = view.justAdded; if (!added || Date.now() - added.at > UNDO_MS) return null; added.steps ??= undoSteps.length; if (undoSteps.length !== added.steps) return null; return [...(added.dates || [added.date])].sort().at(-1); };
let undoGone = 0;
const undoSoon = () => { clearTimeout(undoGone); const added = view.justAdded; if (added) undoGone = setTimeout(() => { if (view.justAdded === added) render(); }, Math.max(0, added.at + UNDO_MS - Date.now()) + 50); };
/* Which row the + sits in: the last set, or the one it was tapped in while the day stays open (tapPlus, 18-actions). */
const plusRow = (date, exercise) => Math.max(0, Math.min(view.plusAt?.[`${date}|${exercise.name}`] ?? Infinity, exercise.sets.length - 1));
/* Last time's sets in grey under a lift you have today (Marcus, 14 and 16 Nov, yes on 26 Dec): a tap logs one, and until
   then it counts nowhere. They are worked out while drawing and never saved. Each set of today takes the place of the one
   it stands for: the same weight, else the nearest that isn't much heavier. A tapped set remembers its place (was), so
   nothing moves when its numbers change; was -1 is a set of its own. What you skipped on the way to a set you typed
   (past, or no was yet) is left out. */
const lastPlaces = (sets, last) => {
  let before = -1;
  return sets.map((set, index) => {
    let at = -1;
    if (Number.isInteger(set.was)) at = set.was > before && set.was < last.length ? set.was : -1;
    else if (set.kg !== '') {
      const end = sets.slice(index + 1).find((one) => one.was > before)?.was ?? last.length, kg = Number(set.kg) || 0;
      for (let next = before + 1; next < end; next += 1) if (at < 0 || Math.abs(Number(last[next].kg) - kg) < Math.abs(Number(last[at].kg) - kg)) at = next;
      if (at >= 0 && kg < Number(last[at].kg) * 0.9) at = -1;
    }
    if (at >= 0) before = at;
    return at;
  });
};
const takesGrey = (session, exercise) => session.date === todayIso() && !exercise.from && !exercise.theirs && session.exercises.find((one) => one.name === exercise.name) === exercise;
/* Copy all from a friend (Marcus, 2 Jan: the sets stay grey until you tap them): theirs holds their sets and stands where last time's sets do,
   the next one in grey, and nothing counts before your tap. covers: how many of their sets you have been given, for what they log later. */
const theirsWait = (date, name, sets, from, covers) => {
  const session = ensureSession(date);
  let exercise = session.exercises.find((one) => one.name === name);
  if (!exercise) { exercise = { name, sets: [{ kg: '', reps: '', waits: true, edited: true }] }; session.exercises.push(exercise); }
  else if (!exercise.theirs) for (const set of exercise.sets) { set.was = -1; delete set.past; } /* your own sets are none of theirs */
  Object.assign(exercise, { theirs: [...(exercise.theirs || []), ...sets], from, covers, shared: true });
};
const isBlank = (set) => set.kg === '' && set.reps === '';
/* Remove, or the day is over: what you never tapped goes, your own sets stay. False when nothing of the lift is left. */
const theirsGone = (exercise) => {
  exercise.sets = exercise.sets.filter((set) => !set.copied && !isBlank(set));
  for (const set of exercise.sets) { delete set.was; delete set.past; }
  delete exercise.from; delete exercise.theirs; delete exercise.covers;
  return exercise.sets.length > 0;
};
const lastFor = (session, exercise) => (exercise.theirs ? (session.date === todayIso() ? exercise.theirs : []) : takesGrey(session, exercise) ? lastSetsFor(exercise.name, session.date, true) || [] : []);
/* The next step up by your plates (Marcus, 28 Dec: "if I start with 20, and the next step is 60 … then it's 100, 140", "just keep
   suggesting up until your all-time PR"). The first jump says which plates you use: 20 to 60 is the blue ones, so 40 more each time,
   20 to 70 the red ones, 50 more. A press goes on with a green 10 a side: 70, 90, 110. The last step is your heaviest ever, then it is
   last time's sets again. Only on a barbell, only on the way up, never after a lighter set. A day that starts at 60 or 70 far under
   your best counts as started with the bar. What today starts at anything else is as it was: last time's sets. */
const BAR_PRESS = new Set(['Bench Press', 'Incline Bench Press', 'Decline Bench Press', 'Pause Bench Press', 'Close-Grip Bench Press', 'Overhead Press', 'Seated Overhead Press']);
const BAR_LIFT = new Set([...BAR_PRESS, 'Deadlift', 'Sumo Deadlift', 'Romanian Deadlift', 'Stiff-Legged Deadlift', 'Pause Deadlift', 'Deficit Deadlift', 'Rack Pull', 'Squat', 'Front Squat', 'Pause Squat', 'Box Squat', 'Hip Thrust', 'Barbell Row', 'Pendlay Row']);
const plateStep = (jump) => (jump > 0 && jump % 50 === 0 ? 50 : jump >= 40 ? 40 : jump > 0 && jump % 10 === 0 ? jump : 20);
const nextUp = (session, exercise) => {
  const { name, sets } = exercise;
  if (!BAR_LIFT.has(name) || !sets.length || !takesGrey(session, exercise)) return null;
  const kgs = sets.map((set) => Number(set.kg) || 0), now = kgs.at(-1), best = remember(`heaviest|${name}`, () => heaviestLifted(name)?.kg || 0);
  if (!(now > 0) || now >= best || now < Math.max(...kgs)) return null;
  if ((kgs[0] === 60 || kgs[0] === 70) && best >= kgs[0] * 1.5) kgs.unshift(20);
  if (kgs[0] !== 20) return null;
  const last = lastSetsFor(name, session.date) || [], usual = last.map((set) => Number(set.kg)).find((kg) => kg > 20);
  const second = kgs.find((kg) => kg > 20) ?? ([30, 40, 50, 60, 70].includes(usual) ? usual : best >= 75 ? 60 : 40);
  const step = BAR_PRESS.has(name) ? Math.min(20, plateStep(second - 20)) : plateStep(second - 20);
  const kg = Math.min(best, now < second ? second : second + step * (Math.floor((now - second) / step) + 1)), same = last.find((set) => Number(set.kg) === kg);
  return { kg: String(kg), reps: String(same?.reps ?? sets.at(-1).reps), ...(same?.warmup ? { warmup: true } : {}), usual: Boolean(same) };
};
/* A lift just put on today by Quick add (Marcus, 2 Jan, yes to "show it grey until you tap"): nothing is logged for you, its one set is
   still empty (waits: a row you emptied yourself to type it again stays a row) and where it stands you see last time's first set in grey, from the step + always started at (usualStart). */
const waitsGrey = (session, exercise) => exercise.sets.length === 1 && Boolean(exercise.sets[0].waits) && exercise.sets[0].kg === '' && exercise.sets[0].reps === '' && lastFor(session, exercise).length > 0;
/* On the way up the easy sets are warm-ups, by the same rule + always marked them with (markWarmups). */
const onTheWay = (session, { name, sets }, set) => { const before = sets.filter((one) => one.kg !== ''); return set.warmup || !before.every((one) => one.warmup) ? set : { ...set, warmup: Boolean(markWarmups(name, [...before, { kg: set.kg, reps: set.reps }], session.date).at(-1).warmup) }; };
/* The rows of a lift in order: { index } a set of today, { at, set } one of last time's, index where it would go in. */
const liftRows = (session, exercise) => {
  const last = lastFor(session, exercise), places = lastPlaces(exercise.sets, last), rows = [];
  if (waitsGrey(session, exercise)) { const at = exercise.theirs ? 0 : Math.max(0, last.indexOf(usualStart(exercise.name, session.date)?.[0])); return [{ at, set: onTheWay(session, exercise, last[at]), index: 0, grey: true }]; }
  let next = Math.max(-1, ...places.filter((at, index) => !Number.isInteger(exercise.sets[index].was) || exercise.sets[index].past)) + 1;
  const grey = (end, index) => { for (; next < end; next += 1) rows.push({ at: next, set: last[next], index, grey: true }); };
  exercise.sets.forEach((set, index) => {
    if (places[index] >= 0) { grey(places[index], index); next = Math.max(next, places[index] + 1); }
    rows.push({ index });
  });
  grey(last.length, exercise.sets.length);
  const up = nextUp(session, exercise);
  if (up) return [...rows.filter((row) => !row.grey), { at: -1, set: up, index: exercise.sets.length, grey: true }];
  /* Only the next one, under your last set (Marcus, 26 Dec): with all of them a tap on nearly half of today's card logged a set. */
  const mine = rows.findLastIndex((row) => !row.grey);
  return rows.filter((row, at) => !row.grey || at === mine + 1).map((row) => (row.grey ? { ...row, set: onTheWay(session, exercise, row.set) } : row));
};
/* Before a number is typed over: every set keeps the place it has now. */
const keepPlaces = (session, exercise) => {
  const last = lastFor(session, exercise);
  if (last.length) lastPlaces(exercise.sets, last).forEach((at, index) => { const set = exercise.sets[index]; if (!Number.isInteger(set.was)) Object.assign(set, { was: at }, at >= 0 ? { past: true } : {}); });
};
const greyRow = (session, exercise, exerciseIndex, { at, set, index }) => {
  const step = at < 0, before = !step || set.usual, hold = isHold(set), body = hold || shownBodyweight(exercise.name), kg = body && !(Number(set.kg) > 0) ? 'BW' : esc(set.kg);
  return `<div class="swipe setSwipe lastSwipe"><div class="setRow lastRow"><span class="setNo"></span><button class="lastTap" data-action="log-last" data-date="${session.date}" data-exercise="${exerciseIndex}" data-at="${at}" data-index="${index}" aria-label="Log ${esc(exercise.name)} ${kg}${kg === 'BW' ? '' : ' kg'} ${hold ? holdTime(set.sec) : `× ${esc(set.reps)}`}${exercise.theirs ? `, as ${esc(exercise.from)}` : before ? ', as last time' : ''}"${step ? ` data-kg="${esc(set.kg)}" data-reps="${esc(set.reps)}"` : ''}>
      <span class="lastNum num">${kg}</span><span class="unit">${body ? '+kg' : 'kg'}</span><span class="unit" style="text-align:center">${hold ? '' : '×'}</span><span class="lastNum num">${esc(hold ? set.sec : set.reps)}</span></button><span class="rpeTag num"><span class="rpeText">${set.warmup ? 'W' : ''}</span></span><span class="pct"><span class="lastTag">${exercise.theirs ? esc(exercise.from) : before ? 'Last time' : 'Next'}</span></span></div></div>`;
};
const renderExercise = (session, exercise, exerciseIndex) => {
  const editing = view.editDay === session.date;
  const cells = setCells(session, exercise);
  // Copied from a friend: their sets stay clay-marked, with whose they are and one tap to remove them, until you type
  // your own numbers in (Marcus, 30 Nov: so Romi sees at once what's his and what isn't).
  const from = exercise.from && (exercise.theirs || exercise.sets.some((set) => set.copied)) ? exercise.from : '';
  const timed = isTimedLift(exercise.name) || exercise.sets.some(isHold);
  const bw = timed || shownBodyweight(exercise.name);
  // An opened day shows every set on its own row (a new set lands right under the last); "3 × 5" style grouping is
  // only for the closed day's short line (Marcus, 15 Nov).
  const lines = liftRows(session, exercise);
  const rows = lines.map((line) => {
    if (line.grey) return greyRow(session, exercise, exerciseIndex, line);
    const start = line.index, count = 1;
    const set = exercise.sets[start];
    const plusHere = start === plusRow(session.date, exercise);
    // Only repeated sets carry a count ("3×"); a single set has none, so a lone number never reads as a count.
    const numbers = count > 1 ? `${count}×` : '';
    const label = `${esc(exercise.name)}, ${count > 1 ? `sets ${start + 1} to ${start + count}` : `set ${start + 1}`}`;
    const where = `data-date="${session.date}" data-exercise="${exerciseIndex}" data-set="${start}" data-count="${count}"`;
    return `<div class="swipe setSwipe${set.copied ? ` copied${exercise.sets[start + count]?.copied ? '' : ' copiedEnd'}` : ''}"><button class="swipeDel" tabindex="-1" data-action="delete-set" ${where} aria-label="Delete ${label}">Delete</button><div class="setRow swipeFace${set.copied ? ' copiedSet' : ''}">
      ${editing ? `<button class="minus" data-action="delete-set" ${where} aria-label="Delete ${label}"></button>` : `<span class="setNo num">${numbers}</span>`}
      <input class="pill num${bw ? ' bwField' : ''}" inputmode="decimal" aria-label="${label}, ${bw ? 'weight added to your bodyweight' : 'kilograms'}" value="${bw && set.kg !== '' && !(Number(set.kg) > 0) ? '' : esc(set.kg)}" placeholder="${bw ? 'BW' : 'kg'}" ${where} data-field="kg">
      <span class="unit">${bw ? '+kg' : 'kg'}</span><span class="unit" aria-hidden="true" style="text-align:center">${timed ? '' : '×'}</span>
      ${timed ? `<input class="pill num" inputmode="numeric" aria-label="${label}, seconds" value="${isHold(set) ? esc(set.sec) : ''}" placeholder="sec" ${where} data-field="sec">` : `<input class="pill num" inputmode="numeric" aria-label="${label}, reps" value="${!Number(set.reps) ? '' : esc(set.reps)}" placeholder="${!Number(set.reps) && set.kg !== '' ? '?' : 'reps'}" ${where} data-field="reps">`}
      ${editing ? `<input class="pill num rpe" inputmode="text" autocapitalize="characters" aria-label="${label}, RPE, or W for a warm-up" value="${set.warmup ? 'W' : esc(set.rpe ?? '')}" placeholder="@" ${where} data-field="rpe">` : `<span class="rpeTag num"><span class="rpeText">${set.warmup ? 'W' : set.rpe ? `@${set.rpe}` : ''}</span>${plusHere ? `<button class="rowPlus" data-action="add-set" data-date="${session.date}" data-exercise="${exerciseIndex}" aria-label="Add a ${esc(exercise.name)} set">${ICONS.plusThin}</button>` : ''}</span>`}
      <span class="pct num">${cells(set)}</span>
      <button class="rowX" data-action="delete-set" ${where} aria-label="Delete ${label}">×</button>
    </div></div>`;
  }).join('');
  const landing = view.fresh && view.fresh.date === session.date && view.fresh.names.has(exercise.name) && !view.fresh.isNew; // a new day bounces as one card, not the card and its lift
  return `<div class="exercise${from ? ' fromFriend' : ''}${landing ? ' landing' : ''}${glowing(session.date, exercise.name) ? ' glow' : ''}"${animSince()}>
    <div class="swipe"><button class="swipeDel" tabindex="-1" data-action="delete-exercise" data-date="${session.date}" data-exercise="${exerciseIndex}" aria-label="Delete ${esc(exercise.name)}">Delete</button> <div class="exHead swipeFace${from || !lines.some((line) => !line.grey) ? '' : ' lined'}">${editing ? `<button class="minus" data-action="delete-exercise" data-date="${session.date}" data-exercise="${exerciseIndex}" aria-label="Delete ${esc(exercise.name)}"></button>` : ''}${editing ? `<input class="exName exNameEdit exNameInput" value="${esc(exercise.name)}" data-rename="${esc(exercise.name)}" data-rename-date="${session.date}" aria-label="Rename ${esc(exercise.name)}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done">` : `<button class="exName" data-action="open-trend" data-name="${esc(exercise.name)}" data-on="${session.date}"><span class="exNameText">${esc(exercise.name)}</span>${ICONS.chevRight}</button>`}${exerciseIndex === 0 ? COLUMN_HEAD : ''}<button class="rowX" data-action="delete-exercise" data-date="${session.date}" data-exercise="${exerciseIndex}" aria-label="Delete ${esc(exercise.name)}">×</button></div></div>
    ${from ? `<div class="fromRow"><span class="fromTag">From ${esc(from)}</span>${!lines.some((line) => line.grey) && !exercise.sets.some((set) => set.copied) ? '' : `<button class="fromDel" data-action="delete-exercise" data-date="${session.date}" data-exercise="${exerciseIndex}" aria-label="Remove ${esc(from)}'s ${esc(exercise.name)}">Remove</button>`}</div>` : ''}
    ${rows}
    ${editing ? `<button class="textBtn" data-action="add-set" data-date="${session.date}" data-exercise="${exerciseIndex}">Add set</button>` : ''}
  </div>`;
};

// One word while the AI works, whether it is a set, a whole workout or an edit.
// A note on its way: set-shaped rows that build up with a soft shimmer right where the workout will land, and a quiet
// line that it lands by itself, so nobody has to sit and watch it.
// While the AI writes: the Exodia hand breathing softly inside a clay line that runs round it, growing and shrinking.
const exoSpin = '<span class="exoSpin" aria-hidden="true"><svg viewBox="0 0 28 28"><circle class="exoTrack" cx="14" cy="14" r="12.5"/><circle class="exoSnake" cx="14" cy="14" r="12.5" pathLength="100"/></svg><img src="/logo.png" alt="" draggable="false"></span>';
// What Exodia says while it thinks: short lines of its own and Marcus Aurelius (Meditations, George Long's public-domain
// translation), shuffled per visit so it starts somewhere new, fading to the next every few seconds.
const THINKING = ['Pondering…', 'Weighing it up…', 'Counting the plates…', 'Reading between the reps…', 'Writing it down…', 'Checking the numbers…', 'Finding the right day…', 'Thinking it through…', 'Chalking up…', 'Loading the bar…', 'Lining up the sets…', 'Doing the maths…', 'Checking the form…', 'Racking it…'];
// A third word says when a Stoic's line fits in the brief (briefStoic in 37-brief.js); only those found in their own books have one, and they
// stand in Mind too (stoicRows in 46-projects.js). Meditations close to Long, Epictetus I 15 and III 23, Seneca's letter 13.
const WISDOM = [
  ['The universe is change; our life is what our thoughts make it.', 'Marcus Aurelius'],
  ['No longer talk about the kind of man a good man ought to be, but be such.', 'Marcus Aurelius', 'morning afternoon'],
  ['Look within. Within is the fountain of good.', 'Marcus Aurelius', 'evening'],
  ['Very little indeed is necessary for living a happy life.', 'Marcus Aurelius', 'afternoon evening'],
  ['Before you start wishing for more, appreciate what you have and imagine life without it.', 'Marcus Aurelius'],
  ['When you arise in the morning, think of what a precious privilege it is to be alive: to breathe, to think, to enjoy, to love.', 'Marcus Aurelius'],
  ['To grow, you must be willing to look foolish and not care what others think.', 'Epictetus'],
  ['Our deepest fear is not that we are inadequate. Our deepest fear is that we are powerful beyond measure.', 'Marianne Williamson'],
  ['Den mätta dagen, den är aldrig störst. Den bästa dagen är en dag av törst. Nog finns det mål och mening i vår färd, men det är vägen, som är mödan värd.', 'Karin Boye'],
  ['Den som är väldigt stark måste också vara väldigt snäll.', 'Bamse'],
  ['If it is not right, do not do it; if it is not true, do not say it.', 'Marcus Aurelius', 'decision'],
  ['Do every act of thy life as if it were the last.', 'Marcus Aurelius', 'morning'],
  ['Loss is nothing else than change.', 'Marcus Aurelius', 'evening'],
  ['The soul becomes dyed with the colour of its thoughts.', 'Marcus Aurelius', 'evening'],
  ['Confine thyself to the present.', 'Marcus Aurelius', 'todo afternoon'],
  ['No great thing is created suddenly.', 'Epictetus', 'training'],
  ['Difficulties strengthen the mind, as labour does the body.', 'Seneca'],
  // From Marcus's own training program (Resurrection 3), the lines he put above his weeks.
  ['We choose to go to the Moon… not because they are easy, but because they are hard.', 'John F. Kennedy'],
  ['With the courage to begin and the discipline to endure, victory becomes a matter of time.', ''],
  ['It is not death that a man should fear, but he should fear never beginning to live.', 'Marcus Aurelius'],
  ['They didn’t believe in us. God did.', 'DJ Khaled'],
  ['What we do in life echoes in eternity.', 'Maximus, Gladiator'],
  ['How big would you dream if you knew you couldn’t fail?', ''],
  ['We suffer more often in imagination than in reality.', 'Seneca', 'decision evening'],
  ['Luck is what happens when preparation meets opportunity.', 'Seneca'],
  ['He who is brave is free.', 'Seneca'],
  ['You have power over your mind, not outside events. Realise this, and you will find strength.', 'Marcus Aurelius'],
  ['Waste no more time arguing what a good man should be. Be one.', 'Marcus Aurelius'],
  ['First say to yourself what you would be; and then do what you have to do.', 'Epictetus', 'morning todo'],
  ['It does not matter how slowly you go as long as you do not stop.', 'Confucius'],
  ['We are what we repeatedly do.', 'Will Durant, on Aristotle'],
  ['The journey of a thousand miles begins with one step.', 'Lao Tzu'],
  ['Knowing others is intelligence; knowing yourself is true wisdom.', 'Lao Tzu'],
  ['Well done is better than well said.', 'Benjamin Franklin'],
  ['Energy and persistence conquer all things.', 'Benjamin Franklin'],
  ['It always seems impossible until it’s done.', 'Nelson Mandela'],
  ['Strength does not come from winning. Your struggles develop your strengths.', 'Arnold Schwarzenegger'],
  ['The last three or four reps is what makes the muscle grow.', 'Arnold Schwarzenegger'],
  ['Everybody wants to be a bodybuilder, but nobody wants to lift no heavy-ass weights.', 'Ronnie Coleman'],
  ['Hard work beats talent when talent doesn’t work hard.', 'Tim Notke'],
  ['Discipline is choosing between what you want now and what you want most.', ''],
  ['Small daily improvements are the key to staggering long-term results.', ''],
  ['The best time to plant a tree was 20 years ago. The second best time is now.', ''],
  ['Chop your own wood and it will warm you twice.', 'Henry Ford']
];
const STOICS = WISDOM.filter(([, , fits]) => fits);
// Short true things about Exodia, every third line, so a wait teaches something. Each is checked against the app.
const TIPS = [
  'Say 3 sets and Exodia adds three.',
  'Hold a day to edit it.',
  'Paused and close-grip sets count for your bench too.',
  'Type /feedback to tell Marcus anything.',
  'Tap a lift’s name to open its chart in Trends.',
  'Import a Strong, Hevy or StrengthLog export from Add your data.',
  'Hit push, pull, legs, arms and move in 10 days for Exodia.',
  'Say “last Friday” and it lands on that day.',
  'Say “at 8” after a set and it keeps the RPE.',
  'Heavy means a top set at least 80% of your best.',
  'Any language works. Lifts are saved in English.',
  'Type /help to see what Exodia understands.',
  'Paste a whole week of notes at once. Each day lands on its own date.',
  'Mark warm-ups and they stay out of your bests.',
  'Typing help, feedback or / shows the commands.',
  'Type /note and a few words, or tap the pencil on a day, to add a note.',
  'e1RM uses Brzycki up to 10 reps, Epley above.',
  'The bar under a lift compares your last 10 weeks with your best.',
  'Add your bodyweight in Trends to see your strength level.',
  'Tap a point on a chart to see that day’s top set.',
  'Your log syncs to every device on your link.',
  'Download a backup of everything in Settings.'
].map((tip) => ({ tip }));
const shuffled = (list) => list.map((item) => [Math.random(), item]).sort((first, second) => first[0] - second[0]).map(([, item]) => item);
// In threes: one of its own lines, a tip, a quote.
const THINK_ORDER = (() => {
  const lines = shuffled(THINKING);
  const tips = shuffled(TIPS);
  const quotes = shuffled(WISDOM);
  return tips.flatMap((tip, index) => [lines[index % lines.length], tip, quotes[index % quotes.length]]);
})();
// Every time Exodia starts thinking it opens on one of its own lines ("Pondering…") and holds it a full beat before
// the first tip, instead of picking up wherever the last message left off.
let thinkStep = 0;
let thinkIdle = true;
let thinkSince = 0;
// A short line stays 1.6 s, so even a quick answer gets to its tip; a tip or quote stays long enough to read it
// calmly (5.5–9 s by its length).
const thinkBeat = () => {
  const line = THINK_ORDER[thinkStep % THINK_ORDER.length];
  return typeof line === 'string' ? 1600 : Math.min(9000, Math.max(5500, 2500 + (line.tip || line[0]).length * 55));
};
// sub: the small line under a progress note ("Reading the file…") skips the own lines, which would only repeat it.
const thinkText = (sub = false) => {
  if (thinkIdle) {
    thinkIdle = false;
    thinkStep = Math.ceil(thinkStep / 3) * 3;
    thinkSince = Date.now();
  }
  let line = THINK_ORDER[thinkStep % THINK_ORDER.length];
  if (sub && typeof line === 'string') line = THINK_ORDER[(thinkStep + 1) % THINK_ORDER.length];
  if (typeof line === 'string') return esc(line);
  if (line.tip) return hintHtml(line.tip);
  return `“${esc(line[0])}”${line[1] ? ` <span class="thinkWho">${esc(line[1])}</span>` : ''}`;
};
// One look from the first moment: the hand and its clay line, with what's happening ("Reading the file…") while there
// is something to say and a tip under it, then the thinking lines, in the same place, so nothing swaps style halfway.
const writingLine = (progress = '') => `<span class="ghostHead">${exoSpin}${progress ? `<span class="ghostStack"><span class="ghostText">${esc(progress)}</span><span class="ghostText thinkLine thinkSub">${thinkText(true)}</span></span>` : `<span class="ghostText thinkLine">${thinkText()}</span>`}</span>`;
// While anything is being written, move every thinking line on together, with a soft fade between.
setInterval(() => {
  const shown = [...document.querySelectorAll('.thinkLine')];
  if (!shown.length) {
    thinkIdle = true;
    return;
  }
  if (Date.now() - thinkSince < thinkBeat()) return;
  thinkSince = Date.now();
  thinkStep += 1;
  shown.forEach((line) => {
    const next = thinkText(line.classList.contains('thinkSub'));
    if (line.dataset.said === next) return;
    line.dataset.said = next;
    line.classList.add('swap');
    setTimeout(() => {
      line.innerHTML = next;
      line.classList.remove('swap');
    }, 220);
  });
}, 250);
// How many rows to show while a note is read: "3x5" or "3 sets" is 3, "100x5" one set each, a line per set otherwise.
const guessSets = (text) => {
  const words = String(text || '');
  let count = 0;
  for (const match of words.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:x|×|by)\s*(\d+)/gi)) count += Number(match[1]) <= 10 && !/[.,]/.test(match[1]) ? Number(match[1]) : 1;
  for (const match of words.matchAll(/(\d+)\s*(?:sets?|set of|rounds?)\b/gi)) count += Number(match[1]);
  if (!count) count = words.split(/\n|,|;|\bthen\b/i).filter((part) => /\d/.test(part)).length;
  return Math.max(1, Math.min(6, count || 2));
};
const saidQuote = (item) => (item.text && item.text !== 'Voice note' ? `<span class="ghostSaid">“${esc(item.text.length > 160 ? `${item.text.slice(0, 157)}…` : item.text)}”</span>` : '');
// A file import runs on this phone, part by part, so it says how far it is, roughly how long is left, and to keep
// Exodia open (closing it stops the reading). A typed note just lands by itself.
const importLeft = (item) => {
  const { index = 0, total = 1 } = item.parts || {};
  if (total < 2 || index < 1) return total > 2 ? 'This can take a few minutes.' : 'This can take a minute.';
  const minutes = Math.max(1, Math.round((((Date.now() - item.started) / index) * (total - index)) / 60000));
  return `About ${minutes} min left.`;
};
const pendingHint = (item, tag) => {
  if (!item.import) return `<${tag} class="ghostHint">Exodia is on it in the background.</${tag}>`;
  const { index = 0, total = 1 } = item.parts || {};
  // The bar grows from where it was to the new part, also when the page draws again meanwhile.
  const width = Math.round((index / total) * 100);
  if (item.barTo !== width) Object.assign(item, { barFrom: item.barTo ?? 0, barTo: width, barAt: Date.now() });
  const from = Date.now() - item.barAt < 600 ? item.barFrom : width;
  const bar = total > 1 ? `<span class="importBar" aria-hidden="true"><i style="--from:${from}%;width:${width}%"></i></span>` : '';
  return `${bar}<${tag} class="ghostHint importHint">${importLeft(item)} <b>Keep Exodia open</b> until it's done; you can keep using it.</${tag}>`;
};
const pendingSeen = new WeakSet();
const pendingStill = (item) => (pendingSeen.has(item) ? ' still' : (pendingSeen.add(item), ''));
const renderPending = (item = {}) => `<div class="ghost${item.later ? ' later' : ''}${pendingStill(item)}" role="status">${saidQuote(item)}${item.later ? '<span class="ghostText">Exodia is on it in the background · lands by itself</span>' : writingLine(item.progress || '')}${item.later ? '' : `<span class="ghostRows" aria-hidden="true"><span class="ghostName" style="--at:0ms"><i></i></span>${Array.from({ length: guessSets(item.text) }, (_, index) => index + 1).map((row) => `<span class="ghostRow setRow" style="--at:${Math.min(row, 4) * 200}ms"><i></i><b class="roll tickKg num" data-max="${row % 2 ? 140 : 100}">0</b><span class="tickX">×</span><b class="roll tickReps num" data-max="${row % 2 ? 8 : 12}">0</b><b class="roll tickE1 num" data-max="${row % 2 ? 180 : 130}">0</b></span>`).join('')}</span>${pendingHint(item, 'span')}`}</div>`;
// What is on its way to a day: being read right now, or waiting in the background for the AI.
// While a note is read, the waiting rows' kg, reps and e1RM count up fast and accelerating, over and over, in the
// real columns; the real row replaces them the moment the answer lands.
setInterval(() => {
  if (reducedMotion.matches) return;
  for (const tick of document.querySelectorAll('.ghostRow .roll')) {
    const max = Number(tick.dataset.max) || 100;
    let value = tick.dataset.v === undefined ? Math.random() * max * 0.6 : Number(tick.dataset.v);
    value = value >= max ? 0 : Math.min(max, value + Math.max(1, value * 0.16));
    tick.dataset.v = value;
    tick.textContent = Math.round(value);
  }
}, 55);
const inFlight = () => [...view.pending, ...laterJobs().filter((job) => !ownHeld(job)).map((job) => ({ date: job.date, known: job.known, text: job.heard || job.said, later: true }))];

// A day with gym lifts starts with 30 minutes of accessories (Marcus, 22 Dec). Only cycling, a walk, or bodyweight work
// that needs no gym starts with none, also on old days saved with the 30 nobody picked. accPicked: chosen by hand.
const gymDay = (session) => session.exercises.some((exercise) => !shownBodyweight(exercise.name) || exercise.sets.some((set) => Number(set.kg) > 0));
const accessoriesOf = (session) => (gymDay(session) ? session.accessories ?? 30 : session.accPicked || session.accessories !== 30 ? session.accessories ?? 0 : 0);

// A redraw builds the day again, which started its land bounce and glow over: each one carries how far along it is,
// so it plays once, however many redraws happen (Marcus, 28 Nov: the bounce played twice).
const animSince = () => { const now = Date.now(), ago = (at) => (at ? Math.min(9999, now - at) : 0);
  return ` style="--landSince:-${ago(view.fresh?.at)}ms;--glowSince:-${ago(view.glowAt)}ms"`; };
const glowFor = (items) => {
  view.glow = new Map();
  view.glowAt = Date.now();
  for (const { date, name } of items) {
    if (!view.glow.has(date)) view.glow.set(date, new Set());
    view.glow.get(date).add(name || '*');
  }
  clearTimeout(view.glowTimer);
  view.glowTimer = setTimeout(() => {
    view.glow = null;
    for (const element of document.querySelectorAll('.glow')) element.classList.remove('glow');
  }, 5200); // long enough to see what just came in and tap it to change it (Marcus, 28 Nov)
};
const glowing = (date, name) => {
  const names = view.glow?.get(date);
  return Boolean(names && (!name || names.has('*') || names.has(name)));
};

const KINDS = { legs: 'Leg day', pull: 'Pull day', push: 'Push day', arms: 'Arm day' };
// What the cardio was (Football, Cycling), or plain Cardio when nobody said.
const cardioLabel = (session) => movementName(session.cardioName);
// Each cardio you name keeps its own row (Bike 20 minutes, Football 1 hour) while session.cardio stays the day's
// total, which is what the Move goal counts. Days from before parts existed, or whose total changed somewhere else,
// are read back into parts that add up to the total.
// A distance you said ("swam 500 meters", "bike 90 km") stays on its row as metres. guess: the time was not said,
// only worked out from the distance, so the row shows the distance alone; the minutes still count as cardio.
// effort: how hard it felt in percent (optional, 10–100), the way people say "football at 80%".
// A ride shows both (Marcus, 1 Jan: "If I say a time, then show the distance. If I say the distance, then show both"): what you didn't
// say has ~ in front. aboutTime: the guessed time is shown too; aboutMeters: about how far your minutes took you. Neither is ever a
// distance or time you said, so speeds, longest and friends don't count them. Rides from before 1 Jan have neither and stay as they were.
const rideMeters = (part) => Math.max(1, Math.round(part.minutes / ridePace(part.effort) * 10)) * 100;
const rideBoth = (part) => {
  if (part.name !== 'Cycling') return part;
  if (part.meters) return part.guess && part.aboutTime ? { ...part, minutes: Math.min(600, Math.max(1, Math.round(part.meters / 1000 * ridePace(part.effort)))) } : part;
  return part.aboutMeters ? { ...part, aboutMeters: rideMeters(part) } : part;
};
// What a note said you did, as a row: used for the day and for the words that say what was added.
const cardioSaid = (result) => rideBoth({ name: movementName(result.cardioName), minutes: Number(result.cardioMinutes), meters: result.cardioMeters, guess: result.cardioGuess, effort: result.cardioEffort, aboutTime: true, aboutMeters: 1 });
// More of the same activity on one row.
const addFar = (same, more) => {
  if (same.aboutMeters || more.aboutMeters) same.aboutMeters = (same.aboutMeters || rideMeters(same)) + (more.aboutMeters || rideMeters(more));
  same.minutes += more.minutes;
  if (more.meters) { same.meters += more.meters; same.guess = Boolean(same.guess && more.guess); same.aboutTime = Boolean(same.aboutTime || more.aboutTime); }
};
const cardioFar = (part) => ({
  ...(Number(part.meters) > 0 ? { meters: Math.round(Number(part.meters)), ...(part.guess ? { guess: true, ...(part.aboutTime && part.name === 'Cycling' ? { aboutTime: true } : {}) } : {}) } : Number(part.aboutMeters) > 0 && part.name === 'Cycling' ? { aboutMeters: Math.round(Number(part.aboutMeters)) } : {}),
  ...(Number(part.effort) >= 10 && Number(part.effort) <= 100 ? { effort: Math.round(Number(part.effort)) } : {}),
});
const humanMeters = (meters) => (meters < 1000 ? `${meters} m` : `${Math.round(meters / 100) / 10} km`);
// From an hour on a ride with both is said short (2 h 27 min), or it runs off a phone's edge.
const rideTime = (part) => (part.minutes >= 60 && (part.aboutMeters || part.aboutTime) ? clockMinutes(part.minutes) : humanMinutes(part.minutes));
const cardioAmount = (part) => `${Number(part.meters) > 0 ? `${humanMeters(Math.round(Number(part.meters)))}${part.guess && !part.aboutTime ? '' : ` · ${part.guess ? '~' : ''}${rideTime(part)}`}` : `${part.aboutMeters ? `~${humanMeters(part.aboutMeters)} · ` : ''}${rideTime(part)}`}${part.effort ? ` at ${part.effort}%` : ''}`;
// Swimming is counted in metres and paced per 100 m; everything else in km.
const swims = (name) => /swim|simn/i.test(name);
// Editing a cardio row: distance and effort sit next to the minutes, both optional (empty is fine).
const cardioMore = (session, part, index) => {
  const swim = swims(part.name);
  const far = part.meters ? (swim ? part.meters : Math.round(part.meters / 10) / 100) : '';
  return `<input class="pill num cardioMin" inputmode="decimal" value="${far}" placeholder="${swim ? 'm' : 'km'}" data-cardio-date="${session.date}" data-index="${index}" data-cardio-field="distance" aria-label="${esc(part.name)} distance in ${swim ? 'metres' : 'km'}"><span class="unit">${swim ? 'm' : 'km'}</span><input class="pill num cardioMin" inputmode="numeric" value="${part.effort || ''}" placeholder="effort" data-cardio-date="${session.date}" data-index="${index}" data-cardio-field="effort" aria-label="${esc(part.name)} effort in percent"><span class="unit">%</span>`;
};
const cardioParts = (session) => {
  const total = Number(session.cardio) || 0;
  if (!total) return [];
  // Rows saved before it was called Movement still say Cardio; they read back as Movement.
  const parts = (session.cardioParts || []).filter((part) => Number(part.minutes) > 0).map((part) => ({ name: movementName(part.name), minutes: Number(part.minutes), ...cardioFar({ ...part, name: movementName(part.name) }) }));
  const sum = parts.reduce((all, part) => all + part.minutes, 0);
  if (!parts.length || sum > total) return [{ name: cardioLabel(session), minutes: total }];
  if (sum < total) parts.push({ name: parts.length ? 'Movement' : cardioLabel(session), minutes: total - sum });
  return parts;
};
const setCardioParts = (session, parts) => {
  const kept = parts.filter((part) => Number(part.minutes) > 0).map((part) => ({ name: part.name || 'Movement', minutes: Math.round(Number(part.minutes)), ...cardioFar(part) }));
  session.cardio = kept.reduce((all, part) => all + part.minutes, 0);
  if (kept.length > 1 || kept[0]?.meters || kept[0]?.aboutMeters || kept[0]?.effort) session.cardioParts = kept;
  else delete session.cardioParts;
  if (kept[0] && !/^(cardio|movement)$/i.test(kept[0].name)) session.cardioName = kept[0].name;
  else delete session.cardioName;
};
// Another day's cardio joins this day's: the same activity adds up in one row, anything else keeps its own row and name.
const joinCardio = (session, more) => {
  const parts = cardioParts(session);
  for (const part of more) {
    const same = parts.find((one) => one.name === part.name && Boolean(one.meters) === Boolean(part.meters) && (one.effort || 0) === (part.effort || 0));
    if (same) addFar(same, part);
    else parts.push({ ...part });
  }
  setCardioParts(session, parts);
};
// A day of only movement is named by what you did, the longest first, two names at most as on a day of lifts (Marcus, 2 Jan: "how is
// this day called only cycling", with 4 minutes of cycling and 1 hour 30 of hiking). Time without a name only counts when nothing has one.
const movementKind = (session) => {
  const time = new Map();
  for (const { name, minutes } of cardioParts(session)) time.set(name, (time.get(name) || 0) + minutes);
  const names = [...time.keys()].sort((a, b) => time.get(b) - time.get(a)), named = names.filter((name) => name !== 'Movement');
  return (named.length ? named : names).slice(0, 2).join(' + ');
};
/* Two names and a long time don't fit the phone's line: there the time is short, as on a ride's row; on an opened day, where every row
   says its own, it goes before a name is cut (as the count of sets does, .dayTold) */
const headTime = (session, open) => {
  if (facesInHead() || session.label || !movementKind(session).includes(' + ')) return humanMinutes(session.cardio);
  return open ? `<span class="dayTold dayTimeGoes"><span>&#8203;</span><span>${clockMinutes(session.cardio)}</span></span>` : clockMinutes(session.cardio);
};
const kindPieces = (session) => [...new Set(session.exercises.filter((exercise) => validSets(exercise).length).map((exercise) => libraryEntry(exercise.name)?.piece).filter(Boolean))];
/* only what you lifted: Train together picks its kind by this one */
const liftKind = (session) => {
  if (session.label) return session.label[0].toUpperCase() + session.label.slice(1);
  const pieces = kindPieces(session);
  if (pieces.length === 1) return KINDS[pieces[0]];
  if (pieces.length > 1) return pieces.slice(0, 2).map((piece) => piece[0].toUpperCase() + piece.slice(1)).join(' + ');
  return session.cardio ? movementKind(session) : '';
};
/* The activity stands in the name of a day with lifts too, after them: Push + Cycling, the longest one (Marcus, 2 Jan, by card: "Yes, add it").
   Time nobody gave a name adds nothing. */
const dayKind = (session) => {
  const pieces = session.label || !session.cardio ? [] : kindPieces(session), did = pieces.length ? movementKind(session).split(' + ')[0] : '';
  return did && did !== 'Movement' ? [...pieces.slice(0, 2).map((piece) => piece[0].toUpperCase() + piece.slice(1)), did].join(' + ') : liftKind(session);
};

const dayPrKind = (session, name) => remember(`dayPr|${session.date}|${name}`, () => dayPrKindFresh(session, name), session.date); /* the same until your log changes */
const dayPrKindFresh = (session, name) => {
  const kinds = session.exercises.filter((exercise) => exercise.name === name).flatMap((exercise) => exercise.sets.map((set) => prKind(name, session.date, set)));
  return kinds.includes('max') ? 'max' : kinds.includes('est') ? 'est' : null;
};
const hasPr = (session, name) => Boolean(dayPrKind(session, name));

const dayRow = (lift, pr, kg, reps, e1rm) => `<span class="dayRow"><span class="dayLift">${esc(lift)}</span><span class="dayPr">${pr ? `<span class="prPill${pr === 'est' ? ' est' : ''}">PR</span>` : ''}</span><span class="dayKg">${kg}</span><span class="dayX">${kg && reps !== 'min' ? (/[s:]/.test(String(reps)) ? '·' : '×') : ''}</span><span class="dayReps${/:/.test(String(reps)) ? ' dayTime' : ''}">${reps}</span><span class="dayE1rm">${e1rm}</span></span>`;

// Who you trained with: on the computer after the kind of day ("Push + Pull"), open or closed, in the same spot; on the phone that
// line is full, so there they end the day's last line, under the e1RM (Marcus, 28 Dec: "end where it says 120", "after push + pull").
const facesInHead = () => desktopQuery.matches;
const daySummary = (session) => {
  const [first, ...rest] = topSets(session), faces = facesInHead() ? '' : withFaces(session.date);
  const second = rest.find(({ name }) => hasPr(session, name)) || rest[0];
  const others = [
    ...rest.filter((item) => item !== second).map(({ name }) => name),
    ...cardioParts(session).map((part) => `${part.name} ${cardioAmount(part)}`),
    ...(accessoriesOf(session) ? [`Accessories ${humanMinutes(accessoriesOf(session))}`] : [])
  ];
  const row = ({ name, set }) => {
    return dayRow(name, dayPrKind(session, name), setKgText(name, set), isHold(set) ? holdTime(set.sec) : set.reps, isHold(set) ? '' : e1rmCell(estimate(bodyLoad(name, set.kg), Number(set.reps) + repsInTank(set))));
  };
  // A cardio-only day already says what and how long in its header ("Football · 90 min").
  if (!first) return session.cardio ? '' : dayRow('Nothing logged yet', false, '', '', '');
  return `${row(first)}${second ? row(second) : ''}${others.length ? `<span class="dayLast"><span class="dayOthers">+ ${esc(others.join(', '))}</span>${faces}</span>` : faces}`;
};

// Days you hit Exodia get the small blue Exodia hand after the date, the same blue as in the Trends calendar.
let exodiaDayCache = { from: null, set: new Set() };
const exodiaDaySet = () => {
  const history = exodiaHistory();
  if (exodiaDayCache.from !== history) exodiaDayCache = { from: history, set: new Set(history.days || []) };
  return exodiaDayCache.set;
};
// A session's note on an opened day: tap the words and write, the same way as in any note (17h-write.js). + Note while editing
// puts the cursor in an empty one; left empty it is gone.
const dayNote = (session, editing) => {
  if (!session.note && !(editing && view.noteNew === session.date)) return '';
  const part = dayPart(session.date);
  return `<div class="dayNote"><span class="dayNoteLabel">Note</span><p class="dayWords" ${editable} role="textbox" aria-label="Note on ${dayLabel(session.date)}" data-day="${session.date}" data-ph="Write a note">${session.note ? lookShown(part, part.text, noteWords)(0, part.text.length) : ''}</p></div>${notesOn() ? dayPictures(session.date) : ''}`;
};
// An opened day says where you trained and for how long, when your gym app or Google Maps knows:
// "Gymmet Stockholm · in at 08:32 · 1 hour and 53 minutes".
// Who you trained with stands first in that line, also while you edit. Names that arrive while the day is open wait until
// you open it again, so nothing under your finger moves.
const openWith = new Map();
const dayVisit = (date, editing = false) => {
  const visit = editing ? null : visitOf(date), known = openWith.get(date) ?? trainedWith(date);
  openWith.set(date, known);
  const parts = [known.length ? `With ${everyoneWith(known)}` : '', ...(visit ? [visit.place !== 'Gym' ? visit.place : '', visit.time ? `in at ${visit.time}` : '', visit.minutes ? humanMinutes(visit.minutes) : ''] : [])].filter(Boolean);
  if (!parts.length) return '';
  return `<p class="dayVisit">${known.length && !facesInHead() ? `<span class="dayWith" aria-hidden="true" data-action="day-together" data-date="${date}">${facesOf(known)}</span>` : ''}${known.length ? `<button class="dayVisitWords" data-action="day-together" data-date="${date}">${esc(parts.join(' · '))}</button>` : `<span class="dayVisitWords">${esc(parts.join(' · '))}</span>`}</p>`;
};
const renderSession = (session) => {
  const pendings = inFlight().filter((pending) => pending.date === session.date && pending.known !== false);
  const open = view.open.has(session.date) || pendings.length > 0;
  const landing = view.fresh && view.fresh.date === session.date && view.fresh.isNew;
  const editing = view.editDay === session.date;
  if (!open) openWith.delete(session.date);
  return `<section class="card session${open ? ' open' : ''}${editing ? ' editing' : ''}${landing ? ' landing' : ''}${view.opening === session.date ? ' opening' : ''}${!open && glowing(session.date) ? ' glow' : ''}" id="session-${session.date}"${animSince()}>
    <div class="headRow">
      ${editing ? `<div class="head">
        <span class="headName dayDate">${dayLabel(session.date)}${exodiaDaySet().has(session.date) ? '<img class="dayHand" src="/logo-blue.png" alt="Exodia hit" title="You hit Exodia this day" draggable="false">' : ''}</span>
        <label class="sr" for="label-${session.date}">Name this day</label><input id="label-${session.date}" class="dayKindInput" placeholder="${esc(dayKind(session) || 'Name this day')}" value="${esc(session.label || '')}" data-day-label="${session.date}" autocomplete="off">${facesInHead() ? withFaces(session.date) : ''}
        <span class="meta num">${dayTonnes(session)}</span>
      </div>` : `<button class="head" data-action="toggle-session" data-date="${session.date}" aria-expanded="${open}">
        <span class="headName dayDate">${dayLabel(session.date)}${exodiaDaySet().has(session.date) ? '<img class="dayHand" src="/logo-blue.png" alt="Exodia hit" title="You hit Exodia this day" draggable="false">' : ''}</span>
        <span class="dayKind">${esc(dayKind(session))}${!open && !topSets(session).length && session.cardio && !facesInHead() ? esc(withWords(session.date)) : ''/* only cardio: there is no line below for the face */}</span>${facesInHead() ? withFaces(session.date) : ''}
        <span class="meta num">${!sessionSets(session) && session.cardio ? headTime(session, open) : open ? dayTonnes(session) : `<span class="dayTold"><span>${dayTonnes(session)}</span><span>&nbsp;· ${setCount(sessionSets(session))}</span></span>`}</span>
      </button>`}
      ${!editing && undoDay() === session.date ? '<button class="dayUndo" data-action="added-undo">Undo</button>' : ''}
      ${open ? `<button class="editBtn${editing ? ' done' : ''}" data-action="edit-day" data-date="${session.date}" aria-label="${editing ? 'Done' : `Edit ${dayLabel(session.date)}`}">${editing ? `<span class="roundBtn send">${doneIcon()}</span>` : ICONS.pencil}</button>` : ''}
      <button class="chevBtn" data-action="toggle-session" data-date="${session.date}" aria-label="${open ? 'Collapse' : 'Expand'} ${dayLabel(session.date)}">${ICONS.chev}</button>
    </div>
    ${open ? `${dayVisit(session.date, editing)}${editing ? '' : daySpots(session.date)}` : ''}
    ${open && editing && view.menuEnter ? '<span class="editHint" aria-hidden="true"></span>' : ''}
    ${open ? `
      ${session.exercises.map((exercise, index) => renderExercise(session, exercise, index)).join('')}
      ${pendings.map(renderPending).join('')}
      ${cardioParts(session).map((part, index) => `<div class="swipe"><button class="swipeDel" tabindex="-1" data-action="remove-cardio" data-date="${session.date}" data-index="${index}" aria-label="Delete ${esc(part.name)}">Delete</button><div class="cardio swipeFace">${editing ? `<button class="minus" data-action="remove-cardio" data-date="${session.date}" data-index="${index}" aria-label="Delete ${esc(part.name)}"></button>` : ''}<span>${esc(part.name)}</span>${editing ? `<span class="cardioEdit"><input class="pill num cardioMin" inputmode="numeric" value="${part.minutes}" placeholder="min" data-cardio-date="${session.date}" data-index="${index}" aria-label="${esc(part.name)} minutes"><span class="unit">min</span>${featureOn('cardio') ? cardioMore(session, part, index) : ''}</span>` : `<button class="meta num cardioTime" data-action="edit-day" data-date="${session.date}" aria-label="Change ${esc(part.name)} time">${cardioAmount(part)}</button>`}<button class="rowX" data-action="remove-cardio" data-date="${session.date}" data-index="${index}" aria-label="Delete ${esc(part.name)}">×</button></div></div>`).join('')}
      ${dayNote(session, editing)}
      <div class="dayActions">
        <span class="dayAdd">${session.exercises.length && !editing ? `<button class="textBtn" data-action="add-set" data-date="${session.date}" data-exercise="${session.exercises.length - 1}">+ Set</button>` : ''}<button class="textBtn" data-action="open-composer" data-date="${session.date}">+ Exercise</button>${editing ? `<button class="textBtn" data-action="add-note" data-date="${session.date}">+ Note</button>` : ''}</span>
        <span class="dayAccLabel">Accessories</span>${[[10, '10 min'], [30, '30 min'], [60, '1 hour']].map(([minutes, label]) => `<button class="chip" data-action="accessories" data-date="${session.date}" data-minutes="${minutes}" aria-pressed="${accessoriesOf(session) === minutes}" aria-label="Accessories ${label}"><span class="chipFace">${label}</span></button>`).join('')}
      </div>
      ${editing ? `<span class="dayMore"><button class="textBtn" data-action="log-day" data-date="${session.date}">Open in Log</button><button class="textBtn" data-action="move-open" data-date="${session.date}" aria-expanded="${view.moveDay === session.date}">Move</button>${earthOn() ? `<button class="textBtn" data-earth="${session.date}">Sunlight</button>` : ''}<button class="deleteDay" data-action="delete-day" data-date="${session.date}" aria-label="Delete this whole day">${ICONS.trash}</button></span>` : ''}
      ${editing && view.moveDay === session.date ? `<div class="dayMenu enter">
      <p class="dayMenuLabel">Move to</p>
      <div class="days scroll moveDays">${Array.from({ length: 21 }, (unused, index) => addDays(todayIso(), -index)).filter((iso) => iso !== session.date).map((iso) => `<button class="chip" data-action="move-day" data-date="${session.date}" data-to="${iso}"><span class="chipFace">${dayLabel(iso)}</span></button>`).join('')}<label class="chip pickDate"><span class="chipFace">${ICONS.calendar || ''}Pick a date</span><input type="date" max="${todayIso()}" value="${session.date}" data-move-from="${session.date}" aria-label="Move ${dayLabel(session.date)} to a date"></label></div>
    </div>` : ''}` : `<div class="daySummary num" data-action="toggle-session" data-date="${session.date}">${daySummary(session)}${session.note ? `<span class="dayNoteMark"><span class="dayNoteLabel">Note</span><span class="dayNoteText">${esc(session.note)}</span></span>` : ''}</div>`}
  </section>`;
};

// A card for what's on its way fades in once, then holds its size and look on every redraw until the answer lands
// (it used to replay its entrance each time the page drew).
const ghostSeen = new WeakSet();
const ghostIn = (items) => {
  const first = items.some((item) => !ghostSeen.has(item));
  items.forEach((item) => ghostSeen.add(item));
  return first ? ' ghostIn' : '';
};
let dayCards = new Map(); /* every day's card as this redraw wrote it, for drawHome (14-render) */
const listWithGhosts = (sessions) => {
  dayCards = new Map();
  const known = inFlight().filter((pending) => pending.known !== false);
  const ghostDates = [...new Set(known.map((pending) => pending.date))].filter((date) => !sessions.some((session) => session.date === date));
  const ghosts = ghostDates.map((date) => ({ date, html: `<section class="card session open${ghostIn(known.filter((pending) => pending.date === date))}" id="session-${date}"><div class="head"><span class="headName">${dayLabel(date)}</span></div>${known.filter((pending) => pending.date === date).map(renderPending).join('')}</section>` }));
  const unsure = inFlight().filter((pending) => pending.known === false);
  return (unsure.length ? `<section class="card session open incoming${ghostIn(unsure)}" id="session-incoming">${unsure.map(renderPending).join('')}</section>` : '') + [...sessions.map((session) => { const html = renderSession(session); dayCards.set(`session-${session.date}`, html); return { date: session.date, html }; }), ...ghosts]
    .sort((first, second) => second.date.localeCompare(first.date))
    .map((item) => item.html)
    .join('');
};

const quickStart = () => `<p class="empty">Tap a lift to log it, or say or type what you did in the box below.</p>${quickAdd()}`;

const fullExodia = () => exodiaActive();
const exodiaHit = () => Boolean(view.devHit) || fullExodia();


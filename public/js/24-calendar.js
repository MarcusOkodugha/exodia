// One calendar for everything: the squares of Every session (08-settings.js) also carry your notes and to-dos, and the day
// you open under them shows it all: training, notes, to-dos and the sun, each folded or open as you left it.
// Here: what a day holds, that day's folds, and the way there from a note. Only with the notes or the Earth on (betas).
const sharedOn = () => notesOn() || earthOn();
// Notes by day: a note on the day it belongs to (noteOn in 17a-plans.js), every day of a longer one. A to-do on the day it was
// written and on its day.
let dayNotesWere = { key: '', days: new Map() };
const dayNotes = () => {
  if (!notesOn()) return new Map();
  openNotes();
  const key = `${notesStamp}|${view.unlocked}|${NOTES_KEY()}`;
  if (dayNotesWere.key === key) return dayNotesWere.days;
  const days = new Map(), put = (iso, note) => { if (!days.has(iso)) days.set(iso, new Set()); days.get(iso).add(note); };
  for (const note of seenNotes()) {
    const on = noteOn(note);
    for (let day = on.iso, left = 62; day <= on.to && left; day = addDays(day, 1), left -= 1) put(day, note);
    if (!note.due || note.place !== 'todo') continue;
    const from = isoOf(note.due), to = note.until ? isoOf(note.until) : from;
    for (let day = from, left = 62; day <= to && left; day = addDays(day, 1), left -= 1) put(day, note);
  }
  /* a trip is on every day you were away */
  for (const { note, from, to } of allTrips().list) if (note) for (let day = from, left = 62; day <= to && left; day = addDays(day, 1), left -= 1) put(day, note);
  dayNotesWere = { key, days };
  return days;
};
const trainedDays = () => remember('trainedDays', () => new Set(state.sessions.filter((session) => session.exercises.length || session.cardio).map((session) => session.date)));
const dayHas = (iso) => ({ trained: trainedDays().has(iso) || Boolean(visitOf(iso)), notes: dayNotes().get(iso)?.size || 0 });
const notesCount = (many) => `${many} ${many === 1 ? 'note' : 'notes'}`;
const dayWords = (iso) => { const { trained, notes } = dayHas(iso), session = sessionFor(iso); return [trained ? `${(session && dayKind(session)) || 'Trained'}${withWords(iso)}` : '', notes ? notesCount(notes) : ''].filter(Boolean).join(' · '); };
// How far the calendar runs past today: to the last thing you have coming up, at most a year.
const calendarEnd = (today) => [...dayNotes().keys()].filter((iso) => iso > today && iso <= addDays(today, 364)).sort().at(-1) || today;

// ----- The day under the calendar -----
view.dayFolds ||= { notes: true, todo: true, sun: false };
const dayFold = (part, name, count, inside) => { const open = view.dayFolds[part]; return `<div class="dayFold${open ? ' open' : ''}"><button class="topicHead" data-day-fold="${part}" aria-expanded="${open}"><span>${name}</span><span class="topicCount num">${count}</span>${ICONS.chevRight}</button>${open ? `<div class="dayFoldIn">${inside()}</div>` : ''}</div>`; };
// The six weeks of light before a day, a bar a day, in clay the days you trained.
const SUN_WEEKS = 42;
const sunBefore = (date, moment) => {
  const days = Array.from({ length: SUN_WEEKS }, (_, index) => addDays(date, index - SUN_WEEKS + 1)), long = days.map((day) => sunDay(day).minutes);
  const apart = long.at(-1) - long[0], gap = Math.abs(apart), size = gap >= 60 ? hoursMinutes(gap) : `${gap} min`;
  return `<div class="sunWeeks" role="img" aria-label="Daylight in the six weeks before">${days.map((day, index) => `<i${dayHas(day).trained ? ' class="on"' : ''} style="height:${(long[index] / 1140 * 100).toFixed(1)}%"></i>`).join('')}</div>
    <p class="sunSaid"><span>${size} ${apart < 0 ? 'less' : 'more'} than six weeks before</span><span class="sunKey"><i></i>Trained</span></p>
    <button class="textBtn sunEarth" data-earth="${date}"${moment ? ` data-moment="${moment}"` : ''}>See it on the Earth</button>`;
};
const dayCard = (date, side = false) => {
  const logged = visitCard(side), notes = [...(dayNotes().get(date) || [])].sort((one, two) => noteOn(one).at - noteOn(two).at);
  const row = (note) => noteRow(note, [], !noteOnDay(note, date)), todo = notes.filter((note) => note.place === 'todo'), rest = notes.filter((note) => note.place !== 'todo');
  const written = notes.find((note) => note.id === view.dayNote && isoOf(note.at) === date) || notes.find((note) => isoOf(note.at) === date);
  return `<div class="dayAll">${logged || `<div class="visitHead dayAllHead"><span class="visitDate">${dayLabel(date)}</span><button class="visitClose" data-action="visit-close" aria-label="Close">×</button></div>${daySpots(date)}`}
    ${rest.length ? dayFold('notes', 'Notes', rest.length, () => rest.map(row).join('')) : ''}
    ${todo.length ? dayFold('todo', 'To do', todo.length, () => todo.map(row).join('')) : ''}
    ${earthOn() ? dayFold('sun', 'Sun', hoursMinutes(sunDay(date).minutes), () => sunBefore(date, written?.at)) : ''}
  </div>`;
};
// To a day on the calendar, from a note or the Earth. note: the one you came from, so the Earth opens on its minute.
// From the computer's right side the calendar there opens that day, and Home its training: no other page.
const dayGo = (date, note = null, side = false) => {
  if (view.brain) { if (!veilBusy) throughDark('out', () => { brainLeave(); dayGo(date, note); }); return; } /* out of the brain, through its dark */
  view.dayNote = note; view.visitOpen = date;
  if (note) view.dayFolds.sun = true;
  view.calAll = view.calAll && date <= todayIso();
  if (side) { if (view.route === 'home' && dayTraining(date)) homeDay(date); view.aside = null; view.musclePick = null; asideDraw(0); const right = document.querySelector('.right'), head = right?.querySelector('.calHead'); if (head) right.scrollTop = head.getBoundingClientRect().top - right.getBoundingClientRect().top - 24; return; }
  view.scrollTo = { route: 'trends', sel: '.trendsPage .calHead' };
  if (view.route === 'trends') render(); else location.hash = '#/trends';
};
// After a redraw. New on the screen: the strip stands at today, with what is coming up to the right of it. Sent to a day:
// that day is in the middle.
const calendarPlace = (strip, isNew) => {
  if (!sharedOn()) return;
  const picked = strip.querySelector('.calDay.picked');
  if (picked && view.calCentred !== view.visitOpen) {
    const one = picked.getBoundingClientRect(), all = strip.getBoundingClientRect();
    if (isNew || one.left < all.left || one.right > all.right) strip.scrollLeft += one.left + one.width / 2 - all.left - all.width / 2;
  } else if (isNew) {
    const now = strip.querySelector('.calDay.now');
    if (now) strip.scrollLeft += Math.min(0, now.getBoundingClientRect().right + 34 - strip.getBoundingClientRect().right);
  }
  view.calCentred = view.visitOpen;
};
document.addEventListener('click', (event) => {
  const fold = event.target.closest?.('[data-day-fold]'), day = event.target.closest?.('[data-day-go]');
  if (!fold && !day) return;
  event.preventDefault(); event.stopImmediatePropagation();
  if (day && view.brain && !view.brain.body && !earth && doorsOn() && day.dataset.note) { const note = brainNotes().find((one) => one.id === day.dataset.note); if (note) { timeVisit(day.dataset.dayGo, note); return; } } /* in Mind the day comes to you: when, where and what else (Marcus, 28 Dec) */
  if (day) { dayGo(day.dataset.dayGo, day.dataset.note || null, Boolean(view.route !== 'trends' && asideFits() && day.closest('.right'))); return; }
  const part = fold.dataset.dayFold;
  view.dayFolds[part] = !view.dayFolds[part];
  render();
  if (view.dayFolds[part]) growIn(document.querySelector(`[data-day-fold="${part}"] + .dayFoldIn`));
}, true);

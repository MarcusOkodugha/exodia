// The morning brief (beta `morning`): one tap on Home, beside the date, opens what to do today and a memory, with moving
// sand behind them (public/sand.js, in a worker). It asks no AI: the memory is the one 31-memory.js picks on the
// phone, and a locked note is never in it, also when you have unlocked your notes. Nothing in it moves by itself but the sand:
// what is on it is decided when it opens, and a to-do you tick stays where it is.
const briefOn = () => featureOn('morning') && notesOn();
const briefButton = () => (briefOn() ? '<button class="briefBtn" data-brief-open>Morning brief</button>' : '');
let brief = null; // { box, day, sand, ids } while it is open

/* ---------- today ---------- */
// Dated today by the hour, then what should have been done, then the to-dos without a day, newest first.
const BRIEF_ROWS = 5;
const briefToday = () => {
  const today = todayIso(), open = notes.filter((note) => !note.locked && !note.done);
  const until = (note) => isoOf(note.until || note.due), timed = (note) => note.timed && isoOf(note.due) === today;
  const now = open.filter((note) => note.due && isoOf(note.due) <= today && until(note) >= today).sort((one, two) => Number(timed(two)) - Number(timed(one)) || one.due - two.due);
  const late = open.filter((note) => note.place === 'todo' && note.due && until(note) < today).sort((one, two) => two.due - one.due);
  const free = open.filter((note) => note.place === 'todo' && !note.due && !note.under).sort((one, two) => two.at - one.at);
  return [...now, ...late, ...free];
};
/* its first line; the day goes, since "tomorrow" was yesterday's word and the row says when */
const briefWords = (note) => { const first = note.text.trim().split('\n')[0]; return (note.due && first.replace(DUE, '').replace(/\s{2,}/g, ' ').replace(/^[\s,.:;–-]+|[\s,:;–-]+$/g, '')) || first; };
const briefRow = (note) => {
  const iso = note.due && isoOf(note.due), said = !note.due ? '' : iso === todayIso() ? (note.timed ? clock(note.due) : 'Today') : note.until && isoOf(note.until) >= todayIso() ? `Until ${shortDay(note.until)}` : `Since ${shortDay(note.due)}`;
  return `<div class="briefRow" data-id="${note.id}"><button class="briefSays" data-brief-go="${note.id}"><i style="--place:var(${placeOf(note.place).colour})"></i><span class="briefName">${esc(briefWords(note))}</span>${said ? `<span class="briefWhen num">${said}</span>` : ''}</button>${note.place === 'todo' && !note.until ? `<button class="plusDot noteTick" data-brief-done="${note.id}" aria-pressed="false" aria-label="Done"></button>` : '<b></b>'}</div>`;
};

/* ---------- a memory ---------- */
// The one memoryToday() picks (31-memory.js). With nothing old among your notes it is a day you trained: this very day in
// another year, else one of your best, the same one all day.
const briefDay = () => {
  const today = todayIso(), old = state.sessions.filter((session) => session.exercises.length && daysBetween(session.date, today) >= 80);
  const same = old.filter(({ date }) => date.slice(5) === today.slice(5)).at(-1), best = (session) => topSets(session).find(({ name }) => dayPrKind(session, name));
  if (same) return { session: same, best: best(same) };
  const order = old.map((session) => [fingerprint(`${today}${session.date}`).slice(-6), session]).sort(([one], [two]) => (one < two ? -1 : 1)).slice(0, 14).map(([, session]) => ({ session, best: best(session) }));
  return order.find((one) => one.best) || order[0] || null;
};
const briefPart = (ago, inside) => `<section class="briefPart"><h2><span>Memory</span><span class="briefWhen num">${ago}</span></h2>${inside}</section>`;
const briefMemory = () => {
  const memory = memoryToday(), day = memory ? null : briefDay();
  if (day) {
    const { session, best } = day, top = best || topSets(session)[0];
    return briefPart(agoSaid(session.date), `<button class="briefMemory" data-brief-day="${session.date}"><span class="briefText">${top ? `${esc(top.name)} ${setWords(top.name, top.set)}` : esc(dayKind(session) || 'Trained')}</span><span class="briefFrom num">${best ? 'Your best then · ' : ''}${whenSaid(session.date)}</span></button>`);
  }
  if (!memory) return '';
  const { note, file, ago, said } = memory, words = memoryWords(memory), bare = file && words === filesName(note.files);
  return briefPart(ago, `${file ? `<button class="notePic briefPic" data-file-open="${esc(file.id)}" data-note="${esc(note.id)}" aria-label="Open the picture" style="aspect-ratio:${picShape(file).toFixed(3)}"><note-pic data-file="${esc(file.id)}"></note-pic></button>` : ''}<button class="briefMemory" data-brief-go="${note.id}">${bare ? '' : `<span class="briefText${words.length > 170 || words.split('\n').length > 4 ? ' long' : ''}">${esc(words)}</span>`}<span class="briefFrom num">${placeOf(note.place).name} · ${said}</span></button>`);
};

/* ---------- the page ---------- */
const briefHtml = () => {
  openNotes();
  const list = briefToday(), shown = list.slice(0, list.length === BRIEF_ROWS + 1 ? BRIEF_ROWS + 1 : BRIEF_ROWS), more = list.length - shown.length;
  return `<div class="briefIn"><header><p class="eyebrow">${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1 class="title">${greetingNow()}</h1></header>
    <div class="briefParts"><section class="briefPart"><h2><span>Today</span></h2>${shown.map(briefRow).join('') || '<p class="briefNone">Nothing to do today</p>'}${more ? `<button class="briefMore" data-brief-all>${more} more to do${ICONS.chevRight}</button>` : ''}</section>${briefMemory()}</div></div>`;
};
// Where the words are, so the sand steps back behind them.
const briefClear = () => (innerWidth > 900 ? { top: -100, clear: innerHeight * 2 } : { top: brief.box.querySelector('header').getBoundingClientRect().bottom, clear: brief.box.querySelector('.briefParts').getBoundingClientRect().top });
const briefSize = () => {
  if (!brief) return;
  for (const name of brief.box.querySelectorAll('.briefName')) name.classList.toggle('cut', name.scrollWidth > name.clientWidth + 1);
  const wide = innerWidth, high = innerHeight, side = wide > 900, { top, clear } = briefClear();
  /* on a phone between the greeting and the words, on a computer beside them */
  const size = side ? Math.min(high * 0.98, wide * 0.56) : Math.min(wide * 1.1, high * 0.6);
  brief.sand?.postMessage({ wide, high, size, x: side ? wide * 0.98 - size / 2 : wide / 2, y: side ? high / 2 : (top + clear) / 2, top, clear, sharp: Math.min(2, devicePixelRatio || 1), still: reducedMotion.matches });
};
const briefSand = () => {
  const canvas = brief.box.querySelector('canvas');
  try {
    const sand = new Worker('/sand.js'), drawn = canvas.transferControlToOffscreen(), colour = getComputedStyle(document.documentElement);
    brief.sand = sand;
    sand.onmessage = ({ data }) => { if (data.seen) canvas.classList.add('on'); };
    sand.onerror = () => {}; /* the plain dark does it */
    sand.postMessage({ canvas: drawn, day: Math.floor(Date.now() / DAY), colours: ['--bodySkin', '--levelBeginner', '--avatar3', '--levelBeginner', '--avatar2', '--bodySkin', '--avatar3', '--clay'].map((name) => (name === '--bodySkin' ? colour.getPropertyValue('--onRoom') : colour.getPropertyValue(name)).trim()) }, [drawn]);
    briefSize();
  } catch { /* the plain dark does it */ }
};
const briefShow = (scroll = 0) => {
  const box = document.createElement('div');
  box.className = 'brief'; box.tabIndex = -1; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Morning brief');
  box.innerHTML = `<canvas aria-hidden="true"></canvas>${briefHtml()}<button class="briefClose" data-brief-close aria-label="Close">${ICONS.close}</button>`;
  document.body.appendChild(box);
  brief = { box, day: todayIso(), sand: null, back: document.activeElement };
  document.getElementById('app').inert = true;
  body3d?.pause?.(true); /* the figure under it rests */
  barTint();
  briefSand(); box.querySelector('.briefIn').scrollTop = scroll;
  addEventListener('resize', briefSize); addEventListener('keydown', briefKey, true);
  box.focus({ preventScroll: true });
};
const briefOpen = () => {
  if (!briefOn() || brief || veilBusy) return;
  document.activeElement?.blur?.();
  throughDark('in', () => briefShow());
};
const briefGone = () => {
  removeEventListener('resize', briefSize); removeEventListener('keydown', briefKey, true);
  const { box, sand, back } = brief;
  sand?.terminate(); box.remove(); brief = null;
  document.getElementById('app').inert = false;
  barTint(); body3d?.pause?.(false); syncDock();
  if (back?.isConnected && back.id !== 'draft') back.focus?.({ preventScroll: true });
};
/* then: where the tap goes, changed in the same dark. While the smoke is still lifting it closes as soon as that is done: the tap is never lost. */
const briefClose = (then = null) => {
  if (!brief || brief.leaving) return;
  if (veilBusy) { clearTimeout(brief.soon); brief.soon = setTimeout(() => briefClose(then), 40); return; }
  brief.leaving = true;
  throughDark('out', () => { briefGone(); then?.(); });
};
const briefKey = (event) => {
  if (!brief || document.querySelector('.fileView')) return;
  if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); briefClose(); return; }
  if (event.key !== 'Tab') return;
  const stops = [...brief.box.querySelectorAll('button')], at = stops.indexOf(document.activeElement);
  event.preventDefault(); event.stopPropagation(); stops[(at + (event.shiftKey ? -1 : 1) + stops.length) % stops.length]?.focus();
};
// An update reloads Exodia out of sight: the brief comes back as it was. Left open overnight, it is the new day's.
const briefKept = () => (brief ? { scroll: brief.box.querySelector('.briefIn').scrollTop } : null);
const briefBack = (kept) => { if (kept && briefOn() && !brief) briefShow(kept.scroll); };
document.addEventListener('scroll', ({ target }) => { if (brief && target.classList?.contains('briefIn') && innerWidth <= 900) brief.sand?.postMessage(briefClear()); }, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !brief || brief.leaving || brief.day === todayIso()) return;
  brief.day = todayIso(); brief.box.querySelector('.briefIn').outerHTML = briefHtml(); briefSize();
});
document.addEventListener('click', (event) => {
  const hit = event.target.closest?.('[data-brief-open], [data-brief-close], [data-brief-done], [data-brief-go], [data-brief-day], [data-brief-all]');
  if (!hit) return;
  event.preventDefault(); event.stopImmediatePropagation();
  const { briefDone: done, briefGo: go, briefDay: day } = hit.dataset;
  if (hit.matches('[data-brief-open]')) briefOpen();
  else if (hit.matches('[data-brief-close]')) briefClose();
  else if (done) {
    noteAction('note-done', { dataset: { id: done } });
    const now = Boolean(notes.find((note) => note.id === done)?.done);
    hit.setAttribute('aria-pressed', now); hit.innerHTML = now ? ICONS.check : ''; hit.closest('.briefRow').classList.toggle('done', now);
  } else if (go) briefClose(() => noteAction('note-go', { dataset: { id: go } }));
  else if (day) briefClose(() => dayGo(day));
  else briefClose(() => { view.query = ''; view.notePlace = 'todo'; if (view.route === 'notes') render(); else location.hash = '#/notes'; });
}, true);

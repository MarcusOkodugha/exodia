// The morning brief (beta `morning`): one tap on Home, beside the date, opens what to do today and a memory, with moving
// sand behind them (public/sand.js, in a worker). It asks no AI: the memory is the one 31-memory.js picks on the
// phone, and a locked note is never in it, also when you have unlocked your notes.
// It is a page like every other (#/brief), with nothing of its own to learn (Marcus, 26 Dec: "I wanted maximum reuse, so you
// feel familiar"): the page's scroll, the swipe right back to Home of Trends, the top bar, the box, and the very rows of
// Notes (noteRow in 17b-notes.js) with their words you write in, their round tick and their Map button. Never give it a
// gesture, a row or a button of its own. Its own are only the sand, and what is on it: decided when you open it, so a to-do you
// tick stays where it is.
const briefOn = () => featureOn('morning') && notesOn();
/* Right after the date, as "Get your own" is (todayLine in 12-shell.js): never alone at the other edge (Marcus, 26 Dec: "it looks out of place"). */
const briefButton = () => (briefOn() ? ' · <button class="eyebrowLink briefBtn" data-brief-open>Morning brief</button>' : '');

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
const briefMemory = () => {
  const { id, ago } = view.brief.memory || {}, note = id && notes.find((one) => one.id === id && !one.locked);
  if (note) return briefPart('Memory', noteRow(note, [], true), ago);
  const day = id ? null : briefDay();
  if (!day) return '';
  const { session, best } = day, top = best || topSets(session)[0];
  return briefPart('Memory', `<button class="briefDay" data-day-go="${session.date}"><span class="briefText">${top ? `${esc(top.name)} ${setWords(top.name, top.set)}` : esc(dayKind(session) || 'Trained')}</span><span class="briefFrom num">${best ? 'Your best then · ' : ''}${whenSaid(session.date)}</span></button>`, agoSaid(session.date));
};

/* ---------- the page ---------- */
const briefPart = (name, inside, said = '') => `<h2 class="noteDay briefHead"><span>${name}</span>${said ? `<span class="noteTime num">${said}</span>` : ''}</h2>${inside}`;
// What is on it, as long as it is open. A to-do you write while you are here comes under the others.
const briefList = () => {
  openNotes();
  const list = briefToday().map(({ id }) => id);
  if (view.brief?.day !== todayIso()) {
    const memory = memoryToday(), shown = list.slice(0, list.length === BRIEF_ROWS + 1 ? BRIEF_ROWS + 1 : BRIEF_ROWS);
    view.brief = { day: todayIso(), at: Date.now(), ids: shown, more: list.length - shown.length, memory: memory && { id: memory.note.id, ago: memory.ago } };
  }
  const { brief } = view;
  for (const id of list) if (!brief.ids.includes(id) && notes.find((note) => note.id === id).at > brief.at) brief.ids.push(id);
  return brief.ids.map((id) => notes.find((note) => note.id === id)).filter((note) => note && !note.locked);
};
const renderBrief = () => {
  const list = briefList(), { more } = view.brief;
  return `<main class="page briefPage">
    <p class="eyebrow">${todayLine()}</p><h1 class="title">${greetingNow()}</h1>
    ${briefPart('Today', `${list.map((note) => noteRow(note, [], true)).join('') || '<p class="briefNone">Nothing to do today</p>'}${more ? `<button class="briefMore" data-brief-all>${more} more to do${ICONS.chevRight}</button>` : ''}`)}
    ${briefMemory()}
  </main>`;
};

/* ---------- the sand behind it ---------- */
let sandOf = null, sandPage = null; /* { canvas, worker, key } while the page is on the screen; the page it lies behind */
const sandPlace = () => {
  const page = document.querySelector('.briefPage');
  if (!sandOf || !page) return;
  if (page !== sandPage) { sandPage = page; sandSize.disconnect(); sandSize.observe(page); } /* a note opens: the page grows */
  /* faint behind the words, clear under the last of them */
  const { left, width } = page.getBoundingClientRect(), last = page.lastElementChild.getBoundingClientRect().bottom, high = innerHeight, side = desktopQuery.matches;
  const now = { wide: innerWidth, high, size: side ? Math.min(high * 0.96, width * 1.3) : Math.min(innerWidth * 1.1, high * 0.6), x: side ? left + width / 2 : innerWidth / 2, y: high / 2, top: last, clear: high * 9, sharp: Math.min(2, devicePixelRatio || 1), still: reducedMotion.matches };
  const key = JSON.stringify([now.wide, now.high, now.x, now.sharp, now.still]);
  sandOf.worker.postMessage(key === sandOf.key ? { top: now.top, clear: now.clear } : now); sandOf.key = key;
};
const sandSize = new ResizeObserver(() => sandPlace());
const briefRest = (rest) => { sandOf?.worker.postMessage({ rest }); };
const sandOn = () => {
  if (sandOf) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'briefSand'; canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  try {
    const worker = new Worker('/sand.js'), drawn = canvas.transferControlToOffscreen(), colour = getComputedStyle(document.documentElement);
    sandOf = { canvas, worker, key: '' };
    worker.onmessage = ({ data }) => { if (data.seen) canvas.classList.add('on'); };
    worker.onerror = () => {}; /* the plain dark does it */
    worker.postMessage({ canvas: drawn, day: Math.floor(Date.now() / DAY), colours: ['--onRoom', '--levelBeginner', '--avatar3', '--levelBeginner', '--avatar2', '--onRoom', '--avatar3', '--clay'].map((name) => colour.getPropertyValue(name).trim()) }, [drawn]);
  } catch { canvas.remove(); sandOf = null; } /* the plain dark does it */
};
const sandOff = () => { sandOf?.worker.terminate(); sandOf?.canvas.remove(); sandOf = sandPage = null; sandSize.disconnect(); };
// With every new page (route() in 19-inputs.js), in the same moment it is drawn: dark and sand on the brief, nothing left of them anywhere else.
const briefNow = () => {
  const here = view.route === 'brief';
  if (!here && !document.documentElement.classList.contains('sandy')) return;
  document.documentElement.classList.toggle('sandy', here);
  nightNow(); barTint();
  if (here) { sandOn(); sandPlace(); } else { sandOff(); view.brief = null; }
};
for (const type of ['scroll', 'resize']) addEventListener(type, () => { if (sandOf) sandPlace(); }, { passive: true });

/* ---------- in and out, through the same dark as Mind and the map ---------- */
let briefSoon = 0;
const briefLeave = (hash) => {
  clearTimeout(briefSoon);
  if (veilBusy) { briefSoon = setTimeout(() => briefLeave(hash), 40); return; } /* the dark is still on its way: the tap waits for it */
  if (view.route !== 'brief') return;
  throughDark('out', () => { location.hash = hash; });
};
document.addEventListener('click', (event) => {
  if (event.defaultPrevented) return;
  if (event.target.closest?.('[data-brief-all]')) { event.preventDefault(); event.stopImmediatePropagation(); mindGo({ sel: partOf('todo'), note: null }); return; } /* the rest is where your to-dos live */
  const link = view.route === 'brief' && !event.metaKey && !event.ctrlKey && event.target.closest?.('a[href^="#/"]');
  if (!link && !event.target.closest?.('[data-brief-open]')) return;
  event.preventDefault(); event.stopImmediatePropagation();
  if (!link) { if (briefOn() && !veilBusy) { document.activeElement?.blur?.(); throughDark('in', () => { location.hash = '#/brief'; }); } return; }
  if (link.getAttribute('href') !== '#/brief') briefLeave(link.getAttribute('href'));
}, true);

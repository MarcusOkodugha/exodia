'use strict';
// The mouse shows what a click shows, everywhere (Marcus, 28 Dec: "I don't have to click it. For everything I say, can we have hover?", "the
// same place with the same button, but in another place, you don't have it"). Rest on it and you see it, go away and it is as it was, click
// and it stays. One way for all of it: `restOn` for anything that lights up or opens beside, `SHOWS` for a tap that only changes what a card
// shows (18-actions.js does the same tap from the same line). Computer only; a phone has no mouse.
// Never for a tap that changes, saves, sends or takes you to another page, and never where the row under the mouse would move away.
// Every kind of tap stands in tools/clicks.json with which of these it is; tools/shows-check.cjs fails for one that is missing, for one that
// should show and doesn't, and when the mouse shows something else than the click.
// How quick (Marcus, 28 Dec: "the figure should react instantly. No latency. Super quick feeling"): a figure or brain shows what the mouse is on in the
// next picture (first: 0). Words and cards come after REST, so nothing flashes when you only cross the page; once one is shown the next ones come at
// once too, unless drawing one takes longer than a picture (took). Always the one under the mouse now, never one it has left.
const REST = 60, REST_AWAY = 240, REST_LONG = 12; /* ms: resting on it, gone from it, a picture. A mouse passing over a list never gets there, so it costs nothing */

/* ---------- resting on something ---------- */
// on: what the mouse rests on. key: which one it is, null for none here. show(key, element): shows it, null when the mouse is gone.
// stays: where the mouse may go meanwhile (what came up). can: false while it has to wait. lost: a redraw took it away, it comes again.
const rests = [];
const restOn = (one) => { const made = { away: REST_AWAY, first: REST, took: 0, stays: null, can: () => true, at: null, timer: 0, ...one }; rests.push(made); return made; };
const restAway = (one) => (asidePeek && one.stays?.includes('.asidePeek') ? PEEK_CROSS : one.away); /* the way over to the right side */
const restSet = (one, key, element) => { const from = performance.now(); one.at = key; one.show(key, element); if (key !== null) one.took = performance.now() - from; };
const restWait = (one, key) => (key === null ? restAway(one) : !mouseMoved ? REST_STILL : one.at === null ? one.first : one.first === 0 || one.took < REST_LONG ? 0 : REST);
const restTo = (one, key, element) => { /* the mouse is on this one now */
  if (key === null && one.at === null && !one.timer) return;
  clearTimeout(one.timer); one.timer = 0;
  if (key === one.at && !(element && one.lost?.())) return;
  const show = () => { one.timer = 0; if (key === null || (one.can() && element.isConnected)) restSet(one, key, element); }, wait = restWait(one, key);
  if (wait) one.timer = setTimeout(show, wait); else show();
};
const restLook = (target) => {
  for (const one of rests) {
    const element = desktopQuery.matches ? target?.closest?.(one.on) : null;
    restTo(one, element ? one.key(element) ?? null : one.at !== null && one.stays && target?.closest?.(one.stays) ? one.at : null, element);
  }
};
let restClick = null; /* where the mouse clicked: what a redraw puts under it shows nothing until the mouse itself moves */
document.addEventListener('pointerover', (event) => { if (event.pointerType !== 'mouse' || event.buttons || (restClick && Math.hypot(event.clientX - restClick[0], event.clientY - restClick[1]) < 2)) return; restClick = null; restLook(event.target); }, { passive: true });
document.addEventListener('pointermove', (event) => { if (restClick && event.pointerType === 'mouse' && Math.hypot(event.clientX - restClick[0], event.clientY - restClick[1]) >= 2) { restClick = null; restLook(event.target); } }, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { for (const one of rests) { clearTimeout(one.timer); one.timer = one.at === null ? 0 : setTimeout(() => { one.timer = 0; restSet(one, null); }, restAway(one)); } });
// Nothing comes or goes between press and release. What you clicked counts as shown already: a day you closed doesn't open again under the mouse.
document.addEventListener('pointerdown', (event) => { for (const one of rests) { clearTimeout(one.timer); one.timer = 0; const element = event.pointerType === 'mouse' && desktopQuery.matches && event.target.closest?.(one.on); if (element) one.at = one.key(element) ?? one.at; } }, { capture: true, passive: true });
document.addEventListener('pointerup', (event) => { if (event.pointerType === 'mouse') restClick = [event.clientX, event.clientY]; }, { capture: true, passive: true });

/* ---------- a tap that changes what a card shows ---------- */
// What each of these taps sets in `view`: the tap itself uses this line too, so the two can't differ.
const SHOWS = {
  'pick-trend': ({ name }) => ({ trendOpen: name }),
  'open-trend': ({ name, on }) => ({ trendOpen: name, ...(on && { chartPick: on }) }), /* a lift in a day, beside Trends on the computer (Marcus, 29 Dec) */
  range: ({ days }) => ({ range: Number(days) }),
  'web-now': ({ now }) => ({ webNow: now === '1' }),
  'pick-week': ({ chart, index }) => ({ weekPick: { ...view.weekPick, [chart]: Number(index) } }),
  'visit-day': ({ date }) => ({ visitOpen: date })
};
// The card it changes and what draws it: only that card, in place.
const SHOWN = {
  'pick-trend': ['.trendsPage > .list', () => trendList()],
  'open-trend': ['.trendsPage > .list', () => trendList()],
  range: ['.trendsPage > .list', () => trendList()],
  'web-now': ['.webCard', () => renderStrength()],
  'pick-week': ['.weekChart', () => renderVolume()],
  'visit-day': ['.calCard', (side) => renderCalendar(side)]
};
const SHOWS_OPENED = '.dayAll, .calDayCard, .visitCard'; /* a day that came up under the calendar: you can go down to it */
let shown = null; /* { action, was, open, side, nth, day }: what the mouse shows now, and what `view` said before */
const shownCard = ({ action, side, nth }) => [...document.querySelectorAll(SHOWN[action][0])].filter((card) => Boolean(card.closest('.right')) === side)[nth];
// Changes a piece of the page from one drawing to the next, only where the two drawings differ: what is under the mouse is never taken away,
// and what the page put there itself after drawing (a scroll, a shade at an edge) stays. The end first, then the start: what comes or goes
// is in the middle.
const sameNode = (one, two) => one.nodeName === two.nodeName && (one.nodeType !== 1 || one.getAttribute('class')?.split(' ')[0] === two.getAttribute('class')?.split(' ')[0]);
const redraws = (live, was, next) => {
  if (was.isEqualNode(next)) return;
  if (was.nodeType !== 1 || !sameNode(was, next) || !sameNode(live, was) || live.childNodes.length !== was.childNodes.length || was.matches(SHOWS_OPENED)) { live.replaceWith(next); return; }
  for (const { name } of was.attributes) if (!next.hasAttribute(name)) live.removeAttribute(name);
  for (const { name, value } of next.attributes) if (was.getAttribute(name) !== value) live.setAttribute(name, value);
  const on = [...live.childNodes], from = [...was.childNodes], to = [...next.childNodes], most = Math.min(from.length, to.length); let start = 0, end = 0;
  while (end < most && sameNode(from.at(-1 - end), to.at(-1 - end))) end += 1;
  while (start < most - end && sameNode(from[start], to[start])) start += 1;
  const before = on[on.length - end] || null;
  for (const gone of on.slice(start, on.length - end)) gone.remove();
  for (const fresh of to.slice(start, to.length - end)) live.insertBefore(fresh, before);
  for (let at = 0; at < start; at += 1) redraws(on[at], from[at], to[at]);
  for (let at = 1; at <= end; at += 1) redraws(on.at(-at), from.at(-at), to.at(-at));
};
const shownHtml = ({ action, side, nth }) => { const page = document.createElement('template'); page.innerHTML = SHOWN[action][1](side); return page.content.querySelectorAll(SHOWN[action][0].split(' > ').at(-1))[nth]; };
/* was: how it is drawn now, from before `view` changed */
const shownDraw = (now, was, under = null) => {
  const card = shownCard(now), next = shownHtml(now); if (!card || !was || !next) return;
  const listAt = card.querySelector('.liftHead')?.getBoundingClientRect().top, top = under?.getBoundingClientRect().top, moved = () => under.getBoundingClientRect().top - top;
  const page = scrollerOf(card) || document.scrollingElement; page.style.overflowAnchor = 'none'; /* the browser would scroll along with a line that comes or goes */
  redraws(card, was, next); fitNames();
  /* Total has a line less than a lift: the list under it stays where it is, with room above it while the mouse is there, also when the page is drawn anew meanwhile (trendList) */
  const list = card.querySelector('.liftHead'); if (list) { list.style.removeProperty('margin-top'); const higher = listAt - list.getBoundingClientRect().top; if (under && higher > 0.5) { now.room = parseFloat(getComputedStyle(list).marginTop) + higher; list.style.marginTop = `${now.room}px`; } }
  if (under?.isConnected && Math.abs(moved()) > 0.5) page.scrollBy({ top: moved(), behavior: 'instant' });
  requestAnimationFrame(() => requestAnimationFrame(() => page.style.removeProperty('overflow-anchor')));
};
// Back to what it was. draw false: a tap comes, it starts from there and draws by itself; if it doesn't, what this gives back does.
const shownBack = (draw = true) => {
  if (!shown) return null;
  const now = shown, was = shownHtml(now); shown = null; Object.assign(view, now.was);
  if (now.day && !now.open) view.open.delete(now.day); /* the card of a day unfolds that day */
  const back = () => { shownDraw(now, was); if (now.top) document.querySelector('.right')?.scrollTo({ top: now.top, behavior: 'instant' }); };
  if (draw) back();
  return back;
};
restOn({
  on: '.trendsPage [data-action], .rightTrends [data-action], .exHead .exName[data-on]', stays: SHOWS_OPENED,
  key: (one) => (one.dataset.action === 'open-trend' && (view.route === 'trends' || !asideFits()) ? null /* there a click goes to it */ : SHOWS[one.dataset.action] && !one.closest('.emptyChart') /* its button would go from under the mouse */ ? JSON.stringify([one.dataset.action, Boolean(one.closest('.right')), { ...one.dataset }]) : null),
  can: () => !view.reading && !document.documentElement.classList.contains('b3dDrag'),
  show: (key, element) => {
    const lift = element?.dataset.action === 'open-trend', right = document.querySelector('.right');
    if (asidePeek?.kind === 'trend') asideRest(null, null);
    if (lift && view.aside) { shownBack(); asideRest('trend', `${element.dataset.on}|${element.dataset.name}`); return; } /* a muscle or a note stands there: Trends over it meanwhile */
    const card = lift ? right?.querySelector(SHOWN['open-trend'][0]) : element?.closest(SHOWN[element.dataset.action][0]), now = shown, same = shown && key && shown.action === element.dataset.action && shownCard(shown) === card, was = same ? shownHtml(shown) : null;
    shownBack(!same); /* from one to the next in the same card: drawn once */
    if (!card) return;
    const { action, date } = element.dataset, side = lift || Boolean(element.closest('.right')), sets = SHOWS[action](element.dataset), nth = [...document.querySelectorAll(SHOWN[action][0])].filter((one) => Boolean(one.closest('.right')) === side).indexOf(card);
    const next = { action, side, nth, day: action === 'visit-day' ? date : null, open: view.open.has(date), was: Object.fromEntries(Object.keys(sets).map((name) => [name, view[name]])) }, from = was || shownHtml(next);
    if (lift) { next.top = same ? now.top : right.scrollTop; }
    shown = next; Object.assign(view, sets); shownDraw(shown, from, lift ? null : element);
    if (lift) right.scrollTop = 0; /* a click brings its graph up too */
  }
});
// A tap on it starts from what stood there before, so it does exactly what it always did. A tap in what came up makes it stay.
document.addEventListener('pointerdown', (event) => {
  if (!shown) return;
  if (event.target.closest?.(SHOWS_OPENED)) shown = null;
  else { const card = shownCard(shown), draw = shownBack(false); addEventListener('pointerup', () => setTimeout(() => { if (!shown && card?.isConnected) draw(); }, 0), { once: true, capture: true }); }
}, { capture: true, passive: true });
for (const type of ['hashchange', 'pagehide']) addEventListener(type, () => shownBack(false), true);
// A dot or a name in the brain, outside and inside: 30-hover.js says which one is under the mouse (dotUnder).
const dotRest = restOn({
  on: '.body3dOver canvas, .insideBox', stays: '.brainList', away: PEEK_CROSS, key: () => dotUnder(), can: () => Boolean(view.brain) && !veilBusy && !peekWriting(),
  show: (id) => dotShow(id)
});
// A day of the timeline, in the strip, the boxes and the months: 35-timeline.js shows it. In a strip the day changes without a new thing under the mouse.
let timeMouse = { clientX: 0, clientY: 0 };
const dayRest = restOn({
  on: '.timeDate, .timeWeeks, .timeScroll', stays: '.timeHere, .timeHead, .timeCorner', away: PEEK_CROSS, key: (one) => timeUnder(one, timeMouse),
  can: () => Boolean(time || brief?.strip) && !veilBusy && !growDrag, show: (iso) => timePeek(iso)
});
document.addEventListener('pointermove', (event) => {
  if (!(time || brief?.strip) || event.pointerType !== 'mouse') return;
  timeMouse = { clientX: event.clientX, clientY: event.clientY };
  const one = !event.buttons && desktopQuery.matches && event.target.closest?.('.timeWeeks, .timeScroll'); if (!one) return;
  const iso = timeUnder(one, timeMouse); if (iso !== dayRest.over) { dayRest.over = iso; restTo(dayRest, iso, one); }
}, { capture: true, passive: true });
// What a click puts at the right side of the computer stands there meanwhile (asideRest in 09-strength.js): a muscle of the list in the middle, a
// note on Home's Mind card. You can go over to it; a click in it makes it stay.
const muscleRest = restOn({
  on: '.muscleRow:is([data-action="pick-muscle"], .fleshEntry)', stays: '.muscles, .asidePeek' /* on the text of an open one it stays */, key: muscleOf, first: 0,
  can: () => !veilBusy && !view.moment && !(view.route === 'together' && view.together?.picking), show: (key) => muscleShow(key)
});
const muscleSide = restOn({ /* its text at the right */
  on: muscleRest.on, stays: muscleRest.stays, key: muscleOf, can: muscleRest.can,
  show: (key, row) => { if (!row || row.closest('.center')) asideRest('muscle', ['brain', 'flesh'].includes(key) ? null : key); }
});
/* the same on the body itself: a muscle under the mouse (body3d.js) */
let muscleSpot = null; /* where the mouse lay: the body turns on under it, and a click there still takes the muscle you see lit */
const muscleRests = (key, canvas, spot = null) => { if (!desktopQuery.matches || !canvas.isConnected) return; muscleSpot = spot; restTo(muscleRest, key, canvas); restTo(muscleSide, key, canvas); };
const muscleSame = (event) => (event?.pointerType === 'mouse' && muscleSpot && musclePeek && Math.hypot(event.clientX - muscleSpot[0], event.clientY - muscleSpot[1]) < 2 ? musclePeek : null);
restOn({
  on: '.brainCard :is(.inNoteRow, .inNote[data-brain-note])', stays: '.asidePeek', key: (row) => row.dataset.brainNote || row.querySelector('[data-brain-note]')?.dataset.brainNote,
  can: () => !view.brain && !veilBusy, lost: () => !document.querySelector('.landName.rests'),
  show: (id) => { const note = !view.brain && id && view.brainNotes.find((one) => one.id === id); cardShow(note ? partOf(note.place) : null); if (notesOn()) asideRest('note', note ? id : null); }
});
document.addEventListener('click', (event) => {
  const box = asidePeek && asidePeek.kind !== 'trend' && event.target.closest?.('.asidePeek'); if (!box) return;
  const { kind, key, top } = asidePeek, words = kind === 'note' && event.target.closest('.noteText');
  if (!view.aside) view.asideFrom = top;
  view.aside = { kind, key }; if (kind === 'note') { view.musclePick = null; view.noteOpen2 = key; } else view.musclePick = key;
  setTimeout(() => { /* the tap itself first */
    if (!asidePeek) return;
    if (!view.aside || !asideFits()) { asideRest(null, null); return; }
    if (words) document.activeElement?.blur?.(); /* nothing is drawn while you write */
    asideDraw(box.scrollTop); if (words) writeAt(document.querySelector('.asideNote .noteFace .noteText'), event.clientX, event.clientY); /* where you clicked */
  }, 0);
}, true);
// Scrolling down at the right always gets you to yourself (Marcus, 30 Dec: "right sidebar to go down to see myself, it doesn't work. It scrolls in the
// center"): a note there, clicked or under the mouse, has nothing further down, so a new scroll down lets it go and goes on through Trends. A long one is
// read to its end first, one you are typing in stays, and so does a muscle you clicked: your body stands under it already. A click on a note puts the
// cursor in it: that alone is not writing (it kept every clicked note there, v1136). What you wrote is saved as it is when you click elsewhere.
// A trackpad begins a swipe with a step or two of almost nothing, often sideways, and goes on by itself for a second, so the next swipe comes before
// it is quiet: what a swipe wants is read from all of it so far, and one that gets faster again is a new one (Marcus, 30 Dec: "I still can't do it").
// With the box open a clear sheet lies over the page (chatScrim): over the right side the wheel goes through it, or Home scrolled instead.
const SIDE_PAUSE = 200; /* ms without the wheel: the next one is a new scroll */
const SIDE_TYPED = 3000; /* ms after a key */
let sideTyped = -1e9;
document.addEventListener('input', (event) => { if (event.target.closest?.('.right')) sideTyped = event.timeStamp; }, { capture: true, passive: true });
let sideWheel = { at: 0, step: 0, x: 0, y: 0, wait: false, own: false };
const sideRoll = (from, side, down) => { /* what can still move that way, from the mouse outwards */
  for (let one = from; one; one = one === side ? null : one.parentElement) if ((down ? one.scrollHeight - one.clientHeight - one.scrollTop : one.scrollTop) > 1 && /auto|scroll/.test(getComputedStyle(one).overflowY)) return one;
  return null;
};
document.addEventListener('wheel', (event) => {
  if (event.ctrlKey) return;
  const right = document.querySelector('.right'), sheet = event.target.matches?.('.chatScrim, .leftScrim') && right && event.clientX >= right.getBoundingClientRect().left;
  const side = sheet ? right : event.target.closest?.('.right'); if (!side) return;
  const lines = event.deltaMode === 1 ? 16 : 1, dx = event.deltaX * lines, dy = event.deltaY * lines, step = Math.abs(dy), was = sideWheel;
  const from = sheet ? document.elementsFromPoint(event.clientX, event.clientY).find((one) => side.contains(one)) || side : event.target;
  if (event.timeStamp - was.at > SIDE_PAUSE || (!was.own && !was.wait && step > was.step * 1.5 + 3)) {
    sideWheel = { x: 0, y: 0, own: false, wait: Boolean(asidePeek || view.aside?.kind === 'note') && event.timeStamp - sideTyped > SIDE_TYPED && !sideRoll(from, side, true) };
  }
  const now = sideWheel; now.at = event.timeStamp; now.step = step; now.x += dx; now.y += dy;
  if (now.wait && now.y < 0) now.wait = false;
  if (now.wait && now.y > 2 && now.y > Math.abs(now.x)) {
    now.wait = false; now.own = true;
    if (right.contains(document.activeElement)) document.activeElement.blur(); /* saves it, and nothing is drawn while you write */
    if (asidePeek) asideRest(null, null);
    if (view.aside?.kind === 'note') asideGone();
  }
  if (!now.own && !now.wait && !sheet) return;
  if (event.cancelable) event.preventDefault(); /* the browser holds on to what the scroll began on, so the rest of this one is moved here */
  if (now.own) document.querySelector('.right')?.scrollBy({ top: dy, behavior: 'instant' });
  else if (sheet && !now.wait) sideRoll(from, side, dy > 0)?.scrollBy({ top: dy, behavior: 'instant' });
}, { passive: false });
addEventListener('hashchange', () => asideRest(null, null), true);

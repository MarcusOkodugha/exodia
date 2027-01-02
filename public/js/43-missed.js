'use strict';
// A box you missed flies into Notifications and waits there: a friend's lifts to copy, a level-up or PR, What's new.

// Marcus, 28 Dec: "you can see that box flying clearly into notifications ... so they can just click there and see", "all those kinds of
// boxes that maybe you missed". One way for all of them: whatever takes a box away unused calls missedLeave(box, one). When a box goes is
// each box's own rule and stays that (a friend's lifts: a tap beside, 30 Nov; a level-up: only a swipe of its pill, else it waits for Done).
// A row there brings the same box back. One row for each box, gone once it is used: copied, Done, read. Held by tools/missed-check.cjs.
const MISSED_DAYS = 14; /* as long as Recent */
const missedKey = () => `exodia.missed.${syncState?.profile || ''}`;
let missedRead = { text: null, list: [] };
const missedAll = () => {
  const text = kept(missedKey());
  if (text !== missedRead.text) { let list = []; try { list = JSON.parse(text || '[]'); } catch { /* a broken one starts over */ } missedRead = { text, list }; }
  return missedRead.list;
};
const missedKeep = (list) => { const from = Date.now() - MISSED_DAYS * 86400000, left = list.filter((one) => one.at > from).slice(-30); keep(missedKey(), left.length ? JSON.stringify(left) : ''); };
const missedPut = (one) => missedKeep([...missedAll().filter((other) => other.id !== one.id), one]);
const missedGone = (id) => { if (missedAll().some((one) => one.id === id)) missedKeep(missedAll().filter((one) => one.id !== id)); };

/* ---------- a friend's lifts ---------- */
// Today everything of theirs you don't have waits there, also after you copied one of them, and what they log later (Marcus, 30 Dec: "when I
// click there, I don't find them to get to log them the same"). `offered`: what their card held when you copied from it; once the day is
// over you chose what you wanted, and only a lift they logged after that still waits.
const copyId = (handle, date) => `copy-${handle}:${date}`;
const copyLeft = (one) => { const friend = withByHandle(one.handle, one.date), lifts = friend ? copyable(friendDay(friend, one.date), one.date) : []; return lifts.some((lift) => one.date >= todayIso() || !(one.offered || []).includes(lift.name)) ? { friend, lifts } : null; };
const copyMissed = (handle, date, more = {}) => ({ ...missedAll().find((one) => one.id === copyId(handle, date)), id: copyId(handle, date), kind: 'copy', handle, date, at: Date.now(), ...more });
/* on screen, not missed yet; when the day is over and you never touched it, it is */
const copyShown = (handle, date) => { if (!missedAll().some((one) => one.id === copyId(handle, date))) missedPut(copyMissed(handle, date, { waits: true })); };
/* one that waits in Notifications stays there with what is left, and doesn't count as new again */
const copyUsed = (handle, date) => { const friend = withByHandle(handle, date), was = missedAll().find((one) => one.id === copyId(handle, date)); if (friend) missedPut(copyMissed(handle, date, { waits: was ? Boolean(was.waits) : true, at: was?.at || Date.now(), offered: (friendDay(friend, date)?.exercises || []).map((lift) => lift.name) })); };

/* ---------- a level-up or a PR ---------- */
const momentMissed = (one) => ({ id: `moment-${one.id}`, kind: 'moment', at: Date.now(), lift: one.id, ups: one.ups.map(({ key, from, muscle }) => ({ key, from, muscle })), pr: one.pr || null });
/* the same thing again, from what stands in the log now; gone when the set is gone */
const momentAgain = (one) => {
  if (!state.body?.kg || !state.body?.sex || asFriend) return null;
  const now = ranksNow(), ups = one.ups.filter((up) => now[up.key] > up.from), pr = one.pr && prStands(one.pr) ? one.pr : null;
  if (!ups.length && !pr) return null;
  const rated = ratedLifts().some((lift) => lift.key === one.lift), lift = !rated && liftOfName(one.lift), part = rated ? liftByKey(one.lift) : lift && { lift, result: liftStrength(lift, state.body) };
  if (ups.length && !part?.result.best) return null;
  return { id: one.lift, part, ups, muscles: ups.filter((up) => up.muscle), from: ups.find((up) => !up.muscle)?.from, pr, date: ups.length ? part.result.best.date : pr.date, missed: one.id };
};
/* without a weight and sex there is no anatomy to show it on: only its banner came, for a few seconds */
const prMissed = (pr) => ({ id: `pr-${pr.name}`, kind: 'pr', at: Date.now(), pr });

/* ---------- all of them ---------- */
// What each says in its row (null: nothing left of it), and what a tap brings back.
const missedWhen = (date) => plainWhen(date).replace(/^./, (letter) => letter.toUpperCase());
const MISSED = {
  copy: {
    left: (one) => (one.waits && one.date >= todayIso() ? null : copyLeft(one)),
    row: (one, { friend, lifts }) => [avatar(friend.name), `${esc(friend.name)} logged ${lifts.length === 1 ? esc(lifts[0].name) : `${lifts.length} lifts`}`, `${missedWhen(one.date)} · ${lifts.length === 1 ? 'Copy' : esc(lifts.map((lift) => lift.name).join(', '))}`],
    open: (one) => { view.copyAgain = { handle: one.handle, date: one.date }; view.copyOpen = one.handle; location.hash = '#/'; }
  },
  moment: {
    left: momentAgain,
    row: (one, again) => [ICONS.trophy, esc(momentPill(again)), `${missedWhen(again.date)} · ${!again.ups.length ? `${again.pr.kg} × ${again.pr.reps}` : `${momentPill(again).startsWith(momentName(again)) ? '' : `${esc(momentName(again))} `}${liftSetSays(again.part)}`}`],
    open: (one, again) => momentOpen(again)
  },
  pr: {
    left: (one) => (prStands(one.pr) && !momentAgain({ ups: [], pr: one.pr, lift: one.pr.name }) ? one.pr : null),
    row: (one, pr) => [ICONS.trophy, `New PR: ${esc(pr.name)}`, `${missedWhen(pr.date)} · ${pr.kg} × ${pr.reps}`],
    open: (one, pr) => { missedGone(one.id); view.trendOpen = pr.name; location.hash = '#/trends'; }
  },
  news: {
    left: (one) => HIGHLIGHTS.find(([id]) => one.news.includes(id)) || null,
    row: (one, [, title, text]) => [ICONS.idea, `New: ${esc(title.toLowerCase())}`, esc(text)],
    open: (one) => { keep('exodia.highlightsSeen', kept('exodia.highlightsSeen').split(',').filter((id) => id && !one.news.includes(id)).join(',') || 'none'); missedGone(one.id); view.newsOpen = true; location.hash = '#/'; }
  }
};
const missedNow = () => (missedAll().length && !state.demo && !view.sandbox ? missedAll().map((one) => ({ one, left: MISSED[one.kind]?.left(one) })).filter(({ left }) => left).reverse() : []);
const missedInAir = new Set(); /* still on their way: the bell counts them as they land */
const missedKeys = () => missedNow().filter(({ one }) => !missedInAir.has(one.id)).map(({ one }) => `m|${one.id}|${one.at}`);
const missedRows = () => missedNow().filter(({ one }) => !missedInAir.has(one.id)).map(({ one, left }) => {
  const [face, main, sub] = MISSED[one.kind].row(one, left);
  return `<div class="fxLine noteRow"><button class="fxLink missedRow" data-action="missed-open" data-id="${esc(one.id)}">${face.startsWith('<svg') ? `<span class="fav missedIcon" aria-hidden="true">${face}</span>` : face}<span class="fxText"><span class="fxName">${main}</span><span class="fxSub">${sub}</span></span><span class="noteChev" aria-hidden="true">${ICONS.chevRight}</span></button></div>`;
}).join('');
const missedOpen = (id) => { const found = missedNow().find(({ one }) => one.id === id); if (found) MISSED[found.one.kind].open(found.one, found.left); };

/* ---------- the flight ---------- */
// Only a picture of the box flies: no redraw, nothing under the finger, no tap waits for it. The box shrinks into the clay dot the bell counts
// with. Without a bell in sight (a page without one, less motion) it goes the way it always went, and waits there all the same.
const bellNow = () => [...document.querySelectorAll('.bellBtn')].find((bell) => { const at = bell.getBoundingClientRect(); return at.width && at.top >= 0 && at.bottom <= innerHeight && bell.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) !== false; });
/* the count and its ring, put on the bell that stands there: a redraw could come between a finger and its button */
const bellLands = () => {
  if (view.route === 'notifications') { markInvitesSeen(); render(); return; }
  view.bellGlowAt = Date.now();
  const html = bellButton(), made = document.createElement('template'); made.innerHTML = html; const next = made.content.firstElementChild;
  if (!next) return;
  for (const bell of document.querySelectorAll('.bellBtn')) {
    for (const name of ['class', 'style', 'aria-label']) if (next.hasAttribute(name)) bell.setAttribute(name, next.getAttribute(name)); else bell.removeAttribute(name);
    const count = bell.querySelector('.bellCount'), fresh = next.querySelector('.bellCount');
    if (count && fresh) count.textContent = fresh.textContent; else if (count) count.remove(); else if (fresh) bell.append(fresh.cloneNode(true));
  }
  lastPageHtml = lastPageHtml.replace(/<a class="iconBtn bellBtn[\s\S]*?<\/a>/, () => html);
};
const FLY_MS = 950;
const FLY_LOOK = ['background', 'color', 'borderRadius', 'padding', 'font', 'display', 'alignItems', 'justifyContent', 'gap', 'textAlign', 'whiteSpace', 'boxShadow'];
const missedLeave = (box, one) => {
  missedPut(one);
  const bell = !reducedMotion.matches && box?.isConnected && bellNow(), from = bell && box.getBoundingClientRect(), to = from?.width && (bell.querySelector('.bellCount') || bell).getBoundingClientRect();
  if (!to) { requestAnimationFrame(bellLands); return false; }
  const twin = box.cloneNode(true), dot = document.createElement('i'), look = getComputedStyle(box), size = 17;
  for (const name of FLY_LOOK) twin.style[name] = look[name];
  twin.className = `${box.classList.contains('newsCard') ? 'newsCard ' : ''}missedFly`; dot.className = 'missedDot'; twin.inert = true; for (const name of ['data-pill', 'data-action']) twin.removeAttribute(name);
  Object.assign(twin.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`, animation: 'none', translate: 'none', transition: 'none', opacity: 1 });
  /* the way up: off to the side first, then in to the bell */
  const x = from.left + from.width / 2, y = from.top + from.height / 2, counts = bell.querySelector('.bellCount');
  const endX = counts ? to.left + to.width / 2 : to.right - 12, endY = counts ? to.top + to.height / 2 : to.top + 13, midX = x + (endX - x) * 0.15, midY = y + (endY - y) * 0.62;
  const steps = Array.from({ length: 13 }, (_, index) => { const t = index / 12, u = 1 - t; return { t, x: u * u * x + 2 * u * t * midX + t * t * endX, y: u * u * y + 2 * u * t * midY + t * t * endY }; });
  Object.assign(dot.style, { left: `${x - size / 2}px`, top: `${y - size / 2}px` });
  const small = Math.max(0.12, size / from.height * 0.9), timing = { duration: FLY_MS, easing: 'cubic-bezier(0.5, 0, 0.25, 1)', fill: 'both' };
  document.body.append(twin, dot);
  box.style.visibility = 'hidden'; missedInAir.add(one.id);
  twin.animate(steps.map((step) => ({ transform: `translate(${step.x - x}px, ${step.y - y}px) scale(${1 + (small - 1) * Math.min(1, step.t * 1.5)})`, opacity: step.t < 0.45 ? 1 : Math.max(0, 1 - (step.t - 0.45) / 0.25) })), timing);
  dot.animate(steps.map((step) => ({ transform: `translate(${step.x - x}px, ${step.y - y}px) scale(${step.t < 0.4 ? 1.6 : 1.6 - 0.6 * (step.t - 0.4) / 0.6})`, opacity: step.t < 0.35 ? 0 : Math.min(1, (step.t - 0.35) / 0.2) })), timing);
  setTimeout(() => { twin.remove(); dot.remove(); missedInAir.delete(one.id); bellLands(); }, FLY_MS); /* by the clock: an animation in a hidden page never ends */
  return true;
};

/* ---------- which boxes fly ---------- */
const copyFlies = (box, handle, date = todayIso()) => { const one = copyMissed(handle, date, { waits: false }); return Boolean(copyLeft(one)) && missedLeave(box, one); };
/* a pill swiped away; the others (your height, gym visits) are done for good, as he asked on 30 Nov */
const pillFlies = (pill) => {
  const key = pill.dataset.pill, up = key.startsWith('up-') && moments()[0];
  if (key.startsWith('copy-')) return copyFlies(pill, key.slice(5).split(':')[0], view.copyAgain?.date);
  if (up) return missedLeave(pill, momentMissed(up));
  if (key === 'news') { const news = HIGHLIGHTS.map(([id]) => id).filter((id) => !kept('exodia.highlightsSeen').split(',').includes(id)); return !view.newsOpen && news.length > 0 && missedLeave(pill, { id: 'news', kind: 'news', at: Date.now(), news }); }
  return false;
};
/* the banner of a PR, when nothing opens by itself for it */
const prFlies = (box = document.querySelector('.toast')) => {
  const name = view.toast?.pr && !moments().length && view.toast.name, pr = name && prWaiting().find((one) => one.name === name);
  return Boolean(pr) && missedLeave(box, prMissed(pr));
};

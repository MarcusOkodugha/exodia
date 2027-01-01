'use strict';
// Your friends' Wrapped, at the end of yours (Marcus, 29 Dec: "by the end of rap, you can see like your friends rapped, but maybe not the
// sensitive parts. You definitely want to see how many plays they lifted total and whatever. Compare, see the houses or something, but it's
// not really meant to compare"): their faces, and a tap plays theirs, the same Wrapped as yours.
//
// Only what a friend shares with you anyway is in it: their body growing on their own page, under their own timeline (Strength levels), their
// best lifts, and their days, tonnes, plates and who they trained with (Workouts). Never a note, a place, their brain or a gym visit. The
// faces stand as in every list of friends: nobody is ranked and nobody wins. Nothing is drawn here: the pile is 48-plates, the things 50-weighs.
const OTHERS_MOST = 12;
const otherFirst = (friend) => friend.name.trim().split(/\s+/)[0];
/* the days and kg of their whole year come from the server; without them no plates, never a guess from their last three weeks */
const otherYear = (friend, year) => (friend.shares?.workouts && friend.year?.name === year.name && friend.year.days > 0 ? friend.year : null);
/* the days they trained, when they share Workouts */
const otherDays = (friend, year) => { const days = ringDays(friend, year); return days?.size ? [...days].sort() : null; };
/* as them: the days their body is known on, two at least */
const otherGrown = (friend, year) => { if (!friend.shares?.strength || !(friend.body?.kg && friend.body.sex)) return null; const days = asPerson(friendState(friend), () => wrapDays(year)); return days.length > 1 ? days : null; };
/* their PRs, out of every set that beat a best, as the app counts yours: a heavier single or a higher e1RM, never the very first time. Not how many: sets that
   were a best for their number of reps only are not all known */
const otherPrs = (friend, year) => asPerson(friendState(friend), () => {
  const known = new Map(), start = new Map(), best = new Map(), heavy = new Map(), all = [];
  for (const { date, exercises } of [...state.sessions].sort((one, two) => (one.date < two.date ? -1 : 1))) if (date <= year.to) for (const { name, sets } of exercises) {
    if (!musclesFor(name)?.[1]?.length) continue;
    const had = known.get(name), now = { max: had?.max || 0, single: had?.single || 0 }; let top = null;
    for (const set of validSets({ sets })) { if (set.warmup) continue; const max = liftedMax(name, set), single = Number(set.reps) === 1 ? Number(set.kg) : 0; if (had && (max > had.max + 0.001 || (single && single > had.single && had.single)) && !(top?.max >= max)) top = { set, max }; now.max = Math.max(now.max, max); now.single = Math.max(now.single, single); }
    /* the heaviest of the big three, also one never beaten again: only when it is more than all before the year, as a heavier one is always among what we know */
    if (SBD.includes(name)) for (const set of validSets({ sets })) { const kg = Number(set.kg); if (set.warmup || !(Number(set.reps) > 0) || !(kg > (heavy.get(name)?.kg || 0))) continue; heavy.set(name, { kg, date, set }); }
    known.set(name, now); if (date < year.from) { start.set(name, now.max); continue; }
    if (!top) continue; all.push({ name, date, set: top.set }); if (!(best.get(name)?.max >= top.max)) best.set(name, { name, date, ...top });
  }
  for (const [name, { date, set }] of heavy) if (date >= year.from) best.set(name, { name, date, set, max: liftedMax(name, set), ...best.get(name), heavy: { date, set } });
  return wrapPrList(0, all, best, (name) => start.get(name) || 0);
});
/* who they trained with: you and people who are your friends too (Marcus, 29 Dec: "You should show who he trained with"). Until the server tells it, the days with you */
const otherTogether = (friend, year) => {
  const mine = (view.social?.past || []).filter(({ date, names, handles }) => wrapIn(year, date) && (handles?.includes(friend.handle) || names?.includes(friend.name)) && trainedWith(date).length).length;
  const list = (otherYear(friend, year)?.with || (mine ? [{ handle: 'me', times: mine }] : [])).map(({ handle, times }) => ({ handle, times, name: handle === 'me' ? 'you' : friendByHandle(handle) && otherFirst(friendByHandle(handle)) })).filter(({ name }) => name).slice(0, 4);
  if (!list.length) return null;
  return { with: list.some(({ handle }) => handle === 'me'), names: list.map(({ name }) => name), handles: [friend.handle, ...list.filter(({ handle }) => handle !== 'me').map(({ handle }) => handle)], says: `${otherFirst(friend)} trained with ${everyoneWith(list.map(({ name, times }, at) => `${name} ${at ? times : wrapTimes(times, 'time')}`))}` };
};
/* asked at every drawing of their page, so without working anything out: two days of growth, or the sums */
const otherHas = (friend, year) => Boolean(otherYear(friend, year) || (friend.shares?.strength && friend.body?.kg && friend.body.sex && new Set([...(friend.climbs || []), ...(friend.tops || [])].map(({ date }) => date).filter((date) => wrapIn(year, date))).size > 1));
const wrapOthers = (year) => (year.trial || !featureOn('friends') || !body3dOn() || !doorsOn() ? [] : friendsList().filter((friend) => otherHas(friend, year)).slice(0, OTHERS_MOST));

// The ring round a face says that their Wrapped is ready, as round a story on Instagram, and it is their year (Marcus, 29 Dec: "it should kind of
// show where the trading days were. By the circle, or the end of the circle is like December, the beginning is January"): from the top, clockwise,
// brighter on the days they trained. Whose days we don't have gets the same ring in one colour: no day is ever made up.
const RING_DAY = '1';
const ringDays = (friend, year) => (friend.me ? new Set(wrapDays(year)) : friend.shares?.workouts && friend.year?.name === year.name && friend.year.on ? new Set([...friend.year.on].flatMap((one, at) => (one === RING_DAY ? [addDays(year.from, at)] : []))) : null);
const yearRing = (friend, year) => {
  const days = ringDays(friend, year), all = daysBetween(year.from, `${year.name}-12-31`) + 1, spot = (day) => { const turn = day / all * 2 * Math.PI; return `${(50 + 48 * Math.sin(turn)).toFixed(2)} ${(50 - 48 * Math.cos(turn)).toFixed(2)}`; };
  let lines = ''; if (days) for (let from = 0; from < all; from += 1) { if (!days.has(addDays(year.from, from))) continue; let to = from; while (to + 1 < all && days.has(addDays(year.from, to + 1))) to += 1; lines += `M${spot(from - 0.2)}A48 48 0 ${(to - from) * 2 > all ? 1 : 0} 1 ${spot(to + 1.2)}`; from = to; }
  return `<span class="yearRing">${avatar(friend.name)}<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="${days ? 'ringYear' : 'ringWhole'}" cx="50" cy="50" r="48"/>${lines ? `<path d="${lines}"/>` : ''}</svg></span>`;
};
/* so many in each row that it is even to both sides and from top to bottom, never one left alone under four (Marcus, 29 Dec: "That was just ugly") */
const FACE_ROWS = [[], [1], [2], [3], [2, 2], [3, 2], [3, 3], [2, 3, 2], [3, 2, 3], [3, 3, 3], [3, 4, 3], [4, 3, 4], [4, 4, 4]];
const facesHtml = (list, seen, year) => { let at = 0; const rows = FACE_ROWS[list.length]; return `<div class="wrapFaces" style="--most:${Math.max(...rows)};--rows:${rows.length}">${rows.map((many) => `<div>${list.slice(at, at += many).map((friend) => `<button class="tgP${seen.has(friend.handle) ? ' had' : ''}" data-brief="friend" data-handle="${esc(friend.handle)}" aria-label="${friend.me ? 'Your' : `${esc(friend.name)},`} Wrapped ${year.name}">${yearRing(friend, year)}<span class="tgName">${friend.me ? 'You' : esc(otherFirst(friend))}</span></button>`).join('')}</div>`).join('')}</div>`; };

/* the few shapes they grow through, built while it is still dark: one that comes too late left the place of the body empty for a moment */
const otherReady = async (mine, friend, days) => { const step = Math.max(1, days.length / 24); for (let at = 0; at < days.length && brief === mine; at += step) { body3d?.prepare?.([asPerson(friendState(friend), () => growPerson(days[Math.floor(at)]))]); await new Promise((done) => { setTimeout(done, 12); }); } };

// The Wrap's own scenes in their own order and on the same song (46-wrap.js), with their name and what they share (Marcus, 29 Dec: "Why is everyone
// else's rap so damn boring? … Come on, we already have made a rap. Reuse it"). Their brain is lit by their training days and they have a twin (Marcus, 1 Jan: "I feel
// like mine is so much longer. Everyone should get a twin as long as it's possible"). Left out, as nobody shares it: hours, trips, notes and Exodia.
const wrapPartScenes = (mine, friend) => {
  const { year } = mine; Object.assign(mine, { first: otherFirst(friend), grown: otherGrown(friend, year) }); const { grown } = mine, days = otherDays(friend, year), told = otherYear(friend, year), together = otherTogether(friend, year), prs = grown ? otherPrs(friend, year) : null, ups = grown ? wrapAs(mine, () => wrapLevels(year)).length : 0, turn = grown && days && wrapTurn(year, days, days);
  mine.prs = Promise.resolve(prs); heapReady(told?.kg || 0); if (grown) otherReady(mine, friend, grown).catch(() => {});
  return [wrapPart('open', 'Start', () => wrapHello(mine)), (grown || told) && wrapPart('year', 'The year', () => wrapBody(mine)), together && wrapPart('friends', 'Friends', async () => { if (together.with) await briefFriends(mine, together); else { briefSay(mine, together.says, SQUAD_ICON, 'Train together'); await songBeat(mine, 3000); } }), (days || grown) && wrapPart('sparks', 'Mind', () => wrapSparks(mine)), turn && wrapPart('locked', 'Locked in', () => wrapLocked(mine, turn)), (prs?.list.length || ups) && wrapPart('levels', 'Level up', () => wrapHigh(mine)), yourTwin(mine) && wrapPart('twin', `${mine.first}\u2019s twin`, () => wrapReveal(mine, yourTwin(mine))), wrapPart('last', 'Totals', () => wrapLast(mine))].filter(Boolean);
};

/* ---------- where you find them ---------- */
// One friend's from their page (Marcus, 29 Dec: "if I click on somebody … how do I see it's wrapped? It should be easy to get to it"), the same scenes
// in the same player.
const friendWraps = (friend) => { const year = wrapOn() && wrapYear(); return year && body3dOn() && doorsOn() && otherHas(friend, year) ? year : null; };
const friendWrapLine = (friend) => { const year = friendWraps(friend); return year ? `<div class="briefInvites"><button class="textBtn briefInvite clay" data-brief="friendWrap" data-handle="${esc(friend.handle)}"><span class="wrapGlow">${esc(otherFirst(friend))}\u2019s Wrapped ${year.name}</span>${ICONS.chevRight}</button></div>` : ''; };
const friendWrapFace = (friend) => { const year = friendWraps(friend); return year ? `<button class="friendRing" data-brief="friendWrap" data-handle="${esc(friend.handle)}" aria-label="${esc(friend.name)}, Wrapped ${year.name}">${yearRing(friend, year)}</button>` : ''; };
// Wrapped 2026 in Mind, from the first time you had yours. When the Wrapped ends it stands open beside the brain, everybody's faces, Share and Play
// again, and the brain is yours to turn and tap (Marcus, 29 Dec: "Where is the share buttons? Where, after it's done, can you see your friends wrapped
// and everything? You should show that after", "that should be already expanded to the left, and then have the text there, and then have the brain to the
// right of that, ready to be used"). On the phone it takes the room of the notes under the brain, until you tap a part or write. Its own tap folds it.
const mindWrap = () => {
  const year = view.brain && wrapOn() && wrapYear(), on = Boolean(year && briefSeen()[wrapKey(year)]), had = document.querySelector('.mindWrap'), open = Boolean(on && view.wrapOpen);
  document.documentElement.classList.toggle('wrapOpen', open);
  if (!on) { had?.remove(); return; }
  const box = had || document.createElement('section'), key = `${open}|${open ? `${[...(view.wrapSaw || [])]}|${(view.social?.friends || []).length}|${view.social?.at || ''}` : ''}`; if (box.key === key) return; box.key = key; box.className = 'mindWrap';
  const list = open ? [{ me: true, handle: 'me', name: myName() }, ...wrapOthers(year).slice(0, OTHERS_MOST - 1)] : [];
  box.innerHTML = `<button class="textBtn briefInvite" data-brief="faces" aria-expanded="${open}"><span class="wrapGlow">Wrapped ${year.name}</span>${ICONS.chevRight}</button>${open ? `<div class="mindWrapIn"><p>${list.length > 1 ? 'Tap a friend to play their year' : 'That was your year'}</p>${facesHtml(list, view.wrapSaw || new Set(), year)}<div class="wrapActs">${shareOn() ? '<button class="textBtn clay" data-share="open">Share your Wrapped</button>' : ''}<button class="textBtn" data-brief="wrap">Play again</button></div></div>` : ''}`;
  if (!had) document.body.append(box);
};
const wrapPanel = (open) => { if (Boolean(view.wrapOpen) === open) return; view.wrapOpen = open; if (open) guideClose(); mindWrap(); };
document.addEventListener('focusin', ({ target }) => { if (view.wrapOpen && !desktopQuery.matches && target.closest?.('.dock')) wrapPanel(false); }); /* you write: the notes are there again */
const othersTap = (handle) => { if (handle === 'me') { briefPlay(wrapYear()); return; } if (brief || veilBusy) return; (view.wrapSaw ||= new Set()).add(handle); briefPlay(wrapYear(), friendByHandle(handle)); };

'use strict';
// Your friends' Wrapped, at the end of yours (Marcus, 29 Dec: "by the end of rap, you can see like your friends rapped, but maybe not the
// sensitive parts. You definitely want to see how many plays they lifted total and whatever. Compare, see the houses or something, but it's
// not really meant to compare"): their faces, and a tap plays a short one of theirs. It waits a moment for you and then the Wrap goes on.
//
// Only what a friend shares with you anyway is in it: their body growing on their own page, under their own timeline (Strength levels), their
// best lifts, and the plates and what they weigh (Workouts). Never a note, a place, their brain, a gym visit or who they trained with. The
// faces stand as in every list of friends: nobody is ranked and nobody wins. Nothing is drawn here: the pile is 48-plates, the things 50-weighs.
const OTHERS_MOST = 12, OTHERS_WAIT = 9000, OTHERS_LONG = OTHERS_WAIT + 2000;
const otherFirst = (friend) => friend.name.trim().split(/\s+/)[0];
/* the days and kg of their whole year come from the server, as two sums; without them no plates, never a guess from their last three weeks */
const otherYear = (friend, year) => (friend.shares?.workouts && friend.year?.name === year.name && friend.year.days > 0 ? friend.year : null);
/* as them: which levels went up this year, and their best sets of it, the three big lifts first */
const otherGrown = (friend, year) => {
  if (!friend.shares?.strength || !(friend.body?.kg && friend.body.sex)) return null;
  return asPerson(friendState(friend), () => {
    const days = wrapDays(year); if (days.length < 2) return null;
    const best = (friend.tops || []).filter(({ name, date, set }) => set && wrapIn(year, date) && musclesFor(name)?.[1]?.length).map((one) => ({ ...one, max: liftedMax(one.name, one.set) })).sort((one, two) => SBD.includes(two.name) - SBD.includes(one.name) || two.max - one.max).slice(0, 2);
    return { days, best, ups: wrapLevels(year) };
  });
};
/* asked at every drawing of their page, so without working anything out: two days of growth, or the sums */
const otherHas = (friend, year) => Boolean((otherPiled() && otherYear(friend, year)) || (friend.shares?.strength && friend.body?.kg && friend.body.sex && new Set([...(friend.climbs || []), ...(friend.tops || [])].map(({ date }) => date).filter((date) => wrapIn(year, date))).size > 1));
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
const facesHtml = (list, seen, year) => { let at = 0; const rows = FACE_ROWS[list.length]; return `<div style="--most:${Math.max(...rows)}">${rows.map((many) => `<div>${list.slice(at, at += many).map((friend) => `<button class="tgP${seen.has(friend.handle) ? ' had' : ''}" data-brief="friend" data-handle="${esc(friend.handle)}" aria-label="${friend.me ? 'Your' : `${esc(friend.name)},`} Wrapped ${year.name}">${yearRing(friend, year)}<span class="tgName">${friend.me ? 'You' : esc(otherFirst(friend))}</span></button>`).join('')}</div>`).join('')}</div>`; };

// The Wrap's own scene of plates and what they weigh, with this friend standing by it (48-plates.js). Until that scene can take somebody else
// it is left out: never an older drawing of it.
const otherPiled = () => typeof wrapHeap === 'function' && wrapHeap.length > 3;
const otherPiles = async (mine, friend, { days, kg }) => { if (otherPiled()) await wrapHeap(mine, days, kg, { name: otherFirst(friend), cm: friend.body?.cm || 178, title: otherFirst(friend) }); };

/* the faces over the dark, in the room the pile has too; the one you pick, or nobody after a while */
const othersPick = async (mine, list, seen) => {
  const { over } = mine, box = document.createElement('div'); box.className = 'briefSand wrapFaces';
  const { part } = mine; box.innerHTML = facesHtml(list, seen, mine.year);
  over.prepend(box); mine.faces = box; requestAnimationFrame(() => box.classList.add('on'));
  briefSay(mine, null); await briefWait(mine, 700);
  /* it is dark now: yours stands there again, or Mind when you came from there */
  if (part) { if (!view.brain || time) { briefLeave(); briefPage('#/'); brainEnter(); } mine.back = null; soundRest(mine.sound); } else { if (time) timeClose(); if (view.musclePick) pickMuscle(null); briefPage('#/'); }
  briefSay(mine, seen.size ? 'Anyone else?' : part ? (list.length > 1 ? 'Tap someone to see their year' : 'Tap it to see your year') : 'See how their year went', part ? TIME_ICON : SQUAD_ICON, part ? wrapName(mine.year) : 'Your friends\u2019 Wrapped'); if (part) shareLast(mine);
  const picked = await new Promise((done, not) => {
    const wait = () => { clearTimeout(mine.timer); if (!part) mine.timer = setTimeout(() => done(null), OTHERS_WAIT); };
    mine.skip = (why) => { clearTimeout(mine.timer); not(why); }; mine.pick = (handle) => { clearTimeout(mine.timer); done(handle); };
    box.addEventListener('pointermove', wait); wait(); /* never gone while you move over them */
  });
  mine.pick = null; return list.find(({ handle }) => handle === picked) || null;
};
const othersGone = (mine) => { const box = mine.faces; mine.over.querySelector('.shareLast')?.remove(); if (!box) return; mine.faces = null; box.inert = true; box.classList.remove('on'); setTimeout(() => box.remove(), 720); };

/* the few shapes they grow through, built while it is still dark: one that comes too late left the place of the body empty for a moment */
const otherReady = async (mine, friend, days) => { const step = Math.max(1, days.length / 24); for (let at = 0; at < days.length && brief === mine; at += step) { body3d?.prepare?.([asPerson(friendState(friend), () => growPerson(days[Math.floor(at)]))]); await new Promise((done) => { setTimeout(done, 12); }); } };

const otherPlay = async (mine, friend) => {
  const { year } = mine, first = otherFirst(friend), title = `${first}\u2019s Wrapped`, grown = otherGrown(friend, year), sums = otherYear(friend, year), say = (words) => briefSay(mine, words, SQUAD_ICON, title);
  if (grown) otherReady(mine, friend, grown.days).catch(() => {});
  await briefThere(mine, 'out', () => { othersGone(mine); if (view.muscleMode !== 'strength') view.muscleMode = 'strength'; briefPage(`#/friend/${friend.handle}`); if (grown) timeOpen(grown.days[0]); });
  say(`This was ${first}\u2019s year`); wrapFigure()?.throwSpin?.(0.02); await briefWait(mine, 1400);
  if (grown) {
    await briefDays(mine, grown.days.at(-1), songSpot(mine, 5200, 3600, 9000).ms); wrapFigure().shineAll(2.6, 1800); buzz(8);
    const [up] = grown.ups; if (up) { wrapFigure().faceMuscle(up.key); say(`${up.title}: from ${up.was} to ${up.tier[1]}`); await briefWait(mine, 3400); }
    if (grown.best.length) { wrapFigure().faceMuscle('chest'); say(grown.best.map(({ name, set }) => `${name} ${briefSet(name, set)}`).join(', ')); await briefWait(mine, 3600); }
  }
  if (sums) { wrapFigure()?.faceMuscle?.('chest'); await briefWait(mine, 700); await otherPiles(mine, friend, sums); }
};
const wrapFriends = async (mine, list) => {
  const seen = new Set();
  try {
    for (;;) {
      const friend = await othersPick(mine, list, seen); if (!friend) return;
      seen.add(friend.handle);
      try { await otherPlay(mine, friend); } catch (why) { if (why !== NEXT || brief !== mine) throw why; } /* a swipe: back to the faces */
    }
  } finally { mine.pick = null; if (brief === mine) setTimeout(() => othersGone(mine), 600); } /* the last scene comes over it in its own dark */
};

/* ---------- without your whole Wrapped ---------- */
// One friend's from their page (Marcus, 29 Dec: "if I click on somebody … how do I see it's wrapped? It should be easy to get to it"), and once
// you have seen yours, everybody's and Share from Mind (the same day: "after you've seen your wrapped … when you're just inside the mind, be able to
// share your Exodia wrapped, see your friends"). The same scenes in the same player: `part` is a friend, or 'faces'.
const wrapPartScenes = (mine, part) => {
  if (part !== 'faces') { heapReady(otherYear(part, mine.year)?.kg || 0); return [songScene(async () => { await otherPlay(mine, part); if (time) timeClose(); }, 24000)]; }
  const list = [{ me: true, handle: 'me', name: myName() }, ...wrapOthers(mine.year).slice(0, OTHERS_MOST - 1)]; return [songScene(() => wrapFriends(mine, list), 24000)];
};
/* each begins so far before the song's first drop that it falls on their body grown; the faces themselves are quiet */
const wrapPartSound = () => briefSound(SONG.drops[0] - 8.6, 0.6);
const othersTap = (handle) => {
  const mine = brief; if (handle === 'me') { briefStop(); briefPlay(wrapYear()); return; }
  if (!mine?.pick) return; if (mine.part) { soundOff(mine.sound); mine.sound = wrapPartSound(); mine.back = () => mine.skip?.(NEXT); } /* the cross on a friend's leads back to the faces */
  mine.pick(handle);
};
const friendWraps = (friend) => { const year = wrapOn() && wrapYear(); return year && body3dOn() && doorsOn() && otherHas(friend, year) ? year : null; };
const friendWrapLine = (friend) => { const year = friendWraps(friend); return year ? `<div class="briefInvites"><button class="textBtn briefInvite clay" data-brief="friendWrap" data-handle="${esc(friend.handle)}"><span class="wrapGlow">${esc(otherFirst(friend))}\u2019s Wrapped ${year.name}</span>${ICONS.chevRight}</button></div>` : ''; };
const friendWrapFace = (friend) => { const year = friendWraps(friend); return year ? `<button class="friendRing" data-brief="friendWrap" data-handle="${esc(friend.handle)}" aria-label="${esc(friend.name)}, Wrapped ${year.name}">${yearRing(friend, year)}</button>` : ''; };
/* in Mind at the top left, level with the cross, from the first time you had yours; the timeline and the view from inside take its place (brain.css) */
const mindWrap = () => {
  const year = view.brain && wrapOn() && wrapYear(), on = Boolean(year && briefSeen()[wrapKey(year)]), had = document.querySelector('.mindWrap');
  if (!on) { had?.remove(); return; } if (had) return;
  document.body.insertAdjacentHTML('beforeend', `<button class="textBtn briefInvite mindWrap" data-brief="faces"><span class="wrapGlow">Wrapped ${year.name}</span>${ICONS.chevRight}</button>`);
};

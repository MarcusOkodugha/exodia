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
const wrapOthers = (year) => (year.trial || !featureOn('friends') || !body3dOn() || !doorsOn() ? [] : friendsList().filter((friend) => (otherPiled() && otherYear(friend, year)) || otherGrown(friend, year)).slice(0, OTHERS_MOST));

// The Wrap's own scene of plates and what they weigh, with this friend standing by it (48-plates.js). Until that scene can take somebody else
// it is left out: never an older drawing of it.
const otherPiled = () => typeof wrapHeap === 'function' && wrapHeap.length > 3;
const otherPiles = async (mine, friend, { days, kg }) => { if (otherPiled()) await wrapHeap(mine, days, kg, { name: otherFirst(friend), cm: friend.body?.cm || 178, title: otherFirst(friend) }); };

/* the faces over the dark, in the room the pile has too; the one you pick, or nobody after a while */
const othersPick = async (mine, list, seen) => {
  const { over } = mine, box = document.createElement('div'); box.className = 'briefSand wrapFaces';
  box.innerHTML = `<div>${list.map((friend) => `<button class="tgP${seen.has(friend.handle) ? ' had' : ''}" data-brief="friend" data-handle="${esc(friend.handle)}" aria-label="${esc(friend.name)}, Wrapped ${mine.year.name}">${avatar(friend.name)}<span class="tgName">${esc(otherFirst(friend))}</span></button>`).join('')}</div>`;
  over.prepend(box); mine.faces = box; requestAnimationFrame(() => box.classList.add('on'));
  briefSay(mine, null); await briefWait(mine, 700);
  if (time) timeClose(); if (view.musclePick) pickMuscle(null); briefPage('#/'); /* it is dark now: yours stands there again */
  briefSay(mine, seen.size ? 'Anyone else?' : 'See how their year went', SQUAD_ICON, 'Your friends\u2019 Wrapped');
  const picked = await new Promise((done, not) => {
    const wait = () => { clearTimeout(mine.timer); mine.timer = setTimeout(() => done(null), OTHERS_WAIT); };
    mine.skip = (why) => { clearTimeout(mine.timer); not(why); }; mine.pick = (handle) => { clearTimeout(mine.timer); done(handle); };
    box.addEventListener('pointermove', wait); wait(); /* never gone while you move over them */
  });
  mine.pick = null; return list.find(({ handle }) => handle === picked) || null;
};
const othersGone = (mine) => { const box = mine.faces; if (!box) return; mine.faces = null; box.inert = true; box.classList.remove('on'); setTimeout(() => box.remove(), 720); };

/* the few shapes they grow through, built while it is still dark: one that comes too late left the place of the body empty for a moment */
const otherReady = async (mine, friend, days) => { const step = Math.max(1, days.length / 24); for (let at = 0; at < days.length && brief === mine; at += step) { body3d?.prepare?.([asPerson(friendState(friend), () => growPerson(days[Math.floor(at)]))]); await new Promise((done) => { setTimeout(done, 12); }); } };

const otherPlay = async (mine, friend) => {
  const { year } = mine, first = otherFirst(friend), title = `${first}\u2019s Wrapped`, grown = otherGrown(friend, year), sums = otherYear(friend, year), say = (words) => briefSay(mine, words, SQUAD_ICON, title);
  if (grown) otherReady(mine, friend, grown.days).catch(() => {});
  await briefThere(mine, 'out', () => { othersGone(mine); if (view.muscleMode !== 'strength') view.muscleMode = 'strength'; briefPage(`#/friend/${friend.handle}`); if (grown) timeOpen(grown.days[0]); });
  say(`This was ${first}\u2019s year`); wrapFigure()?.throwSpin?.(0.02); await briefWait(mine, 1800);
  if (grown) {
    await briefDays(mine, grown.days.at(-1), 5200); wrapFigure().shineAll(2.6, 1800); buzz(8);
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

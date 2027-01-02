'use strict';
// The Wrap: your year in Exodia, told as the brief is (Marcus, 28 Dec: "You see your training, you see your friends, your levels, your
// PRs. We want to show everything, like a brief but everything: music played, friends you added, connected with, and everything").
//
// The brief's player, sound, words and places (37-brief.js), only over a year: this file counts the year and says it, and draws nothing.
// Every number is counted from your own log as the calendar counts it; a scene without anything to tell is left out, nothing is made up.
// A locked note is never in it and it asks no AI. Marcus only (`wrap`) until he says it is ready.
const wrapOn = () => briefOn() && featureOn('wrap');
/* in December this year, in January the one that just ended; the rest of the year there is none */
const wrapYear = () => {
  const today = todayIso(), month = Number(today.slice(5, 7)), year = Number(today.slice(0, 4)) - (month === 1 ? 1 : 0);
  if (month !== 12 && month !== 1) return null;
  const from = `${year}-01-01`, last = `${year}-12-31`;
  return { name: String(year), from, to: last < today ? last : today };
};
const wrapName = ({ name }) => `Exodia Wrapped ${name}`;
const wrapKey = ({ name }) => `wrap|${name}`;
/* the Wrap as somebody else would get it, on your own log (Marcus, 28 Dec: "for those who don't have anything in their brain, … so they still get
   those cool animation, but they haven't really started yet"): without a note, or with only your first four days. From the Developer list */
const wrapTrial = (few) => { const year = wrapYear() || { name: todayIso().slice(0, 4), from: `${todayIso().slice(0, 4)}-01-01`, to: `${todayIso().slice(0, 4)}-12-31` }, days = growDays(); return { ...year, trial: true, ...(few && days.length ? { from: days[0], to: days[Math.min(3, days.length - 1)] } : {}) }; };
const WRAP_FEW = 8; /* fewer days than this: their first training, and no small numbers */
const wrapIn = ({ from, to }, iso) => iso >= from && iso <= to;
const wrapDays = (year) => growDays().filter((iso) => wrapIn(year, iso)); /* lifting, cardio and visits, each day once, as in the calendar */
const wrapInvite = () => {
  const year = wrapOn() && wrapYear();
  if (!year || !wrapDays(year).length) return '';
  /* said in full on a line of its own, first (Marcus, 28 Dec: "have it more clear like spotify dose it you exodia wrapped 2026 is redy"); only "2026" beside the brief was easy to miss */
  const seen = briefSeen()[wrapKey(year)];
  /* warm and shimmering before and after you have had it (Marcus, 28 Dec: "it should be glowing, warm, shimmering, so you catch your eye that you want to do it, you want to play it again"); had, it says no "again" (Marcus, 29 Dec).
     Marcus, 29 Dec: "Wrapped should always shimmer and shine". An orange play button stood here from v1026 to v1061: "a super ugly button … Take it back" */
  return `<button class="textBtn briefInvite clay" data-brief="wrap"><span class="wrapGlow">${wrapLeft(year) ? `Continue your Wrapped ${year.name}` : seen ? `Your Wrapped ${year.name}` : `Your ${wrapName(year)} is ready`}</span>${ICONS.chevRight}</button>`;
};
// The first time you are on Home with nothing else going on, the line catches your eye once: the page steps back, a light runs through the
// words, and it is the calm line again (Marcus, 30 Dec: "the first time you think you have their attention at home, you can grab their eye to
// look at it and then stay in this state where it's right now shimmering is perfect"). Once a year on a device. Only light: nothing gets
// another size or place, and a finger, a key or a scroll ends it at once. Held by tools/wrap-check.cjs.
const EYE_ALL = 3600, EYE_DIM = 2200, EYE_LOOK = 900; /* all of it; how long the page stands back; how often it looks whether you are there */
let wrapEye = null, wrapEyeTimer = null, wrapEyeFrom = 0;
const wrapEyeKey = () => { const year = wrapOn() && !asFriend && !view.preview && wrapYear(); return year && wrapDays(year).length ? `wrapEye|${year.name}` : null; };
const wrapEyeEnd = (seen) => { if (seen) briefSaw(seen); clearTimeout(wrapEye.dims); wrapEye = null; document.documentElement.classList.remove('wrapEye', 'wrapEyeDim', 'wrapEyeCut'); if (!seen) wrapEyeSoon(); };
const wrapEyeCut = () => { if (!wrapEye || wrapEye.cut) return; wrapEye.cut = Date.now(); document.documentElement.classList.remove('wrapEyeDim'); document.documentElement.classList.add('wrapEyeCut'); };
const wrapEyeLine = () => document.querySelector('.homePage .briefInvites .briefInvite');
const wrapEyeGo = (key) => {
  const { classList, style } = document.documentElement, mine = wrapEye = { at: Date.now(), line: wrapEyeLine(), cut: 0 };
  style.setProperty('--eyeAt', '0ms'); classList.add('wrapEye'); mine.line.getBoundingClientRect(); classList.add('wrapEyeDim');
  mine.dims = setTimeout(() => classList.remove('wrapEyeDim'), EYE_DIM);
  setTimeout(() => wrapEyeEnd(mine.cut && mine.cut - mine.at < 1300 ? null : key), EYE_ALL); /* ended before you can have seen it: another time */
};
const wrapEyeSoon = () => {
  if (wrapEye) { const line = wrapEyeLine(); if (line && line !== wrapEye.line) { wrapEye.line = line; document.documentElement.style.setProperty('--eyeAt', `${wrapEye.at - Date.now()}ms`); } return; } /* a redraw meanwhile: on from where it was */
  if (wrapEyeTimer || view.route !== 'home' || reducedMotion.matches) return;
  const year = wrapOn() && wrapYear(); if (!year || briefSeen()[`wrapEye|${year.name}`]) return;
  wrapEyeFrom ||= Date.now();
  wrapEyeTimer = setTimeout(() => {
    wrapEyeTimer = null; const key = wrapEyeKey(); if (!key || briefSeen()[key]) return; /* the days are counted here, never while a set you just added is being drawn */
    const box = wrapEyeLine()?.getBoundingClientRect();
    /* the head on Home first: getting it ready takes the phone's whole attention, and nothing here may stutter */
    if (box && box.top > 60 && box.bottom < innerHeight * 0.7 && momentQuiet() && !view.moment && !moments().length && (headLive || Date.now() - wrapEyeFrom > 9000)) wrapEyeGo(key); else wrapEyeSoon();
  }, EYE_LOOK);
};
for (const kind of ['pointerdown', 'keydown', 'wheel', 'touchmove']) document.addEventListener(kind, wrapEyeCut, { passive: true, capture: true });

/* ---------- counting the year ---------- */
// The same scenes play a friend's year (Marcus, 29 Dec: "Just reuse the rap … as much as possible"; 52-wrap-friends.js): then mine.part is the
// friend and mine.first their first name, their log is looked at only inside wrapAs, and their own page stands where Home is.
const wrapAs = (mine, count) => (mine.part ? asPerson(friendState(mine.part), count) : count());
const wrapPage = (mine) => { if (mine.part) briefPage(`#/friend/${mine.part.handle}`); else if (!['home', 'trends'].includes(view.route)) briefPage('#/'); if (view.muscleMode !== 'strength') view.muscleMode = 'strength'; };
const wrapTimes = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
// Only the big lifts are named and shown in the Wrap (Marcus, 29 Dec, about a cable fly: "is boring … remove it from the graph. Nobody cares"):
// the squats, presses and deadlifts, rows with a bar, pull-ups and dips. Without any of them, the lift with the most weight. Every PR still counts.
const WRAP_BIG = new Set(['Pull-Up', 'Chin-Up', 'Dips', 'Barbell Row', 'Pendlay Row', 'Romanian Deadlift', 'Stiff-Legged Deadlift', 'Pause Deadlift', 'Deficit Deadlift', 'Trap Bar Deadlift', 'Rack Pull', 'Leg Press']);
const wrapIsBig = (name) => Boolean(libraryEntry(name)?.heavy) || WRAP_BIG.has(name);
const wrapBig = (list, weight = ({ name, set }) => liftedMax(name, set)) => { const big = list.filter(({ name }) => wrapIsBig(name)); return big.length || !list.length ? big : [list.reduce((best, one) => (weight(one) > weight(best) ? one : best))]; };
const WRAP_PARTS = ['chest', 'shoulders', 'upperBack', 'lowerBack', 'quads', 'glutes', 'hamstrings']; /* what those lifts are made of: these levels come first */
// The PRs, a few milliseconds at a time: a long log takes a while and the opening plays meanwhile.
const wrapPrs = async (mine) => {
  const { from } = mine.year, best = new Map(), all = []; let count = 0, since = performance.now();
  for (const session of [...state.sessions].filter(({ date }) => wrapIn(mine.year, date))) for (const { name, sets } of session.exercises) {
    if (performance.now() - since > 8) { await new Promise((done) => { setTimeout(done); }); since = performance.now(); if (brief !== mine && !mine.alone) return null; /* alone: for the video to share, 47-share.js */ }
    const pr = bestPr(name, session.date, validSets({ sets })); if (!pr) continue;
    count += 1;
    const max = liftedMax(name, pr.set), had = best.get(name);
    if (!musclesFor(name)?.[1]?.length) continue;
    all.push({ name, date: session.date, set: pr.set });
    if (!(had?.max >= max)) best.set(name, { name, date: session.date, set: pr.set, max });
  }
  /* the big three by the most kilos you held this year, whether that day's set was a PR or not */
  if (!mine.alone) for (const name of SBD) for (const { date, exercises } of state.sessions) if (wrapIn(mine.year, date)) for (const one of exercises) if (one.name === name) for (const set of validSets(one)) if (!set.warmup && Number(set.reps) > 0) { const had = best.get(name), kg = Number(set.kg), top = had?.heavy; if (!top || kg > Number(top.set.kg) || (kg === Number(top.set.kg) && Number(set.reps) > Number(top.set.reps))) best.set(name, { name, date, set, max: liftedMax(name, set), ...had, heavy: { date, set } }); }
  /* somebody without a PR and without the big three still has a best lift: the heaviest set of each other big one (Marcus, 1 Jan: "Everyone should get … the best lift and everything") */
  if (!mine.alone && !best.size) for (const [name, days] of wrapYearSets(mine.year)) for (const { date, good } of days) for (const set of good) { const top = best.get(name)?.heavy; if (!top || Number(set.kg) > Number(top.set.kg)) best.set(name, { name, date, set, max: liftedMax(name, set), heavy: { date, set } }); }
  return wrapPrList(count, all, best, (name) => Math.max(0, ...priorSets(name, from).map((set) => liftedMax(name, set))), (name) => Math.max(0, ...priorSets(name, from).map((set) => Number(set.kg) || 0)), !mine.alone);
};
const wrapPrList = (count, all, best, beforeOf, kgOf = () => 0, kilos = true) => { /* the video to share still picks its lifts as it did: `kilos` off */
  /* what you could before the year; a lift that is new this year has nothing to grow from and comes after the others */
  /* each by the most kilos you really had in your hands (Marcus, 30 Dec: "why doesn't it show me … 290 for 1 … the most impressive lifts should be shown"),
     and the big three by the heaviest set of the whole year: 290 for 1 gave way to a set of ten that counted as more, and to a PR of another year (Marcus, 30 Dec, again:
     "Show the most impressive lift. Mine is probably 290 for one"). The big three first, the one with the most kilos last on the stage */
  const heaviest = (one) => all.reduce((top, each) => (each.name === one.name && Number(each.set.kg) > Number(top.set.kg) && liftedMax(each.name, each.set) >= one.max * 0.92 ? each : top), one);
  const list = [...best.values()].map((one) => { const { date, set } = kilos ? one.heavy || heaviest(one) : one, max = liftedMax(one.name, set), before = beforeOf(one.name); return { ...one, date, set, max, before, more: before ? max - before : 0, hadKg: kgOf(one.name) }; });
  const big = ({ name, more }) => (SBD.includes(name) && (kilos || more >= 1) ? 1 : 0);
  const named = wrapBig(all), names = new Set(named.map(({ name }) => name));
  return { count, all: all.sort((one, two) => (one.date < two.date ? -1 : one.date > two.date ? 1 : 0)), names, list: list.filter(({ name, heavy }) => names.has(name) || (kilos && heavy)) /* also one you never beat, such as the only heavy deadlift of the year */.map((one) => ({ ...one, only: !all.some(({ name }) => name === one.name) })).sort((one, two) => big(two) - big(one) || (kilos && big(one) ? Number(two.set.kg) - Number(one.set.kg) : two.more - one.more || two.max - one.max)).slice(0, 5) };
};
// What each muscle was when the year began, as far as the log knows it (Marcus, 29 Dec: "color on anatomy looks wrong, shoulders gray … have real"):
// one without a lift by then has the first level it ever got, never none; and a log that only just began says Beginner of somebody who is
// Intermediate or more today, so there it is the first level above that. Somebody who really was a Beginner this year stays one.
const wrapStart = (from) => {
  growFresh(); if (growCache.start?.sig === `${growCache.sig}|${from}`) return growCache.start.levels;
  const days = growDays(), levels = { ...growLevels(from) }, today = growLevels(days.at(-1));
  for (const [key] of MUSCLES) {
    const least = today[key] >= 3 ? 2 : 0.01; if (!(today[key] > 0) || levels[key] >= least) continue;
    let low = 0, high = days.length - 1; while (low < high) { const middle = (low + high) >> 1; if (growLevels(days[middle])[key] >= least) high = middle; else low = middle + 1; }
    levels[key] = growLevels(days[low])[key];
  }
  growCache.start = { sig: `${growCache.sig}|${from}`, levels }; return levels;
};
/* the levels between two, the lowest first */
const levelsVia = (from, to) => STRENGTH_TIERS.filter((one) => TIER_RANK[one[2]] > from && TIER_RANK[one[2]] < to).reverse();
const wrapLevels = (year) => {
  const all = growDays(), days = wrapDays(year), start = all.filter((iso) => iso < year.from).at(-1) || days[0], from = start === all[0] ? all[1] : start; /* nothing is rated on the very first day */
  if (!from || from >= days.at(-1)) return [];
  const [was, now] = [wrapStart(from), growLevels(days.at(-1))], tier = (level) => tierOf(level || 0), rank = (level) => TIER_RANK[tier(level)?.[2]] || 0;
  return MUSCLES.filter(([key]) => rank(was[key]) && rank(now[key]) > rank(was[key])).map(([key, title]) => ({ key, title, was: tier(was[key])[1], via: levelsVia(rank(was[key]), rank(now[key])), tier: tier(now[key]), level: now[key], more: now[key] - was[key] })).sort((one, two) => WRAP_PARTS.includes(two.key) - WRAP_PARTS.includes(one.key) || TIER_RANK[two.tier[2]] - TIER_RANK[one.tier[2]] || two.more - one.more);
};
// The day your training became more regular (Marcus, 28 Dec: "find the day and say on this day something happened and then next text you
// locked in"): the training day with the biggest step up in days a week between the eight weeks before it and the eight from it on. At
// least one day a week more, two in all, and four weeks to look at on both sides; your very first weeks in Exodia are not such a day.
const TURN_LONG = 56, TURN_LEAST = 28;
const wrapTurn = (year, all = growDays(), days = wrapDays(year)) => {
  const [first] = all; let turn = null;
  for (const iso of days) {
    const back = Math.min(TURN_LONG, daysBetween(first, iso)), on = Math.min(TURN_LONG, daysBetween(iso, year.to) + 1);
    if (back < TURN_LEAST || on < TURN_LEAST) continue;
    const [from, to] = [addDays(iso, -back), addDays(iso, on - 1)], was = all.filter((day) => day >= from && day < iso).length * 7 / back, now = all.filter((day) => day >= iso && day <= to).length * 7 / on;
    if (now < 2 || now - was < 1 || now < was * 1.4) continue;
    const step = (now - was) * Math.sqrt(back * on / (back + on));
    if (!(turn?.step >= step)) turn = { iso, from, to, was, now, step, weeks: back === on ? Math.round(on / 7) : 0 };
  }
  return turn;
};
const wrapTogether = (year) => {
  const times = new Map();
  if (!featureOn('friends') || !body3dOn()) return null;
  for (const { date } of view.social?.past || []) if (wrapIn(year, date)) for (const name of trainedWith(date)) times.set(name, (times.get(name) || 0) + 1);
  const known = friendsList(), handle = (name) => known.find((friend) => friend.name === name)?.handle, list = [...times].filter(([name]) => handle(name)).sort((one, two) => two[1] - one[1]).slice(0, 4);
  if (!known.length) return null;
  /* friends came to Exodia in 2026, so all of them are of that year. For a later year the day itself has to come from the server first */
  const added = year.name === '2026' ? `${wrapTimes(known.length, 'friend')} connected with you on Exodia in ${year.name}` : '';
  if (!list.length) return added ? { names: [], handles: known.slice(0, 4).map((friend) => friend.handle), says: added } : null;
  const said = list.map(([name, count], index) => `${name.split(' ')[0]} ${index ? count : wrapTimes(count, 'time')}`);
  return { names: list.map(([name]) => name), handles: list.map(([name]) => handle(name)), says: `You trained with ${said.length > 1 ? `${said.slice(0, -1).join(', ')} and ${said.at(-1)}` : said[0]}`, then: added };
};
// The name of a year, out of what was really trained (Marcus, 30 Dec: "give name for the year. Yeah, easy, do it"): each name has a reason, and the
// reason that stands out most wins. wrapCalled(year) is the one place for it: the end of the Wrap and the picture to share both ask here.
// '' when there is too little to say. For a friend ask inside wrapAs, as for everything of theirs.
const YEAR_GAP = 21; /* days away before a return is a comeback */
const wrapNamed = (year) => {
  const all = growDays(), days = wrapDays(year), names = []; if (days.length < WRAP_FEW) return null;
  const rate = (list, from, to) => list.filter((iso) => iso >= from && iso < to).length * 7 / Math.max(7, daysBetween(from, to)), of = (many) => many.toFixed(1).replace('.', ',').replace(',0', ''), say = (score, name, why) => names.push({ score, name, why });
  /* away for three weeks or more, and then at least as often as before for four weeks */
  for (const [at, iso] of days.entries()) { const was = days[at - 1] || all.filter((day) => day < iso).at(-1), gap = was ? daysBetween(was, iso) : 0, on = daysBetween(iso, year.to) + 1; if (gap < YEAR_GAP || on < 28) continue;
    const after = rate(all, iso, addDays(iso, Math.min(56, on))), before = rate(all, addDays(was, -55), addDays(was, 1)); if (after >= 2 && after >= before) say(3.2 + gap / 60, 'The Comeback', `Back after ${gap} days away`); }
  const turn = wrapTurn(year, all, days), ups = wrapLevels(year).length; if (turn) say(turn.now - turn.was, 'The Lock-In', `From ${of(turn.was)} to ${of(turn.now)} days a week`);
  if (ups >= 4) say(ups / 5, 'The Level-Up', `Leveled up ${ups} times`);
  /* Monday to Sunday, as the picture you share counts them: 42 weeks here were 44 there (1 Jan). Whole weeks away before your first day this year count too, when you trained before it */
  const steady = pictureSteady(year, days), kept = steady.count, off = all[0] < year.from ? Math.floor(daysBetween(year.from, steady.first) / 7) : 0, weeks = steady.weeks + Math.max(0, off);
  if (weeks >= 12 && kept >= weeks * 0.9) say(kept === weeks ? 3 : 2, kept === weeks ? 'The Unbroken' : 'The Steady One', `Trained in ${kept} of ${weeks} weeks`);
  if (all[0] >= year.from && weeks >= 4) say(1.8, 'The First Chapter', `It began on ${dayMonth(all[0])}`);
  say(0, 'The Groundwork', `${wrapTimes(days.length, 'day')} to build on`);
  return names.reduce((best, one) => (one.score > best.score ? one : best));
};
const wrapCalled = (year) => (year && wrapNamed(year)?.name) || '';
// Your twin (Marcus, 28 Dec: "also show tour twin"): the friend who trains most like you, by what they share with you anyway, their best set
// of each lift. The more of your lifts of this year you have in common, and the closer you are in them, the more alike. From three lifts on.
const TWIN_LEAST = 3, TWIN_NEAR = 0.9;
// A friend's twin, in their Wrapped (Marcus, 1 Jan: "Everyone should get a twin as long as it's possible"), is found the same way among you and the
// friends you see: `part` is that friend, and everything of theirs is counted as them. You are in it as your friends are, by your best set of each lift.
const twinMe = () => { const tops = new Map(); for (const { exercises } of state.sessions) for (const { name, sets } of exercises) for (const set of validSets({ sets })) { const max = liftedMax(name, set); if (!set.warmup && max > (tops.get(name)?.max || 0)) tops.set(name, { name, set, max }); } return { me: true, handle: 'me', name: myName(), shares: { strength: true }, body: { ...state.body, exact: true }, tops: [...tops.values()], place: view.social?.me?.place || null }; };
const wrapTwin = (year, part = null) => {
  if (!featureOn('friends') || !body3dOn() || (part && !part.shares?.strength)) return null;
  const as = (one, count) => (one && !one.me ? asPerson(friendState(one), count) : count()), body0 = part ? part.body : state.body;
  const mine = new Map(), known = (name) => musclesFor(name)?.[1]?.length, close = (one, two) => Math.min(one, two) / Math.max(one, two), mean = (list) => list.reduce((sum, one) => sum + one, 0) / list.length;
  as(part, () => { for (const { date, exercises } of state.sessions) if (wrapIn(year, date)) for (const { name, sets } of exercises) if (known(name)) for (const set of validSets({ sets })) { const max = liftedMax(name, set); if (max > (mine.get(name) || 0)) mine.set(name, max); } });
  const alike = [...(part ? [twinMe()] : []), ...friendsList()].filter((friend) => friend.shares?.strength && friend.handle !== part?.handle).map((friend) => {
    const theirs = as(friend, () => new Map((friend.tops || []).filter(({ name, set }) => known(name) && set).map(({ name, set }) => [name, liftedMax(name, set)]).filter(([, max]) => max > 0)));
    const both = [...mine].filter(([name]) => theirs.has(name)).map(([name, max]) => ({ name, max, other: theirs.get(name), near: close(max, theirs.get(name)) }));
    return { friend, both, like: both.reduce((sum, { near }) => sum + near, 0) / (mine.size + theirs.size - both.length) };
  }).filter(({ both }) => both.length >= TWIN_LEAST).sort((one, two) => two.like - one.like);
  if (!alike.length) return null;
  const [{ friend, both }] = alike, first = friend.me ? 'You' : friend.name.split(' ')[0], kg = (max) => `${Math.round(max)}\u00a0kg`, percent = (part) => `${Math.round(part * 100)}\u00a0%`;
  /* how alike, counted out of what your twin shares and nothing else (Marcus, 29 Dec: "his stats are 95% match or whatever"), each the smaller
     part of the larger: the body, its height and weight; the strength, your e1RM in every lift you both do; the balance, how your levels
     lie over the muscles, each against your own middle, so a stronger one of the same build is still your match. The match is the middle of them. */
  const levels = as(part, () => growLevels(wrapDays(year).at(-1))) || {}, theirs = as(friend, () => ({ ...muscleLevels() })), rated = MUSCLES.map(([key]) => key).filter((key) => levels[key] > 0 && theirs[key] > 0), [own, their] = [levels, theirs].map((all) => mean(rated.map((key) => all[key])));
  const body = [[body0?.cm, friend.body?.cm], [body0?.kg, friend.body?.kg]].filter(([one, two]) => Number(one) > 0 && Number(two) > 0).map(([one, two]) => close(Number(one), Number(two)));
  const parts = [body.length && ['body', mean(body)], ['strength', mean(both.map(({ near }) => near))], rated.length > 3 && ['balance', mean(rated.map((key) => close(levels[key] / own, theirs[key] / their)))]].filter(Boolean), match = mean(parts.map(([, part]) => part));
  /* the numbers of yours that lie closest to theirs, each in its own unit, the closest last: what you both lift, the days you trained and, when they show it, what you weigh */
  const theirDays = ringDays(friend, year)?.size, days = part ? ringDays(part, year)?.size : wrapDays(year).length, near = [...both.map(({ name, max, other, near: part }) => ({ what: name, you: kg(max), them: kg(other), near: part, kind: SBD.includes(name) ? 'big' : 'lift' })),
    theirDays && days && { what: 'days trained', you: String(days), them: String(theirDays), near: close(days, theirDays), kind: 'days' }, friend.body?.exact && (!part || part.body?.exact) && Number(friend.body.kg) > 0 && Number(body0?.kg) > 0 && { what: 'bodyweight', you: kg(body0.kg), them: kg(friend.body.kg), near: close(Number(body0.kg), Number(friend.body.kg)), kind: 'body' }].filter(Boolean).sort((one, two) => two.near - one.near);
  const [closest] = near, best = [closest, ...near.filter((one) => one !== closest && one.near >= TWIN_NEAR && (one.kind !== 'lift' || near.filter(({ kind }) => kind !== 'lift').length < 3))].slice(0, 3).reverse();
  return { near: best.map((one) => ({ ...one, says: percent(one.near) })), place: part ? (part.place && friend.place) || null : twinPlace(friend, first), from: part?.place || null, names: [friend.name], handles: [friend.handle], row: part ? [part.handle, friend.handle] : null, first, match: Math.round(match * 100), parts: parts.map(([what, part], at) => `${at ? what : `${what[0].toUpperCase()}${what.slice(1)}`} ${percent(part)}`).join(', ').replace(/([a-z]) (?=\d)/g, '$1\u00a0') };
};
// It gets ready first (Marcus, 28 Dec: "it really needs to like get ready or something, and then you see your twin … like one more thing, you have
// a twin"): the dark, the song steps back, two lines out of dust, then their
// first and last name, large, as the song comes back (Marcus, 29 Dec: "say his first name and last name at the reveal"), and the two of you. Just before
// the name, the Earth: a signal from your town hits your twin's (Marcus, 28 and 29 Dec: "show a line from his location to mine", "show before you
// reveal the twin … Timing needs to be good. I just don't want to make the whole rap longer"); without a place it is left out.
/* the name as they wrote it, whole on one line: a long one is set smaller, never cut */
const twinName = (mine, name, ms) => {
  const { hello } = mine; hello.style.fontSize = ''; hello.innerHTML = `<span>${esc(name)}</span>`;
  const style = getComputedStyle(hello), room = hello.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight), { width } = hello.firstChild.getBoundingClientRect();
  if (width > room) hello.style.fontSize = `${Math.floor(parseFloat(style.fontSize) * room / width)}px`;
  briefDust(mine, esc(name), ms);
};
/* from its first dark to the moment they stand there, ms, measured: that falls on the song's third drop */
const TWIN_LEAD = 7600, TWIN_FAR = 3800, TWIN_ALONE = 2300;
const wrapReveal = async (mine, twin) => {
  const { over, hello } = mine, way = wrapWay(twin), dark = document.createElement('div'); dark.className = 'briefSand'; over.prepend(dark); hello.classList.add('mid');
  const lift = () => { setTimeout(() => dark.classList.remove('on'), 0); setTimeout(() => dark.remove(), 900); };
  try {
    try {
      briefSay(mine, null); requestAnimationFrame(() => dark.classList.add('on')); await songTo(mine, SONG.drops[2], twinLead(twin), 700, 0.12);
      briefDust(mine, 'One more thing', 2600); const said = performance.now();
      /* the Earth is laid ready behind these words, when we know where your twin is */
      let ends = await way; if (ends) try { briefList(mine, false); let wrong = null; await briefThere(mine, 'in', () => { try { mine.signal = wrapSignal(mine, ends.from, ends.to); } catch (why) { wrong = why; } /* thrown in the dark it would never get light again */ }); if (wrong) throw wrong; } catch (why) { if (brief !== mine || why === GONE || why === NEXT) throw why; console.warn('brief', why); ends = null; }
      await briefWait(mine, Math.max(0, (ends ? 3500 : 3600) - (performance.now() - said)));
      briefDust(mine, mine.part ? `${esc(mine.first)} has a twin` : 'You have a twin', 1700);
      let from = performance.now();
      if (ends) {
        /* the words blow away over the Earth while it fires, and the hit falls on the beat; the city stands there while the two of you get ready */
        const boom = launchOn(mine.sound); try {
          await briefWait(mine, 650); dark.classList.remove('on'); await briefWait(mine, 150);
          const { ms } = songSpot(mine, SIGNAL_LONG, 0, 0), beat = SONG.bar * 500, run = songNow(mine) === null ? SIGNAL_LONG : ms - Math.floor(Math.max(0, ms - SIGNAL_LONG * 0.8) / beat) * beat;
          mine.signal.fire(run); boom?.charge(run / 1000); await briefWait(mine, run);
          mine.signal.hit(); boom?.strike(); buzz(20); signalCity(mine, ends.says, mine.signal.at());
          briefSay(mine, `${ends.km < 10 ? ends.km.toFixed(1).replace('.', ',') : Math.round(ends.km).toLocaleString('sv-SE')}\u00a0km from ${mine.first || 'you'}, the same lifts`, DOORS.earth[1], mine.part ? `${mine.first}\u2019s twin` : 'Your twin', 'map');
          await briefWait(mine, 1900); if (songNow(mine) !== null && songNow(mine) < SONG.drops[2]) await songReach(mine, SONG.drops[2], 1700); /* the map stands until the two of you are due: the city alone on black was an empty wait */ from = performance.now() - 1760; dark.classList.add('on'); briefSay(mine, null);
        } finally { setTimeout(() => boom?.off(), 1800); }
      }
      /* the two of you get ready behind the dark, so the name, the body and the song come at the same moment (Marcus, 29 Dec: "show his full name at the reveal, as at the same time his body is shown") */
      await briefThere(mine, 'out', () => { document.documentElement.classList.add('wrapTwin'); briefSquad((twin.row || twin.handles).filter((one) => one !== 'me'), undefined, twin.row); }); await briefWait(mine, Math.max(0, 1760 - (performance.now() - from))); await songReach(mine, SONG.drops[2], 400);
      const gone = hello.cloneNode(false); gone.append(...hello.childNodes); over.append(gone); if (ends) requestAnimationFrame(() => gone.classList.add('off')); setTimeout(() => gone.remove(), 1000); /* these words still blow away while the name comes */
      hello.style.top = ''; hello.className = 'title briefHello twin'; twinName(mine, twin.names[0], 60000);
      /* your twin first and alone, with their name, and then you beside them (Marcus, 30 Dec: "it should reveal the person, so not myself, my twin, and his name, and then he comes to the screen together with me") */
      body3d.appearIn(TWIN_ALONE, 1500, 1, 0, 0, null, true); body3d.faceMuscle('chest'); await briefWait(mine, 400); lift(); soundMain(mine.sound, 1, 0.15); buzz(12); await briefWait(mine, TWIN_ALONE + 1500); /* the dust is on its way before the dark goes: no empty second */
      /* where the match comes from (Marcus, 30 Dec: "where does this number come from? … highlight what is making us really similar"): your closest numbers side by side, each at its own body, and then all of it in one */
      const alike = wrapCount(mine, 'pair alike'); try {
        briefSay(mine, mine.part ? 'Their closest numbers' : 'Your closest numbers', SQUAD_ICON, 'Lifts by e1RM', '');
        for (const { you, them, what, says } of twin.near) { alike.pair([you, mine.first || 'You'], [says, what], [them, twin.first]); alike.beat(); buzz(6); await songBeat(mine, 1900); }
      } finally { alike.off(); }
      const count = wrapCount(mine, 'match'); count.say(0, 'match'); body3d.faceMuscle('chest');
      briefSay(mine, twin.parts, SQUAD_ICON, 'The match is counted from', '');
      const began = performance.now(), up = (now) => { if (brief !== mine || !count.box.isConnected) return; const t = Math.min(1, (now - began) / 1100); count.say(`${Math.round(twin.match * (1 - (1 - t) ** 3))}\u00a0%`, 'match'); if (t < 1) requestAnimationFrame(up); else { body3d.shineAll(2.6, 1500); buzz(8); } }; requestAnimationFrame(up);
      try { await songBeat(mine, 2900); briefSay(mine, `${mine.part ? 'They' : 'You'} would have a legendary lift together`, SQUAD_ICON, mine.part ? (twin.first === 'You' ? `You and ${mine.first}` : `${mine.first} and ${twin.first}`) : `You and ${twin.first}`, ''); body3d.throwSpin?.(0.03); await songBeat(mine, 2900); } finally { count.off(); }
      body3d.scatter(1300);
    } finally { lift(); hello.classList.remove('mid'); if (brief === mine) soundMain(mine.sound, 1, 0.5); }
  } finally { wrapHelloOff(mine); document.documentElement.classList.remove('wrapTwin'); }
};
/* the song steps back, and in that quiet it is moved, unheard, to where its own build-up carries you to a drop: the second at the end of "You locked
   in", the third as your twin stands there. far: from here to that drop, ms, measured; `loud`: how loud it is from there on */
const songTo = async (mine, spot, far, ms, loud) => {
  const { sound } = mine, now = songNow(mine);
  if (now === null || sound.tune || Math.abs(now + far / 1000 - spot) < 2.5) { soundMain(sound, loud, 0.4); await briefWait(mine, ms); return; }
  soundMain(sound, 0, 0.16); await briefWait(mine, ms); if (songNow(mine) !== null) { sound.audio.currentTime = spot - (far - ms) / 1000; await briefWait(mine, 120); } soundMain(sound, loud, 0.6); /* it comes up once it is there */
};
const twinLead = (twin) => TWIN_LEAD + (twin.place && earthOn() ? TWIN_FAR : 0);
/* worked out once, when the first asks */
const yourTwin = (mine) => (mine.twin === undefined ? mine.twin = wrapTwin(mine.year, mine.part) : mine.twin);
/* the big words go softly, and the place they stood in is free for the next */
const wrapHelloOff = (mine) => { const { hello } = mine, was = [...hello.children]; if (!was.length || hello.dataset.off) return; hello.dataset.off = '1'; hello.classList.add('off'); setTimeout(() => { delete hello.dataset.off; hello.className = 'title briefHello'; hello.style.fontSize = ''; if (hello.firstElementChild === was[0]) hello.innerHTML = ''; }, 420); };
// What counts while the picture moves (Marcus, 29 Dec: "in the top, nothing's happening"): one large number at the top left.
const wrapCount = (mine, kind = '') => {
  const box = document.createElement('div'); box.className = `wrapCount ${kind}`; box.innerHTML = '<b></b><span></span>';
  /* the number before it is gone first: for half a second the two lay over each other (Marcus, 2 Jan: "why does it look like this?") */
  for (const old of mine.over.querySelectorAll('.wrapCount')) { old.style.transitionDuration = '0.2s'; box.style.transitionDelay = '0.2s'; } mine.over.append(box); requestAnimationFrame(() => box.classList.add('on'));
  const [big, small] = box.children;
  return { box, say(number, words) { if (big.textContent !== String(number)) big.textContent = number; if (small.textContent !== words) small.textContent = words; },
    /* two numbers of the same size, side by side; the second is left out when it isn't known */
    pair(...cells) { const on = cells.filter(Boolean); if (box.children.length !== on.length || !box.querySelector('div')) box.innerHTML = on.map(() => '<div><b></b><span></span></div>').join(''); on.forEach((cell, at) => { const { children } = box.children[at]; cell.forEach((words, i) => { if (children[i].textContent !== String(words)) { children[i].textContent = words; if (!i) children[i].classList.toggle('longer', String(words).length > 3); } }); }); },
    beat() { box.animate([{ transform: 'scale(1.16)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }); },
    off() { box.style.transitionDelay = ''; box.classList.remove('on'); setTimeout(() => box.remove(), 420); } };
};
// Where you train: the place most of your logged days were at, else the area you show your friends, else where you write most of your notes.
const wrapHome = async () => {
  const most = (spots) => { const all = []; for (const { spot, iso } of spots) { const near = all.find((one) => earthApart(one.spot, spot) < 0.5); if (near) near.days.add(iso); else all.push({ spot, days: new Set([iso]) }); } return all.sort((one, two) => two.days.size - one.days.size)[0]?.spot; };
  const lifts = most(spotsKept().filter((spot) => spot.logged && spotExact(spot)).map((spot) => ({ spot, iso: spot.iso }))), shown = view.social?.me?.place;
  if (!lifts && shown) return shown;
  const spot = lifts || (notesOn() ? most(notes.filter((note) => !note.locked && spotExact(note.spot)).map((note) => ({ spot: note.spot, iso: isoOf(note.at) }))) : null);
  return spot ? areaAt(spot) : null;
};
// Where your twin trains: the area they show you (51-area.js), and no longer once they take it back; without one, what you wrote about them
// yourself, on your own notes and seen by nobody else ("My twin trains in Rome", or their first name; Marcus, 29 Dec: "Set [the twin's] location to").
const TWIN_SHOWN = 'exodia.twinShown';
const twinSaid = (first) => new RegExp(`(?<![\\p{L}])(?:my twin|min tvilling|${first.replace(/[^\p{L}\p{N}]/gu, '.')})(?: [\\p{L}]+)? (?:trains|lives|tränar|bor) (?:in|i) `, 'iu');
const twinPlace = (friend, first) => {
  const kept = () => { try { return JSON.parse(localStorage.getItem(TWIN_SHOWN) || '[]'); } catch { return []; } };
  if (friend.place) { try { localStorage.setItem(TWIN_SHOWN, JSON.stringify([...new Set([...kept(), friend.handle])])); } catch { /* this visit only */ } return friend.place; }
  if (!notesOn() || kept().includes(friend.handle)) return null;
  const said = twinSaid(first), note = notes.filter((one) => !one.locked && one.trip?.named && !one.trip.named.whole && said.test(one.text)).sort((one, two) => two.at - one.at)[0];
  return note ? note.trip.named : null;
};
/* "Aarhus, Denmark": a town that came without its country has that of the nearest one we know */
const placeSays = (place) => {
  const near = place.land ? null : (world?.towns || []).filter(({ lat, lon }) => Math.abs(lat - place.lat) < 0.7 && Math.abs(lon - place.lon) < 1.5).sort((one, two) => earthApart(one, place) - earthApart(two, place))[0], land = near ? near.land : place.land || '', name = land.length === 2 ? world?.lands.get(land) : land;
  return name && !place.name.includes(name) ? `${place.name}, ${name}` : place.name;
};
/* the two ends, found while the first words stand there; from your own town when your twin is in another one, else from your area */
const wrapWay = async ({ place, from: theirs }) => { /* theirs: where a friend's own line begins, in their Wrapped */
  if (!earthOn() || !place) return null;
  const late = (ms) => new Promise((done) => setTimeout(() => done(null), ms)), [ready, home] = await Promise.all([Promise.race([Promise.all([earthLoad(), worldLoad()]).then(() => earthDraws), late(2600)]), theirs || Promise.race([wrapHome().catch(() => null), late(2200)])]);
  const from = theirs ? theirs : !home || (isHome(home) && !isHome(place)) ? EARTH_PLACE : home;
  return ready && from.name !== place.name && earthApart(from, place) > 1 ? { from, to: place, km: earthApart(from, place), says: placeSays(place) } : null;
};
// The signal (Marcus, 29 Dec: "that link, but neurons firing animation thing from Stockholm to … Colliding and boom"): over the same Earth, both of
// you on it from the start and the camera still, a bundle of nerves runs from your place to your twin's; what fires along them goes faster and
// faster and hits, all at once. Made of points of light, as the brain is.
const SIGNAL_LONG = 1700;
const wrapSignal = (mine, from, to) => {
  earthShow(earthMoment(todayIso(), 720), false, false, '', null, false);
  Object.assign(earth, { ways: [], places: [], lit: null }); if (ground) Object.assign(ground, { points: [], together: null }); /* only the two of you */
  const beside = desktopQuery.matches, room = beside ? 0.6 : 1, edge = beside ? 0.06 : 0, [high, low] = beside ? [40, 90] : [90, 300]; /* clear of the words, beside them on a computer and over them on the phone */
  earth.between = () => { const [w, h] = earth.space; earth.rest = earth.stage = [w * (room + edge) / 2, (high + h - low) / 2]; earth.tall = h - high - low; earth.wide = [w * edge, w * room]; }; earth.between();
  earthLook(camFit([from, to], 12.6, 0, earth.tall)); earth.box.classList.add('between'); /* the sun of the day steps aside */
  const { box } = earth, own = earth, canvas = document.createElement('canvas'), g = canvas.getContext('2d'), look = getComputedStyle(document.documentElement), [clay, light, dark] = ['--clay', '--onRoom', '--room'].map((name) => look.getPropertyValue(name).trim()), ends = [from, to].map(earthBall);
  canvas.className = 'twinWay'; canvas.setAttribute('aria-hidden', 'true'); box.querySelector('.earthNames').after(canvas);
  /* one soft point of light in each colour, drawn once and laid down many times */
  const glow = (colour) => { const one = document.createElement('canvas'); one.width = one.height = 48; const c = one.getContext('2d'), fade = c.createRadialGradient(24, 24, 0, 24, 24, 24); fade.addColorStop(0, colour); fade.addColorStop(0.18, colour); fade.addColorStop(0.34, `color-mix(in srgb, ${colour} 34%, transparent)`); fade.addColorStop(1, 'transparent'); c.fillStyle = fade; c.fillRect(0, 0, 48, 48); return one; };
  const warm = glow(clay), white = glow(light), put = (one, x, y, size, seen) => { if (seen <= 0.01) return; g.globalAlpha = Math.min(1, seen); g.drawImage(one, x - size, y - size, size * 2, size * 2); };
  /* the nerves: each its own way out and back in, none straight, with threads that branch off and end; the same every time */
  let seed = 7; const any = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, spread = (reach) => (any() - 0.5) * 2 * reach;
  const nerves = Array.from({ length: 8 }, (_, at) => ({ bow: (at - 3.5) / 3.5 * 0.12 + spread(0.02) + 0.06, waves: [1, 2, 3, 5, 9].map((many) => [many * Math.PI, spread(0.05 / many), any() * 6]), late: any() * 0.12, thick: 0.7 + any() * 0.9 }));
  /* a thread that wanders, thins and forks, from any spot: [x, y, how far along] in shares of its own length */
  const threadOf = (turn, long, deep) => { const dots = [[0, 0, 0]]; let [x, y, way] = [0, 0, turn]; for (let i = 1; i <= 7; i += 1) { way += spread(0.38); x += Math.cos(way) * long / 7; y += Math.sin(way) * long / 7; dots.push([x, y, i / 7]); } return { dots, forks: deep ? Array.from({ length: 1 + (any() < 0.7) }, () => { const at = 2 + Math.floor(any() * 4); return { at, thread: threadOf(turn + (any() < 0.5 ? -1 : 1) * (0.45 + any() * 0.6), long * (0.3 + any() * 0.3), deep - 1) }; }) : [] }; };
  const cells = [0, 1].map(() => Array.from({ length: 11 }, (_, at) => threadOf(at / 11 * Math.PI * 2 + spread(0.25), 0.6 + any() * 0.6, 2)));
  const twigs = nerves.flatMap((nerve) => Array.from({ length: 3 }, () => ({ nerve, at: 0.12 + any() * 0.7, thread: threadOf((any() < 0.5 ? -1 : 1) * (0.5 + any() * 0.5), 0.5 + any() * 0.6, 1) })));
  const sparks = Array.from({ length: 46 }, () => ({ turn: any() * Math.PI * 2, far: 0.2 + any() * 0.9, size: 1 + any() * 1.8, life: 0.5 + any() * 0.8 }));
  let began = 0, long = SIGNAL_LONG, struck = 0, laid = null;
  const name = (words, at, seen, up) => { g.globalAlpha = seen; g.font = `600 ${beside ? 19 : 15}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const side = g.measureText(words).width / 2 + 10, x = Math.max(side, Math.min(own.wide[1] - side, at.x)), y = at.y + (up ? -24 : 24); g.lineWidth = 4; g.strokeStyle = dark; g.strokeText(words, x, y); g.fillStyle = light; g.fillText(words, x, y); };
  const spot = (at, seen, size = 7) => { g.globalAlpha = seen; g.fillStyle = dark; g.beginPath(); g.arc(at.x, at.y, size + 3, 0, 7); g.fill(); g.fillStyle = clay; g.beginPath(); g.arc(at.x, at.y, size, 0, 7); g.fill(); };
  const draw = (now) => {
    if (earth !== own || !canvas.isConnected) return;
    if (brief !== mine) { canvas.remove(); box.classList.remove('between'); own.between = null; earthSize(); earthTrips(); groundPoints(); return; } /* stopped here: you stand on your own Earth again, with all of yours */
    requestAnimationFrame(draw);
    const [w, h] = own.space, sharp = Math.min(2, devicePixelRatio || 1); if (canvas.width !== Math.round(w * sharp) || canvas.height !== Math.round(h * sharp)) { canvas.width = Math.round(w * sharp); canvas.height = Math.round(h * sharp); }
    g.setTransform(sharp, 0, 0, sharp, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
    const [p, q] = ends.map(earthPut), dx = q.x - p.x, dy = q.y - p.y, far = Math.hypot(dx, dy) || 1, still = reducedMotion.matches, t = !began ? 0 : still ? 1 : Math.min(1, (now - began) / long), since = struck ? (now - struck) / 1000 : 0;
    const head = t ** 2.1 * 1.02, calm = struck ? Math.max(0.3, 1 - since * 1.1) : 1, size = Math.max(1, Math.min(1.7, far / 330));
    const on = (nerve, u) => { const out = Math.sin(Math.PI * u), off = nerve.bow * out + nerve.waves.reduce((sum, [many, tall, from0]) => sum + tall * Math.sin(many * u + from0) * Math.min(1, out * 1.6), 0); return [p.x + dx * u - dy * off, p.y + dy * u + dx * off]; };
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round'; /* what looks the same is drawn in one stroke: a thousand small ones each picture are too much for a phone */
    const strokes = new Map(), line = (x, y, x2, y2, wide, colour, seen) => { const step = Math.min(10, Math.round(seen * 10)); if (!step) return; const thick = Math.max(1, Math.round(wide * 2)), key = (colour === light ? 1e4 : 0) + thick * 11 + step; let path = strokes.get(key); if (!path) strokes.set(key, path = { colour, thick: thick / 2, seen: step / 10, way: new Path2D() }); path.way.moveTo(x, y); path.way.lineTo(x2, y2); };
    /* one piece of nerve, lit so much */
    const piece = ([x, y, x2, y2, , wide], lit, seen, glow) => { if (glow + lit > 0.12) line(x, y, x2, y2, wide * 5, clay, (glow + 0.32 * lit) * seen); line(x, y, x2, y2, wide, clay, (0.44 + 0.56 * lit) * seen); if (lit > 0.35) line(x, y, x2, y2, wide * 0.8, light, (lit - 0.35) * 1.45 * seen); };
    /* `grown`: how much of it is there; `fire`: how far the light in it has come */
    const grow = (pieces, grown, fire, seen) => { for (const one of pieces) if (one[4] <= grown) piece(one, Math.exp(-((fire - one[4]) ** 2) * 14), seen, 0); };
    const out = still ? 1 : 1 - Math.exp(-(began ? now - began : 0) / 260);
    /* the camera stands still: where everything lies is worked out once, and again only when the window changes */
    const key = [p.x, p.y, q.x, q.y].map(Math.round).join();
    if (laid?.key !== key) {
      const arms = Math.min(w, h) * 0.17, turned = Math.atan2(dy, dx);
      const lay = (thread, x, y, turn, reach, wide, from0 = 0, share = 1, all = []) => {
        const [c, n] = [Math.cos(turn) * reach, Math.sin(turn) * reach], at = ([a, b]) => [x + a * c - b * n, y + a * n + b * c], { dots } = thread;
        for (let i = 1; i < dots.length; i += 1) all.push([...at(dots[i - 1]), ...at(dots[i]), from0 + share * dots[i][2], wide * (1 - dots[i][2] * 0.7)]);
        for (const fork of thread.forks) lay(fork.thread, ...at(dots[fork.at]), turn, reach, wide * 0.62, from0 + share * dots[fork.at][2], share * 0.6, all);
        return all;
      };
      laid = { key, mine: cells[0].flatMap((thread) => lay(thread, p.x, p.y, 0, arms * 0.62, 1.6 * size)), theirs: cells[1].flatMap((thread) => lay(thread, q.x, q.y, 0, arms * 1.25, 2.1 * size)),
        nerves: nerves.map((nerve) => { const all = []; let was = on(nerve, 0); for (let i = 1; i <= 40; i += 1) { const here = on(nerve, i / 40); all.push([...was, ...here, i / 40, nerve.thick * size]); was = here; } return all; }), twigs: twigs.map(({ nerve, at, thread }) => lay(thread, ...on(nerve, at), turned, arms * 0.6, 1.1 * size)) };
    }
    if (began) {
      grow(laid.mine, out * 1.1, (now - began) / 420, 0.85 * calm);
      const fades = struck ? Math.max(0, 1 - since * 2.6) : 1, flash = struck ? Math.exp(-since * 6) * 0.6 : 0;
      nerves.forEach((nerve, index) => {
        const lead = Math.max(0, (head - nerve.late * (1 - t)) / (1 - nerve.late * (1 - t)));
        for (const one of laid.nerves[index]) { const u = one[4]; if (u > lead + 0.02) break; piece(one, Math.min(1, Math.max(Math.exp(-(lead - u) * 13), 0.8 * Math.exp(-(((lead * 0.72 - u) * 17) ** 2)), 0.6 * Math.exp(-(((lead * 0.42 - u) * 17) ** 2))) * fades + flash), calm, 0.06); }
        if (lead > 0 && !struck) { const tip = on(nerve, Math.min(1, lead)); put(warm, ...tip, 8 * size, 0.55); put(white, ...tip, 3 * size, 0.9); }
      });
      twigs.forEach(({ at }, index) => { const past = head - at; if (past > 0) grow(laid.twigs[index], past * 6, past * 5, 0.7 * calm); });
    }
    const strokesOut = () => { for (const { colour, thick, seen, way } of strokes.values()) { g.globalAlpha = seen; g.strokeStyle = colour; g.lineWidth = thick; g.stroke(way); } strokes.clear(); };
    if (struck) {
      const reach = Math.min(w, h) * 0.42, open = 1 - Math.exp(-since * 5);
      if (!still) { put(white, q.x, q.y, reach * (0.3 + open * 0.6), Math.exp(-since * 10)); put(warm, q.x, q.y, reach * (0.5 + open), Math.exp(-since * 2.6) * 0.7); }
      grow(laid.theirs, still ? 2 : 1.6 * (1 - Math.exp(-since * 8)), still ? 9 : since * 3.2, Math.max(0.75, 1.2 - since * 0.5));
      if (!still) for (const spark of sparks) { const age = since / spark.life; if (age >= 1) continue; const gone = reach * spark.far * (1 - Math.exp(-since * 4)); put(spark.size > 2.2 ? white : warm, q.x + Math.cos(spark.turn) * gone, q.y + Math.sin(spark.turn) * gone, spark.size * size * 1.3, (1 - age) ** 1.5); }
    }
    strokesOut(); g.globalCompositeOperation = 'source-over'; const kick = began && !struck ? 1 + 0.35 * Math.exp(-(now - began) / 160) : 1;
    spot(p, 1, 7 * kick); name(from.name, p, 1, p.y <= q.y); if (struck) { spot(q, Math.min(1, since * 3)); put(white, q.x, q.y, 26 * size, Math.exp(-since * 5)); } g.globalAlpha = 1;
  };
  requestAnimationFrame(draw);
  return { fire(ms) { long = ms; began = performance.now(); }, hit() { struck = performance.now(); began ||= struck - long; }, at: () => earthPut(ends[1]) };
};
/* the name of the city, large, by the place it was hit on the phone, over the words on a computer */
const signalCity = (mine, words, at) => {
  const { hello } = mine; hello.className = 'title briefHello city'; hello.innerHTML = `<span class="on">${esc(words)}</span>`; const [one] = hello.children;
  if (!desktopQuery.matches) hello.style.top = `${Math.round(at.y + 22)}px`; const room = hello.clientWidth - 32, { width } = one.getBoundingClientRect(); if (width > room) hello.style.fontSize = `${Math.floor(parseFloat(getComputedStyle(hello).fontSize) * room / width)}px`;
  if (!reducedMotion.matches) one.animate([{ transform: 'scale(1.7)', opacity: 0 }, { transform: 'scale(0.97)', opacity: 1, offset: 0.45 }, { transform: 'none', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
};
const wrapTrips = (year) => (earthOn() && !year.trial ? allTrips().list.filter((trip) => wrapIn(year, trip.from) && !notes.find((note) => note.id === trip.id)?.locked).sort((one, two) => (one.from < two.from ? -1 : 1)) : []);
/* the one trip that is shown: the farthest from where it began (Marcus, 30 Dec: "One is enough"); of two as far the one with more flights */
const wrapTrip = (trips) => { const far = ({ legs, stops }) => Math.max(0, ...(legs.length ? legs.map(({ b }) => b) : stops || []).map((place) => earthApart(legs[0]?.a || EARTH_PLACE, place))); return [...trips].sort((one, two) => far(two) - far(one) || two.legs.length - one.legs.length)[0]; };
const wrapNotes = (year) => (year.trial ? [] : briefKept().filter((note) => wrapIn(year, isoOf(note.at))));
const briefKept = () => { openNotes(); return notes.filter((note) => !note.locked && partOf(note.place) >= 0); }; /* a to-do that is done was still written */
/* ---------- the scenes ---------- */
/* The Earth turns while the year goes by on it: the days from the first to the last, the light with them (Marcus, 28 Dec: "when it begins,
   maybe, show the earth spinning"). At the end it is today, with the sun over you. */
const YEAR_TURNS = 3, YEAR_LONG = 4200;
// It opens on its own name, large in the middle and before anything else (Marcus, 29 Dec: "It should really say in big text in the center before you
// see anything. Your Exodia wrap, and then maybe to the side 2026, and then make space"); the Earth gets ready behind it, and is there when the words step aside.
const wrapHello = async (mine) => {
  const { hello, year, over } = mine, root = document.documentElement, dark = document.createElement('div'); dark.className = 'briefSand on'; over.prepend(dark); hello.classList.add('open');
  /* the figure on the page rests from the first frame, as it does under the Earth: it went on being drawn under this dark, and the first words stuttered (Marcus, 30 Dec: "in the beginning, it stutters") */
  const rests = earthOn() && !reducedMotion.matches; if (rests) body3d?.pause?.(true);
  hello.innerHTML = `<div><span>${mine.part ? `${esc(mine.first)}\u2019s Exodia` : 'Your Exodia'}</span> <span>Wrapped</span></div><div class="openYear"><span>${esc(year.name)}</span></div>`;
  if (mine.part) { const size = parseFloat(getComputedStyle(hello).fontSize), [name] = hello.querySelectorAll('span'), wide = desktopQuery.matches ? hello.lastChild.getBoundingClientRect().right - name.getBoundingClientRect().left : name.getBoundingClientRect().width, room = innerWidth - 32; if (wide > room) hello.style.fontSize = `${Math.floor(size * room / wide)}px`; } /* a long name is set smaller, never cut */
  const open = () => { dark.classList.remove('on'); setTimeout(() => dark.remove(), 760); hello.classList.add('aside'); };
  [...hello.querySelectorAll('span')].forEach((one, at) => { if (reducedMotion.matches) one.classList.add('on'); else setTimeout(() => { if (one.isConnected && brief === mine) dustWords({ find: () => one.isConnected && one, until: () => Infinity, alive: () => brief === mine, home: () => over }); }, at * 220); });
  try {
    briefList(mine, false); const began = performance.now(), stood = () => briefWait(mine, Math.max(0, 3500 - (performance.now() - began)));
    if (earthOn() && !reducedMotion.matches) {
      const last = todayIso() < year.to ? todayIso() : year.to, days = daysBetween(year.from, last); root.classList.add('yearTurns');
      await briefThere(mine, 'in', () => { over.dataset.at = 'map'; earthShow(earthMoment(year.from, 780), false, false, '', null, false); }, earthLoad()); await stood();
      const sky = earth, from = performance.now(), turn = (now) => {
        if (brief !== mine || earth !== sky || !sky) return;
        const t = Math.min(1, Math.max(0, now - from) / YEAR_LONG), k = 1 - (1 - t) ** 2.2, noon = 780 + 1440 * YEAR_TURNS * k;
        earthMove(earthMoment(addDays(year.from, Math.round(days * k)), 0) + (noon % 1440) * 60000);
        if (t < 1) requestAnimationFrame(turn);
      };
      requestAnimationFrame(turn);
    } else { await briefMind(mine); body3d.brainNotes?.([], [], null, true); body3d.throwSpin?.(0.018); await stood(); }
    open(); await briefWait(mine, 700); briefSay(mine, mine.part ? `This was ${mine.first}\u2019s year` : 'This was your year', TIME_ICON, 'Exodia Wrapped'); await songBeat(mine, YEAR_LONG - 1400);
  } finally { if (rests && !earth) body3d?.pause?.(false); open(); wrapHelloOff(mine); setTimeout(() => root.classList.remove('yearTurns'), brief === mine ? 500 : 0); }
};
const wrapMetres = (metres) => `${metres < 100 ? metres.toFixed(1).replace('.', ',') : String(Math.round(metres)).replace(/\B(?=(\d{3})+$)/g, '\u00a0')}\u00a0m`;
// How long you trained in the year, session by session, one number and never "about" (Marcus, 29 Dec: "Extrapolate and really find out … So
// don't say about. It diminishes the feeling"): the time your gym or phone has for that day, the minutes of a day with only cardio, and your
// own average time (the calendar's) for a day that has none. Accessories and cardio on a gym day are inside the time at the gym.
const wrapHours = (year) => {
  const { average } = visitAverage(), days = wrapDays(year); if (!average) return { hours: 0 };
  const minutes = days.reduce((sum, iso) => { const session = sessionFor(iso), cardio = Number(session?.cardio) || 0; return sum + (visitOf(iso)?.minutes || (cardio && !session.exercises.length && !visitOf(iso) ? cardio : Math.max(average, cardio))); }, 0), each = Math.round(minutes / days.length);
  return { hours: Math.round(minutes / 60), minutes, count: days.length, each: `${Math.floor(each / 60) ? `${Math.floor(each / 60)}h ` : ''}${each % 60}m` };
};
// Your body as it was when the year began, until the level-ups have their scene (Marcus, 29 Dec: "in the beginning show how I was in the beginning of
// the year, don't show my chest being red before you do that animation, then don't make it go back to purple and then red again"). It grows with
// the days, but a muscle that went up keeps its January colour, in every scene before that one, and each then goes up once, for good.
const wrapHold = (mine) => {
  const { year, at, scenes } = mine, high = scenes.findIndex(({ part }) => part === 'levels'); if (high < 0 || !at) return; /* not while it opens: that tap stays quick */
  if (at > high) { mine.held = null; return; }
  const body = scenes.findIndex(({ part }) => part === 'year');
  mine.held = wrapAs(mine, () => {
    const all = growDays(), days = mine.grown || wrapDays(year), before = all.filter((iso) => iso < year.from).at(-1), from = before && before !== all[0] ? before : all[1]; if (!from || !days.length) return null;
    const ups = wrapLevels(year), up = new Set(ups.map(({ key }) => key)), least = at > body ? growLevels(days.at(-1)) : wrapStart(from), most = Object.fromEntries(ups.map(({ key, was }) => [key, STRENGTH_TIERS[STRENGTH_TIERS.findIndex((one) => one[1] === was) - 1][0] - 0.01]));
    return { ups, up, people: new Map(), sig: () => `${at > body}|${[...up]}`, go(key) { up.delete(key); }, shown: (levels) => { const now = { ...levels }; for (const [key] of MUSCLES) { const level = Math.max(levels?.[key] || 0, least[key] || 0); if (level) now[key] = up.has(key) ? Math.min(level, most[key]) : level; } return now; } };
  });
};
// The whole year under the timeline: your body grows and the days and tonnes count up with it.
const wrapFigure = () => (!view.body3dOpen && bodyBeside && document.querySelector('[data-beside]') ? bodyBeside : body3d);
// The song, cut as the scenes need it, never moved while you hear it. It begins in its quiet, 19.6 seconds before its first drop (Marcus, 29 Dec: "it
// starts too hard … a little bit build up", "it started a bit too late"), and that drop is you, grown into this year's levels. It builds up
// while you lock in, to its second drop; the next one that comes is the light over the first level that went up.
const COUNT_LONG = 4800, ALL_LONG = 700, /* when the muscles close over you, they all stand before the plates come (Marcus, 2 Jan: "lagging and is not completed": the plates
   came 0.7 s into it and cut it off half way). That time comes from before it: the light sets off sooner and the days are counted quicker, so the song and its drop stay */ BARE_SPARED = 1250, HEAP_SOON = 1050, WRAP_BEFORE = 19.6;
const wrapSound = (spot = SONG.drops[0] - WRAP_BEFORE) => strongReady(briefSound(spot, ...(spot > SONG.drops[0] - WRAP_BEFORE ? [2.2] : [4, 1.6]))); /* the opening comes up softly, and is heard while you still look at what you tapped (Marcus, 30 Dec: "it feels like I almost double click because nothing is happening … do maybe half of that"); gone on from later it is there at once */
/* `lead` ms before its next drop. It is only ever moved while nobody hears it: it goes down softly first */
const songAgain = async (mine, lead) => {
  const { sound } = mine, { audio, synth } = sound || {}, usable = () => audio && !synth && !audio.error && audio.duration > SONG.drops[1] + 30; if (!usable()) { if (sound) soundOn(sound); return; }
  const to = songNext(mine), left = (to - audio.currentTime) * 1000 - lead; if (!audio.paused && left > -100 && left < 4000) return; /* it is nearly there by itself */
  if (!audio.paused) { soundRest(sound, 0.42); await briefWait(mine, 2250); } /* down to nothing and up again, never a cut */
  if (usable() && audio.paused) audio.currentTime = to - lead / 1000;
  soundOn(sound, 1.1);
};
// The first drop (Marcus, 29 Dec: "whole spine and then full body with brain … when body completes in the first drop, spine and brain and then muscles
// like armor on top"): your grown body steps back to its lines, the light runs up the cord twice and reaches the brain on the drop, and then the
// muscles close over it from the feet up, each as a level-up builds one, in your own colours. All of it is what the anatomy already does (CNS, the
// light of a note that lands, the build of Train Together), in the time the body turned in before: the Wrapped is no longer by it.
const ARMOUR = [['calves'], ['quads', 'hamstrings', 'adductors'], ['glutes', 'lowerBack'], ['abs', 'upperBack'], ['chest', 'traps'], ['shoulders', 'rearDelts'], ['biceps', 'triceps'], ['forearms']], ARMOUR_LEAD = 2900, ARMOUR_SOON = 2300, ARMOUR_LONG = 1700, ARMOUR_GLOW = 1100;
const wrapArmour = () => { const one = wrapFigure(); one.setSelected(null); fleshShown(); return new Promise((built) => { one.buildSeq([ARMOUR], ARMOUR_LONG, { ghost: true, shine: 2.6, flow: true, glow: ARMOUR_GLOW, built }).then(built); }); };
const wrapCore = async (mine, drop) => { /* drop: when it falls, performance.now() */
  const one = wrapFigure(), until = (at) => briefWait(mine, Math.max(0, at - performance.now())), movement = partOf('training');
  try {
    one.anatomy(false, false); one.setSelected('brain'); buzz(6); await until(drop - 1900);
    one.brainFile(movement); await until(drop - 940); one.brainFile(movement); await until(drop);
    one.brainParis?.(-1, 1900);
  } catch (why) { one.setSelected(null); fleshShown(); throw why; }
  return { stands: wrapArmour() };
};
// The lift you did the most sets of (Marcus, 30 Dec: "show your favorite lift"), of the big ones: nobody cares about a cable fly.
const wrapYearSets = (year) => { const lifts = new Map(); for (const { date, exercises } of state.sessions) if (wrapIn(year, date)) for (const { name, sets } of exercises) { if (!wrapIsBig(name)) continue; const good = validSets({ sets }).filter((set) => !set.warmup && Number(set.reps) > 0); if (good.length) { if (!lifts.has(name)) lifts.set(name, []); lifts.get(name).push({ date, good }); } } return lifts; };
const wrapFavourite = (lifts) => { const [top] = [...lifts].map(([name, days]) => ({ name, count: days.reduce((sum, { good }) => sum + good.length, 0) })).sort((one, two) => two.count - one.count); return top?.count >= 10 ? top : null; };
// What stands out for you and nobody else (Marcus, 30 Dec: "What is outlier for them … a random March, they benched 80 for 10 sets"): the day you did far more
// sets of one weight than you usually do in that lift, no light one; else the set of eight or more that was worth nearly your best.
const wrapStandout = (lifts, shown = []) => {
  let many = null, reps = null;
  for (const [name, days] of lifts) {
    const best = Math.max(...days.flatMap(({ good }) => good.map((set) => liftedMax(name, set)))); if (days.length < 5 || !(best > 0)) continue;
    const tops = days.map(({ date, good }) => { const by = new Map(); for (const set of good) if (Number(set.kg) > 0 && liftedMax(name, set) >= best * 0.6) by.set(Number(set.kg), [...(by.get(Number(set.kg)) || []), set]); const [kg, sets] = [...by].sort((one, two) => two[1].length - one[1].length || two[0] - one[0])[0] || [0, []]; return { name, date, kg, n: sets.length, worth: sets.reduce((sum, set) => sum + liftedMax(name, set), 0) / best }; });
    const usual = [...tops].sort((one, two) => one.n - two.n)[tops.length >> 1].n;
    for (const one of tops) if (one.n >= 6 && one.n >= usual * 1.6 && !(many?.worth >= one.worth)) many = { ...one, usual };
    for (const { date, good } of days) for (const set of good) { const max = liftedMax(name, set), near = max / best; if (Number(set.kg) > 0 && Number(set.reps) >= 8 && near >= 0.93 && !shown.some((one) => one.name === name && one.set.kg === set.kg && one.set.reps === set.reps) && !(reps?.near >= near)) reps = { name, date, set, max, near }; }
  }
  return many || reps;
};
const wrapBody = async (mine) => {
  /* told: a friend's days and kg come from the server when they share Workouts; without them only what is known grows, nothing is counted */
  const { year, part, first } = mine, told = part ? otherYear(part, year) : year, grown = part ? mine.grown : null, days = part ? otherDays(part, year) || grown : wrapDays(year), end = [days.at(-1), grown?.at(-1)].filter(Boolean).sort().at(-1), kg = part ? told?.each?.length === days.length && told.each : days.map((iso) => liftedBetween(iso, iso)), count = { days: 0, kg: 0 }, figure = wrapFigure;
  let clock = null; const here = () => (time ? view.time : clock || days[0]); /* somebody whose levels aren't shared has no timeline: the days go by all the same */
  briefList(mine, false); briefSay(mine, part ? (told ? `How many days did ${first} train?` : `This is how ${first} grew`) : 'How many days did you train?', TIME_ICON, year.name, 'time');
  /* only your lines and the cord while the days go by: the muscles close over them once, on the drop, and stay for good (Marcus, 30 Dec: "You're building the whole physique, then you're tearing it down") */
  let bare = false;
  await briefThere(mine, 'out', () => { wrapPage(mine); if (!part || grown) timeOpen(growDays()[0] < year.from ? year.from : days[0]); if (time && !reducedMotion.matches && wrapFigure() === body3d && brainReady()) { bare = true; body3d.anatomy(false, false, true); body3d.setSelected('brain', true); } });
  const month = (iso) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { month: 'long' });
  body3d.throwSpin?.(0.02); const asked = performance.now();
  const { said } = mine, top = wrapCount(mine, told ? 'pair' : 'none'), all = told && (part ? told.kg || 0 : liftedBetween(year.from, year.to)), lifted = () => (all < 10000 ? (count.kg / 1000).toFixed(1) : Math.round(count.kg / 1000)), show = () => top.pair([count.days, count.days === 1 ? 'training day' : 'training days'], all >= 50 && (kg || !counting) && [lifted(), Number(lifted()) === 1 ? 'tonne' : 'tonnes']); let counting = true; said.setAttribute('aria-live', 'off'); /* read out once, at the end */
  /* the days and the tonnes stand together, as big as each other, and nothing about how many days there were (Marcus, 29 Dec: "the ton is down below. You don't read it … Just say the amount of training days and the tons. Don't say out of how many days"). A best lift and a muscle that goes up have
     their own scenes and are not told here (Marcus, 29 Dec: "show how you leveled up once, not so many times", "we repeat ourselves all the time") */
  const tick = () => {
    if (!counting || brief !== mine) return;
    while (count.days < days.length && days[count.days] <= here()) { count.kg += kg ? kg[count.days] : 0; count.days += 1; }
    if (told) show();
    const line = said.querySelector('.briefLine'), name = said.querySelector('.briefWhat span:last-child');
    if (line && count.days && performance.now() - asked > 1700) { /* the question is read first */ if (told) { line.textContent = month(here()); name.textContent = year.name; } else name.textContent = month(here()); }
    requestAnimationFrame(tick);
  };
  try {
    /* counted a little quicker, so that the song's first drop falls where the first car lands beside the plates (Marcus, 30 Dec: "maybe we can have the drop when all the
       plates are landing … we can start showing the plate earlier because we counted the tons a bit faster and got to that without feeling rushed") */
    const spared = bare ? BARE_SPARED : 0; let ms = COUNT_LONG - spared, armour = null;
    try {
      tick(); const now = songNow(mine), left = now === null || mine.sound.tune ? 0 : (SONG.drops[0] - now) * 1000, heavy = told && (part ? told.kg : all) > 0 && (kg || days.length), fits = left - (heavy ? heapLead(kg ? kg.length : days.length, part ? told.kg : all) + HEAP_SOON : 0) - ARMOUR_LEAD - ALL_LONG - spared;
      if (fits >= 3600 - spared && fits <= 10500 - spared) { ms = fits; mine.heapAt = heavy ? SONG.drops[0] : null; }
      if (time) await briefDays(mine, end, ms); else for (let at = 0, all = daysBetween(days[0], end); at <= all; at += 1) { clock = addDays(days[0], at); await briefWait(mine, ms / (all + 1)); }
    } finally { counting = false; said.setAttribute('aria-live', 'polite'); }
    count.days = days.length; count.kg = part ? told?.kg || 0 : liftedBetween(year.from, year.to);
    /* all of it stands there, large and still, while the light runs up your spine and the muscles close over it */
    figure().faceMuscle('chest'); if (told) { show(); top.beat(); const { hours, each } = part ? {} : wrapHours(year); briefSay(mine, `All of ${year.name}`, TIME_ICON, part ? first : hours ? `${wrapTimes(hours, 'hour')} of training, ${each} on average` : 'Your training'); }
    if (bare) armour = await wrapCore(mine, performance.now() + ARMOUR_SOON); else { figure().shineAll(2.6, 1800); await briefWait(mine, ARMOUR_LEAD); } buzz(12); /* you stand facing us for the pile that comes */
    if (mine.heapAt) await songReach(mine, mine.heapAt, heapLead(kg ? kg.length : days.length, count.kg) + HEAP_SOON); else await briefWait(mine, bare ? ALL_LONG + BARE_SPARED + ARMOUR_LEAD - ARMOUR_SOON : ALL_LONG); /* a slow moment on the way is taken from this pause, never from the drop */
    if (armour) { let whole = false; armour.stands.then(() => { whole = true; }); for (let more = 0; more < 10; more += 1) { await briefWait(mine, more ? 50 : 0); if (whole) break; } } /* however slow the phone, no muscle is cut off: the plates have half a second to spare for it */
  } finally { top.off(); if (bare && brief !== mine) { body3d.setSelected(null); fleshShown(); } else if (bare && mine.to !== undefined) { body3d.setSelected(null); fleshShown(true); } }
  if (part) {
    if (!told) return;
    if (told.kg > 0) await wrapHeap(mine, kg || days.length, told.kg, { name: first, cm: part.body?.cm || 178, title: first });
    const sessions = kg ? kg.filter(Boolean).length : 0; if (sessions) { briefSay(mine, `${tonnes(told.kg / sessions).replace(' ', '\u00a0')} a session`, TIME_ICON, `${wrapTimes(sessions, 'session')} of lifting`); await songBeat(mine, 3200); }
    return;
  }
  await wrapHeap(mine, kg, count.kg);
  /* one lift each: the one you did most, and what stands out. The body stands whole beside them, nothing on it is picked (Marcus, 30 Dec: "You're selecting the chest, then you're off selecting it") */
  const lifts = wrapYearSets(year), favourite = wrapFavourite(lifts), out = wrapStandout(lifts, (await mine.prs)?.list.slice(0, 3)), one = async (name, number, unit, line, what) => { const top = wrapCount(mine, 'lift'); try { top.say(number, unit); buzz(6); briefSay(mine, line, TIME_ICON, what); await songBeat(mine, 3000); } finally { top.off(); } };
  if (brief !== mine) throw GONE;
  if (favourite) await one(favourite.name, favourite.count, `sets in ${year.name}`, favourite.name, 'Your favourite lift');
  if (out?.n) await one(out.name, out.n, `sets, you usually do ${out.usual}`, `${out.name} ${out.kg}\u00a0kg, ${out.n} sets`, `${dayMonth(out.date)}, that day stands out`);
  else if (out) await one(out.name, `${Math.round(out.max)}\u00a0kg`, 'e1RM', `${out.name} ${briefSet(out.name, out.set)}`, `${dayMonth(out.date)}, that set stands out`);
};
// January's you steps out of today's and the two look at each other: how much you grew in one picture (Marcus, 30 Dec: "And this new one is obviously bigger, wider").
// Who didn't go up a whole level but did get stronger sees it too (Marcus, 1 Jan: "Show themselves compared to themselves. Like, of course we gotta show
// that"): then January is every muscle as it was when the year began. Nobody who stands where they stood is shown as grown.
const wrapWas = (mine, end) => wrapAs(mine, () => {
  const all = growDays(), before = all.filter((iso) => iso < mine.year.from).at(-1), from = before && before !== all[0] ? before : all[1]; if (!from || from >= end) return null;
  const start = wrapStart(from), today = growLevels(timeTrained(end)); if (!MUSCLES.some(([key]) => start[key] > 0 && today[key] - start[key] >= 0.1)) return null;
  const { held } = mine; mine.held = { people: new Map(), sig: () => 'was', shown: (levels) => Object.fromEntries(MUSCLES.map(([key]) => [key, Math.min(levels?.[key] || 0, start[key] || levels?.[key] || 0)])) };
  try { return growPerson(timeTrained(end)); } finally { mine.held = held; }
});
/* the year is always said by its number: in January "this year" and "last year" meant the wrong ones (Marcus, 2 Jan 2027: "Yes, all of it").
   When a log began later in the year its first month stands there, never a January nobody knows */
const wrapSince = (mine) => { const [first] = wrapAs(mine, () => growDays()); return first > `${mine.year.name}-01-31` ? [dayMonth(first), new Date(`${first}T12:00`).toLocaleDateString('en-GB', { month: 'long' })] : [`1 January ${mine.year.name}`, `January ${mine.year.name}`]; };
const wrapGhost = async (mine, then, end) => {
  if (!then) return; mine.held = null; /* nothing is held back any more: this is you today */
  const figure = wrapFigure(), now = wrapAs(mine, () => growPerson(timeTrained(end))), top = wrapCount(mine, 'pair alike then');
  try {
    timeFigure(now, 0); briefSay(mine, `This is how much stronger ${mine.first ? `${mine.first} got` : 'you got'}`, TIME_ICON, `${wrapSince(mine)[0]} and today`); buzz(8);
    await Promise.race([figure.duo({ ...then, id: 'then', name: '' }, now), briefWait(mine, 4500)]); top.box.style.setProperty('--gap', `${Math.round(figure.duoGap())}px`); top.pair([wrapSince(mine)[1], mine.first || 'You'], ['Today', mine.first || 'You']); figure.shineAll(1.8, 1400);
    await songBeat(mine, 3600);
  } finally { top.off(); figure.duoOff(now); } /* your twin can come right after it: body3d lets go of the two by itself then */
};
// The high points, last and growing (Marcus, 28 Dec: "the chest going to advance, and then you went back and showing it being purple … it's not
// a build-up"): the PRs up to the biggest, the levels up to the highest, then Exodia. Nothing goes back in time from here.
// The real hit (Marcus, 28 Dec: "why don't you use the Exodia animation … show that calendar and the boom, the Exodia emoji becoming blue and the
// whole bars filled when it mentions that"): your calendar comes up under the timeline, the hand opens as it does on Home, then the count.
// The hand flies to the days it was hit, in the timeline, in the weeks and in the months (Marcus, 30 Dec: "have that Exodia logo and make it fly to those 2 places on
// all 3 calendars"), and stays on them. A day that isn't in a month on the screen is gone to next, when there are only a few of them.
const wrapHits = async (mine, days) => {
  const sky = document.createElement('div'); sky.className = 'wrapHits'; sky.setAttribute('aria-hidden', 'true'); mine.over.append(sky); await briefWait(mine, 620); /* the calendar is still on its way up */
  try {
    let left = [...days]; for (let round = 0; left.length && round < (days.length > 4 ? 1 : 3); round += 1) {
      const to = left.at(-1); if (view.time !== to) { sky.replaceChildren(); await briefDays(mine, to, 600); } await briefWait(mine, 120); if (!time) return;
      /* a day at the end of the month is further down: all three are on the screen before it flies */
      { const roll = timeRoll(), cell = time.says.months.querySelector(`[data-iso="${to}"]`)?.getBoundingClientRect(), over = cell ? cell.bottom + 12 - wrapHitsFoot() : 0; if (over > 0) { roll.scrollBy({ top: over, behavior: 'smooth' }); await briefWait(mine, 480); if (!time) return; } }
      const hand = document.querySelector('.exodiaShow .exHand')?.getBoundingClientRect(), from = hand?.width ? { x: hand.left + hand.width / 2, y: hand.top + hand.height / 2, wide: hand.width } : { x: innerWidth / 2, y: 120, wide: 84 };
      const seen = wrapHitsAt(days); document.documentElement.classList.add('wrapFistGone');
      const order = seen.sort((one, two) => (one.iso < two.iso ? -1 : one.iso > two.iso ? 1 : one.row - two.row)), step = Math.min(110, 1100 / Math.max(1, order.length));
      order.forEach(({ x, y, wide }, at) => {
        const one = document.createElement('i'); one.style.cssText = `left:${x - wide / 2}px;top:${y - wide / 2}px;width:${wide}px;height:${wide}px`; sky.append(one);
        const back = `translate(${from.x - x}px, ${from.y - y}px) scale(${from.wide / wide})`, high = `translate(${(from.x - x) * 0.45}px, ${(from.y - y) * 0.45 - 40}px) scale(${1 + (from.wide / wide - 1) * 0.4})`;
        one.animate([{ transform: back, opacity: at ? 0 : 1, backgroundColor: 'transparent' }, { opacity: 1, offset: 0.12 }, { transform: high, offset: 0.45 }, { transform: 'scale(1.35)', backgroundColor: 'transparent', offset: 0.86 }, { transform: 'none', opacity: 1 }], { duration: 760, delay: at * step, easing: 'cubic-bezier(0.45, 0, 0.2, 1)', fill: 'backwards' });
      });
      buzz(8); const gone = order.filter(({ row }) => row === 2).map(({ iso }) => iso); left = left.filter((iso) => iso !== to && !gone.includes(iso));
      await songBeat(mine, 760 + order.length * step + (left.length ? 700 : 1700));
    }
  } finally { sky.classList.add('off'); setTimeout(() => sky.remove(), 420); if (time) timeRoll().scrollTo({ top: 0, behavior: 'smooth' }); }
};
const wrapHitsFoot = () => { const low = Math.min(timeRoll().getBoundingClientRect().bottom, innerHeight) - 14; return desktopQuery.matches ? low : Math.min(low, (document.querySelector('.briefSaid')?.getBoundingClientRect().top || low) - 6); }; /* where the calendar ends on the screen */
/* where those days stand on the screen right now. row: 0 the timeline, 1 the weeks, 2 the months */
const wrapHitsAt = (days) => {
  const list = [], strip = time.scroll.getBoundingClientRect(), weeks = time.box.querySelector('.timeWeeks').getBoundingClientRect(), { per } = time, step = per * 7, left = time.x - time.half, foot = wrapHitsFoot(), few = days.length < 7;
  const put = (iso, row, x, y, wide) => { if (x > 12 && x < innerWidth - 12 && y > strip.top && y < foot) list.push({ iso, row, x, y, wide }); };
  for (const iso of days) {
    put(iso, 0, strip.left + timeX(iso) - left, strip.bottom - 20, few ? 28 : Math.max(16, Math.min(26, per * 5)));
    if (weeks.height) put(iso, 1, weeks.left + timeX(weekStart(iso)) - per / 2 - left + step / 2, weeks.top + (((parseIso(iso).getDay() + 6) % 7) + 0.5) * step, step * (few ? 1.5 : 0.92));
    const cell = time.says.months.querySelector(`[data-iso="${iso}"]`)?.getBoundingClientRect(); if (cell?.width) put(iso, 2, cell.left + cell.width / 2, cell.top + cell.height / 2, few ? 36 : Math.min(30, cell.height * 0.94));
  }
  return list;
};
const wrapExodia = async (mine, hits) => {
  const days = [...new Set((exodiaHistory().days || []).filter((iso) => wrapIn(mine.year, iso)))].sort(), told = {}, wide = !timeWide(), today = growLevels(wrapDays(mine.year).at(-1)); let up = false;
  wrapDaysUp(mine, true); /* on the phone the days come up only for this */
  mine.held = { people: new Map(), sig: () => 'today', shown: () => today }; /* the timeline goes from hit to hit, your body stays the one you just became */
  try {
    /* the hand opens beside the words, and the timeline goes from hit to hit meanwhile, (Marcus, 29 Dec: "you don't have to have that animation front and center … So more stuff can happen concurrently") */
    briefSay(mine, `You hit Exodia ${wrapTimes(hits, 'time')}`, TIME_ICON, 'Exodia');
    if (!reducedMotion.matches) {
      const done = new Promise((over) => { Object.assign(told, { gone: () => told.over || brief !== mine, done: over, blue: () => { if (brief === mine) buzz(12); } }); });
      playFist(told); document.documentElement.classList.add('wrapFist'); body3d.throwSpin?.(0.03);
      const few = days.length > 7 ? [...Array(7)].map((_, at) => days[Math.round(at * (days.length - 1) / 6)]) : days, each = Math.max(480, 3600 / few.length);
      for (const iso of few) { await briefDays(mine, iso, each * 0.6); buzz(6); await briefWait(mine, each * 0.4); }
      await Promise.race([done, briefWait(mine, 3000)]);
    }
    /* then the calendar comes up with all of them (Marcus, 28 Dec: "show that calendar and the boom"); on the computer the words stand under it */
    if (wide) { if (desktopQuery.matches) { mine.over.dataset.at = 'calendar'; await briefWait(mine, 200); } timeWider(); up = true; }
    if (reducedMotion.matches) await songBeat(mine, 3200); else await wrapHits(mine, days);
  } finally { told.over = true; told.stop?.(); setTimeout(() => document.documentElement.classList.remove('wrapFist', 'wrapFistGone'), 520); if (up && time && timeWide()) timeWider(); wrapDaysUp(mine, false); }
};
// Which comes after which (Marcus, 30 Dec: "be smarter the order you do them, so you don't have to turn around too much"): the first stays the one the
// drop falls on, then all on its side, then all on the other, and the last is one of the highest. So the body turns round once.
const WRAP_BACK = new Set(['rearDelts', 'traps', 'upperBack', 'lowerBack', 'triceps', 'glutes', 'hamstrings', 'calves']); /* BACK in body3d.js */
const wrapSides = (list) => {
  if (list.length < 3) return list;
  const [first, ...rest] = list, back = ({ key }) => WRAP_BACK.has(key), highest = rest.at(-1).tier[2], last = rest.findLast((one) => one.tier[2] === highest && back(one) !== back(first)) || rest.at(-1), others = rest.filter((one) => one !== last);
  return [first, ...others.filter((one) => back(one) === back(first)), ...others.filter((one) => back(one) !== back(first)), last];
};
const LEVEL_WAY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg>';
const wrapLevel = (mine, { title, was, via = [], now, what, after }) => {
  const { said } = mine, line = said.querySelector('.briefLine'), name = said.querySelector('.briefWhat span:last-child'); if (!line || brief !== mine) return;
  name.textContent = what; line.classList.add('levels');
  line.innerHTML = `<span>${esc(title)}</span><span class="levelWay${via.length ? ` far${via.length}` : ''}"><b style="color:${TIER_COLOURS[was[2]]}">${was[1]}</b>${[...via, now].map((one) => ` ${LEVEL_WAY} <b class="to" style="color:${TIER_COLOURS[one[2]]}">${one[1]}</b>`).join('')}</span>`;
  line.querySelectorAll('.to').forEach((to, at) => setTimeout(() => to.classList.add('on'), after[at]));
};
/* Your overall level over them, from what it was when the year began to what it is after it (Marcus, 2 Jan 2027: "also on that view show your overall, what
   it went to from .. to adv 4"): Total's own number (strengthNow), as the timeline says it of those two days, and on the way with the ones that went up so far.
   A log that only just began then, with more than two of today's still without a level, counts from the first level each ever got (wrapStart), as the body
   stands there; with less than half of them rated there is no overall to speak of */
const wrapOverall = (year, list) => {
  const all = growDays(), days = wrapDays(year), before = all.filter((iso) => iso < year.from).at(-1), start = before || days[0], from = start === all[0] ? all[1] : start; if (!from || !list.length) return null;
  const now = growLevels(days.at(-1)) || {}, then = growLevels(from) || {}, rated = MUSCLES.filter(([key]) => now[key] > 0), total = (levels) => strengthNow(levels, [], 0, '', ''); if (rated.length < MUSCLES.length / 2) return null;
  const was = before && rated.filter(([key]) => !(then[key] > 0)).length <= 2 ? then : wrapStart(from), way = { ...was }, first = total(was), last = total(now), say = ({ tier, number }) => ({ words: `${tier?.[3] || 'Beg.'}\u00a0${number}`, tier: tier?.[2] || 'tierBeg' });
  const grew = Number(last.number) > Number(first.number), steps = list.map(({ key }, at) => { way[key] = Math.max(way[key] || 0, now[key]); return say(!grew || at === list.length - 1 || Number(total(way).number) > Number(last.number) ? last : total(way)); });
  return { from: grew ? say(first) : null, steps };
};
const overallSay = (top, { from }, since, { words, tier }) => { const [big] = top.box.children; top.say(words, from && words !== from.words ? `overall, from ${from.words} in\u00a0${since}` : from ? `overall in ${since}` : 'overall'); big.classList.toggle('eliteWords', tier === 'tierElite'); big.style.color = tier === 'tierElite' ? '' : TIER_COLOURS[tier]; };
const LEVEL_LIGHT = 2360, LEVEL_SHINE = 900; /* ms from levelUp until its light, and that light */
/* A muscle that went up two levels or more shows each on the way (Marcus, 2 Jan 2027: "show from green, purple to red … not take twice as long … maybe
   1.5. If it needs to be cut time, cut it from green to purple"): this much more, half as long again as one level, for the first and the last less */
const LEVEL_VIA = 1630, LEVEL_VIA_END = 1000, levelVia = ({ via }, edge = false) => (edge ? Math.min(1300, LEVEL_VIA_END * Math.sqrt(via.length)) : LEVEL_VIA * Math.sqrt(via.length));
/* the first comes this much earlier and is a little quicker, so that its light stays on the drop and you are seen whole, in January's colour, before it */
const LEVEL_SOON = 500, levelFirst = (each) => (each?.via.length ? (LEVEL_LIGHT + LEVEL_SOON) / (LEVEL_LIGHT + levelVia(each, true)) : 1);
/* when each one's light comes, in the song, from the first one's on, and how quick each is. All of them together end when they did with one color
   each, so everything after it stays at its place in the song: first the muscles with one level wait half a beat less, then the levels on the way
   go quicker, and only then the whole. The last may take half a second of the rest after it. */
const levelPlan = (list, from, { bar, one }) => {
  const beat = bar / 4, paces = list.map((_, at) => (at && at < list.length - 1 ? (list.length > 8 ? 0.42 : 0.55) : 1)), many = list.some(({ via }) => via.length);
  const walk = (grid, short, quick, plain = false) => { let at = from; return list.map((each, n) => { const pace = n ? paces[n] * quick : plain ? 1 : levelFirst(each), via = plain ? 0 : levelVia(each, !n || n === list.length - 1) * (n ? short : 1); if (n) at = one + Math.ceil((at + (LEVEL_SHINE * (n > 1 ? paces[n - 1] * quick : plain ? 1 : levelFirst(list[0])) + (LEVEL_LIGHT + via) * pace + 45 + (plain ? 0 : each.via.length * 34)) / 1000 - one) / grid - 1e-6) * grid; return { pace, via, light: (LEVEL_LIGHT + via) * pace, spot: at }; }); };
  const usual = walk(beat, 1, 1, true); if (!many) return usual.map((each) => ({ ...each, spot: null, rest: 700 })); /* each on the next beat, as it comes */
  const end = usual.at(-1).spot; let plan;
  for (const [short, quick] of [[1, 1], [0.9, 1], [0.8, 1], [0.7, 1], [0.6, 1], [0.5, 1], [0.5, 0.95], [0.5, 0.9], [0.5, 0.85], [0.5, 0.8]]) { plan = walk(beat / 2, short, quick); if (plan.at(-1).spot <= end + 0.5) break; }
  const over = plan.at(-1).spot - end, spare = Math.round(-over / beat * 2), gaps = plan.length - 1;
  if (spare > 0) plan.forEach((each, n) => { each.spot += (Math.floor(spare / gaps) * n + Math.min(n, spare % gaps)) * beat / 2; }); /* what is left over goes round, never one long wait */
  return plan.map((each) => ({ ...each, rest: Math.max(150, 700 - Math.max(0, over) * 1000) }));
};
/* your best lift, when you are seen doing it: a deadlift only */
const LIFT_IN = 2000, LIFT_BACK = 1200, LIFT_SPARED = 0.5, LIFT_CLIMB = 0.5; /* ms into it and back; bars: from the end of the climb, and from the climb itself */
const wrapHeld = (best) => best?.name === 'Deadlift' && Number(best.set.kg) >= 40 && !reducedMotion.matches && typeof wrapFigure()?.liftReady === 'function';
const levelSteps = (via) => via.map(([from, , name]) => ({ color: TIER_COLOURS[name], level: from + 0.5, fin: levelFinish(from) })); /* as the body draws them */
const wrapHigh = async (mine) => {
  const { year, part } = mine, end = part ? mine.grown.at(-1) : wrapDays(year).at(-1), figure = wrapFigure;
  briefList(mine, false);
  try {
    if (!time || placeNow() !== 'log') await briefThere(mine, 'out', () => { wrapPage(mine); timeOpen(end); });
    briefDays(mine, end, 900).catch(() => {}); await briefWait(mine, 60); figure().faceMuscle('chest'); /* the lifts are seen from in front */
    const grew = wrapAs(mine, () => wrapLevels(year)).length ? null : wrapWas(mine, end), then = grew || mine.held && wrapAs(mine, () => growPerson(timeTrained(end))); if (then) { const held = mine.held; mine.held = null; figure().prepare?.([then, wrapAs(mine, () => growPerson(timeTrained(end)))]); mine.held = held; } /* you as in January, for the end of it */
    const prs = await mine.prs, best = (prs?.list || []).slice(0, 3), ups = wrapAs(mine, () => wrapLevels(year)), hits = part ? 0 : new Set((exodiaHistory().days || []).filter((iso) => wrapIn(year, iso))).size; /* a friend's old days hold only their bests: no Exodia is counted out of them */
    /* what the drop falls on, and how long until then: the light that runs over the first level up, else the blue hand, else your best PR. A lift takes a bar and a half */
    const list = wrapSides([...ups].reverse()), onWay = list[0]?.via.length ? LEVEL_SOON : 0 /* the first one's levels on the way are paid by the words before it */, intro = ups.length ? 2000 - onWay : 0, falls = ups.length ? LEVEL_LIGHT + onWay : hits ? FIST_TIMES.impact : -2400, lead = falls + intro + 350, held = wrapHeld(best[0]), bars = best.length * 1.5 + (held ? 1 + (mine.spared || 0) : 0) /* also for a song that starts here: a friend's came a bar too soon, and took it from the lifts */, on = Boolean(mine.sound?.tune), own = on || await strongOn(mine, Math.max(1500, bars * STRONG.bar * 1000 + lead)), { bar } = songTune(mine);
    /* the lift you are seen doing stands longer, the front and the side (Marcus, 2 Jan: "show the deadlift section for longer … cut some time somewhere else … but timing stay the same, like the drops"):
       the smaller lifts before it give a quarter of a bar each, the end of "You locked in" half a bar, and the way back is under the next words. All of it together is as long as before */
    const each = (held ? 1.25 : 1.5) * bar * 1000, before = bars * bar * 1000, last = before - (best.length - 1) * each, tells = () => briefSay(mine, `Stronger in ${wrapTimes(list.length, 'place')}`, TIME_ICON, `${mine.first || 'You'} on ${wrapSince(mine)[0]}`); mine.spared = 0; let under = 0;
    const ready = held ? figure().liftReady(Number(best[0].set.kg)).catch(() => false) : null;
    if (!own) await songAgain(mine, Math.max(1500, before + lead)); const drop = on ? songSpot(mine, before + lead, 0, 0).at : own ? STRONG_SPOT : songNext(mine); /* already playing: on one of its bars */
    const overall = wrapAs(mine, () => wrapOverall(year, list)), since = wrapSince(mine)[1].replace(' ', '\u00a0'); /* counted here: in the moment before the drop it took a quarter of a second of it */
    /* every lift goes up: the kilos on it count from the most you had lifted when the year began (Marcus, 30 Dec: "show cool lifts, show 290 deadlift") */
    for (const [at, { name, date, set, before: known, hadKg, only }] of [...best].reverse().entries()) {
      const top = wrapCount(mine, 'lift'), max = Number(set.kg), from = hadKg && hadKg < max ? hadKg : 0, began = performance.now(), top1 = at === best.length - 1; buzz(6);
      const grow = (now) => { if (brief !== mine || !top.box.isConnected) return; const t = from ? Math.min(1, Math.max(0, (now - began - 450) / (held ? 1000 : 1300))) : 1; top.say(`${t < 1 ? Math.round(from + (max - from) * (1 - (1 - t) ** 3)) : set.kg}\u00a0kg`, from ? `from ${from}\u00a0kg before ${year.name}` : known || part ? '' : `new in ${year.name}`); if (t < 1) requestAnimationFrame(grow); else { top.beat(); buzz(6); } }; grow(began);
      briefSay(mine, `${name} ${briefSet(name, set)}`, TIME_ICON, `${top1 ? `${mine.first ? `${mine.first}\u2019s best` : 'Best'} lift of ${year.name}` : hadKg >= max || only ? `${mine.first ? `${mine.first}\u2019s` : 'Your'} heaviest in ${year.name}` : 'PR'}, ${dayMonth(date)}`);
      /* the last one is seen: you go to dust and stand there with it in your hands, and back again just before the next */
      let went = true, began2 = false; const back = top1 && held ? LIFT_BACK : 0, over = list.length ? back : 0, rest = top1 ? 0 : last + (best.length - 2 - at) * each, goes = (rest + falls + intro + (top1 ? 350 : 0) + back - over) / 1000, now = songNow(mine), till = began + (now === null ? (top1 ? last - back + over : each) : (drop - goes - now) * 1000); const stood = top1 && held ? (async () => { if (!await Promise.race([ready, briefWait(mine, 900).then(() => false)]) || brief !== mine || !went) return false; const own = figure(); buzz(8); began2 = true; if (await own.liftDust('top', LIFT_IN, desktopQuery.matches ? Math.min(top.box.getBoundingClientRect().left, mine.said.getBoundingClientRect().left) - 28 : 0, till)) own.shineAll?.(1.8, 1300); return true; })().catch(() => false) : null;
      try {
        if (songNow(mine) !== null) await songReach(mine, drop - goes); /* a little early for the last, so a slow moment never costs the drop */ else await briefWait(mine, till - performance.now());
        if (over) { top.off(); tells(); under = performance.now(); } if (began2) await Promise.race([figure().liftDust('', LIFT_BACK), briefWait(mine, back + 200)]); /* also on a phone so slow that it stands there only just */ went = false;
      } finally { top.off(); if (stood && went) { went = false; figure()?.liftStop?.(); } } /* skipped, or stopped: you stand as always at once */
    }
    if (view.musclePick) pickMuscle(null);
    /* the words: "Stronger in 13 places", never "muscles" (Marcus, 1 Jan: it "sounds so damn dumb"); "Leveled up 13 times" under The Level-Up and in the video, "13 areas stronger" in the picture */
    let whole = null;
    /* every muscle that went up, once: the first on the drop, then one on a bar, many a little quicker, the highest last and in full (Marcus, 29 Dec: "show each muscle leveling up") */
    try {
      document.documentElement.classList.add('wrapLevels');
      if (list.length) { figure().faceMuscle('chest'); if (!under) tells(); const now = songNow(mine), read = under ? performance.now() - under : 0; await briefWait(mine, now === null ? Math.max(0, intro - read) : Math.min(intro, Math.max(700 - read, 0, (drop - now) * 1000 - falls - 350))); /* as long as planned; only where the way back from the lift came late it is shorter, so the drop is never missed */ }
      let plan = levelPlan(list, drop || 0, songTune(mine)), late = 0;
      if (overall) { whole = wrapCount(mine, 'level'); overallSay(whole, overall, since, overall.from || overall.steps[0]); }
      for (const [at, { key, title, was, via, tier, level }] of list.entries()) {
        let { pace, light } = plan[at]; const { rest } = plan[at], onTheWay = plan[at].via, step = bar / 4;
        if (!at) { const soon = songNow(mine), left = soon === null || !drop ? 0 : (drop - soon) * 1000 - 40; if (left < light && left > light * 0.6) { pace *= left / light; light = left; } /* a slow moment on the way: a little quicker, never a bar after the drop */ await songLand(mine, light, 5000, [drop]); const now = songNow(mine); if (now !== null) plan = levelPlan(list, now + light / 1000, songTune(mine)); }
        else if (plan[at].spot === null) { const now = songNow(mine), { one } = songTune(mine); if (now !== null) await songReach(mine, one + Math.ceil((now + light / 1000 - one) / step) * step, light); }
        else { const now = songNow(mine); if (now !== null) { const behind = now + light / 1000 - plan[at].spot - late; if (behind > 0.12) late += Math.ceil(behind / step * 2) * step / 2; /* a slow moment: on to the next half beat */ await songReach(mine, plan[at].spot + late, light); } }
        /* one line, one place: the muscle, and from which level to which, each in its own colour; the second lights up as the muscle does (Marcus, 30 Dec: "the text is so split up …
           have like an arrow on the text, like from intermediate to advanced, with the colors are correct") */
        mine.up = key; wrapLevel(mine, { title, was: STRENGTH_TIERS.find((one) => one[1] === was), via, now: tier, what: `Level up, ${at + 1} of ${list.length}`, after: [...via.map((_, n) => (560 + onTheWay * (n + 0.3) / via.length) * pace), via.length ? (560 + onTheWay + 500) * pace : light * 0.45] });
        if (whole) setTimeout(() => { if (brief === mine && whole.box.isConnected) overallSay(whole, overall, since, overall.steps[at]); }, via.length ? (560 + onTheWay + 500) * pace : light * 0.45); /* with the last word of the line under it */
        /* every other muscle stands there as in January, only this one goes and comes back (Marcus, 30 Dec: "Don't have everything else see-through. Only that one removes and comes in"); from here on it is its new colour whoever asks */
        figure().faceMuscle(key); mine.held?.go(key);
        buzz(8); await Promise.race([figure().levelUp(0, key, TIER_COLOURS[tier[2]], level, levelFinish(level), pace, levelSteps(via), onTheWay), briefWait(mine, 7000 + onTheWay) /* only for a figure that is gone: a slow one is seen to its end */]); if (brief !== mine) throw GONE; if (at === list.length - 1) await briefWait(mine, rest);
      }
    } finally { whole?.off(); mine.up = null; document.documentElement.classList.remove('wrapLevels'); }
    if ((list.length || grew) && !reducedMotion.matches && figure().duo) await wrapGhost(mine, then, end);
    if (hits) await wrapExodia(mine, hits);
    if (own && songNow(mine) !== null) { await songBeat(mine, 700, 600); strongOff(mine); }
  } finally { mine.held = null; if (brief === mine) { if (mine.sound?.tune) strongOff(mine); else soundOn(mine.sound); if (time) timeFigure(); } } /* skipped before it came back, or while it was still going quiet */
};
// A rocket being launched, in the way Hans Zimmer builds one (Marcus, 28 Dec: "that launch hanzimmer is a good sound for that"): a low tone and
// a clock, then an organ that climbs over a growing rumble, and the hit. Made here out of tones and noise, nobody's recording.
const launchOn = (sound) => {
  const { ac, ear } = sound || {}; if (!ac || !ear) return null;
  const out = ac.createGain(), press = ac.createDynamicsCompressor(), going = new Set(); out.gain.value = 0.9; out.connect(press); press.connect(ear);
  const sand = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), grain = sand.getChannelData(0); let last = 0; for (let at = 0; at < grain.length; at += 1) { last = (last + 0.03 * (Math.random() * 2 - 1)) / 1.02; grain[at] = last * 3.2; }
  const play = (one, from, to) => { one.start(from); one.stop(to); going.add(one); one.onended = () => going.delete(one); return one; };
  /* one tone or noise through one filter: [when, how loud] and [when, how open] */
  const voice = (one, from, loud, open = null, kind = 'lowpass') => {
    const gain = ac.createGain(), end = from + loud.at(-1)[0]; gain.gain.setValueAtTime(0.0001, from); for (const [at, value] of loud) gain.gain.linearRampToValueAtTime(Math.max(0.0001, value), from + at);
    if (open) { const filter = ac.createBiquadFilter(); filter.type = kind; filter.frequency.setValueAtTime(open[0][1], from); for (const [at, hz] of open) filter.frequency.exponentialRampToValueAtTime(hz, from + at); one.connect(filter); filter.connect(gain); } else one.connect(gain);
    gain.connect(out); return play(one, from, end + 0.05);
  };
  const tone = (type, hz) => { const one = ac.createOscillator(); one.type = type; one.frequency.value = hz; return one; };
  const noise = () => { const one = ac.createBufferSource(); one.buffer = sand; one.loop = true; return one; };
  const tick = (at, loud) => voice(tone('triangle', 1900), at, [[0.002, loud], [0.05, 0]]);
  const chord = (at, long, notes, loud) => { for (const hz of notes) for (const [times, part] of [[1, 1], [2, 0.5], [3, 0.22], [4, 0.12]]) voice(tone('sine', hz * times), at, [[long * 0.25, loud * part * 0.6], [long, loud * part], [long + 0.7, 0]]); };
  return {
    /* the quiet before it, for so many seconds */
    tense(long) { const at = ac.currentTime + 0.05; for (const hz of [36.7, 36.9, 73.6]) voice(tone('sawtooth', hz), at, [[long * 0.6, 0.16], [long, 0.24], [long + 1.5, 0]], [[long, 420], [long + 1.5, 120]]); for (let beat = 0; beat < long; beat += 1) tick(at + beat, 0.1 + 0.12 * beat / long); },
    climb(long) {
      const at = ac.currentTime + 0.05, part = long / 4;
      voice(noise(), at, [[long * 0.5, 0.5], [long, 1.5], [long + 3.5, 0]], [[long, 900], [long + 3.5, 60]]); /* the engines */
      voice(noise(), at, [[long * 0.6, 0.08], [long, 0.9], [long + 0.12, 0]], [[0.01, 300], [long, 6000]], 'bandpass');
      [[146.8, 174.6, 220], [116.5, 174.6, 233.1], [174.6, 220, 261.6], [196, 261.6, 329.6]].forEach((notes, index) => chord(at + index * part, part, notes, 0.05 + index * 0.028));
      for (const hz of [36.7, 55, 73.4]) voice(tone('sawtooth', hz), at, [[long, 0.24], [long + 0.3, 0]], [[long, 1100]]);
      for (let beat = 0, step = 1; beat < long; beat += step, step = Math.max(0.125, 1 - 0.95 * beat / long)) tick(at + beat, 0.12 + 0.16 * beat / long);
    },
    hit() {
      const at = ac.currentTime + 0.02, low = tone('sine', 82); low.frequency.setValueAtTime(82, at); low.frequency.exponentialRampToValueAtTime(27, at + 0.9);
      voice(low, at, [[0.008, 1.1], [0.5, 0.7], [3.4, 0]]); voice(noise(), at, [[0.006, 1.6], [0.35, 0.7], [3, 0]], [[0.02, 4000], [2.5, 90]]); chord(at, 1.4, [146.8, 220, 293.7, 440], 0.1);
    },
    /* a charge that runs up, and where it strikes: no notes in it, so it fits any song (the signal to your twin) */
    charge(long) { const at = ac.currentTime + 0.02; voice(noise(), at, [[long * 0.5, 0.12], [long, 1.1], [long + 0.08, 0]], [[0.01, 240], [long, 5200]], 'bandpass'); for (let beat = 0, step = 0.2; beat < long; beat += step, step = Math.max(0.045, step * 0.9)) tick(at + beat, 0.04 + 0.1 * beat / long); },
    strike() { const at = ac.currentTime + 0.01, low = tone('sine', 86); low.frequency.setValueAtTime(86, at); low.frequency.exponentialRampToValueAtTime(30, at + 0.6); voice(low, at, [[0.006, 1], [0.3, 0.55], [1.6, 0]]); voice(noise(), at, [[0.004, 1.3], [0.2, 0.45], [1.3, 0]], [[0.02, 4200], [1.2, 110]]); },
    off(slow = 0.4) { out.gain.setTargetAtTime(0.0001, ac.currentTime, slow); setTimeout(() => { for (const one of going) try { one.stop(); } catch { /* it had ended */ } out.disconnect(); press.disconnect(); }, slow * 6000); }
  };
};
// The day it changed: you stand on it in the timeline, then it launches. The PRs come as their days go by, closer and closer.
/* the PRs count up in some four seconds, not six and a half: what that saves is the best lift's (Marcus, 31 Dec: "That counting 1, 0 to 15 is a little bit boring … count that a bit faster and use the same time, total time of the wrapped, by putting that 290 deadlift") */
const CLIMB_LONG = 4000, LOCK_FAR = 17400; /* from its first words to the end of it, ms, measured */
const wrapLocked = async (mine, turn) => {
  const { all = [] } = (await mine.prs) || {}, prs = all.filter(({ date }) => date >= turn.iso && date <= turn.to), figure = wrapFigure, rate = (days) => String(Math.round(days * 10) / 10).replace('.', ',');
  /* under the song, which builds up to its second drop here. A launch made of tones stood in for it until v1081, the song resting (Marcus, 29 Dec: "the part where there is no song, like a test song, we can cut") */
  if (brief !== mine) throw GONE;
  briefList(mine, false);
  const day = new Date(`${turn.iso}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); briefSay(mine, 'On this day, something happened', TIME_ICON, day, 'time'); /* said while the timeline goes there */
  /* his own song comes in here and stays until Exodia is hit (Marcus, 30 Dec: "Find a better part of it and start it earlier and have it for at least like 2 segments"); without it the Wrap's own holds its breath with these words */
  const mineToo = !mine.part && strongThere(mine); if (!mine.part && !mineToo) await songTo(mine, SONG.drops[1], LOCK_FAR, 750, 1);
  let coming = false, top = null; const { over, hello } = mine, dark = document.createElement('div'), lift = () => { setTimeout(() => dark.classList.remove('on'), 0); setTimeout(() => dark.remove(), 900); }; dark.className = 'briefSand';
  try {
    if (!time || placeNow() !== 'log') await briefThere(mine, 'out', () => { wrapPage(mine); timeOpen(turn.from); });
    if (view.musclePick) pickMuscle(null);
    await briefDays(mine, turn.from, 600); body3d.throwSpin?.(0.012); await briefDays(mine, turn.iso, 1900); const own = mineToo && await strongOn(mine, 4600); await briefWait(mine, own ? 300 : 900);
    /* large in the dark and alone, then the light goes through your body (Marcus, 30 Dec: "You don't see anything happening … make it that you actually read you locked in, you don't even see it") */
    briefSay(mine, null); over.prepend(dark); requestAnimationFrame(() => dark.classList.add('on')); hello.classList.add('mid'); await briefWait(mine, 450); figure().faceMuscle('chest');
    briefDust(mine, `${esc(mine.first || 'You')} locked in`, 60000); await briefWait(mine, 2700); if (own) await songReach(mine, STRONG_SPOT); else await briefWait(mine, 200); lift(); wrapHelloOff(mine); if (own) figure().shineAll(2.6, 1800); buzz(12); /* the light on the drop only: without his song that is where the climb ends */
    /* the figure with its bar is made ready here, where you read and nothing else is on its way: among the lifts it stood still for it (Marcus, 1 Jan: "less lag") */
    mine.prs?.then((got) => { const [best] = got?.list || []; mine.best = best; if (brief === mine && wrapHeld(best)) return wrapFigure().liftReady(Number(best.set.kg)); }).catch(() => {});
    /* why, counting up beside you (Marcus, 30 Dec: "just in a quick way with text show why") */
    /* before and after stand beside each other, large (Marcus, 30 Dec: "I only see, and this is what came out of it. I didn't see what was before") */
    const often = turn.was > 0 ? Number(turn.now.toFixed(1)) / Number(turn.was.toFixed(1)) : 0; /* of the two numbers you see */ briefSay(mine, often >= 1.5 ? `${mine.first || 'You'} trained ${rate(often)} times as often` : `${mine.first || 'You'} started training more`, TIME_ICON, `From ${dayMonth(turn.iso)}${turn.weeks ? `, ${turn.weeks} weeks before and after` : ''}`); top = wrapCount(mine, 'pair weeks');
    const from = performance.now(), more = (now) => { if (brief !== mine || coming || !top.box.isConnected) return; const t = Math.min(1, Math.max(0, now - from - 900) / 1500); top.pair([rate(turn.was), 'days a week before'], [rate(turn.was + (turn.now - turn.was) * t), 'days a week after']); if (t < 1) requestAnimationFrame(more); else top.beat(); }; more(from); await briefWait(mine, 4000); top.off(); top = wrapCount(mine, 'lift');
    body3d.throwSpin?.(0.03);
    /* what came of it: the days go by, your body grows and the PRs are counted. Which ones is told next, each once (Marcus: "we repeat ourselves all the time") */
    let at = 0, said = -1, since = 0; coming = true;
    const tick = (now) => {
      if (!coming || brief !== mine) return;
      while (at < prs.length && prs[at].date <= view.time) at += 1;
      if (at && at !== said && now - since > 90) { said = at; since = now; top.say(at, `${at === 1 ? 'PR' : 'PRs'} since that day`); }
      requestAnimationFrame(tick);
    };
    const { ms, drop } = songSpot(mine, CLIMB_LONG, own ? 2600 : 2000, 12500); /* a slow phone that is a second or two late still lands on the drop: at 5000 it missed it, and the level-ups went back to that same drop */ if (prs.length) briefSay(mine, 'And this is what came of it', TIME_ICON, `From ${rate(turn.was)} to ${rate(turn.now)} days a week`);
    /* the days go by half a bar quicker, and the lift you are seen doing has it (Marcus, 2 Jan: "show deadlift slightly longer"); never where a drop waits at the end */
    const quick = !drop && wrapHeld(mine.best) ? LIFT_CLIMB : 0;
    requestAnimationFrame(tick); await briefDays(mine, turn.to, ms - quick * songTune(mine).bar * 1000); if (drop) mine.dropped = true;
    coming = false; if (prs.length) { top.say(prs.length, `${prs.length === 1 ? 'PR' : 'PRs'} since that day`); top.beat(); }
    if (!own) figure().shineAll(2.6, 1800); buzz(12); mine.spared = wrapHeld(mine.best) ? LIFT_SPARED + quick : 0; await songBeat(mine, mine.spared ? 2600 - LIFT_SPARED * songTune(mine).bar * 1000 : 2600);
    /* the number stays as long as the words under it do */
    if (prs.length && brief === mine) { const last = top, { words } = mine, off = setInterval(() => { if (brief === mine && mine.words === words) return; clearInterval(off); last.off(); }, 60); top = null; }
  } finally { coming = false; top?.off(); lift(); if (hello.classList.contains('mid')) wrapHelloOff(mine); }
};
const wrapEarth = async (mine, trips) => {
  const far = Math.round(trips.flatMap((trip) => trip.legs).reduce((sum, leg) => sum + earthApart(leg.a, leg.b), 0));
  const trip = () => briefSay(mine, `${wrapTimes(trips.length, 'trip')}${far ? `, ${far.toLocaleString('sv-SE')}\u00a0km in the air` : ''}`, DOORS.earth[1], 'Map', 'map');
  briefList(mine, false); trip();
  await briefThere(mine, 'in', () => { earthShow(earthMoment(wrapTrip(trips).from, 720), false, true, '', null, false); }, earthLoad()); await songBeat(mine, 1500);
  { const trip = wrapTrip(trips);
    const pick = earthOf(trip);
    if (desktopQuery.matches) { const { lat, lon } = pickMiddle(pick); earth.spin = 0; earthMove(earthMoment(trip.from, 840)); earthFly({ lat, lon, s: pickCam(pick).s }); } else earthPick(pick); /* on the computer the trip's own words would stand where the way does; at two the sun is out of the picture */
    briefSay(mine, tripName(trip), DOORS.earth[1], trips.length > 1 ? `One of your ${trips.length} trips, ${tripWhen(trip)}` : tripWhen(trip)); /* one is shown, and it says so (Marcus, 30 Dec: "it seems like that's my only trip … say one of your trips") */ await songBeat(mine, 2600);
  }
};
const wrapMind = async (mine, list) => {
  const zones = new Map(); for (const note of list) zones.set(partOf(note.place), (zones.get(partOf(note.place)) || 0) + 1);
  const [most] = [...zones].sort((one, two) => two[1] - one[1])[0];
  briefList(mine, false); briefSay(mine, `You wrote ${wrapTimes(list.length, 'note')}${zones.size > 1 ? `, most in ${BRAIN_PARTS[most].name}` : ''}`, DOORS.brain[1], 'Mind', 'mind'); await briefMind(mine); body3d.throwSpin?.(0.018);
  try { mindGrow(2400); await songBeat(mine, 2800); } finally { mindGrowEnd(); }
};
// Into the brain, looking for something (Marcus, 28 Dec: "have it go inside the brain to look for something and look for a connection, and then
// it shoots off to the next thing"): past a few of your notes, along a link when there is one, to the note your trip was read out of; the
// Earth opens there. Once in the whole Wrap, and only with a trip to find.
const wrapInside = async (mine, list, trips) => {
  const goal = list.find((note) => note.id === wrapTrip(trips).id); if (!goal) return;
  const tied = briefTied(goal).find((note) => list.includes(note)), past = [...new Map(list.filter((note) => note !== goal && note !== tied && partOf(note.place) !== partOf(goal.place)).map((note) => [partOf(note.place), note])).values()].slice(0, 1);
  briefList(mine, false); await briefMind(mine);
  briefSay(mine, 'Looking for something', INSIDE_ICON, 'Inside your mind', 'inside'); insideOpen(true);
  for (let at = 0; at < 60 && !(inside?.frame && !veilBusy); at++) await briefWait(mine, 100);
  if (!inside) return;
  insideHintOff(true); await songBeat(mine, 600);
  for (const note of [...past, tied].filter(Boolean)) { if (inside) { brainGo({ sel: partOf(note.place), note: note.id }); insideFly(partOf(note.place), note.id); } await songBeat(mine, 1500); }
  if (inside) { if (tied) brainTo(goal, tied.id); else { brainGo({ sel: partOf(goal.place), note: goal.id }); insideFly(partOf(goal.place), goal.id); } }
  await songBeat(mine, 1500); briefSay(mine, 'Found it', partIcon(goal), partName(goal), 'inside'); /* where you went is said on the Earth, next */ if (inside) parisNow(partOf(goal.place)); buzz(8); await songBeat(mine, 1400);
};
// Nothing written yet: the brain is lit by the training itself. A spark for each day, in the part its work belongs to here, a line between the days
// with the same friend, and the best lift the brightest.
const SPARK_AT = { push: 'work', pull: 'ideas', legs: 'finds', arms: 'thoughts', move: 'training' };
const wrapSparks = async (mine) => {
  /* a friend's: the days they share, else the days they beat a best, and it says which; the lines are the days with you */
  const { year, part } = mine, shared = part && otherDays(part, year), days = part ? shared || mine.grown || [] : wrapDays(year), first = wrapAs(mine, () => new Map(state.sessions.filter(({ date }) => wrapIn(year, date)).map((session) => [session.date, session.exercises.map(({ name }) => libraryEntry(name)?.piece).find(Boolean)]))), withWho = new Map();
  const past = (view.social?.past || []).filter(({ date }) => wrapIn(year, date) && (!part || days.includes(date))), pairs = [];
  for (const { date } of [...past].sort((one, two) => (one.date < two.date ? -1 : 1))) for (const name of trainedWith(date)) { if (part && name !== part.name) continue; const was = withWho.get(name); if (was && was !== date) pairs.push([`spark|${was}`, `spark|${date}`]); withWho.set(name, date); }
  const beads = days.map((iso) => ({ id: `spark|${iso}`, section: partOf(SPARK_AT[first.get(iso)] || 'training') }));
  briefList(mine, false); await briefMind(mine); body3d.brainFull?.(BRAIN_PARTS.map(() => true)); body3d.brainNotes?.([], [], null, true); body3d.throwSpin?.(0.018);
  try {
    briefSay(mine, `Every time ${mine.first || 'you'} ${part && !shared ? 'got stronger' : 'trained'}, something lit up in here`, DOORS.brain[1], part ? `${mine.first}\u2019s brain` : 'Your brain'); await songBeat(mine, 1200);
    const steps = Math.min(beads.length, 26); for (let at = 1; at <= steps; at += 1) { const upTo = Math.round(beads.length * at / steps); body3d.brainNotes?.(beads.slice(0, upTo), pairs, beads[upTo - 1].id, true); buzz(4); await briefWait(mine, Math.max(130, 4200 / steps)); }
    body3d.brainNotes?.(beads, pairs, null, false); await songBeat(mine, 900);
    if (pairs.length) { briefSay(mine, `The lines are the days with ${part ? 'you' : [...withWho.keys()].slice(0, 2).map((name) => name.split(' ')[0]).join(' and ')}`, SQUAD_ICON, 'Friends'); await songBeat(mine, 3600); }
    const best = (await mine.prs)?.list[0]; parisNow(partOf('training')); buzz(8);
    if (best) briefSay(mine, `The brightest one: ${best.name} ${briefSet(best.name, best.set)}`, DOORS.brain[1], dayMonth(best.date)); await songBeat(mine, 4400);
  } finally { beadsNow(); }
};
// Someone who has barely started: the day it began and the first thing lifted, then what it grows into.
const wrapFirst = async (mine) => {
  const { year } = mine, days = wrapDays(year), session = state.sessions.find(({ date, exercises }) => wrapIn(year, date) && exercises.length), [lift] = wrapBig((session?.exercises || []).filter(({ sets }) => validSets({ sets }).length), ({ name, sets }) => liftedMax(name, validSets({ sets })[0])), set = lift && validSets(lift)[0];
  briefList(mine, false);
  await briefThere(mine, 'out', () => { if (!['home', 'trends'].includes(view.route)) briefPage('#/'); if (view.muscleMode !== 'strength') view.muscleMode = 'strength'; timeOpen(days[0]); });
  briefSay(mine, 'It started here', TIME_ICON, new Date(`${days[0]}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })); body3d.throwSpin?.(0.02); await songBeat(mine, 3600);
  if (set) { const [muscle] = musclesFor(lift.name)?.[1] || []; if (muscle) { pickMuscle(muscle); wrapFigure().faceMuscle(muscle); } briefSay(mine, `${lift.name} ${briefSet(lift.name, set)}`, TIME_ICON, 'The first thing you lifted here'); await songBeat(mine, 3800); if (view.musclePick) pickMuscle(null); }
  if (days.length > 1) await briefDays(mine, days.at(-1), songSpot(mine, 4200, 4200, 20000).ms);
  wrapFigure().shineAll(2.6, 1800); buzz(8); briefSay(mine, 'Everything grows from here', TIME_ICON, 'You'); await songBeat(mine, 4000);
};
const wrapLast = async (mine) => {
  const { hello, year, part } = mine, few = !part && wrapDays(year).length < WRAP_FEW, called = few ? null : wrapAs(mine, () => wrapNamed(year)), words = called?.why || (part ? `${mine.first}\u2019s year` : few ? 'This was only the beginning' : 'Your year');
  briefList(mine, false); briefSay(mine, words, TIME_ICON, called ? `${part ? `${mine.first}\u2019s` : 'Your'} ${year.name}` : part ? `${mine.first}\u2019s Wrapped ${year.name}` : wrapName(year), called ? 'dust' : 'mind'); let hurry = false;
  for (;;) try { await briefMind(mine); break; } catch (why) { if (why !== NEXT || mine.to !== undefined) throw why; hurry = true; } /* a swipe on the way in goes on to See you in too */
  try {
    /* everything was said on the way, so no list of it all again (Marcus, 29 Dec: "Let's not repeat ourselves"): the last words fall on the song's third drop. After them Wrapped 2026 stands open in Mind, with Share (52-wrap-friends.js) */
    if (part) body3d.brainNotes?.([], [], null, true); /* your own notes stay out of a friend's */
    if (!hurry) try {
      if (few) { await songBeat(mine, 2800); throw NEXT; }
      /* the year gets its name, large, and the reason under it; it stands while the song goes to its drop */
      if (called) { hello.classList.add('last'); briefDust(mine, called.name, 60000); buzz(8); await briefWait(mine, 2600); }
      body3d.throwSpin?.(0.05); await songLand(mine, 0, called ? 1500 : 3000);
    } catch (why) { if (why !== NEXT || mine.to !== undefined) throw why; }
    if (desktopQuery.matches) briefSay(mine, null); /* on the computer See you in stands where the totals were */
    hello.classList.add('last'); briefDust(mine, `See you in ${Number(year.name) + 1}`, 4600); if (!reducedMotion.matches) parisNow(-1); await briefWait(mine, 5900);
  } finally { hello.innerHTML = ''; hello.classList.remove('last'); if (part) beadsNow(); }
};
const wrapPart = (part, title, run) => Object.assign(run, { part, title });
const wrapScenes = (mine) => {
  const { year } = mine, body = doorsOn() && body3dOn() && state.body?.kg && state.body?.sex && wrapDays(year).length > 1, together = wrapTogether(year), trips = wrapTrips(year), written = wrapNotes(year);
  mine.prs = wrapPrs(mine); heapReady(liftedBetween(year.from, year.to)); growBuildSoon(); /* the day it changed and your twin are worked out when their turn comes: the tap itself stays quick */
  if (wrapDays(year).length < WRAP_FEW) return [wrapPart('open', 'Start', () => wrapHello(mine)), body && wrapPart('year', 'Your year', () => wrapFirst(mine)), wrapPart('sparks', 'Mind', () => wrapSparks(mine)), /* their best lift, the levels and their twin too, when there are any (Marcus, 1 Jan: "Everyone should get a twin … The best lift and everything") */ body && wrapYearSets(year).size > 0 && wrapPart('levels', 'Level up', () => wrapHigh(mine)), yourTwin(mine) && wrapPart('twin', 'Your twin', () => wrapReveal(mine, yourTwin(mine))), wrapPart('last', 'Totals', () => wrapLast(mine))].filter(Boolean);
  if (!written.length) mine.noNotes = true;
  /* the order of the night it "gave me goosebumps" (v1009; Marcus, 29 Dec: "You had better taste the other day") */
  /* each with what it is called on the timeline of chapters */
  return [wrapPart('open', 'Start', () => wrapHello(mine)), body && wrapPart('year', 'Your year', () => wrapBody(mine)), together && wrapPart('friends', 'Friends', () => briefFriends(mine, together)), mine.noNotes && wrapPart('sparks', 'Mind', () => wrapSparks(mine)), written.length > 1 && wrapPart('mind', 'Mind', () => wrapMind(mine, written)), trips.length && written.length > 2 && wrapPart('inside', 'Trips', () => wrapInside(mine, written, trips)), trips.length && wrapPart('trips', 'Trips', () => wrapEarth(mine, trips)), view.isAdmin && !year.trial && wrapPart('built', 'Versions', () => wrapBuilt(mine)), body && wrapPart('locked', 'Locked in', () => { const turn = wrapTurn(year); return turn && wrapLocked(mine, turn); }), body && wrapPart('levels', 'Level up', () => wrapHigh(mine)), /* one more thing: the last before the end (Marcus, 30 Dec: "one more thing … should be pretty much the last thing") */ wrapPart('twin', 'Your twin', () => { const twin = yourTwin(mine); return twin && wrapReveal(mine, twin); }), wrapPart('last', 'Totals', () => wrapLast(mine))].filter(Boolean);
};

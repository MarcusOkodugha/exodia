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
const wrapIn = ({ from, to }, iso) => iso >= from && iso <= to;
const wrapDays = (year) => growDays().filter((iso) => wrapIn(year, iso)); /* lifting, cardio and visits, each day once, as in the calendar */
const wrapInvite = () => {
  const year = wrapOn() && wrapYear();
  if (!year || !wrapDays(year).length) return '';
  /* said in full on a line of its own, first (Marcus, 28 Dec: "have it more clear like spotify dose it you exodia wrapped 2026 is redy"); only "2026" beside the brief was easy to miss */
  const seen = briefSeen()[wrapKey(year)];
  return `<button class="textBtn briefInvite${seen ? '' : ' clay'}" data-brief="wrap">${seen ? `See your ${wrapName(year)} again` : `Your ${wrapName(year)} is ready`}${ICONS.chevRight}</button>`;
};

/* ---------- counting the year ---------- */
const wrapTimes = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
// The PRs, a few milliseconds at a time: a long log takes a while and the opening plays meanwhile.
const wrapPrs = async (mine) => {
  const { from } = mine.year, best = new Map(); let count = 0, since = performance.now();
  for (const session of [...state.sessions].filter(({ date }) => wrapIn(mine.year, date))) for (const { name, sets } of session.exercises) {
    if (performance.now() - since > 8) { await new Promise((done) => { setTimeout(done); }); since = performance.now(); if (brief !== mine) return null; }
    const pr = bestPr(name, session.date, validSets({ sets })); if (!pr) continue;
    count += 1;
    const max = liftedMax(name, pr.set), had = best.get(name);
    if (musclesFor(name)?.[1]?.length && !(had?.max >= max)) best.set(name, { name, date: session.date, set: pr.set, max });
  }
  /* what you could before the year; a lift that is new this year has nothing to grow from and comes after the others */
  const list = [...best.values()].map((one) => { const before = Math.max(0, ...priorSets(one.name, from).map((set) => liftedMax(one.name, set))); return { ...one, before, more: before ? one.max - before : 0 }; });
  const big = ({ name, more }) => (SBD.includes(name) && more >= 1 ? 1 : 0);
  return { count, list: list.sort((one, two) => big(two) - big(one) || two.more - one.more || two.max - one.max).slice(0, 3) };
};
const wrapLevels = (year) => {
  const all = growDays(), days = wrapDays(year), start = all.filter((iso) => iso < year.from).at(-1) || days[0], from = start === all[0] ? all[1] : start; /* nothing is rated on the very first day */
  if (!from || from >= days.at(-1)) return [];
  const [was, now] = [growLevels(from), growLevels(days.at(-1))], tier = (level) => tierOf(level || 0), rank = (level) => TIER_RANK[tier(level)?.[2]] || 0;
  return MUSCLES.filter(([key]) => rank(was[key]) && rank(now[key]) > rank(was[key])).map(([key, title]) => ({ key, title, was: tier(was[key])[1], tier: tier(now[key]), level: now[key], more: now[key] - was[key] })).sort((one, two) => TIER_RANK[two.tier[2]] - TIER_RANK[one.tier[2]] || two.more - one.more);
};
const wrapTogether = (year) => {
  const times = new Map();
  if (!featureOn('friends') || !body3dOn()) return null;
  for (const { date } of view.social?.past || []) if (wrapIn(year, date)) for (const name of trainedWith(date)) times.set(name, (times.get(name) || 0) + 1);
  const known = friendsList(), handle = (name) => known.find((friend) => friend.name === name)?.handle, list = [...times].filter(([name]) => handle(name)).sort((one, two) => two[1] - one[1]).slice(0, 4);
  if (!known.length) return null;
  /* friends came to Exodia in 2026, so all of them are of that year. For a later year the day itself has to come from the server first */
  const added = year.name === '2026' ? `${wrapTimes(known.length, 'friend')} connected with you on Exodia this year` : '';
  if (!list.length) return added ? { names: [], handles: known.slice(0, 4).map((friend) => friend.handle), says: added } : null;
  const said = list.map(([name, count], index) => `${name.split(' ')[0]} ${index ? count : wrapTimes(count, 'time')}`);
  return { names: list.map(([name]) => name), handles: list.map(([name]) => handle(name)), says: `You trained with ${said.length > 1 ? `${said.slice(0, -1).join(', ')} and ${said.at(-1)}` : said[0]}`, then: added };
};
const wrapTrips = (year) => (earthOn() ? allTrips().list.filter((trip) => wrapIn(year, trip.from) && !notes.find((note) => note.id === trip.id)?.locked).sort((one, two) => (one.from < two.from ? -1 : 1)) : []);
const wrapNotes = (year) => briefKept().filter((note) => wrapIn(year, isoOf(note.at)));
const briefKept = () => { openNotes(); return notes.filter((note) => !note.locked && partOf(note.place) >= 0); }; /* a to-do that is done was still written */
// The song: the one you played most on the Music page, else one you wrote down this year.
const wrapSong = async (mine) => {
  const top = Object.entries(musicPlayed()).filter(([key]) => key.startsWith(`${mine.year.name}|`)).sort((one, two) => two[1].times - one[1].times)[0];
  if (top && mine.sound?.ac) try {
    const [key, { name, by, times }] = top, id = key.slice(5), own = (await songsMine()).find((song) => song.key === id);
    let bytes = null;
    if (own) { if (own.blob.size < 12e6) bytes = await own.blob.arrayBuffer(); }
    else { const response = await timedFetch('/api/song', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ id }) }, 9000); if (response.ok) bytes = await response.arrayBuffer(); }
    if (bytes) return { name, by, sound: await mine.sound.ac.decodeAudioData(bytes), from: `Your most played, ${wrapTimes(times, 'time')}` };
  } catch { /* then one you wrote down */ }
  return briefSong(mine, new Date(`${mine.year.from}T00:00`).getTime());
};

/* ---------- the scenes ---------- */
const wrapHello = async (mine) => {
  const { hello, year } = mine;
  briefList(mine, false); await briefMind(mine);
  body3d.brainNotes?.([], [], null, true); body3d.throwSpin?.(0.018); hello.classList.add('year');
  try { briefDust(mine, year.name, 4300); await briefWait(mine, 1300); briefSay(mine, 'This was your year', TIME_ICON, 'Exodia Wrapped'); await briefWait(mine, 3900); } finally { hello.classList.remove('year'); hello.innerHTML = ''; }
};
// The whole year under the timeline: your body grows and the days and tonnes count up with it.
const WRAP_LONG = 9000;
const wrapBody = async (mine) => {
  const { year } = mine, days = wrapDays(year), end = days.at(-1), kg = days.map((iso) => liftedBetween(iso, iso)), count = { days: 0, kg: 0 };
  briefList(mine, false); soundMain(mine.sound, 0.25, 0.1);
  await briefThere(mine, 'out', () => { if (!['home', 'trends'].includes(view.route)) briefPage('#/'); if (view.muscleMode !== 'strength') view.muscleMode = 'strength'; timeOpen(days[0]); soundBefore(mine.sound, (WRAP_LONG + 900) / 1000); soundMain(mine.sound, 1, 0.5); });
  const figure = () => (!view.body3dOpen && bodyBeside && document.querySelector('[data-beside]') ? bodyBeside : body3d), month = (iso) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { month: 'long' }), total = () => `${wrapTimes(count.days, 'day')}, ${tonnes(count.kg)}`;
  briefSay(mine, 'Every day you trained', TIME_ICON, month(days[0])); body3d.throwSpin?.(0.02);
  await briefWait(mine, 900);
  const { said } = mine; let counting = true; said.setAttribute('aria-live', 'off'); /* read out once, at the end */
  const tick = () => {
    if (!counting || brief !== mine) return;
    while (count.days < days.length && days[count.days] <= view.time) { count.kg += kg[count.days]; count.days += 1; }
    const line = said.querySelector('.briefLine'), name = said.querySelector('.briefWhat span:last-child');
    if (line) { line.classList.add('num'); line.textContent = total(); name.textContent = month(view.time); }
    requestAnimationFrame(tick);
  };
  try { tick(); await briefDays(mine, end, WRAP_LONG); } finally { counting = false; said.setAttribute('aria-live', 'polite'); }
  count.days = days.length; count.kg = liftedBetween(year.from, year.to);
  figure().shineAll(2.6, 1800); buzz(8);
  mine.total = total(); briefSay(mine, mine.total, TIME_ICON, `All of ${year.name}`); await briefWait(mine, 4200);
  const months = new Map(); for (const iso of days) months.set(iso.slice(0, 7), (months.get(iso.slice(0, 7)) || 0) + 1);
  const [most, times] = [...months].sort((one, two) => two[1] - one[1])[0];
  if (months.size > 1) { briefDays(mine, days.filter((iso) => iso.startsWith(most)).at(-1), 1400).catch(() => {}); await briefWait(mine, 60); briefSay(mine, `${month(`${most}-15`)} was your biggest month, ${wrapTimes(times, 'day')}`, TIME_ICON, `All of ${year.name}`); await briefWait(mine, 4200); }
  /* most days have no time of their own, and only those that had made "At least 2 hours": your average time all your training days (Marcus, 28 Dec) */
  const { average, length } = visitAverage(), hours = Math.round(average * days.length / 60);
  if (hours) { briefSay(mine, `About ${wrapTimes(hours, 'hour')} of training`, TIME_ICON, `${wrapTimes(days.length, 'day')} × ${length} on average`); await briefWait(mine, 4200); }
  await briefDays(mine, end, 900);
  const ups = wrapLevels(year);
  for (const [at, { key, title, was, tier, level }] of ups.slice(0, 3).entries()) {
    briefSay(mine, `${title}: from ${was} to ${tier[1]}`, TIME_ICON, at ? 'Level up' : `${wrapTimes(ups.length, 'muscle')} went up a level`);
    buzz(8); await Promise.race([figure().levelUp(0, key, TIER_COLOURS[tier[2]], level, levelFinish(level)), briefWait(mine, 4600)]); if (brief !== mine) throw GONE;
    await briefWait(mine, 1500);
  }
  const prs = await mine.prs;
  if (prs?.count) for (const [at, { name, date, set, before, max, more }] of prs.list.entries()) {
    const [muscle] = musclesFor(name)[1]; pickMuscle(muscle); figure().faceMuscle(muscle); briefDays(mine, date, 1200).catch(() => {});
    await briefWait(mine, 60);
    briefSay(mine, `${name} ${briefSet(name, set)}${more >= 1 ? `, e1RM from ${Math.round(before)} to ${Math.round(max)}\u00a0kg` : ''}`, TIME_ICON, at ? `PR, ${dayMonth(date)}` : `${wrapTimes(prs.count, 'PR')}, this one ${dayMonth(date)}`); await briefWait(mine, 4400);
  }
  if (view.musclePick) pickMuscle(null);
  const hits = new Set((exodiaHistory().days || []).filter((iso) => wrapIn(year, iso))).size;
  if (hits) { figure().shineAll(2.6, 1800); buzz(8); briefSay(mine, `You hit Exodia ${wrapTimes(hits, 'time')}`, TIME_ICON, 'Exodia'); await briefWait(mine, 4000); }
};
/* only with a song of yours; it was fetched while your body grew */
const wrapMusic = async (mine) => { const song = await Promise.race([mine.song, new Promise((done) => { setTimeout(done, 3000); })]); if (brief !== mine) throw GONE; if (song) await briefSand(mine); };
const wrapEarth = async (mine, trips) => {
  const far = Math.round(trips.flatMap((trip) => trip.legs).reduce((sum, leg) => sum + earthApart(leg.a, leg.b), 0));
  briefList(mine, false);
  await briefThere(mine, 'in', () => { earthShow(earthMoment(trips[0].from, 720), false, true, '', null, false); }, earthLoad());
  briefSay(mine, `${wrapTimes(trips.length, 'trip')}${far ? `, ${far.toLocaleString('sv-SE')}\u00a0km in the air` : ''}`, DOORS.earth[1], 'Map'); await briefWait(mine, 3400);
  for (const trip of [...trips].sort((one, two) => two.legs.length - one.legs.length).slice(0, 3)) {
    const pick = earthOf(trip);
    if (desktopQuery.matches) { const { lat, lon } = pickMiddle(pick); earth.spin = 0; earthMove(earthMoment(trip.from, 840)); earthFly({ lat, lon, s: pickCam(pick).s }); } else earthPick(pick); /* on the computer the trip's own words would stand where the way does; at two the sun is out of the picture */
    briefSay(mine, tripName(trip), DOORS.earth[1], tripWhen(trip)); await briefWait(mine, 4600);
  }
};
const wrapMind = async (mine, list) => {
  const zones = new Map(); for (const note of list) zones.set(partOf(note.place), (zones.get(partOf(note.place)) || 0) + 1);
  const [most] = [...zones].sort((one, two) => two[1] - one[1])[0];
  briefList(mine, false); await briefMind(mine); body3d.throwSpin?.(0.018);
  try { mindGrow(4200); briefSay(mine, `You wrote ${wrapTimes(list.length, 'note')}${zones.size > 1 ? `, most in ${BRAIN_PARTS[most].name}` : ''}`, DOORS.brain[1], 'Mind'); await briefWait(mine, 5200); } finally { mindGrowEnd(); }
};
const wrapLast = async (mine) => {
  const { hello, year } = mine;
  briefList(mine, false); await briefMind(mine);
  try { briefDust(mine, `See you in ${Number(year.name) + 1}`, 5000); await briefWait(mine, 1300); const prs = await mine.prs; briefSay(mine, [mine.total || wrapTimes(wrapDays(year).length, 'day'), prs?.count && wrapTimes(prs.count, 'PR')].filter(Boolean).join(', '), TIME_ICON, wrapName(year)); await briefWait(mine, 5000); } finally { hello.innerHTML = ''; }
};
const wrapScenes = (mine) => {
  const { year } = mine, body = doorsOn() && body3dOn() && state.body?.kg && state.body?.sex && wrapDays(year).length > 1, together = wrapTogether(year), trips = wrapTrips(year), written = wrapNotes(year);
  mine.prs = wrapPrs(mine);
  return [() => wrapHello(mine), body && (() => wrapBody(mine)), together && (() => briefFriends(mine, together)), () => wrapMusic(mine), trips.length && (() => wrapEarth(mine, trips)), written.length > 1 && (() => wrapMind(mine, written)), () => wrapLast(mine)].filter(Boolean);
};

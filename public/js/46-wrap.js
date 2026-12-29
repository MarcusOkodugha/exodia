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
     A button with a play sign, the same before and after, so only the brief under it has an arrow (Marcus, 29 Dec: "Does it look clickable?", "those 2 arrows is a bit annoying"; he saw pictures and said "Go with the recommended") */
  return `<button class="textBtn briefInvite clay" data-brief="wrap">${MUSIC_PLAY}<span class="wrapGlow">${seen ? `See your Wrapped ${year.name}` : `Your ${wrapName(year)} is ready`}</span></button>`;
};

/* ---------- counting the year ---------- */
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
  /* what you could before the year; a lift that is new this year has nothing to grow from and comes after the others */
  const list = [...best.values()].map((one) => { const before = Math.max(0, ...priorSets(one.name, from).map((set) => liftedMax(one.name, set))); return { ...one, before, more: before ? one.max - before : 0 }; });
  const big = ({ name, more }) => (SBD.includes(name) && more >= 1 ? 1 : 0);
  const named = wrapBig(all), names = new Set(named.map(({ name }) => name));
  return { count, all: all.sort((one, two) => (one.date < two.date ? -1 : one.date > two.date ? 1 : 0)), names, list: list.filter(({ name }) => names.has(name)).sort((one, two) => big(two) - big(one) || two.more - one.more || two.max - one.max).slice(0, 3) };
};
const wrapLevels = (year) => {
  const all = growDays(), days = wrapDays(year), start = all.filter((iso) => iso < year.from).at(-1) || days[0], from = start === all[0] ? all[1] : start; /* nothing is rated on the very first day */
  if (!from || from >= days.at(-1)) return [];
  const [was, now] = [growLevels(from), growLevels(days.at(-1))], tier = (level) => tierOf(level || 0), rank = (level) => TIER_RANK[tier(level)?.[2]] || 0;
  return MUSCLES.filter(([key]) => rank(was[key]) && rank(now[key]) > rank(was[key])).map(([key, title]) => ({ key, title, was: tier(was[key])[1], tier: tier(now[key]), level: now[key], more: now[key] - was[key] })).sort((one, two) => WRAP_PARTS.includes(two.key) - WRAP_PARTS.includes(one.key) || TIER_RANK[two.tier[2]] - TIER_RANK[one.tier[2]] || two.more - one.more);
};
// The day your training became more regular (Marcus, 28 Dec: "find the day and say on this day something happened and then next text you
// locked in"): the training day with the biggest step up in days a week between the eight weeks before it and the eight from it on. At
// least one day a week more, two in all, and four weeks to look at on both sides; your very first weeks in Exodia are not such a day.
const TURN_LONG = 56, TURN_LEAST = 28;
const wrapTurn = (year) => {
  const all = growDays(), [first] = all; let turn = null;
  for (const iso of wrapDays(year)) {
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
  const added = year.name === '2026' ? `${wrapTimes(known.length, 'friend')} connected with you on Exodia this year` : '';
  if (!list.length) return added ? { names: [], handles: known.slice(0, 4).map((friend) => friend.handle), says: added } : null;
  const said = list.map(([name, count], index) => `${name.split(' ')[0]} ${index ? count : wrapTimes(count, 'time')}`);
  return { names: list.map(([name]) => name), handles: list.map(([name]) => handle(name)), says: `You trained with ${said.length > 1 ? `${said.slice(0, -1).join(', ')} and ${said.at(-1)}` : said[0]}`, then: added };
};
// Your twin (Marcus, 28 Dec: "also show tour twin"): the friend who trains most like you, by what they share with you anyway, their best set
// of each lift. The more of your lifts of this year you have in common, and the closer you are in them, the more alike. From three lifts on.
const TWIN_LEAST = 3;
const wrapTwin = (year) => {
  if (!featureOn('friends') || !body3dOn()) return null;
  const mine = new Map(), known = (name) => musclesFor(name)?.[1]?.length;
  for (const { date, exercises } of state.sessions) if (wrapIn(year, date)) for (const { name, sets } of exercises) if (known(name)) for (const set of validSets({ sets })) { const max = liftedMax(name, set); if (max > (mine.get(name) || 0)) mine.set(name, max); }
  const alike = friendsList().filter((friend) => friend.shares?.strength).map((friend) => {
    const theirs = asPerson(friendState(friend), () => new Map((friend.tops || []).filter(({ name, set }) => known(name) && set).map(({ name, set }) => [name, liftedMax(name, set)]).filter(([, max]) => max > 0)));
    const both = [...mine].filter(([name]) => theirs.has(name)).map(([name, max]) => ({ name, max, other: theirs.get(name), near: Math.min(max, theirs.get(name)) / Math.max(max, theirs.get(name)) }));
    return { friend, both, like: both.reduce((sum, { near }) => sum + near, 0) / (mine.size + theirs.size - both.length) };
  }).filter(({ both }) => both.length >= TWIN_LEAST).sort((one, two) => two.like - one.like);
  if (!alike.length) return null;
  const [{ friend, both }] = alike, [first] = friend.name.split(' '), kg = (max) => `${Math.round(max)}\u00a0kg`;
  const { name, max, other } = wrapBig(both, (one) => one.max).sort((one, two) => SBD.includes(two.name) - SBD.includes(one.name) || two.near - one.near)[0]; /* the three big ones say most */
  return { place: friend.place, names: [friend.name], handles: [friend.handle], title: 'Your twin', says: `${friend.name} trains just like you`, then: [`${first} trains most like you, ${both.length} lifts you both do`, `${name}: you ${kg(max)}, ${first} ${kg(other)}`] };
};
// It gets ready first (Marcus, 28 Dec: "it really needs to like get ready or something, and then you see your twin … like one more thing, you have
// a twin"): the dark, the song steps back, two lines out of dust, then their
// first and last name, large, as the song comes back (Marcus, 29 Dec: "say his first name and last name at the reveal"), and the two of you. Between the two, the way on
// the Earth from the area your twin trains in to yours (Marcus, 28 and 29 Dec: "show a line from his location to mine, where he loads the most of his
// lifts to where I'm at", "share the zone they're in"), only when your twin said yes to showing it (51-area.js); without a place it is left out.
/* the name as they wrote it, whole on one line: a long one is set smaller, never cut */
const twinName = (mine, name, ms) => {
  const { hello } = mine; hello.style.fontSize = ''; hello.innerHTML = `<span>${esc(name)}</span>`;
  const style = getComputedStyle(hello), room = hello.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight), { width } = hello.firstChild.getBoundingClientRect();
  if (width > room) hello.style.fontSize = `${Math.floor(parseFloat(style.fontSize) * room / width)}px`;
  briefDust(mine, esc(name), ms);
};
const wrapReveal = async (mine, twin) => {
  const { over, hello } = mine, way = wrapWay(mine, twin), dark = document.createElement('div'); dark.className = 'briefSand'; over.prepend(dark); hello.classList.add('mid');
  try {
    briefSay(mine, null); requestAnimationFrame(() => dark.classList.add('on')); soundMain(mine.sound, 0.12, 0.5); await briefWait(mine, 1300);
    briefDust(mine, 'One more thing', 2600); await briefWait(mine, 3500);
    briefDust(mine, 'You have a twin', 2600); await briefWait(mine, 3500);
    twinName(mine, twin.names[0], 3000); soundMain(mine.sound, 1, 0.5); buzz(8); await briefWait(mine, 3500);
  } finally { hello.classList.remove('mid'); hello.style.fontSize = ''; hello.innerHTML = ''; if (brief === mine) soundMain(mine.sound, 1, 0.5); setTimeout(() => dark.classList.remove('on'), 500); setTimeout(() => dark.remove(), 1300); }
  const ends = await way; if (ends) try { await wrapBetween(mine, ends); } catch (why) { if (brief !== mine || why === GONE) throw why; console.warn('brief', why); }
  await briefFriends(mine, twin);
};
// Where you train: the place most of your logged days were at, else the area you show your friends, else where you write most of your notes.
const wrapHome = async () => {
  const most = (spots) => { const all = []; for (const { spot, iso } of spots) { const near = all.find((one) => earthApart(one.spot, spot) < 0.5); if (near) near.days.add(iso); else all.push({ spot, days: new Set([iso]) }); } return all.sort((one, two) => two.days.size - one.days.size)[0]?.spot; };
  const lifts = most(spotsKept().filter((spot) => spot.logged && spotExact(spot)).map((spot) => ({ spot, iso: spot.iso }))), shown = view.social?.me?.place;
  if (!lifts && shown) return shown;
  const spot = lifts || (notesOn() ? most(notes.filter((note) => !note.locked && spotExact(note.spot)).map((note) => ({ spot: note.spot, iso: isoOf(note.at) }))) : null);
  return spot ? areaAt(spot) : null;
};
/* found while the words stand there; not there in ten seconds, it is left out */
const wrapWay = async (mine, { place, names }) => { [mine.twinFirst] = names[0].split(' '); if (!earthOn() || !place) return null; const home = await Promise.race([wrapHome().catch(() => null), new Promise((done) => setTimeout(() => done(null), 10000))]); return home && { from: place, to: home }; };
// The Earth close over your twin's area, then back until you both are on it, and the way comes to you: dots of the map's own clay, on the ground
// at every distance, from two parts of one town to two countries.
const wrapBetween = async (mine, { from, to }) => {
  const same = from.name === to.name, far = earthApart(from, to), room = () => (desktopQuery.matches ? 0.56 : 1), [high, low] = desktopQuery.matches ? [40, 90] : [70, 190]; /* clear of the words, beside them on a computer and over them on the phone */
  let wrong = null; briefList(mine, false);
  await briefThere(mine, 'in', () => {
    try {
      earthShow(earthMoment(todayIso(), 720), false, false, '', null, false);
      Object.assign(earth, { ways: [], places: [], lit: null }); if (ground) Object.assign(ground, { points: [], together: null }); /* only the two of you */
      earth.between = () => { const [w, h] = earth.space; earth.rest = earth.stage = [w * room() / 2, (high + h - low) / 2]; earth.tall = h - high - low; earth.wide = [0, w * room()]; }; earth.between(); earthLook(camAt(from.lat, from.lon, 12.6)); earth.box.classList.add('between'); /* the sun of the day steps aside */ wrapThread(mine, from, to, same);
    } catch (why) { wrong = why; } /* thrown in the dark it would never get light again */
  }, Promise.all([earthLoad(), worldLoad()])); if (wrong || !mine.thread) throw wrong || new Error('no Earth');
  briefSay(mine, `${mine.twinFirst} trains in ${from.name}`, DOORS.earth[1], 'Your twin'); await briefWait(mine, 3400);
  if (same) { briefSay(mine, 'So do you', DOORS.earth[1], from.name); await briefWait(mine, 3200); return; }
  mine.thread.go(); await briefWait(mine, 2600);
  briefSay(mine, `${far < 10 ? far.toFixed(1).replace('.', ',') : Math.round(far).toLocaleString('sv-SE')}\u00a0km from you, the same lifts`, DOORS.earth[1], `${from.name} to ${to.name}`); buzz(8); await briefWait(mine, 5200);
};
const THREAD_LONG = 2600;
const wrapThread = (mine, from, to, same) => {
  const { box } = earth, own = earth, canvas = document.createElement('canvas'), g = canvas.getContext('2d'), look = getComputedStyle(document.documentElement), [clay, light, room] = ['--clay', '--onRoom', '--room'].map((name) => look.getPropertyValue(name).trim()), [a, b] = [from, to].map(earthBall);
  const wide = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) || 1e-6, on = (t) => { const s = Math.sin(wide), one = Math.sin((1 - t) * wide) / s, two = Math.sin(t * wide) / s; return a.map((each, axis) => each * one + b[axis] * two); };
  canvas.className = 'twinWay'; canvas.setAttribute('aria-hidden', 'true'); box.querySelector('.earthNames').after(canvas); let began = 0, there = false;
  /* the camera backs away with your twin always in sight, gliding to its side as you come into view; the coarser squares it will need are fetched while it rests */
  const start = { ...earth.cam }, end = same ? start : camFit([from, to], 12.6, 0, earth.tall), camOf = (u) => { const cam = start.s + (end.s - start.s) * u, gone = Math.abs(end.s - start.s) < 0.01 ? u : (2 ** -cam - 2 ** -start.s) / (2 ** -end.s - 2 ** -start.s); return { lat: start.lat + (end.lat - start.lat) * gone, lon: start.lon + half(end.lon - start.lon) * gone, s: cam }; };
  const flat = (one) => Math.log2(earth.whole * 2 ** one.s * 2 * Math.PI * Math.cos(one.lat * EARTH_RAD) / 512), soon = [];
  if (!same) for (let level = Math.ceil(flat(end)); level < flat(start) - 1; level += 2) if (level >= SQUARE_FAR) {
    let u = 0; while (u < 1 && flat(camOf(u)) > level) u += 0.02;
    const middle = mapSpot(camOf(u)), n = 2 ** level, [w, h] = earth.space; for (let x = Math.floor(middle.x * n - w / 1024); x <= middle.x * n + w / 1024; x += 1) for (let y = Math.floor(middle.y * n - h / 1024); y <= middle.y * n + h / 1024; y += 1) if (x >= 0 && y >= 0 && x < n && y < n) soon.push([level, x, y]);
  }
  mine.thread = { go: () => { began = performance.now(); } };
  const name = (words, at, up) => { g.font = '600 15px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const side = g.measureText(words).width / 2 + 10, x = Math.max(side, Math.min(own.wide[1] - side, at.x)), y = at.y + (up ? -24 : 24); g.lineWidth = 4; g.strokeStyle = room; g.strokeText(words, x, y); g.fillStyle = light; g.fillText(words, x, y); };
  const spot = (at, seen) => { g.globalAlpha = seen; g.fillStyle = room; g.beginPath(); g.arc(at.x, at.y, 10, 0, 7); g.fill(); g.fillStyle = clay; g.beginPath(); g.arc(at.x, at.y, 7, 0, 7); g.fill(); };
  const draw = (now) => {
    if (earth !== own || !canvas.isConnected) return;
    if (brief !== mine) { canvas.remove(); box.classList.remove('between'); own.between = null; earthSize(); earthTrips(); groundPoints(); return; } /* stopped here: you stand on your own Earth again, with all of yours */
    requestAnimationFrame(draw);
    const [w, h] = own.space, sharp = Math.min(2, devicePixelRatio || 1); if (canvas.width !== Math.round(w * sharp) || canvas.height !== Math.round(h * sharp)) { canvas.width = Math.round(w * sharp); canvas.height = Math.round(h * sharp); }
    g.setTransform(sharp, 0, 0, sharp, 0, 0); g.clearRect(0, 0, w, h); g.globalAlpha = 1;
    const t = !began ? 0 : reducedMotion.matches ? 1 : Math.max(0, Math.min(1, (now - began) / THREAD_LONG)), way = t * t * (3 - 2 * t);
    if (!began) { if (ground?.space) squaresFetch(soon); } else if (!there && !same) { earthLook(camOf(way)); there = t === 1; }
    const p = earthPut(a), q = earthPut(b), dx = q.x - p.x, dy = q.y - p.y, long = Math.hypot(dx, dy);
    /* lifted a little to the side, as the ways of a week are */
    const at = (u) => { const one = earthPut(on(u)), bend = 0.24 * 2 * u * (1 - u); return { x: one.x + dy * bend * (dx < 0 ? -1 : 1), y: one.y - dx * bend * (dx < 0 ? -1 : 1), front: one.front }; };
    if (way && !same) {
      const steps = Math.max(24, Math.min(160, Math.round(long / 6)));
      g.fillStyle = clay; for (let i = 1; i < steps; i += 1) { const u = i / steps; if (u > way) break; const one = at(u); if (!one.front) continue; const near = t < 1 ? Math.max(0, 1 - (way - u) * 7) : Math.max(0, 1 - Math.abs(u - (now - began - THREAD_LONG) % 2400 / 2400) * 9); g.globalAlpha = 0.6 + 0.4 * near; g.beginPath(); g.arc(one.x, one.y, 1.5 + 1.7 * near, 0, 7); g.fill(); }
    }
    const come = same ? 1 : t < 1 ? Math.max(0, (way - 0.92) / 0.08) : 1;
    if (q.front && come && !same) spot(q, come); if (p.front) spot(p, 1);
    g.globalAlpha = 1; if (p.front) name(from.name, p, p.y <= q.y); if (q.front && come && !same) { g.globalAlpha = come; name(to.name, q, q.y < p.y); }
  };
  requestAnimationFrame(draw);
};
const wrapTrips = (year) => (earthOn() && !year.trial ? allTrips().list.filter((trip) => wrapIn(year, trip.from) && !notes.find((note) => note.id === trip.id)?.locked).sort((one, two) => (one.from < two.from ? -1 : 1)) : []);
const wrapNotes = (year) => (year.trial ? [] : briefKept().filter((note) => wrapIn(year, isoOf(note.at))));
const briefKept = () => { openNotes(); return notes.filter((note) => !note.locked && partOf(note.place) >= 0); }; /* a to-do that is done was still written */
// The song: the one you played most on the Music page, else one you wrote down this year.
const wrapSong = async (mine) => {
  if (mine.year.trial) return null;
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
/* The Earth turns while the year goes by on it: the days from the first to the last, the light with them (Marcus, 28 Dec: "when it begins,
   maybe, show the earth spinning"). At the end it is today, with the sun over you. */
const YEAR_TURNS = 3;
const wrapHello = async (mine) => {
  const { hello, year, over } = mine, root = document.documentElement; hello.classList.add('year');
  try {
    briefList(mine, false);
    if (earthOn() && !reducedMotion.matches) {
      const last = todayIso() < year.to ? todayIso() : year.to, days = daysBetween(year.from, last), long = 6600; root.classList.add('yearTurns');
      await briefThere(mine, 'in', () => { over.dataset.at = 'map'; earthShow(earthMoment(year.from, 780), false, false, '', null, false); }, earthLoad());
      const sky = earth, from = performance.now(), turn = (now) => {
        if (brief !== mine || earth !== sky || !sky) return;
        const t = Math.min(1, Math.max(0, now - from) / long), k = 1 - (1 - t) ** 2.2, noon = 780 + 1440 * YEAR_TURNS * k;
        earthMove(earthMoment(addDays(year.from, Math.round(days * k)), 0) + (noon % 1440) * 60000);
        if (t < 1) requestAnimationFrame(turn);
      };
      requestAnimationFrame(turn);
    } else { await briefMind(mine); body3d.brainNotes?.([], [], null, true); body3d.throwSpin?.(0.018); }
    briefDust(mine, year.name, 5300); await briefWait(mine, 1300); briefSay(mine, 'This was your year', TIME_ICON, 'Exodia Wrapped'); await briefWait(mine, 4900);
  } finally { hello.classList.remove('year'); hello.innerHTML = ''; root.classList.remove('yearTurns'); }
};
const wrapMetres = (metres) => `${metres.toFixed(1).replace('.', ',')}\u00a0m`;
const wrapPlates = async (mine, many) => {
  const { said } = mine, tall = Math.max(1.2, Math.min(2.3, (state.body?.cm || 178) / 100)), desk = desktopQuery.matches, bar = said.getBoundingClientRect();
  let count = 0; const words = () => `${count} ${count === 1 ? 'plate' : 'plates'}`;
  briefSay(mine, words(), TIME_ICON, '20 kg for each day you trained'); const you = mine.you = await plateYou(wrapFigure()); if (brief !== mine) throw GONE;
  const pile = platesOn(mine, { many, tall, you, room: () => (desk ? { left: 0, wide: innerWidth * 0.58, top: innerHeight * 0.05, high: innerHeight * 0.82 } : { left: 0, wide: innerWidth, top: 56, high: bar.top - 56 - 28 }), landed: (now) => { count = now; const line = said.querySelector('.briefLine'); if (line && /plate/.test(line.textContent)) { line.classList.add('num'); line.textContent = words(); } if (now < 8 || now % 8 === 0) buzz(4); } });
  said.setAttribute('aria-live', 'off');
  try {
    await Promise.race([pile.done, briefWait(mine, pile.long + 9000)]); if (brief !== mine) throw GONE; await briefWait(mine, 60);
    const times = pile.top / tall; briefSay(mine, pile.top > HOUSE.ridge + 0.3 ? 'Taller than a house' : pile.top > HOUSE.ridge - 0.3 ? 'As tall as a house' : times >= 1.2 ? `${times.toFixed(1).replace('.', ',')} times as tall as you` : `${words()} high`, TIME_ICON, `${words()}, ${wrapMetres(pile.top)}`); await briefWait(mine, 4200);
  } finally { said.setAttribute('aria-live', 'polite'); pile.off(); }
};
// How long you trained in the year, session by session, one number and never "about" (Marcus, 29 Dec: "Extrapolate and really find out … So
// don't say about. It diminishes the feeling"): the time your gym or phone has for that day, the minutes of a day with only cardio, and your
// own average time (the calendar's) for a day that has none. Accessories and cardio on a gym day are inside the time at the gym.
const wrapHours = (year) => {
  const { average } = visitAverage(), days = wrapDays(year); if (!average) return { hours: 0 };
  const minutes = days.reduce((sum, iso) => { const session = sessionFor(iso), cardio = Number(session?.cardio) || 0; return sum + (visitOf(iso)?.minutes || (cardio && !session.exercises.length && !visitOf(iso) ? cardio : Math.max(average, cardio))); }, 0), each = Math.round(minutes / days.length);
  return { hours: Math.round(minutes / 60), minutes, count: days.length, each: `${Math.floor(each / 60) ? `${Math.floor(each / 60)}h ` : ''}${each % 60}m` };
};
// The whole year under the timeline: your body grows and the days and tonnes count up with it.
const wrapFigure = () => (!view.body3dOpen && bodyBeside && document.querySelector('[data-beside]') ? bodyBeside : body3d);
// The song's two drops, to the tenth, measured in the song itself: it is quiet for forty seconds before the second one as before the first. It
// begins five seconds earlier than it did, and softly (Marcus, 29 Dec: "it starts too hard … a little bit build up, like maybe start 5 seconds
// or something earlier … you know where the drop is, so make it hit at some levels"): the first drop falls when your body has grown into this
// year's levels, the second on the first level that went up near the end.
const WRAP_DROPS = [40.4, 160.1];
const WRAP_LONG = 9000, WRAP_BEFORE = 25, WRAP_MOST = 23000; /* seconds from the tap until it has grown; longer when a scene before it was skipped */
/* The song comes back in the quiet before its second drop, `lead` ms before it. It is only ever moved while nobody hears it: it rests first */
const songAgain = async (mine, lead) => {
  const { sound } = mine, { audio, synth } = sound || {}, usable = () => audio && !synth && !audio.error && audio.duration > WRAP_DROPS[1] + 30; if (!usable()) { if (sound) soundOn(sound); return; }
  if (!audio.paused) { soundRest(sound, 0.2); await briefWait(mine, 1150); }
  if (usable() && audio.paused) audio.currentTime = WRAP_DROPS[1] - lead / 1000;
  soundOn(sound, 1.3);
};
/* wait until so many ms before the second drop, when that is near */
const dropNear = async (mine, before) => { const { audio, synth, main } = mine.sound || {}, wait = audio && !synth && !audio.paused && main ? (WRAP_DROPS[1] - audio.currentTime) * 1000 - before : 0; if (wait > 0 && wait < 5000) await briefWait(mine, wait); };
const wrapBody = async (mine) => {
  const { year } = mine, days = wrapDays(year), end = days.at(-1), kg = days.map((iso) => liftedBetween(iso, iso)), count = { days: 0, kg: 0 };
  briefList(mine, false);
  await briefThere(mine, 'out', () => { if (!['home', 'trends'].includes(view.route)) briefPage('#/'); if (view.muscleMode !== 'strength') view.muscleMode = 'strength'; timeOpen(days[0]); });
  const figure = wrapFigure, month = (iso) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { month: 'long' }), total = () => `${wrapTimes(count.days, 'day')}, ${tonnes(count.kg).replace(' ', '\u00a0')}`;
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
  try { tick(); await briefDays(mine, end, soundTill(mine.sound, WRAP_LONG, WRAP_MOST, WRAP_DROPS[0])); } finally { counting = false; said.setAttribute('aria-live', 'polite'); }
  count.days = days.length; count.kg = liftedBetween(year.from, year.to);
  figure().shineAll(2.6, 1800); figure().faceMuscle('chest'); buzz(8); /* you stand facing us for the pile that comes */
  mine.total = total(); briefSay(mine, mine.total, TIME_ICON, `All of ${year.name}`); await briefWait(mine, 3400);
  await wrapPlates(mine, days.length);
  await wrapWeighs(mine, count.kg);
  const { hours, count: sessions, each } = wrapHours(year);
  if (hours) { briefSay(mine, `${wrapTimes(hours, 'hour')} of training`, TIME_ICON, `${wrapTimes(sessions, 'session')}, ${each} on average`); await briefWait(mine, 3600); }
};
// The high points, last and growing (Marcus, 28 Dec: "the chest going to advance, and then you went back and showing it being purple … it's not
// a build-up"): the PRs up to the biggest, the levels up to the highest, then Exodia. Nothing goes back in time from here.
// The real hit (Marcus, 28 Dec: "why don't you use the Exodia animation … show that calendar and the boom, the Exodia emoji becoming blue and the
// whole bars filled when it mentions that"): your calendar comes up under the timeline, the hand opens as it does on Home, then the count.
const wrapExodia = async (mine, hits) => {
  const says = () => briefSay(mine, `You hit Exodia ${wrapTimes(hits, 'time')}`, TIME_ICON, 'Exodia'), wide = !timeWide(), told = {};
  try {
    briefSay(mine, null); if (wide) timeWider(); await briefWait(mine, 1500);
    if (!reducedMotion.matches) {
      let over = null; const done = new Promise((end) => { over = end; });
      Object.assign(told, { gone: () => brief !== mine, done: over, blue: () => { if (brief !== mine) return; if (wide && time) { const grab = timeGrab(); timeRoll().scrollTop = 0; grab.set(grab.usual, false); time.says.here.style.minHeight = ''; } says(); /* closed at once behind the hand: the words never lie over the days */ wrapFigure().shineAll(2.6, 2600); buzz(12); } });
      playFist(told); await Promise.race([done, briefWait(mine, FIST_TIMES.done + 1500)]);
    } else says();
    await briefWait(mine, 3200);
  } finally { told.stop?.(); if (wide && time && timeWide()) timeWider(); }
};
const wrapHigh = async (mine) => {
  const { year } = mine, end = wrapDays(year).at(-1), figure = wrapFigure;
  briefList(mine, false);
  try {
  if (!time || placeNow() !== 'log') await briefThere(mine, 'out', () => { if (!['home', 'trends'].includes(view.route)) briefPage('#/'); if (view.muscleMode !== 'strength') view.muscleMode = 'strength'; timeOpen(end); });
  briefDays(mine, end, 900).catch(() => {}); await briefWait(mine, 60);
  const prs = await mine.prs, ups = wrapLevels(year), hits = new Set((exodiaHistory().days || []).filter((iso) => wrapIn(year, iso))).size;
  /* what the drop falls on, and how long until then: the light that runs over the first level up, else the blue hand, else your best PR */
  const each = 3400, before = prs?.count ? prs.list.length * each : 0, falls = ups.length ? 2360 : hits ? 5620 : -(each - 300);
  await songAgain(mine, Math.max(1500, before + falls + 500));
  if (prs?.count) for (const [at, { name, date, set, before, max, more }] of [...prs.list].reverse().entries()) {
    const [muscle] = musclesFor(name)[1]; pickMuscle(muscle); figure().faceMuscle(muscle);
    briefSay(mine, `${name} ${briefSet(name, set)}${more >= 1 ? `, e1RM from ${Math.round(before)} to ${Math.round(max)}\u00a0kg` : ''}`, TIME_ICON, at ? `PR, ${dayMonth(date)}` : `${wrapTimes(prs.count, 'PR')}, this one ${dayMonth(date)}`); await briefWait(mine, 3400);
  }
  if (view.musclePick) pickMuscle(null);
  for (const [at, { key, title, was, tier, level }] of ups.slice(0, 2).reverse().entries()) {
    if (!at) await dropNear(mine, 2360);
    briefSay(mine, `${title}: from ${was} to ${tier[1]}`, TIME_ICON, at ? 'Level up' : `${wrapTimes(ups.length, 'muscle')} went up a level`);
    buzz(8); await Promise.race([figure().levelUp(0, key, TIER_COLOURS[tier[2]], level, levelFinish(level)), briefWait(mine, 4600)]); if (brief !== mine) throw GONE;
    await briefWait(mine, 1500);
  }
  if (hits) await wrapExodia(mine, hits);
  } finally { if (brief === mine && mine.sound?.audio?.paused) soundOn(mine.sound); } /* skipped before it came back */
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
    off(slow = 0.4) { out.gain.setTargetAtTime(0.0001, ac.currentTime, slow); setTimeout(() => { for (const one of going) try { one.stop(); } catch { /* it had ended */ } out.disconnect(); press.disconnect(); }, slow * 6000); }
  };
};
// The day it changed: you stand on it in the timeline, then it launches. The PRs come as their days go by, closer and closer.
const CLIMB_LONG = 11000;
const wrapLocked = async (mine, turn) => {
  const { all = [], names = new Set() } = (await mine.prs) || {}, prs = all.filter(({ date }) => date >= turn.iso && date <= turn.to), figure = wrapFigure, rate = (days) => String(Math.round(days * 10) / 10).replace('.', ',');
  const launch = launchOn(mine.sound), { said } = mine; /* silent when the sound is off: that is one volume for everything */
  if (brief !== mine) throw GONE;
  briefList(mine, false); soundRest(mine.sound);
  let coming = false;
  try {
    if (!time || placeNow() !== 'log') await briefThere(mine, 'out', () => { if (!['home', 'trends'].includes(view.route)) briefPage('#/'); if (view.muscleMode !== 'strength') view.muscleMode = 'strength'; timeOpen(turn.from); });
    if (view.musclePick) pickMuscle(null);
    briefSay(mine, null); launch?.tense(9.6); await briefDays(mine, turn.from, 900); await briefDays(mine, turn.iso, 1900);
    briefSay(mine, 'On this day, something happened', TIME_ICON, `${new Date(`${turn.iso}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}`); body3d.throwSpin?.(0.012); await briefWait(mine, 3900);
    briefSay(mine, 'You locked in', TIME_ICON, dayMonth(turn.iso)); buzz(8); await briefWait(mine, 2700);
    launch?.climb(CLIMB_LONG / 1000); body3d.throwSpin?.(0.03);
    let at = 0, shown = -1, since = 0; coming = true; said.setAttribute('aria-live', 'off');
    const tick = (now) => {
      if (!coming || brief !== mine) return;
      while (at < prs.length && prs[at].date <= view.time) at += 1;
      if (at && shown !== at && now - since > 700) {
        const { name, set } = prs.slice(0, at).findLast((one) => names.has(one.name)) || {}, line = said.querySelector('.briefLine'), what = said.querySelector('.briefWhat span:last-child');
        if (line && name) { shown = at; since = now; line.textContent = `${name} ${briefSet(name, set)}`; what.textContent = `${wrapTimes(at, 'PR')} since that day`; buzz(4); if (!reducedMotion.matches) line.animate([{ opacity: 0.2, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' }); }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    await briefDays(mine, turn.to, CLIMB_LONG);
    coming = false;
    launch?.hit(); figure().shineAll(2.6, 1800); buzz(12);
    briefSay(mine, `From ${rate(turn.was)} to ${rate(turn.now)} days a week`, TIME_ICON, turn.weeks ? `${turn.weeks} weeks before and after` : 'Before and after that day'); await briefWait(mine, 4600);
  } finally { coming = false; said.setAttribute('aria-live', 'polite'); launch?.off(); } /* the song comes back in wrapHigh, before its drop */
};
/* only with a song of yours; it was fetched while your body grew */
const wrapMusic = async (mine) => { const song = await Promise.race([mine.song, new Promise((done) => { setTimeout(done, 3000); })]); if (brief !== mine) throw GONE; if (song || mine.noNotes) await briefSand(mine); }; /* without one of their own the sand moves to the song that plays */
const wrapEarth = async (mine, trips) => {
  const far = Math.round(trips.flatMap((trip) => trip.legs).reduce((sum, leg) => sum + earthApart(leg.a, leg.b), 0));
  briefList(mine, false);
  await briefThere(mine, 'in', () => { earthShow(earthMoment(trips[0].from, 720), false, true, '', null, false); }, earthLoad());
  briefSay(mine, `${wrapTimes(trips.length, 'trip')}${far ? `, ${far.toLocaleString('sv-SE')}\u00a0km in the air` : ''}`, DOORS.earth[1], 'Map'); await briefWait(mine, 3400);
  for (const trip of [...trips].sort((one, two) => two.legs.length - one.legs.length).slice(0, 2)) {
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
// Into the brain, looking for something (Marcus, 28 Dec: "have it go inside the brain to look for something and look for a connection, and then
// it shoots off to the next thing"): past a few of your notes, along a link when there is one, to the note your trip was read out of; the
// Earth opens there. Once in the whole Wrap, and only with a trip to find.
const wrapInside = async (mine, list, trips) => {
  const [goal] = [...trips].sort((one, two) => two.legs.length - one.legs.length).map(({ id }) => list.find((note) => note.id === id)).filter(Boolean); if (!goal) return;
  const tied = briefTied(goal).find((note) => list.includes(note)), past = [...new Map(list.filter((note) => note !== goal && note !== tied && partOf(note.place) !== partOf(goal.place)).map((note) => [partOf(note.place), note])).values()].slice(0, tied ? 1 : 2);
  briefList(mine, false); await briefMind(mine);
  briefSay(mine, null); insideOpen(true);
  for (let at = 0; at < 60 && !(inside?.frame && !veilBusy); at++) await briefWait(mine, 100);
  if (!inside) return;
  insideHintOff(true); briefSay(mine, 'Looking for something', INSIDE_ICON, 'Inside your mind'); await briefWait(mine, 900);
  for (const note of [...past, tied].filter(Boolean)) { if (inside) { brainGo({ sel: partOf(note.place), note: note.id }); insideFly(partOf(note.place), note.id); } await briefWait(mine, 1700); }
  if (inside) { if (tied) brainTo(goal, tied.id); else { brainGo({ sel: partOf(goal.place), note: goal.id }); insideFly(partOf(goal.place), goal.id); } }
  await briefWait(mine, 1500); briefSay(mine, tripName(trips.find(({ id }) => id === goal.id)), partIcon(goal), 'Found it'); if (inside) parisNow(partOf(goal.place)); buzz(8); await briefWait(mine, 1900);
};
// Nothing written yet: the brain is lit by the training itself. A spark for each day, in the part its work belongs to here, a line between the days
// with the same friend, and the best lift the brightest.
const SPARK_AT = { push: 'work', pull: 'ideas', legs: 'finds', arms: 'thoughts', move: 'training' };
const wrapSparks = async (mine) => {
  const { year } = mine, days = wrapDays(year), first = new Map(state.sessions.filter(({ date }) => wrapIn(year, date)).map((session) => [session.date, session.exercises.map(({ name }) => libraryEntry(name)?.piece).find(Boolean)])), withWho = new Map();
  const past = (view.social?.past || []).filter(({ date }) => wrapIn(year, date)), pairs = [];
  for (const { date } of [...past].sort((one, two) => (one.date < two.date ? -1 : 1))) for (const name of trainedWith(date)) { const was = withWho.get(name); if (was && was !== date) pairs.push([`spark|${was}`, `spark|${date}`]); withWho.set(name, date); }
  const beads = days.map((iso) => ({ id: `spark|${iso}`, section: partOf(SPARK_AT[first.get(iso)] || 'training') }));
  briefList(mine, false); await briefMind(mine); body3d.brainFull?.(BRAIN_PARTS.map(() => true)); body3d.brainNotes?.([], [], null, true); body3d.throwSpin?.(0.018);
  try {
    briefSay(mine, 'Every time you trained, something lit up in here', DOORS.brain[1], 'Your brain'); await briefWait(mine, 1200);
    const steps = Math.min(beads.length, 26); for (let at = 1; at <= steps; at += 1) { const upTo = Math.round(beads.length * at / steps); body3d.brainNotes?.(beads.slice(0, upTo), pairs, beads[upTo - 1].id, true); buzz(4); await briefWait(mine, Math.max(130, 4200 / steps)); }
    body3d.brainNotes?.(beads, pairs, null, false); await briefWait(mine, 900);
    if (pairs.length) { briefSay(mine, `The lines are the days with ${[...withWho.keys()].slice(0, 2).map((name) => name.split(' ')[0]).join(' and ')}`, SQUAD_ICON, 'Friends'); await briefWait(mine, 3600); }
    const best = (await mine.prs)?.list[0]; parisNow(partOf('training')); buzz(8);
    if (best) briefSay(mine, `The brightest one: ${best.name} ${briefSet(best.name, best.set)}`, DOORS.brain[1], dayMonth(best.date)); await briefWait(mine, 4400);
  } finally { beadsNow(); }
};
// Someone who has barely started: the day it began and the first thing lifted, then what it grows into.
const wrapFirst = async (mine) => {
  const { year } = mine, days = wrapDays(year), session = state.sessions.find(({ date, exercises }) => wrapIn(year, date) && exercises.length), [lift] = wrapBig((session?.exercises || []).filter(({ sets }) => validSets({ sets }).length), ({ name, sets }) => liftedMax(name, validSets({ sets })[0])), set = lift && validSets(lift)[0];
  briefList(mine, false);
  await briefThere(mine, 'out', () => { if (!['home', 'trends'].includes(view.route)) briefPage('#/'); if (view.muscleMode !== 'strength') view.muscleMode = 'strength'; timeOpen(days[0]); });
  briefSay(mine, 'It started here', TIME_ICON, new Date(`${days[0]}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })); body3d.throwSpin?.(0.02); await briefWait(mine, 3600);
  if (set) { const [muscle] = musclesFor(lift.name)?.[1] || []; if (muscle) { pickMuscle(muscle); wrapFigure().faceMuscle(muscle); } briefSay(mine, `${lift.name} ${briefSet(lift.name, set)}`, TIME_ICON, 'The first thing you lifted here'); await briefWait(mine, 3800); if (view.musclePick) pickMuscle(null); }
  if (days.length > 1) await briefDays(mine, days.at(-1), soundTill(mine.sound, 4200, 9500, WRAP_DROPS[0]));
  wrapFigure().shineAll(2.6, 1800); buzz(8); briefSay(mine, 'Everything grows from here', TIME_ICON, 'You'); await briefWait(mine, 4000);
};
const wrapLast = async (mine) => {
  const { hello, year } = mine;
  briefList(mine, false); await briefMind(mine);
  try { briefDust(mine, `See you in ${Number(year.name) + 1}`, 5000); shareLast(mine); if (!reducedMotion.matches) parisNow(-1); await briefWait(mine, 1300); const prs = await mine.prs; briefSay(mine, wrapDays(year).length < WRAP_FEW ? 'This was only the beginning' : [mine.total || wrapTimes(wrapDays(year).length, 'day'), prs?.count && wrapTimes(prs.count, 'PR')].filter(Boolean).join(', '), TIME_ICON, wrapName(year)); await briefWait(mine, 5000); } finally { hello.innerHTML = ''; }
};
const wrapScenes = (mine) => {
  const { year } = mine, body = doorsOn() && body3dOn() && state.body?.kg && state.body?.sex && wrapDays(year).length > 1, together = wrapTogether(year), trips = wrapTrips(year), written = wrapNotes(year);
  mine.prs = wrapPrs(mine); /* the day it changed and your twin are worked out when their turn comes: the tap itself stays quick */
  if (wrapDays(year).length < WRAP_FEW) return [() => wrapHello(mine), body && (() => wrapFirst(mine)), () => wrapSparks(mine), () => wrapLast(mine)].filter(Boolean);
  if (!written.length) mine.noNotes = true;
  return [() => wrapHello(mine), body && (() => wrapBody(mine)), together && (() => briefFriends(mine, together)), () => wrapMusic(mine), mine.noNotes && (() => wrapSparks(mine)), written.length > 1 && (() => wrapMind(mine, written)), trips.length && written.length > 2 && (() => wrapInside(mine, written, trips)), trips.length && (() => wrapEarth(mine, trips)), view.isAdmin && !year.trial && (() => wrapBuilt(mine)), () => { const twin = wrapTwin(year); return twin && wrapReveal(mine, twin); }, body && (() => { const turn = wrapTurn(year); return turn && wrapLocked(mine, turn); }), body && (() => wrapHigh(mine)), () => { const friends = wrapOthers(year); return friends.length && wrapFriends(mine, friends); }, () => wrapLast(mine)].filter(Boolean);
};

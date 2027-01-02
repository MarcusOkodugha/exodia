'use strict';
// The brief (Marcus, 26 Dec: "one thing called brief ... it's more about doing super cool stuff where we want to show every impressive
// thing we have", "I don't know exactly what I'll get, but I will learn stuff and start on a good day"). One icon in Mind, named after the
// time of day. It drives Exodia itself through your own things: what to do and what that is tied to, a song with the sand moving to it,
// your body growing under the timeline, what you improved and what you haven't done for long, who you trained with, a flight, the sun.
//
// Nothing here is drawn a second time: every scene opens the real page, the real timeline, the real Earth, so what you see is what you
// can use. Its own are only the order, the words where the box stands, and the sound. Never give it a page or a list of its own (that
// was the first morning brief, v810). A tap stops it and you stand where you are; a swipe left goes to the next scene. The Wrapped has the taps of a story, and pauses: 53-chapters.js.
// It asks no AI and only a song's name leaves the phone (/api/song). A locked note is never in it, also when you have unlocked yours.
let brief = null; /* { over, sound, skip, timer, said, list, sand } while it plays */
const ICON_GO = '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M8 5.500v13l10.500-6.500z"/></svg>';
const BRIEF_KEY = () => `exodia.brief.${syncState?.profile || 'new'}`;
const BRIEF_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M10 8.300v7.400l5.900-3.700z" fill="currentColor"/></svg>';
const briefOn = () => brainOn() && notesOn();
const briefTime = (hour = new Date().getHours()) => (hour < 5 || hour >= 18 ? 'evening' : hour < 12 ? 'morning' : 'afternoon'); /* the same hours as the greeting on Home */
const briefName = () => ({ morning: 'Morning brief', afternoon: 'Afternoon brief', evening: 'Evening brief' })[briefTime()];
const briefTool = () => (briefOn() ? `<button class="iconBtn b3dTool briefTool" data-brief="play" aria-label="${briefName()}">${BRIEF_ICON}</button>` : '');
// On Home it waits for you under the greeting (Marcus, 28 Dec: "it feels like it's ready, waiting for me", "in a minimal way with maybe the
// orange"; the button that stood beside the date until v866 "looks out of place"). Orange until you have had this one, then grey; the line
// keeps its place either way. The icon in Mind stays. Had, it only says its name (Marcus, 29 Dec: "don't need to say again … just say … evening brief").
// Since 30 Dec it is a row in the menu, plain, under Mind (since 1 Jan under Trends: "Have trends before the brief"), for now (Marcus: "put it in the sidebar for now … so we don't have this your afternoon
// brief is ready"): only the Wrapped waits on Home. When it comes back there, its line is in v1124.
const briefMenu = () => (briefOn() ? `<a class="navItem" href="#/" data-brief="play">${BRIEF_ICON.replace('width="18" height="18"', 'width="22" height="22"')}${briefName()}</a>` : '');
const briefPart = () => `brief|${briefTime()}`;
const briefPartDay = () => (new Date().getHours() < 5 ? addDays(todayIso(), -1) : todayIso()); /* past midnight it is still last evening's */
const briefWaits = () => briefSeen()[briefPart()] !== briefPartDay();
const briefInvite = () => {
  if (!briefOn() || asFriend || view.preview) return '';
  const line = wrapInvite(); /* 46-wrap.js */
  return line && `<div class="briefInvites">${line}</div>`;
};

/* ---------- what you get ---------- */
// What it showed you last rests, so tomorrow's is another one.
const briefSeen = () => { try { return JSON.parse(localStorage.getItem(BRIEF_KEY()) || '{}'); } catch { return {}; } };
const briefSaw = (key, day = todayIso()) => { const seen = briefSeen(), today = todayIso(); seen[key] = day; for (const one of Object.keys(seen)) if (daysBetween(seen[one], today) > 60) delete seen[one]; try { localStorage.setItem(BRIEF_KEY(), JSON.stringify(seen)); } catch { /* it may come once more */ } };
const briefPick = (list, keyOf) => { /* by chance among the ones you haven't seen for the longest time */
  if (!list.length) return null;
  const seen = briefSeen(), since = (one) => { const day = seen[keyOf(one)]; return day ? daysBetween(day, todayIso()) : 99; }, most = Math.max(...list.map(since)), rested = list.filter((one) => since(one) === most), one = rested[Math.floor(Math.random() * rested.length)];
  briefSaw(keyOf(one)); return one;
};
const briefNotes = () => { openNotes(); return notes.filter((note) => !note.locked && !note.done && partOf(note.place) >= 0); };
// Dated today by the hour, then what should have been done, then the to-dos without a day, newest first.
const briefTodo = () => {
  const today = todayIso(), open = briefNotes(), until = (note) => isoOf(note.until || note.due), timed = (note) => Boolean(note.timed && isoOf(note.due) === today);
  const now = open.filter((note) => note.due && isoOf(note.due) <= today && until(note) >= today).sort((one, two) => Number(timed(two)) - Number(timed(one)) || one.due - two.due);
  const late = open.filter((note) => note.place === 'todo' && note.due && until(note) < today).sort((one, two) => two.due - one.due);
  const free = open.filter((note) => note.place === 'todo' && !note.due && !note.under).sort((one, two) => two.at - one.at);
  return { now, late, free, all: [...now, ...late, ...free] };
};
// A lift you did better than ever in the last weeks: a real PR, as everywhere else (prKind).
const briefBest = () => {
  const today = todayIso(), found = new Map();
  for (const session of sortedSessions()) {
    if (session.date > today) continue;
    if (daysBetween(session.date, today) > 35) break;
    for (const { name } of session.exercises) if (!found.has(name) && musclesFor(name)?.[1]?.length) { const set = briefPr(name, session.date); if (set) found.set(name, { name, date: session.date, set }); }
  }
  return briefPick([...found.values()], ({ name }) => `best|${name}`);
};
const briefPr = (name, date) => bestPr(name, date, validSets(sessionFor(date).exercises.find((one) => one.name === name)))?.set || null;
// Your last training, of today or the two days before (Marcus, 28 Dec: "yesterday you hit push and pull with these people … You hit the PR
// of this", and the animation of the muscle that went up a level): who was there, what went up, which PRs. Told once, not again in the
// evening unless you logged more; asked for again in the same part of the day it comes again.
const briefNews = (mine) => {
  const today = todayIso(), session = sortedSessions().find((one) => one.date <= today && one.exercises.some((exercise) => validSets(exercise).length));
  if (!session || daysBetween(session.date, today) > 2) return null;
  const { date } = session, key = `day|${date}|${sessionSets(session)}|`, seen = Object.keys(briefSeen()).filter((one) => one.startsWith(key));
  if (seen.length && !(seen.includes(key + mine.time) && briefSeen()[key + mine.time] === today)) return null;
  const names = trainedWith(date), handles = names.map((name) => friendsList().find((friend) => friend.name === name)?.handle).filter(Boolean);
  const prs = session.exercises.filter(({ name }) => musclesFor(name)?.[1]?.length).map(({ name, sets }) => ({ name, date, ...(bestPr(name, date, validSets({ sets })) || {}) })).filter(({ set }) => set).sort((one, two) => (two.kind === 'max') - (one.kind === 'max') || Number(two.set.kg) - Number(one.set.kg));
  return { date, key: key + mine.time, kind: briefKind(session), names, handles, prs, ups: briefUps(session, prs) };
};
const briefKind = (session) => { const kind = dayKind(session), day = / day$/i.test(kind); return !kind ? 'trained' : session.label ? `did ${kind}` : `hit ${(day ? kind.slice(0, -4) : kind).toLowerCase().replace(/ \+ (?=.* \+ )/g, ', ').replace(' + ', ' and ')}`; };
/* the muscles that day took to a higher level, with the lift that did it; the levels are the timeline's */
const briefUps = (session, prs) => {
  const days = growDays(), before = days[days.indexOf(session.date) - 1];
  if (!before || !state.body?.kg || !state.body?.sex) return [];
  const [was, now] = [growLevels(before), growLevels(session.date)], rank = (level) => TIER_RANK[tierOf(level || 0)?.[2]] || 0;
  return MUSCLES.filter(([key]) => rank(was[key]) > 0 && rank(now[key]) > rank(was[key])).map(([key, title]) => {
    const did = [...prs, ...topSets(session)].find(({ name }) => prMuscles(name).includes(key));
    return did && { key, title, level: now[key], did };
  }).filter(Boolean).sort((one, two) => two.level - one.level).slice(0, 3);
};
const briefPrSays = ({ name, date, set, kind }) => (kind !== 'max' && highestYet(name, date, set) && Number(set.reps) > 1 ? `, your highest e1RM: ${Math.round(liftedMax(name, set))}\u00a0kg` : briefMore({ name, date, set }) ? `, up ${String(briefMore({ name, date, set })).replace('.', ',')}\u00a0kg` : ', more than ever');
const briefSet = (name, set) => setWords(name, set).replace(/ /g, '\u00a0');
// A decision and the way it took through the tree (Marcus, 28 Dec: "show those steps. That's a cool mechanic we have"). One you had in the
// last days rests, unless it moved on since.
const briefDecision = (evening) => {
  const today = todayIso(), seen = briefSeen(), list = briefNotes().filter((note) => decidesOn(note) && !(evening && ['todo', 'work'].includes(note.place))).flatMap((note) => decisionsOf(note).map((line) => ({ note, line, key: `decide|${line.at}|${line.trail?.length || 0}|${line.step}` })));
  const fresh = list.filter(({ note, line, key }) => { const ago = seen[key] ? daysBetween(seen[key], today) : 99; return (ago === 0 || ago > 6) && briefSteps(note, line).length; }), done = fresh.filter(({ line }) => !line.step);
  return briefPick(done.length ? done : fresh, ({ key }) => key);
};
/* the questions the decision goes through: its own, once those are there (40-decide), else the tree's */
const briefTree = (note, line) => (typeof stepsOf === 'function' ? stepsOf(note, line) : treeSteps(note));
/* what was asked and what was answered, in order; an answer changed later counts once, as it stands */
const briefSteps = (note, line) => {
  const steps = briefTree(note, line), said = line.own ? ownSaid(line) : (line.trail || []).filter(([at]) => at > 100);
  return said.filter(([at], index) => said.findLastIndex(([one]) => one === at) === index).map(([at, words]) => ({ at, words, asks: steps.find((step) => step.at === at)?.text })).filter(({ asks, words }) => asks && /[\p{L}\p{N}]/u.test(words)); /* a bare "?" was no answer */
};
const briefMore = ({ name, date, set }) => { /* how much more than you had ever lifted for that many reps */
  const before = priorSets(name, date).filter((other) => other.reps >= Number(set.reps)).map((other) => other.kg), more = before.length ? Number(set.kg) - Math.max(...before) : 0;
  return more > 0 ? Math.round(more * 100) / 100 : 0;
};
// A lift you used to do and haven't for a month or more, or one that has stood still.
const briefOld = () => {
  const today = todayIso(), lifts = new Map();
  for (const session of state.sessions) for (const { name } of session.exercises) { const one = lifts.get(name) || { name, times: 0, last: '' }; one.times += 1; if (session.date > one.last) one.last = session.date; lifts.set(name, one); }
  const known = [...lifts.values()].filter(({ name, times }) => times >= 4 && musclesFor(name)?.[1]?.length);
  const rested = known.filter(({ last }) => { const ago = daysBetween(last, today); return ago >= 28 && ago <= 420; }).map((one) => ({ ...one, kind: 'rest' }));
  const same = known.filter(({ last, times }) => times >= 8 && daysBetween(last, today) <= 14).map((one) => ({ ...one, kind: 'same', since: briefLastPr(one.name) })).filter(({ since }) => since && daysBetween(since, today) >= 60);
  return briefPick([...rested, ...same], ({ name }) => `old|${name}`);
};
const briefLastPr = (name) => sortedSessions().find((session) => session.exercises.some((one) => one.name === name) && briefPr(name, session.date))?.date || '';
// Who you trained with the last two weeks, else who you are going to train with.
const briefWith = () => {
  if (!featureOn('friends') || !body3dOn()) return null;
  const today = todayIso(), handles = (names) => names.map((name) => friendsList().find((friend) => friend.name === name)?.handle).filter(Boolean);
  const past = (view.social?.past || []).filter(({ date }) => date < today && daysBetween(date, today) <= 14).sort((one, two) => (one.date < two.date ? 1 : -1)).find(({ date }) => handles(trainedWith(date)).length);
  if (past) return { date: past.date, names: trainedWith(past.date), handles: handles(trainedWith(past.date)) };
  const next = nextPlan(), going = next && next.members?.filter((member) => !member.me && friendByHandle(member.handle));
  return going?.length ? { date: next.date, next: true, names: going.map(({ name }) => name), handles: going.map(({ handle }) => handle) } : null;
};
const briefTrip = () => {
  if (!earthOn()) return null;
  const today = todayIso(), { list } = allTrips(), flown = list.filter((trip) => trip.legs.length && !notes.find((note) => note.id === trip.id)?.locked);
  const soon = flown.filter((trip) => trip.from >= today && daysBetween(today, trip.from) <= 60).sort((one, two) => (one.from < two.from ? -1 : 1))[0];
  return soon || briefPick(flown, ({ id }) => `trip|${id}`);
};
// The note to look at inside the brain, and where the line from it goes.
const briefTied = (note) => { const ids = new Set(briefNotes().map(({ id }) => id)); return noteLinks(note).filter(({ id }) => ids.has(id)); };
const briefThought = (evening, skip) => {
  const list = briefNotes().filter((note) => note.id !== skip && !note.under && (evening ? !['todo', 'work'].includes(note.place) : note.place !== 'todo') && note.text.length > 8 && !SONG_SAID.test(note.text)), tied = list.filter((note) => briefTied(note).some((one) => !evening || !['todo', 'work'].includes(one.place)));
  return briefPick(tied.length ? tied : list, ({ id }) => `note|${id}`);
};

// One line of the Stoics that fits this brief: the time of day, a day that waits, a decision, what you just lifted (Marcus, 30 Dec: "pick a fitting one").
const briefStoic = (mine, { todo, decision, news }) => {
  const about = [mine.time, mine.time !== 'evening' && todo.all.length && 'todo', decision && 'decision', news && 'training'].filter(Boolean);
  return briefPick(STOICS.filter(([, , fits]) => fits.split(' ').some((one) => about.includes(one))), ([words]) => `stoic|${words.slice(0, 24)}`);
};

/* ---------- a song ---------- */
// One you wrote down ("Song: Midnight City by M83"). Only those words go to Apple's open song search, by way of Exodia's server, which
// brings back half a minute of it. Without one, the sand moves to the song of the brief itself.
const SONG_SAID = /(?<!\p{L})(?:songs?|låt(?:en)?|track|shazam|spotify|soundcloud|music\.apple|listen to|lyssna på)(?!\p{L})/iu;
const songWords = (note) => note.text.replace(/https?:\/\/\S+/g, ' ').replace(/^\s*(?:(?:good|nice|great|bra|fin)\s+)?(?:songs?|låt(?:en)?|track|shazam(?:ed)?|listen to|lyssna på|spotify)\s*[:,-]?\s*/iu, '').replace(/(?<!\p{L})(?:on|in|from|på|från)\s+(?:spotify|shazam|soundcloud|apple music)(?!\p{L})/iu, ' ').replace(/\s+/g, ' ').trim().slice(0, 90);
const briefSong = async (mine, from = 0) => {
  const list = briefNotes().filter((note) => note.at >= from && note.place !== 'todo' && SONG_SAID.test(note.text) && /\p{L}{2,}/u.test(songWords(note)));
  const note = briefPick(list, ({ id }) => `song|${id}`);
  if (!note || !mine.sound?.ac) return null;
  try {
    const response = await timedFetch('/api/song', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ song: songWords(note) }) }, 9000);
    if (!response.ok) return null;
    const said = (name) => decodeURIComponent(response.headers.get(name) || ''), [name, by] = [said('x-song'), said('x-artist')];
    const sound = await mine.sound.ac.decodeAudioData(await response.arrayBuffer());
    return name ? { note, name, by, sound } : null;
  } catch { return null; }
};

/* ---------- the sound ---------- */
// Aura's song (or its soft beat, when the song can't be had), through one volume, so it can step back for a song of yours, and one ear,
// which the sand listens with. Started in the tap itself: later the phone doesn't let it.
const BRIEF_LOUD = 0.85, BRIEF_MUTE = 'exodia.briefMute';
/* from: where in the song it begins, so that its drop comes by itself when your body has grown (Marcus, 28 Dec: "You're skipping a part": it was
   jumped ahead while you heard it) */
const briefSound = (from = 0, soft = 0.9, curve = 2.2) => {
  const muted = kept(BRIEF_MUTE) === '1', sound = { muted, ac: null, song: null, synth: null, audio: null };
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback'; /* as Aura: the silent switch doesn't take the music away */
    const Context = window.AudioContext || window.webkitAudioContext, ac = sound.ac = new Context(); ac.resume?.().catch(() => {});
    const [all, main, ear, hush] = [ac.createGain(), ac.createGain(), ac.createAnalyser(), ac.createGain()]; /* hush: everything you hear, for a pause (storyHush in 53-chapters.js) */
    ear.fftSize = 1024; ear.smoothingTimeConstant = 0.4; main.gain.value = 0.0001; all.gain.value = muted ? 0 : BRIEF_LOUD;
    main.connect(ear); ear.connect(all); all.connect(hush); hush.connect(ac.destination);
    Object.assign(sound, { most: BRIEF_LOUD, all, main, ear, hush, heard: new Uint8Array(ear.frequencyBinCount) });
    const audio = sound.audio = new Audio(), bed = sound.bed = ac.createGain(); audio.loop = true; /* bed: this song's own volume, to pass into another one (52-song.js) */
    const source = ac.createMediaElementSource(audio); sound.probe = ac.createAnalyser(); source.connect(bed); source.connect(sound.probe); bed.connect(main);
    /* begun in the middle it comes up out of nothing from the moment it is really heard (Marcus, 29 Dec: "start first song softly"): counted from the tap
       a phone was still fetching it, and it came in at half its strength */
    /* and only once it plays on evenly: a phone says it plays, waits for more of the song and starts again. Then up a slow curve, hardly there at first:
       it went up fastest at its very start (Marcus, 30 Dec: "it just starts. Violently laggy feeling … turning the volume on with a curve") */
    const rise = () => { if (sound.risen || sound.rising) return; sound.rising = true; let was = audio.currentTime, even = 0, asked = 0;
      const up = () => { if (sound.risen || ac.state === 'closed') return; sound.risen = true; const from = ac.currentTime, { gain } = main; gain.setValueAtTime(0.0001, from); for (let at = 0.25; at <= soft; at += 0.25) gain.setTargetAtTime((at / soft) ** curve, from + at - 0.25, 0.18); };
      const look = () => { if (sound.risen || ac.state === 'closed') return; const now = audio.currentTime; even = now - was > 0.04 && now - was < 0.3 ? even + 1 : 0; was = now; asked += 1; if (sound.synth || even >= 5 || asked > 50) up(); else setTimeout(look, 100); };
      look(); };
    const beat = () => { if (!brief || brief.sound !== sound || sound.synth || sound.swap) return; sound.synth = auraSynth(ac, bed); if (from) rise(); };
    audio.addEventListener('error', beat); audio.src = `/api/aura-song#t=${from}`; audio.play().catch(beat);
    if (from) audio.addEventListener('playing', rise); else main.gain.setTargetAtTime(1, ac.currentTime, soft);
  } catch { /* no sound here: the pictures go on */ }
  return sound;
};
const soundMain = (sound, loud, slow = 0.35) => { if (!sound?.main) return; const { gain } = sound.main, now = sound.ac.currentTime; sound.risen = true; gain.cancelScheduledValues(now); gain.setTargetAtTime(Math.max(0.0001, loud), now, slow); };
/* stopped for good, also when it happens during a pause: going on then doesn't start it again */
const soundStop = (one) => { one?.pause(); const held = brief?.hushed; if (held) held.list = held.list.filter((it) => it.one !== one); };
/* it waits while something else is heard, and goes on from the same spot */
const soundRest = (sound, slow = 0.3) => { if (!sound?.main) return; soundMain(sound, 0, slow); clearTimeout(sound.resting); sound.resting = setTimeout(() => soundStop(sound.audio), slow * 5000); };
const soundOn = (sound, slow = 0.8) => { if (!sound?.main) return; clearTimeout(sound.resting); if (sound.audio?.paused && !sound.synth) sound.audio.play().catch(() => {}); soundMain(sound, 1, slow); };
const soundOff = (sound) => {
  if (!sound?.ac) return;
  const { ac, audio, synth, song, other, first, own } = sound; clearTimeout(sound.resting);
  sound.all?.gain.setTargetAtTime(0.0001, ac.currentTime, 0.25);
  setTimeout(() => { for (const one of new Set([audio, first, other])) { one?.pause(); one?.removeAttribute('src'); } if (own) URL.revokeObjectURL(own.src); synth?.stop(); try { song?.stop(); } catch { /* it had ended */ } ac.close().catch(() => {}); }, 1100);
};
/* what an ear hears right now, each 0 to 1: how loud, the bass, the middle and the high of it, and how high it lies on the whole */
const earHeard = (ear, heard) => {
  ear.getByteFrequencyData(heard);
  const each = ear.context.sampleRate / ear.fftSize, band = (low, high) => { let sum = 0; const from = Math.max(1, Math.round(low / each)), to = Math.min(heard.length, Math.max(from + 1, Math.round(high / each))); for (let at = from; at < to; at++) sum += heard[at]; return sum / (to - from) / 255; };
  const bands = [band(35, 170), band(170, 1600), band(1600, 8000)], all = bands[0] + bands[1] + bands[2];
  return { loud: Math.min(1, bands[0] * 0.4 + bands[1] * 0.4 + bands[2] * 0.2), bands, tone: all ? Math.min(1, (bands[1] * 0.5 + bands[2]) / all) : 0 };
};
const soundHeard = (sound) => {
  if (!sound?.ear) return null;
  return earHeard(sound.ear, sound.heard);
};

/* ---------- the way through ---------- */
const GONE = Symbol('stopped'), NEXT = Symbol('next');
const briefWait = (mine, ms) => new Promise((done, not) => {
  if (brief !== mine) { not(GONE); return; }
  if (mine.to !== undefined) { not(NEXT); return; } /* another chapter was picked while nothing listened: 53-chapters.js */
  mine.skip = (why) => { clearTimeout(mine.timer); not(why); };
  /* while you hold the line it waits, and what you made bigger gets its whole time again */
  const end = () => { const held = sheetDrag?.over; if (!held && !mine.pulled) { done(); return; } mine.pulled = Boolean(held); mine.timer = setTimeout(end, held ? 200 : ms); };
  /* held by a finger (storyHold in 53-chapters.js) it goes on afterwards with what was left of it */
  mine.due = performance.now() + ms; mine.waits = (left) => { clearTimeout(mine.timer); if (left !== null) { mine.due = performance.now() + left; mine.timer = setTimeout(end, left); } }; if (!mine.still) mine.timer = setTimeout(end, ms);
});
// The line to drag works while the brief plays, as everywhere (Marcus, 28 Dec: "if I should be able to, then I should be able to"): which
// line, or row of dots, lies under the finger. The dragging itself is the one in 20-gestures.
const briefUnder = (event) => (!brief || brief.sand || veilBusy || event.target.closest('.briefOver button') ? null
  : [...document.querySelectorAll('.timeline:not(.wrapTime) > .timeIn > .grabber, html.briefList .brainOne > .grabber, html.briefList .brainOne header')].find((one) => { const box = one.getBoundingClientRect(); return box.width && one.checkVisibility({ visibilityProperty: true }) /* in the Wrapped on the phone the days are there unseen: a tap in the middle pulled at their line */ && event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom; }) || null);
// To another place, in one dark. What is open now goes as it does by hand; `change` opens the next.
const briefThere = async (mine, way, change, until = null) => {
  if (!mine.year) briefSay(mine, null); /* in the Wrap the words go on through the dark, so the screen is never empty (Marcus, 29 Dec: "it's because we're waiting, there's nothing") */
  while (veilBusy) await briefWait(mine, 40);
  let there = null; const came = new Promise((done) => { there = done; });
  throughDark(way, () => { if (brief !== mine) { there(false); return; } briefLeave(); change(); there(true); }, until);
  if (!await came || brief !== mine) throw GONE;
  while (veilBusy) await briefWait(mine, 60);
};
const briefLeave = () => {
  if (time) timeClose();
  if (earth) earthGone();
  if (view.brain) brainLeave();
  if (view.musclePick) pickMuscle(null);
  if (view.body3dOpen) { view.body3dOpen = false; body3d?.brainShut?.(); drawOver(); }
  if (view.squadFull || view.route === 'together') { body3d?.appearIn(null); body3d?.calm(); view.squadFull = false; view.together = null; briefPage('#/'); }
};
const briefPage = (hash) => { if (location.hash === hash || (hash === '#/' && !location.hash)) return; history.replaceState(null, '', hash); route(); nightNow(); };
const briefMind = async (mine, into = { sel: null, note: null }) => { if (view.brain && !view.brain.body && !inside && !time) { brainGo(into); return; } await briefThere(mine, 'in', () => { if (brainReady()) brainEnter(into); else briefStop(); }, brainReady() ? null : brainComing()); };
// On the computer the note it tells about stands only in the list: the list goes along to it, however long the notes above it are.
const briefRow = (mine, id) => { if (desktopQuery.matches) setTimeout(() => { const row = brief === mine && !mine.way && document.querySelector(`html.briefList .brainList .bnNote[data-line="${CSS.escape(id)}"]`); if (row) decideSeen(row); }, 450); };
// The words, where the box stands: which of Exodia's own icons this is, and one thing about it.
const briefSay = (mine, words, icon = '', name = '', at = null) => { /* at: where the words stand, when they come before the place they are about */
  if (brief !== mine || words && (mine.goal !== undefined || mine.to !== undefined)) return; /* you are on your way to another chapter: this one says nothing more */
  const { said } = mine, now = words ? `<p class="briefWhat">${icon}<span>${esc(name)}</span></p><p class="briefLine">${esc(words)}</p>` : '';
  clearTimeout(mine.saying); if (mine.words === now) return; mine.words = now;
  said.classList.remove('on');
  mine.saying = setTimeout(() => { if (brief !== mine) return; said.innerHTML = now; mine.over.dataset.at = at ?? mine.put ?? (earth ? 'map' : time ? 'time' : mine.hello.firstChild ? 'dust' : view.brain ? 'mind' : ''); if (now) requestAnimationFrame(() => said.classList.add('on')); }, said.innerHTML ? 260 : 0);
};
/* the note's list is shown only where the scene is about what stands in it */
const briefList = (mine, on) => document.documentElement.classList.toggle('briefList', on);
const partIcon = (note) => dot(note.place), partName = (note) => BRAIN_PARTS[partOf(note.place)].name;
const briefDay = (iso) => { const ago = daysBetween(iso, todayIso()); return ago === 0 ? 'today' : ago === 1 ? 'yesterday' : ago === -1 ? 'tomorrow' : `on ${dayMonth(iso)}`; };
const briefAgo = (days) => (days < 60 ? `${days} days` : days < 345 ? `${Math.round(days / 30.4)} months` : days < 380 ? 'a year' : `${Math.round(days / 365)} years`);

/* ---------- the scenes ---------- */
/* words from dust in the middle of the dark, for so many ms */
const briefDust = (mine, words, ms) => {
  const { hello } = mine; hello.innerHTML = `<span>${words}</span>`; const one = hello.firstChild;
  const until = performance.now() + ms;
  if (reducedMotion.matches) hello.firstChild.classList.add('on'); else dustWords({ find: () => mine.over.isConnected && one.isConnected && one, until: () => until, alive: () => brief === mine, home: () => mine.over });
};
const briefHello = async (mine) => {
  briefList(mine, false); await briefMind(mine);
  body3d.brainNotes?.([], [], null, true); body3d.throwSpin?.(0.018);
  const { hello } = mine;
  try {
  briefDust(mine, greetingNow(), 4300);
  await songBeat(mine, 1500);
  mindGrow(3600);
  const { length } = briefNotes(); briefSay(mine, length === 1 ? 'One note in your mind' : `${length} notes in your mind`, DOORS.brain[1], 'Mind');
  await songBeat(mine, 3900);
  } finally { mindGrowEnd(); hello.innerHTML = ''; }
};
const briefToday = async (mine, { todo }) => {
  const { now, late, all } = todo, first = all[0], rest = all.length - 1;
  briefList(mine, true); await briefMind(mine, { sel: partOf(first.place), note: first.id });
  briefRow(mine, first.id);
  const when = now.length ? (first.timed && isoOf(first.due) === todayIso() ? `Today at ${localTime(first.due).slice(11, 16)}` : 'Today') : late.length ? 'Still waiting for you' : 'First up';
  briefSay(mine, `${when}${rest ? `, then ${rest} more` : ''}`, partIcon(first), partName(first));
  await songBeat(mine, 4200);
  const next = all.slice(1, 3);
  if (next.length) { brainGo({ sel: partOf(next[0].place), note: next[0].id }); briefRow(mine, next[0].id); briefSay(mine, late.includes(next[0]) ? 'Still waiting for you' : now.includes(next[0]) ? 'Then this' : 'When you have time', partIcon(next[0]), partName(next[0])); await songBeat(mine, 3400); }
};
// What it is tied to: into the brain, and along the line of light from one to the other.
// A decision: one thing at a time (Marcus, 28 Dec: "Show the decision being moved around from states in a more clear way. There's too much text on
// the screen. I don't know where to read"). Its name, the way it took as a row of stops with the decision moving from one to the next, and
// under it only that question with your answer. The same words stood three times on the computer until v1019: the list steps back
// while it plays, and so do the names in the brain (mine.way, 27-rooms.js). Every line has its own place from the start, so nothing moves but the decision.
const briefAsks = (words) => { const bare = words.replace(NUMBERED, '').replace(/^(?:Yes|No): /, ''), short = bare.replace(/\s*\([^)]*\)\s*/g, ' ').trim(); return (short || bare).split(/(?<=[.!?])\s+/).at(-1); }; /* the question itself, without what stands in brackets */
const briefDecide = async (mine, { note, line }) => {
  const steps = briefSteps(note, line), first = Math.max(0, steps.length - 8), open = line.step ? briefTree(note, line).find((step) => step.at === line.step) : null, name = line.text.replace(/[?.!\s]+$/, '');
  const way = mine.way = document.createElement('section'), stops = steps.length + 1; /* the last stop: decided, or the question that is still open */
  way.className = 'briefWay'; way.style.setProperty('--rowc', `var(${placeOf(note.place).colour})`); way.style.setProperty('--stops', stops - 1);
  way.innerHTML = `<header><span class="wayName">${esc(line.text)}</span><span class="wayAt"></span></header><div class="wayLine" aria-hidden="true">${'<i></i>'.repeat(stops)}<b></b></div><div class="waySaid" aria-live="polite"></div>`;
  const said = way.querySelector('.waySaid'), count = way.querySelector('.wayAt'), dots = [...way.querySelectorAll('.wayLine i')];
  const move = (to) => { way.style.setProperty('--way', to / (stops - 1)); dots.forEach((one, at) => one.classList.toggle('been', at <= to)); };
  const tell = async (to, asks, words) => { /* the old words go, the decision moves, the new ones stand there */
    if (said.innerHTML) { said.classList.remove('on'); await briefWait(mine, 260); }
    move(to); count.textContent = to < steps.length ? `${to + 1} of ${steps.length}` : ''; said.innerHTML = `<p class="wayAsks">${esc(asks)}</p>${words ? `<p class="wayWords">${esc(words)}</p>` : ''}`;
    await briefWait(mine, 340); said.classList.add('on');
  };
  try {
    briefSay(mine, null); briefList(mine, false); await briefMind(mine, { sel: partOf(note.place), note: note.id });
    move(first); mine.over.append(way); await briefWait(mine, 60); way.classList.add('on'); await songBeat(mine, 1700);
    for (let at = first; at < steps.length; at += 1) { await tell(at, briefAsks(steps[at].asks), steps[at].words); await songBeat(mine, 2200); }
    way.classList.toggle('done', !open);
    if (open) await tell(steps.length, 'Still open', briefAsks(open.text)); else await tell(steps.length, 'Decided', line.own ? `${name}: ${steps.at(-1).words}` : name);
    await songBeat(mine, 3200);
  } finally {
    way.classList.remove('on'); setTimeout(() => way.remove(), 420); mine.way = null;
    if (brief !== mine && view.brain?.note === note.id) { if (line.step) decidePick(note, line.at); else view.decide = { note: note.id, line: line.at }; decideShow(); const box = decisionBox(line.at); if (box) decideSeen(box); } /* stopped here: it stands open in its tree, ready for your answer */
  }
};
const briefInside = async (mine, note) => {
  const listed = document.documentElement.classList.contains('briefList'), evening = mine.time === 'evening', tied = briefTied(note).filter((one) => !evening || !['todo', 'work'].includes(one.place))[0];
  briefSay(mine, null); briefList(mine, false); if (listed) await briefWait(mine, 380); /* gone before another one stands there */
  await briefMind(mine, { sel: null, note: null });
  briefSay(mine, null); insideOpen(true); mine.put = mine.over.dataset.at = 'inside';
  try {
  for (let at = 0; at < 60 && !(inside?.frame && !veilBusy); at++) await briefWait(mine, 100);
  if (inside) { insideHintOff(true); if (!desktopQuery.matches) { inside.words = insideTop(mine.over.querySelector('.briefBar')); inside.fit = {}; } } /* on the phone the view goes down to the words */
  briefSay(mine, 'You are inside it now', INSIDE_ICON, 'Mind'); await songBeat(mine, 1900);
  if (inside) { brainGo({ sel: partOf(note.place), note: note.id }); insideFly(partOf(note.place), note.id); }
  briefSay(mine, note.text, partIcon(note), partName(note)); await songBeat(mine, 4200);
  if (tied && inside) { brainTo(tied, note.id); briefSay(mine, tied.text, partIcon(tied), `Tied to it: ${partName(tied)}`); await songBeat(mine, 4600); }
  } finally { mine.put = undefined; }
};
const briefMemory = async (mine, one) => {
  briefList(mine, true); await briefMind(mine, { sel: partOf(one.note.place), note: one.note.id });
  briefRow(mine, one.note.id);
  briefSay(mine, `${one.ago}, ${one.said}`, partIcon(one.note), 'A memory'); await songBeat(mine, 5200);
};
const briefSand = async (mine) => {
  const { sound } = mine, song = await Promise.race([mine.song, new Promise((done) => { setTimeout(done, 1200); })]);
  if (song?.note) { briefList(mine, true); await briefMind(mine, { sel: partOf(song.note.place), note: song.note.id }); briefRow(mine, song.note.id); briefSay(mine, mine.year ? `A song you wrote down in ${mine.year.name}` : 'You wanted to remember this song', partIcon(song.note), partName(song.note)); await songBeat(mine, 2600); }
  else if (!view.brain) await briefMind(mine);
  const sand = mine.sand = sandOn(mine.over, { hears: () => soundHeard(sound), room: () => ({ top: 0, left: 0, wide: innerWidth * (mine.year && desktopQuery.matches ? 0.58 : 1), high: mine.year && desktopQuery.matches ? innerHeight : mine.said.getBoundingClientRect().top }) }); if (!sand) return;
  try {
    await briefWait(mine, mine.year ? 150 : 500);
    if (song?.sound) {
      const { ac, ear } = sound, play = sound.song = ac.createBufferSource(), loud = sound.songLoud = ac.createGain();
      play.buffer = song.sound; loud.gain.value = 0.0001; play.connect(loud); loud.connect(ear); soundRest(sound); play.start(); loud.gain.setTargetAtTime(1, ac.currentTime, 0.3);
    }
    briefSay(mine, song ? `${song.name}${song.by ? `, ${song.by}` : ''}` : 'This is what the song looks like in sand', SOUND_ICON, song ? song.from || 'Preview from Apple Music' : 'Sound');
    if (song && !mine.year) await briefWait(mine, 14000); else await songBeat(mine, mine.year ? 5000 : 9500);
  } finally {
    if (sound.songLoud) { sound.songLoud.gain.setTargetAtTime(0.0001, sound.ac.currentTime, 0.4); const { song: was } = sound; setTimeout(() => { try { was.stop(); } catch { /* it had ended */ } }, 2500); sound.songLoud = null; }
    soundOn(sound); sandOff(sand);
  }
};
const SOUND_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10.500v3"/></svg>';
// The timeline, moved as your thumb would: softly off, softly to a stop.
const briefDays = (mine, iso, ms) => new Promise((done, not) => {
  if (!time) { done(); return; }
  const { scroll } = time, strip = time, first = time.from, was = scroll.scrollLeft / time.per, will = daysBetween(first, iso) + 0.5, t0 = performance.now(); /* in days: the window may change while it goes */
  if (reducedMotion.matches) { timeTo(iso); timeShow(iso); done(); return; }
  time.put = undefined; const roll = mine.roll = {}; /* one at a time: left early or followed by another, it no longer pulls at the days */
  mine.skip = (why) => { if (mine.roll === roll) mine.roll = null; not(why); };
  const step = (now) => {
    if (brief !== mine) { not(GONE); return; }
    if (time !== strip || mine.roll !== roll) { done(); return; }
    const t = Math.min(1, Math.max(0, now - t0) / ms), k = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2;
    scroll.scrollLeft = (daysBetween(strip.from, first) + was + (will - was) * (0.35 * t + 0.65 * k)) * strip.per;
    if (t < 1) requestAnimationFrame(step); else done();
  };
  requestAnimationFrame(step);
});
// Your body through the days, up to the day you did better than ever; the song drops there.
const GROW_LONG = 5600;
const briefBody = async (mine, { best, old, news = null }) => {
  if (news) { await briefGrown(mine, news); return; }
  const today = todayIso(), first = growDays()[0], from = first > addDays(today, -365) ? first : addDays(today, -365), end = best?.date || growDays().at(-1);
  briefList(mine, false);
  await briefThere(mine, 'out', () => { if (!['home', 'trends'].includes(view.route)) briefPage('#/'); if (view.muscleMode !== 'strength') view.muscleMode = 'strength'; timeOpen(from); });
  briefSay(mine, `This is you growing, ${briefAgo(daysBetween(from, end))} in a few seconds`, TIME_ICON, 'Timeline'); body3d.throwSpin?.(0.02);
  await briefWait(mine, 700);
  await briefDays(mine, end, songSpot(mine, GROW_LONG, 3600, 28000).ms);
  body3d.shineAll(2.6, 1800); buzz(8);
  if (best) {
    const { name, set, date } = best, more = briefMore(best), [key] = musclesFor(name)[1];
    pickMuscle(key); body3d.faceMuscle(key);
    briefSay(mine, `${name} ${setWords(name, set).replace(/ /g, '\u00a0')}, ${more ? `up ${String(more).replace('.', ',')}\u00a0kg` : highestYet(name, date, set) ? `your highest e1RM: ${Math.round(liftedMax(name, set))}\u00a0kg` : 'more than ever'}`, TIME_ICON, `Your best, ${briefDay(date)}`);
  } else briefSay(mine, `${growDays().length} days of training made this`, TIME_ICON, 'Timeline');
  await songBeat(mine, 5200);
  if (old) {
    const { name, last, kind, since } = old, [key] = musclesFor(name)[1], ago = daysBetween(last, today);
    pickMuscle(key); body3d.faceMuscle(key); briefDays(mine, kind === 'rest' ? last : since, 1500).catch(() => {});
    await briefWait(mine, 60);
    briefSay(mine, kind === 'rest' ? `${name}: ${briefAgo(ago)} since the last time` : `${name} has stood at the same best for ${briefAgo(daysBetween(since, today))}. Time to switch it up`, TIME_ICON, kind === 'rest' ? 'Remember this one' : 'Something new');
    await songBeat(mine, 5200);
  }
  if (view.musclePick) pickMuscle(null);
};
// Your last training on your own body: it grows up to the day before, then what went up a level builds up as it does with Done
// (levelUp in body3d.js, 38-moment.js), and the PRs come one after another. What waits for your Done keeps waiting.
const briefGrown = async (mine, { date, kind, handles, prs, ups, key }) => {
  const days = growDays(), end = ups.length ? days[days.indexOf(date) - 1] : date, from = days[0] > addDays(end, -365) ? days[0] : addDays(end, -365), when = briefDay(date);
  briefSaw(key); briefList(mine, false);
  await briefThere(mine, 'out', () => { if (!['home', 'trends'].includes(view.route)) briefPage('#/'); if (view.muscleMode !== 'strength') view.muscleMode = 'strength'; timeOpen(from); });
  briefSay(mine, handles.length ? `This is you growing, up to ${when}` : `${when[0].toUpperCase()}${when.slice(1)} you ${kind}`, TIME_ICON, 'Timeline'); body3d.throwSpin?.(0.02);
  await briefWait(mine, 700);
  await briefDays(mine, end, songSpot(mine, GROW_LONG, 3600, 28000).ms);
  const figure = () => (!view.body3dOpen && bodyBeside && document.querySelector('[data-beside]') ? bodyBeside : body3d), told = new Set();
  for (const { key: muscle, title, level, did } of ups) {
    const tier = tierOf(level); told.add(did.name);
    briefSay(mine, `${title}: ${tier[1]}, with ${did.name} ${briefSet(did.name, did.set)}`, TIME_ICON, `Level up, ${when}`);
    buzz(8); await Promise.race([figure().levelUp(0, muscle, TIER_COLOURS[tier[2]], level, levelFinish(level)), briefWait(mine, 4600)]); if (brief !== mine) throw GONE;
    await songBeat(mine, 1700);
  }
  if (ups.length) briefDays(mine, date, 900).catch(() => {}); else { figure().shineAll(2.6, 1800); buzz(8); }
  await briefWait(mine, 60);
  for (const pr of [...prs].sort((one, two) => told.has(one.name) - told.has(two.name)).slice(0, 3)) {
    const [muscle] = musclesFor(pr.name)[1]; pickMuscle(muscle); figure().faceMuscle(muscle);
    briefSay(mine, `${pr.name} ${briefSet(pr.name, pr.set)}${briefPrSays(pr)}`, TIME_ICON, `New PR, ${when}`); await songBeat(mine, 4000);
  }
  if (view.musclePick) pickMuscle(null);
};
// The people, from dust, as in Aura.
/* row: who stands there from left to right, for two others without you, or you at the right (a friend's twin) */
const briefSquad = (handles, date = todayIso(), row = null) => {
  briefPage('#/together');
  Object.assign(view.together, { date, people: new Set(handles), show: 'strength', chosen: true, row }); view.squadFull = true; view.squadFullAt = 0;
  render(); body3d.hideAll();
};
/* you in the middle and your friends on both sides, so the row is the same to the left and the right (Marcus, 29 Dec: "it should really be symmetrical"); five on a phone stand three and two */
const briefMiddle = (many) => (many % 2 ? (many === 5 && !desktopQuery.matches ? 1 : (many - 1) / 2) : 0);
const briefFriends = async (mine, { date, next, names, handles, kind = 'trained', says = '', then = '', title = '', drop = false }) => {
  const quick = Boolean(mine.year), said = names.length > 2 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names.join(' and ');
  const speak = () => briefSay(mine, says || (next ? `You train with ${said} ${planWhen(date)}` : kind === 'trained' ? `You trained with ${said} ${briefDay(date)}` : `${briefDay(date)[0].toUpperCase()}${briefDay(date).slice(1)} you ${kind} with ${said}`), SQUAD_ICON, title || 'Train together', quick ? '' : null);
  briefList(mine, false); if (quick) speak();
  await briefThere(mine, 'out', () => briefSquad(handles, next ? date : todayIso()));
  speak();
  const people = handles.length + 1, apart = quick ? Math.min(620, 1900 / people) : Math.min(1100, 3300 / people);
  /* with the song leading they stand on its bars, and the light falls on its drop: 52-song.js */
  const paced = songPeople(people), spot = songSpot(mine, apart * (people - 1) + (quick ? 1900 : 2600), quick ? 1900 : 6000, drop ? paced.long + 16000 : 0), roomy = spot.drop && spot.ms > paced.long * 0.6, step = roomy ? Math.max(1, Math.min(paced.apart, Math.floor((spot.ms / 1000 / SONG.bar - 5) / (people - 1)))) * SONG.bar * 1000 : apart, first = roomy ? songSpot(mine, 2100, 0, 0).ms - 1800 : 0;
  body3d.appearIn(step, 1800, quick ? briefMiddle(people) : 0, Math.max(0, first), 0, null, true); if (roomy || quick) body3d.throwSpin?.(0.012);
  await briefWait(mine, Math.max(0, first) + step * (people - 1) + (quick ? 1500 : spot.at === null ? 2300 : 2000));
  const rest = [then].flat().filter(Boolean); if (roomy && rest.length && (spot.at - songNow(mine)) > 6) { briefSay(mine, rest.shift(), SQUAD_ICON, title || 'Friends'); } /* told while everybody stands there and the song builds up */
  /* a slower phone builds them slower: the light waits until the last one stands, and their name with them */
  for (let at = 0; at < 60 && ![...document.querySelectorAll('.tgStage .tgNames > *')].every((name) => Number(getComputedStyle(name).opacity) > 0.5); at++) await briefWait(mine, 100);
  if (roomy && songNow(mine) < spot.at - 0.4) { await songReach(mine, spot.at, 1400); body3d.faceMuscle('chest'); } /* everyone faces you when the light comes */
  if (quick) { body3d.faceMuscle('chest'); await songLand(mine, 0); } else if (spot.at !== null) { if (songNow(mine) < spot.at) await songReach(mine, spot.at); else await songLand(mine, 0); }
  body3d.shineAll(2.6, 1800); body3d.throwSpin?.(0.03); buzz(8); if (drop) songPace(mine, true);
  await songBeat(mine, quick ? 2300 : 3600);
  for (const more of rest) { briefSay(mine, more, SQUAD_ICON, title || 'Friends'); await songBeat(mine, quick ? 3000 : 4000); }
  body3d.scatter(1300); await briefWait(mine, quick ? 500 : 1000); /* the Wrap goes on while they are still blowing away */
};
const SQUAD_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8.500" r="3.200"/><path d="M3.200 19c.5-3.300 2.700-5.200 5.800-5.200s5.300 1.900 5.800 5.200M15.500 5.700a3 3 0 0 1 0 5.600M17.300 14.200c2 .7 3.200 2.400 3.500 4.800"/></svg>';
const briefEarth = async (mine, trip) => {
  const today = todayIso(), year = Number(today.slice(0, 4)), light = [`${year}-06-21`, `${year}-12-21`, `${year - 1}-06-21`, `${year - 1}-12-21`].filter((iso) => iso < today && daysBetween(iso, today) > 40).sort().at(-1), minutes = Math.round(earthClock(Date.now()).minutes);
  briefList(mine, false);
  const sun = sunDay(addDays(today, 1)), more = Math.round(sunDay(today).minutes - sunDay(addDays(today, -1)).minutes), at = (ms) => earthTime(earthClock(ms).minutes);
  await briefThere(mine, 'in', () => { earthShow(earthMoment(light, Math.max(600, Math.min(900, minutes))), false, true); }, earthLoad());
  const summer = light.slice(5, 7) === '06';
  briefSay(mine, summer ? 'The longest day of the year' : 'The shortest day of the year', DOORS.earth[1], 'Map');
  await songBeat(mine, 3000);
  briefSay(mine, 'And this is how the light has moved since', DOORS.earth[1], 'Map');
  await briefDays(mine, today, 4600);
  briefSay(mine, mine.time === 'evening' ? `The sun is up again at ${at(sun.up)} tomorrow` : more ? `${Math.abs(more)} min ${more > 0 ? 'more' : 'less'} light than yesterday` : 'As much light as yesterday', DOORS.earth[1], 'Map');
  await songBeat(mine, 3800);
  if (!trip) return;
  const ahead = trip.from >= today, days = Math.abs(daysBetween(trip.from, today));
  earthPick(earthOf(trip));
  briefSay(mine, ahead ? (days ? `${tripName(trip)} in ${days} ${days === 1 ? 'day' : 'days'}` : `${tripName(trip)} today`) : `${tripName(trip)}, ${briefAgo(days)} ago`, DOORS.earth[1], 'Map');
  await songBeat(mine, 6000);
};
/* in Thoughts, where all of them stand; the list steps back, so the words are on the screen once */
const briefWords = async (mine, [words, who]) => {
  briefList(mine, false); await briefMind(mine, { sel: partOf('thoughts'), note: null });
  briefSay(mine, `“${words}”`, dot('thoughts'), who); await songBeat(mine, 5600);
};
// It ends where the day goes on: your to-dos, or an open box for what is still on your mind in the evening.
const briefLast = async (mine, { todo }) => {
  const evening = mine.time === 'evening';
  briefList(mine, true); await briefMind(mine, { sel: evening ? partOf('thoughts') : todo.all.length ? partOf('todo') : null, note: null });
  briefSay(mine, evening ? 'Anything left on your mind? Write it down and let it go' : 'That was your brief. Have a good one', DOORS.brain[1], 'Mind');
  await songBeat(mine, 3600);
};

/* ---------- from the tap to the end ---------- */
// Which scenes, and in which order: your day first and the end last, what lies between is another one every time.
const briefScenes = (mine) => {
  const evening = mine.time === 'evening', todo = briefTodo(), memory = memoryToday(), body = !asFriend && body3dOn() && state.body?.kg && state.body?.sex && growDays().length > 1, news = asFriend ? null : briefNews(mine), told = news?.names.length && news.handles.length ? news : null, people = told ? null : briefWith(), trip = briefTrip(), decision = briefDecision(evening);
  const grown = body && news && (news.ups.length || news.prs.length) ? news : null; /* a day without either: the best of the last weeks, as before */
  const old = memory && !memory.note.locked && !(evening && ['todo', 'work'].includes(memory.note.place)) ? memory : null, thought = briefThought(evening, old?.note.id);
  const between = [{ run: () => briefSand(mine), long: 11000 }, body && !grown && ((lifts) => ({ run: () => briefBody(mine, lifts), long: 9000, big: 'body' }))({ best: briefBest(), old: briefOld() }), people && { run: (drop) => briefFriends(mine, { ...people, drop }), long: 6000, big: 'people' }, earthOn() && { run: () => briefEarth(mine, trip), long: trip ? 20000 : 14000 }].filter(Boolean);
  for (let at = between.length - 1; at > 0; at--) { const to = Math.floor(Math.random() * (at + 1)); [between[at], between[to]] = [between[to], between[at]]; }
  if (evening && between.length > 1) between.reverse();
  const stoic = briefStoic(mine, { todo, decision, news });
  /* how long each takes, and what falls on the song's first drop: the people, else your body grown (52-song.js; Marcus, 29 Dec: "the timing on the song on the brief") */
  const first = told && body3dOn() ? 'told' : grown ? 'grown' : between.find((one) => one.big)?.big || '', scene = (run, long, name = '', lead = 0) => songScene(run, long, name && name === first ? lead : 0);
  return [scene(() => briefHello(mine), 6600), !evening && todo.all.length && scene(() => briefToday(mine, { todo }), todo.all.length > 1 ? 8400 : 5000), decision && scene(() => briefDecide(mine, decision), 6000 + 2800 * Math.min(8, briefSteps(decision.note, decision.line).length)), told && body3dOn() && scene(() => briefFriends(mine, { ...told, drop: first === 'told' }), 6000, 'told', 12000), grown && scene(() => briefBody(mine, { news: grown }), 9000, 'grown', 9000), old && scene(() => briefMemory(mine, old), 6200), thought && scene(() => briefInside(mine, thought), 13000), ...between.map(({ run, long, big }) => scene(() => run(big === first), long, big, big === 'people' ? 12000 : 9000)), stoic && scene(() => briefWords(mine, stoic), 6600), scene(() => briefLast(mine, { todo }), 4500)].filter(Boolean);
};
// Your lock is closed while it plays and stands as you had it after: every place it opens (the list in Mind, the timeline's days, the map) then
// leaves a locked note out by itself.
const briefLock = (unlocked) => { view.unlocked = unlocked; beadsNow(); syncBrainList(); if (time) timeSync(); const tool = lockTool(); if (tool) document.querySelectorAll('[data-brain-lock]').forEach((one) => { one.outerHTML = tool; }); };
/* year: the Wrap (46-wrap.js), the same way through with its own scenes */
const briefPlay = async (year = null, part = null) => { /* part: only this friend's (52-wrap-friends.js) */
  if (brief || !briefOn() || veilBusy) return;
  if (body3dState === 'failed') { brainRetry(); return; }
  if (!brainReady()) loadBody3d(); /* tapped on Home before the body was built: the dark on the way in waits for it, as with a tap on the brain */
  document.activeElement?.blur?.(); guideClose(); handsStop(); tiltStop(); lookStop();
  const over = document.createElement('div'), bar = document.querySelector('.dock .prompt')?.getBoundingClientRect();
  over.className = `briefOver${year ? ' wrapped' : ''}`; document.documentElement.classList.toggle('wrapped', Boolean(year)); /* on a computer the Wrap's words are big, at the right of the figure (Marcus, 28 Dec) */ over.setAttribute('role', 'dialog'); over.setAttribute('aria-label', year ? wrapName(year) : briefName());
  if (bar?.width) { over.style.setProperty('--briefLeft', `${Math.round(bar.left)}px`); over.style.setProperty('--briefWide', `${Math.round(bar.width)}px`); over.style.setProperty('--briefLow', `${Math.round(innerHeight - bar.bottom)}px`); over.style.setProperty('--briefTall', `${Math.round(bar.height)}px`); }
  const mute = kept(BRIEF_MUTE) === '1';
  over.innerHTML = `<h1 class="title briefHello"></h1><div class="briefBar"><div class="briefSaid" aria-live="polite"></div></div><div class="briefTop">${year ? `<button class="iconBtn" data-brief="pause" aria-label="Pause">${MUSIC_PAUSE}${ICON_GO}</button>` : ''}<button class="iconBtn" data-brief="mute" aria-pressed="${mute}" aria-label="${mute ? 'Sound on' : 'Sound off'}">${AURA_SOUND}</button><button class="iconBtn" data-brief="stop" aria-label="Stop the ${year ? 'Wrap' : 'brief'}">${ICONS.close}</button></div>${year ? `<div class="briefRests" role="status" aria-label="Paused">${ICON_GO}</div>` : ''}`;
  document.body.append(over);
  const mine = brief = { began: performance.now(), over, said: over.querySelector('.briefSaid'), hello: over.querySelector('.briefHello'), time: briefTime(), year, sound: null, skip: null, part, mind: Boolean(view.brain), unlocked: Boolean(view.unlocked) };
  if (mine.unlocked) briefLock(false);
  const left = year && !year.trial && !part ? wrapLeft(year) : null; /* closed on the way: it goes on from that chapter */
  mine.sound = year ? wrapSound(partSpot(left)) : briefSound();
  document.documentElement.classList.add('briefing'); view.briefDark = true; nightNow();
  requestAnimationFrame(() => over.classList.add('on')); over.querySelector('[data-brief="stop"]').focus({ preventScroll: true });
  if (!part) mine.song = year ? null : briefSong(mine); if (earthOn()) earthLoad(); growBuildSoon?.(); body3d?.prepareDust?.();
  const scenes = mine.scenes = part ? wrapPartScenes(mine, part) : year ? wrapScenes(mine) : briefScenes(mine);
  const from = mine.at = left ? Math.max(0, scenes.findIndex((one) => one.part === left)) : 0; if (year) { mine.parts = partsOf(mine); partsOn(mine); if (!part) setTimeout(() => partsHint(mine), 1600); }
  for (let at = from; at < scenes.length; at += 1) {
    const picked = mine.to !== undefined; if (picked) at = mine.to; delete mine.to;
    const { on, back } = mine; mine.on = mine.back = false; let began = 0;
    mine.at = at; songPace(mine); if (year) { wrapHold(mine); partsNow(mine); wrapLeave(mine); }
    if (picked) briefSay(mine, null);
    try { if (picked && !on) await partsSong(mine); began = performance.now(); await scenes[at](); if (back && at && mine.to === undefined && performance.now() - began < 30) mine.to = at - 1; /* going back over a chapter with nothing in it: the one before, else you never got past it */ } catch (why) { if (brief !== mine || why === GONE) return; if (why !== NEXT) console.warn('brief', why); }
    if (brief !== mine) return;
    if (mine.to !== undefined) { at = mine.to - 1; if (at < scenes.length - 1) continue; } /* on from the last one: that was all of it */
    if (part) continue; if (year) { if (!year.trial) briefSaw(wrapKey(year)); } else briefSaw(briefPart(), briefPartDay()); /* had: the line on Home turns grey */
  }
  if (year && !year.trial && !part) { /* the end of it: Wrapped 2026 stands open beside the brain, and over it the picture you would send */
    if (shareOn()) { mine.ended = true; over.classList.add('shares'); try { await briefWait(mine, 340); } catch { if (brief !== mine) return; } }
    view.wrapOpen = true; mindWrap();
  }
  briefStop();
};
// Stopped by you or done: you are where it was, with everything there to use. Only Train together with people you didn't pick yourself
// gives way to Home.
const briefStop = (home = false) => { /* home: the cross or Escape on your own Wrapped goes Home, not to the body with a cross of its own (Marcus, 2 Jan) */
  if (!brief) return;
  const mine = brief, { over, sand, sound } = mine; storyOff(); brief = null;
  if (mine.unlocked && !document.hidden) briefLock(true); /* out of sight it locks, as always */
  mine.skip?.(GONE); clearTimeout(mine.timer); clearTimeout(mine.saying); mindGrowEnd(); soundOff(sound); if (sand) sandOff(sand);
  if (mine.held && time) timeFigure(); /* your body as it is today */
  if (mine.year && time) timeMore(view.time); /* the day's small lifts are back: 46-wrap.js, wrapIsBig */
  over.classList.remove('on'); over.inert = true; setTimeout(() => over.remove(), 420);
  const root = document.documentElement, where = location.hash, light = () => { view.briefDark = false; nightNow(); };
  wrapStageOff(() => root.classList.remove('briefing', 'briefList', 'wrapped'));
  const after = () => { if (veilBusy) { setTimeout(after, 40); return; } if (brief) return;
    if (location.hash !== where) { light(); return; } /* you went to another page meanwhile: that one stays */
    if (home) { throughDark('out', () => { briefLeave(); briefPage('#/'); light(); render(); }); return; }
    /* a friend's: back in Mind with the faces as you left them, or on their page, wherever it was stopped */
    if (mine.part && mine.mind && (!view.brain || inside || earth)) { throughDark('in', () => { briefLeave(); briefPage('#/'); light(); brainEnter(); }); return; }
    if (mine.part && !mine.mind) { throughDark('out', () => { briefLeave(); briefPage(`#/friend/${mine.part.handle}`); light(); render(); }); return; }
    if (view.route === 'together' && !view.brain && !earth) { throughDark('out', () => { briefLeave(); light(); }); return; }
    if (placeNow() === 'log' && !view.night) { throughDark('out', () => { light(); render(); }); return; }
    light(); if (mine.ended) shareOpen(true); /* seen to the end: the picture you would send, with Share under it (Marcus, 2 Jan: "show them the share version"). Nothing leaves the device before that tap; closed, the faces stand there */ };
  after();
};
document.addEventListener('visibilitychange', () => { if (!document.hidden || !brief) return; if (!brief.year) { briefStop(); return; } brief.unlocked = false; storyPause(brief); }); /* the Wrapped waits for you where it was */
// You went to another page while it plays: the browser's Back, two fingers on the trackpad, a link (Marcus, 29 Dec: the page came up under it with its
// words, its song and its cross still on top). All of it is gone at once, before that page is drawn, and nothing of it leads anywhere else.
// Its own pages never come by here: they are replaced without a word (briefPage).
const briefOut = () => {
  if (!brief) return;
  const mine = brief, root = document.documentElement; storyOff(); brief = null;
  if (mine.unlocked) briefLock(true);
  mine.skip?.(GONE); clearTimeout(mine.timer); clearTimeout(mine.saying); clearTimeout(mine.partsGo); mindGrowEnd(); soundOff(mine.sound); if (mine.sand) sandOff(mine.sand);
  mine.over.remove(); root.classList.remove('briefing', 'briefList', 'wrapped', 'wrapCalendar'); view.briefDark = false;
  if (time) timeClose(); if (earth) earthGone();
  if (view.squadFull || view.route === 'together') { body3d?.appearIn(null); body3d?.calm(); view.squadFull = false; view.together = null; }
  setTimeout(nightNow, 0);
};
addEventListener('hashchange', briefOut, true);
addEventListener('popstate', () => { const mine = brief; if (mine) setTimeout(() => { if (brief === mine) { briefOut(); route(); } }, 80); }); /* a step back that stays on the same page */
addEventListener('keydown', (event) => {
  if (!brief || event.metaKey || event.ctrlKey) return;
  if (event.target.closest?.('.wrapTime .timeScroll') && /^(Arrow|Page)/.test(event.key)) return; /* the chapters' own arrows, as in the timeline */
  if (event.key === 'Tab' || (['Enter', ' '].includes(event.key) && event.target.closest?.('.briefOver button'))) return;
  event.preventDefault(); event.stopImmediatePropagation();
  if (brief.year && event.key !== 'Escape') { if (event.key === 'ArrowRight') partsStep(brief, 1); else if (event.key === 'ArrowLeft') partsStep(brief, -1); else if ([' ', 'Enter'].includes(event.key) && !event.repeat) { if (brief.rests) storyGo(brief); else storyPause(brief); } return; } /* as a video */
  if (event.key === 'ArrowRight') brief.skip?.(NEXT); else if (['Escape', ' ', 'Enter'].includes(event.key)) { briefStop(briefHome()); }
}, true);
const briefHome = () => Boolean(brief?.year && !brief.part);
/* a tap while the dark goes by stops it too, never the second of two quick taps that started it (21-brain.js asks) */
const briefTapped = (target) => Boolean(brief && target.closest?.('.briefOver') && performance.now() - brief.began > 1200);
let briefFrom = null, briefSwiped = 0; /* where the finger came down; when it last swiped, as a mouse clicks after that too */
document.addEventListener('pointerdown', (event) => { if (event.target.closest?.('.briefOver') && !event.target.closest('.wrapTime')) briefFrom = [event.clientX, event.clientY]; }, true);
document.addEventListener('click', (event) => {
  const hit = event.target.closest?.('[data-brief]')?.dataset.brief, over = event.target.closest?.('.briefOver');
  if ((!hit && !over) || event.target.closest('[data-share]') || (!hit && event.target.closest('.wrapTime .timeScroll'))) return; /* Share at the end of the Wrap: 47-share; the strip has its own taps: 53-chapters */
  event.preventDefault(); event.stopImmediatePropagation();
  if (hit === 'play') { if (view.menu) { view.menu = false; render(); } briefPlay(); return; } /* from the menu: it closes behind you, as for Mind */
  if (hit === 'wrapBare' || hit === 'wrapFew') { view.leftOpen = null; render(); briefPlay(wrapTrial(hit === 'wrapFew')); return; }
  if (hit === 'wrap') { briefPlay(wrapYear()); return; }
  if (hit === 'faces') { wrapPanel(!view.wrapOpen); return; }
  if (hit === 'friendWrap') { briefPlay(wrapYear(), friendByHandle(event.target.closest('[data-handle]').dataset.handle)); return; }
  if (hit === 'friend') { othersTap(event.target.closest('[data-handle]').dataset.handle); return; } /* a face at the end of the Wrap: 52-wrap-friends.js; a second quick tap on it stops nothing */
  if (!brief || performance.now() - briefSwiped < 120) return;
  if (hit === 'part') { partsGo(brief, Number(event.target.closest('[data-at]').dataset.at)); return; }
  if (!hit && event.target.closest('.wrapTime')) { if (storyFinger && partsGrabbed(brief, event)) partsShow(brief, !brief.partsUp); return; }
  if (!hit && brief.strip && !brief.partsUp && storyFinger && partsGrabbed(brief, event)) { partsShow(brief, true); return; } /* the bar itself, tapped */
  if (Date.now() - (view.sheetDragged || 0) < 400) return; /* let go of the line */
  const line = hit ? null : briefUnder(event)?.closest('.grabber'); if (line) { brief.pulled = true; grabTap(line); return; }
  if (hit === 'pause') { if (brief.rests) storyGo(brief); else storyPause(brief); return; } /* the same pause as a click on the computer: until you go on */
  if (hit === 'mute') { const { sound } = brief, button = event.target.closest('button'); sound.muted = !sound.muted; keep(BRIEF_MUTE, sound.muted ? '1' : '0'); sound.all?.gain.setTargetAtTime(sound.muted ? 0.0001 : sound.most, sound.ac.currentTime, 0.08); button.setAttribute('aria-pressed', String(sound.muted)); button.setAttribute('aria-label', sound.muted ? 'Sound on' : 'Sound off'); return; }
  /* the cross is the brief's own way out, where every other cross stands (Marcus, 29 Dec: sound and stop at the bottom "feel out of place"), and in Mind it leads out of Mind too (Marcus, 27 Dec) */
  const home = hit === 'stop' && briefHome(), out = hit === 'stop' && !home && view.brain && !brief.sand;
  if (!hit && brief.hello.classList.contains('last') && !brief.rests && (!storyFinger || event.clientX >= innerWidth / 3)) { brief.skip?.(NEXT); return; } /* a tap on See you in goes on to what stands there after it */
  if (!hit && storyTap(brief, event)) return;
  briefStop(home); if (out) brainClose();
}, true);
document.addEventListener('pointerup', (event) => { if (brief && sheetDrag?.over && sheetDrag.moved) brief.pulled = true; else if (brief && briefFrom && Math.abs(briefFrom[0] - event.clientX) > 50 && Math.abs(event.clientY - briefFrom[1]) < 60) { const by = briefFrom[0] > event.clientX ? 1 : -1; if (brief.year) { briefSwiped = performance.now(); partsStep(brief, by); } else if (by > 0) { briefSwiped = performance.now(); brief.skip?.(NEXT); } } briefFrom = null; }, true);

/* ---------- the sand ---------- */
// The one plate of sand, in the brief and with your music (41-music.js). host: what it lies in, hears: gives what is heard right now or
// nothing, room: the pixels it has, from the top; follows: without a sound it lies still.
const sandOn = (host, { hears, room, follows = false }) => {
  const box = document.createElement('div'); box.className = 'briefSand'; box.innerHTML = '<canvas aria-hidden="true"></canvas>';
  host.prepend(box);
  try {
    const worker = new Worker('/sand.js'), canvas = box.firstChild, drawn = canvas.transferControlToOffscreen(), look = getComputedStyle(document.documentElement);
    const sand = { box, worker, frame: 0, off: false };
    worker.onmessage = ({ data }) => { if (data.seen) canvas.classList.add('on'); if (data.why) console.warn('sand', data.why); };
    worker.onerror = () => {}; /* the plain dark does it */
    worker.postMessage({ canvas: drawn, follows, day: Math.floor(Math.random() * 10), colours: ['--room', '--sandDish', '--onRoom', '--onRoom', '--levelElite', '--levelBeginner', '--clay'].map((name) => look.getPropertyValue(name).trim()) }, [drawn]);
    sand.lay = () => { const { top, left, wide, high } = room(); worker.postMessage({ wide: box.clientWidth, high: box.clientHeight, size: Math.min(wide * 0.98, high * 0.98), x: left + wide / 2, y: top + high / 2, sharp: Math.min(2, devicePixelRatio || 1), still: reducedMotion.matches }); };
    sand.lay(); addEventListener('resize', sand.lay);
    const listen = () => { if (sand.off) return; const heard = document.hidden ? null : hears(); if (heard) worker.postMessage(heard); sand.frame = setTimeout(listen, 25); };
    listen(); requestAnimationFrame(() => box.classList.add('on')); body3d?.pause?.(true);
    return sand;
  } catch { box.remove(); return null; }
};
const sandOff = (sand) => { if (sand.off) return; sand.off = true; if (brief?.sand === sand) brief.sand = null; clearTimeout(sand.frame); removeEventListener('resize', sand.lay); sand.box.classList.remove('on'); if (!earth && !inside) body3d?.pause?.(false); setTimeout(() => { sand.worker.terminate(); sand.box.remove(); }, 700); };

'use strict';
// The song leads (Marcus, 29 Dec: "Just have the song, the whole thing … make it timing well. You know the good timing zones. You know in Train
// Together, when there's 3 people, the timing ahead, people appear … the first person appears, the second, the third"): it plays from its first
// second to its last, never moved or stopped, and what you see waits for it. Its three drops get the three biggest moments, words and pictures
// change on its bars. Every wait is worked out from where the song is right then, so a scene that is skipped or a slow phone never throws the rest
// off. The brief is shorter: it plays the song from its first second too, and its first big moment falls on the first drop. Without the song (no net) everything takes its usual time.
// The Wrap played all of it from v1053 to v1062. Marcus, 29 Dec: "Something was better the way you didn't have to wait for the song, the whole song."
// Now it is cut as in v1016 (46-wrap.js): the first drop is you, grown, the second the end of "You locked in"; it never rests (Marcus, 29 Dec: "choppy").
// Measured in the song itself: a bar in seconds and one of its first beats, the drops, and its last hit; after that it rings out. It is quiet from
// 116.5 to the second drop, as long as before the first, and from 240.2 to the third.
const SONG = { bar: 2.4255, one: 160.15, drops: [40.4, 160.15, 276.55], end: 354.1 };
/* which song is heard right now: every beat and drop below is that one's */
const songTune = (mine) => mine.sound?.tune || SONG;
const songNow = (mine) => { const { audio, synth, main } = mine.sound || {}; return main && audio && !synth && !audio.error && (!audio.paused || mine.still) && audio.duration > songTune(mine).end ? audio.currentTime - (mine.sound.swap?.shift || 0) : null; };
/* until the song is there, asked again on the way, so that a hiccup in it moves the picture too */
const songReach = async (mine, spot, lead = 0) => {
  for (;;) { const now = songNow(mine), left = now === null ? 0 : (spot - now) * 1000 - lead; if (left < 12 || left > 60000) return; await briefWait(mine, Math.min(left, 3000)); }
};
/* a wait of about so many ms, at the pace the scenes need to reach the next drop; what comes then, `lead` ms later, falls on a bar, after a short
   wait on half of one */
const songBeat = async (mine, ms, lead = 260) => {
  const SONG = songTune(mine);
  const now = songNow(mine); if (now === null) { await briefWait(mine, ms); return; }
  const grid = (ms > 3000 ? SONG.bar : SONG.bar / 2) / (mine.year ? 2 : 1), long = ms * (ms > 1000 ? mine.pace || 1 : 1), from = now + lead / 1000 - SONG.one; let to = Math.round((from + long / 1000) / grid) * grid;
  while (to - from < ms * (mine.year ? 0.98 : 0.75) / 1000) to += grid; /* in the Wrap never shorter than it asked for: up to a quarter was taken off, and it felt rushed (Marcus, 30 Dec) */
  await songReach(mine, SONG.one + to, lead);
};
/* where in the song something big falls that is `usual` ms away: on a drop, when one is between least and most, else on the bar nearest to it */
const songSpot = (mine, usual, least, most, to = songTune(mine).drops) => {
  const SONG = songTune(mine);
  const now = songNow(mine); if (now === null) return { ms: usual, at: null };
  const drop = to.find((one) => (one - now) * 1000 >= least && (one - now) * 1000 <= most), at = drop ?? SONG.one + Math.ceil((now + usual * 0.9 / 1000 - SONG.one) / SONG.bar) * SONG.bar;
  return { ms: (at - now) * 1000, at, drop: drop !== undefined };
};
const songLand = async (mine, lead, most = 0, to = songTune(mine).drops) => { const { at } = songSpot(mine, lead, lead, lead + most, to); if (at !== null) await songReach(mine, at, lead); };
// Scenes know how long they take (`long`), and those that end on something big how long they build up to it (`lead`). From here to the next of
// those there is so much song and so much to show: that is the pace, hardly hurried and never dragged.
const songScene = (run, long, lead = 0) => Object.assign(run, { long, lead });
const songPace = (mine, landed = false) => {
  const now = songNow(mine), { scenes, at } = mine; mine.pace = 1; if (now === null || !scenes || mine.year) return; /* the Wrap goes at its own pace again: stretched to the whole song it was "too slow, nothing's happening" (Marcus, 29 Dec) */
  const of = (one, what) => (typeof one[what] === 'function' ? one[what]() : one[what]) || 0;
  mine.spare = 0; let sum = 0, next = at; if (!landed && of(scenes[at], 'lead')) return;
  for (; next < scenes.length && (next === at || !of(scenes[next], 'lead')); next += 1) sum += of(scenes[next], 'long');
  if (!sum || next >= scenes.length) return;
  const room = (drop) => (drop - now) * 1000 - of(scenes[next], 'lead'), goals = next === scenes.length - 1 ? [SONG.end] : SONG.drops, goal = goals.find((drop) => room(drop) > sum * 0.7);
  if (goal && (mine.year || goal === SONG.drops[0])) { mine.pace = Math.max(0.8, Math.min(1.4, room(goal) / sum)); mine.spare = Math.max(0, room(goal) - sum * mine.pace); } /* more song than there is to show: the sand dances longer, more of your lifts go by */
};
/* the beats that come from one moment to another (performance.now()), to let things land on: the song's own, even ones without it */
const songBeats = (mine, from, till) => {
  const SONG = songTune(mine);
  const beat = SONG.bar * 250, now = songNow(mine), first = now === null ? from : performance.now() + (SONG.one - now) * 1000, list = [];
  for (let at = first + Math.ceil((from - first) / beat) * beat; at <= till; at += beat) list.push(at);
  return list;
};
/* people out of dust as in Train Together: the first at once, the next some bars apart, each standing on a bar, the last one five bars before the
   drop; how many bars apart, and how long that is in all */
const songPeople = (many) => { const apart = many <= 3 ? 4 : many === 4 ? 3 : 2; return { apart, long: (apart * (many - 1) + 6.5) * SONG.bar * 1000 }; };

/* ---------- his own song, for how much stronger you became ---------- */
// Marcus, 29 Dec: "I have an MP3 file of a new song I want to add … Maybe showing when you're showing how much stronger you become". It is one of
// his own songs on the Music page (41-music.js), kept on his device and never in this repo. It takes over from the first PR: a PR on each bar, its
// first drop is the light over the first level that went up, the next level comes on half a bar, and Exodia on the hit after its break. Then the
// Wrap's song is back on its own second drop. Not on this device: the Wrap's song goes on as without it.
// On a computer it is read into memory and comes in while the other is still heard. That stayed out on his iPhone (v1085; Marcus, 29 Dec: "it said ready
// but did not work"), so there it is played as the Music page plays it, which he heard on that same phone: by the one player that already sounds,
// given the other song, down softly and up again (strongSwap). It has to be heard, else the Wrap's song goes on at once, and what happened is told:
// under the song on the Music page, and as a line of numbers with the paces (/api/pace: "v1087 song ...").
// Known by its size or its name, and only by its own sound: the silent bass and then the drop have to be there. The Music page says so.
// Measured in the file: 104 beats a minute, silent bass from 22.0 to the drop at 24.01, a break from 31.7 to the hit at 33.24.
const STRONG = { size: 6392404, file: 'letter-7f709e093ecc', name: 'Stronger', bar: 2.3078, one: 24.01, drops: [24.01, 33.24, 153.24, 240.06], end: 246, share: 0.95 };
// Until v1111 it came in at 24.01, its first drop, only for the lifts and levels. Now its long part: the drop at 153.24, after a break, and the 87 seconds
// that go on from there to the next one. Chosen from what was measured, not heard by whoever wrote this: he says whether it is the better part.
const STRONG_SPOT = STRONG.drops[2];
// It was far quieter than the songs around it (Marcus, 2 Jan: "way more quiet than the other ones … I would tap the volume up 2 times"): two steps on
// a Mac are about 6 dB, so it plays twice as strong beside them. Raised alone it could crackle on its drops, so a Wrapped that can have it plays all
// the rest lower instead (WRAP_LOUD): twice that is still under full, and the song, the plates and the launch keep their balance among themselves.
// Both go through the page's own sound, never through the player's volume, which an iPhone doesn't let a page set.
const STRONG_LOUD = 2, WRAP_LOUD = 0.45;
// For everyone since 30 Dec (Marcus: "my kanye west verson song for evryone go"): who isn't Marcus gets the file from the Worker when their Wrapped
// starts (/api/wrap-song, only with their own key), held in memory only while Exodia is open: never among their songs, in the video or the public repo.
// Feature `strong` in Admin closes it for all others at once; without the file their Wrapped plays its own song.
const strongFor = () => Boolean(view.isAdmin) || featureOn('strong');
let strongShared = null;
const strongGiven = () => (strongShared ||= (async () => {
  const response = syncState.profile ? await fetch('/api/wrap-song', { headers: { 'x-exodia-key': syncState.profile } }) : null, bytes = response?.ok ? await response.arrayBuffer() : null;
  return bytes?.byteLength === STRONG.size ? bytes : null;
})().catch(() => null).then((bytes) => { if (!bytes) strongShared = null; return bytes; }));
const strongThere = ({ sound }) => Boolean(strongFor() && sound?.main && !sound.tune && (APPLE_TOUCH ? sound.own && !sound.synth : sound.other && sound.ac.state === 'running'));
const strongIs = (key) => key.endsWith(`|${STRONG.size}`) || /stronger/i.test(key);
const strongKeys = async () => (await songsDo('readonly', (store) => store.getAllKeys())).filter(strongIs).sort((one, two) => two.endsWith(`|${STRONG.size}`) - one.endsWith(`|${STRONG.size}`));
/* where the drop is in it: the first hit of the bass after a second and a half without any, between 18 and 30 s; null when it isn't there */
const strongDrop = (sound) => {
  const { sampleRate: rate } = sound, wave = sound.getChannelData(0), step = Math.round(rate / 100), soft = 1 - Math.exp(-2 * Math.PI * 110 / rate); let a = 0, b = 0, c = 0, d = 0, still = 0;
  for (let at = Math.round(18 * rate); at + step < Math.min(wave.length, 30 * rate); at += step) {
    let sum = 0; for (let i = at; i < at + step; i += 1) { a += (wave[i] - a) * soft; b += (a - b) * soft; c += (b - c) * soft; d += (c - d) * soft; sum += d * d; }
    const loud = Math.sqrt(sum / step); if (loud > 0.05 && still >= 150) return at / rate - 0.01; still = loud < 0.025 ? still + 1 : 0;
  }
  return null;
};
/* the part of it the Wrap needs, out of his songs: { sound, shift }, or null. An MP3 can be cut anywhere; anything else is read whole */
const strongRead = async (ac, only = null) => {
  for (const key of only ? [only] : await strongKeys()) try {
    const { bytes } = await songsDo('readonly', (store) => store.get(key)), whole = () => ac.decodeAudioData(bytes.slice(0));
    const sound = bytes.byteLength === STRONG.size ? await ac.decodeAudioData(bytes.slice(0, Math.round(bytes.byteLength * STRONG.share))).catch(whole) : await whole(), drop = strongDrop(sound);
    if (drop !== null && sound.duration > STRONG.end) return { sound, shift: drop - STRONG.drops[0], key };
  } catch { /* the next one */ }
  return null;
};
/* the same part out of the file everyone else is given */
const strongPart = async (ac) => {
  const bytes = await strongGiven(); if (!bytes) return null;
  const sound = await ac.decodeAudioData(bytes.slice(0, Math.round(bytes.byteLength * STRONG.share))), drop = strongDrop(sound);
  return drop !== null && sound.duration > STRONG.end ? { sound, shift: drop - STRONG.drops[0] } : null;
};
/* whether a song of his is it, asked once for each while Exodia is open: the Music page shows it before he plays his Wrapped */
const STRONG_HEARD = 'exodia.strongHeard', STRONG_LAST = 'exodia.strongLast';
const strongKnown = new Map();
const strongFits = (key) => { if (!strongKnown.has(key)) strongKnown.set(key, strongRead(new OfflineAudioContext(1, 1, 44100), key).then(Boolean, () => false)); return strongKnown.get(key); };
/* ready only once it has really sounded here, on this device; and when it stayed out of the last Wrapped, that is said */
const strongBy = (song) => { song.by = !song.fits ? 'Your own song, not in your Wrapped' : kept(STRONG_HEARD) !== song.key ? 'Play it here once for your Wrapped' : kept(STRONG_LAST) ? `Didn't start in your Wrapped at ${kept(STRONG_LAST)}` : 'Ready for your Wrapped'; };
const strongHeard = (song, audio) => { if (!song?.fits || kept(STRONG_HEARD) === song.key || !(audio?.currentTime > 1) || !(musicHears()?.loud > 0.02)) return; keep(STRONG_HEARD, song.key); strongBy(song); musicDraw(); };
const strongSay = (song) => {
  if (!song?.key || song.fits !== undefined || !view.isAdmin || !wrapOn() || !strongIs(song.key)) return;
  song.fits = null; song.by = 'Looking if it fits your Wrapped'; (song.stored || songsDo('readonly', (store) => store.getKey(song.key))).then(() => strongFits(song.key)).catch(() => false).then((fits) => {
    song.fits = fits; strongBy(song); if (!music) return; musicDraw();
    const at = music.found?.indexOf(song) ?? -1, line = at >= 0 && music.over.querySelector(`.musicFound [data-at="${at}"] .musicName span`); if (line) line.textContent = song.by;
  });
};
/* it answers as the Wrap's own player does, so everything that asks where the song is can ask it too */
const strongPlayer = (ac, { sound, shift }, out) => {
  let one = null, began = 0, spot = 0;
  return {
    error: null, get duration() { return sound.duration - shift; }, get paused() { return !one; },
    get currentTime() { return one ? spot + ac.currentTime - began : spot; }, set currentTime(to) { spot = Math.max(0, to); },
    play() { if (!one) { one = ac.createBufferSource(); one.buffer = sound; one.connect(out); one.onended = () => { one = null; }; began = ac.currentTime; one.start(0, Math.max(0, spot + shift)); } return Promise.resolve(); },
    pause() { if (!one) return; spot += ac.currentTime - began; const was = one; one = null; was.onended = null; was.stop(); was.disconnect(); },
    removeAttribute() { this.pause(); }
  };
};
const strongReady = (sound) => {
  if (!strongFor() || !sound?.main) return sound;
  const { ac, main } = sound; sound.most = WRAP_LOUD; if (!sound.muted) sound.all.gain.value = WRAP_LOUD;
  if (APPLE_TOUCH) { strongFetch(true).catch(() => {}).then(strongBlob).then((own) => { if (brief?.sound === sound) sound.own = own; else if (own) URL.revokeObjectURL(own.src); }).catch(() => {}); return sound; }
  (view.isAdmin ? strongRead(ac) : strongPart(ac)).then((found) => { if (!found || brief?.sound !== sound) return; sound.loud = ac.createGain(); sound.loud.connect(main); sound.other = strongPlayer(ac, found, sound.loud); }).catch((why) => console.warn('own song', why));
  return sound;
};
/* One song goes over into the other, both heard for a moment and neither ever cut (Marcus, 29 Dec: "it feels choppy now"). SONG_OVER: how long that
   takes, ms, until the new one carries it. `lead` ms before its first drop; true when it is heard */
const SONG_OVER = 2600;
const strongOn = async (mine, lead) => {
  const { sound } = mine; if (!sound?.main || sound.tune || !strongFor()) return false;
  if (APPLE_TOUCH) return strongSwap(mine, lead);
  if (!sound.other || sound.ac.state !== 'running') { if (sound.other || (await strongKeys().catch(() => [])).length) strongTold(sound, 0, sound.other ? 2 : 1); return false; }
  const { audio, other, loud, bed, synth, ac } = sound, now = ac.currentTime;
  clearTimeout(sound.resting); other.currentTime = STRONG_SPOT - lead / 1000; other.play();
  loud.gain.cancelScheduledValues(now); loud.gain.setValueAtTime(0.0001, now); loud.gain.setTargetAtTime(STRONG_LOUD, now, 0.9);
  bed.gain.setTargetAtTime(0.0001, now + 0.3, 0.7); setTimeout(() => { if (!sound.tune) return; soundStop(audio); synth?.stop(); }, 4500);
  Object.assign(sound, { audio: other, first: audio, tune: STRONG, beat: synth, synth: null }); soundMain(sound, 1, 0.3); return true;
};
/* what happened at the switch, without a word of his: how 1 heard, 0 not; why 1 it wasn't read, 5 it isn't on this device, 2 the sound stood still, 3 it wouldn't play, 4 it played
   without a sound; c the context (0 stopped, 1 running, 2 interrupted), t how long it took, ms */
const strongTold = (sound, how, why, took = 0) => {
  const state = { suspended: 0, running: 1, interrupted: 2 }[sound.ac.state] ?? 3; keep(STRONG_LAST, how ? '' : new Date().toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' }));
  noteUse('pace', `v${installedVersion()} song n${how} y${why} c${state} t${Math.round(took)} i${innerWidth}`); sendUse();
};
/* the file itself, ready to be given to the player */
const strongBlob = async () => {
  if (!view.isAdmin) { const bytes = await strongGiven(); return bytes && { src: URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' })), shift: 0 }; }
  const [key] = await strongKeys(); if (!key) return null;
  const { bytes, type } = await songsDo('readonly', (store) => store.get(key)), found = bytes.byteLength === STRONG.size ? { shift: 0 } : await strongRead(new OfflineAudioContext(1, 1, 44100), key);
  return found && { src: URL.createObjectURL(new Blob([bytes], { type: type || 'audio/mpeg' })), shift: found.shift };
};
const strongSounds = (probe) => { const wave = new Float32Array(probe.fftSize); probe.getFloatTimeDomainData(wave); return wave.some((one) => Math.abs(one) > 0.01); };
/* the one player goes over to his song: down, the other file, up. True once it is really heard; if not within two seconds the Wrap's song is back */
const strongSwap = async (mine, lead) => {
  const { sound } = mine, { audio, bed, ac, own, synth } = sound; if (!own) { strongTold(sound, 0, (await strongKeys().catch(() => [])).length ? 1 : 5); return false; }
  if (synth || !audio) return false;
  const late = lead / 1000 - 0.6, spot = Math.max(0, STRONG_SPOT + own.shift - late), began = performance.now(); let why = 3;
  bed.gain.cancelScheduledValues(ac.currentTime); bed.gain.setTargetAtTime(0.0001, ac.currentTime, 0.12); await briefWait(mine, 500); clearTimeout(sound.resting);
  sound.swap = own; audio.pause(); audio.src = `${own.src}#t=${spot}`; if (ac.state !== 'running') ac.resume?.().catch(() => {});
  let plays = false; const yes = () => { plays = true; }; audio.play().then(yes, () => {}); audio.addEventListener('playing', yes, { once: true }); /* also when you paused just then */
  const till = performance.now() + 2000; let heard = false, put = false;
  try {
    while (!heard && performance.now() < till) { await briefWait(mine, 40); if (!plays) continue; if (!put) { put = true; if (Math.abs(audio.currentTime - spot) > 0.5) audio.currentTime = spot; } why = ac.state !== 'running' ? 2 : 4; heard = audio.currentTime > spot + 0.02 && strongSounds(sound.probe); }
  } catch (left) { if (brief === mine) { strongBack(sound, songNext(mine) - 4); soundOn(sound, 0.8); } throw left; }
  strongTold(sound, heard ? 1 : 0, heard ? 0 : why, performance.now() - began);
  if (!heard) { strongBack(sound, songNext(mine) - lead / 1000); return false; }
  sound.tune = STRONG; bed.gain.cancelScheduledValues(ac.currentTime); bed.gain.setTargetAtTime(STRONG_LOUD, ac.currentTime, 0.18); soundMain(sound, 1, 0.3); return true;
};
/* the player has the Wrap's song again, from there, and it comes up as soon as it is heard */
const strongBack = (sound, spot) => {
  const { audio, bed, ac } = sound; Object.assign(sound, { tune: null, swap: null }); bed.gain.cancelScheduledValues(ac.currentTime); bed.gain.setValueAtTime(0.0001, ac.currentTime);
  let up = false; const rise = () => { if (up || sound.tune || sound.swap || ac.state === 'closed') return; up = true; const now = ac.currentTime; bed.gain.cancelScheduledValues(now); bed.gain.setTargetAtTime(1, now, 0.35); };
  audio.addEventListener('playing', rise, { once: true }); setTimeout(rise, 2500); audio.pause(); audio.src = `/api/aura-song#t=${spot.toFixed(2)}`; audio.play().catch(() => {});
};
/* back to the Wrap's song in the same way, in the quiet before the drop that is next in it: that one falls SONG_OVER from now, on the totals */
const strongOff = (mine) => {
  const { sound } = mine; if (!sound?.tune) return;
  if (sound.swap) { const { bed, ac } = sound; sound.tune = null; bed.gain.cancelScheduledValues(ac.currentTime); bed.gain.setTargetAtTime(0.0001, ac.currentTime, 0.12); const back = () => { if (mine.hushed) setTimeout(back, 100); else if (brief === mine && sound.swap) strongBack(sound, songBack(mine) + 0.5); }; setTimeout(back, 450); return; /* never in the middle of a pause */ }
  const { first, other, loud, bed, ac, beat } = sound; Object.assign(sound, { audio: first, tune: null });
  if (beat) sound.synth = auraSynth(ac, bed); else if (!first.error && first.duration > SONG.end) first.currentTime = songBack(mine);
  let over = false; const cross = () => { if (over || sound.tune || ac.state === 'closed') return; over = true; const now = ac.currentTime; bed.gain.cancelScheduledValues(now); bed.gain.setTargetAtTime(1, now, 0.8); loud.gain.setTargetAtTime(0.0001, now + 0.2, 0.7); setTimeout(() => { if (!sound.tune) other.pause(); }, 4500); };
  first.addEventListener('playing', cross, { once: true }); setTimeout(cross, beat ? 0 : 1200); soundOn(sound, 0.3); /* the one goes only once the other is really there */
};
/* the drop that comes after what was already heard: the second, or the third when "You locked in" took that one */
const songNext = (mine) => SONG.drops[mine.dropped ? 2 : 1];
/* where it comes back after his own song: in the quiet that carries "One more thing" to your twin on the third drop, else just before the totals */
const songBack = (mine) => { const twin = mine.scenes?.[mine.at + 1]?.part === 'twin' && yourTwin(mine); return twin ? SONG.drops[2] - twinLead(twin) / 1000 : songNext(mine) - SONG_OVER / 1000; };
/* it can also come by itself: Claude puts it in his own storage at Cloudflare, only his key reads it there, and it then stands among his songs */
const strongFetch = async (now = false) => {
  if (!view.isAdmin || !musicOn() || !wrapOn() || (brief && !now) || (await strongKeys()).length) return;
  const response = await fetch(`/api/note-file?id=${STRONG.file}`, { headers: { 'x-exodia-key': syncState.profile } }); if (!response.ok) return;
  const file = await response.blob(); if (file.size === STRONG.size) await songsKeep({ key: `${STRONG.name}|${STRONG.size}`, name: STRONG.name }, new Blob([file], { type: 'audio/mpeg' }));
};
setTimeout(() => strongFetch().catch(() => {}), 15000);

'use strict';
// The song leads (Marcus, 29 Dec: "Just have the song, the whole thing … make it timing well. You know the good timing zones. You know in Train
// Together, when there's 3 people, the timing ahead, people appear … the first person appears, the second, the third"): it plays from its first
// second to its last, never moved or stopped, and what you see waits for it. Its three drops get the three biggest moments, words and pictures
// change on its bars. Every wait is worked out from where the song is right then, so a scene that is skipped or a slow phone never throws the rest
// off. The brief is shorter: it plays the song from its first second too, and its first big moment falls on the first drop. Without the song (no net) everything takes its usual time.
// The Wrap played all of it from v1053 to v1062. Marcus, 29 Dec: "Something was better the way you didn't have to wait for the song, the whole song."
// Now it is cut as in v1016 (46-wrap.js): the first drop is you, grown; it rests while you lock in; the second drop is your first level up.
// Measured in the song itself: a bar in seconds and one of its first beats, the drops, and its last hit; after that it rings out. It is quiet from
// 116.5 to the second drop, as long as before the first, and from 240.2 to the third.
const SONG = { bar: 2.4255, one: 160.15, drops: [40.4, 160.15, 276.55], end: 354.1 };
/* which song is heard right now: every beat and drop below is that one's */
const songTune = (mine) => mine.sound?.tune || SONG;
const songNow = (mine) => { const { audio, synth, main } = mine.sound || {}; return main && audio && !synth && !audio.error && !audio.paused && audio.duration > songTune(mine).end ? audio.currentTime : null; };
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
  while (to - from < ms * 0.75 / 1000) to += grid;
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
// his own songs on the Music page (41-music.js), kept on his device and never in this repo; it is known by its size. It takes over from the first PR:
// a PR on each bar, its first drop is the light over the first level that went up, the next level comes on half a bar, and Exodia on the hit after its
// break. Then the Wrap's song is back on its own second drop. Not on this device, or not allowed to play: the Wrap's song goes on as without it.
// Measured in the file: 104 beats a minute, silent bass from 22.0 to the drop at 24.01, a break from 31.7 to the hit at 33.24.
const STRONG = { size: 6392404, file: 'letter-7f709e093ecc', name: 'Stronger', bar: 2.3078, one: 24.01, drops: [24.01, 33.24, 153.24, 240.06], end: 260 };
const strongKey = async () => (await songsDo('readonly', (store) => store.getAllKeys())).find((key) => key.endsWith(`|${STRONG.size}`));
/* made ready in the tap that starts the Wrap, silent: a phone lets no new player begin later */
const strongReady = (sound) => {
  if (!view.isAdmin || !sound?.main) return sound;
  try {
    const audio = new Audio(), loud = sound.ac.createGain(); sound.other = audio; sound.loud = loud;
    sound.ac.createMediaElementSource(audio).connect(loud); loud.connect(sound.main); audio.src = MUSIC_HUSH; audio.play().catch(() => {});
    (async () => {
      const key = await strongKey(); if (!key) return;
      const { bytes, type } = await songsDo('readonly', (store) => store.get(key)); if (brief?.sound !== sound) return;
      audio.preload = 'auto'; audio.addEventListener('canplay', () => { sound.strong = audio.duration > STRONG.end; }, { once: true });
      sound.kept = URL.createObjectURL(new Blob([bytes], { type: type || 'audio/mpeg' })); audio.src = sound.kept; audio.load();
    })().catch(() => {});
  } catch { /* without it */ }
  return sound;
};
/* `lead` ms before its first drop, once the song before it is silent; true when it is heard */
const strongOn = async (mine, lead) => {
  const { sound } = mine; if (!sound?.strong || sound.synth || sound.tune || sound.other.error) return false;
  const { audio, other } = sound;
  if (!audio.paused) { soundRest(sound, 0.2); await briefWait(mine, 1150); }
  clearTimeout(sound.resting); audio.pause(); other.currentTime = Math.max(0, STRONG.drops[0] - lead / 1000);
  const plays = await Promise.race([other.play().then(() => true, () => false), new Promise((done) => { setTimeout(() => done(false), 1500); })]);
  if (brief !== mine || !plays) { other.pause(); if (brief !== mine) throw GONE; return false; }
  Object.assign(sound, { audio: other, first: audio, tune: STRONG }); soundOn(sound, 0.12); return true;
};
/* back to the Wrap's song: it comes in under the last bar and its drop falls where the next bar would */
const strongOff = (mine) => {
  const { sound } = mine; if (!sound?.tune) return;
  const { first, other, loud, ac } = sound; Object.assign(sound, { audio: first, tune: null });
  if (!first.error && first.duration > SONG.end) first.currentTime = SONG.drops[1] - 0.6;
  loud.gain.setValueAtTime(1, ac.currentTime); loud.gain.setTargetAtTime(0.0001, ac.currentTime + 0.5, 0.05); setTimeout(() => other.pause(), 900); soundOn(sound, 0.12);
};
/* it can also come by itself: Claude puts it in his own storage at Cloudflare, only his key reads it there, and it then stands among his songs */
const strongFetch = async () => {
  if (!view.isAdmin || !musicOn() || !wrapOn() || brief || await strongKey()) return;
  const response = await fetch(`/api/note-file?id=${STRONG.file}`, { headers: { 'x-exodia-key': syncState.profile } }); if (!response.ok) return;
  const file = await response.blob(); if (file.size === STRONG.size) await songsKeep({ key: `${STRONG.name}|${STRONG.size}`, name: STRONG.name }, new Blob([file], { type: 'audio/mpeg' }));
};
setTimeout(() => strongFetch().catch(() => {}), 15000);

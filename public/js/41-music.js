'use strict';
// Music (Marcus, 28 Dec: "instead of being in Spotify, be inside Exodia, and then we will see the sand move", "the sound needs to look
// cleaner, cooler"). One page over Exodia: the plate of sand (sandOn, 37-brief), and under it what is playing. Two ways to play:
//   Exodia: your own songs, picked once from your files and kept on this device, or half a minute of any song (Apple's open search, as
//   in the brief). The sand gets the song's exact sound from the player itself, also in headphones. Never through the microphone (Marcus,
//   28 Dec: "I don't like using the mic for this, find a real solution").
//   Spotify: the remote for the Spotify that plays on your phone, computer or speaker: play, pause, back, next, another song, a playlist.
// Spotify's songs are locked for every app and its rules (developer.spotify.com/policy) forbid analysing them or tying pictures to them, and
// steering by gestures; its name and a link stand beside the song. So nothing of Spotify's reaches the sand: while it plays, the sand goes
// through its own shapes in its own time. In Chrome on a computer it could be caught by sharing the tab's sound; that breaks the same rule
// and could cost him the access, so it isn't built. An iPhone gives no web page the sound of another app at all.
// The key to your Spotify stays on this device (localStorage), never in the repo and never on Exodia's server. Beta `music`.
const musicOn = () => brainOn() && notesOn() && featureOn('music');
const MUSIC_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7" cy="17.500" r="2.800"/><circle cx="17" cy="15.500" r="2.800"/><path d="M9.800 17.500V6.200l10-2v11.300"/></svg>';
const MUSIC_PLAY = '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.300v13.400c0 .8.900 1.300 1.600.8l10-6.700a1 1 0 0 0 0-1.600l-10-6.700c-.7-.5-1.600 0-1.600.8z"/></svg>';
const MUSIC_PAUSE = '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.500" y="5" width="4" height="14" rx="1.200"/><rect x="13.500" y="5" width="4" height="14" rx="1.200"/></svg>';
const MUSIC_NEXT = '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 6.200v11.600c0 .8.900 1.300 1.600.8L15 12.800V18a1 1 0 0 0 2 0V6a1 1 0 0 0-2 0v5.200L6.600 5.400C5.900 4.900 5 5.400 5 6.200z"/></svg>';
const MUSIC_SHUFFLE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h3.500c5 0 6 10 11 10H21M18 14l3 3-3 3M3 17h3.500c1.700 0 2.900-1.100 3.900-2.600M13.600 9.600C14.600 8.100 15.800 7 17.500 7H21M18 4l3 3-3 3"/></svg>';
let music = null; /* { over, sand, from, list, at, ... } while the page is open */

/* ---------- Spotify ---------- */
const SPOTIFY_ID = 'exodia.spotifyId', SPOTIFY_KEY = 'exodia.spotify', SPOTIFY_WAY = 'exodia.spotifyWay';
const SPOTIFY_MAY = 'user-read-playback-state user-modify-playback-state user-read-currently-playing playlist-read-private';
const spotifyBack = () => `${location.origin}/`; /* where Spotify sends you back to: exactly this stands in Spotify's own settings */
const spotifyKey = () => { try { return JSON.parse(localStorage.getItem(SPOTIFY_KEY) || 'null'); } catch { return null; } };
const spotifyKeep = (key) => { try { if (key) localStorage.setItem(SPOTIFY_KEY, JSON.stringify(key)); else localStorage.removeItem(SPOTIFY_KEY); } catch { /* no room: it asks again next time */ } };
const base64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const spotifyConnect = async (id) => {
  const proof = base64url(crypto.getRandomValues(new Uint8Array(48))), state = base64url(crypto.getRandomValues(new Uint8Array(16)));
  const challenge = base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(proof))));
  localStorage.setItem(SPOTIFY_ID, id); localStorage.setItem(SPOTIFY_WAY, JSON.stringify({ proof, state, at: Date.now() }));
  location.assign(`https://accounts.spotify.com/authorize?${new URLSearchParams({ client_id: id, response_type: 'code', redirect_uri: spotifyBack(), code_challenge_method: 'S256', code_challenge: challenge, state, scope: SPOTIFY_MAY })}`);
};
const spotifyToken = async (what) => {
  const response = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: localStorage.getItem(SPOTIFY_ID) || '', ...what }) });
  const said = await response.json().catch(() => ({}));
  if (!response.ok) { if (said.error === 'invalid_grant') spotifyKeep(null); throw new Error(said.error_description || said.error || `Spotify ${response.status}`); }
  spotifyKeep({ token: said.access_token, until: Date.now() + (said.expires_in - 60) * 1000, again: said.refresh_token || spotifyKey()?.again });
  return said.access_token;
};
let spotifyAsking = null; /* one renewal at a time: a key used twice stops working */
const spotifyOpenKey = () => {
  const key = spotifyKey(); if (!key) return Promise.reject(new Error('off'));
  if (key.until > Date.now()) return Promise.resolve(key.token);
  spotifyAsking ||= spotifyToken({ grant_type: 'refresh_token', refresh_token: key.again }).finally(() => { spotifyAsking = null; });
  return spotifyAsking;
};
let spotifyRest = 0; /* Spotify asked for a pause until then */
const spotify = async (path, method = 'GET', body = null) => {
  if (Date.now() < spotifyRest) throw Object.assign(new Error('Spotify asks for a short pause'), { status: 429 });
  const response = await fetch(`https://api.spotify.com/v1/${path}`, { method, headers: { authorization: `Bearer ${await spotifyOpenKey()}`, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(9000) });
  if (response.status === 429) spotifyRest = Date.now() + Math.min(120, Number(response.headers.get('retry-after')) || 5) * 1000;
  if (response.status === 401) { const key = spotifyKey(); if (key) spotifyKeep({ ...key, until: 0 }); }
  const said = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw Object.assign(new Error(said?.error?.message || `Spotify ${response.status}`), { status: response.status, reason: said?.error?.reason });
  return said;
};
const spotifyOf = (item) => item && ({ id: item.id, uri: item.uri, name: item.name, by: (item.artists || []).map(({ name }) => name).join(', ') || item.show?.name || '', cover: ((item.album || item.show || item).images || []).at(-1)?.url || '', big: ((item.album || item.show || item).images || [])[0]?.url || '', link: item.external_urls?.spotify || 'https://open.spotify.com', ms: item.duration_ms || 0, album: item.album?.uri });
/* what plays right now, asked again as it ends and every few seconds while the page is in sight */
const spotifyLook = async (soon = 0) => {
  const mine = music; if (!mine) return;
  clearTimeout(mine.look);
  if (mine.from !== 'spotify' || !spotifyKey()) return;
  const again = (ms) => { if (music === mine) { clearTimeout(mine.look); mine.look = setTimeout(spotifyLook, ms); } };
  if (soon) { again(soon); return; }
  if (document.hidden) return; /* back in sight it asks at once */
  const asked = mine.asked = {};
  try {
    const now = await spotify('me/player');
    if (music !== mine || mine.asked !== asked) return;
    mine.away = false;
    mine.spot = now?.item ? { ...spotifyOf(now.item), on: now.is_playing, shuffle: Boolean(now.shuffle_state), at: now.progress_ms || 0, seen: performance.now(), device: now.device?.name || '', kind: now.device?.type || '' } : null;
    mine.said = now?.item ? '' : 'Nothing plays. Start a song in Spotify, then it shows here.';
    const left = mine.spot?.on && mine.spot.ms ? mine.spot.ms - mine.spot.at + 400 : Infinity;
    again(Math.min(left, mine.spot?.on ? 5000 : 9000));
  } catch (why) {
    if (music !== mine || mine.asked !== asked) return;
    if (!spotifyKey()) { mine.spot = null; mine.said = ''; } else { mine.said = musicWhy(why); again(why.status === 429 ? Math.max(5000, spotifyRest - Date.now()) : 12000); }
  }
  musicDraw();
};
const musicWhy = (why) => (why.reason === 'PREMIUM_REQUIRED' ? 'Spotify only lets Premium be steered from here.' : why.status === 404 ? 'Spotify sleeps. Open it once and press play, then it works from here.' : why.status === 429 ? 'Spotify asks for a short pause.' : why.status === 403 ? 'Spotify doesn\'t allow that for this song.' : !navigator.onLine ? 'No connection right now.' : 'Spotify didn\'t answer. It tries again by itself.');
const spotifyDo = async (path, method, body, soon = 450) => {
  const mine = music; mine.asked = null; /* an answer on its way is from before this tap */
  try { await spotify(path, method, body); if (music === mine) { mine.said = ''; spotifyLook(soon); } } catch (why) { if (music === mine) { mine.said = musicWhy(why); musicDraw(); spotifyLook(2500); } }
};
/* back from Spotify's own page with a yes or a no */
const spotifyReturn = async () => {
  const back = new URLSearchParams(location.search), state = back.get('state'); if (!state || !(back.has('code') || back.has('error'))) return;
  let way = null; try { way = JSON.parse(localStorage.getItem(SPOTIFY_WAY) || 'null'); } catch { /* not ours */ }
  if (!way || way.state !== state) return;
  await new Promise((done) => addEventListener('DOMContentLoaded', done, { once: true })); /* a quick answer came before the rest of the app was there, and the page never opened (29 Dec) */
  localStorage.removeItem(SPOTIFY_WAY); history.replaceState(history.state, '', `${location.pathname}${location.hash}`);
  let said = back.has('error') ? 'Spotify was not connected.' : '';
  if (!said) try { await spotifyToken({ grant_type: 'authorization_code', code: back.get('code'), redirect_uri: spotifyBack(), code_verifier: way.proof }); } catch (why) { said = `Spotify said: ${why.message}`; }
  keep('exodia.musicFrom', 'spotify');
  const show = () => { if (veilBusy || !document.querySelector('.dock')) { setTimeout(show, 120); return; } if (!musicOn()) return; musicOpen(); if (said) { music.said = said; musicDraw(); } };
  show();
};

/* ---------- Exodia's own ---------- */
const MUSIC_HUSH = `data:audio/wav;base64,${btoa(`${atob('UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAAA=')}${'\x80'.repeat(400)}`)}`; /* a twentieth of a second of nothing */
let musicPlayer = null; /* { ac, audio, ear, heard }: made in a tap, as the phone wants it, and kept */
const musicEar = () => {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older phones */ }
  if (!musicPlayer) {
    const ac = new (window.AudioContext || window.webkitAudioContext)(), audio = new Audio(), ear = ac.createAnalyser();
    ear.fftSize = 2048; ear.smoothingTimeConstant = 0.35; ac.createMediaElementSource(audio).connect(ear); ear.connect(ac.destination);
    musicPlayer = { ac, audio, ear, heard: new Uint8Array(ear.frequencyBinCount) };
    for (const type of ['play', 'pause', 'ended']) audio.addEventListener(type, () => { if (type === 'ended' && music?.from === 'exodia' && !music.wait && music.list[music.at]?.src === audio.src && music.at < music.list.length - 1) musicSong(music.at + 1); else musicDraw(); });
  }
  musicPlayer.ac.resume?.().catch(() => {});
  if (!musicPlayer.audio.src) { musicPlayer.audio.src = MUSIC_HUSH; musicPlayer.audio.play().catch(() => {}); } /* the tap's yes to sound, for the song that is still on its way */
  return musicPlayer;
};
const musicKept = { list: [], at: -1 }; /* what you played here, as long as Exodia is open */
const musicSong = async (at) => {
  const mine = music, song = mine.list[at]; if (!song) return;
  const { audio } = musicEar();
  mine.at = musicKept.at = at; mine.said = ''; mine.wait = song; audio.pause(); musicDraw();
  try {
    if (song.blob) { song.src = URL.createObjectURL(song.blob); song.blob = null; }
    if (!song.src) {
      const response = await timedFetch('/api/song', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ id: song.id }) }, 9000);
      if (!response.ok) throw new Error('none');
      song.src = URL.createObjectURL(await response.blob());
    }
    if (music !== mine || mine.wait !== song) return;
    audio.src = song.src; await audio.play(); musicCount(song);
  } catch (why) { if (music === mine && mine.wait === song && why.name !== 'AbortError') mine.said = why.name === 'NotAllowedError' ? 'Tap play to hear it.' : 'That song could not be played.'; }
  if (music === mine && mine.wait === song) { mine.wait = null; musicDraw(); }
};
// What you play here is counted on this device, for the Wrap (46-wrap.js; Marcus, 28 Dec: "music played"): once a song has played for ten
// seconds. Only the name and how often; Spotify's songs never (its rules).
const PLAYED_KEY = () => `exodia.played.${syncState?.profile || 'new'}`;
const musicPlayed = () => { try { return JSON.parse(localStorage.getItem(PLAYED_KEY()) || '{}'); } catch { return {}; } };
const musicCount = (song) => {
  const { audio } = musicPlayer, { src } = audio;
  setTimeout(() => {
    if (audio.paused || audio.src !== src) return;
    const all = musicPlayed(), key = `${todayIso().slice(0, 4)}|${song.key || song.id}`, one = all[key] || { name: song.name, by: song.key ? '' : song.by, times: 0 };
    all[key] = { ...one, times: one.times + 1 };
    try { localStorage.setItem(PLAYED_KEY(), JSON.stringify(all)); } catch { /* no room: not counted */ }
  }, 10000);
};
const musicAdd = (songs) => { const mine = music; mine.list.push(...songs); musicSong(mine.list.length - songs.length); };
const musicPicker = Object.assign(document.createElement('input'), { type: 'file', accept: 'audio/*,.mp3,.m4a,.wav,.aac,.flac', multiple: true, hidden: true });
musicPicker.addEventListener('change', () => { const files = [...musicPicker.files]; musicPicker.value = ''; if (music && files.length) { musicFound(null); musicAdd(files.map((file) => { const song = { key: `${file.name}|${file.size}`, name: file.name.replace(/\.\w+$/, '').replace(/_/g, ' '), by: 'Your own song', src: URL.createObjectURL(file) }; song.stored = songsKeep(song, file); return song; })); } });
/* your own songs stay on this device (IndexedDB), picked once; they are never sent anywhere */
const songsBase = () => new Promise((done, not) => { const ask = indexedDB.open('exodia-songs', 1); ask.onupgradeneeded = () => ask.result.createObjectStore('songs', { keyPath: 'key' }); ask.onsuccess = () => done(ask.result); ask.onerror = () => not(ask.error); });
const songsDo = async (mode, what) => { const base = await songsBase(); try { return await new Promise((done, not) => { const turn = base.transaction('songs', mode), ask = what(turn.objectStore('songs')); turn.oncomplete = () => done(ask.result); turn.onabort = turn.onerror = () => not(turn.error); }); } finally { base.close(); } };
const songsKeep = async ({ key, name }, file) => {
  try { const bytes = await file.arrayBuffer(); await songsDo('readwrite', (store) => store.put({ key, name, at: Date.now(), type: file.type, bytes })); navigator.storage?.persist?.().catch(() => {}); } catch { if (music) { music.said = 'No room to keep that song here. It plays now, but is gone when Exodia closes.'; musicDraw(); } }
};
const songsMine = async () => { try { const names = await songsDo('readonly', (store) => store.getAll()); return names.sort((one, two) => two.at - one.at).map(({ key, name, type, bytes }) => ({ key, name, by: 'Your own song', blob: new Blob([bytes], { type }) })); } catch { return []; } };

const musicHears = () => (music?.from === 'exodia' && musicPlayer && !musicPlayer.audio.paused && !music.wait ? earHeard(musicPlayer.ear, musicPlayer.heard) : null);

/* ---------- the page ---------- */
const musicBit = (action, icon, label, more = '') => `<button class="iconBtn" data-music="${action}" aria-label="${label}"${more}>${icon}</button>`;
const musicOpen = () => {
  if (music || !musicOn() || brief) return;
  document.activeElement?.blur?.(); handsStop(); tiltStop(); lookStop();
  const over = document.createElement('div'); over.className = 'music'; over.setAttribute('role', 'dialog'); over.setAttribute('aria-label', 'Music');
  over.innerHTML = `<div class="musicTop"><label class="musicFind">${ICONS.search}<input type="text" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Find a song" aria-label="Find a song"></label>${musicBit('close', ICONS.close, 'Close')}</div>
    <div class="musicRoom"></div><div class="musicFound" hidden></div>
    <div class="musicLow"><div class="musicSaid" aria-live="polite"></div><div class="musicNow"></div><div class="musicLine"><i></i></div><div class="musicKeys"></div>
    <div class="segment musicFrom">${['exodia', 'spotify'].map((from) => `<button class="segmentOption" data-music="from" data-from="${from}">${from === 'spotify' ? 'Spotify' : 'Exodia'}</button>`).join('')}<span class="segmentKnob" aria-hidden="true"></span></div></div>`;
  document.body.append(over, musicPicker);
  music = { over, from: kept('exodia.musicFrom') === 'spotify' ? 'spotify' : 'exodia', list: musicKept.list, at: musicKept.at, spot: null, said: '', find: '', drawn: {} };
  musicDraw(); barPaint(barColour());
  const room = over.querySelector('.musicRoom');
  music.sand = sandOn(over, { hears: musicHears, follows: true, room: () => { const box = room.getBoundingClientRect(); return { top: box.top, left: box.left, wide: box.width, high: box.height }; } });
  musicDraw();
  requestAnimationFrame(() => over.classList.add('on'));
  const step = () => { if (music?.over !== over) return; musicStep(); music.frame = setTimeout(step, 250); }; step();
  if (musicPlayer && !musicPlayer.audio.paused) musicEar();
  spotifyLook();
};
const musicClose = () => {
  if (!music) return;
  const { over, sand, look, frame, finding } = music; clearTimeout(look); clearTimeout(frame); clearTimeout(finding); music = null;
  musicPlayer?.audio.pause(); document.activeElement?.blur?.();
  if (sand) sandOff(sand); over.classList.remove('on'); over.inert = true; setTimeout(() => over.remove(), 420);
  barTint();
};
/* a piece is only drawn anew when it changed: nothing blinks and no tap falls on something that is just being replaced */
const musicPut = (what, html) => { if (music.drawn[what] === html) return; music.drawn[what] = html; music.over.querySelector(what).innerHTML = html; };
const musicOnNow = () => (music.from === 'spotify' ? Boolean(music.spot?.on) : Boolean(music.wait || (musicPlayer && music.at >= 0 && !musicPlayer.audio.paused)));
const musicDraw = () => {
  if (!music) return;
  music.sand?.worker.postMessage({ follows: !(music.from === 'spotify' && music.spot?.on) });
  if (music.from !== 'spotify') strongSay(music.list[music.at]); /* does it play in his Wrapped (52-song.js) */
  const { over, from, spot } = music, far = from === 'spotify', shut = far && !spotifyKey(), song = far ? spot : music.list[music.at], on = musicOnNow();
  for (const one of over.querySelectorAll('.musicFrom .segmentOption')) one.setAttribute('aria-pressed', String(one.dataset.from === from));
  over.querySelector('.segmentKnob').classList.toggle('on', far); over.classList.toggle('shut', shut);
  musicPut('.musicSaid', music.said ? `<p>${esc(music.said)}</p>` : '');
  if (shut) musicPut('.musicNow', `<form class="musicJoin"><p>Steer your Spotify from here. Paste the Client ID from Spotify's developer page, once on each device.</p><div><input type="text" name="id" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Client ID" aria-label="Client ID" value="${esc(localStorage.getItem(SPOTIFY_ID) || '')}"><button class="textBtn clay" type="submit">Connect</button></div></form>`);
  else {
    const cover = song?.big || song?.cover, words = song ? `<b>${esc(song.name)}</b><span>${esc(song.by)}</span>` : `<b>${far ? 'Your Spotify' : 'Pick a song'}</b><span>${far ? 'Waiting for a song' : 'Find one above, or add your own with +'}</span>`;
    musicPut('.musicNow', `<div class="musicCover">${cover ? `<img src="${esc(cover)}" alt="">` : MUSIC_ICON}</div><p class="musicName">${words}</p>${song?.link ? `<a class="musicLink" href="${esc(song.link)}" target="_blank" rel="noopener">${far ? 'Spotify' : 'Apple Music'}</a>` : ''}`);
  }
  const none = shut || (!song && !far) ? ' disabled' : '';
  musicPut('.musicKeys', `${musicBit('lists', ICONS.menu, far ? 'Your playlists' : 'Your songs', shut ? ' disabled' : '')}${musicBit('back', MUSIC_NEXT.replace('<svg', '<svg class="turned"'), 'Back', none)}<button class="iconBtn musicPlay" data-music="play" aria-label="${on ? 'Pause' : 'Play'}"${none}>${on ? MUSIC_PAUSE : MUSIC_PLAY}</button>${musicBit('next', MUSIC_NEXT, 'Next', !far && music.at >= music.list.length - 1 ? ' disabled' : none)}${far ? musicBit('shuffle', MUSIC_SHUFFLE, song?.shuffle ? 'Shuffle off' : 'Shuffle', ` aria-pressed="${Boolean(song?.shuffle)}"${none}`) : musicBit('file', ICONS.plusThin, 'Add your own songs')}`);
  musicStep();
};
/* how far the song is */
const musicStep = () => {
  const line = music.over.querySelector('.musicLine i'), { spot, from } = music, audio = musicPlayer?.audio;
  const far = from === 'spotify' ? (spot?.ms ? Math.min(1, (spot.at + (spot.on ? performance.now() - spot.seen : 0)) / spot.ms) : 0) : music.at >= 0 && !music.wait && audio?.duration > 0.5 ? audio.currentTime / audio.duration : 0;
  line.style.transform = `scaleX(${far.toFixed(4)})`;
  if (from !== 'spotify') strongHeard(music.list[music.at], audio);
};
/* songs under the field, over the sand: what you search for, or your playlists */
const musicFound = (list, empty = '') => {
  const box = music.over.querySelector('.musicFound'); music.found = list; if (music.from !== 'spotify') list?.forEach(strongSay);
  box.hidden = !list; box.innerHTML = !list ? '' : list.length ? list.map((song, at) => `<button data-music="pick" data-at="${at}"><span class="musicCover">${song.cover ? `<img src="${esc(song.cover)}" alt="" loading="lazy">` : MUSIC_ICON}</span><span class="musicName"><b>${esc(song.name)}</b><span>${esc(song.by)}</span></span></button>`).join('') : `<p>${esc(empty)}</p>`;
};
const musicSearch = async (words) => {
  const mine = music, from = mine.from, still = () => music === mine && mine.find === words && mine.from === from;
  try {
    let list = [];
    if (from === 'spotify') list = ((await spotify(`search?${new URLSearchParams({ q: words, type: 'track', limit: '8' })}`)).tracks?.items || []).map(spotifyOf);
    else { const response = await timedFetch('/api/song', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ find: words }) }, 9000); if (!response.ok) throw new Error('none'); list = (await response.json()).songs || []; }
    if (still()) musicFound(list, 'No song by that name');
  } catch (why) { if (still()) musicFound([], from === 'spotify' ? musicWhy(why) : 'The search didn\'t answer. Try once more.'); }
};
const musicPick = (song) => {
  const field = music.over.querySelector('.musicFind input'); field.value = ''; music.find = ''; field.blur(); if (music.from === 'spotify') musicFound(null);
  if (music.from === 'exodia') {
    /* one of your own: the others go on after it */
    if (song.blob) { const list = music.found, at = list.indexOf(song), was = music.list.length; music.list.push(...list.slice(at)); musicFound(null); musicSong(was); } else { musicFound(null); musicAdd([{ ...song }]); }
    return;
  }
  music.said = '';
  if (song.off) { spotifyKeep(null); localStorage.removeItem(SPOTIFY_ID); clearTimeout(music.look); music.spot = null; musicDraw(); return; }
  if (song.list) { spotifyDo('me/player/play', 'PUT', { context_uri: song.uri }, 700); return; }
  music.spot = { ...song, on: true, at: 0, seen: performance.now(), device: music.spot?.device || '', kind: music.spot?.kind || '' }; musicDraw();
  spotifyDo('me/player/play', 'PUT', song.album ? { context_uri: song.album, offset: { uri: song.uri } } : { uris: [song.uri] }, 700); /* the album goes on after it, as in Spotify */
};
const MUSIC_DO = {
  open: musicOpen, close: musicClose,
  file: () => { musicEar(); musicPicker.click(); },
  from: ({ from }) => { if (music.from === from) return; keep('exodia.musicFrom', from); musicPlayer?.audio.pause(); Object.assign(music, { from, said: '', find: '' }); music.over.querySelector('.musicFind input').value = ''; musicFound(null); musicDraw(); spotifyLook(); },
  lists: async () => {
    const mine = music; if (mine.found) { musicFound(null); return; }
    if (mine.from === 'exodia') { const list = await songsMine(); if (music === mine && mine.from === 'exodia') musicFound(list, 'Add songs from your files with the +. They stay here.'); return; }
    try { const { items = [] } = await spotify('me/playlists?limit=30'); if (music === mine && mine.from === 'spotify') musicFound(items.filter(Boolean).map((one) => ({ ...spotifyOf(one), by: 'Playlist', list: true })).concat({ name: 'Disconnect Spotify', by: 'On this device', off: true })); } catch (why) { if (music === mine) { mine.said = musicWhy(why); musicDraw(); } }
  },
  play: () => {
    if (music.from === 'spotify') { const { spot } = music, on = Boolean(spot?.on); if (spot) music.spot = { ...spot, on: !on, at: spot.at + (on ? performance.now() - spot.seen : 0), seen: performance.now() }; musicDraw(); spotifyDo(`me/player/${on ? 'pause' : 'play'}`, 'PUT'); return; }
    const { audio } = musicEar(); if (music.wait) return;
    if (!music.list[music.at]?.src) musicSong(music.at); else if (audio.paused) { if (audio.src !== music.list[music.at].src) audio.src = music.list[music.at].src; audio.play().catch(() => {}); } else audio.pause();
  },
  shuffle: () => { const to = !music.spot?.shuffle; music.spot = { ...music.spot, shuffle: to }; musicDraw(); spotifyDo(`me/player/shuffle?state=${to}`, 'PUT'); },
  next: () => { if (music.from === 'spotify') spotifyDo('me/player/next', 'POST'); else musicSong(music.at + 1); },
  back: () => { if (music.from === 'spotify') { spotifyDo('me/player/previous', 'POST'); return; } const { audio } = musicEar(); if (audio.currentTime > 3 || music.at < 1) { audio.currentTime = 0; musicStep(); } else musicSong(music.at - 1); },
  pick: ({ at }) => { if (music.from === 'exodia') musicEar(); musicPick(music.found[at]); },
};
document.addEventListener('click', (event) => {
  const hit = event.target.closest?.('[data-music]');
  if (hit) { event.preventDefault(); event.stopImmediatePropagation(); if (hit.dataset.music === 'open' && view.menu) { view.menu = false; render(); } MUSIC_DO[hit.dataset.music]?.(hit.dataset); return; }
  if (music && event.target.closest?.('.music')) { event.stopImmediatePropagation(); if (music.found && !event.target.closest('.musicFound, .musicFind')) { music.find = ''; musicFound(null); } }
}, true);
document.addEventListener('submit', (event) => {
  if (!event.target.matches?.('.musicJoin')) return;
  event.preventDefault(); event.stopImmediatePropagation();
  const id = event.target.elements.id.value.trim();
  if (!/^[0-9a-f]{32}$/i.test(id)) { music.said = 'A Client ID is 32 letters and numbers.'; musicDraw(); return; }
  spotifyConnect(id).catch(() => { if (music) { music.said = 'Spotify could not be opened from here.'; musicDraw(); } });
}, true);
document.addEventListener('input', (event) => {
  if (!music || !event.target.closest?.('.music')) return;
  event.stopImmediatePropagation(); if (!event.target.closest('.musicFind')) return;
  const words = music.find = event.target.value.trim(); clearTimeout(music.finding);
  if (words.length < 2) { musicFound(null); return; }
  music.finding = setTimeout(() => { if (music?.from !== 'spotify' || spotifyKey()) musicSearch(words); }, 420);
}, true);
addEventListener('keydown', (event) => {
  if (!music) return;
  const field = event.target.closest?.('input'); event.stopImmediatePropagation();
  if (event.key === 'Escape') { event.preventDefault(); if (music.found) { music.find = ''; musicFound(null); } else musicClose(); return; }
  if (event.key === 'Enter' && field?.closest('.musicFind')) { event.preventDefault(); if (music.from === 'exodia') musicEar(); if (music.found?.length) musicPick(music.found[0]); return; }
  if (event.key === ' ' && !field && !event.target.closest?.('button, a')) { event.preventDefault(); MUSIC_DO.play(); }
}, true);
document.addEventListener('visibilitychange', () => { if (!music) return; if (document.hidden) clearTimeout(music.look); else spotifyLook(); });
spotifyReturn();

'use strict';
// The Wrap as a video to post, or as the one picture in 47a-picture.js; you pick on its page (Marcus, 28 Dec: "share your Exodia wrap to social media", "see the video of the animations, compressed and
// wrapped with the coolest stuff only, in a video with sound and everything", "Get your own Exodia").
//
// A page can't film an iPhone's screen, so the video is put together here, picture by picture: the real 3D figure (body3d.js, one of its
// own that is thrown away after), with the words, your calendar and the hand around it, and the launch's sound (launchOn in 46-wrap.js).
// It runs on the video's own clock, so a slow phone takes longer and the video is as smooth. All of it stays on the device: nothing is
// sent anywhere until you pick where it goes in the phone's own share sheet.
// Everyone can see a posted video: never a friend, a note, a place or your name in it, and the link is the plain one, not your own invite
// (that one sends you a friend request). The numbers are the Wrap's own.
const SHARE_WIDE = 1080, SHARE_HIGH = 1920, SHARE_FINE = 1.5 /* the figure is drawn this much finer than the video and made smaller, so no line or edge is rough */, SHARE_EAR = 48000, SHARE = { rate: 30, bits: 12e6 /* the light points need it: at 8 the brain went grey */ }; /* rate: pictures a second; tools/share-check.cjs makes fewer; host: the address in it, when it isn't this one */
let share = null; /* { over, year, file, url, view } while it is open */
let shareMade = null; /* the last one, so opening it again is there at once */
const shareLink = () => `${location.origin}/join`;
const shareOn = () => Boolean(wrapOn() && wrapYear() && body3dOn() && state.body?.kg && state.body?.sex && window.VideoEncoder && window.VideoFrame && wrapDays(wrapYear()).length > 1);
/* it opens by itself when your Wrapped has played to its end (Marcus, 2 Jan: "show them the share version"), and its button stands under Wrapped 2026 in Mind (52-wrap-friends.js); on Home until v1021: its icon looked as if a tap shared at once (Marcus, 29 Dec) */

/* ---------- a video file ---------- */
// The film's file (MP4): what the phone's own encoder gives, with the list of what is where in front, so it plays while it still loads.
const mp4Of = ({ wide, high, rate, video, audio }) => {
  const put = (size, ...values) => { const out = new Uint8Array(size * values.length), look = new DataView(out.buffer); values.forEach((value, at) => { if (size === 1) out[at] = value; else if (size === 2) look.setUint16(at * 2, value); else look.setUint32(at * 4, value >>> 0); }); return out; };
  const [b1, b2, b4] = [1, 2, 4].map((size) => (...values) => put(size, ...values)), words = (text) => Uint8Array.from(text, (one) => one.charCodeAt(0));
  const join = (parts) => { const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0)); let at = 0; for (const part of parts) { out.set(part, at); at += part.length; } return out; };
  const box = (type, ...parts) => { const inside = join(parts); return join([b4(inside.length + 8), words(type), inside]); };
  const full = (type, flags, ...parts) => box(type, b4(flags), ...parts);
  const matrix = b4(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);
  const SCALE = 1000, tracks = [{ ...video, scale: rate * 512, kind: 'vide' }, ...(audio?.samples.length ? [{ ...audio, scale: audio.rate, kind: 'soun' }] : [])];
  /* a second of picture, a second of sound, and so on */
  for (const track of tracks) { let at = 0, chunk = null; track.chunks = []; track.long = 0; for (const sample of track.samples) { const second = Math.floor(at / track.scale); if (!chunk || chunk.second !== second) { chunk = { second, list: [] }; track.chunks.push(chunk); } chunk.list.push(sample); at += sample.long; } track.long = at; }
  const order = tracks.flatMap((track, index) => track.chunks.map((chunk) => ({ chunk, index }))).sort((one, two) => one.chunk.second - two.chunk.second || one.index - two.index);
  const long = Math.max(...tracks.map((track) => Math.round(track.long / track.scale * SCALE)));
  const runs = (list) => list.reduce((out, value) => { if (out.length && out.at(-1)[1] === value) out.at(-1)[0] += 1; else out.push([1, value]); return out; }, []);
  const entry = ({ kind, codec, setup, colours }) => {
    if (kind === 'vide') {
      const inner = codec.startsWith('avc') ? box('avcC', setup) : full('vpcC', 0x1000000, b1(0, 40, 0x82, 1, 1, 1), b2(0));
      return box(codec.startsWith('avc') ? 'avc1' : 'vp09', b1(0, 0, 0, 0, 0, 0), b2(1), b4(0, 0, 0, 0), b2(wide, high), b4(0x480000, 0x480000, 0), b2(1), new Uint8Array(32), b2(24, 0xffff), inner, ...(colours ? [box('colr', words('nclx'), b2(...colours.slice(0, 3)), b1(colours[3] ? 0x80 : 0))] : []));
    }
    const sound = (inner, type) => box(type, b1(0, 0, 0, 0, 0, 0), b2(1), b4(0, 0), b2(2, 16, 0, 0), b4(audio.rate * 65536), inner);
    if (codec === 'opus') return sound(box('dOps', b1(0, 2), b2(312), b4(audio.rate), b2(0), b1(0)), 'Opus');
    const part = (tag, ...parts) => { const inside = join(parts); return join([b1(tag, 0x80, 0x80, 0x80, inside.length), inside]); };
    return sound(full('esds', 0, part(3, b2(2), b1(0), part(4, b1(0x40, 0x15, 0, 0, 0), b4(192000, 160000), part(5, b1(0x11, 0x90))), part(6, b1(2)))), 'mp4a'); /* AAC-LC, 48 kHz, two channels */
  };
  const moov = (start) => {
    let at = start; for (const { chunk } of order) { chunk.at = at; at += chunk.list.reduce((sum, { bytes }) => sum + bytes.length, 0); }
    return box('moov', full('mvhd', 0, b4(0, 0, SCALE, long, 0x10000), b2(0x100, 0), b4(0, 0), matrix, b4(0, 0, 0, 0, 0, 0, tracks.length + 1)), ...tracks.map((track, index) => {
      const { samples, chunks, kind, scale } = track, seen = kind === 'vide', keys = samples.flatMap(({ key }, one) => (key ? [one + 1] : [])), later = samples.map(({ later: by = 0 }) => by);
      return box('trak', full('tkhd', 3, b4(0, 0, index + 1, 0, Math.round(track.long / scale * SCALE), 0, 0), b2(0, 0, seen ? 0 : 0x100, 0), matrix, b4(seen ? wide * 65536 : 0, seen ? high * 65536 : 0)),
        box('mdia', full('mdhd', 0, b4(0, 0, scale, track.long), b2(0x55c4, 0)), full('hdlr', 0, b4(0), words(kind), b4(0, 0, 0), words('Exodia\0')),
          box('minf', seen ? full('vmhd', 1, b2(0, 0, 0, 0)) : full('smhd', 0, b2(0, 0)), box('dinf', full('dref', 0, b4(1), full('url ', 1))),
            box('stbl', full('stsd', 0, b4(1), entry(track)), full('stts', 0, ...((list) => [b4(list.length), ...list.map((one) => b4(...one))])(runs(samples.map((sample) => sample.long)))),
              ...(later.some(Boolean) ? [full('ctts', 0x1000000, ...((list) => [b4(list.length), ...list.map((one) => b4(...one))])(runs(later)))] : []),
              ...(seen ? [full('stss', 0, b4(keys.length, ...keys))] : []),
              full('stsc', 0, b4(chunks.length), ...chunks.map(({ list }, one) => b4(one + 1, list.length, 1))), full('stsz', 0, b4(0, samples.length, ...samples.map(({ bytes }) => bytes.length))), full('stco', 0, b4(chunks.length, ...chunks.map((chunk) => chunk.at)))))));
    }));
  };
  const top = box('ftyp', words('isom'), b4(0x200), words(`isomiso2${video.codec.startsWith('avc') ? 'avc1' : 'vp09'}mp41`)), size = moov(0).length, data = order.flatMap(({ chunk }) => chunk.list.map(({ bytes }) => bytes));
  return new Blob([top, moov(top.length + size + 8), b4(8 + data.reduce((sum, one) => sum + one.length, 0)), words('mdat'), ...data], { type: 'video/mp4' });
};
/* the best the phone can write: H.264 with AAC, which every app takes; else VP9 and Opus (Chrome on Linux) */
const shareCodecs = async () => {
  const film = { width: SHARE_WIDE, height: SHARE_HIGH, bitrate: SHARE.bits, framerate: SHARE.rate }, ear = { sampleRate: SHARE_EAR, numberOfChannels: 2, bitrate: 160000 };
  const first = async (Kind, list) => { for (const one of list) try { if ((await Kind?.isConfigSupported(one))?.supported) return one; } catch { /* the next one */ } return null; };
  const video = await first(window.VideoEncoder, ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'vp09.00.40.08'].map((codec) => ({ ...film, codec, ...(codec.startsWith('avc') ? { avc: { format: 'avc' } } : {}) })));
  return { video, audio: video && await first(window.AudioEncoder, (video.codec.startsWith('avc') ? ['mp4a.40.2', 'opus'] : ['opus', 'mp4a.40.2']).map((codec) => ({ ...ear, codec }))) };
};
const COLOUR_CODES = { bt709: 1, smpte170m: 6, bt470bg: 5, 'iec61966-2-1': 13, rgb: 0 };
const bytesOf = (chunk) => { const bytes = new Uint8Array(chunk.byteLength); chunk.copyTo(bytes); return bytes; };

/* ---------- the sound ---------- */
// The launch, made anew for these scenes: a quiet, the climb, the hit; a smaller hit for everything that lands after, and one more climb.
const shareSound = async (marks, long) => {
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext, off = new Offline(2, Math.ceil(long * SHARE_EAR), SHARE_EAR), all = off.createDynamicsCompressor(); all.connect(off.destination);
  for (const { at, what, for: secs = 0, loud = 1 } of marks) {
    const ear = off.createGain(); ear.gain.value = loud; ear.connect(all);
    /* it plays "now": here now is where the scene stands in the video */
    const ac = new Proxy(off, { get: (real, name) => (name === 'currentTime' ? at : typeof real[name] === 'function' ? real[name].bind(real) : real[name]) });
    launchOn({ ac, ear })[what](secs);
  }
  const end = off.createGain(); all.disconnect(); all.connect(end); end.connect(off.destination); end.gain.setValueAtTime(1, Math.max(0, long - 1.4)); end.gain.linearRampToValueAtTime(0.0001, long);
  const heard = await off.startRendering(), sides = [heard.getChannelData(0), heard.getChannelData(1)]; let peak = 0.01;
  for (const side of sides) for (let at = 0; at < side.length; at += 1) peak = Math.max(peak, Math.abs(side[at]));
  for (const side of sides) for (let at = 0; at < side.length; at += 1) side[at] *= 0.92 / peak;
  return sides;
};
// The song your Wrapped plays, cut so that its first drop (SONG.drops, measured in it) falls `drop` seconds into the video: only that piece is read
// out of the file, the whole song would take 130 MB on a phone. It comes softly and goes softly.
const mp3From = (bytes, secs) => { /* where the piece of sound at so many seconds stands in the file, and when it begins */
  const RATES = [44100, 48000, 32000], KBS = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], KBS2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
  let at = bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33 ? 10 + (bytes[6] << 21 | bytes[7] << 14 | bytes[8] << 7 | bytes[9]) : 0, time = 0;
  while (at < bytes.length - 4) {
    const [a, b, c] = [bytes[at], bytes[at + 1], bytes[at + 2]]; if (a !== 0xff || (b & 0xe6) !== 0xe2) { at += 1; continue; }
    const first = (b & 0x18) === 0x18, rate = RATES[c >> 2 & 3] / (first ? 1 : (b & 0x18) === 0x10 ? 2 : 4), kbs = (first ? KBS : KBS2)[c >> 4]; if (!rate || !kbs) { at += 1; continue; }
    if (time >= secs) return { at, time };
    at += Math.floor((first ? 144000 : 72000) * kbs / rate) + (c >> 1 & 1); time += (first ? 1152 : 576) / rate;
  }
  return null;
};
const shareSong = async (drop, long) => {
  const answer = await fetch('/api/aura-song'); if (!answer.ok) throw new Error('no song');
  const bytes = new Uint8Array(await answer.arrayBuffer()), Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext, from = SONG.drops[0] - drop;
  const piece = /mpeg|mp3/.test(answer.headers.get('content-type') || '') ? mp3From(bytes, from - 0.4) : null, end = piece && mp3From(bytes, from + long + 0.6);
  const heard = await new Offline(2, 1, SHARE_EAR).decodeAudioData(piece ? bytes.slice(piece.at, end?.at ?? bytes.length).buffer : bytes.buffer);
  const off = new Offline(2, Math.ceil(long * SHARE_EAR), SHARE_EAR), song = off.createBufferSource(), loud = off.createGain(); song.buffer = heard; song.connect(loud); loud.connect(off.destination);
  loud.gain.setValueAtTime(0.0001, 0); loud.gain.exponentialRampToValueAtTime(0.5, 1.2); loud.gain.linearRampToValueAtTime(1, 2.6); loud.gain.setValueAtTime(1, long - 3.4); loud.gain.setTargetAtTime(0.0001, long - 3.4, 0.85); loud.gain.linearRampToValueAtTime(0, long);
  song.start(0, from - (piece?.time || 0)); const cut = await off.startRendering(); return [cut.getChannelData(0), cut.getChannelData(1)];
};
const shareHeard = async (config, sides) => {
  const samples = [], each = SHARE_EAR / 10; let wrong = null;
  const encoder = new AudioEncoder({ output: (chunk) => samples.push({ bytes: bytesOf(chunk), long: Math.round((chunk.duration || 0) * SHARE_EAR / 1e6) || (config.codec === 'opus' ? 960 : 1024) }), error: (why) => { wrong = why; } });
  encoder.configure(config);
  for (let from = 0; from < sides[0].length && !wrong; from += each) {
    const count = Math.min(each, sides[0].length - from), data = new Float32Array(count * 2); data.set(sides[0].subarray(from, from + count)); data.set(sides[1].subarray(from, from + count), count);
    const part = new AudioData({ format: 'f32-planar', sampleRate: SHARE_EAR, numberOfFrames: count, numberOfChannels: 2, timestamp: Math.round(from / SHARE_EAR * 1e6), data }); encoder.encode(part); part.close();
  }
  await encoder.flush(); encoder.close(); if (wrong) throw wrong;
  return { codec: config.codec, rate: SHARE_EAR, samples };
};

/* ---------- drawing ---------- */
const shareSoft = (value) => { const t = Math.min(1, Math.max(0, value)); return t * t * (3 - 2 * t); }, shareLand = (value) => 1 - (1 - Math.min(1, Math.max(0, value))) ** 4;
const shareLook = () => { const root = getComputedStyle(document.documentElement), font = (name) => root.getPropertyValue(name).trim(); return { serif: font('--serif'), sans: font('--sans'), ink: themeColour('--onRoom'), quiet: `color-mix(in srgb, ${themeColour('--onRoom')} 62%, ${themeColour('--room')})`, room: themeColour('--room'), clay: themeColour('--clay'), blue: themeColour('--exodiaBlue') }; };
/* one line in the middle, never wider than the picture: it comes up softly, and goes */
const shareWords = (g, look, words, y, { size, serif = false, weight = 400, colour = look.ink, at = 1, gone = 0, wide = 920, steady = false }) => {
  const seen = shareLand(at) * (1 - shareSoft(gone)); if (seen <= 0.002 || !words) return;
  const font = (px) => `${weight} ${px}px ${serif ? look.serif : look.sans}`; g.font = font(size);
  const digit = steady ? Math.max(...'0123456789'.split('').map((one) => g.measureText(one).width)) : 0, room = (one) => (steady && /\d/.test(one) ? digit : g.measureText(one).width), width = () => (steady ? [...words].reduce((sum, one) => sum + room(one), 0) : g.measureText(words).width);
  let long = width(); const small = Math.min(1, wide / long);
  g.save(); g.globalAlpha *= seen; g.fillStyle = colour; g.textBaseline = 'alphabetic'; g.translate(SHARE_WIDE / 2, y + (1 - shareLand(at)) * 26); g.scale(small, small);
  if (steady) { g.textAlign = 'center'; let x = -long / 2; for (const one of words) { const own = room(one); g.fillText(one, x + own / 2, 0); x += own; } } else { g.textAlign = 'center'; g.fillText(words, 0, 0); }
  g.restore();
};
/* your year as the calendar draws it, a square a day, filled as the days go by */
const shareDays = (g, look, { year, days, hits }, today, at) => {
  const first = addDays(`${year.name}-01-01`, -((parseIso(`${year.name}-01-01`).getDay() + 6) % 7)), step = 17, size = 13, left = (SHARE_WIDE - 53 * step + step - size) / 2, top = 1556;
  g.save(); const seen = shareSoft(at);
  for (let iso = `${year.name}-01-01`; iso <= `${year.name}-12-31`; iso = addDays(iso, 1)) {
    const back = daysBetween(first, iso), here = iso <= today && days.has(iso);
    g.globalAlpha = seen * (here ? 1 : 0.13); g.fillStyle = here ? (hits.has(iso) ? look.blue : look.clay) : look.ink;
    g.beginPath(); g.roundRect(left + Math.floor(back / 7) * step, top + (back % 7) * step, size, size, 3); g.fill();
  }
  g.restore();
};
const shareImage = (url) => new Promise((done) => { const image = new Image(); image.onload = () => done(image); image.onerror = () => done(null); image.src = url; });

/* ---------- the scenes ---------- */
// Each: how long, what happens when it starts, and its picture at every moment (t in seconds, left: until it ends). The figure stands
// where `stand` says: the middle of it in the picture and how large, and glides from one to the next.
/* a turn that begins and ends moving, as one turn goes over into the next */
const shareTurn = (value) => 0.5 * value + 0.5 * shareSoft(value);
const LEGS_LOW = new Set(['quads', 'hamstrings', 'calves', 'glutes', 'adductors']);
const shareScenes = async (mine, look) => {
  const { year, view: figure } = mine, listed = wrapDays(year), days = new Set(listed), last = listed.at(-1), hits = new Set((exodiaHistory().days || []).filter((iso) => wrapIn(year, iso)));
  const prs = await wrapPrs({ year, alone: true }), turn = wrapTurn(year), ups = wrapLevels(year), up = ups[0], [clayHand, blueHand] = await Promise.all(['/hamsa-512.png', '/hamsa-512-blue.png'].map(shareImage));
  const whole = { x: 540, y: 1015, k: 0.5 }, beat = AURA_BEAT, near = (muscle) => (LEGS_LOW.has(muscle) ? { x: 540, y: 1215, k: 0.61 } : { x: 540, y: 1565, k: 0.95 }); /* the head always whole, under the words */
  const before = sharePerson(listed[0]), after = sharePerson(last), scenes = [], words = (y, text, how) => ({ y, text, ...how });
  const draw = (g, list, t, left) => { for (const { y, text, from = 0, out = 0.3, ...how } of list) shareWords(g, look, typeof text === 'function' ? text(t) : text, y, { ...how, at: (t - from) / 0.6, gone: 1 - left / out }); };
  /* first the year out of dust, over you as you were when it began */
  const dust = 'My 2026'.replace('2026', year.name), dustFont = `400 104px ${look.serif}`, probe = document.createElement('canvas').getContext('2d'); probe.font = dustFont;
  const dustWide = Math.ceil(probe.measureText(dust).width), grains = dustGrains(dust, dustFont, dustWide + 140, 150, 70);
  scenes.push({ long: 6 * beat, stand: { x: 540, y: 2100, k: 1.5 }, begin: () => { figure.setPeople([before]); }, turn: [1.05, -0.5], draw: (g, t, left) => {
    const crisp = Math.min(1, Math.max(0, (t * 1000 - DUST_IN * 0.7) / 500)), out = left < 0.5 ? (0.5 - left) / 0.5 : 0;
    g.save(); g.translate((SHARE_WIDE - (dustWide + 140) * 2) / 2, 104); g.scale(2, 2); g.fillStyle = look.ink; dustDraw(g, grains, { t: t * 1000, out, crisp: out ? Math.max(0, 1 - out * 3) : crisp }); g.restore();
    const shown = out ? Math.max(0, 1 - out * 3) : crisp; if (shown > 0) { g.save(); g.globalAlpha = shown; g.fillStyle = look.ink; g.font = `400 208px ${look.serif}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(dust, SHARE_WIDE / 2, 104 + (70 + 75) * 2); g.restore(); }
  }, sound: [{ what: 'tense', for: 2.2 }] });
  /* the whole year: you grow, the days count up and fill the calendar, and the launch climbs under it */
  const growing = 10 * beat, span = daysBetween(listed[0], last), 
    /* faster and faster, and quickly past the weeks without training: a day trained takes its time, a day between hardly any */
    walk = Array.from({ length: span + 1 }, (_, at) => addDays(listed[0], at)).reduce((all, iso) => [...all, { iso, till: (all.at(-1)?.till || 0) + 0.15 / (span + 1) + (days.has(iso) ? 0.85 / listed.length : 0) }], []), dayAt = (t) => { const far = 0.3 * t / growing + 0.7 * Math.min(1, t / growing) ** 1.9; return (walk.find(({ till }) => till >= far) || walk.at(-1)).iso; }, count = (iso) => listed.filter((day) => day <= iso).length, months = (iso) => parseIso(iso).toLocaleDateString('en-GB', { month: 'long' });
  let shown = '', locked = 0, since = -1;
  scenes.push({ long: growing, stand: whole, glide: 1.5, turn: [0.55, Math.PI * 2 - 0.2], step: (t, frame) => {
    const iso = dayAt(t); if (frame && t - since < 0.13) return; since = t; const day = listed.filter((one) => one <= iso).at(-1); if (day && day !== shown) { shown = day; figure.setPeople([sharePerson(day)], { fade: 260 }); }
  }, draw: (g, t, left) => {
    const iso = t >= growing - 0.04 ? last : dayAt(t); if (turn && iso >= turn.iso && !locked) locked = t;
    shareWords(g, look, String(count(iso)), 372, { size: 210, serif: true, at: t / 0.4, steady: true });
    const said = locked && t - locked < 1.7 ? (t - locked) / 0.35 : 0;
    if (!said) shareWords(g, look, months(iso), 446, { size: 46, colour: look.quiet, at: t / 0.4 }); else shareWords(g, look, 'This is where I locked in', 446, { size: 46, weight: 600, colour: look.clay, at: said });
    shareDays(g, look, { year, days, hits }, iso, (t - 0.9) / 0.7);
  }, sound: [{ what: 'climb', for: growing - 0.05 }] });
  const lifted = liftedBetween(year.from, year.to), total = `${(lifted / 1000).toLocaleString('sv-SE', { maximumFractionDigits: 0 })} tonnes lifted`;
  /* here the song drops. After it comes what you lifted as a vehicle, once its new drawing is there (50-weighs.js, Marcus, 29 Dec) */
  scenes.push({ long: 4 * beat, drop: true, stand: { ...whole, k: 0.52, y: 1035 }, flash: true, begin: () => { figure.setPeople([after], { fade: 200 }); figure.shineAll(2.6, 1500); }, turn: [0.35, -0.3], draw: (g, t, left) => {
    shareWords(g, look, String(days.size), 372, { size: 210, serif: true, steady: true, gone: 1 - left / 0.3 });
    draw(g, [words(446, lifted >= 1000 ? `days trained, ${total}` : 'days trained', { size: 46 })], t + 0.2, left);
    shareDays(g, look, { year, days, hits }, last, 1);
  }, sound: [{ what: 'hit' }, { what: 'tense', at: 0.6, for: 2.6, loud: 0.8 }] });
  /* a muscle that went up a level: from what it was, built up into what it is */
  if (up) {
    const old = up.level - up.more, was = { ...after, muscles: { ...after.muscles, [up.key]: { ...after.muscles[up.key], color: strengthColour(up.key, old), level: old, fin: levelFinish(old) || 0 } } };
    scenes.push({ long: 6 * beat, stand: near(up.key), begin: () => { figure.setPeople([was]); figure.levelUp(0, up.key, TIER_COLOURS[up.tier[2]], up.level, levelFinish(up.level), up.via.length ? 0.78 : 1, levelSteps(up.via), levelVia(up, true)); } /* every level on the way, in the same time */, draw: (g, t, left) => draw(g, [
      words(300, ups.length > 1 ? `Leveled up ${ups.length} times` : 'Level up', { size: 46, colour: look.quiet }), words(420, up.title, { size: 128, serif: true, from: 0.1 }), words(505, [up.was, ...up.via.map((one) => one[1]), up.tier[1]].join(' to '), { size: 56, weight: 600, colour: TIER_COLOURS[up.tier[2]], from: 0.9 })], t, left), sound: [{ what: 'hit', at: 0.9, loud: 0.45 }] });
  }
  /* the PRs, the biggest one last; closer and closer */
  const best = (prs?.list || []).slice(0, 3).reverse(); /* three, also since the Wrap itself shows five: a video to post stays about half a minute */
  const lifts = (name, set) => briefSet(name, set).replace(/^(\d[\d.,]*)(?=\u00a0×|$)/, '$1\u00a0kg').replace(/(kg)\u00a0×\u00a01$/, '$1'); /* for people who don't know Exodia: 100 kg × 5 */
  best.forEach(({ name, set, before: from, max, more }, at) => {
    const [muscle] = musclesFor(name)[1], big = at === best.length - 1;
    scenes.push({ long: (big ? 4 : 3) * beat, stand: near(muscle), begin: () => { figure.setPeople([after]); figure.faceMuscle(muscle); figure.shineAll(big ? 2.6 : 1.8, 1100); }, flash: big, draw: (g, t, left) => draw(g, [
      words(300, at ? name : `${wrapTimes(prs.count, 'PR')} in ${year.name}`, { size: 46, colour: look.quiet, out: 0.2 }), words(445, lifts(name, set), { size: 150, serif: true, out: 0.2, from: 0.05 }),
      words(525, [!at && name, more >= 1 && `${Number(set.reps) === 1 ? 'Max' : 'Estimated max'} ${Math.round(from)} to ${Math.round(max)}\u00a0kg`].filter(Boolean).join(': '), { size: 46, weight: 600, colour: look.clay, out: 0.2, from: 0.2 })], t, left), sound: [{ what: 'hit', loud: big ? 0.9 : 0.5 }] });
  });
  /* under them it climbs once more, to the biggest one */
  const rest = scenes.slice(3), climbs = rest.slice(0, -1).reduce((sum, scene) => sum + scene.long, 0) - 0.95; if (climbs > 1.5) rest[0].sound.push({ what: 'climb', at: 0.95, for: climbs, loud: 0.4 });
  /* the hand turns blue, as it does when you hit Exodia */
  const hand = (g, image, size, y, seen) => { if (!image || seen <= 0) return; g.save(); g.globalAlpha = Math.min(1, seen); g.drawImage(image, SHARE_WIDE / 2 - size / 2, y - size / 2, size, size); g.restore(); };
  if (hits.size) scenes.push({ long: 4 * beat, stand: { ...whole, y: 1120, k: 0.74 }, dim: 0.86, begin: () => { figure.setSelected('brain'); figure.throwSpin(0.03); }, draw: (g, t, left) => {
    const blue = shareSoft((t - 0.6) / 0.12), beaten = 1 + 0.16 * Math.exp(-Math.max(0, t - 0.6) * 5) * (t > 0.6);
    if (t > 0.6) { const ring = (t - 0.6) / 0.9; g.save(); g.globalAlpha = Math.max(0, 1 - ring) * 0.7; g.strokeStyle = look.blue; g.lineWidth = 10 * (1 - Math.min(1, ring)) + 1; g.beginPath(); g.arc(540, 800, 230 + 620 * shareLand(ring), 0, Math.PI * 2); g.stroke(); g.restore(); }
    hand(g, clayHand, 430, 800, shareLand(t / 0.35) * (1 - blue)); hand(g, blueHand, 430 * beaten, 800, blue);
    draw(g, [words(1170, hits.size > 1 ? `I hit Exodia ${hits.size} times` : 'I hit Exodia', { size: 78, serif: true, from: 0.7 })], t, left);
  }, sound: [{ what: 'hit', at: 0.6, loud: 0.8 }] });
  /* the question, over a body nobody has trained yet and a year with nothing in it: it could be anyone's, said without saying it (Marcus, 29 Dec: "insinuate that somehow. And yeah, what will your 2027 look like? I like it") */
  const next = { year: { name: String(Number(year.name) + 1) }, days: new Set(), hits: new Set() }, nobody = { ...after, muscles: {} };
  scenes.push({ long: 6 * beat, stand: whole, dim: 0, begin: () => { figure.setSelected('brain'); figure.setPeople([nobody], { fade: 900 }); }, turn: [0.5, -0.45], draw: (g, t, left) => {
    draw(g, [words(330, 'What will your', { size: 112, serif: true, from: 0.3, out: 0.5 }), words(462, `${next.year.name} look like?`, { size: 112, serif: true, from: 0.5, out: 0.5 })], t, left);
    shareDays(g, look, next, '', Math.min((t - 0.8) / 0.8, left / 0.5));
  }, sound: [{ what: 'tense', at: 0.2, for: 3 }] });
  /* and it ends quietly: the hand, the name, and small where it is. Nothing is sold and nothing looks like a button, nobody can tap in a video (Marcus, 29 Dec: "less promotional … it's gonna be more like, oh, what is this?") */
  scenes.push({ long: 6 * beat, stand: whole, dim: 1, begin: () => { figure.setSelected('brain'); }, draw: (g, t, left) => {
    const gone = 1 - shareSoft(1 - left / 0.5); g.save(); g.globalAlpha = gone;
    hand(g, clayHand, 430, 800, shareLand(t / 0.6));
    draw(g, [words(1190, 'Exodia', { size: 124, serif: true, from: 0.5 }), words(1275, SHARE.host || location.host, { size: 38, colour: look.quiet, from: 1.3 })], t, 9); g.restore();
  }, sound: [{ what: 'hit', at: 0.05, loud: 0.5 }] });
  return scenes;
};

/* ---------- making it ---------- */
/* you that day, as your anatomy stands in the dark: what you have trained in its colour, the rest see-through, the brain in the head */
const sharePerson = (iso) => ({ ...growPerson(iso), pickHas: true });
const shareFigure = async (mine, first) => {
  const { createBodyView } = await import('/body3d.js'), sharp = Math.min(2, window.devicePixelRatio || 1) / SHARE_FINE;
  mine.stage.style.width = `${SHARE_WIDE / sharp}px`; mine.stage.style.height = `${SHARE_HIGH / sharp}px`;
  const made = await createBodyView({ sizing: 'strong', names: Object.fromEntries(MUSCLES) });
  if (share !== mine) { made.destroy(); throw GONE; }
  mine.view = made; made.pause(true); made.setLook(lookNow()); made.brainNight(false, true, false); await made.addBrain(); if (share !== mine) { made.destroy(); mine.view = null; throw GONE; } made.brainFull(BRAIN_PARTS.map(() => 1)); made.brainStay(true); made.anatomy(true, false);
  growBuildSoon(); while (!growCache.all) { if (share !== mine) throw GONE; await new Promise((done) => { setTimeout(done, 40); }); }
  const days = wrapDays(mine.year), last = sharePerson(days.at(-1)); await made.ready([growPerson(days.at(-1))]); if (share !== mine) throw GONE;
  made.setPeople([last]); made.setMode({ pick: true, spin: true }); made.attach(mine.stage, 'share'); made.setSelected('brain', true);
  await first(); if (share !== mine) throw GONE; /* the picture (47a-picture.js), of you as you are now */
  await made.ready(days.map(growPerson)); made.setPeople([sharePerson(days[0])]); made.setSelected('brain', true);
};
/* Exodia's own letters (not on an iPhone, which has Apple's): the page gives up on them when they come late, a video never should */
const shareLetters = async (look) => { if (!document.documentElement.classList.contains('ownFont')) return look;
  for (const name of ['serif', 'sans']) { const own = `Film ${name}`; try { if (![...document.fonts].some((face) => face.family.replace(/["']/g, '') === own)) document.fonts.add(await new FontFace(own, `url(/fonts/${name}.woff2)`, { weight: '100 900' }).load()); look[name] = `'${own}', ${look[name]}`; } catch { /* the page's own letters, then */ } }
  return look; };
const shareMake = async (mine, told, first) => {
  const codecs = await shareCodecs(); if (!codecs.video) throw new Error('no encoder');
  await shareFigure(mine, first); if (share !== mine) throw GONE;
  const { canvas, view: figure } = mine, g = canvas.getContext('2d', { alpha: false }); g.imageSmoothingQuality = 'high'; const look = await shareLetters(shareLook()), scenes = await shareScenes(mine, look), long = scenes.reduce((sum, scene) => sum + scene.long, 0);
  let from = 0; const marks = []; for (const scene of scenes) { scene.from = from; for (const mark of scene.sound || []) marks.push({ ...mark, at: from + (mark.at || 0) }); from += scene.long; }
  let audio = null; if (codecs.audio) try { audio = await shareHeard(codecs.audio, await shareSong(scenes.find(({ drop }) => drop).from, long).catch(() => shareSound(marks, long))); } catch (why) { console.warn('share sound', why); }
  mine.silent = !audio;
  const samples = []; let setup = null, colours = null, wrong = null;
  const encoder = new VideoEncoder({ output: (chunk, more) => { const said = more?.decoderConfig; if (said?.description) setup = new Uint8Array(said.description instanceof ArrayBuffer ? said.description : said.description.buffer.slice(said.description.byteOffset, said.description.byteOffset + said.description.byteLength)); const space = said?.colorSpace; if (space?.primaries && space.matrix) colours = [space.primaries, space.transfer, space.matrix].map((name) => COLOUR_CODES[name] ?? 1).concat(Boolean(space.fullRange)); samples.push({ bytes: bytesOf(chunk), key: chunk.type === 'key', at: chunk.timestamp }); }, error: (why) => { wrong = why; } });
  mine.encoder = encoder; encoder.configure(codecs.video);
  const frames = Math.round(long * SHARE.rate), clock = performance.now(); let scene = null, stand = null, was = null, dim = 0, dimmed = 0;
  for (let warm = 40; warm > 0; warm -= 1) figure.shoot(clock - warm * 33, () => {}, scenes[0].turn[0]); /* everything that fades in has done so before the first picture */
  for (let frame = 0; frame < frames; frame += 1) {
    if (share !== mine) throw GONE; if (wrong) throw wrong;
    while (document.hidden || encoder.encodeQueueSize > 6) { await new Promise((done) => { setTimeout(done, document.hidden ? 250 : 4); }); if (share !== mine) throw GONE; if (wrong) throw wrong; }
    const now = frame / SHARE.rate, here = scenes.findLast((one) => one.from <= now + 1e-6);
    if (here !== scene) { was = stand || here.stand; dimmed = dim; scene = here; here.begin?.(); }
    const t = now - scene.from, glide = shareSoft(t / (scene.glide || 0.7)), push = 1 + 0.05 * t / scene.long; stand = Object.fromEntries(['x', 'y', 'k'].map((name) => [name, was[name] + (scene.stand[name] - was[name]) * glide]));
    scene.step?.(t, frame);
    g.globalAlpha = 1; g.fillStyle = look.room; g.fillRect(0, 0, SHARE_WIDE, SHARE_HIGH);
    if (scene.flash && t < 1.4) { const burst = g.createRadialGradient(540, 1000, 60, 540, 1000, 980); burst.addColorStop(0, look.clay); burst.addColorStop(1, `color-mix(in srgb, ${look.clay} 0%, transparent)`); g.save(); g.globalAlpha = 0.75 * (1 - t / 1.4) ** 2; g.fillStyle = burst; g.fillRect(0, 0, SHARE_WIDE, SHARE_HIGH); g.restore(); } /* light behind you as it lands */
    dim = dimmed + ((scene.dim || 0) - dimmed) * shareSoft(t / 0.5);
    figure.shoot(clock + frame * 1000 / SHARE.rate, (drawn) => { g.globalAlpha = 1 - dim; g.drawImage(drawn, 0, 0, SHARE_WIDE, SHARE_WIDE * drawn.height / drawn.width); g.globalAlpha = 1; }, scene.turn && scene.turn[0] + scene.turn[1] * shareTurn(t / scene.long), { zoom: stand.k * push, down: stand.y / SHARE_HIGH - 0.5 });
    const low = shareSoft((stand.k - 0.6) / 0.25); if (low > 0) { const shade = g.createLinearGradient(0, 1500, 0, SHARE_HIGH); shade.addColorStop(0, `color-mix(in srgb, ${look.room} 0%, transparent)`); shade.addColorStop(1, look.room); g.globalAlpha = low; g.fillStyle = shade; g.fillRect(0, 1500, SHARE_WIDE, SHARE_HIGH - 1500); g.globalAlpha = 1; } /* close by you go over into the dark, never cut off at the foot */
    scene.draw(g, t, scene.long - t);
    const picture = new VideoFrame(canvas, { timestamp: Math.round(frame * 1e6 / SHARE.rate), duration: Math.round(1e6 / SHARE.rate) }); encoder.encode(picture, { keyFrame: frame % SHARE.rate === 0 }); picture.close();
    told((frame + 1) / frames);
    await new Promise((done) => { setTimeout(done); });
  }
  await encoder.flush(); encoder.close(); mine.encoder = null; if (wrong) throw wrong;
  /* they come in the order they are read; one that is shown later says by how much */
  const video = { codec: codecs.video.codec, setup, colours, samples: samples.map((one, at) => ({ bytes: one.bytes, key: one.key, long: 512, later: Math.round(one.at * SHARE.rate / 1e6) * 512 - at * 512 })) };
  const file = (sound) => new File([mp4Of({ wide: SHARE_WIDE, high: SHARE_HIGH, rate: SHARE.rate, video, audio: sound })], `Exodia Wrapped ${mine.year.name}.mp4`, { type: 'video/mp4' });
  return { file: file(audio), quiet: () => file(null) };
};

/* ---------- the page over the page ---------- */
const shareSends = (file) => { try { return Boolean(!desktopQuery.matches && navigator.canShare?.({ files: [file] })); } catch { return false; } };
const shareOpen = async (ends = false) => { /* ends: straight from the end of your Wrapped, which has gone dark already */
  if (share || brief || !shareOn()) return;
  const year = wrapYear(), key = `${year.name}|${year.to}|${savedCount()}|${state.sessions.length}`, pictureKey = `${key}|${pictureTitle(year)}`, over = document.createElement('div'), sends = shareSends(new File([''], 'a.mp4', { type: 'video/mp4' }));
  over.className = `shareOver still${ends ? ' on' : ''}`; over.setAttribute('role', 'dialog'); over.setAttribute('aria-modal', 'true'); over.setAttribute('aria-label', `Share your ${wrapName(year)}`);
  over.innerHTML = `<div class="shareStage" aria-hidden="true"></div><div class="shareTop"><div class="segment shareKind" role="group" aria-label="Share as">${['picture', 'video'].map((kind) => `<button class="segmentOption" data-share="${kind}" aria-pressed="${kind === 'picture'}">${kind === 'video' ? 'Video' : 'Picture'}</button>`).join('')}<span class="segmentKnob" aria-hidden="true"></span></div><button class="iconBtn" data-share="mute" aria-pressed="false" aria-label="Sound off" hidden>${AURA_SOUND}</button><button class="iconBtn" data-share="close" aria-label="Close">${ICONS.close}</button></div>
    <div class="shareFrame"><canvas width="${SHARE_WIDE}" height="${SHARE_HIGH}" aria-hidden="true"></canvas><video playsinline loop preload="auto" aria-label="Your ${wrapName(year)}"></video><img alt="Your ${wrapName(year)} as a picture"></div>
    <p class="shareSays" aria-live="polite"></p><div class="shareDo"><button class="textBtn clay" data-share="go" aria-disabled="true">${sends ? 'Share' : 'Save'} picture</button><button class="textBtn" data-share="link">Copy link</button></div>`;
  document.body.append(over);
  const mine = share = { over, year, sends, stage: over.querySelector('.shareStage'), canvas: over.querySelector('canvas'), video: over.querySelector('video'), view: null, kind: 'picture', picture: null, file: null, url: '', words: { picture: 'Making your picture', video: 'Making your video' } }, pictured = (file) => { mine.picture = file; mine.pictureUrl = URL.createObjectURL(file); const image = over.querySelector('.shareFrame img'); image.onload = () => over.classList.add('pictured'); image.src = mine.pictureUrl; mine.words.picture = shareHow(mine); shareShows(mine); };
  view.briefDark = true; nightNow(); body3d?.pause?.(true); requestAnimationFrame(() => over.classList.add('on')); over.querySelector('[data-share="close"]').focus({ preventScroll: true });
  shareShows(mine); if (sharePicture?.key === pictureKey) pictured(sharePicture.file);
  let told = -1;
  /* the picture first, there in a moment; the video is made behind it */
  const first = async () => {
    if (mine.picture) return;
    try { const file = await pictureMake(mine); sharePicture = { key: pictureKey, file }; if (share === mine) pictured(file); } catch (why) { if (share !== mine || why === GONE) throw why; console.warn('share picture', why); mine.words.picture = 'The picture stopped. Close and open it to make it again.'; shareShows(mine); }
  };
  try {
    if (shareMade?.key !== key) { const made = await shareMake(mine, (part) => { const now = Math.floor(part * 100); if (now !== told) { told = now; mine.words.video = `Making your video, ${now}\u00a0%`; if (mine.kind === 'video') shareShows(mine); } }, first); shareMade = { key, ...made, silent: mine.silent }; }
    if (share !== mine) return;
    mine.file = shareMade.file; mine.url = URL.createObjectURL(mine.file); const { video } = mine; video.src = mine.url;
    shareTells(mine);
    video.addEventListener('playing', () => over.classList.add('ready'), { once: true });
    if (!shareMade.silent) over.querySelector('[data-share="mute"]').hidden = false;
    if (mine.kind === 'video') sharePlay(mine); shareMuted(mine);
  } catch (why) {
    if (share !== mine || why === GONE) return;
    console.warn('share', why); mine.words.video = 'The video stopped. Close and open it to make it again.'; if (!mine.picture) mine.words.picture = 'The picture stopped. Close and open it to make it again.'; shareShows(mine);
  } finally { mine.view?.destroy(); mine.view = null; if (mine.encoder && mine.encoder.state !== 'closed') mine.encoder.close(); mine.encoder = null; }
};
const sharePlay = (mine) => { const { over, video } = mine; video.play().catch(() => { if (share !== mine || mine.kind !== 'video') return; video.muted = true; shareMuted(mine); shareFits(mine); video.play().catch(() => over.classList.add('ready')); }); };
/* picture or video (Marcus, 30 Dec: "you can pick the picture or the video"): what stands in the frame, what is said under it and what the button takes */
const shareFile = (mine) => (mine.kind === 'picture' ? mine.picture : mine.file);
const shareShows = (mine) => {
  const { over, kind, sends } = mine, still = kind === 'picture', go = over.querySelector('[data-share="go"]'); over.classList.toggle('still', still);
  for (const one of over.querySelectorAll('.shareKind button')) one.setAttribute('aria-pressed', String(one.dataset.share === kind)); over.querySelector('.segmentKnob').classList.toggle('on', !still);
  go.textContent = `${sends ? 'Share' : 'Save'} ${kind}`; if (shareFile(mine)) go.removeAttribute('aria-disabled'); else go.setAttribute('aria-disabled', 'true');
  over.querySelector('.shareSays').textContent = mine.words[kind];
};
const sharePick = (mine, kind) => { if (mine.kind === kind) return; mine.kind = kind; shareShows(mine); if (kind === 'video' && mine.file) sharePlay(mine); else mine.video.pause(); };
const shareMuted = ({ over, video }) => { const button = over.querySelector('[data-share="mute"]'); button.setAttribute('aria-pressed', String(video.muted)); button.setAttribute('aria-label', video.muted ? 'Sound on' : 'Sound off'); };
/* you share it as you hear it: with its sound off it goes without the song. Instagram and TikTok may silence a known song that is inside a video, one
   you add there from their own music stays */
const shareHow = ({ sends }) => (sends ? 'Exodia copies the link for you. In an Instagram Story: stickers, Link, paste.' : 'Save it, then post it with your link.');
const shareTells = (mine, still) => { mine.words.video = still ? `${mine.sends ? 'Shared' : 'Saved'} without the song, so you can add it from the music in Instagram or TikTok.` : shareHow(mine); shareShows(mine); };
const shareFits = (mine) => { const { muted } = mine.video; mine.file = muted ? (shareMade.still ||= shareMade.quiet()) : shareMade.file; shareTells(mine, muted); };
const shareClose = () => {
  if (!share) return;
  const { over, video, url, pictureUrl } = share; share = null;
  video.pause(); over.classList.remove('on'); over.inert = true; setTimeout(() => { over.remove(); for (const one of [url, pictureUrl]) if (one) URL.revokeObjectURL(one); }, 320);
  view.briefDark = false; nightNow(); if (!earth && !inside) body3d?.pause?.(false);
};
const shareCopy = () => navigator.clipboard?.writeText(shareLink()).then(() => true, () => false);
const shareGo = () => {
  const mine = share, { sends, over } = mine, file = shareFile(mine), says = over.querySelector('.shareSays'); if (!file || mine.going) return; /* tapped twice */
  if (!sends) { const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = file.name; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 60000); return; }
  shareCopy(); /* before the sheet: a tap may only do each once, and the sheet ends it */
  /* the picture or video alone: with words or an address beside it some apps take those and leave it */
  mine.going = true; navigator.share({ files: [file] }).catch((why) => { if (why.name !== 'AbortError') says.textContent = `Tap Share ${mine.kind} once more`; }).finally(() => { mine.going = false; });
};
document.addEventListener('click', (event) => {
  const hit = event.target.closest?.('[data-share]')?.dataset.share, inOver = event.target.closest?.('.shareOver'); if (!hit && !inOver) return;
  event.preventDefault(); event.stopImmediatePropagation();
  if (hit === 'open') { if (brief) briefStop(); shareOpen(); return; } if (!share) return;
  if (hit === 'close') shareClose(); else if (hit === 'go') shareGo();
  else if (hit === 'link') { const button = event.target.closest('button'); shareCopy()?.then((done) => { if (!done) return; button.textContent = 'Copied'; setTimeout(() => { button.textContent = 'Copy link'; }, 1600); }); }
  else if (hit === 'mute') { share.video.muted = !share.video.muted; shareMuted(share); shareFits(share); }
  else if (hit === 'picture' || hit === 'video') sharePick(share, hit);
}, true);
addEventListener('keydown', (event) => { if (!share) return; if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); shareClose(); } }, true);

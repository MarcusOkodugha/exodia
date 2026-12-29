// The Wrap's pile and what you lifted, on one stage at once (Marcus, 28 Dec: "stacking 20 kg plates, and … stack pile next to the house or a car
// or something, or … yourself"; 29 Dec: "show the stack next to the object, obviously. This can all be happening at the same time while you're
// showing the tone"): a 20 kg plate for each day you trained, with what you lifted that day counted up as it lands; and what you lifted in all,
// as something that weighs it (50-weighs.js), which lands when you have lifted that much. You, the pile and the thing are true to scale.
//
// Nothing here is drawn by code (Marcus, 29 Dec: "they look like toys"): the pictures in public/things are rendered from real 3D models, all seen from
// the same height (HEAP_TILT) in the same light (public/things/SOURCES.md, tools/things). Nothing that lands points at you: its front is to the
// left, and you stand at the right. How it lands: real falling (9.8 m a second, each second), one edge of a plate first and then the other, a small
// hop, never quite over the one below; the first ones by hand, one at a time, then more in the arms. When: on the music, held to its beat, never on every beat.
const PLATE = { wide: 0.45, thick: 0.055 }, HEAP_TILT = 0.17, HEAP_G = 9.8, HEAP_LONG = 9500;
// Your figure as it stands now, cut to its own edges, out of the next picture drawn of it.
const plateYou = (figure) => new Promise((done) => {
  const late = setTimeout(() => { figure?.film?.(null); done(null); }, 700);
  if (!figure?.film) { clearTimeout(late); done(null); return; }
  figure.film((canvas) => {
    if (!canvas?.width) return;
    const all = document.createElement('canvas'); all.width = canvas.width; all.height = canvas.height;
    const ink = all.getContext('2d', { willReadFrequently: true }); ink.drawImage(canvas, 0, 0);
    const shot = ink.getImageData(0, 0, all.width, all.height), { data, width, height } = shot, plain = [data[8], data[9], data[10]]; /* the page's own colour behind it goes, softly at its edges */
    for (let at = 0; at < data.length; at += 4) { const off = Math.max(Math.abs(data[at] - plain[0]), Math.abs(data[at + 1] - plain[1]), Math.abs(data[at + 2] - plain[2])); if (off < 30) data[at + 3] = Math.min(data[at + 3], Math.max(0, (off - 5) * 10)); }
    ink.putImageData(shot, 0, 0);
    let [left, right, top, low] = [width, 0, height, 0];
    for (let y = 0; y < height; y += 2) for (let x = 0; x < width; x += 2) if (data[(y * width + x) * 4 + 3] > 60) { left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); low = Math.max(low, y); }
    if (low <= top) return;
    clearTimeout(late); figure.film(null); done({ all, left, top, wide: right - left, high: low - top });
  });
  figure.shineAll?.(0, 60); /* a figure that stands still draws no new picture by itself: a shine of nothing asks for one */
});
const plateSmooth = (from, to, x) => { const t = Math.min(1, Math.max(0, (x - from) / (to - from))); return t * t * (3 - 2 * t); };
const plateRgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(' ');
const stageColours = () => Object.fromEntries(['--room', '--onRoom'].map((name) => [name.slice(2), themeColour(name)]));
// The dark stage the pile and what you lifted stand on: one canvas over the page. draw(ink, now, ms since the last picture) is
// called for every picture until off().
const stageOn = (mine, draw, bare = false) => {
  const box = document.createElement('div'); box.className = 'briefSand briefPlates'; if (bare) box.style.background = 'none'; box.innerHTML = '<canvas aria-hidden="true"></canvas>'; mine.over.prepend(box);
  const canvas = box.firstChild, ink = canvas.getContext('2d'), sharp = Math.min(2, devicePixelRatio || 1); let was = 0, stop = false;
  const size = () => { canvas.width = Math.round(box.clientWidth * sharp); canvas.height = Math.round(box.clientHeight * sharp); };
  const step = (now) => { if (stop || brief !== mine) return; requestAnimationFrame(step); ink.setTransform(sharp, 0, 0, sharp, 0, 0); ink.clearRect(0, 0, canvas.width, canvas.height); draw(ink, now, Math.min(50, now - (was || now))); was = now; };
  size(); addEventListener('resize', size); requestAnimationFrame(() => { box.classList.add('on'); canvas.classList.add('on'); }); requestAnimationFrame(step);
  return { sharp, off() { box.classList.remove('on'); removeEventListener('resize', size); setTimeout(() => { stop = true; box.remove(); }, 720); } };
};
/* the light on the floor, and the shadow under what stands on it, in points */
const stagePool = (ink, colours, x, y, wide, high) => { const pool = ink.createRadialGradient(0, 0, 0, 0, 0, 1); pool.addColorStop(0, `rgb(${plateRgb(colours.onRoom)} / 0.13)`); pool.addColorStop(1, `rgb(${plateRgb(colours.onRoom)} / 0)`); ink.save(); ink.translate(x, y); ink.scale(wide, high); ink.fillStyle = pool; ink.fillRect(-1, -1, 2, 2); ink.restore(); };
const stageShadow = (ink, x, y, wide, high = wide * 0.15) => { ink.beginPath(); ink.ellipse(x, y, wide, high, 0, 0, 7); ink.fillStyle = 'rgb(0 0 0 / 0.5)'; ink.fill(); };
const stageYou = (ink, you, x, y, tall) => { if (!you) return; const wide = tall * you.wide / you.high; ink.imageSmoothingQuality = 'high'; ink.drawImage(you.all, you.left, you.top, you.wide, you.high, x - wide / 2, y - tall, wide, tall); };

// The pictures, fetched when the Wrap begins and only those it needs, unpacked beside the page so nothing waits for them on the stage. Each is
// kept in halves of its size too: what stands far away is laid down from a small one, sharp and quick.
const heapPictures = new Map();
const heapPicture = (name) => {
  if (!heapPictures.has(name)) heapPictures.set(name, (async () => {
    const answer = await fetch(`/things/${name}.webp`); if (!answer.ok) throw new Error(`${name} ${answer.status}`);
    let one = await createImageBitmap(await answer.blob()); const sizes = [one];
    while (one.width > 260 && sizes.length < 5) { const next = document.createElement('canvas'); next.width = Math.round(one.width / 2); next.height = Math.round(one.height / 2); const ink = next.getContext('2d'); ink.imageSmoothingQuality = 'high'; ink.drawImage(one, 0, 0, next.width, next.height); sizes.push(next); one = next; }
    return sizes;
  })().catch((why) => { heapPictures.delete(name); console.warn('picture', why); return null; }));
  return heapPictures.get(name);
};
/* the smallest of its sizes that is still sharp at `need` points wide */
const heapSize = (sizes, need) => sizes.findLast((one) => one.width >= need) || sizes[0];

// When each lands, in ms from the start. days: what was lifted on each; from the first one by hand to an armful; `there`: the plate after which you
// had lifted the thing, or the next of it. beats: the music's, or null.
const heapHits = (days, each, count, beats) => {
  const many = days.length, lands = [], things = []; let sum = 0;
  for (let at = 0, next = 1; at < many; at += 1) { sum += days[at]; while (next <= count && sum >= each * next) { things.push(at); next += 1; } }
  while (things.length < count) things.push(many - 1);
  const hand = [1, 1, 1, 1, 2, 1, 2, 3, 2, 3, 4, 3, 5], groups = []; for (let at = 0, turn = 0; at < many; turn += 1) { let take = turn < hand.length ? hand[turn] : 7 + (turn * 5) % 6; if (many > 170 && turn > 3) take = Math.ceil(take * many / 170); take = Math.min(take, many - at); groups.push([at, take]); at += take; }
  /* the gaps of someone who works: never two alike, a breath now and then */
  const gaps = groups.map((one, at) => (at ? [560, 430, 500, 380, 450, 330, 400, 300, 520, 290, 360, 270][(at - 1) % 12] : 0)), all = gaps.reduce((total, gap) => total + gap, 0) || 1, pace = Math.min(1.5, HEAP_LONG / all); let time = 900, last = 0;
  const near = (ms, least) => { const one = beats?.filter((beat) => beat >= least).reduce((best, beat) => (Math.abs(beat - ms) < Math.abs(best - ms) ? beat : best), Infinity); return Number.isFinite(one) && Math.abs(one - ms) < 260 ? one : Math.max(ms, least); };
  const thud = []; let given = 0;
  groups.forEach(([from, take], turn) => { time += gaps[turn] * pace; last = turn ? near(time, last + 130) : near(time, 500); for (let at = 0; at < take; at += 1) lands[from + at] = last + at * (26 + (at * 13) % 17);
    while (given < count && things[given] < from + take) { const at = near(last + 340, Math.max(last + 200, (thud.at(-1) ?? -1e9) + (count > 3 ? 330 : 480))); thud.push(at); given += 1; if (given === count || count < 4) { time = Math.max(time, at + 120); last = Math.max(last, at); } } });
  return { lands, groups, thud };
};
// The stage itself. room(): what of the screen it has, in points. count: how many of the thing stand there. Everything that lands calls
// landed(plates down, hard) or thud(which).
const heapOn = (mine, { days, thing, count, tall, you, plates, picture, room, beats, landed, thud, from: began = 0, name = 'You', bare = false }) => {
  const row = thing ? Math.min(count, 7) : 0, colours = stageColours(), many = days.length, { lands, groups, thud: thuds } = heapHits(days, thing?.kg || Infinity, row, beats), top = many * PLATE.thick, first = tall * 1.5;
  const lines = row > 2 ? 2 : 1, cols = Math.ceil(row / lines), step = thing ? thing.wide * 1.04 : 0, aside = lines > 1 ? step * 0.5 : 0, span = thing ? thing.wide + (cols - 1) * step + (row % 2 && lines > 1 ? 0 : aside) : 0;
  /* where each stands, in metres: you at the right, the pile beside you, then the things, from three on in two lines, the second behind the first */
  const YOU = 0, PILE = -0.86, edge = PILE - 0.55, spot = (at) => { const line = at % lines; return { x: edge - Math.max(0.4, thing.wide * 0.05) - thing.wide / 2 - Math.floor(at / lines) * step - line * aside, y: line * (thing.deep * 1.05 * HEAP_TILT + thing.high * 0.12) }; }, left = thing ? -(edge - Math.max(0.4, thing.wide * 0.05) - span) : 1.5;
  const slip = (at) => (at ? (((at * 7919) % 97) / 97 - 0.5) * 0.022 : 0), lean = (at) => (at % 2 ? 1 : -1) * (0.05 + ((at * 31) % 13) / 260);
  const order = Array.from({ length: row }, (_, at) => at).sort((one, two) => two % lines - one % lines || two - one);
  let place = room(); const placed = () => { place = room(); }; addEventListener('resize', placed); /* asked once: every frame it made the page lay itself out again */
  let from = began, down = 0, hit = 0, view = first, wide = 1.75, shake = 0, shaken = 0; const dust = [];
  const puff = (x, y, size, much) => { for (let at = 0; at < much; at += 1) { const side = at % 2 ? 1 : -1, far = 0.55 + ((at * 37) % 23) / 46; dust.push({ x: x + side * size * 0.42 * far, y, go: side * size * (0.1 + 0.16 * far), up: size * (0.015 + ((at * 17) % 11) / 260), size: size * (0.05 + ((at * 13) % 9) / 130), at: performance.now() }); } };
  const soft = document.createElement('canvas'); soft.width = soft.height = 64; { const ink = soft.getContext('2d'), round = ink.createRadialGradient(32, 32, 0, 32, 32, 32); round.addColorStop(0, `rgb(${plateRgb(colours.onRoom)} / 0.5)`); round.addColorStop(0.5, `rgb(${plateRgb(colours.onRoom)} / 0.16)`); round.addColorStop(1, `rgb(${plateRgb(colours.onRoom)} / 0)`); ink.fillStyle = round; ink.fillRect(0, 0, 64, 64); }
  /* a plate, its lower edge y points up from the floor; lean: turned about the edge that touches first */
  const plate = (ink, at, x0, y0, px, y, face, turn = 0) => {
    const sizes = plates, w = 0.46 * px, big = heapSize(sizes, w * stage.sharp * 7), cut = big.width / 7, tall = cut * 150 / 460, h = w * 150 / 460, x = x0 + (PILE + slip(at)) * px, mid = y0 - (y + PLATE.thick / 2) * px;
    if (!turn) { ink.drawImage(big, (at % 7) * cut, face ? 0 : tall, cut, tall, x - w / 2, mid - h / 2, w, h); return; }
    const side = Math.sign(turn) * 0.225 * px; ink.save(); ink.translate(x + side, mid + PLATE.thick / 2 * px); ink.rotate(turn); ink.drawImage(big, (at % 7) * cut, 0, cut, tall, -side - w / 2, -PLATE.thick / 2 * px - h / 2, w, h); ink.restore();
  };
  let end = null; const done = new Promise((ready) => { end = ready; });
  const last = Math.max(lands.at(-1), thuds.at(-1) ?? 0);
  const stage = stageOn(mine, (ink, now, gone) => {
    from ||= now; const t = now - from, calm = reducedMotion.matches;
    while (down < many && lands[down] <= t) { down += 1; const group = groups.find(([at]) => at === down - 1); landed(down, group ? group[1] : 0); if (group && !calm) shake = Math.min(3.2, shake + 0.7 + group[1] * 0.22); if (down === 1 && !calm) puff(PILE, 0, 0.5, 6); }
    while (hit < thuds.length && thuds[hit] <= t) { const under = spot(hit % row); thud(hit); if (!calm) { shake = 9; puff(under.x, under.y, thing.wide, 26); } hit += 1; }
    if (end && t > last + 700) { end(); end = null; }
    /* the view goes back in time for what is about to land, as somebody who walks backwards with a camera */
    const soon = down + groups.filter(([at]) => at >= down && lands[at] < t + 900).reduce((sum, [, take]) => sum + take, 0), pile = Math.min(many, soon) * PLATE.thick, back = thing ? plateSmooth(thuds[0] - 2600, thuds[0] - 250, t) : 0;
    const wantHigh = Math.max(first, pile * 1.16 + 0.35, back * ((thing?.high || 0) * 1.1 + (lines > 1 ? spot(1).y : 0))), wantWide = 1.75 + (left + 0.45 - 1.75) * back, ease = 1 - Math.exp(-gone / (back ? 260 : 420)); view += (wantHigh - view) * ease; wide += (wantWide - wide) * ease;
    const px = Math.min(place.high * 0.96 / view, place.wide * 0.94 / wide), y0 = place.top + place.high - Math.max((thing?.low || 0) * px * back, (place.high - view * px) * (0.3 + 0.14 * back) + (thing?.low || 0) * px * back), x0 = place.left + place.wide / 2 + (wide / 2 - 0.42) * px;
    shake *= Math.exp(-gone / 95); shaken += gone; ink.save(); ink.translate(0, Math.sin(shaken / 9.5) * shake);
    stagePool(ink, colours, x0 - (0.45 + (left - 1.3) * 0.5 * back) * px, y0, (1.6 + (left - 1.3) * 0.62 * back) * px, Math.min(place.high * 0.14, (0.3 + (thing?.deep || 0) * 0.2 * back) * px));
    /* the things, the furthest first */
    for (const at of order) {
      const passed = t - thuds[at], goal = spot(at), high = place.high / px, long = Math.sqrt(2 * high / Math.max(HEAP_G, 2 * high / 0.49)); if (passed < -long * 1000) continue;
      const g = 2 * high / long ** 2, s = passed / 1000, fall = s < 0 ? high - g * (s + long) ** 2 / 2 : 0, sink = s < 0 || calm ? 0 : thing.soft * Math.exp(-s / 0.13) * Math.sin(s * 21), one = heapSize(picture, thing.sprite * px * stage.sharp), w = thing.sprite * px, h = w * one.height / one.width, x = x0 + goal.x * px, y = y0 - goal.y * px;
      ink.globalAlpha = Math.max(0.12, 1 - fall / high) ** 2; stageShadow(ink, x + (thing.foot[0] - 0.5) * w, y, thing.wide * 0.42 * px, Math.max(2, thing.deep * 0.5 * HEAP_TILT * px)); ink.globalAlpha = 1;
      ink.imageSmoothingQuality = 'high'; const squat = h * (1 - sink); ink.drawImage(one, x - w / 2, y - fall * px - squat * thing.foot[1], w, squat);
    }
    /* the pile, from the floor up; the ones in the air last */
    stageShadow(ink, x0 + PILE * px, y0, 0.27 * px, 0.05 * px); ink.imageSmoothingQuality = 'medium';
    for (let at = 0; at < many; at += 1) {
      const s = (t - lands[at]) / 1000, ground = at * PLATE.thick; if (s < -0.62) break;
      if (s < 0) { const high = Math.max(0.6, view * 1.02 - ground), g = Math.max(HEAP_G, 2 * high / 0.36), fall = -s * (Math.sqrt(2 * g * high) - g * -s / 2); if (fall < high) plate(ink, at, x0, y0, px, ground + fall, true, lean(at)); continue; }
      /* one edge is down: the other slaps, lifts a little, lies still */
      const slap = 0.075, after = s - slap, turn = s < slap ? lean(at) * (1 - (s / slap) ** 2) : after < 0.11 ? -lean(at) * 0.16 * Math.sin(Math.PI * after / 0.11) : 0; plate(ink, at, x0, y0, px, ground, at === down - 1 || Boolean(turn) || s < 0.2, turn);
    }
    stageShadow(ink, x0 + YOU * px, y0, 0.34 * px); stageYou(ink, you, x0 + YOU * px, y0, tall * px);
    for (let at = dust.length - 1; at >= 0; at -= 1) { const one = dust[at], age = (now - one.at) / 1900; if (age >= 1) { dust.splice(at, 1); continue; } const out = 1 - (1 - age) ** 3, r = one.size * (0.5 + 1.9 * out) * px; ink.globalAlpha = 0.3 * (1 - age) ** 2; ink.drawImage(soft, x0 + (one.x + one.go * out) * px - r * 1.5, y0 - (one.y + one.up * out) * px - r, r * 3, r * 2); } ink.globalAlpha = 1;
    if (tall * px < 64 && back === 1) { ink.fillStyle = colours.onRoom; ink.font = `600 14px ${getComputedStyle(document.body).fontFamily}`; ink.textAlign = 'center'; ink.fillText(name, Math.min(x0, place.left + place.wide - ink.measureText(name).width / 2 - 10), y0 + 20); } /* so far away you are small: said once, under your feet: over them it lay on the pile */
    ink.restore();
  }, bare);
  return { done, long: last + 700, top, off() { removeEventListener('resize', placed); stage.off(); } };
};

// What it sounds like (Marcus, 29 Dec: "Find a plate, like a steel sound for when the plates clang and land on each other, and really make sure it
// feels satisfying … When a tank lands … feel the weight … but not disturb the music that much"): real recordings of plates and heavy things that
// landed (public/things/SOURCES.md), six plates and two heavy ones after each other in one file. They go past the music's own volume, straight to
// the one the sound button turns off, and never touch the song. Never the same one twice in a row.
const HEAP_SLOT = [0, 1, 2, 3, 4, 5, 6, 8.35];
let heapTape = null;
const heapSound = async (mine) => {
  const { sound } = mine, { ac, all } = sound || {}; if (!ac || !all) return () => {};
  heapTape ||= fetch('/things/landing.mp3').then((answer) => (answer.ok ? answer.arrayBuffer() : null)).catch(() => null);
  const raw = await heapTape; if (!raw) { heapTape = null; return () => {}; }
  const tape = await ac.decodeAudioData(raw.slice(0)).catch(() => null); if (!tape) return () => {};
  /* a phone may put a little silence before it: where each one really begins is looked up */
  const wave = tape.getChannelData(0), { sampleRate } = tape, starts = HEAP_SLOT.map((from) => { let at = Math.round(from * sampleRate); const end = Math.min(wave.length, at + sampleRate * 0.2); while (at < end && Math.abs(wave[at]) < 0.03) at += 1; return Math.max(0, at / sampleRate - 0.002); });
  let last = -1, turn = 0, back = 0; soundMain(sound, 0.8, 0.4);
  const play = (heavy, loud, fast = 1) => {
    if (brief !== mine || sound.muted) return;
    /* the song makes room for something heavy, half a second: together they were too loud and crackled */
    if (heavy) { soundMain(sound, 0.4, 0.008); clearTimeout(back); back = setTimeout(() => { if (brief === mine) soundMain(sound, 0.8, 0.35); }, 350); }
    let which = heavy ? 6 + (turn++ % 2) : Math.floor(Math.random() * 6); if (!heavy && which === last) which = (which + 1) % 6; last = which;
    const one = ac.createBufferSource(), gain = ac.createGain(); one.buffer = tape; one.playbackRate.value = fast * (0.97 + Math.random() * 0.06); gain.gain.value = loud * (heavy ? 0.7 : 0.8); one.connect(gain); gain.connect(all); one.start(0, starts[which], heavy ? 2.3 : 0.93); one.onended = () => gain.disconnect();
  };
  play.off = () => { clearTimeout(back); if (brief === mine) soundMain(sound, 1, 0.5); }; return play;
};

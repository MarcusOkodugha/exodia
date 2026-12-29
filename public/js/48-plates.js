// The Wrap's pile and what you lifted, on one stage at once (Marcus, 28 Dec: "stacking 20 kg plates, and … stack pile next to the house or a car
// or something, or … yourself"; 29 Dec: "show the stack next to the object, obviously. This can all be happening at the same time while you're
// showing the tone"): a 20 kg plate for each day you trained, with what you lifted that day counted up as it lands; and what you lifted in all,
// as something that weighs it (50-weighs.js), which lands when you have lifted that much. You, the pile and the thing are true to scale.
//
// Nothing here is drawn by code (Marcus, 29 Dec: "they look like toys"): the pictures in public/things are rendered from real 3D models, all seen from
// the same height (HEAP_TILT) in the same light (public/things/SOURCES.md, tools/things). Nothing that lands points at you: its front is to the
// left, and you stand at the right. How the plates land (Marcus, 29 Dec, about plates in armfuls on the beat: "they fall less satisfying"; so as in
// v1009, which he liked): one by one, each heard, slowly at first and then faster and faster, never held to the beat. What you lifted comes down on
// the beat while the last half of them still falls. The view only shakes when something heavy lands: it read as lag.
//
// Light for a phone ("The plates falling now lagging", 29 Dec): plates that lie still are kept in slabs, so a picture is some ten images however tall
// the pile is, every image is one the graphics chip has already, and the 3D figure behind the stage rests while the stage covers it.
const PLATE = { wide: 0.45, thick: 0.055 }, HEAP_TILT = 0.17, HEAP_LONG = 6800, HEAP_FALL = 340, HEAP_SLAB = 12;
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
    clearTimeout(late); figure.film(null); const wide = right - left, high = low - top, whole = { all, left, top, wide, high };
    /* cut out and handed to the graphics chip once: the whole window went over there again for every picture */
    createImageBitmap(all, left, top, wide, high).then((one) => done({ all: one, left: 0, top: 0, wide, high }), () => done(whole));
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
  const figure = bare ? null : wrapFigure(), rest = setTimeout(() => { if (brief === mine) figure?.pause?.(true); }, 760); /* the stage covers it by then */
  const canvas = box.firstChild, ink = canvas.getContext('2d'), sharp = Math.min(2, devicePixelRatio || 1); let was = 0, stop = false;
  const size = () => { canvas.width = Math.round(box.clientWidth * sharp); canvas.height = Math.round(box.clientHeight * sharp); };
  const step = (now) => { if (stop || brief !== mine) return; requestAnimationFrame(step); ink.setTransform(sharp, 0, 0, sharp, 0, 0); ink.clearRect(0, 0, canvas.width, canvas.height); draw(ink, now, Math.min(50, now - (was || now))); was = now; };
  size(); addEventListener('resize', size); requestAnimationFrame(() => { box.classList.add('on'); canvas.classList.add('on'); }); requestAnimationFrame(step);
  return { sharp, off() { clearTimeout(rest); figure?.pause?.(false); box.classList.remove('on'); removeEventListener('resize', size); setTimeout(() => { stop = true; box.remove(); }, 720); } };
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
    while (one.width > 260 && sizes.length < 5) { const next = document.createElement('canvas'); next.width = Math.round(one.width / 2); next.height = Math.round(one.height / 2); const ink = next.getContext('2d'); ink.imageSmoothingQuality = 'high'; ink.drawImage(one, 0, 0, next.width, next.height); sizes.push(await createImageBitmap(next)); one = next; }
    return sizes;
  })().catch((why) => { heapPictures.delete(name); console.warn('picture', why); return null; }));
  return heapPictures.get(name);
};
/* the smallest of its sizes that is still sharp at `need` points wide */
const heapSize = (sizes, need) => sizes.findLast((one) => one.width >= need) || sizes[0];

// When each lands, in ms from the start. days: what was lifted on each. The first ones fall one by one, then faster and faster. each, count: what the
// thing weighs and how many there are: one lands when you have lifted it, but never before half the pile stands, on the next of `beats`.
const heapHits = (days, each, count, beats) => {
  const many = days.length, long = Math.min(HEAP_LONG, 900 + many * 190), lands = Array.from({ length: many }, (_, at) => HEAP_FALL + 500 + long * (at / Math.max(1, many - 1)) ** 0.58), thud = [];
  let sum = 0, at = 0, last = lands[0] + long * 0.5;
  for (let next = 1; next <= count; next += 1) {
    while (at < many - 1 && sum + days[at] < each * next) { sum += days[at]; at += 1; }
    const least = Math.max(next === 1 ? last : last + (count > 6 ? 280 : 560), lands[at] + 60), on = beats?.find((beat) => beat >= least); last = on !== undefined && on - least < 700 ? on : least; thud.push(last);
  }
  return { lands, thud };
};
// The stage itself. room(): what of the screen it has, in points. count: how many of the thing stand there, all of them. Everything that lands calls
// landed(plates down, how close they fall, ms) or thud(which).
const heapOn = (mine, { days, thing, count, tall, you, plates, picture, room, beats, landed, thud, from: began = 0, name = 'You', bare = false }) => {
  const row = thing ? count : 0, colours = stageColours(), many = days.length, { lands, thud: thuds } = heapHits(days, thing?.kg || Infinity, row, beats), top = many * PLATE.thick, first = tall * 1.45;
  /* where each stands, in metres: you at the right, the pile beside you, then the things, in lines behind each other, as on a parade: as many beside each other as make them largest on this screen */
  const away = (line) => (thing.tilt ? 0.87 ** line : 1), back = (line) => (thing.tilt ? lineDeep * 0.94 * (1 - away(line)) / 0.13 : line * lineDeep); /* smaller the further back it stands: all the same size they looked piled on each other */
  const stood = (cols) => { const lines = Math.ceil(row / cols), wide = 2.2 + cols * thing.wide * 1.04 + (lines > 1 ? thing.wide * 0.3 : 0), high = Math.max(top * 1.08, thing.high + back(lines - 1)); return Math.min(place.wide / wide, place.high / high); };
  let place = room(); const lineDeep = thing ? Math.max(thing.deep * 1.05 * (thing.tilt || HEAP_TILT), (thing.high - thing.low) * (thing.tilt ? 0.36 : 0.52)) : 0;
  const cols = row ? Array.from({ length: row }, (_, at) => at + 1).reduce((best, one) => (stood(one) > stood(best) * 1.02 ? one : best), 1) : 0, lines = row ? Math.ceil(row / cols) : 0, step = thing ? thing.wide * 1.04 : 0, aside = lines > 1 ? step * 0.3 : 0, wall = PLATE.wide / 2 + 0.3;
  const PILE = -0.86, edge = thing ? PILE - wall - Math.max(0.3, thing.wide * 0.04) : 0, spot = (at) => { const line = Math.floor(at / cols), k = away(line), mid = edge - (cols * step + aside) / 2; return { x: mid + (edge - thing.wide / 2 - (at % cols) * step - (line % 2) * aside - mid) * k, y: back(line), k }; }, left = thing ? -(edge - thing.wide - (cols - 1) * step - aside) : 1.5;
  const slip = (at) => (at ? (((at * 7919) % 97) / 97 - 0.5) * 0.02 : 0), order = Array.from({ length: row }, (_, at) => at).sort((one, two) => spot(two).y - spot(one).y || two - one);
  const placed = () => { place = room(); }; addEventListener('resize', placed); /* asked once: every frame it made the page lay itself out again */
  let from = began, down = 0, hit = 0, view = first, wide = 1.75, shook = -1e9, hard = 0; const dust = [];
  const puff = (x, y, size, much) => { for (let at = 0; at < much; at += 1) { const side = at % 2 ? 1 : -1, far = 0.55 + ((at * 37) % 23) / 46; dust.push({ x: x + side * size * 0.42 * far, y, go: side * size * (0.1 + 0.16 * far), up: size * (0.015 + ((at * 17) % 11) / 260), size: size * (0.05 + ((at * 13) % 9) / 130), at: performance.now() }); } };
  const soft = document.createElement('canvas'); soft.width = soft.height = 64; { const ink = soft.getContext('2d'), round = ink.createRadialGradient(32, 32, 0, 32, 32, 32); round.addColorStop(0, `rgb(${plateRgb(colours.onRoom)} / 0.5)`); round.addColorStop(0.5, `rgb(${plateRgb(colours.onRoom)} / 0.16)`); round.addColorStop(1, `rgb(${plateRgb(colours.onRoom)} / 0)`); ink.fillStyle = round; ink.fillRect(0, 0, 64, 64); }
  /* one plate out of the picture of them: seen from above, or with the next one on it. y: its lower edge, metres over the floor */
  const plate = (ink, sizes, at, x, floor, px, y, face) => { const w = 0.46 * px, big = sizes[0], cut = big.width / 7, tallCut = cut * 150 / 460, h = w * 150 / 460; ink.drawImage(big, (at % 7) * cut, face ? 0 : tallCut, cut, tallCut, x + slip(at) * px - w / 2, floor - (y + PLATE.thick / 2) * px - h / 2, w, h); };
  /* the slabs: twelve plates that lie still, laid down once, as sharp as the nearest you see them, and in halves of that for when you stand further away */
  const slabs = [], slabPx = Math.min(1000, Math.min(place.high * 0.97 / first, place.wide * 0.94 / 1.75) * 2), slabWide = 0.5, slabOver = 0.1, slabHigh = HEAP_SLAB * PLATE.thick + slabOver * 2, plateNear = [heapSize(plates, 0.46 * slabPx * 7)];
  const lay = (at) => {
    const which = Math.floor(at / HEAP_SLAB); let slab = slabs[which];
    if (!slab) { const canvas = document.createElement('canvas'); canvas.width = Math.ceil(slabWide * slabPx); canvas.height = Math.ceil(slabHigh * slabPx); slab = slabs[which] = { sizes: [canvas], ink: canvas.getContext('2d') }; slab.ink.imageSmoothingQuality = 'medium'; }
    plate(slab.ink, plateNear, at, slab.sizes[0].width / 2, slab.sizes[0].height - slabOver * slabPx, slabPx, (at % HEAP_SLAB) * PLATE.thick, false);
    if (at % HEAP_SLAB === HEAP_SLAB - 1) { for (let one = slab.sizes[0]; one.width > 24;) { const next = document.createElement('canvas'); next.width = Math.ceil(one.width / 2); next.height = Math.ceil(one.height / 2); next.getContext('2d').drawImage(one, 0, 0, next.width, next.height); slab.sizes.push(next); one = next; } slab.sizes.forEach((one, size) => createImageBitmap(one).then((ready) => { slab.sizes[size] = ready; }, () => {})); }
  };
  let end = null; const done = new Promise((ready) => { end = ready; });
  const last = Math.max(lands.at(-1), thuds.at(-1) ?? 0), THING_FALL = 430;
  const stage = stageOn(mine, (ink, now, gone) => {
    from ||= now; const t = now - from, calm = reducedMotion.matches, was = down;
    while (down < many && lands[down] <= t) { if (down) lay(down - 1); down += 1; }
    if (down !== was) landed(down, (lands[down - 1] ?? 0) - (lands[down - 2] ?? -1e4));
    while (hit < thuds.length && thuds[hit] <= t) { const under = spot(hit); thud(hit); if (!calm) { shook = now; hard = Math.min(7, 3 + thing.kg / 14000); puff(under.x, under.y, thing.wide, 14); } hit += 1; }
    if (end && t > last + 420) { end(); end = null; }
    /* the view goes back with the pile, and in time for what is about to land */
    const farther = thing ? plateSmooth(thuds[0] - 1000, thuds[0] - 150, t) : 0, pile = Math.min(top, down * PLATE.thick);
    const wantHigh = Math.max(first, down === many ? top * 1.08 + 0.25 : pile * 1.13 + tall * 0.42, farther * (thing ? thing.high + back(lines - 1) : 0)), wantWide = 1.75 + (left + 0.45 - 1.75) * farther, ease = 1 - Math.exp(-gone / (farther ? 190 : 420)); view += (wantHigh - view) * ease; wide += (wantWide - wide) * ease;
    const px = Math.min(place.high * 0.96 / view, place.wide * 0.94 / wide), y0 = place.top + place.high - Math.max((thing?.low || 0) * px * farther, (place.high - view * px) * (0.3 + 0.14 * farther) + (thing?.low || 0) * px * farther), x0 = place.left + place.wide / 2 + (wide / 2 - 0.42) * px, since = now - shook;
    ink.save(); if (since < 500) ink.translate(0, hard * Math.exp(-since / 110) * Math.cos(since / 24)); /* one push down and back, some eight pictures long: quicker than that it only flickers */
    stagePool(ink, colours, x0 - (0.45 + (left - 1.3) * 0.5 * farther) * px, y0, (1.6 + (left - 1.3) * 0.62 * farther) * px, Math.min(place.high * 0.14, (0.3 + (thing?.deep || 0) * 0.2 * farther) * px)); ink.imageSmoothingQuality = 'medium';
    /* the things, the furthest first */
    for (const at of order) {
      const passed = t - thuds[at], goal = spot(at), high = (y0 - goal.y * px) / px + thing.low; if (passed < -THING_FALL) continue;
      const s = passed / 1000, k = Math.min(1, 1 + passed / THING_FALL), fall = passed < 0 ? (1 - k * k) * high : 0, sink = passed < 0 || calm ? 0 : thing.soft * Math.exp(-s / 0.13) * Math.sin(s * 21), one = heapSize(picture, thing.sprite * px * stage.sharp), w = thing.sprite * px * goal.k, h = w * one.height / one.width, x = x0 + goal.x * px, y = y0 - goal.y * px;
      ink.globalAlpha = Math.max(0.12, 1 - fall / high) ** 2; stageShadow(ink, x + (thing.foot[0] - 0.5) * w, y, thing.wide * 0.42 * px * goal.k, Math.max(2, thing.deep * 0.5 * (thing.tilt || HEAP_TILT) * px * goal.k)); ink.globalAlpha = 1;
      const squat = h * (1 - sink); ink.drawImage(one, x - w / 2, y - fall * px - squat * thing.foot[1], w, squat);
    }
    /* the pile: its slabs, the plate on top, and the ones in the air */
    const cx = x0 + PILE * px, need = slabWide * px * stage.sharp; stageShadow(ink, cx, y0, 0.27 * px, 0.05 * px);
    slabs.forEach(({ sizes }, which) => { const one = heapSize(sizes, need); ink.drawImage(one, cx - slabWide * px / 2, y0 - (which * HEAP_SLAB * PLATE.thick + slabHigh - slabOver) * px, slabWide * px, slabHigh * px); });
    const near = [heapSize(plates, 0.46 * px * stage.sharp * 7)];
    if (down) { const s = t - lands[down - 1], hop = calm || down > 40 ? 0 : 0.016 * Math.exp(-s / 60) * Math.abs(Math.sin(s / 26)); plate(ink, near, down - 1, cx, y0, px, (down - 1) * PLATE.thick + hop, true); }
    for (let at = down; at < many && lands[at] - HEAP_FALL <= t; at += 1) { const k = (t - lands[at] + HEAP_FALL) / HEAP_FALL; ink.globalAlpha = Math.min(1, k * 5); plate(ink, near, at, cx, y0, px, at * PLATE.thick + (1 - k * k) * view * 0.36, true); } ink.globalAlpha = 1;
    stageShadow(ink, x0, y0, 0.34 * px); stageYou(ink, you, x0, y0, tall * px);
    for (let at = dust.length - 1; at >= 0; at -= 1) { const one = dust[at], age = (now - one.at) / 1500; if (age >= 1) { dust.splice(at, 1); continue; } const out = 1 - (1 - age) ** 3, r = one.size * (0.5 + 1.9 * out) * px; ink.globalAlpha = 0.3 * (1 - age) ** 2; ink.drawImage(soft, x0 + (one.x + one.go * out) * px - r * 1.5, y0 - (one.y + one.up * out) * px - r, r * 3, r * 2); } ink.globalAlpha = 1;
    if (tall * px < 64 && farther === 1) { ink.fillStyle = colours.onRoom; ink.font = letters; ink.textAlign = 'center'; ink.fillText(name, Math.min(x0, place.left + place.wide - ink.measureText(name).width / 2 - 10), y0 + 20); } /* so far away you are small: said once, under your feet: over them it lay on the pile */
    ink.restore();
  }, bare), letters = `600 14px ${getComputedStyle(document.body).fontFamily}`;
  return { done, long: last + 420, top, off() { removeEventListener('resize', placed); stage.off(); } };
};

// What it sounds like (Marcus, 29 Dec: "Find a plate, like a steel sound for when the plates clang and land on each other, and really make sure it
// feels satisfying … When a tank lands … feel the weight … but not disturb the music that much"): real recordings of plates and heavy things that
// landed (public/things/SOURCES.md), six plates and two heavy ones after each other in one file. They go past the music's own volume, straight to
// the one the sound button turns off, so the music steps back while they fall: beside the song at its full they could not be heard
// (Marcus, 29 Dec: "Can't even hear the sound"). Never the same one twice in a row, a little brighter the higher the pile.
const HEAP_SLOT = [0, 1, 2, 3, 4, 5, 6, 8.35];
let heapTape = null;
const heapSound = async (mine) => {
  const { sound } = mine, { ac, all } = sound || {}; if (!ac || !all) return () => {};
  heapTape ||= fetch('/things/landing.mp3').then((answer) => (answer.ok ? answer.arrayBuffer() : null)).catch(() => null);
  const raw = await heapTape; if (!raw) { heapTape = null; return () => {}; }
  const tape = await ac.decodeAudioData(raw.slice(0)).catch(() => null); if (!tape) return () => {};
  /* a phone may put a little silence before it: where each one really begins is looked up */
  const wave = tape.getChannelData(0), { sampleRate } = tape, starts = HEAP_SLOT.map((from) => { let at = Math.round(from * sampleRate); const end = Math.min(wave.length, at + sampleRate * 0.2); while (at < end && Math.abs(wave[at]) < 0.03) at += 1; return Math.max(0, at / sampleRate - 0.002); });
  let last = -1, turn = 0, back = 0, heard = 0; const under = 0.32; soundMain(sound, under, 0.25);
  const out = ac.createDynamicsCompressor(); out.threshold.value = -5; out.knee.value = 4; out.ratio.value = 14; out.attack.value = 0.001; out.release.value = 0.09; out.connect(all); /* many at once never crackle */
  const play = (heavy, loud, fast = 1) => {
    if (brief !== mine || sound.muted) return;
    const now = performance.now(); if (!heavy && now - heard < 45) return; if (!heavy) heard = now;
    if (heavy) { soundMain(sound, 0.12, 0.008); clearTimeout(back); back = setTimeout(() => { if (brief === mine) soundMain(sound, under, 0.3); }, 300); }
    let which = heavy ? 6 + (turn++ % 2) : Math.floor(Math.random() * 6); if (!heavy && which === last) which = (which + 1) % 6; last = which;
    const one = ac.createBufferSource(), gain = ac.createGain(); one.buffer = tape; one.playbackRate.value = fast * (0.98 + Math.random() * 0.04); gain.gain.value = loud; one.connect(gain); gain.connect(heavy ? all : out); one.start(0, starts[which], heavy ? 2.3 : 0.93); one.onended = () => gain.disconnect();
  };
  play.off = () => { clearTimeout(back); if (brief === mine) soundMain(sound, 1, 0.5); setTimeout(() => out.disconnect(), 2600); }; return play;
};

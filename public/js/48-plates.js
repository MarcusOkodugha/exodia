// The Wrap's pile and what you lifted, on one stage at once (Marcus, 28 Dec: "stacking 20 kg plates, and … stack pile next to the house or a car
// or something, or … yourself"; 29 Dec: "show the stack next to the object, obviously. This can all be happening at the same time while you're
// showing the tone"): a 20 kg plate for each day you trained, with what you lifted that day counted up as it lands; and what you lifted in all,
// as things that weigh it (50-weighs.js), which land until they weigh that much. You, the pile and the thing are true to scale.
//
// Nothing here is drawn by code (Marcus, 29 Dec: "they look like toys"): the pictures in public/things are rendered from real 3D models, all seen from
// the same height (HEAP_TILT) in the same light (public/things/SOURCES.md, tools/things). Nothing that lands points at you: its front is to the
// left, and you stand at the right. How the plates land (Marcus, 29 Dec, about plates in armfuls on the beat: "they fall less satisfying"; so as in
// v1009, which he liked): one by one, each heard, slowly at first and then faster and faster, never held to the beat. The heavy things come down on
// the beat while the rest of them still falls. The view only shakes when something heavy lands, never for a car: it read as lag.
//
// Light for a phone ("The plates falling now lagging", 29 Dec): plates that lie still are kept in slabs, so a picture is some ten images however tall
// the pile is, every image is one the graphics chip has already, and the 3D figure behind the stage rests while the stage covers it.
//
// The plate is a deep dish in bare machined steel (Marcus, 29 Dec: "Look at these Rogue Arnold deep dish plates … These are the plates we should
// use in the highest quality possible"): the shape and the steel, never their name or their figure. 450 mm across and 50 mm wide, Rogue's own
// measurements of its 45 lb one; ours weighs 20 kg in steel by its own volume (tools/things/dish.py). The first one hangs in front of you, turns and lands.
/* 49 mm thick: a 20 kg training plate as on Marcus's own photos, measured (30 Dec: "I hope our math on how long the plates should be is correct"). The one number for how high anything of them stands */
const PLATE = { wide: 0.45, thick: 0.049 }, HEAP_TILT = 0.17, HEAP_LONG = 6800, HEAP_FALL = 340, HEAP_SLAB = 12, HEAP_FIRST = 1500;
/* plate.webp: the plate turning from its face to lying flat, twelve pictures, seen from so many degrees over it */
const PLATE_TURN = [74, 69, 63, 57, 50, 43, 36, 30, 24, 19, 14, 9.79];
// Your figure as it stands now, cut to its own edges, out of the next picture drawn of it.
const plateYou = (figure) => new Promise((done) => {
  const late = setTimeout(() => { figure?.film?.(null); done(null); }, 1500);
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

// When each lands, in ms from the start. many: how many plates. The first hangs in front of you a moment, then they fall one by one, faster and faster. load: the
// things and how many of each, the lightest first: cars closer and closer together, the heavy ones each on the next of `beats`, the temple after a breath.
const heapHits = (many, load, beats) => {
  const long = Math.min(HEAP_LONG, 900 + many * 190), lands = Array.from({ length: many }, (_, at) => HEAP_FIRST + long * (at / Math.max(1, many - 1)) ** 0.58), thud = [];
  let last = HEAP_FIRST + 300;
  load.forEach(({ thing, count }, kind) => { for (let at = 0; at < count; at += 1) {
    const light = thing.kg < 5000, least = last + (light ? (at ? Math.max(count > 20 ? 640 / count : 105, 430 * 0.76 ** at) : 600) : at ? Math.max(300, 600 * 0.86 ** at) : kind ? (thing.near ? 1000 : 650) : 700), on = light ? undefined : beats?.find((beat) => beat >= least - 20);
    last = on !== undefined && on - least < 500 ? on : least; thud.push(last);
  } });
  return { lands, thud };
};
// Where it all stands, in metres: everything that landed stays and stands together (Marcus, 29 Dec: "show all the cars and vehicles same time"; before that
// one kind made room for the next), as on a parade photographed from a little over the ground: you and your plates in front, the lowest first and the tallest
// last, as in a class picture, so nothing hides: cars beside the pile, tanks, coaches, the temple. Every size is real, and what stands further back is smaller and higher up, by how far away
// it is. The front rows keep to the left of the pile; from where the ground is over your head the rows go on behind you. Of all the ways to line them up,
// the one that shows them largest on this screen.
const HEAP_DEEP = 60, HEAP_EYE = HEAP_DEEP * Math.tan(HEAP_TILT);
// The 911's rear lights are on (Marcus, 2 Jan: "The Porsche light bar glowing. I don't even see it … glow realistically"): lamps.webp is their light alone, laid over car.webp, bloom.webp only what of it hangs in the air.
// Where it lies on the car's picture, and the middle of the bar, the picture being 1 wide and 1 high. They flare as the car lands, as when it brakes. A camera's bloom is as wide for a car
// far away as for one near by, so the smaller a car stands here, the more of it there is.
const LAMP = { left: 0.5, top: -0.16, wide: 0.66, high: 1.36, x: 0.83, y: 0.458 };
const heapLamps = (ink, sizes, x, y, w, h, passed, sharp) => {
  const flare = passed < 0 ? 0 : Math.exp(-passed / 420), was = ink.globalAlpha, far = Math.min(1, Math.max(0, (230 - w) / 130));
  const lay = (picture, size, light) => { const one = heapSize(picture, w * LAMP.wide * size * sharp); ink.globalAlpha = was * light; ink.drawImage(one, x + w * (LAMP.x + (LAMP.left - LAMP.x) * size), y + h * (LAMP.y + (LAMP.top - LAMP.y) * size), w * LAMP.wide * size, h * LAMP.high * size); };
  lay(sizes.lamps, 1, 0.88 + 0.12 * flare); if (far + flare > 0.03) lay(sizes.bloom, 1.25 + 0.35 * far, Math.min(0.75, 0.25 * far + 0.45 * flare)); ink.globalAlpha = was;
};
const heapParade = (load, place, high, edge, tall) => {
  const right = 0.5, most = Math.max(...load.map(({ thing }) => thing.wide)), crowd = load[0]?.count > 20, ways = load.map(({ thing, count }) => { const all = Array.from({ length: Math.min(count, 8) }, (_, at) => at + 1).filter((cols) => cols * thing.wide <= Math.max(most * 1.7, thing.wide * 3) || place.wide > place.high); if (crowd) return [Math.min(count, thing === load[0].thing ? (count > 45 ? 4 : 3) : thing.near ? 1 : 2)]; return all.length ? all : [1]; }); /* a year's Porsches stand three beside each other, the tanks two: in two long rows the tanks and the temple behind them got small */
  const rows = load.map((_, at) => at).sort((one, two) => load[one].thing.high - load[two].thing.high); let best = null;
  const stand = (cols) => {
    let far = 1.2, before = 0; const kinds = []; rows.forEach((kind, row) => {
      const { thing, count } = load[kind], near = thing.near || 1, across = cols[kind], step = thing.wide * 1.06 * near, solid = thing.high - thing.low, those = [];
      if (row) far += thing.deep * 0.5 + before; if (row === 1) far = Math.max(far, HEAP_DEEP * tall / (HEAP_EYE - tall));
      for (let line = 0; line * across < count; line += 1) {
        const away = HEAP_DEEP / (HEAP_DEEP + far), k = away * near, y = HEAP_EYE * (1 - away), here = Math.min(across, count - line * across), end = y > tall * 0.98 ? right : edge;
        const span = ((across - 1) * step + thing.wide) * k, slide = across * 2 > count && here === across && line === 0 ? 0 : 0.22 * step * k * (line % 2);
        for (let at = 0; at < here; at += 1) those.push({ thing, kind, k, y, far, half: thing.wide / 2 * k, x: at * step * k + thing.wide / 2 * k + slide, end, span: Math.max(span, (here - 1) * step * k + thing.wide * k + slide), top: y + solid * k, low: thing.low * k - y });
        far += Math.max(thing.deep * 0.8, solid * k * 0.46 * (HEAP_DEEP + far) ** 2 / (HEAP_EYE * HEAP_DEEP));
      }
      if (count > 20) those.sort((one, two) => one.far - two.far || two.x - one.x); /* the one beside the pile first */ before = -thing.deep * 0.25; kinds[kind] = those;
    });
    const spots = kinds.flat(), left = Math.min(...spots.map(({ end, span }) => end - span)), top = Math.max(...spots.map((spot) => spot.top));
    for (const spot of spots) spot.x += left + (spot.end - left - spot.span) / 2; /* each row in the middle of the room it has */
    const size = Math.min(place.wide / (right - left), place.high / Math.max(top, high)), shown = size * (spots.reduce((sum, { k, thing }) => sum + k * thing.wide, 0) / spots.length) ** 0.35;
    if (!best || shown > best.shown * 1.01) best = { shown, kinds };
  };
  const pick = (cols) => { if (cols.length === load.length) stand(cols); else for (const one of ways[cols.length]) pick([...cols, one]); };
  if (load.length) pick([]); return best?.kinds || [];
};
// The stage itself. room(): what of the screen it has, in points. load: what lands, [{ thing, count, picture }]. Everything that lands calls landed(plates down,
// how close they fall, ms) or thud(thing, how many of it); big(kg): what stands large over it, what has landed so far. says(kg): how a weight is written.
// on: more is to come (goOn): then the plates don't stop at one for each day, they go on falling as fast as they do by then until the pile is as high as it gets
// (Marcus, 30 Dec: "Don't have the plates stop stacking, just keep stacking them … until we show the Burj Khalifa").
const heapOn = (mine, { many: days, load, tall, you, plates, turning, room, beats, landed, thud, big, says, from: began = 0, name = 'You', bare = false, on = 0, lamps = null }) => {
  const colours = stageColours(), { lands, thud: thuds } = heapHits(days, load, beats), heavy = Math.max(lands.at(-1), thuds.at(-1) ?? 0), even = Math.max(26, Math.min(90, days > 1 ? lands.at(-1) - lands.at(-2) : 90));
  /* on: how many plates all of it is. Never more than half of what is left before the view goes back, so a small log still sees its pile grow */
  const pace = on ? Math.max(even, (heavy + 1500 - lands.at(-1)) / Math.max(1, (on - days) / 2)) : even;
  if (on) for (let at = lands.at(-1) + pace; at < heavy + 1500; at += pace) lands.push(at);
  const many = lands.length, top = many * PLATE.thick, first = tall * 1.45, calm = reducedMotion.matches;
  /* where each stands: you at the right, the pile beside you, then the things */
  let place = room(); const PILE = -0.86, edge = PILE - PLATE.wide / 2 - 0.55, pictures = load.map(({ picture }) => picture);
  const kinds = heapParade(load, place, top * 1.08, edge, tall), spots = kinds.flat(), order = spots.map((_, at) => at).sort((one, two) => spots[two].far - spots[one].far || two - one);
  /* what the view must hold from each kind on: all that stands there already, too. over: how high it reaches */
  let nth = 0; const holds = kinds.map((those, kind) => { const at = thuds[nth], all = kinds.slice(0, kind + 1).flat(); nth += those.length; return { at, wide: 0.45 - Math.min(...all.map(({ x, half }) => x - half)), high: Math.max(...all.map((spot) => spot.top)), low: Math.max(0, ...all.map(({ low: under }) => under)) }; });
  /* many Porsches: the first lands right beside your plates with the view close on it and its lights, and the view goes back as the others come down around it */
  if (load[0]?.count > 20) { const all = holds.shift(), close = kinds[0].slice(0, load[0].count); for (let at = Math.min(12, close.length) - 1; at >= 0; at -= 1) { const those = close.slice(0, at + 1); holds.unshift({ at: at ? thuds[at] + 760 : all.at, wide: 0.45 - Math.min(...those.map(({ x, half }) => x - half)), high: Math.max(...those.map((spot) => spot.top)), low: Math.max(0, ...those.map(({ low: under }) => under)) }); } holds.splice(12, 0, { ...all, at: thuds[12] + 760 }); }
  const slip = (at) => (at ? (((at * 7919) % 97) / 97 - 0.5) * 0.02 : 0);
  const placed = () => { place = room(); }; addEventListener('resize', placed); /* asked once: every frame it made the page lay itself out again */
  let climb = null, stood = null, px0 = 0, from = began, down = 0, hit = 0, view = first, wide = 1.75, low = 0, shook = -1e9, hard = 0, sum = 0, shown = 0; let over = 0; const dust = [], tags = [];
  const puff = (x, y, size, much) => { for (let at = 0; at < much; at += 1) { const side = at % 2 ? 1 : -1, far = 0.55 + ((at * 37) % 23) / 46; dust.push({ x: x + side * size * 0.42 * far, y, go: side * size * (0.1 + 0.16 * far), up: size * (0.015 + ((at * 17) % 11) / 260), size: size * (0.05 + ((at * 13) % 9) / 130), at: performance.now() }); } };
  const soft = document.createElement('canvas'); soft.width = soft.height = 64; { const ink = soft.getContext('2d'), round = ink.createRadialGradient(32, 32, 0, 32, 32, 32); round.addColorStop(0, `rgb(${plateRgb(colours.onRoom)} / 0.5)`); round.addColorStop(0.5, `rgb(${plateRgb(colours.onRoom)} / 0.16)`); round.addColorStop(1, `rgb(${plateRgb(colours.onRoom)} / 0)`); ink.fillStyle = round; ink.fillRect(0, 0, 64, 64); }
  /* one plate out of the picture of them: seen from above, or with the next one on it. y: its lower edge, metres over the floor */
  const plate = (ink, sizes, at, x, floor, px, y, face) => { const w = 0.46 * px, big = sizes[0], cut = big.width / 7, tallCut = cut * 150 / 460, h = w * 150 / 460; ink.drawImage(big, (at % 7) * cut, face ? 0 : tallCut, cut, tallCut, x + slip(at) * px - w / 2, floor - (y + PLATE.thick / 2) * px - h / 2, w, h); };
  /* a plate in the air, seen from so many degrees over it: the two pictures nearest to that, each as high as it is just then, one over the other */
  const turned = (ink, degrees, x, y, px, light = 1) => {
    const e = Math.max(PLATE_TURN.at(-1), Math.min(PLATE_TURN[0], degrees)), next = Math.max(1, PLATE_TURN.findIndex((one) => one <= e)), wideIn = 0.468 * px, big = heapSize(turning, wideIn * stage.sharp * 4), cut = big.width / 4, sin = (one) => Math.sin(one * Math.PI / 180);
    const lay2 = (at, alpha) => { const h = wideIn * sin(e) / sin(PLATE_TURN[at]); ink.globalAlpha = alpha * light; ink.drawImage(big, (at % 4) * cut, Math.floor(at / 4) * cut, cut, cut, x - wideIn / 2, y - h / 2, wideIn, h); };
    lay2(next - 1, 1); lay2(next, (PLATE_TURN[next - 1] - e) / (PLATE_TURN[next - 1] - PLATE_TURN[next])); ink.globalAlpha = 1;
  };
  /* the slabs: twelve plates that lie still, laid down once, as sharp as the nearest you see them, and in halves of that for when you stand further away */
  const slabs = [], slabPx = Math.min(1000, Math.min(place.high * 0.97 / first, place.wide * 0.94 / 1.75) * 2), slabWide = 0.5, slabOver = 0.1, slabHigh = HEAP_SLAB * PLATE.thick + slabOver * 2, plateNear = [heapSize(plates, 0.46 * slabPx * 7)];
  const lay = (at) => {
    const which = Math.floor(at / HEAP_SLAB); let slab = slabs[which];
    if (!slab) { const canvas = document.createElement('canvas'); canvas.width = Math.ceil(slabWide * slabPx); canvas.height = Math.ceil(slabHigh * slabPx); slab = slabs[which] = { sizes: [canvas], ink: canvas.getContext('2d') }; slab.ink.imageSmoothingQuality = 'medium'; }
    plate(slab.ink, plateNear, at, slab.sizes[0].width / 2, slab.sizes[0].height - slabOver * slabPx, slabPx, (at % HEAP_SLAB) * PLATE.thick, false);
    if (at % HEAP_SLAB === HEAP_SLAB - 1) { for (let one = slab.sizes[0]; one.width > 24;) { const next = document.createElement('canvas'); next.width = Math.ceil(one.width / 2); next.height = Math.ceil(one.height / 2); next.getContext('2d').drawImage(one, 0, 0, next.width, next.height); slab.sizes.push(next); one = next; } slab.sizes.forEach((one, size) => createImageBitmap(one).then((ready) => { slab.sizes[size] = ready; }, () => {})); }
  };
  /* a weight, written once, not anew for every picture */
  const labels = new Map(), label = (words) => { let one = labels.get(words); if (!one) { one = document.createElement('canvas'); const ink = one.getContext('2d'), font = `600 ${far ? 24 : 17}px ${letters}`; ink.font = font; one.width = Math.ceil((ink.measureText(words).width + 16) * stage.sharp); one.height = 32 * stage.sharp; ink.scale(stage.sharp, stage.sharp); ink.font = font; ink.fillStyle = colours.onRoom; ink.textAlign = 'center'; ink.fillText(words, one.width / stage.sharp / 2, 26); labels.set(words, one); } return one; };
  let end = null; const done = new Promise((ready) => { end = ready; });
  const last = heavy, THING_FALL = 430, far = desktopQuery.matches;
  const stage = stageOn(mine, (ink, now, gone) => {
    from ||= now; const t = now - from, was = down;
    while (!climb && down < many && lands[down] <= t) { if (down) lay(down - 1); down += 1; }
    if (down !== was) landed(down, (lands[down - 1] ?? 0) - (lands[down - 2] ?? -1e4));
    while (hit < thuds.length && thuds[hit] <= t) {
      const spot = spots[hit], { thing } = spot, count = spots.slice(0, hit + 1).filter(({ kind }) => kind === spot.kind).length, car = thing.kg < 5000; thud(thing, count); sum += thing.kg;
      if (thing.kg < 300000 && (count === 1 || thuds[hit] - thuds[hit - 1] > 280)) /* over the temple stand the tonnes themselves, its weight is in the words below */ tags.push({ spot, words: says(thing.kg), at: now });
      if (!calm) { if (!car) { shook = now; hard = Math.min(7, 3 + thing.kg / 14000); } puff(spot.x, spot.y, thing.wide * spot.k, car ? (hit < 12 ? 6 : 2) : 14); } hit += 1;
    }
    if (shown !== sum) { shown = sum - shown < 60 ? sum : shown + (sum - shown) * (1 - Math.exp(-gone / 70)); } /* the tonnes run up to what has landed */
    if (end && t > last + (on ? 260 : 420)) { end(); end = null; }
    /* the view goes back with the pile, and in time for what is about to land */
    const hold = holds.findLast(({ at }) => t > at - 900), farther = thuds.length ? plateSmooth(thuds[0] - 900, thuds[0] - 100, t) : 0, pile = Math.min(top, down * PLATE.thick);
    const wantHigh = Math.max(first, down === many ? top * 1.08 + 0.25 : pile * 1.13 + tall * 0.42, hold ? place.high * 0.96 * (hold.high + hold.low) / (place.high * 0.975 - 44 - 0.9 * (far ? Math.min(150, place.wide * 0.15) : Math.min(76, place.wide * 0.19))) : 0), /* what landed stands clear under the tonnes, whatever it is (Marcus, 30 Dec: "You don't even see the marble building"; 31 Dec: they lay on the coach's roof) */ wantWide = Math.max(1.75, hold?.wide || 0), ease = 1 - Math.exp(-gone / (hold ? 230 : 420)); view += (wantHigh - view) * ease; wide += (wantWide - wide) * ease; low += ((hold?.low || 0) - low) * ease;
    let px = Math.min(place.high * 0.96 / view, place.wide * 0.94 / wide), y0 = place.top + place.high - Math.max(low * px, (place.high - view * px) * (0.3 + 0.14 * farther) + low * px), x0 = place.left + place.wide / 2 + (wide / 2 - 0.42) * px; const since = now - shook;
    if (climb) { const at = climb.go(now, px, x0, y0); ({ px, x0, y0 } = at); climb.behind(ink, at); } else px0 = px;
    ink.save(); if (since < 500) ink.translate(0, hard * Math.exp(-since / 110) * Math.cos(since / 24)); /* one push down and back, some eight pictures long: quicker than that it only flickers */
    stagePool(ink, colours, x0 - (0.45 + (wide - 1.75) * 0.5) * px, y0, (1.6 + (wide - 1.75) * 0.62) * px, Math.min(place.high * 0.14, (0.3 + (wide - 1.75) * 0.14) * px)); ink.imageSmoothingQuality = 'medium';
    /* the things, the furthest first */
    for (const at of order) {
      const passed = t - thuds[at], spot = spots[at], { thing } = spot, high = (y0 - spot.y * px) / px + thing.low; if (passed < -THING_FALL) continue;
      const s = passed / 1000, k = Math.min(1, 1 + passed / THING_FALL), fall = passed < 0 ? (1 - k * k) * high : 0, sink = passed < 0 || calm ? 0 : thing.soft * Math.exp(-s / 0.13) * Math.sin(s * 21), one = heapSize(pictures[spot.kind], thing.sprite * px * spot.k * stage.sharp), w = thing.sprite * px * spot.k, h = w * one.height / one.width, x = x0 + spot.x * px, y = y0 - spot.y * px;
      ink.globalAlpha = Math.max(0.12, 1 - fall / high) ** 2; stageShadow(ink, x + (thing.foot[0] - 0.5) * w, y, thing.wide * 0.42 * px * spot.k, Math.max(2, thing.deep * 0.065 * px * spot.k)); ink.globalAlpha = 1;
      const squat = h * (1 - sink); ink.drawImage(one, x - w / 2, y - fall * px - squat * thing.foot[1], w, squat); if (lamps && thing.picture === 'car') heapLamps(ink, lamps, x - w / 2, y - fall * px - squat * thing.foot[1], w, squat, passed, stage.sharp);
    }
    /* the pile: its slabs, the plate on top, and the ones in the air */
    const cx = x0 + PILE * px, need = slabWide * px * stage.sharp; if (down) stageShadow(ink, cx, y0, 0.27 * px, 0.05 * px);
    if (climb) climb.pile(ink, cx, y0); else slabs.forEach(({ sizes }, which) => { const one = heapSize(sizes, need); ink.drawImage(one, cx - slabWide * px / 2, y0 - (which * HEAP_SLAB * PLATE.thick + slabHigh - slabOver) * px, slabWide * px, slabHigh * px); });
    const near = [heapSize(plates, 0.46 * px * stage.sharp * 7)];
    if (down && !climb) { const s = t - lands[down - 1], hop = calm || down > 40 ? 0 : 0.016 * Math.exp(-s / 60) * Math.abs(Math.sin(s / 26)); plate(ink, near, down - 1, cx, y0, px, (down - 1) * PLATE.thick + hop, true); }
    stageShadow(ink, x0, y0, 0.34 * px); stageYou(ink, you, x0, y0, tall * px);
    if (!climb) for (let at = Math.max(1, down); at < many && lands[at] - HEAP_FALL <= t; at += 1) {
      const k = (t - lands[at] + HEAP_FALL) / HEAP_FALL, y = at * PLATE.thick + (1 - k * k) * view * 0.36, light = Math.min(1, k * 5);
      if (turning && !calm && at < 14) turned(ink, 10 + 38 * (1 - k) ** 0.8, cx, y0 - (y + PLATE.thick / 2) * px, px, light); else { ink.globalAlpha = light; plate(ink, near, at, cx, y0, px, y, true); ink.globalAlpha = 1; }
    }
    /* the first: large in front of you, it turns from its face to lying flat, and lands */
    if (!down && t > 0) {
      const flat = y0 - PLATE.thick / 2 * px, k = Math.max(0, (t - HEAP_FIRST + 420) / 420), fall = k * k, light = Math.min(1, t / 260);
      if (!turning || calm) { ink.globalAlpha = light; plate(ink, near, 0, cx, y0, px, (1 - fall) * 0.6, true); ink.globalAlpha = 1; }
      else { const big = Math.min(place.wide * 0.8, place.high * 0.6) / 0.468 * (0.94 + 0.06 * plateSmooth(0, 900, t)); turned(ink, 74 - 22 * plateSmooth(150, HEAP_FIRST - 420, t) - 42 * plateSmooth(HEAP_FIRST - 560, HEAP_FIRST, t), place.left + place.wide / 2 + (cx - place.left - place.wide / 2) * fall, place.top + place.high * 0.46 + (flat - place.top - place.high * 0.46) * fall, big + (px - big) * fall ** 0.6, light); }
    }
    for (let at = dust.length - 1; at >= 0; at -= 1) { const one = dust[at], age = (now - one.at) / 1500; if (age >= 1) { dust.splice(at, 1); continue; } const out = 1 - (1 - age) ** 3, r = one.size * (0.5 + 1.9 * out) * px; ink.globalAlpha = 0.3 * (1 - age) ** 2; ink.drawImage(soft, x0 + (one.x + one.go * out) * px - r * 1.5, y0 - (one.y + one.up * out) * px - r, r * 3, r * 2); } ink.globalAlpha = 1;
    ink.fillStyle = colours.onRoom; ink.textAlign = 'center';
    /* what it weighs, over each as it lands (Marcus, 29 Dec) */
    for (const { spot, words, at } of tags) { const age = now - at, light = Math.min(1, age / 90) * (1 - plateSmooth(520, 860, age)); if (light <= 0) continue; const one = label(words), half = one.width / stage.sharp / 2; ink.globalAlpha = light; ink.drawImage(one, Math.max(place.left + half, Math.min(place.left + place.wide - half, x0 + spot.x * px)) - half, y0 - spot.top * px - 38, half * 2, 32); } ink.globalAlpha = 1;
    /* from the first car on all you lifted: large, right over what is landing, the one place to look (Marcus, 29 Dec: "my total ton in bigger text … eyes can't be split like that") */
    if (climb) climb.says(ink); else if (down) {
      const size = far ? Math.min(150, place.wide * 0.15) : Math.min(76, place.wide * 0.19), words = big(hit ? shown : 0), reach = hold ? hold.high : 0; over += ((hold ? reach * px + 40 : 0) - over) * (over ? ease : 1);
      const middle = place.left + (cx - 0.3 * px - place.left) / 2, foot = Math.max(place.top + size * 0.86, Math.min(y0 - over, place.top + place.high * 0.62)); ink.font = `600 ${size}px ${letters}`; ink.globalAlpha = Math.min(1, (t - lands[0]) / 200); const room2 = (cx - 0.3 * px - place.left) - 16, w = ink.measureText(words).width;
      ink.fillText(words, middle, foot, w > room2 ? room2 : undefined); ink.globalAlpha = 1; stood = { x: middle - Math.min(w, room2) / 2, y: foot, size: size * Math.min(1, room2 / w), words };
    }
    if (tall * px < 64 && farther === 1) { ink.font = `600 14px ${letters}`; ink.fillText(name, Math.min(x0, place.left + place.wide - ink.measureText(name).width / 2 - 10), y0 + 20); } /* so far away you are small: said once, under your feet: over them it lay on the pile */
    ink.restore();
  }, bare), letters = getComputedStyle(document.body).fontFamily;
  // The same pile goes on from where it stands (Marcus, 30 Dec: "you don't need to start stacking 2 times … just continue stacking and then speed it up by the
  // end after we've dropped all the marble house and everything, and then just show it next to the Burj Khalifa and then move on"): the view goes back with
  // it, faster and faster, and stops when the last plate lies. You and what landed grow smaller too, but only so far: from there on you stand in front of it
  // all, and the pile and the building behind you are true to each other ("Have yourself visible at all times").
  // Under a building's height there is none: then you, what landed and the pile are all true to each other (Marcus, 31 Dec: "The stack does not look 52 meters
  // high … If it's supposed to be 52 meters, then make it"), and only a pile thinner than a hair is drawn a little wider.
  const goOn = ({ metres, building, picture, clang, passed, read = null, kg, ms = TOWER_LONG }) => new Promise((ready) => {
    const text = (ink, words, x, y, size, light, weight = 600) => { ink.font = `${weight} ${size}px ${letters}`; ink.globalAlpha = light; ink.fillStyle = colours.onRoom; ink.textAlign = 'center'; ink.fillText(words, x, y); ink.globalAlpha = 1; };
    const SMALL = building ? (far ? 0.5 : 0.56) : Math.min(1, 12 / (tall * px0)), thin = building ? (far ? 18 : 13) : 6, ends = Math.max(SMALL, Math.min(1, place.high * 0.97 / (metres * 1.27 * px0))), left0 = (holds.at(-1)?.wide || 1.75) - 0.42, low0 = building ? 0 : holds.at(-1)?.low || 0, wide0 = PLATE.wide * px0, step = wide0 * PLATE.thick / PLATE.wide, sharp = stage.sharp, small = heapSize(plates, 0.46 * px0 * sharp * 7), side = small.width / 7, sideHigh = side * 150 / 460, flat = wide0 * 150 / 460;
    /* the pile as high as the stage at its thinnest, laid once out of the plate's own picture */
    const laid = document.createElement('canvas'); laid.width = Math.ceil(wide0 * sharp); laid.height = Math.min(8000, Math.ceil((place.high + 40) * wide0 / Math.min(wide0, thin) * sharp)); { const pen = laid.getContext('2d'); pen.imageSmoothingQuality = 'high'; for (let at = 0; at * step * sharp < laid.height; at += 1) pen.drawImage(small, (at % 7) * side, sideHigh, side, sideHigh, 0, laid.height - (at * step + step / 2 + flat / 2) * sharp, laid.width, flat * sharp); }
    let began2 = 0, x1 = 0, y1 = 0, scale = px0, base = down * PLATE.thick, high = base, t2 = 0, rang = 0, over2 = 0; const swift = Math.min(0.5, PLATE.thick / pace * ms / (base * Math.log(metres / base))), all = big(kg), landedKg = sum; /* it sets off as fast as the plates were falling, never from a standstill */
    const head = () => (far ? Math.min(124, place.wide * 0.128) : Math.min(58, place.wide * 0.145)) * 1.25 + 24; /* how far down the numbers and their words reach */
    climb = {
      for: 0,
      go(now, px, x0, y0) {
        if (!began2) { began2 = now; x1 = x0; y1 = y0; } climb.for = now - began2; t2 = calm ? 1 : Math.min(1, climb.for / ms);
        /* faster all the way, and soft only over the last bit */
        const k = t2 < 0.9 ? t2 ** 1.15 * 1.05 : 1 - (1 - 0.9 ** 1.15 * 1.05) * ((1 - t2) / 0.1) ** 1.6; high = base * (metres / base) ** (swift * t2 + (1 - swift) * k); scale = Math.min(px0, place.high * 0.97 / (high * 1.27));
        const g = Math.max(SMALL, scale / px0), gone = ends > 0.995 ? 0 : plateSmooth(1, ends, g), mid = place.left + place.wide * (far ? 0.46 : 0.5) - PILE * px0 * g, goal = building ? mid : Math.max(mid, place.left + 8 + left0 * px0 * g), floor = place.top + place.high - low0 * px0 * g;
        if (read && t2 < 1 && climb.for >= read[0]) { read[1](); read = null; }
        if (t2 > 0 && t2 < 1 && now - rang > 105 - 45 * t2) { rang = now; clang(false); }
        if (building && high > building.high && passed) { passed(); passed = null; }
        if (t2 === 1 && !over2) { over2 = now; clang(true); ready(); }
        climb.now = now; return { px: px0 * g, x0: x1 + (goal - x1) * gone, y0: building ? y1 + (floor - y1) * gone : Math.max(y1 + (floor - y1) * gone, Math.min(floor, place.top + head() + 16 + high * scale)) }; /* the pile never grows into the numbers: what stands there makes room first */
      },
      behind(ink, { px, x0, y0 }) {
        if (!building) return;
        const tallB = building.high * scale, open = y0 - place.top - head() - 6, light = 1 - plateSmooth(open, open * 1.14, tallB); if (light <= 0) return; /* it comes in under the numbers, never through them */
        const across = building.wide * scale, bx = Math.max(x0 + 0.5 * px + across / 2, place.left + place.wide * (far ? 0.78 : 0.82)), one = heapSize(picture, across * sharp); ink.imageSmoothingQuality = 'high'; ink.globalAlpha = light; stageShadow(ink, bx, y0, across * 0.6, across * 0.07); ink.drawImage(one, bx - across / 2, y0 - tallB, across, tallB); ink.globalAlpha = 1;
        const named = plateSmooth(building.high * 1.02, building.high * 1.3, high), shift = Math.min(bx, place.left + place.wide - 64); text(ink, building.name, shift, y0 - tallB - 30, far ? 20 : 16, named); text(ink, wrapMetres(building.high), shift, y0 - tallB - 10, far ? 18 : 15, named * 0.75, 500);
      },
      pile(ink, cx, y0) {
        const wide2 = Math.max(thin, PLATE.wide * px0 * Math.max(SMALL, scale / px0)), s = wide2 / wide0, tallP = high * scale, h = Math.min(laid.height / sharp, tallP / s), edgeY = y0 - tallP, lid = heapSize(plates, wide2 * sharp * 7), lw = lid.width / 7, lh = lw * 150 / 460;
        ink.imageSmoothingQuality = 'medium'; ink.drawImage(laid, 0, laid.height - h * sharp, laid.width, h * sharp, cx - wide2 / 2, y0 - h * s, wide2, h * s);
        const one = (y, seen) => { ink.globalAlpha = seen; ink.drawImage(lid, 0, 0, lw, lh, cx - wide2 / 2, y - wide2 * 150 / 920, wide2, wide2 * 150 / 460); ink.globalAlpha = 1; };
        const drop = Math.max(18, Math.min(74, edgeY - place.top - head() - 6));
        /* what lies already goes down the pile as the view goes up: without it the plates looked still while the metres ran */
        for (let at = 1, h2 = base; h2 < high; at += 1, h2 = base * 1.17 ** at) { const y = y0 - h2 * scale; if (y0 - y < 6 || t2 === 1) continue; ink.globalAlpha = 0.62 * Math.min(1, (1 - t2) * 8); ink.fillStyle = `rgb(${plateRgb(colours.room)})`; ink.fillRect(cx - wide2 / 2, y, wide2, Math.max(1.5, Math.min(4, (y0 - y) * 0.012))); } ink.globalAlpha = 1;
        one(edgeY, 1); if (t2 > 0 && t2 < 1) for (let at = 0; at < 5; at += 1) { const fall = (climb.for / (330 - 90 * t2) + at / 5) % 1; one(edgeY - (1 - fall * fall) * drop, Math.min(1, fall * 4)); }
      },
/* the two numbers of it, as big as each other, side by side: what it weighs slides over from where it stood, how high it is counts up beside it, and both stay
         when the last plate lies (Marcus, 30 Dec: "then you see the 629 tons and the 1,500 meter or whatever it is in a clear way") */
      says(ink) {
        const want = far ? Math.min(124, place.wide * 0.128) : Math.min(58, place.wide * 0.145), space = want * 0.62, measure = (words) => { ink.font = `600 ${want}px ${letters}`; return ink.measureText(words).width; }, one = measure(all), two = measure(wrapMetres(metres)), fit = Math.min(1, (place.wide * 0.9) / (one + space + two)), size = want * fit;
        const left = place.left + (place.wide - (one + space + two) * fit) / 2, y = place.top + size * 0.86, move = stood && !calm ? plateSmooth(0, 620, climb.for) : 1, seen = Math.min(1, Math.max(0, (climb.for - 520) / 260)), beat = over2 ? 1 + 0.1 * Math.exp(-(climb.now - over2) / 150) : 1, small = far ? Math.max(15, size * 0.2) : 14;
        const put = (words, x, high2, big2, light, weight = 600) => { ink.font = `${weight} ${big2}px ${letters}`; ink.globalAlpha = light; ink.fillStyle = colours.onRoom; ink.textAlign = 'left'; ink.fillText(words, x, high2); };
        const from2 = stood || { x: left, y, size }, right = left + (one + space) * fit;
        put(big(landedKg + (kg - landedKg) * move), from2.x + (left - from2.x) * move, from2.y + (y - from2.y) * move, (from2.size + (size - from2.size) * move) * beat, 1); put(wrapMetres(high), right, y, size * beat, seen);
        put('lifted', left + size * 0.04, y + small * 1.6, small, seen * 0.7, 500); put('in 20 kg plates', right + size * 0.04, y + small * 1.6, small, seen * 0.7, 500); ink.globalAlpha = 1;
      }
    };
  });
  return { done, goOn, long: last + 420, top, off() { removeEventListener('resize', placed); stage.off(); } };
};

// All you lifted in 20 kg plates on each other, beside a building everybody knows (Marcus, 29 Dec: "why would you show a shorter … I only show 6 meters
// instead of 1,500", "Just put it to the height next to Burj Khalifa … That way is gonna be impressive"): the plates go on up from the pile that
// stands there, the view goes back with them, and they pass its top. Both heights are true to scale. So far away a pile 45 cm wide is thinner than a
// hair, so it is never drawn thinner than you can see. The buildings are rendered from their own measures (tools/things/towers.cjs).
const TOWERS = [{ name: 'Burj Khalifa', picture: 'burj', high: 828, wide: 170 }, { name: 'Turning Torso', picture: 'torso', high: 190, wide: 44 }], TOWER_LONG = 4500;
const towerFor = (metres) => TOWERS.find(({ high }) => metres > high) || null;

// What it sounds like (Marcus, 29 Dec: "Find a plate, like a steel sound for when the plates clang and land on each other, and really make sure it
// feels satisfying … When a tank lands … feel the weight … but not disturb the music that much"): real recordings of plates and heavy things that
// landed (public/things/SOURCES.md), eight plates and two heavy ones after each other in one file. Each plate is one recording of iron weights hitting each other, clean, not many
// laid over each other (Marcus, 29 Dec: "real plate clanging sound from an actual gym, clean and satisfying"). Slow ones ring out; the faster they fall the
// shorter each rings, so it stays a clang and never turns into a hiss, and the last one rings alone. They go past the music's own volume, straight to
// the one the sound button turns off, so the music steps back while they fall: beside the song at its full they could not be heard
// (Marcus, 29 Dec: "Can't even hear the sound"). Never the same one twice in a row, a little brighter the higher the pile.
/* only the four that ring on like iron: the other four in the file are dead after a third of a second (Marcus, 29 Dec: "find a clanking real plate sound") */
const HEAP_SLOT = [0, 1, 3, 4, 8, 10.33], HEAP_CLANGS = 4;
let heapTape = null;
const heapSound = async (mine) => {
  const { sound } = mine, { ac, all } = sound || {}; if (!ac || !all) return () => {};
  heapTape ||= fetch('/things/landing.mp3').then((answer) => (answer.ok ? answer.arrayBuffer() : null)).catch(() => null);
  const raw = await heapTape; if (!raw) { heapTape = null; return () => {}; }
  const tape = await ac.decodeAudioData(raw.slice(0)).catch(() => null); if (!tape) return () => {};
  /* a phone may put a little silence before it: where each one really begins is looked up */
  const wave = tape.getChannelData(0), { sampleRate } = tape, starts = HEAP_SLOT.map((from) => { let at = Math.round(from * sampleRate); const end = Math.min(wave.length, at + sampleRate * 0.2); while (at < end && Math.abs(wave[at]) < 0.03) at += 1; return Math.max(0, at / sampleRate - 0.002); });
  let last = -1, before = -1, turn = 0, back = 0, heard = 0; 
  /* the song stays: whole from the drop on, which falls as the first thing lands, for two bars, and then a step behind the steel (Marcus, 30 Dec: "we use the drop on the song already
     there, and then you pause the drop because we want to hear the plate sound. Maybe we can have the drop when all the plates are landing"). It was nearly gone until v1125 */
  let under = 0; const level = () => { const at = songNow(mine), drop = mine.heapAt; return drop && at !== null && at < drop + songTune(mine).bar * 2 ? 1 : 0.5; }, bed = () => { const want = level(); if (want !== under) { under = want; soundMain(sound, under, 0.5); } }; bed();
  const out = ac.createDynamicsCompressor(); out.threshold.value = -5; out.knee.value = 4; out.ratio.value = 14; out.attack.value = 0.001; out.release.value = 0.09; out.connect(all); /* many at once never crackle */
  const play = (heavy, loud, fast = 1, long = heavy ? 2.3 : 0.93) => { /* heavy and short: a car */
    if (brief !== mine || sound.muted) return;
    bed(); const now = performance.now(); if (!heavy && long < 0.93 && now - heard < 70) return; if (!heavy) heard = now;
    if (heavy && long > 2) { soundMain(sound, under * 0.6, 0.02); clearTimeout(back); back = setTimeout(() => { if (brief === mine) soundMain(sound, under, 0.3); }, 300); }
    let which = heavy ? HEAP_CLANGS + (turn++ % 2) : Math.floor(Math.random() * HEAP_CLANGS); if (!heavy && (which === last || which === before)) which = [1, 2, 3].map((on) => (which + on) % HEAP_CLANGS).find((other) => other !== last && other !== before); if (!heavy) { before = last; last = which; }
    const one = ac.createBufferSource(), gain = ac.createGain(); one.buffer = tape; one.playbackRate.value = fast * (0.96 + Math.random() * 0.08); const from = ac.currentTime; gain.gain.value = loud; if (!heavy && long < 0.93) { gain.gain.setValueAtTime(loud, from + long * 0.35); gain.gain.exponentialRampToValueAtTime(0.001, from + long); } one.connect(gain); gain.connect(heavy ? all : out); one.start(from, starts[which], long); one.onended = () => gain.disconnect();
  };
  play.off = () => { clearTimeout(back); if (brief === mine) soundMain(sound, 1, 0.5); setTimeout(() => out.disconnect(), 2600); }; return play;
};

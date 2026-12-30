// The Wrap's pile and what you lifted, on one stage at once (Marcus, 28 Dec: "stacking 20 kg plates, and … stack pile next to the house or a car
// or something, or … yourself"; 29 Dec: "show the stack next to the object, obviously. This can all be happening at the same time while you're
// showing the tone"): all you lifted in 20 kg plates, one climb past a building everybody knows (towerOn), and the same as things that weigh it
// (50-weighs.js), which land behind you meanwhile (frontOn). A plate for each day stood here until v1109, on a stage of its own.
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
const PLATE = { wide: 0.45, thick: 0.05 }, HEAP_TILT = 0.17, HEAP_LONG = 6800, HEAP_FIRST = 1500;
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
    const light = thing.kg < 5000, least = last + (light ? (at ? Math.max(105, 430 * 0.76 ** at) : 600) : at ? Math.max(300, 600 * 0.86 ** at) : kind ? 1000 : 700), on = light ? undefined : beats?.find((beat) => beat >= least - 20);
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
const heapParade = (load, place, high, edge, tall) => {
  const right = 0.5, most = Math.max(...load.map(({ thing }) => thing.wide)), ways = load.map(({ thing, count }) => { const all = Array.from({ length: Math.min(count, 8) }, (_, at) => at + 1).filter((cols) => cols * thing.wide <= Math.max(most * 1.7, thing.wide * 3) || place.wide > place.high); return all.length ? all : [1]; });
  const rows = load.map((_, at) => at).sort((one, two) => load[one].thing.high - load[two].thing.high); let best = null;
  const stand = (cols) => {
    let far = 1.2, before = 0; const kinds = []; rows.forEach((kind, row) => {
      const { thing, count } = load[kind], across = cols[kind], step = thing.wide * 1.06, solid = thing.high - thing.low, those = [];
      if (row) far += thing.deep * 0.5 + before; if (row === 1) far = Math.max(far, HEAP_DEEP * tall / (HEAP_EYE - tall));
      for (let line = 0; line * across < count; line += 1) {
        const k = HEAP_DEEP / (HEAP_DEEP + far), y = HEAP_EYE * (1 - k), here = Math.min(across, count - line * across), end = y > tall * 0.98 ? right : edge;
        const span = ((across - 1) * step + thing.wide) * k, slide = across * 2 > count && here === across && line === 0 ? 0 : 0.22 * step * k * (line % 2);
        for (let at = 0; at < here; at += 1) those.push({ thing, kind, k, y, far, half: thing.wide / 2 * k, x: at * step * k + thing.wide / 2 * k + slide, end, span: Math.max(span, (here - 1) * step * k + thing.wide * k + slide), top: y + solid * k, low: thing.low * k - y });
        far += Math.max(thing.deep * 0.8, solid * k * 0.46 * (HEAP_DEEP + far) ** 2 / (HEAP_EYE * HEAP_DEEP));
      }
      before = -thing.deep * 0.25; kinds[kind] = those;
    });
    const spots = kinds.flat(), left = Math.min(...spots.map(({ end, span }) => end - span)), top = Math.max(...spots.map((spot) => spot.top));
    for (const spot of spots) spot.x += left + (spot.end - left - spot.span) / 2; /* each row in the middle of the room it has */
    const size = Math.min(place.wide / (right - left), place.high / Math.max(top, high)), shown = size * (spots.reduce((sum, { k, thing }) => sum + k * thing.wide, 0) / spots.length) ** 0.35;
    if (!best || shown > best.shown * 1.01) best = { shown, kinds };
  };
  const pick = (cols) => { if (cols.length === load.length) stand(cols); else for (const one of ways[cols.length]) pick([...cols, one]); };
  if (load.length) pick([]); return best?.kinds || [];
};
// All you lifted in 20 kg plates on each other, beside a building everybody knows (Marcus, 29 Dec: "why would you show a shorter … I only show 6 meters
// instead of 1,500", "Just put it to the height next to Burj Khalifa … That way is gonna be impressive"): the plates go on up from the pile that
// stands there, the view goes back with them, and they pass its top. Both heights are true to scale. So far away a pile 45 cm wide is thinner than a
// hair, so it is never drawn thinner than you can see. The buildings are rendered from their own measures (tools/things/towers.cjs).
const TOWERS = [{ name: 'Burj Khalifa', picture: 'burj', high: 828, wide: 170 }, { name: 'Turning Torso', picture: 'torso', high: 190, wide: 44 }], TOWER_LONG = 4600;
const towerFor = (metres) => TOWERS.find(({ high }) => metres > high) || null;
/* You in the middle, always in sight and never smaller than you can see (Marcus, 30 Dec: "Have yourself visible at all times … you're standing there in the
   center and you have the Burj Khalifa and your stack visible"), and what you lifted landing behind you as in heapParade: true to scale among themselves,
   further off than you and nearer than the tower. The view goes back with the plates only until you are FRONT_YOU of the picture; from there on the plates and the
   tower go on away from you. load: [{ thing, count, picture }]; from: when the first lands, ms */
const FRONT_YOU = 0.2, FRONT_LOAD = 0.4;
const frontOn = ({ load, tall, you, from, beats, thud }) => {
  const pictures = load.map(({ picture }) => picture), { thud: hits } = heapHits(1, load, null), shift = hits.length ? from - hits[0] : 0, times = hits.map((at) => at + shift), calm = reducedMotion.matches;
  let spots = [], size = 1, back = 0, at = 0, shook = -1e9, laid = '';
  const lay = (place) => { const key = `${place.wide}|${place.high}`; if (key === laid) return; laid = key; const room = { wide: place.wide * 0.97, high: place.high * FRONT_LOAD }; spots = heapParade(load, room, 0.1, 0.5, 0).flat(); if (!spots.length) return;
    /* the temple stands beside the coach, as near as that and not behind it (Marcus, 30 Dec: "You don't even see the marble building. It's so far in the back, so make sure you see it") */
    const coaches = spots.filter(({ thing }) => thing.picture === 'bus'), temple = spots.find(({ thing }) => thing.picture === 'temple');
    if (temple) { const others = spots.filter((one) => one !== temple && !(coaches.length === 1 && one === coaches[0])), far = (coaches.length === 1 ? coaches[0].far : temple.far), k = HEAP_DEEP / (HEAP_DEEP + far); Object.assign(temple, { far, k, y: HEAP_EYE * (1 - k), half: temple.thing.wide / 2 * k }); temple.top = temple.y + (temple.thing.high - temple.thing.low) * k; temple.low = temple.thing.low * k - temple.y;
      if (coaches.length === 1) { const [coach] = coaches, wide = Math.max(2 * (temple.half + coach.half) * 1.02, others.length ? Math.max(...others.map(({ x, half }) => x + half)) - Math.min(...others.map(({ x, half }) => x - half)) : 0), mid = others.length ? (Math.max(...others.map(({ x, half }) => x + half)) + Math.min(...others.map(({ x, half }) => x - half))) / 2 : 0; temple.x = mid - wide / 2 + temple.half; coach.x = mid + wide / 2 - coach.half; } }
    const left = Math.min(...spots.map(({ x, half }) => x - half)), right = Math.max(...spots.map(({ x, half }) => x + half)), top = Math.max(...spots.map((spot) => spot.top)), low = Math.max(0, ...spots.map((spot) => spot.low)); size = Math.min(room.wide / (right - left), room.high / (top + low)); back = Math.max(...spots.map(({ y }) => y)) * size; for (const spot of spots) spot.x -= (left + right) / 2; };
  return { last: times.at(-1) ?? 0,
    /* px: how many points a metre is where the plates stand. How high you are, and how far off the plates have gone, 0 to 1 */
    you: (place, px) => { const least = place.high * FRONT_YOU, real = tall * px; return { high: Math.min(place.high * 0.74, (real ** 3 + least ** 3) ** (1 / 3)), away: 1 - plateSmooth(least * 0.12, least * 1.1, real) }; },
    back: (place) => { lay(place); return back; },
    draw(ink, place, floor, high, t, now) {
      lay(place); while (at < times.length && times[at] <= t) { const { thing, kind } = spots[at], count = spots.slice(0, at + 1).filter((one) => one.kind === kind).length; if (thing.kg > 5000) shook = now; thud(thing, count, at === times.length - 1); at += 1; }
      const mid = place.left + place.wide / 2, since = now - shook; ink.save(); if (since < 500 && !calm) ink.translate(0, 5 * Math.exp(-since / 110) * Math.cos(since / 24));
      ink.imageSmoothingQuality = 'medium';
      for (const nth of spots.map((_, one) => one).sort((one, two) => spots[two].far - spots[one].far || two - one)) {
        const { thing, kind, k, x, y } = spots[nth], passed = t - times[nth], FALL = 430; if (passed < -FALL) continue;
        const px = size * k, one = heapSize(pictures[kind], thing.sprite * px * Math.min(2, devicePixelRatio || 1)), w = thing.sprite * px, h = w * one.height / one.width, go = Math.min(1, 1 + passed / FALL), fall = passed < 0 ? (1 - go * go) * (place.high * 0.7) : 0, s = passed / 1000, sink = passed < 0 || calm ? 0 : thing.soft * Math.exp(-s / 0.13) * Math.sin(s * 21), cx = mid + x * size, cy = floor - y * size, squat = h * (1 - sink);
        ink.globalAlpha = Math.max(0.12, go) ** 2; stageShadow(ink, cx + (thing.foot[0] - 0.5) * w, cy, thing.wide * 0.42 * px, Math.max(2, thing.deep * 0.065 * px)); ink.globalAlpha = Math.min(1, go * 4); ink.drawImage(one, cx - w / 2, cy - fall - squat * thing.foot[1], w, squat); ink.globalAlpha = 1;
      }
      ink.restore(); stageShadow(ink, mid, floor, high * 0.19); stageYou(ink, you, mid, floor, high);
    } };
};
const towerOn = (mine, { front = null, metres, from: low, stand = 0, long = TOWER_LONG, plates, building, picture, room, clang, passed }) => {
  const colours = stageColours(), letters = getComputedStyle(document.body).fontFamily, far = desktopQuery.matches, thin = far ? 18 : 13, calm = reducedMotion.matches;
  let place = room(), from = 0, rang = 0, over = 0, end = null; const placed = () => { place = room(); }; addEventListener('resize', placed);
  const done = new Promise((ready) => { end = ready; }), step = thin * PLATE.thick / PLATE.wide;
  /* the pile as it looks from afar, laid once out of the plate's own picture; every picture shows as much of it as stands */
  const pile = document.createElement('canvas'), big = 3, small = heapSize(plates, thin * big * 7), side = small.width / 7, sideHigh = side * 150 / 460, flat = thin * 150 / 460; pile.width = thin * big; pile.height = Math.ceil((place.high + 40) * big);
  { const ink = pile.getContext('2d'); ink.imageSmoothingQuality = 'high'; for (let at = 0; at * step < place.high + 30; at += 1) ink.drawImage(small, (at % 7) * side, sideHigh, side, sideHigh, 0, pile.height - (at * step + step / 2 + flat / 2) * big, thin * big, flat * big); }
  const text = (ink, words, x, y, size, light, weight = 600) => { ink.font = `${weight} ${size}px ${letters}`; ink.globalAlpha = light; ink.fillStyle = colours.onRoom; ink.fillText(words, x, y); ink.globalAlpha = 1; };
  const stage = stageOn(mine, (ink, now) => {
    from ||= now; const t = calm ? 1 : Math.min(1, Math.max(0, now - from - 350) / long), k = 1 - (1 - t) ** (front ? 2.2 : 1.6), high = low * (metres / low) ** k, view = Math.max(high, stand) * 1.27, /* stand: so many metres are seen from the start, and it is stacked up in them before the view goes back */ px0 = place.high * 0.97 / view, ground = place.top + place.high - (front ? 6 : 0), stood = front?.you(place, px0), off = front ? front.back(place) * stood.away : 0, floor = ground - off, px = px0 * (floor - place.top) / place.high;
    const wide = Math.max(PLATE.wide * px, thin), size = far ? Math.min(120, place.wide * 0.15) : Math.min(68, place.wide * 0.17), x = place.left + place.wide * (front ? (0.24 - 0.13 * stood.away) : far ? 0.3 : 0.24), top = floor - high * px;
    stagePool(ink, colours, x + place.wide * 0.2, floor, place.wide * 0.7, place.high * 0.09);
    /* it comes out of the dark when the view is wide enough for it */
    const light = building ? plateSmooth(building.high * 0.22, building.high * 0.6, view) : 0; if (light > 0) {
      const tall = building.high * px, across = building.wide * px, bx = Math.max(x + wide / 2 + across / 2 + 14, place.left + place.wide * (front ? 0.84 : far ? 0.62 : 0.66)), one = heapSize(picture, across * stage.sharp); ink.imageSmoothingQuality = 'high'; ink.globalAlpha = light; stageShadow(ink, bx, floor, across * 0.6, across * 0.07); ink.drawImage(one, bx - across / 2, floor - tall, across, tall); ink.globalAlpha = 1;
      const named = t === 1 ? 1 : plateSmooth(building.high * 1.12, building.high * 1.25, high); /* once the plates are past it: before, its name lay under the metres */ ink.textAlign = 'center'; const shift = Math.min(bx, place.left + place.wide - 64); text(ink, building.name, shift, floor - tall - 30, far ? 20 : 16, named); text(ink, wrapMetres(building.high), shift, floor - tall - 10, far ? 18 : 15, named * 0.75, 500);
    }
    stageShadow(ink, x, floor, wide * 0.8, wide * 0.16);
    const s = wide / thin, h = Math.min(pile.height / big, (high * px + (flat - step) / 2) / s); ink.imageSmoothingQuality = 'medium'; ink.drawImage(pile, 0, pile.height - h * big, pile.width, h * big, x - wide / 2, floor - h * s, wide, h * s);
    const lid = heapSize(plates, wide * stage.sharp * 7), lw = lid.width / 7, lh = lw * 150 / 460, plate = (y, seen) => { ink.globalAlpha = seen; ink.drawImage(lid, 0, 0, lw, lh, x - wide / 2, y - wide * 150 / 920, wide, wide * 150 / 460); ink.globalAlpha = 1; };
    plate(top, 1); if (t > 0 && t < 1) for (let at = 0; at < 3; at += 1) { const fall = ((now - from) / 330 + at / 3) % 1; plate(top - (1 - fall * fall) * 90, Math.min(1, fall * 4)); }
    if (front) front.draw(ink, place, ground, stood.high, now - from, now);
    /* how high it is, large, over its top and clear of the building: the one number of the scene */
    ink.textAlign = 'left'; const beat = over ? 1 + 0.12 * Math.exp(-(now - over) / 140) : 1; text(ink, wrapMetres(high), x + wide / 2 + 14, Math.max(place.top + size * 0.8, Math.min(top - 46, front ? ground - stood.high - 30 : Infinity)), size * beat, Math.min(1, (now - from) / 300));
    if (t > 0 && t < 1 && now - rang > 105) { rang = now; clang(false); }
    if (building && high > building.high && passed) { passed(); passed = null; }
    if (t === 1 && !over) { over = now; clang(true); end(); }
  });
  return { done, off() { removeEventListener('resize', placed); stage.off(); } };
};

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
  let last = -1, before = -1, turn = 0, back = 0, heard = 0; const under = 0.16; soundMain(sound, under, 0.25);
  const out = ac.createDynamicsCompressor(); out.threshold.value = -5; out.knee.value = 4; out.ratio.value = 14; out.attack.value = 0.001; out.release.value = 0.09; out.connect(all); /* many at once never crackle */
  const play = (heavy, loud, fast = 1, long = heavy ? 2.3 : 0.93) => { /* heavy and short: a car */
    if (brief !== mine || sound.muted) return;
    const now = performance.now(); if (!heavy && long < 0.93 && now - heard < 70) return; if (!heavy) heard = now;
    if (heavy && long > 2) { soundMain(sound, 0.08, 0.008); clearTimeout(back); back = setTimeout(() => { if (brief === mine) soundMain(sound, under, 0.3); }, 300); }
    let which = heavy ? HEAP_CLANGS + (turn++ % 2) : Math.floor(Math.random() * HEAP_CLANGS); if (!heavy && (which === last || which === before)) which = [1, 2, 3].map((on) => (which + on) % HEAP_CLANGS).find((other) => other !== last && other !== before); if (!heavy) { before = last; last = which; }
    const one = ac.createBufferSource(), gain = ac.createGain(); one.buffer = tape; one.playbackRate.value = fast * (0.96 + Math.random() * 0.08); const from = ac.currentTime; gain.gain.value = loud; if (!heavy && long < 0.93) { gain.gain.setValueAtTime(loud, from + long * 0.35); gain.gain.exponentialRampToValueAtTime(0.001, from + long); } one.connect(gain); gain.connect(heavy ? all : out); one.start(from, starts[which], long); one.onended = () => gain.disconnect();
  };
  play.off = () => { clearTimeout(back); if (brief === mine) soundMain(sound, 1, 0.5); setTimeout(() => out.disconnect(), 2600); }; return play;
};

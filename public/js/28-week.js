// Where you have been, on the ground of the Earth (23-earth.js): the streets under it when you come close, a point where each
// note was written or a set logged, its address, and "This week": those days' points with a line between them in the order you
// went. No map of its own: the same globe and camera all the way. The streets are squares drawn by streets.js in a worker and
// laid on the ball by the graphics; the points and the line are a clear sheet over them. From note.spot and spotsKept()
// (25-travels.js).
const weekStart = (iso) => addDays(iso, -((parseIso(iso).getDay() + 6) % 7));
const spotExact = (spot) => Boolean(spot && spot.m && spot.by !== 'you');
const WEEK_ID = /^week-(\d{4}-\d{2}-\d{2})(?:~(.+))?$/;
const weekId = (iso, note = '') => `week-${weekStart(iso)}${note ? `~${note}` : ''}`;

// ----- The worker, started the first time a street is needed -----
let streets = null;
const streetsAsk = (question) => new Promise((done) => {
  if (!streets) {
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') { done(null); return; }
    const worker = new Worker('/streets.js'), waiting = new Map(), look = getComputedStyle(document.documentElement), colour = (name) => look.getPropertyValue(name).trim();
    streets = { worker, waiting, last: 0 };
    worker.addEventListener('message', ({ data }) => { const then = waiting.get(data.id); waiting.delete(data.id); then?.(data.failed ? null : data); });
    worker.addEventListener('error', () => { for (const then of waiting.values()) then(null); waiting.clear(); });
    worker.postMessage({ room: colour('--room'), line: colour('--onRoom'), water: colour('--exodiaBlue'), green: colour('--recoveryRecovered'), clay: colour('--clay') });
  }
  if (!streets.home && earthDots) {
    /* the country that glows on the globe (kind 3 of its dots) */
    const home = []; for (let i = 0; i < earthDots.length; i += 5) if (earthDots[i + 3] === 3) home.push(Math.asin(earthDots[i + 2]) / EARTH_RAD, Math.atan2(earthDots[i + 1], earthDots[i]) / EARTH_RAD);
    streets.home = true; streets.worker.postMessage({ home });
  }
  const id = streets.last += 1;
  streets.waiting.set(id, done);
  streets.worker.postMessage({ ...question, id });
});
// The address of a point, worked out on this device and kept with it. Saved without a redraw, so nothing moves.
const spotAddress = async (spot) => {
  if (!spotExact(spot) || spot.address !== undefined) return false;
  const found = await streetsAsk({ lat: spot.lat, lon: spot.lon });
  if (!found) return false; /* no internet: next time */
  spot.address = found.address || (found.area ? `Near ${found.area}` : '');
  return true;
};
const spotSays = (spot) => spot.address || spot.name;

// ----- The stops of a week, in the order you went: points close together in a row are one stop -----
const weekStops = (from) => {
  const to = addDays(from, 6), points = [], stops = [], inWeek = (iso) => iso >= from && iso <= to;
  if (notesOn()) for (const note of seenNotes()) if (spotExact(note.spot) && inWeek(isoOf(note.at))) points.push({ at: note.at, spot: note.spot, note });
  for (const spot of spotsKept()) if (spotExact(spot) && inWeek(spot.iso)) points.push({ at: spot.at, until: spot.until, spot, logged: spot.logged });
  points.sort((one, two) => one.at - two.at);
  for (const point of points) {
    const iso = isoOf(point.at), last = stops.at(-1);
    let stop = last?.iso === iso && earthApart(last, point.spot) < 0.08 ? last : null;
    if (!stop) stops.push(stop = { iso, at: point.at, lat: point.spot.lat, lon: point.spot.lon, spots: [], notes: [] });
    stop.spots.push(point.spot); stop.until = Math.max(stop.until || 0, point.until || point.at); stop.logged ||= point.logged;
    if (point.note) stop.notes.push(point.note);
  }
  return stops;
};
const stopSays = (stop) => { const known = stop.spots.find((spot) => spot.address); return spotSays(known || stop.spots[0]); };
const hourOf = (at) => { const day = new Date(at); return `${pad(day.getHours())}:${pad(day.getMinutes())}`; };

// ----- The page: a pick on the Earth (23-earth.js) whose words are the week's -----
const weekPick = (id) => {
  const [, from, note] = id.match(WEEK_ID) || [], stops = weekStops(from), to = addDays(from, 6), today = todayIso();
  const title = from === weekStart(today) ? 'This week' : `${from.slice(0, 7) === to.slice(0, 7) ? Number(from.slice(8)) : dayMonth(from)} to ${dayMonth(to)}`;
  return { week: { from, stops, chosen: note ? stops.findIndex((stop) => stop.notes.some((one) => one.id === note)) : -1 }, title, trips: [{ id: `week-${from}`, from, to, legs: [], stops: [] }], points: stops.length ? stops : [EARTH_PLACE] };
};
// Every time you wrote or trained at one point, a day each, newest first.
const placeTimes = (place) => {
  const days = new Map(), put = (iso, spot, note) => { if (!days.has(iso)) days.set(iso, { id: `at-${iso}`, from: iso, to: iso, legs: [], stops: [spot], here: [] }); if (note) days.get(iso).here.push(note); }, here = (spot) => spotExact(spot) && earthApart(spot, place) < 0.08;
  let best = null;
  if (notesOn()) for (const note of seenNotes()) if (here(note.spot)) { put(isoOf(note.at), note.spot, note); best ||= note.spot; }
  for (const spot of spotsKept()) if (here(spot)) { put(spot.iso, spot); if (!best?.address) best = spot; }
  if (!days.size) return null;
  return { point: { lat: place.lat, lon: place.lon }, title: spotSays(best), trips: [...days.values()].sort((one, two) => (one.from < two.from ? 1 : -1)), points: [{ lat: place.lat, lon: place.lon, name: spotSays(best) }] };
};
const weekWords = ({ from, stops }) => {
  const days = [...new Set(stops.map((stop) => stop.iso))].reverse(), now = from === weekStart(todayIso());
  if (!days.length) return `<p class="tripSaid">${now ? 'Write a note or log a set, and the place lands here.' : 'No places kept this week.'}</p>`;
  return days.map((iso) => `<section class="tripOne"><button class="tripWhen" data-trip-day="${iso}" aria-label="${dayMonth(iso)}, see the day"><span class="num">${EARTH_DATE.format(new Date(`${iso}T00:00Z`)).replace(',', '')}</span>${ICONS.chevRight}</button>
    ${stops.map((stop, index) => [stop, index]).filter(([stop]) => stop.iso === iso).reverse().map(([stop, index]) => `<div class="weekStop" data-stop="${index}"><button class="weekGo"><b>${esc(stopSays(stop))}</b><span class="num">${hourOf(stop.at)}${stop.until - stop.at > 900000 ? `–${hourOf(stop.until)}` : ''}</span></button>${stop.logged ? '<p>Training</p>' : ''}${[...stop.notes].reverse().map(mapNote).join('')}</div>`).join('')}</section>`).join('');
};
// ----- The ground: open for as long as the Earth is -----
let ground = null;
const groundOpen = () => {
  const { box } = earth, sheet = document.createElement('div');
  sheet.className = 'ground';
  sheet.innerHTML = '<div class="groundSquares"></div><canvas></canvas>';
  sheet.setAttribute('aria-hidden', 'true');
  /* the free map asks for this line: it is one tap away and never in the picture (Marcus, 28 Dec: "dont show this") */
  box.insertAdjacentHTML('beforeend', `<div class="groundInfo"><button aria-label="Where the map comes from" aria-expanded="false"><i>${inMiddle('i')}</i></button><p class="groundCredit">OpenFreeMap © OpenMapTiles, data from OpenStreetMap</p></div>`);
  box.querySelector('.groundInfo button').addEventListener('click', ({ currentTarget: one }) => one.setAttribute('aria-expanded', String(one.getAttribute('aria-expanded') !== 'true')));
  box.insertBefore(sheet, box.querySelector('.earthClose'));
  const canvas = sheet.querySelector('canvas'), look = getComputedStyle(document.documentElement);
  ground = { sheet, canvas, ink: canvas.getContext('2d'), under: sheet.querySelector('.groundSquares'), squares: new Map(), busy: 0, points: [], chosen: -1, far: box.querySelector('.earthFar'), colours: Object.fromEntries(['--room', '--onRoom', '--clay', '--avatar2'].map((name) => [name, look.getPropertyValue(name).trim()])) };
};
const groundGone = () => { if (!ground) return; for (const one of ground.squares.values()) one.picture?.close(); ground.sheet.remove(); ground = null; };
const groundSize = () => {
  if (!ground) return;
  const [wide, tall] = earth.space, sharp = Math.min(2, devicePixelRatio || 1), { canvas } = ground;
  if (ground.space?.[0] === wide && ground.space[1] === tall) return;
  Object.assign(ground, { space: [wide, tall], sharp, stale: true });
  canvas.width = Math.round(wide * sharp); canvas.height = Math.round(tall * sharp);
};
// The point of the day you look at is lit.
const groundHere = (spot) => { if (!ground) return; ground.here = spot?.exact ? spot : null; ground.together = null; groundSoon(); };
const groundSoon = () => { if (ground) ground.stale = true; };
// Everything with a place: the week you look at in front, then every other place you wrote or trained at, and the towns of
// your trips. A place you came back to is one point.
const groundPoints = () => {
  const week = earth.pick?.week, points = (week?.stops || []).map((stop, index) => ({ lat: stop.lat, lon: stop.lon, stop, index, town: stop.spots[0].name, says: () => stopSays(stop) })), far = (one) => !points.some((other) => earthApart(other, one) < 0.08), others = [];
  if (notesOn()) for (const note of seenNotes()) if (spotExact(note.spot)) others.push({ at: note.at, spot: note.spot, note });
  for (const spot of spotsKept()) if (spotExact(spot)) others.push({ at: spot.at, spot });
  others.sort((one, two) => two.at - one.at);
  for (const { at, spot, note } of others) if (far(spot)) points.push({ lat: spot.lat, lon: spot.lon, spot, at, note, town: spot.name, quiet: Boolean(earth.pick), says: () => spotSays(spot) });
  const own = earth.pick && !week ? earth.pick.points : []; /* a trip's own towns have their names already */
  for (const place of earth.places || []) if (!own.some((other) => earthApart(other, place) < 25) && !points.some((other) => earthApart(other, place) < 25)) points.push({ lat: place.lat, lon: place.lon, place, town: place.name, quiet: true, says: () => place.name });
  for (const point of points) point.ball = earthBall(point);
  Object.assign(ground, { points, together: null, names: null, stale: true });
};
// Called when you chose something, or let it go.
const groundPick = () => {
  if (!ground) return;
  ground.chosen = earth.pick?.week ? earth.pick.week.chosen : -1;
  ground.here = earth.pick?.point || null;
  groundPoints();
  earth.box.classList.toggle('weekly', Boolean(earth.pick?.week));
  if (earth.pick?.week) { weekMark(true); weekNames(); }
};
// The addresses come one after the other, each in its own line that is already there.
const weekNames = async () => {
  const mine = ground, { week } = earth.pick, key = NOTES_KEY(), spotsKey = SPOTS_KEY();
  let notesNew = false, spotsNew = false;
  for (const [index, stop] of week.stops.entries()) for (const spot of stop.spots) {
    if (!(await spotAddress(spot))) continue;
    if (stop.notes.some((note) => note.spot === spot)) notesNew = true; else spotsNew = true;
    if (ground !== mine || earth?.pick?.week !== week) continue;
    const name = earth.box.querySelector(`[data-stop="${index}"] .weekGo b`);
    if (name && name.textContent !== stopSays(stop)) name.textContent = stopSays(stop);
    ground.names = null; groundSoon();
  }
  if (notesNew && key === NOTES_KEY()) saveNotes();
  if (spotsNew && spotsKey === SPOTS_KEY()) spotsSave();
};
// The other points get theirs once you are near enough to read them, a few at a time.
let namesBusy = false;
const groundNames = async () => {
  if (namesBusy || earth.level < 9) return;
  const [wide, tall] = ground.space, mine = ground, key = NOTES_KEY(), spotsKey = SPOTS_KEY(), bare = ground.points.filter(({ spot, x, y, front }) => spot && spot.address === undefined && front && x > 0 && x < wide && y > 0 && y < tall).slice(0, 12);
  if (!bare.length) return;
  namesBusy = true;
  let notesNew = false, spotsNew = false;
  for (const { spot, note } of bare) if (await spotAddress(spot)) { if (note) notesNew = true; else spotsNew = true; }
  if (notesNew && key === NOTES_KEY()) saveNotes();
  if (spotsNew && spotsKey === SPOTS_KEY()) spotsSave();
  if (ground === mine && (notesNew || spotsNew)) { ground.together = null; groundSoon(); }
  setTimeout(() => { namesBusy = false; }, notesNew || spotsNew ? 0 : 15000);
};
const weekMark = (jump) => {
  const list = earth.box.querySelector('.tripList');
  for (const one of list.querySelectorAll('.weekStop')) one.classList.toggle('on', Number(one.dataset.stop) === ground.chosen);
  const row = list.querySelector('.weekStop.on'), roll = desktopQuery.matches ? list : earth.box.querySelector('.earthRoll'); /* what scrolls: the words over the timeline, all of them on the phone */
  if (row) roll.scrollTo({ top: row.offsetTop - list.offsetTop - 40, behavior: jump || reducedMotion.matches ? 'auto' : 'smooth' });
};
const weekChoose = (index) => { const stop = earth.pick.week.stops[index]; if (stop && time) timeVisit(stop.iso, stop.notes[0]); /* its day comes under the timeline */ ground.chosen = index; earth.pick.week.chosen = index; ground.together = null; weekMark(false); groundSoon(); };
// A tap in the words: a stop (you glide there), another week, or the whole week again.
const weekTap = (target) => {
  const week = earth?.pick?.week, step = target.closest('[data-week]')?.dataset.week;
  if (step && week) { earthPick(weekPick(`week-${addDays(week.from, Number(step))}`)); return true; }
  const row = target.closest('.weekGo')?.closest('.weekStop');
  if (!row || !week) return false;
  const index = Number(row.dataset.stop);
  earthStep();
  weekChoose(ground.chosen === index ? -1 : index);
  earthFly(weekCam(week));
  return true;
};

// ----- Distances that fit: the street, the town, the country, the whole Earth -----
const STREET_LEVEL = 15.4, SWEDEN_BOX = [{ lat: 55.2, lon: 11 }, { lat: 69.1, lon: 24.2 }];
const camAt = (lat, lon, level) => ({ lat, lon, s: level + Math.log2(512 / (2 * Math.PI * Math.cos(lat * EARTH_RAD)) / earth.whole) });
const camFit = (points, nearest = STREET_LEVEL, furthest = 0, room = 0) => {
  const lats = points.map((one) => one.lat), lons = points.map((one) => points[0].lon + half(one.lon - points[0].lon)), [low, high, left, right] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)], lat = (low + high) / 2, flat = Math.cos(lat * EARTH_RAD);
  const tall = room || earth.box.querySelector('.earthStage').offsetHeight, radius = Math.min((earth.wide[1] - earth.wide[0] - 130) / Math.max(1e-9, (right - left) * EARTH_RAD * flat), (tall - 90) / Math.max(1e-9, (high - low) * EARTH_RAD));
  return camAt(lat, half((left + right) / 2), Math.max(furthest, Math.min(nearest, Math.log2(radius * 2 * Math.PI * flat / 512))));
};
const weekCam = ({ stops, chosen }) => (chosen >= 0 ? camFit([stops[chosen]]) : stops.length ? camFit(stops) : camAt(EARTH_PLACE.lat, EARTH_PLACE.lon, 11));
const nearestPoint = (place, reach) => { let best = null, least = reach; for (const point of ground.points) { if (point.place) continue; const apart = earthApart(point, place); if (apart < least) { least = apart; best = point; } } return best; };
/* on the whole Earth a finger covers a country: there the nearest is counted on the screen */
const pointUnder = ([x, y], reach) => { let best = null, least = reach; for (const point of ground.points) { if (point.place) continue; const at = earthPut(point.ball), apart = Math.hypot(at.x - x, at.y - y); if (at.front && apart < least) { least = apart; best = point; } } return best; };
// speed: doublings a second, out below 0. One quick pinch is one distance; a hard one skips one, a really hard one goes all the way.
const earthNext = (speed, from, at) => {
  const out = speed < 0, spot = earthGround(at), close = nearestPoint(spot, out ? 60 : 1500) || nearestPoint(earth.cam, 60), centre = close || (out || earth.cam.s > 0.5 ? earth.cam : spot);
  const town = ground.points.filter((point) => !point.place && earthApart(point, centre) < 45), inSweden = centre.lat > 55 && centre.lat < 69.5 && centre.lon > 10.5 && centre.lon < 24.5;
  const steps = [{ ...earth.cam, s: 0 }, inSweden ? camFit(SWEDEN_BOX) : camAt(centre.lat, centre.lon, 5), town.length ? camFit(town, 13.2, 9.5) : camAt(centre.lat, centre.lon, 11), camAt(centre.lat, centre.lon, STREET_LEVEL)];
  const now = earth.cam.s, hard = Math.abs(speed) > 24 ? 9 : Math.abs(speed) > 14 ? 1 : 0;
  let index = out ? steps.findLastIndex((step) => step.s < from - 0.7) : steps.findIndex((step) => step.s > from + 0.7);
  if (index < 0) { if (out) index = 0; else return; }
  while (out ? index > 0 && steps[index].s > now - 0.15 : index < 3 && steps[index].s < now + 0.15) index += out ? -1 : 1;
  index = Math.max(0, Math.min(3, index + (out ? -hard : hard)));
  if (!out && steps[index].s < now) return;
  earthFly(steps[index], Math.min(1.5, Math.max(1, Math.abs(speed) / 9)));
};

// ----- Drawing -----
// The squares of the street map count from 0 to 1 over the world (Mercator).
const mapSpot = ({ lat, lon }) => ({ x: (lon + 180) / 360, y: (1 - Math.asinh(Math.tan(lat * EARTH_RAD)) / Math.PI) / 2 });
const mapBall = (x, y) => earthBall({ lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) / EARTH_RAD, lon: x * 360 - 180 });
const SQUARE_DEEP = 17, SQUARE_FAR = 5, SQUARE_PX = 768;
const squareKey = (z, x, y) => `${z}/${x}/${y}`;
// A square laid on the ball: its four corners where they belong, so it meets its neighbours and the globe's own coasts.
const squareLaid = (square) => {
  const { z, x, y } = square, n = 2 ** z;
  square.corners ||= [mapBall(x / n, y / n), mapBall((x + 1) / n, y / n), mapBall((x + 1) / n, (y + 1) / n), mapBall(x / n, (y + 1) / n)];
  const at = square.corners.map(earthPut);
  if (at.some((one) => !one.front)) return null;
  const [p, q, r, s] = at, xs = at.map((one) => one.x), ys = at.map((one) => one.y);
  if (Math.min(...xs) > ground.space[0] || Math.max(...xs) < 0 || Math.min(...ys) > ground.space[1] || Math.max(...ys) < 0) return null;
  const d1x = q.x - r.x, d2x = s.x - r.x, d1y = q.y - r.y, d2y = s.y - r.y, sx = p.x - q.x + r.x - s.x, sy = p.y - q.y + r.y - s.y, den = d1x * d2y - d2x * d1y, side = SQUARE_PX - 0.6;
  const g = z > 12 ? 0 : (sx * d2y - d2x * sy) / den, h = z > 12 ? 0 : (d1x * sy - sx * d1y) / den, say = (value) => value.toFixed(9);
  return `matrix3d(${say((q.x - p.x + g * q.x) / side)},${say((q.y - p.y + g * q.y) / side)},0,${(g / side).toFixed(12)},${say((s.x - p.x + h * s.x) / side)},${say((s.y - p.y + h * s.y) / side)},0,${(h / side).toFixed(12)},0,0,1,0,${p.x.toFixed(3)},${p.y.toFixed(3)},0,1)`;
};
// Answers whether the streets cover the globe, so it can rest.
const groundDraw = (now, moving) => {
  if (!ground || !earth.space) return false;
  const { cam, level, box } = earth, shown = earthSmooth(3.7, 4.9, level), { far } = ground;
  if (moving) ground.movedAt = now;
  if (!moving && !ground.stale) return ground.covered;
  ground.stale = false;
  const near = cam.s > 1, away = near || Boolean(earth.pick);
  if (ground.near !== near) { ground.near = near; box.classList.toggle('close', near); }
  if (ground.awayFrom !== away) { ground.awayFrom = away; far.classList.toggle('on', away); far.inert = !away; }
  if (ground.shown !== shown) { ground.shown = shown; ground.under.style.opacity = shown.toFixed(3); ground.under.style.visibility = shown ? 'visible' : 'hidden'; box.classList.toggle('streets', shown > 0.3); }
  const laid = shown > 0 && groundLay(now), covered = shown === 1 && (laid || level > 7.5); /* this close the globe's own dots are too far apart to see */
  if (ground.covered !== covered) { ground.covered = covered; box.querySelector('.earthGlobe').style.visibility = covered ? 'hidden' : ''; }
  groundInk(now, moving);
  if (!moving && earth.level > 9) groundNames();
  return ground.covered;
};
const groundLay = (now) => {
  const { squares, space: [wide, tall] } = ground, best = Math.max(SQUARE_FAR, Math.min(SQUARE_DEEP, Math.ceil(earth.level - 0.15))), n = 2 ** best, middle = mapSpot(earth.cam), need = [];
  /* what of the world is in sight: the corners and the middles of the sides */
  let [x0, x1, y0, y1] = [1, 0, 1, 0];
  for (const x of [0, wide / 2, wide]) for (const y of [0, tall / 2, tall]) { const at = earthGround([x, y]), spot = mapSpot(at), turned = spot.x - middle.x > 0.5 ? spot.x - 1 : spot.x - middle.x < -0.5 ? spot.x + 1 : spot.x; x0 = Math.min(x0, turned); x1 = Math.max(x1, turned); y0 = Math.min(y0, spot.y); y1 = Math.max(y1, spot.y); }
  for (let y = Math.max(0, Math.floor(y0 * n)); y <= Math.min(n - 1, Math.floor(y1 * n)); y += 1) for (let x = Math.max(0, Math.floor(x0 * n)); x <= Math.min(n - 1, Math.floor(x1 * n)); x += 1) need.push([best, x, y]);
  /* while it moves, a sharper square waits where a softer one already shows the ground: nothing heavy under your finger */
  const busy = now - (ground.movedAt || 0) < 120, sheets = [...squares.values()].filter((each) => each.sheet);
  const waits = (z, x, y) => busy && sheets.some((each) => each.z < z && each.z > z - 5 && each.x === x >> (z - each.z) && each.y === y >> (z - each.z));
  for (const square of squares.values()) {
    if (!square.picture && !square.sheet) continue;
    const laid = square.z <= best + 1 && square.z > best - 6 ? squareLaid(square) : null;
    if (laid && !square.sheet) {
      if (now - (ground.newAt || 0) < 40 || (!earth.between && waits(square.z, square.x, square.y))) { ground.stale = true; continue; }
      ground.newAt = now;
      const sheet = square.sheet = document.createElement('canvas');
      sheet.width = sheet.height = square.picture.width;
      sheet.getContext('bitmaprenderer').transferFromImageBitmap(square.picture); square.picture = null; square.since = now;
      ground.under.appendChild(sheet); nextFrames(1, () => sheet.classList.add('in'));
    }
    if (!square.sheet) continue;
    const { style } = square.sheet, seen = Boolean(laid);
    if (square.seen !== seen) { square.seen = seen; style.visibility = seen ? 'inherit' : 'hidden'; }
    if (!seen) continue;
    square.used = now;
    const over = square.z === best ? 99 : square.z; if (square.over !== over) { square.over = over; style.zIndex = over; }
    style.transform = laid;
  }
  const go = need.filter((each) => !waits(...each));
  if (go.length < need.length) ground.stale = true;
  if (need.length <= 40 && earthDots) squaresFetch(go); else ground.stale = true;
  const there = need.every(([z, x, y]) => squares.get(squareKey(z, x, y))?.sheet && now - squares.get(squareKey(z, x, y)).since > 300);
  if (!there && need.every(([z, x, y]) => squares.get(squareKey(z, x, y))?.sheet)) ground.stale = true;
  return there;
};
// The squares in view, the middle first; two at a time, and the ones not looked at for longest go when there are many.
const squaresFetch = (need) => {
  const mine = ground, { squares } = ground, middle = need.reduce((all, [, x, y]) => [all[0] + x / need.length, all[1] + y / need.length], [0, 0]);
  const wanted = need.filter(([z, x, y]) => !squares.has(squareKey(z, x, y))).sort((a, b) => Math.hypot(a[1] - middle[0], a[2] - middle[1]) - Math.hypot(b[1] - middle[0], b[2] - middle[1]));
  while (ground.busy < 2 && wanted.length) {
    const [z, x, y] = wanted.shift(), square = { z, x, y, used: performance.now() };
    squares.set(squareKey(z, x, y), square); ground.busy += 1;
    streetsAsk({ z, x, y }).then((got) => {
      if (ground !== mine) { got?.picture?.close(); return; }
      ground.busy -= 1;
      if (got?.picture) square.picture = got.picture; else setTimeout(() => { squares.delete(squareKey(z, x, y)); if (ground === mine) groundSoon(); }, 15000);
      if (squares.size > 48) for (const [key, old] of [...squares].filter(([, each]) => each.picture || each.sheet).sort((a, b) => a[1].used - b[1].used).slice(0, squares.size - 40)) { old.picture?.close(); old.sheet?.remove(); squares.delete(key); }
      groundSoon();
    });
  }
};
// Points too close to tell apart gather into one, named by what they share: the address, or from further away the town.
const groundTogether = (step) => {
  const { points, chosen } = ground, reach = 30 / (512 * 2 ** step), groups = [];
  const order = points.map((point, index) => index).sort((a, b) => (points[b].index === chosen && chosen >= 0) - (points[a].index === chosen && chosen >= 0));
  for (const index of order) {
    const at = points[index].map ||= mapSpot(points[index]), group = groups.find((one) => Math.hypot(one.x - at.x, one.y - at.y) < reach);
    if (group) group.all.push(index); else groups.push({ x: at.x, y: at.y, ball: points[index].ball, all: [index] });
  }
  for (const group of groups) {
    const own = group.all.map((index) => points[index]), first = own[0], many = new Set(own.map((point) => point.says())).size;
    group.on = (first.index === chosen && chosen >= 0) || Boolean(ground.here && own.some((point) => !point.place && earthApart(point, ground.here) < 0.08)); group.quiet = own.every((point) => point.quiet); group.day = own.some((point) => point.stop && points.some((other) => other.index === chosen && other.stop?.iso === point.stop.iso));
    const towns = new Map(); for (const { town } of own) towns.set(town, (towns.get(town) || 0) + 1);
    const town = [...towns].sort((a, b) => b[1] - a[1])[0][0];
    group.says = step < 9.5 ? town : many > 1 ? `${first.says()} +${many - 1}` : first.says();
    for (const index of group.all) points[index].group = group;
  }
  return groups;
};
const groundInk = (now, moving) => {
  const { ink, sharp, colours, points, chosen, space: [wide, tall] } = ground, week = earth.pick?.week, step = Math.round(earth.level * 3) / 3;
  if (ground.together?.step !== step) ground.together = { step, groups: groundTogether(step) };
  const { groups } = ground.together, some = week ? 1 : earthSmooth(1, 2.2, earth.cam.s);
  /* nothing to show: the sheet is away, so the globe turns as lightly as without it */
  if (ground.away !== !some) { ground.away = !some; ground.canvas.style.visibility = some ? '' : 'hidden'; }
  if (!some) { ground.taps = []; return; }
  ink.setTransform(sharp, 0, 0, sharp, 0, 0); ink.clearRect(0, 0, wide, tall);
  ground.taps = [];
  if (!some) return;
  const gone = Math.min(64, now - (ground.inkAt || now)) || 16, k = 1 - Math.exp(-gone / 90);
  ground.inkAt = now;
  for (const group of groups) group.at = earthPut(group.ball);
  /* gathering and spreading glide, whatever the camera does */
  for (const point of points) {
    const own = earthPut(point.ball), pull = [point.group.at.x - own.x, point.group.at.y - own.y], had = point.pull;
    point.pull = had && !reducedMotion.matches ? had.map((each, axis) => each + (pull[axis] - each) * k) : pull;
    if (had && Math.hypot(pull[0] - point.pull[0], pull[1] - point.pull[1]) > 0.3) { if (Math.hypot(...point.pull) > 90) point.pull = pull; ground.stale = true; }
    point.x = own.x + point.pull[0]; point.y = own.y + point.pull[1]; point.front = own.front;
  }
  const day = chosen >= 0 ? week?.stops[chosen]?.iso : '', stops = points.filter((point) => point.stop);
  ink.lineCap = 'round'; ink.lineWidth = 1.75; ink.strokeStyle = colours['--clay'];
  for (let i = 1; i < stops.length; i += 1) {
    const a = stops[i - 1], b = stops[i], same = a.stop.iso === b.stop.iso;
    if (!a.front || !b.front || Math.hypot(b.x - a.x, b.y - a.y) < 8) continue;
    ink.globalAlpha = day ? (same && b.stop.iso === day ? 0.95 : 0.22) : same ? 0.85 : 0.35;
    ink.beginPath(); ink.moveTo(a.x, a.y); ink.quadraticCurveTo((a.x + b.x) / 2 + (b.y - a.y) * 0.12, (a.y + b.y) / 2 - (b.x - a.x) * 0.12, b.x, b.y); ink.stroke();
  }
  if (earth.pick?.route) routeInk(ink, colours);
  const inSight = ({ x, y, front }) => front && x > -20 && x < wide + 20 && y > -20 && y < tall + 20, faint = (one) => some * (one.on ? 1 : one.quiet ? 0.62 : day && !one.day ? 0.5 : 1);
  for (const point of points) if (inSight(point) && point.group.all[0] !== points.indexOf(point) && Math.hypot(point.x - point.group.at.x, point.y - point.group.at.y) > 1) { ink.globalAlpha = faint(point.group) * 0.9; ink.fillStyle = colours['--clay']; ink.beginPath(); ink.arc(point.x, point.y, 4, 0, 7); ink.fill(); }
  const seen = groups.filter((group) => inSight(group.at)).sort((a, b) => Boolean(a.on) - Boolean(b.on) || Number(b.quiet) - Number(a.quiet));
  for (const group of seen) {
    const first = points[group.all[0]], [x, y] = [first.x, first.y], size = group.on ? 7 : (group.quiet ? 4 : 5) + Math.min(3, Math.log2(group.all.length));
    ink.globalAlpha = some; ink.fillStyle = colours['--room']; ink.beginPath(); ink.arc(x, y, size + 2.5, 0, 7); ink.fill();
    ink.globalAlpha = faint(group); ink.fillStyle = group.on ? colours['--onRoom'] : group.quiet ? colours['--avatar2'] : colours['--clay']; ink.beginPath(); ink.arc(x, y, size, 0, 7); ink.fill();
    ground.taps.push({ x, y, size, group });
  }
  /* the names that have room: the chosen one first, then your week, then the rest */
  ink.font = '600 13px Inter, system-ui, sans-serif'; ink.textBaseline = 'middle'; ink.lineJoin = 'round';
  ground.names ||= new Map();
  const taken = ground.taps.map(({ x, y, size }) => [x - size - 2, y - size - 2, x + size + 2, y + size + 2]), said = new Set(earth.pick && !week ? earth.pick.points.map(({ name }) => name) : []);
  for (const { x, y, size, group } of [...ground.taps].reverse()) {
    const { says } = group;
    if (!says || (said.has(says) && !group.on)) continue;
    if (!ground.names.has(says)) ground.names.set(says, ink.measureText(says).width);
    const long = ground.names.get(says), mine = taken[ground.taps.findIndex((one) => one.group === group)], away = size + 8;
    const sides = [[x + away, y], [x - away - long, y], [x - long / 2, y - away - 6], [x - long / 2, y + away + 6]], fits = ([lx, ly]) => lx > 6 && lx + long < earth.wide[1] - 6 && ly > 60 && !taken.some((box) => box !== mine && lx < box[2] + 3 && lx + long > box[0] - 3 && ly - 9 < box[3] && ly + 9 > box[1]);
    /* a name keeps its side for as long as it fits */
    const side = group.side !== undefined && fits(sides[group.side]) ? group.side : sides.findIndex(fits);
    group.side = side < 0 ? undefined : side;
    if (side < 0) continue;
    const [lx, ly] = sides[side];
    said.add(says); taken.push([lx, ly - 9, lx + long, ly + 9]);
    ink.globalAlpha = faint(group); ink.lineWidth = 4; ink.strokeStyle = colours['--room']; ink.strokeText(says, lx, ly); ink.fillStyle = colours['--onRoom']; ink.fillText(says, lx, ly);
  }
  ink.globalAlpha = 1;
};
// A tap: a gathered point spreads, one alone opens. True when the tap was for the ground.
const groundUnder = ([x, y]) => { let best = null, least = 28; for (const tap of ground?.taps || []) { const apart = Math.hypot(tap.x - x, tap.y - y); if (apart <= least) { least = apart; best = tap.group; } } return best; };
const groundTap = (at) => {
  const best = groundUnder(at), week = earth.pick?.week;
  if (!best) { if (week && ground.chosen >= 0) weekChoose(-1); return earth.level > 6 || Boolean(week); }
  const own = best.all.map((index) => ground.points[index]), first = own[0];
  if (own.length > 1 && earth.level < 15) { const next = camFit(own, 16); if (next.s > earth.cam.s + 0.3) { earthStep(); earthFly(next); return true; } }
  if (first.stop) { weekChoose(first.index); return true; }
  if (first.place) { earthPick(earthTown(first.place)); return true; }
  /* any other point: every time you were there, and you stay where you are */
  const pick = placeTimes(first), here = { ...earth.cam };
  if (!pick) return true;
  earthPick(pick);
  earth.aim = null; earthLook(here);
  return true;
};

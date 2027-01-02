// The Earth: how much sun you get, any day of any year. Your place turns with the globe through the day, the sun stays on
// the right, and the globe leans towards it in summer and away in winter. Turn the Earth to move through the day; the one timeline
// under it (35-timeline.js) moves through the dates. earth3d.js draws it; this file knows the sun, the clock and the taps.
//
// Your flights and places are on it (25-travels.js): tap a line or a dot for all about it. Two fingers come closer, all the
// way down to the street a note was written in and out again (28-week.js): one Earth, one camera, no second map.
// Hidden until asked for: the small Earth by the calendar, a note or a day with a place, a day's Sun, or /sun in the box.
// A beta (docs/OPERATIONS.md): earthOn() is false for everyone but Marcus until it is launched.
const earthOn = () => featureOn('earth');
const EARTH_PLACE = { name: 'Stockholm', lat: 59.33, lon: 18.07 };
const EARTH_DAY = 86400000, EARTH_RAD = Math.PI / 180;

// ----- The sun (NOAA's solar equations; within a minute of the published times for Stockholm) -----
// At a moment: how far north the sun stands (degrees) and how far the sundial is from the clock (minutes).
const sunAt = (ms) => {
  const T = (ms / EARTH_DAY + 2440587.5 - 2451545) / 36525, sin = (deg) => Math.sin(deg * EARTH_RAD), cos = (deg) => Math.cos(deg * EARTH_RAD);
  const L = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360, M = 357.52911 + T * (35999.05029 - 0.0001537 * T), e = 0.016708634 - T * 0.000042037;
  const C = sin(M) * (1.914602 - T * 0.004817) + sin(2 * M) * (0.019993 - 0.000101 * T) + sin(3 * M) * 0.000289;
  const om = 125.04 - 1934.136 * T, seen = L + C - 0.00569 - 0.00478 * sin(om), tilt = 23.439291 - 0.0130042 * T + 0.00256 * cos(om);
  const y = Math.tan(tilt / 2 * EARTH_RAD) ** 2;
  return { dec: Math.asin(sin(tilt) * sin(seen)) / EARTH_RAD, eot: 4 / EARTH_RAD * (y * sin(2 * L) - 2 * e * sin(M) + 4 * e * y * sin(M) * cos(2 * L) - y * y / 2 * sin(4 * L) - 1.25 * e * e * sin(2 * M)) };
};
const sunOver = (ms) => { const { dec, eot } = sunAt(ms); return { dec, lon: -((ms % EARTH_DAY) / 3600000 - 12) * 15 - eot / 4 }; };
const sunHeight = (ms, place = EARTH_PLACE) => { const { dec, lon } = sunOver(ms); return Math.asin(Math.sin(place.lat * EARTH_RAD) * Math.sin(dec * EARTH_RAD) + Math.cos(place.lat * EARTH_RAD) * Math.cos(dec * EARTH_RAD) * Math.cos((place.lon - lon) * EARTH_RAD)) / EARTH_RAD; };
// Swedish clocks: an hour ahead, two from the last Sunday in March to the last in October (both at 01:00 UTC).
const lastSunday = (year, month) => { const end = new Date(Date.UTC(year, month + 1, 0, 1)); return end.getTime() - end.getUTCDay() * EARTH_DAY; };
const clockAhead = (ms) => { const year = new Date(ms).getUTCFullYear(); return ms >= lastSunday(year, 2) && ms < lastSunday(year, 9) ? 7200000 : 3600000; };
// A Swedish date and time (minutes after midnight) as a moment, and back.
const earthMoment = (iso, minutes) => { const [y, m, d] = iso.split('-').map(Number), wall = Date.UTC(y, m - 1, d) + minutes * 60000; return wall - clockAhead(wall - 3600000); };
const earthClock = (ms) => { const wall = new Date(ms + clockAhead(ms)); return { iso: wall.toISOString().slice(0, 10), minutes: wall.getUTCHours() * 60 + wall.getUTCMinutes() + wall.getUTCSeconds() / 60 }; };
// The sun on one Swedish date: up and down as moments, and the minutes between. The upper edge of the sun counts, with the
// air bending its light (0.833 degrees under the horizon), as in an almanac.
const sunDays = new Map();
const sunDay = (iso, place = EARTH_PLACE) => {
  const key = place === EARTH_PLACE ? iso : `${iso}|${place.lat}|${place.lon}`;
  if (sunDays.has(key)) return sunDays.get(key);
  const [y, m, d] = iso.split('-').map(Number), noonAt = (near) => Date.UTC(y, m - 1, d, 12) - (place.lon * 4 + sunAt(near).eot) * 60000;
  const half = (near) => { const { dec } = sunAt(near), c = (Math.sin(-0.833 * EARTH_RAD) - Math.sin(place.lat * EARTH_RAD) * Math.sin(dec * EARTH_RAD)) / (Math.cos(place.lat * EARTH_RAD) * Math.cos(dec * EARTH_RAD)); return Math.acos(Math.max(-1, Math.min(1, c))) / EARTH_RAD * 240000; };
  const noon = noonAt(Date.UTC(y, m - 1, d, 11));
  let up = noon - half(noon), down = noon + half(noon);
  for (let i = 0; i < 2; i++) { up = noonAt(up) - half(up); down = noonAt(down) + half(down); }
  const day = { up, down, minutes: Math.round((down - up) / 60000) };
  if (sunDays.size > 3000) sunDays.clear();
  sunDays.set(key, day);
  return day;
};

// ----- The page -----
const EARTH_DATE = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' });
const hoursMinutes = (minutes) => `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
const earthTime = (minutes) => { const all = Math.floor(minutes + 1e-6) % 1440; return `${pad(Math.floor(all / 60))}:${pad(all % 60)}`; };
const themeRgb = (name) => { const hex = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255); };
// open: the element, the moment you look at (at), whether it follows the clock (live), and what the globe shows right now.
let earth = null;
let earthThen = null; /* what to do once it stands, before the dark lifts */
let earthDraws = null, earthDots = null; /* earth3d.js and its dots, once asked for */

const earthWords = () => {
  const { at, box } = earth, { iso, minutes } = earthClock(at), sun = sunDay(iso), today = earthClock(Date.now()).iso;
  const say = (name, text) => { const spot = box.querySelector(`[data-earth-say="${name}"]`); if (spot.textContent !== text) spot.textContent = text; };
  const year = iso.slice(0, 4), apart = sun.minutes - sunDay(iso === today ? addDays(iso, 1) : today).minutes, gap = Math.abs(apart), size = gap >= 60 ? hoursMinutes(gap) : `${gap} min`;
  say('time', `${EARTH_PLACE.name} ${earthTime(minutes)}`);
  if (earth.day !== iso || earth.dayWas !== today) {
    earth.day = iso; earth.dayWas = today;
    say('date', `${EARTH_DATE.format(new Date(`${iso}T00:00Z`)).replace(',', '')}${year === today.slice(0, 4) ? '' : ` ${year}`}`);
    say('long', `${hoursMinutes(sun.minutes)} of sun`);
    say('span', `${earthTime(Math.round(earthClock(sun.up).minutes))} to ${earthTime(Math.round(earthClock(sun.down).minutes))}`);
    say('than', iso === today ? (gap ? `${size} ${apart < 0 ? 'more' : 'less'} tomorrow` : 'Same tomorrow') : gap ? `${size} ${apart > 0 ? 'more' : 'less'} than today` : 'Same as today');
    earthLit(); timeEarth(iso);
    const things = dayWords(iso), open = box.querySelector('.earthThings');
    say('things', things); open.classList.toggle('on', Boolean(things)); open.inert = !things;
  }
  box.querySelector('.earthNow').classList.toggle('on', !earth.live);
  box.querySelector('.earthNow').inert = earth.live;
};

// ----- The globe on the screen -----
// Seen from a bit north, so Sweden's whole day is in view. The sun is fixed; its height over the equator is the lean.
const EARTH_NORTH = [0, Math.sin(42 * EARTH_RAD), Math.cos(42 * EARTH_RAD)], EARTH_SUN = (() => { const a = 28 * EARTH_RAD; return [Math.cos(a), -Math.sin(a) * EARTH_NORTH[2], Math.sin(a) * EARTH_NORTH[1]]; })();
const earthAxes = (dec) => {
  const s = Math.sin(dec * EARTH_RAD), c = Math.cos(dec * EARTH_RAD);
  const pole = EARTH_NORTH.map((one, i) => one * c + EARTH_SUN[i] * s), noon = EARTH_SUN.map((one, i) => one * c - EARTH_NORTH[i] * s);
  return { pole, noon, east: [pole[1] * noon[2] - pole[2] * noon[1], pole[2] * noon[0] - pole[0] * noon[2], pole[0] * noon[1] - pole[1] * noon[0]] };
};
const earthTurn = ({ dec, lon }) => {
  const { pole, noon, east } = earthAxes(dec), c = Math.cos(lon * EARTH_RAD), s = Math.sin(lon * EARTH_RAD);
  return [...noon.map((one, i) => one * c - east[i] * s), ...noon.map((one, i) => one * s + east[i] * c), ...pole];
};
const half = (deg) => ((deg + 180) % 360 + 360) % 360 - 180; /* the short way round */
const earthSize = () => {
  if (!earth) return;
  earthSides(); doorsOver();
  const { box } = earth, stage = box.querySelector('.earthStage'), says = box.querySelector('.earthSays');
  box.style.setProperty('--says', `${says.offsetHeight}px`);
  const { offsetLeft: left, offsetTop: top, offsetWidth: wide, offsetHeight: tall } = stage;
  const beside = desktopQuery.matches, whole = Math.max(40, beside ? Math.min(wide / 2.8, tall * 0.475, 400) : Math.min(wide * 0.46, tall * 0.475, 330));
  earth.stage = [left + wide / 2, top + tall / 2]; earth.wide = [left, left + wide];
  earth.rest = earth.stage; /* in the middle, over the box (Marcus, 28 Dec: "in the center") */
  earth.whole = whole;
  earth.space = [box.clientWidth, box.clientHeight];
  earth.between?.(); /* the way to your twin has the screen to itself (46-wrap.js) */
  box.style.setProperty('--trip', `${box.clientHeight - top - tall}px`);
  groundSize();
  earthSee();
  earth.still = false;
};
// The camera: lat and lon it looks down on, and s how close, a step for each doubling: 0 is the whole globe. Out there the
// globe leans and turns with the sun; coming closer it straightens, until north is up over the place you look at.
const earthSmooth = (from, to, value) => { const t = Math.max(0, Math.min(1, (value - from) / (to - from))); return t * t * (3 - 2 * t); };
const turnAs = (m) => { /* a turn as four numbers (a quaternion), so two of them can be mixed */
  const t = m[0] + m[4] + m[8];
  if (t > 0) { const q = Math.sqrt(t + 1) * 2; return [q / 4, (m[5] - m[7]) / q, (m[6] - m[2]) / q, (m[1] - m[3]) / q]; }
  if (m[0] > m[4] && m[0] > m[8]) { const q = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; return [(m[5] - m[7]) / q, q / 4, (m[3] + m[1]) / q, (m[6] + m[2]) / q]; }
  if (m[4] > m[8]) { const q = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; return [(m[6] - m[2]) / q, (m[3] + m[1]) / q, q / 4, (m[7] + m[5]) / q]; }
  const q = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; return [(m[1] - m[3]) / q, (m[6] + m[2]) / q, (m[7] + m[5]) / q, q / 4];
};
const turnMixed = (one, two, k) => {
  const a = turnAs(one); let b = turnAs(two), dot = a.reduce((sum, each, i) => sum + each * b[i], 0);
  if (dot < 0) { b = b.map((each) => -each); dot = -dot; }
  const wide = Math.acos(Math.min(1, dot)), sin = Math.sin(wide), [p, q] = sin < 1e-4 ? [1 - k, k] : [Math.sin((1 - k) * wide) / sin, Math.sin(k * wide) / sin], mixed = a.map((each, i) => each * p + b[i] * q), long = Math.hypot(...mixed), [w, x, y, z] = mixed.map((each) => each / long);
  return [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];
};
const earthOver = ({ lat, lon }) => { const [sa, ca, so, co] = [Math.sin(lat * EARTH_RAD), Math.cos(lat * EARTH_RAD), Math.sin(lon * EARTH_RAD), Math.cos(lon * EARTH_RAD)]; return [-so, -sa * co, ca * co, co, -sa * so, ca * so, 0, ca, sa]; };
const earthSunSeen = (sunny, turn) => earthTurned([0, 1, 2].map((axis) => sunny[axis * 3] * EARTH_SUN[0] + sunny[axis * 3 + 1] * EARTH_SUN[1] + sunny[axis * 3 + 2] * EARTH_SUN[2]), turn); /* where the sun stands when the globe is turned this way */
// What you see now: how large the globe is, how it is turned and where the sun stands. Worked out once for each picture.
const earthSee = () => {
  const { cam } = earth, sunny = earthTurn(earth.shown), k = earthSmooth(0.05, 1.7, cam.s);
  earth.straight = k; earth.radius = earth.whole * 2 ** cam.s; earth.centre = earth.rest.map((one, axis) => one + (earth.stage[axis] - one) * k);
  earth.turn = k <= 0 ? sunny : k >= 1 ? earthOver(cam) : turnMixed(sunny, earthOver(cam), k);
  earth.sun = k <= 0 ? EARTH_SUN : earthSunSeen(sunny, earth.turn);
  earth.level = Math.log2(earth.radius * 2 * Math.PI * Math.cos(cam.lat * EARTH_RAD) / 512); /* as street maps count it */
};
const earthClosest = () => Math.log2(512 * 2 ** 17 / (2 * Math.PI * Math.cos(earth.cam.lat * EARTH_RAD)) / earth.whole);
const earthLook = ({ lat, lon, s }) => { const { cam } = earth; cam.lat = Math.max(-80, Math.min(80, lat)); cam.lon = half(lon); cam.s = Math.max(0, Math.min(earthClosest(), s)); earth.still = false; earthSee(); };
// The place under a point on the screen, and moving the camera until a place stands under one.
const earthGround = ([x, y]) => {
  let a = (x - earth.centre[0]) / earth.radius, b = (earth.centre[1] - y) / earth.radius;
  const r = Math.hypot(a, b); if (r > 0.995) { a *= 0.995 / r; b *= 0.995 / r; }
  const c = Math.sqrt(1 - a * a - b * b), m = earth.turn, p = [0, 1, 2].map((axis) => m[axis * 3] * a + m[axis * 3 + 1] * b + m[axis * 3 + 2] * c);
  return { lat: Math.asin(Math.max(-1, Math.min(1, p[2]))) / EARTH_RAD, lon: Math.atan2(p[1], p[0]) / EARTH_RAD };
};
const earthHold = (place, [x, y]) => {
  const ball = earthBall(place), k = earth.straight;
  for (let i = 0; i < 3 && k > 0; i += 1) { const at = earthPut(ball), { cam, radius } = earth; earthLook({ lat: cam.lat + (y - at.y) / radius / EARTH_RAD * k, lon: cam.lon - (x - at.x) / radius / Math.cos(cam.lat * EARTH_RAD) / EARTH_RAD * k, s: cam.s }); }
};
const earthZoom = (s, at, held = null) => { /* the place under the fingers stays under them */
  const place = held || earthGround(at);
  if (earth.cam.s < 0.05) earthLook({ ...place, s });
  else earthLook({ ...earth.cam, s });
  earthHold(place, at);
  earth.aim = null; earth.slide = null;
};
// A glide to a place and a distance. Far away at close range it rises on the way, as a plane would.
const earthFly = ({ lat, lon, s }, quick = 1) => {
  const { cam } = earth, from = { ...cam };
  if (cam.s < 0.05) Object.assign(from, { lat, lon });
  s = Math.max(0, Math.min(earthClosest(), s)); earth.slide = null; earth.spin = 0;
  if (reducedMotion.matches) { earth.aim = null; earthLook({ lat, lon, s }); return; }
  const dLat = lat - from.lat, dLon = half(lon - from.lon), px = Math.hypot(dLat, dLon * Math.cos(lat * EARTH_RAD)) * EARTH_RAD * earth.whole * 2 ** Math.min(from.s, s), rise = Math.max(0, Math.min(Math.min(from.s, s), Math.log2(Math.max(1, px / earth.space[0]))));
  earth.aim = { from, to: { lat, lon, s }, dLat, dLon, rise, start: 0, long: Math.min(1500, 420 + 90 * Math.abs(s - from.s) + 130 * rise) / quick };
};
const earthGlide = (now) => {
  const { aim } = earth, { from, to, dLat, dLon, rise } = aim, t = Math.min(1, (now - (aim.start ||= now - 16)) / aim.long), u = t < 0.5 ? 4 * t * t * t * 0.75 + t * 0.25 : 1 - (4 * (1 - t) ** 3 * 0.75 + (1 - t) * 0.25);
  const s = from.s + (to.s - from.s) * u - rise * 4 * u * (1 - u), left = (1 - u) ** (1 + Math.min(1, rise / 3)) * Math.min(1, 2 ** (from.s - s)); /* the place comes to the middle before it is close */
  if (t === 1) { earth.aim = null; earthLook(to); } else earthLook({ lat: to.lat - dLat * left, lon: to.lon - dLon * left, s });
};
// A place as a point on the ball, and that point on the screen: where, and whether it faces you.
const earthBall = ({ lat, lon }) => { const c = Math.cos(lat * EARTH_RAD); return [c * Math.cos(lon * EARTH_RAD), c * Math.sin(lon * EARTH_RAD), Math.sin(lat * EARTH_RAD)]; };
const earthTurned = (point, turn) => [0, 1, 2].map((axis) => turn[axis] * point[0] + turn[3 + axis] * point[1] + turn[6 + axis] * point[2]);
const earthPut = (point) => { const v = earthTurned(point, earth.turn); return { x: earth.centre[0] + v[0] * earth.radius, y: earth.centre[1] - v[1] * earth.radius, front: v[2] > 0 || Math.hypot(v[0], v[1]) > 1 }; };

// ----- Your travels on the globe (25-travels.js) -----
const sameWay = (leg, other) => (samePlace(leg.a, other.a) && samePlace(leg.b, other.b)) || (samePlace(leg.a, other.b) && samePlace(leg.b, other.a));
// One line a way and one dot a place, however often you went. Lit: what you chose, or the trips of the day you look at.
// What you look at stands in the middle over the box: the day, the timeline and what you open. On the computer the sun of the day and your
// places stand beside it, the second place to look (Marcus, 28 Dec); on the phone they are in the same roll as the rest.
const earthSides = () => {
  const { box } = earth, side = box.querySelector('.earthSide'), says = box.querySelector('.earthSays'), places = box.querySelector('.earthPlaces'), beside = desktopQuery.matches;
  if ((says.parentElement === side) === beside) return;
  if (beside) side.append(says, places); else { box.querySelector('.earthSun').prepend(says); box.querySelector('.earthRoll').append(places); }
};
const earthTrips = () => {
  const { list, about } = allTrips(), ways = [], places = [];
  for (const trip of [...list, ...about]) {
    for (const leg of trip.legs) { let way = ways.find((one) => sameWay(one, leg)); if (!way) ways.push(way = { a: leg.a, b: leg.b, trips: [] }); if (!way.trips.includes(trip)) way.trips.push(trip); }
    for (const stop of trip.stops) { let place = places.find((one) => samePlace(one, stop)); if (!place) places.push(place = { ...stop, trips: [] }); if (!place.trips.includes(trip)) place.trips.push(trip); }
  }
  /* your own town holds the flights from it and the days you wrote there */
  const { homes } = allTrips();
  if (homes.length) places.push({ ...EARTH_PLACE, land: 'Sweden', trips: [...list.filter((trip) => trip.legs.some((leg) => isHome(leg.a) || isHome(leg.b))), ...homes] });
  Object.assign(earth, { ways, places, lit: null });
  earthLit(); earthPlaces();
};
const earthLit = () => {
  if (!earth.ways) return;
  const chosen = earth.pick?.trips || tripsOn(earth.day || earthClock(earth.at).iso), key = chosen.map((trip) => trip.id).join('|');
  if (earth.lit === key && earth.litOn === earth.globe) return;
  earth.lit = key; earth.litOn = earth.globe; earth.still = false;
  /* a flight stands out most, a place without one a little less */
  const on = (one) => { const lit = one.trips.filter((trip) => chosen.includes(trip)); return lit.some((trip) => trip.legs.length) ? 1 : lit.length ? 0.5 : 0; };
  earth.globe?.trips(earth.ways.map((way) => ({ ...way, on: on(way) })).sort((one, two) => one.on - two.on), earth.places.map((place) => ({ ...place, on: on(place) })));
};
// A town with everything that happened there, newest first.
const earthTown = (place) => ({ town: place.name, title: `${place.name}${place.land && place.land !== place.name ? `, ${place.land}` : ''}`, trips: [...place.trips].sort((one, two) => (one.from < two.from ? 1 : one.from > two.from ? -1 : 0)), points: [place] });
// Everything you have been to, newest first, under the sun of the day: a tap goes there.
const earthWhen = (from, to) => { const year = to.slice(0, 4), late = year === todayIso().slice(0, 4) ? '' : ` ${year}`; return from === to ? `${dayMonth(to)}${late}` : `${from.slice(0, 7) === to.slice(0, 7) ? Number(from.slice(8)) : dayMonth(from)} to ${dayMonth(to)}${late}`; };
const earthPlaces = () => {
  const rows = allTrips().list.filter((trip) => trip.legs.length).map((trip) => ({ title: tripName(trip), when: earthWhen(trip.from, trip.to), to: trip.to, pick: () => earthOf(trip) }));
  for (const place of earth.places) {
    const days = place.trips.map((trip) => trip.to).sort();
    if (days.length) rows.push({ title: place.name, when: earthWhen(days.at(-1), days.at(-1)), to: days.at(-1), pick: () => earthTown(place) });
  }
  /* and every address you wrote or trained at (Marcus, 28 Dec: "Why are there only three places? I have more for sure") */
  const exact = earthExact();
  for (const { spot, iso } of exact) rows.push({ title: spotSays(spot), when: earthWhen(iso, iso), to: iso, pick: () => placeTimes(spot) });
  earth.goes = rows.sort((one, two) => (one.to < two.to ? 1 : one.to > two.to ? -1 : 0));
  earth.box.querySelector('.earthPlaces').innerHTML = /* newest first */ `<h2>Places</h2>${earth.goes.map(({ title, when }, index) => `<button class="weekGo" data-go="${index}"><b>${esc(title)}</b><span class="num">${when}</span></button>`).join('') || '<p class="tripSaid">Name a place in a note, and it lands here.</p>'}`;
};
// A place you open says every time you were there, newest first: a tap on one brings its day under the timeline (Marcus, 28 Dec: "you see
// that place you had multiple times. You find that time you think it was, and that's the thought"). The same for a town and for a point.
// Every exact point once, the newest time you were there.
const earthExact = () => {
  const all = [], found = [];
  if (notesOn()) for (const note of seenNotes()) if (spotExact(note.spot)) all.push({ spot: note.spot, at: note.at, iso: isoOf(note.at) });
  for (const spot of spotsKept()) if (spotExact(spot)) all.push({ spot, at: spot.at, iso: spot.iso });
  for (const one of all.sort((first, second) => second.at - first.at)) if (found.length < 60 && !found.some((other) => earthApart(other.spot, one.spot) < 0.08)) found.push(one);
  return found;
};
// The mouse on a place takes the map there, a click opens it.
let goSoon = 0;
document.addEventListener('pointerover', (event) => {
  if (event.pointerType !== 'mouse' || !earth) return;
  clearTimeout(goSoon);
  const row = event.target.closest?.('.earthSide [data-go]'); if (!row) return;
  goSoon = setTimeout(() => { const pick = row.isConnected && earth && !earth.leaving && !earth.drag && earth.goes[row.dataset.go]?.pick(); if (!pick) return; earthRoam(); earth.intro = null; earthFly(pickCam(pick)); }, 160);
});
const placePicked = (pick) => Boolean(pick && (pick.town || pick.point));
const timesHtml = (pick) => pick.trips.slice(0, 80).map((trip) => {
  const note = trip.here?.[0] || trip.note, session = sessionFor(trip.from), word = trip.legs.length ? tripName(trip) : note ? note.text : session ? dayKind(session) || 'Trained' : '';
  return `<button class="placeTime${trip.from === view.time ? ' on' : ''}" data-trip-day="${trip.from}"${note ? ` data-note="${note.id}"` : ''}><b class="num">${earthWhen(trip.from, trip.from)}</b><span>${esc(word)}</span></button>`;
}).join('');
const timesOn = () => { for (const one of earth?.box.querySelectorAll('.placeTime') || []) one.classList.toggle('on', one.dataset.tripDay === view.time); };
// A pick by its name, to come back to it after a reload.
const earthPickId = (pick) => (!pick ? '' : pick.point ? `at-${pick.point.lat},${pick.point.lon}` : pick.town ? `town-${pick.town}` : pick.trips[0].id);
const earthFind = (id) => {
  if (!id) return null;
  if (WEEK_ID.test(id)) return weekPick(id);
  if (/^route-/.test(id)) return routePick(id);
  if (/^at-[-\d.]+,[-\d.]+$/.test(id)) { const [lat, lon] = id.slice(3).split(',').map(Number); return placeTimes({ lat, lon }); }
  const town = id.startsWith('town-') && earth.places.find((one) => one.name === id.slice(5)), { list, homes, about } = allTrips(), trip = [...list, ...homes, ...about].find((one) => one.id === id);
  return town ? earthTown(town) : trip ? earthOf(trip) : null;
};
// The way back (Marcus, 26 Dec: "once you have clicked around in the map, you can't find yourself back"): every jump, and the
// first move of your fingers after one, remembers where you stood: the place, the distance, the day and what was open.
const earthStep = () => {
  const { steps, pick, at, live } = earth, cam = { ...(earth.aim?.to || earth.cam) }, chosen = pick?.week?.chosen, last = steps.at(-1);
  earth.roamed = false;
  if (last && last.pick === pick && last.chosen === chosen && ['lat', 'lon', 's'].every((key) => Math.abs(last.cam[key] - cam[key]) < 1e-6)) return;
  steps.push({ cam, at, live, pick, chosen, title: pick?.title || '' });
  if (steps.length > 40) steps.shift();
  earthWay();
};
const earthRoam = () => { if (!earth.roamed) { earthStep(); earth.roamed = true; } };
const earthWay = () => {
  const { box, steps } = earth, back = box.querySelector('.earthBack'), on = steps.length > 0;
  if (on) back.querySelector('span').textContent = steps.at(-1).title || 'Back';
  back.classList.toggle('on', on); back.inert = !on;
  box.classList.toggle('stepped', on);
};
const earthReturn = () => {
  const step = earth.steps.pop();
  if (!step) return;
  const pick = step.pick || earthFind(step.id);
  earth.roamed = false; earthWay();
  if (pick?.week && step.chosen !== undefined) pick.week.chosen = step.chosen;
  if (pick !== earth.pick || pick?.week) earthPick(pick, true);
  Object.assign(earth, { at: step.live ? Date.now() : step.at, live: step.live, spin: 0, said: false });
  earthFly(step.cam);
};
const earthWhole = () => { earth.steps = []; earth.roamed = false; earthWay(); earthPick(null, true); earthFly({ ...earth.cam, s: 0 }); };
// What is under a tap: a place first, else the line nearest to it.
const earthAt = ([x, y]) => {
  const nearest = (list, reach, points) => {
    let best = null, least = reach;
    for (const one of list) for (const point of points(one)) { const { x: atX, y: atY, front } = earthPut(point), apart = Math.hypot(atX - x, atY - y); if (front && apart < least) { least = apart; best = one; } }
    return best;
  };
  const place = nearest(earth.places, 24, (one) => [earthBall(one)]);
  if (place) return earthTown(place);
  const way = earthDraws ? nearest(earth.ways, 20, (one) => earthDraws.flightWay(one.a, one.b, 24)) : null;
  return way ? { title: `${way.a.name} to ${way.b.name}`, trips: way.trips, points: [way.a, way.b] } : null;
};
const earthOf = (trip) => ({ title: tripName(trip), trips: [trip], points: trip.legs.length ? trip.legs.flatMap((leg) => [leg.a, leg.b]) : trip.stops });
const dayMonth = (iso) => `${Number(iso.slice(8))} ${CAL_MONTHS[Number(iso.slice(5, 7)) - 1]}`;
// All about one trip: when, each flight, what you wrote, what you trained, the light there.
const tripAbout = (trip, alone) => {
  const flights = trip.legs.map((leg) => `<p class="tripFlight"><span>${esc(leg.a.name)} to ${esc(leg.b.name)}</span><span class="num">${dayMonth(leg.iso)}${leg.time ? ` ${leg.time}` : ''} · ${Math.round(earthApart(leg.a, leg.b)).toLocaleString('sv-SE')} km</span></p>`).join('');
  const written = new Set(trip.here || (trip.note ? [trip.note] : [])), trained = [];
  if (!trip.here) for (let day = trip.from, left = 40; day <= trip.to && left; day = addDays(day, 1), left -= 1) {
    for (const note of dayNotes().get(day) || []) written.add(note);
    if (trainedDays().has(day)) trained.push(`${dayMonth(day)}: ${dayKind(sessionFor(day)) || 'Trained'}`);
  }
  const far = trip.stops[0], there = far ? sunDay(trip.from, far).minutes : 0, apart = there - sunDay(trip.from).minutes, gap = Math.abs(apart);
  return `<section class="tripOne"><button class="tripWhen" data-trip-day="${trip.from}" aria-label="${tripWhen(trip)}, see the day"><span class="num">${tripWhen(trip)}</span>${ICONS.chevRight}</button>${flights}
    ${[...written].filter((note) => note !== trip.note || /\p{Ll}{3}/u.test(note.text)).slice(0, 8).map(mapNote).join('')}
    ${trained.length ? `<p class="tripSaid">${esc(trained.join(', '))}</p>` : ''}
    ${far && alone ? `<p class="tripSaid num">${hoursMinutes(there)} of sun in ${esc(far.name)}${gap ? `, ${gap >= 60 ? hoursMinutes(gap) : `${gap} min`} ${apart > 0 ? 'more' : 'less'} than in ${EARTH_PLACE.name}` : ''}</p>` : ''}</section>`;
};
const pickMiddle = (pick) => {
  const balls = pick.points.map(earthBall), sum = [0, 1, 2].map((axis) => balls.reduce((all, one) => all + one[axis], 0)), long = Math.hypot(...sum), mid = long < 1e-3 ? balls.at(-1) : sum.map((one) => one / long);
  return { lat: Math.asin(mid[2]) / EARTH_RAD, lon: Math.atan2(mid[1], mid[0]) / EARTH_RAD, wide: Math.max(0.05, ...balls.map((one) => Math.hypot(...one.map((each, axis) => each - mid[axis])))) };
};
const pickCam = (pick) => {
  if (pick.route) return routeCam(pick);
  if (pick.point) return { lat: pick.point.lat, lon: pick.point.lon, s: Math.max(earth.cam.s, camAt(pick.point.lat, pick.point.lon, 13).s) };
  if (pick.week) return weekCam(pick.week);
  const { lat, lon, wide } = pickMiddle(pick);
  const s = Math.log2(Math.max(1, Math.min(pick.points.length > 1 ? 3.6 : 4, 0.62 / wide))), up = desktopQuery.matches && pick.trips.some((trip) => trip.legs.length) && !placePicked(pick) ? 80 / (earth.whole * 2 ** s) / EARTH_RAD : 0; /* a flight's words are tall on the computer: the way itself stands over them */
  return { lat: Math.max(-80, lat - up), lon, s };
};
// Chosen: the globe turns to it on its day, in the morning light there, and comes closer; the words give way to the trip's.
// back: on the way back, so it is no new step.
const earthPick = (pick, back = false) => {
  const { box } = earth, panel = box.querySelector('.earthFoot');
  if (!back && (pick || earth.pick)) earthStep();
  if (!pick) {
    if (!earth.pick) return;
    earth.pick = null; /* you stay where you are; the way back stands at the top */
    box.classList.remove('picked', 'placed'); if (time) timeSync(); panel.querySelector('.earthRoll').scrollTop = 0;
    earth.said = false; earth.day = ''; earthLit(); groundPick();
    return;
  }
  earth.pick = pick;
  const { from } = (placePicked(pick) && pick.trips.find((trip) => trip.from === view.time)) || pick.trips[0], { lon } = pickMiddle(pick);
  earth.spin = 0;
  if (!pick.week) earthMove(Math.max(earthMoment(from, 1), Math.min(earthMoment(from, 1438), Date.parse(from) + (8 - lon / 15) * 3600000)));
  earthFly(pickCam(pick));
  panel.querySelector('h2').textContent = pick.title;
  earthTold();
  for (const one of panel.querySelectorAll('.tripList, .earthRoll')) one.scrollTop = 0;
  earth.names = pick.week || pick.point || pick.route ? [] : [...new Map(pick.points.map((point) => [point.name, point])).values()].slice(0, 8).map((point) => { const name = document.createElement('span'); name.textContent = point.name; return { name, ball: earthBall(point) }; });
  box.querySelector('.earthNames').replaceChildren(...earth.names.map((one) => one.name));
  box.classList.add('picked');
  box.classList.toggle('soft', !pick.trips.some((trip) => trip.legs.length));
  box.classList.toggle('placed', placePicked(pick));
  earthLit();
  groundPick();
  if (time) { timeEarth(earthClock(earth.at).iso); timeSync(); }
};
// The words of what you chose, drawn again when a word in them changed.
const earthTold = () => {
  const { pick, box } = earth, list = box.querySelector('.tripList');
  box.querySelector('.placeTimes').innerHTML = placePicked(pick) ? timesHtml(pick) : '';
  if (pick?.route) list.innerHTML = routeWords(pick); else if (pick) list.innerHTML = placePicked(pick) ? pick.trips.filter((trip) => trip.legs.length).slice(0, 30).map((trip) => tripAbout(trip, false)).join('') : pick.week ? weekWords(pick.week) : pick.trips.slice(0, 30).map((trip) => tripAbout(trip, pick.trips.length === 1)).join('');
  const next = box.querySelector('[data-week="7"]');
  box.querySelector('.weekStep').hidden = !pick?.week; next.disabled = pick?.week?.from >= weekStart(todayIso());
};
// The names of the chosen places, beside their dots; the one to the left writes to the left, so two near ones don't meet.
const earthNamed = () => {
  if (!earth.pick || !earth.names) return;
  const put = earth.names.map((one) => ({ ...one, ...earthPut(one.ball) })), middle = put.reduce((all, one) => all + one.x, 0) / put.length;
  for (const { name, x, y, front } of put) { name.style.opacity = front ? 1 : 0; name.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(${put.length > 1 && x < middle ? 'calc(-100% - 12px)' : '12px'},-50%)`; }
};
const earthFrame = (now) => {
  if (!earth) return;
  earth.frame = requestAnimationFrame(earthFrame);
  const gone = Math.min(64, now - (earth.was || now)); earth.was = now;
  if (earth.live && !earth.drag) { const at = Date.now(); if (Math.floor(at / 60000) !== Math.floor(earth.at / 60000)) { earth.at = at; earth.said = false; } }
  if (!earth.said) { earth.said = true; earthWords(); }
  if (earth.spin && !earth.drag) {
    earthMove(earth.at + earth.spin * gone);
    earth.spin *= Math.exp(-gone / 420);
    if (Math.abs(earth.spin) < 150) earth.spin = 0;
  }
  const aim = sunOver(earth.at), { shown } = earth, before = [shown.dec, shown.lon];
  if (earth.intro) {
    /* on the way in it turns once, so you see the whole day go by */
    const t = Math.min(1, (now - (earth.intro.from ||= now)) / 2600), left = (1 - t) ** 3;
    shown.dec = aim.dec; shown.lon = aim.lon + 360 * left;
    if (t === 1) earth.intro = null;
  } else {
    const k = earth.drag === 'globe' || earth.spin ? 1 : 1 - Math.exp(-gone / 110);
    shown.dec += (aim.dec - shown.dec) * k; shown.lon += half(aim.lon - shown.lon) * k;
  }
  const cam = earth.cam, { lat, lon, s } = cam;
  if (earth.aim) earthGlide(now);
  else if (earth.slide) {
    const { radius } = earth, [x, y] = earth.slide;
    earthLook({ lat: lat + y * gone / radius / EARTH_RAD, lon: lon - x * gone / radius / Math.cos(lat * EARTH_RAD) / EARTH_RAD, s });
    earth.slide = Math.hypot(x, y) < 0.02 ? null : [x, y].map((one) => one * Math.exp(-gone / 260));
  }
  const turning = Math.abs(shown.dec - before[0]) + Math.abs(half(shown.lon - before[1])) > 0.002, seen = `${cam.lat}|${cam.lon}|${cam.s}`, moving = Boolean(earth.aim || earth.slide) || turning || seen !== earth.seen;
  if (moving) { earth.seen = seen; earthSee(); }
  const ground = groundDraw(now, moving);
  /* at rest only the dust shimmers: every third frame is enough, and kind to the battery */
  earth.count = (earth.count || 0) + 1;
  if (!moving && earth.still && (reducedMotion.matches || earth.count % (earth.lit ? 2 : 3))) return; /* a chosen flight has a light flying along it: every second frame */
  if (ground && earth.still) return; /* the streets cover it */
  earth.still = !moving;
  if (!ground) { earth.globe?.size(...earth.space, earth.centre, earth.radius, earth.sharp, earth.whole); earth.globe?.draw(earth.turn, earth.sun, now / 1000 % 1000); }
  if (moving) earthNamed();
  /* a phone that can't keep up gets a slightly softer picture, never a slower one */
  if (moving) { earth.slow = gone > 24 ? (earth.slow || 0) + 1 : Math.max(0, (earth.slow || 0) - 0.25); if (earth.slow > 6 && earth.sharp > 1) { earth.sharp = Math.max(1, earth.sharp - 0.5); earth.slow = 0; } }
};
const EARTH_FROM = Date.UTC(2000, 0, 2), EARTH_TO = Date.UTC(2099, 11, 30);
const earthMove = (at) => { earth.at = Math.max(EARTH_FROM, Math.min(EARTH_TO, at)); earth.live = false; earth.intro = null; earth.said = false; }; /* the words follow once a frame, however fast the finger is */
// Where the finger is on the page itself: a phone held sideways has the page turned back upright (html.turned).
const earthPoint = ({ clientX: x, clientY: y }) => ({ '-90': [innerHeight - y, x], 90: [y, innerWidth - x] }[document.documentElement.classList.contains('turned') ? document.documentElement.dataset.turn : ''] || [x, y]);
// The clock angle of the point under the finger, so the globe follows it exactly.
const earthUnder = (event) => {
  const [atX, atY] = earthPoint(event);
  let x = (atX - earth.centre[0]) / earth.radius, y = (earth.centre[1] - atY) / earth.radius;
  const r = Math.hypot(x, y); if (r > 0.98) { x *= 0.98 / r; y *= 0.98 / r; }
  const z = Math.sqrt(1 - x * x - y * y), { noon, east } = earthAxes(earth.shown.dec), dot = (axis) => axis[0] * x + axis[1] * y + axis[2] * z;
  return Math.atan2(dot(east), dot(noon)) / EARTH_RAD;
};
// Two fingers bring it closer, or a scroll on the computer. A quick pinch goes on by itself to the next distance that fits:
// the street, the town with your places in it, the country, the whole Earth (earthNext in 28-week.js).
const earthPinch = () => { const [one, two] = [...earth.fingers.values()]; return { apart: Math.max(20, Math.hypot(one[0] - two[0], one[1] - two[1])), at: [(one[0] + two[0]) / 2, (one[1] + two[1]) / 2] }; };
const earthWheel = (event) => { if (!earth || event.target.closest('.earthFoot, .earthSide')) return; event.preventDefault(); if (!earth.cam.s && event.deltaY >= 0) return; earthRoam(); earth.intro = null; earthZoom(earth.cam.s - Math.max(-60, Math.min(60, event.deltaY)) * (event.ctrlKey ? 0.022 : 0.008), earthPoint(event)); };
const earthDown = (event) => {
  if (event.button || event.target.closest('.earthFoot, .earthSide, .groundInfo')) return;
  if (document.activeElement?.id === 'draft') { document.activeElement.blur(); return; } /* a tap beside puts the keyboard away */
  if (['globe', 'map'].includes(earth.drag) && earth.fingers.size === 1) {
    earth.fingers.set(event.pointerId, earthPoint(event)); earth.box.setPointerCapture(event.pointerId);
    const pinch = earthPinch();
    Object.assign(earth, { drag: 'pinch', tap: null, pinch: { ...pinch, s: earth.cam.s, from: earth.cam.s, held: (earth.cam.s < 0.7 && ground && pointUnder(pinch.at, 110)) || earthGround(pinch.at), trail: [[event.timeStamp, earth.cam.s]] } });
    return;
  }
  if (earth.drag) return;
  const [x, y] = earthPoint(event), near = earth.cam.s > 0.35;
  if (event.target.closest('button') || (!near && Math.hypot(x - earth.centre[0], y - earth.centre[1]) > earth.radius * 1.12)) return;
  earth.fingers = new Map([[event.pointerId, [x, y]]]); earth.tap = { x, y, time: event.timeStamp };
  earth.box.setPointerCapture(event.pointerId);
  Object.assign(earth, { drag: near ? 'map' : 'globe', finger: event.pointerId, spin: 0, trail: [] });
  earth.intro = null; earth.aim = null; earth.slide = null;
  if (near) earth.held = earthGround([x, y]); else { Object.assign(earth.shown, sunOver(earth.at)); earth.under = earthUnder(event); }
};
const earthDrag = (event) => {
  if (!earth?.drag || !earth.fingers.has(event.pointerId)) return;
  const was = earth.fingers.get(event.pointerId), at = earthPoint(event);
  earth.fingers.set(event.pointerId, at);
  if (earth.drag === 'pinch') {
    if (earth.fingers.size < 2) return;
    const { pinch } = earth, now = earthPinch();
    if (Math.abs(Math.log2(now.apart / pinch.apart)) > 0.04) earthRoam();
    earthZoom(pinch.s + Math.log2(now.apart / pinch.apart), now.at, pinch.held);
    pinch.trail.push([event.timeStamp, pinch.s + Math.log2(now.apart / pinch.apart)]); if (pinch.trail.length > 12) pinch.trail.shift();
    pinch.now = now.at;
    return;
  }
  if (earth.tap) { if (Math.hypot(at[0] - earth.tap.x, at[1] - earth.tap.y) < 7) return; earth.tap = null; } /* a tap never moves anything */
  if (earth.drag === 'map') { earthRoam(); earthHold(earth.held, at); earth.trail.push([event.timeStamp, at[0] - was[0], at[1] - was[1]]); if (earth.trail.length > 6) earth.trail.shift(); return; }
  const under = earthUnder(event), turned = Math.max(-40, Math.min(40, half(under - earth.under))) * 240000;
  if (!turned) return;
  earth.under = under; earthMove(earth.at + turned);
  earth.trail.push([event.timeStamp, turned]); if (earth.trail.length > 6) earth.trail.shift();
};
const earthUp = (event) => {
  if (!earth?.drag || !earth.fingers.delete(event.pointerId)) return;
  if (earth.drag === 'pinch') {
    const { pinch } = earth;
    if (pinch && event.type === 'pointerup') {
      const recent = pinch.trail.filter(([time]) => event.timeStamp - time < 170), speed = recent.length > 1 ? (recent.at(-1)[1] - recent[0][1]) / Math.max(24, event.timeStamp - recent[0][0]) * 1000 : 0;
      if (Math.abs(speed) > 2.5) earthNext(speed, pinch.from, pinch.now || pinch.at);
    }
    earth.pinch = null;
    if (!earth.fingers.size) earth.drag = null;
    return;
  }
  if (earth.tap && event.type === 'pointerup' && event.timeStamp - earth.tap.time < 600) { const at = [earth.tap.x, earth.tap.y]; earth.drag = null; earth.tap = null; if (groundTap(at)) return; const found = earthAt(at); if (found) earthPick(found); return; }
  const recent = event.type === 'pointerup' && !reducedMotion.matches ? earth.trail.filter(([time]) => event.timeStamp - time < 90) : [];
  if (recent.length > 1) {
    const long = Math.max(16, event.timeStamp - recent[0][0]), sum = (axis) => recent.reduce((all, one) => all + one[axis], 0) / long;
    if (earth.drag === 'globe') earth.spin = Math.max(-60000, Math.min(60000, sum(1)));
    if (earth.drag === 'map') earth.slide = [1, 2].map((axis) => Math.max(-3, Math.min(3, sum(axis))));
  }
  earth.drag = null; earth.said = false;
};
// The mouse rests on something you can tap: the hand, and its name when it isn't written there.
const earthHover = (event) => {
  if (!earth || event.pointerType !== 'mouse') return;
  const { box } = earth, tag = box.querySelector('.earthHover'), at = earthPoint(event), free = !earth.drag && event.target.closest('.earthStage'), group = free && groundUnder(at), found = free && !group && earth.level <= 6 ? earthAt(at) : null;
  const title = group && group.side === undefined ? group.says : found && !(earth.pick && found.points.every((one) => earth.pick.points.includes(one))) ? found.title : '';
  box.classList.toggle('over', Boolean(group || found));
  tag.classList.toggle('on', Boolean(title));
  if (title) { tag.textContent = title; tag.style.transform = `translate3d(${at[0].toFixed(0)}px,${at[1].toFixed(0)}px,0) translate(-50%,-30px)`; }
};
const earthNow = () => { earthFly({ ...earth.cam, s: 0 }); Object.assign(earth, { at: Date.now(), live: true, spin: 0, intro: null, said: false }); };
const earthKey = (event) => {
  if (!earth || event.target.closest?.('.dock, .overlay, .earthFoot :is(input, [contenteditable])')) return;
  if (event.key === 'Tab') { event.preventDefault(); const stops = [...earth.box.querySelectorAll('button:enabled, .timeScroll, .noteText, .made[role]'), ...document.querySelectorAll('.dock :is(button:enabled, #draft)')].filter((one) => !one.closest('[inert]') && one.checkVisibility({ opacityProperty: true, visibilityProperty: true })); stops[(stops.indexOf(document.activeElement) + (event.shiftKey ? stops.length - 1 : 1)) % stops.length].focus(); return; }
  event.stopPropagation();
  if (event.key === 'Escape') { event.preventDefault(); if (earth.steps.length) earthReturn(); else if (earth.pick || earth.cam.s > 1) earthWhole(); else earthClose(); return; }
  if (['+', '=', '-'].includes(event.key)) { event.preventDefault(); earthStep(); earthNext(event.key === '-' ? -5 : 5, earth.cam.s, earth.centre); return; }
  const { iso, minutes } = earthClock(earth.at), days = { ArrowLeft: -1, ArrowRight: 1, PageUp: -30, PageDown: 30 }[event.key], turn = { ArrowUp: 15, ArrowDown: -15 }[event.key];
  if ((!days && !turn) || earth.pick) return;
  event.preventDefault(); earth.spin = 0;
  earthMove(days ? earthMoment(addDays(iso, days), minutes) : earth.at + turn * 60000);
};

const earthShow = (at, live, intro, trip = '', cam = null, strip = true, steps = []) => {
  const box = document.createElement('div');
  box.className = 'earth';
  box.tabIndex = -1; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Sunlight');
  box.innerHTML = `<canvas class="earthGlobe" aria-hidden="true"></canvas>
    <button class="earthClose" aria-label="Close">${ICONS.close}</button>
    <div class="earthNames" aria-hidden="true"></div>
    <div class="earthStage"></div>
    <button class="earthThings" inert><span data-earth-say="things"></span>${ICONS.chevRight}</button>
    <button class="earthNow" inert>Back to now</button><button class="earthWeek">This week</button><button class="earthFar" inert>Whole Earth</button>
    <button class="earthBack" inert aria-label="Back to where you were">${ICONS.chevRight}<span></span></button><button class="earthAll">Places</button>
    <div class="earthSide"></div>
    <div class="earthFoot"><div class="tripHead"><h2></h2><span class="weekStep" hidden><button data-week="-7" aria-label="The week before">${ICONS.chevRight}</button><button data-week="7" aria-label="The week after">${ICONS.chevRight}</button></span><button class="tripClose" aria-label="Close this trip">${ICONS.close}</button></div>
      <div class="placeTimes" role="group" aria-label="When you were here"></div><div class="earthRoll"><div class="tripList"></div>
        <div class="earthSun"><div class="earthSays num"><h2 data-earth-say="date"></h2><p class="earthLong" data-earth-say="long"></p><span data-earth-say="time"></span><span data-earth-say="than"></span><span data-earth-say="span"></span></div>
          <div class="earthDays"></div></div>
        <div class="earthPlaces"></div></div></div>
    <span class="earthHover" aria-hidden="true"></span>`;
  document.body.appendChild(box);
  earth = { box, at, live, shown: sunOver(at), intro: intro && !reducedMotion.matches ? {} : null, sharp: Math.min(2, devicePixelRatio || 1), cam: { lat: EARTH_PLACE.lat, lon: EARTH_PLACE.lon, s: 0 }, fingers: new Map(), steps: [], back: document.activeElement };
  document.documentElement.classList.add('onMap'); document.getElementById('app').inert = !doorsOn(); /* the box stays with you, as in Mind (Marcus, 28 Dec) */
  earthSides(); syncDock(); brainHint();
  body3d?.pause?.(true); /* the figure under it rests, so the Earth has the graphics to itself */
  barTint();
  /* a piece a frame, all before the dark lifts: the words, the days, the globe */
  const mine = earth;
  groundOpen(); earthTrips(); groundPoints(); earthWords(); earthSize();
  nextFrames(2, () => { if (earth === mine) earthGlobe(); });
  const wanted = earthFind(trip);
  if (wanted) earthPick(wanted, true);
  earth.steps = steps; earthWay();
  if (cam || trip) { const { aim } = earth; earth.aim = null; if (cam || aim) earthLook(cam || aim.to); } /* there from the first frame */
  tripsRead();
  box.addEventListener('pointerdown', earthDown); box.addEventListener('pointermove', earthDrag); box.addEventListener('pointermove', earthHover);
  box.addEventListener('pointerup', earthUp); box.addEventListener('pointercancel', earthUp);
  box.querySelector('.earthClose').addEventListener('click', () => earthClose());
  box.addEventListener('wheel', earthWheel, { passive: false });
  box.addEventListener('click', (event) => { const go = event.target.closest('[data-go]'), pick = go && earth.goes[go.dataset.go].pick(); if (pick) { clearTimeout(goSoon); earthPick(pick); } });
  box.querySelector('.earthFoot').addEventListener('click', (event) => { if (weekTap(event.target)) return; const day = event.target.closest('[data-trip-day]'); if (day) { timeVisit(day.dataset.tripDay, brainNotes().find((one) => one.id === day.dataset.note)); } else if (event.target.closest('.tripClose')) earthPick(null); });
  box.querySelector('.earthNow').addEventListener('click', earthNow);
  box.querySelector('.earthFar').addEventListener('click', earthWhole);
  box.querySelector('.earthBack').addEventListener('click', earthReturn);
  box.querySelector('.earthAll').addEventListener('click', () => box.querySelector('.earthRoll').scrollTo({ top: box.querySelector('.earthPlaces').offsetTop - box.querySelector('.earthRoll').offsetTop, behavior: reducedMotion.matches ? 'auto' : 'smooth' }));
  box.querySelector('.earthWeek').addEventListener('click', () => earthPick(weekPick(weekId(todayIso()))));
  box.querySelector('.earthThings').addEventListener('click', () => earthClose(earth?.day));
  earth.watch = new ResizeObserver(() => { if (earth && (box.clientWidth !== earth.space[0] || box.clientHeight !== earth.space[1])) earthSize(); });
  earth.watch.observe(box); addEventListener('keydown', earthKey, true);
  box.focus({ preventScroll: true });
  earth.frame = requestAnimationFrame(earthFrame);
  if (strip) view.time = earthClock(at).iso; /* the one timeline, open from the first frame */
  timeSync();
  const then = earthThen; earthThen = null; then?.();
};
// The drawing can arrive after the page (the first time, on slow internet): its place is already there.
const earthColours = () => ({ day: themeRgb('--onRoom'), dusk: themeRgb('--clay'), night: themeRgb('--exodiaBlue'), home: themeRgb('--clay'), room: themeRgb('--room') });
const earthGlobe = () => {
  if (!earth || earth.globe || !earthDraws) return;
  try {
    earth.globe = earthDraws.makeEarth(earth.box.querySelector('.earthGlobe'), { points: earthDots, colours: earthColours() });
  } catch { earth.globe = null; } /* no graphics: the day and the timeline still work */
  if (earth.intro) earth.intro.from = 0;
  earthSize(); earthLit();
  earth.box.classList.toggle('drawn', Boolean(earth.globe));
};
const earthLoad = () => (earthDraws ? Promise.resolve() : import('/earth3d.js').then(async (made) => { earthDots = await made.makeDots(EARTH_PLACE); earthDraws = made; earthGlobe(); }).catch(() => {}));
// iso: a day to open on, at this time of the day; moment: exactly then (when a note was written); nothing: now.
const earthOpen = (iso = null, moment = 0, trip = '') => {
  if (!earthOn() || earth || veilBusy) return;
  earthLoad();
  document.activeElement?.blur?.();
  const today = earthClock(Date.now()), other = iso && iso !== today.iso;
  throughDark('in', () => earthShow(moment || (other ? earthMoment(iso, today.minutes) : Date.now()), !moment && !other, !trip, trip));
};
const earthGone = () => {
  cancelAnimationFrame(earth.frame); clearTimeout(earth.soon);
  earth.watch.disconnect(); removeEventListener('keydown', earthKey, true);
  const { box, back } = earth;
  groundGone();
  box.querySelector('.earthGlobe').getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext();
  box.remove(); earth = null; noteLetGo(); pageLeft = Date.now();
  document.documentElement.classList.remove('onMap'); document.getElementById('app').inert = false;
  barTint(); body3d?.pause?.(false); syncDock(); brainHint(); timeSync();
  if (back?.isConnected && back.id !== 'draft') back.focus?.({ preventScroll: true });
};
// Closed while the smoke is still lifting: it closes as soon as that is done, the tap is never lost.
const earthClose = (day = null) => {
  if (!earth || earth.leaving) return;
  if (veilBusy) { clearTimeout(earth.soon); earth.soon = setTimeout(() => earthClose(day), 40); return; }
  earth.leaving = true;
  throughDark('out', () => { earthGone(); if (day) dayGo(day); });
};
// An update reloads Exodia out of sight: the Earth comes back on the same moment.
const earthKept = () => (earth ? { at: earth.at, live: earth.live, strip: Boolean(time), trip: earthPickId(earth.pick), cam: earth.cam.s > 0.05 ? { ...(earth.aim?.to || earth.cam) } : null, steps: earth.steps.map(({ pick, ...step }) => ({ ...step, id: step.id || earthPickId(pick) })) } : null);
const earthBack = (kept) => { if (!kept || !earthOn() || earth) return; earthLoad(); earthShow(kept.live ? Date.now() : kept.at, kept.live, false, kept.trip, kept.cam, kept.strip !== false, kept.steps); };
// "/sun", "/sun 1 june", "/sun tomorrow". A day without a year is this year's, also when it is still to come.
const earthSaid = (text) => {
  const rest = text.replace(/^\/(?:sun|earth)\s*/i, '').trim(), now = earthClock(Date.now()).iso;
  if (!rest) return null;
  if (/^(tomorrow|imorgon|i morgon)$/i.test(rest)) return addDays(now, 1);
  const named = /^\d{4}-\d{2}-\d{2}$/.test(rest) ? (Number.isNaN(Date.parse(rest)) ? null : rest) : monthDate(/^\p{L}+$/u.test(rest) ? `15 ${rest}` : rest);
  return named ? (/\b\d{4}\b/.test(rest) ? named : `${now.slice(0, 4)}${named.slice(4)}`) : guessDate(rest, null);
};
document.addEventListener('click', (event) => {
  const spot = event.target.closest?.('[data-earth]');
  if (!spot) return;
  event.preventDefault(); event.stopImmediatePropagation();
  earthOpen(spot.dataset.earth || null, Number(spot.dataset.moment) || 0, spot.dataset.trip || '');
}, true);

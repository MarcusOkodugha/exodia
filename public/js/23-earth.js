// The Earth: how much sun you get, any day of any year. Your place turns with the globe through the day, the sun stays on
// the right, and the globe leans towards it in summer and away in winter. Turn the Earth to move through the day; drag the
// year under it to move through the dates. earth3d.js draws it; this file knows the sun, the clock and the taps.
//
// Your flights and places are on it (25-travels.js): tap a line or a dot for all about it, two fingers to come closer.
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
const daysIn = (year) => Math.round((Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / EARTH_DAY);
const dayOfYear = (iso) => Math.round((Date.parse(iso) - Date.UTC(Number(iso.slice(0, 4)), 0, 1)) / EARTH_DAY);
const isoOfDay = (year, day) => new Date(Date.UTC(year, 0, 1 + day)).toISOString().slice(0, 10);
const themeRgb = (name) => { const hex = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255); };
// open: the element, the moment you look at (at), whether it follows the clock (live), and what the globe shows right now.
let earth = null;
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
    earthLit();
    const things = dayWords(iso), open = box.querySelector('.earthThings');
    say('things', things); open.classList.toggle('on', Boolean(things)); open.inert = !things;
    const chart = box.querySelector('.earthYear');
    chart.setAttribute('aria-valuenow', dayOfYear(iso) + 1);
    chart.setAttribute('aria-valuemax', daysIn(Number(year)));
    chart.setAttribute('aria-valuetext', `${iso}, ${hoursMinutes(sun.minutes)} of daylight`);
  }
  box.querySelector('.earthNow').classList.toggle('on', !earth.live);
  box.querySelector('.earthNow').inert = earth.live;
  if (year !== earth.year) { earth.year = year; earthYear(); }
  earthMark();
};
// The line on the year and the dot on it. Moved by the graphics alone, so it glides under the finger. The day's middle is
// when the sun is highest, which keeps the year one even shape, summer time or not.
const earthMark = () => {
  const { box, chart, at, day } = earth;
  if (!chart) return;
  const sun = sunDay(day), long = (sun.down - sun.up) / EARTH_DAY, clock = (at - (sun.up + sun.down) / 2) / EARTH_DAY + 0.5;
  const x = earth.drag === 'year' && earth.fingerX !== undefined ? earth.fingerX : (dayOfYear(day) + 0.5) / daysIn(Number(earth.year)) * chart.wide;
  box.querySelector('.earthLine').style.transform = `translate3d(${x.toFixed(2)}px,0,0) scaleY(${long.toFixed(4)})`;
  box.querySelector('.earthDot').style.transform = `translate3d(${x.toFixed(2)}px,${(Math.max(0, Math.min(1, clock)) * chart.tall).toFixed(2)}px,0)`;
};
// The year as light: taller is a longer day. Under it, in clay the days you trained, in white the days you wrote, in blue the days you were away.
const earthYear = () => {
  const canvas = earth.box.querySelector('.earthYear canvas'), wide = canvas.clientWidth, whole = canvas.clientHeight, tall = whole - 16, sharp = Math.min(3, devicePixelRatio || 1);
  if (!wide) return;
  earth.chart = { wide, tall };
  if (earth.yearSoon) return; /* just opened: drawn a frame later, still in the dark */
  const drawn = `${earth.year}|${wide}|${whole}`;
  if (earth.drawn === drawn) return;
  earth.drawn = drawn;
  canvas.width = Math.round(wide * sharp); canvas.height = Math.round(whole * sharp);
  const ink = canvas.getContext('2d'), year = Number(earth.year), length = daysIn(year), look = getComputedStyle(document.documentElement), [clay, white, blue] = ['--clay', '--onRoom', '--exodiaBlue'].map((name) => look.getPropertyValue(name).trim());
  ink.scale(sharp, sharp);
  const half = Array.from({ length }, (_, day) => sunDay(isoOfDay(year, day)).minutes / 2880 * tall), at = (day) => (day + 0.5) / length * wide;
  const edge = (side, first) => half.forEach((_, index) => { const day = side < 0 ? index : length - 1 - index; ink[first && !index ? 'moveTo' : 'lineTo'](day === 0 ? 0 : day === length - 1 ? wide : at(day), tall / 2 + side * half[day]); });
  const glow = ink.createLinearGradient(0, 0, 0, tall);
  glow.addColorStop(0, clay); glow.addColorStop(0.5, white); glow.addColorStop(1, clay);
  ink.beginPath(); edge(-1, true); edge(1); ink.closePath(); ink.globalAlpha = 0.2; ink.fillStyle = glow; ink.fill();
  ink.globalAlpha = 0.9; ink.strokeStyle = clay; ink.lineWidth = 1.25; ink.lineJoin = 'round';
  for (const side of [-1, 1]) { ink.beginPath(); edge(side, true); ink.stroke(); }
  const wide1 = Math.max(1, wide / length);
  ink.globalAlpha = 0.95;
  for (let day = 0; day < length; day++) {
    const { trained, notes } = dayHas(isoOfDay(year, day));
    if (trained) { ink.fillStyle = clay; ink.fillRect(at(day) - wide1 / 2, tall + 6, wide1, 4); }
    if (tripsOn(isoOfDay(year, day)).length) { ink.fillStyle = blue; ink.fillRect(at(day) - wide1, tall + 1, wide1 * 2, 3); }
    else if (notes) { ink.fillStyle = white; ink.beginPath(); ink.arc(at(day), tall + 14, 1.5, 0, 7); ink.fill(); }
  }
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
  doorsOver();
  const { box } = earth, stage = box.querySelector('.earthStage'), { offsetLeft: left, offsetTop: top, offsetWidth: wide, offsetHeight: tall } = stage;
  earth.stage = [left + wide / 2, top + tall / 2];
  earth.whole = Math.max(40, Math.min(wide * 0.46, tall * 0.475, 330));
  earth.space = [box.clientWidth, box.clientHeight];
  box.style.setProperty('--trip', `${box.clientHeight - top - tall}px`);
  earthNear();
  earthYear();
  earth.still = false;
};
// How close you are: 1 is the whole globe, and x and y how far its middle has moved from the stage's.
const EARTH_CLOSE = 5;
const earthNear = () => {
  const { zoom, x, y } = earth.near;
  earth.radius = earth.whole * zoom; earth.centre = [earth.stage[0] + x, earth.stage[1] + y];
  earth.globe?.size(...earth.space, earth.centre, earth.radius, earth.sharp, zoom);
};
const earthZoom = (zoom, at) => { /* the point under the fingers stays under them */
  const { near } = earth, next = Math.max(1, Math.min(EARTH_CLOSE, zoom)), k = next / near.zoom, room = earth.whole * (next - 1) * 1.05, keep = (value) => Math.max(-room, Math.min(room, value));
  Object.assign(near, { zoom: next, x: keep(at[0] - earth.stage[0] - (at[0] - earth.stage[0] - near.x) * k), y: keep(at[1] - earth.stage[1] - (at[1] - earth.stage[1] - near.y) * k) });
  earth.aim = null; earth.still = false; earthNear();
};
// A place as a point on the ball, and that point on the screen: where, and whether it faces you.
const earthBall = ({ lat, lon }) => { const c = Math.cos(lat * EARTH_RAD); return [c * Math.cos(lon * EARTH_RAD), c * Math.sin(lon * EARTH_RAD), Math.sin(lat * EARTH_RAD)]; };
const earthTurned = (point, turn) => [0, 1, 2].map((axis) => turn[axis] * point[0] + turn[3 + axis] * point[1] + turn[6 + axis] * point[2]);
const earthPut = (point, turn) => { const v = earthTurned(point, turn); return { x: earth.centre[0] + v[0] * earth.radius, y: earth.centre[1] - v[1] * earth.radius, front: v[2] > 0 || Math.hypot(v[0], v[1]) > 1 }; };

// ----- Your travels on the globe (25-travels.js) -----
const sameWay = (leg, other) => (samePlace(leg.a, other.a) && samePlace(leg.b, other.b)) || (samePlace(leg.a, other.b) && samePlace(leg.b, other.a));
// One line a way and one dot a place, however often you went. Lit: what you chose, or the trips of the day you look at.
const earthTrips = () => {
  const { list, about } = allTrips(), ways = [], places = [];
  for (const trip of [...list, ...about]) {
    for (const leg of trip.legs) { let way = ways.find((one) => sameWay(one, leg)); if (!way) ways.push(way = { a: leg.a, b: leg.b, trips: [] }); if (!way.trips.includes(trip)) way.trips.push(trip); }
    for (const stop of trip.stops) { let place = places.find((one) => samePlace(one, stop)); if (!place) places.push(place = { ...stop, trips: [] }); if (!place.trips.includes(trip)) place.trips.push(trip); }
  }
  Object.assign(earth, { ways, places, lit: null });
  earthLit();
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
// What is under a tap: a place first, else the line nearest to it.
const earthAt = ([x, y]) => {
  const turn = earthTurn(earth.shown), nearest = (list, reach, points) => {
    let best = null, least = reach;
    for (const one of list) for (const point of points(one)) { const { x: atX, y: atY, front } = earthPut(point, turn), apart = Math.hypot(atX - x, atY - y); if (front && apart < least) { least = apart; best = one; } }
    return best;
  };
  /* your own town holds the flights from it and the days you wrote there */
  const { homes, list } = allTrips(), here = [...list.filter((trip) => trip.legs.some((leg) => isHome(leg.a) || isHome(leg.b))), ...homes];
  const place = nearest(homes.length ? [...earth.places, { ...EARTH_PLACE, land: 'Sweden', trips: here }] : earth.places, 24, (one) => [earthBall(one)]);
  if (place) place.trips = [...place.trips].sort((one, two) => Boolean(two.legs.length) - Boolean(one.legs.length)); /* flights first */
  if (place) return { title: `${place.name}${place.land && place.land !== place.name ? `, ${place.land}` : ''}`, trips: place.trips, points: [place] };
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
    ${[...written].filter((note) => note !== trip.note || /\p{Ll}{3}/u.test(note.text)).slice(0, 8).map((note) => `<p class="tripNote">${madeWords(note)}</p>${madePanel(note)}`).join('')}
    ${trained.length ? `<p class="tripSaid">${esc(trained.join(', '))}</p>` : ''}
    ${far && alone ? `<p class="tripSaid num">${hoursMinutes(there)} of sun in ${esc(far.name)}${gap ? `, ${gap >= 60 ? hoursMinutes(gap) : `${gap} min`} ${apart > 0 ? 'more' : 'less'} than in ${EARTH_PLACE.name}` : ''}</p>` : ''}</section>`;
};
// Chosen: the globe turns to it on its day, in the morning light there, and comes closer; the words give way to the trip's.
const earthPick = (pick) => {
  if (!pick) weekShow(null);
  const { box } = earth, panel = box.querySelector('.earthTrip'), year = box.querySelector('.earthYear');
  if (!pick) {
    if (!earth.pick) return;
    earth.pick = null; earth.aim = { zoom: 1, x: 0, y: 0 };
    box.classList.remove('picked'); panel.inert = true; year.inert = false;
    earth.said = false; earth.day = ''; earthLit();
    return;
  }
  earth.pick = pick;
  const { from } = pick.trips[0], balls = pick.points.map(earthBall), sum = [0, 1, 2].map((axis) => balls.reduce((all, one) => all + one[axis], 0)), long = Math.hypot(...sum), mid = long < 1e-3 ? balls.at(-1) : sum.map((one) => one / long);
  const lon = Math.atan2(mid[1], mid[0]) / EARTH_RAD;
  earth.spin = 0;
  if (!pick.week) earthMove(Math.max(earthMoment(from, 1), Math.min(earthMoment(from, 1438), Date.parse(from) + (8 - lon / 15) * 3600000)));
  const seen = earthTurned(mid, earthTurn(sunOver(earth.at))), wide = Math.max(0.05, ...balls.map((one) => Math.hypot(...one.map((each, axis) => each - mid[axis]))));
  const zoom = Math.max(1, Math.min(pick.points.length > 1 ? 3.6 : 2.4, 0.62 / wide)), close = Math.min(1, (zoom - 1) / 0.8);
  earth.aim = { zoom, x: -seen[0] * earth.whole * zoom * close, y: seen[1] * earth.whole * zoom * close };
  panel.querySelector('h2').textContent = pick.title;
  earthTold();
  panel.querySelector('.tripList').scrollTop = 0;
  earth.names = pick.week ? [] : [...new Map(pick.points.map((point) => [point.name, point])).values()].slice(0, 8).map((point) => { const name = document.createElement('span'); name.textContent = point.name; return { name, ball: earthBall(point) }; });
  box.querySelector('.earthNames').replaceChildren(...earth.names.map((one) => one.name));
  panel.inert = false; year.inert = true; box.classList.add('picked');
  box.classList.toggle('soft', !pick.trips.some((trip) => trip.legs.length));
  earthLit();
  weekShow(pick);
};
// The words of what you chose, drawn again when a word in them changed.
const earthTold = () => {
  const { pick, box } = earth, list = box.querySelector('.tripList');
  if (pick) list.innerHTML = pick.week ? weekWords(pick.week) : pick.trips.slice(0, 30).map((trip) => tripAbout(trip, pick.trips.length === 1)).join('');
  const next = box.querySelector('[data-week="7"]');
  box.querySelector('.weekStep').hidden = !pick?.week; next.disabled = pick?.week?.from >= weekStart(todayIso());
};
// The names of the chosen places, beside their dots; the one to the left writes to the left, so two near ones don't meet.
const earthNamed = () => {
  if (!earth.pick || !earth.names) return;
  const turn = earthTurn(earth.shown), put = earth.names.map((one) => ({ ...one, ...earthPut(one.ball, turn) })), middle = put.reduce((all, one) => all + one.x, 0) / put.length;
  for (const { name, x, y, front } of put) { name.style.opacity = front ? 1 : 0; name.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(${put.length > 1 && x < middle ? 'calc(-100% - 12px)' : '12px'},-50%)`; }
};
const earthFrame = (now) => {
  if (!earth) return;
  earth.frame = requestAnimationFrame(earthFrame);
  if (week?.over) return; /* the streets lie over it */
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
  const nearing = Boolean(earth.aim);
  if (nearing) {
    const { near, aim: to } = earth, k = reducedMotion.matches ? 1 : 1 - Math.exp(-gone / 170);
    near.zoom += (to.zoom - near.zoom) * k; near.x += (to.x - near.x) * k; near.y += (to.y - near.y) * k;
    if (Math.abs(to.zoom - near.zoom) < 0.002 && Math.hypot(to.x - near.x, to.y - near.y) < 0.3) { Object.assign(near, to); earth.aim = null; }
    earthNear();
  }
  const moving = nearing || Math.abs(shown.dec - before[0]) + Math.abs(half(shown.lon - before[1])) > 0.002;
  /* at rest only the dust shimmers: every third frame is enough, and kind to the battery */
  earth.count = (earth.count || 0) + 1;
  if (!moving && earth.still && (reducedMotion.matches || earth.count % (earth.lit ? 2 : 3))) return; /* a chosen flight has a light flying along it: every second frame */
  earth.still = !moving;
  earth.globe?.draw(earthTurn(shown), EARTH_SUN, now / 1000 % 1000);
  if (moving) earthNamed();
  /* a phone that can't keep up gets a slightly softer picture, never a slower one */
  if (moving) { earth.slow = gone > 24 ? (earth.slow || 0) + 1 : Math.max(0, (earth.slow || 0) - 0.25); if (earth.slow > 6 && earth.sharp > 1) { earth.sharp = Math.max(1, earth.sharp - 0.5); earth.slow = 0; earthNear(); } }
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
const earthToDay = (event) => {
  const { offsetLeft: left, offsetWidth: width } = earth.box.querySelector('.earthYear'), year = Number(earth.year), length = daysIn(year);
  const x = Math.max(0, Math.min(width, earthPoint(event)[0] - left)), day = Math.min(length - 1, Math.floor(x / width * length));
  earth.fingerX = x; earth.said = false;
  const iso = isoOfDay(year, day);
  if (iso !== earthClock(earth.at).iso) earthMove(earthMoment(iso, earthClock(earth.at).minutes));
};
// Two fingers bring the globe closer, or a scroll on the computer.
const earthPinch = () => { const [one, two] = [...earth.fingers.values()]; return { apart: Math.max(20, Math.hypot(one[0] - two[0], one[1] - two[1])), at: [(one[0] + two[0]) / 2, (one[1] + two[1]) / 2] }; };
const earthWheel = (event) => { if (!earth || event.target.closest('.earthTrip, .earthYear')) return; event.preventDefault(); earthZoom(earth.near.zoom * Math.exp(-Math.max(-60, Math.min(60, event.deltaY)) * (event.ctrlKey ? 0.012 : 0.004)), earthPoint(event)); };
const earthDown = (event) => {
  if (event.button || event.target.closest('.earthTrip')) return;
  if (earth.drag === 'globe' && earth.fingers.size === 1) { earth.fingers.set(event.pointerId, earthPoint(event)); earth.box.setPointerCapture(event.pointerId); earth.drag = 'pinch'; earth.tap = null; earth.pinch = earthPinch(); return; }
  if (earth.drag) return;
  const chart = event.target.closest('.earthYear'), [x, y] = earthPoint(event);
  if (!chart && (event.target.closest('button') || Math.hypot(x - earth.centre[0], y - earth.centre[1]) > earth.radius * 1.12)) return;
  earth.fingers = new Map([[event.pointerId, [x, y]]]); earth.tap = chart ? null : { x, y, time: event.timeStamp };
  earth.box.setPointerCapture(event.pointerId);
  Object.assign(earth, { drag: chart ? 'year' : 'globe', finger: event.pointerId, spin: 0, trail: [] });
  if (chart) earthToDay(event); else { earth.intro = null; Object.assign(earth.shown, sunOver(earth.at)); earth.under = earthUnder(event); }
};
const earthDrag = (event) => {
  if (!earth?.drag || !earth.fingers.has(event.pointerId)) return;
  earth.fingers.set(event.pointerId, earthPoint(event));
  if (earth.drag === 'pinch') {
    if (earth.fingers.size < 2) return;
    const was = earth.pinch, now = earth.pinch = earthPinch();
    earth.near.x += now.at[0] - was.at[0]; earth.near.y += now.at[1] - was.at[1];
    earthZoom(earth.near.zoom * now.apart / was.apart, now.at);
    return;
  }
  if (earth.tap) { const [x, y] = earthPoint(event); if (Math.hypot(x - earth.tap.x, y - earth.tap.y) < 7) return; earth.tap = null; } /* a tap never turns the globe */
  if (earth.drag === 'year') { earthToDay(event); return; }
  const under = earthUnder(event), turned = Math.max(-40, Math.min(40, half(under - earth.under))) * 240000;
  if (!turned) return;
  earth.under = under; earthMove(earth.at + turned);
  earth.trail.push([event.timeStamp, turned]); if (earth.trail.length > 6) earth.trail.shift();
};
const earthUp = (event) => {
  if (!earth?.drag || !earth.fingers.delete(event.pointerId)) return;
  if (earth.drag === 'pinch') { if (!earth.fingers.size) earth.drag = null; return; }
  if (earth.tap && event.type === 'pointerup' && event.timeStamp - earth.tap.time < 600) { const found = earthAt([earth.tap.x, earth.tap.y]); earth.drag = null; earth.tap = null; if (found) earthPick(found); return; }
  if (earth.drag === 'globe' && event.type === 'pointerup' && !reducedMotion.matches) {
    const recent = earth.trail.filter(([time]) => event.timeStamp - time < 90);
    if (recent.length > 1) earth.spin = Math.max(-60000, Math.min(60000, recent.reduce((sum, [, turned]) => sum + turned, 0) / Math.max(16, event.timeStamp - recent[0][0])));
  }
  earth.drag = null; earth.said = false;
};
const earthNow = () => { earth.aim = { zoom: 1, x: 0, y: 0 }; Object.assign(earth, { at: Date.now(), live: true, spin: 0, intro: null, said: false }); };
const earthKey = (event) => {
  if (!earth || event.target.matches?.('.earthTrip input')) return;
  if (event.key === 'Tab') { event.preventDefault(); const stops = [...earth.box.querySelectorAll(earth.pick ? '.earthClose, .tripClose, .weekStep:not([hidden]) button:enabled, .tripWhen, .weekGo, .made, .door' : '.earthClose, .earthNow.on, .earthNow:not(.on) + .earthWeek, .earthYear, .earthThings.on, .door')]; stops[(stops.indexOf(document.activeElement) + (event.shiftKey ? stops.length - 1 : 1)) % stops.length].focus(); return; }
  event.stopPropagation();
  if (event.key === 'Escape') { event.preventDefault(); if (earth.pick) earthPick(null); else earthClose(); return; }
  const { iso, minutes } = earthClock(earth.at), days = { ArrowLeft: -1, ArrowRight: 1, PageUp: -30, PageDown: 30 }[event.key], turn = { ArrowUp: 15, ArrowDown: -15 }[event.key];
  if ((!days && !turn) || earth.pick) return;
  event.preventDefault(); earth.spin = 0;
  earthMove(days ? earthMoment(addDays(iso, days), minutes) : earth.at + turn * 60000);
};

const earthShow = (at, live, intro, trip = '') => {
  const box = document.createElement('div');
  box.className = 'earth';
  box.tabIndex = -1; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Sunlight');
  box.innerHTML = `<canvas class="earthGlobe" aria-hidden="true"></canvas>
    <button class="earthClose" aria-label="Close">${ICONS.close}</button>
    <div class="earthNames" aria-hidden="true"></div>
    <div class="earthStage"></div>
    <div class="earthSays num"><h2 data-earth-say="date"></h2><span data-earth-say="time"></span><p class="earthLong" data-earth-say="long"></p><span data-earth-say="than"></span><span data-earth-say="span"></span></div>
    <div class="earthYear" role="slider" tabindex="0" aria-label="Day of the year" aria-valuemin="1"><canvas></canvas><i class="earthLine"></i><i class="earthDot"></i><p aria-hidden="true">${[...'JFMAMJJASOND'].map((letter) => `<span>${letter}</span>`).join('')}</p></div>
    <button class="earthThings" inert><span data-earth-say="things"></span>${ICONS.chevRight}</button>
    <button class="earthNow" inert>Back to now</button><button class="earthWeek">This week</button>
    ${doorsHtml('earth')}
    <div class="earthTrip" inert><div class="tripHead"><h2></h2><span class="weekStep" hidden><button data-week="-7" aria-label="The week before">${ICONS.chevRight}</button><button data-week="7" aria-label="The week after">${ICONS.chevRight}</button></span><button class="tripClose" aria-label="Close this trip">${ICONS.close}</button></div><div class="tripList"></div></div>`;
  document.body.appendChild(box);
  earth = { box, at, live, shown: sunOver(at), intro: intro && !reducedMotion.matches ? {} : null, sharp: Math.min(2, devicePixelRatio || 1), yearSoon: true, near: { zoom: 1, x: 0, y: 0 }, fingers: new Map(), back: document.activeElement };
  document.getElementById('app').inert = true;
  body3d?.pause?.(true); /* the figure under it rests, so the Earth has the graphics to itself */
  barTint(true);
  /* a piece a frame, all before the dark lifts: the words, the year, the globe */
  const mine = earth;
  earthTrips(); earthWords(); earthSize();
  nextFrames(1, () => { if (earth !== mine) return; earth.yearSoon = false; earthYear(); earthMark(); nextFrames(1, () => { if (earth === mine) earthGlobe(); }); });
  const wanted = trip && [...allTrips().list, ...allTrips().homes, ...allTrips().about].find((one) => one.id === trip);
  if (WEEK_ID.test(trip)) earthPick(weekPick(trip)); else if (wanted) earthPick(earthOf(wanted));
  tripsRead();
  box.addEventListener('pointerdown', earthDown); box.addEventListener('pointermove', earthDrag);
  box.addEventListener('pointerup', earthUp); box.addEventListener('pointercancel', earthUp);
  box.querySelector('.earthClose').addEventListener('click', () => earthClose());
  box.addEventListener('wheel', earthWheel, { passive: false });
  box.querySelector('.earthTrip').addEventListener('click', (event) => { if (weekTap(event.target)) return; const day = event.target.closest('[data-trip-day]'); if (day) earthClose(day.dataset.tripDay); else if (event.target.closest('.tripClose')) earthPick(null); });
  box.querySelector('.earthNow').addEventListener('click', earthNow);
  box.querySelector('.earthWeek').addEventListener('click', () => earthPick(weekPick(weekId(todayIso()))));
  box.querySelector('.earthThings').addEventListener('click', () => earthClose(earth?.day));
  earth.watch = new ResizeObserver(() => { if (earth && (box.clientWidth !== earth.space[0] || box.clientHeight !== earth.space[1])) earthSize(); });
  earth.watch.observe(box); addEventListener('keydown', earthKey, true);
  box.focus({ preventScroll: true });
  earth.frame = requestAnimationFrame(earthFrame);
};
// The drawing can arrive after the page (the first time, on slow internet): its place is already there.
const earthGlobe = () => {
  if (!earth || earth.globe || !earthDraws) return;
  try {
    earth.globe = earthDraws.makeEarth(earth.box.querySelector('.earthGlobe'), { points: earthDots, colours: { day: themeRgb('--onRoom'), dusk: themeRgb('--clay'), night: themeRgb('--exodiaBlue'), home: themeRgb('--clay'), room: themeRgb('--room') } });
  } catch { earth.globe = null; } /* no graphics: the day and the year still work */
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
  weekShow(null);
  box.querySelector('.earthGlobe').getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext();
  box.remove(); earth = null;
  document.getElementById('app').inert = false;
  barTint(Boolean(view.brain)); body3d?.pause?.(false); syncDock();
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
const earthKept = () => (earth ? { at: earth.at, live: earth.live, trip: earth.pick?.trips[0].id || '' } : null);
const earthBack = (kept) => { if (!kept || !earthOn() || earth) return; earthLoad(); earthShow(kept.live ? Date.now() : kept.at, kept.live, false, kept.trip); };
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

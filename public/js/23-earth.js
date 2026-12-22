// The Earth: how much sun you get, any day of any year. Your place turns with the globe through the day, the sun stays on
// the right, and the globe leans towards it in summer and away in winter. Turn the Earth to move through the day; drag the
// year under it to move through the dates. earth3d.js draws it; this file knows the sun, the clock and the taps.
//
// Hidden until asked for: Edit on a day, the date over your notes, or /sun in the box ("/sun 1 june").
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
  if (sunDays.has(iso)) return sunDays.get(iso);
  const [y, m, d] = iso.split('-').map(Number), noonAt = (near) => Date.UTC(y, m - 1, d, 12) - (place.lon * 4 + sunAt(near).eot) * 60000;
  const half = (near) => { const { dec } = sunAt(near), c = (Math.sin(-0.833 * EARTH_RAD) - Math.sin(place.lat * EARTH_RAD) * Math.sin(dec * EARTH_RAD)) / (Math.cos(place.lat * EARTH_RAD) * Math.cos(dec * EARTH_RAD)); return Math.acos(Math.max(-1, Math.min(1, c))) / EARTH_RAD * 240000; };
  const noon = noonAt(Date.UTC(y, m - 1, d, 11));
  let up = noon - half(noon), down = noon + half(noon);
  for (let i = 0; i < 2; i++) { up = noonAt(up) - half(up); down = noonAt(down) + half(down); }
  const day = { up, down, minutes: Math.round((down - up) / 60000) };
  if (sunDays.size > 3000) sunDays.clear();
  sunDays.set(iso, day);
  return day;
};

// ----- The page -----
const SUN_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/></svg>';
const EARTH_DATE = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' });
const hoursMinutes = (minutes) => `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
const earthTime = (minutes) => { const all = Math.floor(minutes + 1e-6) % 1440; return `${pad(Math.floor(all / 60))}:${pad(all % 60)}`; };
const daysIn = (year) => Math.round((Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / EARTH_DAY);
const dayOfYear = (iso) => Math.round((Date.parse(iso) - Date.UTC(Number(iso.slice(0, 4)), 0, 1)) / EARTH_DAY);
const isoOfDay = (year, day) => new Date(Date.UTC(year, 0, 1 + day)).toISOString().slice(0, 10);
const themeRgb = (name) => { const hex = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255); };
// open: the element, the moment you look at (at), whether it follows the clock (live), and what the globe shows right now.
let earth = null;
let earthDraws = null; /* earth3d.js, once asked for */

const earthWords = () => {
  const { at, box } = earth, { iso, minutes } = earthClock(at), sun = sunDay(iso), today = earthClock(Date.now()).iso;
  const say = (name, text) => { const spot = box.querySelector(`[data-earth-say="${name}"]`); if (spot.textContent !== text) spot.textContent = text; };
  const height = sunHeight(at), apart = sun.minutes - sunDay(iso === today ? addDays(iso, 1) : today).minutes;
  const year = iso.slice(0, 4), gap = Math.abs(apart), size = gap >= 60 ? hoursMinutes(gap) : `${gap} min`;
  say('date', `${EARTH_DATE.format(new Date(`${iso}T00:00Z`)).replace(',', '')}${year === today.slice(0, 4) ? '' : ` ${year}`}`);
  say('time', `${EARTH_PLACE.name} ${earthTime(minutes)} · ${height > -0.833 ? 'sun is up' : height > -6 ? 'twilight' : 'dark'}`);
  say('long', `${hoursMinutes(sun.minutes)} of sun`);
  say('span', `${earthTime(Math.round(earthClock(sun.up).minutes))} to ${earthTime(Math.round(earthClock(sun.down).minutes))}`);
  say('than', iso === today ? (gap ? `${size} ${apart < 0 ? 'more' : 'less'} tomorrow` : 'same tomorrow') : gap ? `${size} ${apart > 0 ? 'more' : 'less'} than today` : 'same as today');
  box.querySelector('.earthNow').classList.toggle('on', !earth.live);
  box.querySelector('.earthNow').inert = earth.live;
  if (year !== earth.year) { earth.year = year; earthYear(); }
  const chart = box.querySelector('.earthYear'), length = daysIn(Number(year)), day = dayOfYear(iso);
  chart.style.setProperty('--x', (day + 0.5) / length);
  chart.style.setProperty('--up', earthClock(sun.up).minutes / 1440);
  chart.style.setProperty('--down', earthClock(sun.down).minutes / 1440);
  chart.style.setProperty('--clock', minutes / 1440);
  chart.setAttribute('aria-valuenow', day + 1);
  chart.setAttribute('aria-valuemax', length);
  chart.setAttribute('aria-valuetext', `${iso}, ${hoursMinutes(sun.minutes)} of daylight`);
};
// The year as dust: a column a day, midnight at the top, light from sunrise to sunset.
const earthYear = () => {
  const canvas = earth.box.querySelector('.earthYear canvas'), wide = canvas.clientWidth, tall = canvas.clientHeight, sharp = Math.min(3, devicePixelRatio || 1);
  const drawn = `${earth.year}|${wide}|${tall}`;
  if (!wide || earth.drawn === drawn) return;
  earth.drawn = drawn;
  canvas.width = Math.round(wide * sharp); canvas.height = Math.round(tall * sharp);
  const ink = canvas.getContext('2d'), year = Number(earth.year), length = daysIn(year), css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const [light, edge, dark] = [css('--onRoom'), css('--clay'), css('--exodiaBlue')];
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  ink.scale(sharp, sharp);
  const dot = (x, y, r, colour, alpha) => { ink.globalAlpha = alpha; ink.fillStyle = colour; ink.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const step = wide / length, many = Math.max(1, Math.round(step));
  for (let day = 0; day < length; day++) {
    const sun = sunDay(isoOfDay(year, day)), up = earthClock(sun.up).minutes / 1440 * tall, down = earthClock(sun.down).minutes / 1440 * tall;
    for (let k = 0; k < many; k++) {
      for (let count = tall / 3.4; count > 0; count--) { const y = rnd() * tall, inside = y > up && y < down; dot((day + rnd()) * step, y, inside ? 0.55 : 0.4, inside ? light : dark, inside ? 0.2 + rnd() * 0.6 : 0.1 + rnd() * 0.2); }
      dot((day + (k + 0.5) / many) * step, up, 0.75, edge, 1); dot((day + (k + 0.5) / many) * step, down, 0.75, edge, 1);
    }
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
  const { box } = earth, stage = box.querySelector('.earthStage'), { offsetLeft: left, offsetTop: top, offsetWidth: wide, offsetHeight: tall } = stage;
  earth.centre = [left + wide / 2, top + tall / 2];
  earth.radius = Math.max(40, Math.min(wide * 0.46, tall * 0.475, 330));
  earth.space = [box.clientWidth, box.clientHeight];
  earth.globe?.size(...earth.space, earth.centre, earth.radius, earth.sharp);
  earthYear();
  earth.still = false;
};
const earthFrame = (now) => {
  if (!earth) return;
  earth.frame = requestAnimationFrame(earthFrame);
  const gone = Math.min(64, now - (earth.was || now)); earth.was = now;
  if (earth.live && !earth.drag) { const at = Date.now(); if (Math.floor(at / 60000) !== Math.floor(earth.at / 60000)) { earth.at = at; earthWords(); } }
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
  const moving = Math.abs(shown.dec - before[0]) + Math.abs(half(shown.lon - before[1])) > 0.002;
  /* at rest only the dust shimmers: every third frame is enough, and kind to the battery */
  earth.count = (earth.count || 0) + 1;
  if (!moving && earth.still && (reducedMotion.matches || earth.count % 3)) return;
  earth.still = !moving;
  earth.globe?.draw(earthTurn(shown), EARTH_SUN, now / 1000 % 1000);
  /* a phone that can't keep up gets a slightly softer picture, never a slower one */
  if (moving) { earth.slow = gone > 24 ? (earth.slow || 0) + 1 : Math.max(0, (earth.slow || 0) - 0.25); if (earth.slow > 6 && earth.sharp > 1) { earth.sharp = Math.max(1, earth.sharp - 0.5); earth.slow = 0; earth.globe?.size(...earth.space, earth.centre, earth.radius, earth.sharp); } }
};
const EARTH_FROM = Date.UTC(2000, 0, 2), EARTH_TO = Date.UTC(2099, 11, 30);
const earthMove = (at) => { earth.at = Math.max(EARTH_FROM, Math.min(EARTH_TO, at)); earth.live = false; earth.intro = null; earthWords(); };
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
  const day = Math.max(0, Math.min(length - 1, Math.floor((earthPoint(event)[0] - left) / width * length)));
  const iso = isoOfDay(year, day);
  if (iso !== earthClock(earth.at).iso) earthMove(earthMoment(iso, earthClock(earth.at).minutes));
};
const earthDown = (event) => {
  if (event.button || earth.drag) return;
  const chart = event.target.closest('.earthYear'), [x, y] = earthPoint(event);
  if (!chart && (event.target.closest('button') || Math.hypot(x - earth.centre[0], y - earth.centre[1]) > earth.radius * 1.12)) return;
  earth.box.setPointerCapture(event.pointerId);
  Object.assign(earth, { drag: chart ? 'year' : 'globe', finger: event.pointerId, spin: 0, trail: [] });
  if (chart) earthToDay(event); else { earth.intro = null; Object.assign(earth.shown, sunOver(earth.at)); earth.under = earthUnder(event); }
};
const earthDrag = (event) => {
  if (!earth?.drag || event.pointerId !== earth.finger) return;
  if (earth.drag === 'year') { earthToDay(event); return; }
  const under = earthUnder(event), turned = Math.max(-40, Math.min(40, half(under - earth.under))) * 240000;
  if (!turned) return;
  earth.under = under; earthMove(earth.at + turned);
  earth.trail.push([event.timeStamp, turned]); if (earth.trail.length > 6) earth.trail.shift();
};
const earthUp = (event) => {
  if (!earth?.drag || event.pointerId !== earth.finger) return;
  if (earth.drag === 'globe' && event.type === 'pointerup' && !reducedMotion.matches) {
    const recent = earth.trail.filter(([time]) => event.timeStamp - time < 90);
    if (recent.length > 1) earth.spin = Math.max(-60000, Math.min(60000, recent.reduce((sum, [, turned]) => sum + turned, 0) / Math.max(16, event.timeStamp - recent[0][0])));
  }
  earth.drag = null;
};
const earthNow = () => { Object.assign(earth, { at: Date.now(), live: true, spin: 0, intro: null }); earthWords(); };
const earthKey = (event) => {
  if (!earth) return;
  if (event.key === 'Tab') { event.preventDefault(); const stops = [...earth.box.querySelectorAll('.earthClose, .earthYear, .earthNow.on')]; stops[(stops.indexOf(document.activeElement) + (event.shiftKey ? stops.length - 1 : 1)) % stops.length].focus(); return; }
  event.stopPropagation();
  if (event.key === 'Escape') { event.preventDefault(); earthClose(); return; }
  const { iso, minutes } = earthClock(earth.at), days = { ArrowLeft: -1, ArrowRight: 1, PageUp: -30, PageDown: 30 }[event.key], turn = { ArrowUp: 15, ArrowDown: -15 }[event.key];
  if (!days && !turn) return;
  event.preventDefault(); earth.spin = 0;
  earthMove(days ? earthMoment(addDays(iso, days), minutes) : earth.at + turn * 60000);
};

const earthShow = (at, live, intro) => {
  const box = document.createElement('div');
  box.className = 'earth';
  box.tabIndex = -1; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Sunlight');
  box.innerHTML = `<canvas class="earthGlobe" aria-hidden="true"></canvas>
    <button class="earthClose" aria-label="Close">${ICONS.close}</button>
    <header><h2 class="num" data-earth-say="date"></h2><p class="num" data-earth-say="time"></p></header>
    <div class="earthStage"></div>
    <div class="earthSays"><p class="earthLong num" data-earth-say="long"></p><p class="num"><span data-earth-say="span"></span><span data-earth-say="than"></span></p></div>
    <div class="earthYear" role="slider" tabindex="0" aria-label="Day of the year" aria-valuemin="1"><canvas></canvas><i class="earthLine"></i><i class="earthDot"></i><p aria-hidden="true">${[...'JFMAMJJASOND'].map((letter) => `<span>${letter}</span>`).join('')}</p></div>
    <button class="earthNow" inert>Back to now</button>`;
  document.body.appendChild(box);
  earth = { box, at, live, shown: sunOver(at), intro: intro && !reducedMotion.matches ? {} : null, sharp: Math.min(2, devicePixelRatio || 1), back: document.activeElement };
  document.getElementById('app').inert = true;
  body3d?.pause?.(true); /* the figure under it rests, so the Earth has the graphics to itself */
  barTint(true);
  earthWords(); earthSize(); earthGlobe();
  box.addEventListener('pointerdown', earthDown); box.addEventListener('pointermove', earthDrag);
  box.addEventListener('pointerup', earthUp); box.addEventListener('pointercancel', earthUp);
  box.querySelector('.earthClose').addEventListener('click', earthClose);
  box.querySelector('.earthNow').addEventListener('click', earthNow);
  earth.watch = new ResizeObserver(() => { if (earth && (box.clientWidth !== earth.space[0] || box.clientHeight !== earth.space[1])) earthSize(); });
  earth.watch.observe(box); addEventListener('keydown', earthKey, true);
  box.focus({ preventScroll: true });
  earth.frame = requestAnimationFrame(earthFrame);
};
// The drawing can arrive after the page (the first time, on slow internet): its place is already there.
const earthGlobe = () => {
  if (!earth || earth.globe || !earthDraws) return;
  try {
    earth.globe = earthDraws.makeEarth(earth.box.querySelector('.earthGlobe'), { place: EARTH_PLACE, colours: { day: themeRgb('--onRoom'), dusk: themeRgb('--clay'), night: themeRgb('--exodiaBlue'), home: themeRgb('--clay'), room: themeRgb('--room') } });
  } catch { earth.globe = null; } /* no graphics: the day and the year still work */
  if (earth.intro) earth.intro.from = 0;
  earthSize();
  earth.box.classList.toggle('drawn', Boolean(earth.globe));
};
const earthLoad = () => (earthDraws ? Promise.resolve() : import('/earth3d.js').then((made) => { earthDraws = made; earthGlobe(); }).catch(() => {}));
// iso: a day to open on, at this time of the day; nothing: now.
const earthOpen = (iso = null) => {
  if (!earthOn() || earth || veilBusy) return;
  earthLoad();
  document.activeElement?.blur?.();
  const today = earthClock(Date.now()), other = iso && iso !== today.iso;
  throughDark('in', () => earthShow(other ? earthMoment(iso, today.minutes) : Date.now(), !other, true));
};
const earthGone = () => {
  cancelAnimationFrame(earth.frame); clearTimeout(earth.soon);
  earth.watch.disconnect(); removeEventListener('keydown', earthKey, true);
  const { box, back } = earth;
  box.querySelector('.earthGlobe').getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext();
  box.remove(); earth = null;
  document.getElementById('app').inert = false;
  barTint(Boolean(view.brain)); body3d?.pause?.(false);
  if (back?.isConnected && back.id !== 'draft') back.focus?.({ preventScroll: true });
};
// Closed while the smoke is still lifting: it closes as soon as that is done, the tap is never lost.
const earthClose = () => {
  if (!earth || earth.leaving) return;
  if (veilBusy) { clearTimeout(earth.soon); earth.soon = setTimeout(earthClose, 40); return; }
  earth.leaving = true;
  throughDark('out', earthGone);
};
// An update reloads Exodia out of sight: the Earth comes back on the same moment.
const earthKept = () => (earth ? { at: earth.at, live: earth.live } : null);
const earthBack = (kept) => { if (!kept || !earthOn() || earth) return; earthLoad(); earthShow(kept.live ? Date.now() : kept.at, kept.live, false); };
// "/sun", "/sun 1 june", "/sun tomorrow". A day without a year is this year's, also when it is still to come.
const earthSaid = (text) => {
  const rest = text.replace(/^\/sun\s*/i, '').trim(), now = earthClock(Date.now()).iso;
  if (!rest) return null;
  if (/^(tomorrow|imorgon|i morgon)$/i.test(rest)) return addDays(now, 1);
  const named = /^\d{4}-\d{2}-\d{2}$/.test(rest) ? (Number.isNaN(Date.parse(rest)) ? null : rest) : monthDate(/^\p{L}+$/u.test(rest) ? `15 ${rest}` : rest);
  return named ? (/\b\d{4}\b/.test(rest) ? named : `${now.slice(0, 4)}${named.slice(4)}`) : guessDate(rest, null);
};
document.addEventListener('click', (event) => {
  const spot = event.target.closest?.('[data-earth]');
  if (!spot) return;
  event.preventDefault(); event.stopImmediatePropagation();
  earthOpen(spot.dataset.earth || null);
}, true);

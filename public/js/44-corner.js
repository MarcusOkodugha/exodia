// The corner at the top left while the timeline is open: what you have from the day you are on, beside your body or brain (Marcus, 28 Dec: "Notes and
// whatever you have to show from that day (pictures or something) can be in the top left. The Earth, if you traveled, can show up sometimes ...
// We already have these components"). The notes are the timeline's own rows (timeMoreHtml), the pictures noteFiles(), the small globe the map's
// (earth3d.js) with that day's flight on it; it turns as the days pass. A phone has no room for words beside the figure: there the notes stay under the
// strip and the corner holds the globe and the pictures. A day with nothing leaves it empty. Never on the map itself: the globe is there already.
let corner = null; /* the small globe: { art, canvas, cam, aim, frame, size } */
let cornerWarm = 0;
const cornerNotes = () => Boolean(time) && time.host !== 'earth' && desktopQuery.matches && !asFriend;
const cornerHtml = () => '<div class="timeCorner"><button class="cornerEarth" hidden><canvas width="1" height="1"></canvas><span></span></button><div class="cornerDay"></div></div>';
const cornerShow = (iso) => {
  const box = time.box.querySelector('.timeCorner'); if (!box || asFriend) return;
  const day = box.querySelector('.cornerDay'), html = cornerNotes() ? timeMoreHtml(iso, true) : (time.notesOn.get(iso) || []).flatMap((note) => (note.files || []).filter(isPic).map((file) => noteFiles({ ...note, files: [file] }))).slice(0, 2).join('');
  if (day.said !== html) { day.said = html; day.innerHTML = html; box.scrollTop = 0; }
  const trip = tripsOn(iso)[0], door = box.querySelector('.cornerEarth');
  door.hidden = !trip;
  if (!trip) { if (!earthDraws && !cornerWarm && allTrips().list.length) cornerWarm = (window.requestIdleCallback || setTimeout)(() => earthLoad()); return; } /* its dots are ready before the days reach a trip */
  door.dataset.earth = iso; door.dataset.trip = trip.id; door.setAttribute('aria-label', `${tripName(trip)} on the Earth`);
  door.lastElementChild.textContent = tripName(trip);
  cornerAim(iso, trip);
};
// Where the globe looks: on the day of a flight over both ends, else down on the place you were; close enough to tell them apart.
const cornerAim = (iso, trip) => {
  const leg = trip.legs.filter((one) => one.iso <= iso).at(-1), flies = leg?.iso === iso, place = leg?.b || trip.legs[0]?.a || trip.stops[0];
  if (!place) return;
  const lat = flies ? (leg.a.lat + leg.b.lat) / 2 : place.lat, lon = flies ? leg.a.lon + half(leg.b.lon - leg.a.lon) / 2 : place.lon;
  const far = flies ? Math.hypot(leg.a.lat - leg.b.lat, half(leg.a.lon - leg.b.lon) * Math.cos(lat * EARTH_RAD)) * EARTH_RAD : 0.2;
  const aim = { lat, lon: half(lon), near: Math.log2(Math.max(1, Math.min(2.6, 0.62 / Math.max(0.05, Math.min(1, far))))) };
  const lit = `${iso}|${trip.id}`;
  if (!corner) { corner = { canvas: time.box.querySelector('.cornerEarth canvas'), cam: { ...aim, near: 0 }, frame: 0, lit: '' }; const mine = corner; earthLoad().then(() => { if (corner === mine && earthDraws) { cornerMake(); cornerMove(); } }); }
  corner.aim = aim; corner.iso = iso;
  if (corner.lit !== lit) { corner.lit = lit; corner.trips = tripsOn(iso); corner.told = false; }
  cornerMove();
};
let cornerDots = null; /* the coasts and a third of the land: on a globe this small the flight has to stand out, so no sea, no stars, no light over Sweden */
const cornerMake = () => { try { corner.art = earthDraws.makeEarth(corner.canvas, { points: cornerDots ||= earthDots.filter((_, at) => { const dot = at - at % 5, kind = earthDots[dot + 3]; return kind === 1 || (kind === 0 && dot % 15 === 0); }), colours: earthColours() }); } catch { corner.art = null; } }; /* no graphics: the name of the trip still stands there */
const cornerMove = () => { if (corner?.art && !corner.frame) { corner.was = 0; corner.frame = requestAnimationFrame(cornerFrame); } };
const cornerFrame = (now) => {
  if (!corner) return;
  corner.frame = 0;
  const { cam, aim, art, canvas, iso } = corner, size = canvas.clientWidth; if (!size) return; /* out of sight: nothing is drawn */
  const k = reducedMotion.matches ? 1 : 1 - Math.exp(-Math.min(64, now - (corner.was || now - 16)) / 130); corner.was = now;
  cam.lat += (aim.lat - cam.lat) * k; cam.lon = half(cam.lon + half(aim.lon - cam.lon) * k); cam.near += (aim.near - cam.near) * k;
  if (!corner.told) { corner.told = true; const on = (leg) => (leg.iso === iso ? 1 : 0); art.trips(corner.trips.flatMap((trip) => trip.legs.map((leg) => ({ a: leg.a, b: leg.b, on: on(leg) }))), corner.trips.flatMap((trip) => trip.stops.map((place) => ({ lat: place.lat, lon: place.lon, on: 0 }))).slice(0, 8)); }
  const turn = earthOver(cam), whole = size / 2 - 1;
  art.size(size, size, [size / 2, size / 2], whole * 2 ** cam.near, Math.min(3, devicePixelRatio || 1), whole);
  art.draw(turn, earthSunSeen(earthTurn(sunOver(earthMoment(iso, 720))), turn), 1);
  if (Math.abs(aim.lat - cam.lat) + Math.abs(half(aim.lon - cam.lon)) + Math.abs(aim.near - cam.near) > 0.02) corner.frame = requestAnimationFrame(cornerFrame); /* then it rests, and costs nothing */
};
// It ends above the strip, and goes away with the figure where only a strip would be left.
const cornerRoom = (floor) => { const box = time.box.querySelector('.timeCorner'); if (!box) return; box.style.maxHeight = `${Math.max(0, Math.round(floor - 24))}px`; box.classList.toggle('low', floor < 330); box.classList.toggle('none', floor < 120); cornerMove(); };
const cornerGone = () => { if (!corner) return; cancelAnimationFrame(corner.frame); corner.canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext(); corner = null; };

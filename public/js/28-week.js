// Your week on the map: a point where each note was written or a set logged, its address, and a line between them in the order
// you went, on quiet streets. Opened from "This week" on the Earth or the small Earth of a note; it lies over the globe and
// uses the same words' place under it as a trip does. The streets are drawn by streets.js in a worker; here the finished
// squares are only slid and scaled by the graphics, with the line and the points on a clear sheet over them. The points: note.spot and spotsKept() (25-travels.js).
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
    worker.postMessage({ room: colour('--room'), line: colour('--onRoom'), water: colour('--exodiaBlue'), green: colour('--recoveryRecovered') });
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
const weekWords = ({ from, stops }) => {
  const days = [...new Set(stops.map((stop) => stop.iso))].reverse(), now = from === weekStart(todayIso());
  if (!days.length) return `<p class="tripSaid">${now ? 'Write a note or log a set, and the place lands here.' : 'No places kept this week.'}</p>`;
  return days.map((iso) => `<section class="tripOne"><button class="tripWhen" data-trip-day="${iso}" aria-label="${dayMonth(iso)}, see the day"><span class="num">${EARTH_DATE.format(new Date(`${iso}T00:00Z`)).replace(',', '')}</span>${ICONS.chevRight}</button>
    ${stops.map((stop, index) => [stop, index]).filter(([stop]) => stop.iso === iso).reverse().map(([stop, index]) => `<div class="weekStop" data-stop="${index}"><button class="weekGo"><b>${esc(stopSays(stop))}</b><span class="num">${hourOf(stop.at)}${stop.until - stop.at > 900000 ? `–${hourOf(stop.until)}` : ''}</span></button>${stop.logged ? '<p>Training</p>' : ''}${[...stop.notes].reverse().map((note) => `<p>${madeWords(note)}</p>${madePanel(note)}`).join('')}</div>`).join('')}</section>`).join('');
};
// Called by earthPick once the pick stands: the map over the globe, or away again.
let week = null;
const weekShow = (pick) => {
  const { box } = earth;
  if (!pick?.week) {
    if (!week) return;
    box.classList.remove('streets'); week.gone = true; week.map.inert = true;
    cancelAnimationFrame(week.frame); week.watch.disconnect(); for (const one of week.squares.values()) one.picture?.close(); week.map.remove(); week = null;
    return;
  }
  const fresh = !week;
  if (fresh) {
    const map = document.createElement('div');
    map.className = 'weekMap';
    map.innerHTML = '<div class="weekSquares" aria-hidden="true"></div><canvas aria-hidden="true"></canvas><p class="weekCredit">OpenFreeMap © OpenMapTiles, data from OpenStreetMap</p>';
    box.insertBefore(map, box.querySelector('.earthTrip'));
    week = { map, canvas: map.querySelector('canvas'), under: map.querySelector('.weekSquares'), squares: new Map(), fingers: new Map(), busy: 0 };
    week.ink = week.canvas.getContext('2d');
    const look = getComputedStyle(document.documentElement);
    week.colours = Object.fromEntries(['--room', '--onRoom', '--clay', '--avatar2'].map((name) => [name, look.getPropertyValue(name).trim()]));
    map.addEventListener('pointerdown', weekDown); map.addEventListener('pointermove', weekDrag); map.addEventListener('pointerup', weekUp); map.addEventListener('pointercancel', weekUp);
    map.addEventListener('wheel', weekWheel, { passive: false });
    week.watch = new ResizeObserver(() => weekSize()); week.watch.observe(map);
    week.waits = setTimeout(() => { if (week) week.over = true; }, 700); /* the globe under it rests once it can't be seen */
  }
  Object.assign(week, { from: pick.week.from, stops: pick.week.stops, chosen: pick.week.chosen, names: null });
  weekSize();
  const to = weekFit(week.chosen >= 0 ? [week.stops[week.chosen]] : week.stops);
  if (fresh || reducedMotion.matches) { week.view = to; week.aim = null; } else week.aim = to;
  weekMark(true);
  weekSoon();
  box.classList.add('streets');
  weekNames();
};
// The addresses come one after the other, each in its own line that is already there.
const weekNames = async () => {
  const mine = week, { from, stops } = week, key = NOTES_KEY(), spotsKey = SPOTS_KEY();
  let notesNew = false, spotsNew = false;
  for (const [index, stop] of stops.entries()) for (const spot of stop.spots) {
    if (!(await spotAddress(spot))) continue;
    if (stop.notes.some((note) => note.spot === spot)) notesNew = true; else spotsNew = true;
    if (week !== mine || week.from !== from) continue;
    const name = earth.box.querySelector(`[data-stop="${index}"] .weekGo b`);
    if (name && name.textContent !== stopSays(stop)) name.textContent = stopSays(stop);
    week.names = null; weekSoon();
  }
  if (notesNew && key === NOTES_KEY()) saveNotes();
  if (spotsNew && spotsKey === SPOTS_KEY()) spotsSave();
};
const weekMark = (jump) => {
  const list = earth.box.querySelector('.tripList');
  for (const one of list.querySelectorAll('.weekStop')) one.classList.toggle('on', Number(one.dataset.stop) === week.chosen);
  const row = list.querySelector('.weekStop.on');
  if (row) list.scrollTo({ top: row.offsetTop - list.offsetTop - 40, behavior: jump || reducedMotion.matches ? 'auto' : 'smooth' });
};
const weekChoose = (index) => { week.chosen = index; week.names = null; weekMark(false); weekSoon(); };
// A tap in the words: a stop (the map glides there), another week, or the whole week again.
const weekTap = (target) => {
  const step = target.closest('[data-week]')?.dataset.week;
  if (step) { earthPick(weekPick(`week-${addDays(week.from, Number(step))}`)); return true; }
  const row = target.closest('.weekGo')?.closest('.weekStop');
  if (!row || !week) return false;
  const index = Number(row.dataset.stop), again = week.chosen === index;
  weekChoose(again ? -1 : index);
  week.spin = null; week.aim = weekFit(again ? week.stops : [week.stops[index]]);
  if (reducedMotion.matches) { week.view = week.aim; week.aim = null; }
  weekSoon();
  return true;
};

// ----- Where things are: the world is a square from 0 to 1 (Mercator), z how close, 512 points a square at 0 -----
const MAP_SQUARE = 512, MAP_CLOSE = 17, MAP_FAR = 2;
const mapSpot = ({ lat, lon }) => ({ x: (lon + 180) / 360, y: (1 - Math.asinh(Math.tan(lat * EARTH_RAD)) / Math.PI) / 2 });
const mapSize = (z) => MAP_SQUARE * 2 ** z;
const weekFit = (points) => {
  const at = (points.length ? points : [EARTH_PLACE]).map(mapSpot), xs = at.map((one) => one.x), ys = at.map((one) => one.y), { free, space: [wide] } = week;
  const spanX = Math.max(...xs) - Math.min(...xs), spanY = Math.max(...ys) - Math.min(...ys);
  const z = Math.min(points.length ? 15.4 : 11, Math.log2(Math.min((wide - 130) / MAP_SQUARE / Math.max(spanX, 1e-9), (free - 90) / MAP_SQUARE / Math.max(spanY, 1e-9))));
  return { x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2, z: Math.max(MAP_FAR, z) };
};
const weekSize = () => {
  if (!week || !earth) return;
  const wide = week.map.clientWidth, tall = week.map.clientHeight, sharp = Math.min(2, devicePixelRatio || 1);
  if (week.space?.[0] === wide && week.space[1] === tall) return;
  week.space = [wide, tall]; week.sharp = sharp;
  week.canvas.width = Math.round(wide * sharp); week.canvas.height = Math.round(tall * sharp);
  const stage = earth.box.querySelector('.earthStage'), top = stage.offsetTop;
  week.free = Math.max(120, stage.offsetHeight - 24); week.middle = [wide / 2, top + week.free / 2 + 6];
  weekSoon(true);
};
const weekPut = ({ x, y }) => { const size = mapSize(week.view.z); return [week.middle[0] + (x - week.view.x) * size, week.middle[1] + (y - week.view.y) * size]; };

// ----- Drawing: once when something changed, every frame while it moves, never at rest -----
const weekSoon = (now = false) => { if (!week) return; if (now === true && week.view) { weekDraw(performance.now()); return; } week.frame ||= requestAnimationFrame(weekFrame); };
const weekFrame = (now) => {
  if (!week) return;
  week.frame = 0;
  const gone = Math.min(64, now - (week.was || now)) || 16, { view: at, aim } = week;
  let moving = false;
  if (aim) {
    const k = 1 - Math.exp(-gone / 150), far = (aim.x - at.x) * mapSize(at.z), high = (aim.y - at.y) * mapSize(at.z);
    at.z += (aim.z - at.z) * k; at.x += (aim.x - at.x) * k; at.y += (aim.y - at.y) * k;
    if (Math.hypot(far, high) < 0.4 && Math.abs(aim.z - at.z) < 0.002) { Object.assign(at, aim); week.aim = null; }
    moving = true;
  } else if (week.spin) {
    at.x -= week.spin[0] * gone / mapSize(at.z); at.y -= week.spin[1] * gone / mapSize(at.z);
    week.spin = week.spin.map((one) => one * Math.exp(-gone / 260));
    if (Math.hypot(...week.spin) < 0.02) week.spin = null;
    moving = true;
  }
  const more = weekDraw(now);
  week.was = moving || more ? now : 0;
  if (moving || more) weekSoon();
};
const squareKey = (z, x, y) => `${z}/${x}/${y}`;
const weekDraw = (now) => {
  const { ink, sharp, view: at, squares, colours, stops, chosen, space: [wide, tall], middle } = week;
  at.y = Math.max(0, Math.min(1, at.y)); at.x = Math.max(0, Math.min(1, at.x));
    const size = mapSize(at.z), left = at.x * size - middle[0], top = at.y * size - middle[1], best = Math.max(MAP_FAR, Math.min(MAP_CLOSE, Math.ceil(at.z - 0.15))), need = [];
  let more = false;
  const one = size / 2 ** best;
  for (let y = Math.max(0, Math.floor(top / one)); y <= Math.min(2 ** best - 1, Math.floor((top + tall) / one)); y += 1) for (let x = Math.max(0, Math.floor(left / one)); x <= Math.min(2 ** best - 1, Math.floor((left + wide) / one)); x += 1) need.push([best, x, y]);
  /* while it moves, a sharper square waits where a softer one already shows the streets: nothing heavy under your finger */
  const stands = `${at.x}|${at.y}|${at.z}`;
  if (week.stood !== stands) { week.stood = stands; week.movedAt = now; }
  const moving = now - week.movedAt < 120, sheets = [...squares.values()].filter((each) => each.sheet);
  const waits = (z, x, y) => moving && sheets.some((each) => each.z < z && each.x === x >> (z - each.z) && each.y === y >> (z - each.z));
  /* what is there already lies under the squares that belong here; a new picture every third frame at most */
  for (const square of squares.values()) {
    if (!square.picture && !square.sheet) continue;
    const long = size / 2 ** square.z, x = square.x * long - left, y = square.y * long - top, seen = square.z <= best + 1 && x < wide && y < tall && x + long > 0 && y + long > 0;
    if (seen && !square.sheet) {
      if (now - (week.newAt || 0) < 40 || waits(square.z, square.x, square.y)) { more = true; continue; }
      week.newAt = now;
      const sheet = square.sheet = document.createElement('canvas');
      sheet.width = sheet.height = square.picture.width;
      sheet.getContext('bitmaprenderer').transferFromImageBitmap(square.picture); square.picture = null;
      week.under.appendChild(sheet); nextFrames(1, () => sheet.classList.add('in'));
    }
    if (!square.sheet) continue;
    const { style } = square.sheet;
    if (square.seen !== seen) { square.seen = seen; style.visibility = seen ? 'visible' : 'hidden'; }
    if (!seen) continue;
    square.used = now;
    const over = square.z === best ? 99 : square.z; if (square.over !== over) { square.over = over; style.zIndex = over; }
    style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${((long + 0.5) / 768).toFixed(5)})`;
  }
  const go = need.filter((each) => !waits(...each));
  if (go.length < need.length) more = true;
  weekFetch(go);
  ink.setTransform(sharp, 0, 0, sharp, 0, 0); ink.clearRect(0, 0, wide, tall);
  const put = stops.map((stop) => weekPut(stop.merc ||= mapSpot(stop))), day = chosen >= 0 ? stops[chosen].iso : '';
  ink.lineCap = 'round'; ink.lineWidth = 1.75; ink.strokeStyle = colours['--clay'];
  for (let i = 1; i < put.length; i += 1) {
    const [ax, ay] = put[i - 1], [bx, by] = put[i], same = stops[i].iso === stops[i - 1].iso;
    if (Math.hypot(bx - ax, by - ay) < 8) continue;
    ink.globalAlpha = day ? (same && stops[i].iso === day ? 0.95 : 0.22) : same ? 0.85 : 0.35;
    ink.beginPath(); ink.moveTo(ax, ay); ink.quadraticCurveTo((ax + bx) / 2 + (by - ay) * 0.12, (ay + by) / 2 - (bx - ax) * 0.12, bx, by); ink.stroke();
  }
  const order = stops.map((_, index) => index).sort((a, b) => (a === chosen) - (b === chosen));
  for (const index of order) {
    const [x, y] = put[index], on = index === chosen;
    ink.globalAlpha = !day || stops[index].iso === day ? 1 : 0.5;
    ink.fillStyle = colours['--room']; ink.beginPath(); ink.arc(x, y, on ? 10 : 7, 0, 7); ink.fill();
    ink.fillStyle = on ? colours['--onRoom'] : colours['--clay']; ink.beginPath(); ink.arc(x, y, on ? 7 : 5, 0, 7); ink.fill();
  }
  /* the names that have room, the chosen one first, then the latest */
  ink.font = '600 13px Inter, system-ui, sans-serif'; ink.textBaseline = 'middle'; ink.lineJoin = 'round';
  week.names ||= stops.map((stop) => { const says = stopSays(stop); return [says, ink.measureText(says).width]; });
  const taken = put.map(([x, y]) => [x - 7, y - 7, x + 7, y + 7]), said = new Set();
  for (const index of order.reverse()) {
    const [x, y] = put[index], [says, long] = week.names[index], on = index === chosen;
    if (!says || (said.has(says) && !on) || x < 0 || x > wide || y < 0 || y > tall) continue;
    const side = [[x + 13, y], [x - 13 - long, y], [x - long / 2, y - 19], [x - long / 2, y + 19]].find(([lx, ly]) => lx > 6 && lx + long < wide - 6 && ly > 60 && !taken.some(([a, b, c, d], other) => other !== index && lx < c + 3 && lx + long > a - 3 && ly - 9 < d && ly + 9 > b));
    if (!side) continue;
    said.add(says); taken.push([side[0], side[1] - 9, side[0] + long, side[1] + 9]);
    ink.globalAlpha = !day || stops[index].iso === day ? 1 : 0.6;
    ink.lineWidth = 4; ink.strokeStyle = colours['--room']; ink.strokeText(says, ...side); ink.fillStyle = colours['--onRoom']; ink.fillText(says, ...side);
  }
  ink.globalAlpha = 1;
  return more;
};
// The squares in view, the middle first; two at a time, and the ones not looked at for longest go when there are many.
const weekFetch = (need) => {
  const mine = week, { squares } = week, middle = need.reduce((all, [, x, y]) => [all[0] + x / need.length, all[1] + y / need.length], [0, 0]);
  if (need.length > 40) return;
  week.need = need.filter(([z, x, y]) => !squares.has(squareKey(z, x, y))).sort((a, b) => Math.hypot(a[1] - middle[0], a[2] - middle[1]) - Math.hypot(b[1] - middle[0], b[2] - middle[1]));
  while (week.busy < 2 && week.need.length) {
    const [z, x, y] = week.need.shift(), square = { z, x, y, used: performance.now() };
    squares.set(squareKey(z, x, y), square); week.busy += 1;
    streetsAsk({ z, x, y }).then((got) => {
      if (week !== mine) { got?.picture?.close(); return; }
      week.busy -= 1;
      if (got?.picture) square.picture = got.picture; else setTimeout(() => { squares.delete(squareKey(z, x, y)); if (week === mine) weekSoon(); }, 15000);
      if (squares.size > 48) for (const [key, old] of [...squares].filter(([, each]) => each.picture || each.sheet).sort((a, b) => a[1].used - b[1].used).slice(0, squares.size - 40)) { old.picture?.close(); old.sheet?.remove(); squares.delete(key); }
      weekSoon();
    });
  }
};

// ----- Fingers: one moves the map, two bring it closer, a tap chooses a point -----
const weekZoom = (z, [px, py]) => {
  const { view: at, middle } = week, next = Math.max(MAP_FAR, Math.min(MAP_CLOSE, z)), before = mapSize(at.z), after = mapSize(next);
  at.x += (px - middle[0]) * (1 / before - 1 / after); at.y += (py - middle[1]) * (1 / before - 1 / after); at.z = next;
};
const weekWheel = (event) => { event.preventDefault(); event.stopPropagation(); week.aim = week.spin = null; weekZoom(week.view.z - Math.max(-60, Math.min(60, event.deltaY)) * (event.ctrlKey ? 0.016 : 0.006), earthPoint(event)); weekSoon(); };
const weekPinch = () => { const [one, two] = [...week.fingers.values()]; return { apart: Math.max(20, Math.hypot(one[0] - two[0], one[1] - two[1])), at: [(one[0] + two[0]) / 2, (one[1] + two[1]) / 2] }; };
const weekDown = (event) => {
  event.stopPropagation();
  if (event.button || week.fingers.size > 1) return;
  week.map.setPointerCapture(event.pointerId);
  week.fingers.set(event.pointerId, earthPoint(event)); week.aim = week.spin = null; week.trail = [];
  week.tap = week.fingers.size === 1 ? { at: earthPoint(event), time: event.timeStamp } : null;
  if (week.fingers.size === 2) week.pinch = weekPinch();
};
const weekDrag = (event) => {
  const was = week?.fingers.get(event.pointerId);
  if (!was) return;
  event.stopPropagation();
  const now = earthPoint(event);
  if (week.tap && Math.hypot(now[0] - week.tap.at[0], now[1] - week.tap.at[1]) < 7) return;
  week.tap = null; week.fingers.set(event.pointerId, now);
  if (week.fingers.size === 2) {
    const before = week.pinch, after = week.pinch = weekPinch(), size = mapSize(week.view.z);
    week.view.x -= (after.at[0] - before.at[0]) / size; week.view.y -= (after.at[1] - before.at[1]) / size;
    weekZoom(week.view.z + Math.log2(after.apart / before.apart), after.at);
  } else {
    const size = mapSize(week.view.z);
    week.view.x -= (now[0] - was[0]) / size; week.view.y -= (now[1] - was[1]) / size;
    week.trail.push([event.timeStamp, now[0] - was[0], now[1] - was[1]]); if (week.trail.length > 6) week.trail.shift();
  }
  weekSoon();
};
const weekUp = (event) => {
  if (!week?.fingers.delete(event.pointerId)) return;
  event.stopPropagation();
  if (week.fingers.size) { week.trail = []; return; }
  if (week.tap && event.type === 'pointerup' && event.timeStamp - week.tap.time < 600) {
    let best = -1, least = 28;
    week.stops.forEach((stop, index) => { const [x, y] = weekPut(stop.merc ||= mapSpot(stop)), apart = Math.hypot(x - week.tap.at[0], y - week.tap.at[1]); if (apart <= least) { least = apart; best = index; } });
    if (best >= 0) weekChoose(best); else if (week.chosen >= 0) weekChoose(-1);
    return;
  }
  const recent = (week.trail || []).filter(([time]) => event.timeStamp - time < 90);
  if (recent.length > 1 && event.type === 'pointerup' && !reducedMotion.matches) { const long = Math.max(16, event.timeStamp - recent[0][0]); week.spin = [1, 2].map((axis) => Math.max(-3, Math.min(3, recent.reduce((sum, one) => sum + one[axis], 0) / long))); weekSoon(); }
};

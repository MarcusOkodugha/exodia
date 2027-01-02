'use strict';
// Routes of hikes, runs and rides on the day they belong to (Marcus, 2 Jan: "go and link it to my Apple Health right away"). Strava records,
// puts it in Apple Health, and a shortcut on the iPhone sends the GPX to your own private address (/api/route in src/worker.js); this
// device makes a short line of it, puts the kilometres on that day's row and the server throws the file away. Strava's own way in is paid
// and lets nobody else see a route ("No, not paid"). On the day it lies in the page without an edge ("these smoked edges instead"); a tap
// opens it on the one map (28-week.js draws the line). Friends get it with Workouts, without the first and last 500 m, cut on the server.
//
// A route: { id, date, kind, m: metres, s: seconds moving, up: metres climbed, line: the way as a polyline, link: its Strava page if known }.
// A friend's: { id, date, kind, m, lines }, no time and no id of the server's.

const ROUTES_KEY = () => `exodia.routes.${syncState?.profile || 'new'}`, ROUTE_DOOR = () => `exodia.routedoor.${syncState?.profile || 'new'}`;
const routesOn = () => noteTravels() && !state.demo;
let routesWere = { key: '' };
const routesKept = () => {
  if (routesWere.key !== ROUTES_KEY()) { let kept = null; try { kept = JSON.parse(localStorage.getItem(ROUTES_KEY())); } catch { /* asked for again */ } routesWere = { on: false, used: 0, at: 0, list: [], ...kept, key: ROUTES_KEY() }; }
  return routesWere;
};
const routesSave = () => { const { key, ...kept } = routesKept(); try { localStorage.setItem(key, JSON.stringify(kept)); } catch { /* this visit only: the server has them */ } };
const friendRoutes = (friend) => (friend?.routes || []).map((route, index) => ({ ...route, id: `f~${friend.handle}~${route.date}~${index}`, whose: friend.name }));
const routeBy = (id) => { if (!/^f~/.test(id)) return routesKept().list.find((one) => one.id === id) || null; const friend = friendByHandle(id.split('~')[1]); return friendRoutes(friend).find((one) => one.id === id) || null; };

/* ---------- the line ---------- */
// The polyline every map service uses: a metre exact, a few hundred points are about a kilobyte.
const lineWrite = (points) => { let text = '', was = [0, 0]; const put = (value) => { let left = value < 0 ? -value * 2 - 1 : value * 2; while (left >= 32) { text += String.fromCharCode((left % 32) + 95); left = Math.floor(left / 32); } text += String.fromCharCode(left + 63); }; for (const { lat, lon } of points) { const now = [Math.round(lat * 1e5), Math.round(lon * 1e5)]; put(now[0] - was[0]); put(now[1] - was[1]); was = now; } return text; };
const lineRead = (text) => { const points = []; let at = 0, lat = 0, lon = 0; const next = () => { let value = 0, by = 1, code; do { code = text.charCodeAt(at++) - 63; value += (code & 31) * by; by *= 32; } while (code >= 32); return value % 2 ? -(value + 1) / 2 : value / 2; }; while (at < text.length) { lat += next(); lon += next(); points.push({ lat: lat / 1e5, lon: lon / 1e5 }); } return points; };
const routeLines = (route) => (route.lines || [route.line]).map(lineRead).filter((line) => line.length > 1);
// Only the points that carry the shape: none further than this many metres from the line.
const lineShort = (points, metres) => {
  const flat = Math.cos(points[0].lat * EARTH_RAD) * 111320, on = points.map(({ lat, lon }) => [lon * flat, lat * 110574]), keep = new Set([0, points.length - 1]), work = [[0, points.length - 1]];
  while (work.length) {
    const [from, to] = work.pop(), [ax, ay] = on[from], dx = on[to][0] - ax, dy = on[to][1] - ay, long = dx * dx + dy * dy; let best = -1, most = metres;
    for (let i = from + 1; i < to; i += 1) { const px = on[i][0] - ax, py = on[i][1] - ay, t = long ? Math.max(0, Math.min(1, (px * dx + py * dy) / long)) : 0, apart = Math.hypot(px - dx * t, py - dy * t); if (apart > most) { most = apart; best = i; } }
    if (best > 0) { keep.add(best); work.push([from, best], [best, to]); }
  }
  return points.filter((unused, index) => keep.has(index));
};

/* ---------- reading the file ---------- */
const ROUTE_KINDS = [[/hik|vandr|trek/i, 'Hiking'], [/run|jog|löp/i, 'Running'], [/walk|promenad/i, 'Walk'], [/cycl|bik|ride|cykl/i, 'Cycling'], [/swim|sim/i, 'Swimming'], [/row|rodd/i, 'Rowing'], [/ski|skid/i, 'Skiing'], [/skat/i, 'Skating'], [/padd|kayak|canoe/i, 'Paddling']];
const routeRead = async (text) => {
  const points = [], each = /<trkpt\b([^>]*)>([\s\S]*?)<\/trkpt>/g; let one;
  while ((one = each.exec(text))) {
    const lat = Number(/\blat=["']([-\d.]+)/.exec(one[1])?.[1]), lon = Number(/\blon=["']([-\d.]+)/.exec(one[1])?.[1]), at = Date.parse(/<time>\s*([^<]+)/.exec(one[2])?.[1] || ''), high = Number(/<ele>\s*([-\d.]+)/.exec(one[2])?.[1] ?? NaN);
    if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat || lon) && at > 0) points.push({ lat, lon, at, high });
    if (points.length % 1500 === 0) await new Promise((next) => setTimeout(next)); /* a long ride never holds the page */
  }
  if (points.length < 2) return null;
  points.sort((first, second) => first.at - second.at);
  /* standing still a phone wanders a few metres: only steps of 5 m count, and a step slower than 1 km/h is a rest */
  let m = 0, s = 0, up = 0, last = points[0], low = NaN, high = NaN;
  const way = [last];
  for (const point of points) {
    const far = earthApart(last, point) * 1000, time = (point.at - last.at) / 1000;
    if (far < 5) continue;
    if (time > 0 && far / time > 60) continue; /* a jump of the GPS */
    m += far; if (time > 0 && far / time > 0.28) s += time;
    way.push(point); last = point;
  }
  if (way.at(-1) !== points.at(-1)) way.push(points.at(-1));
  /* height: the middle of 15 points, and only climbs of 3 m or more */
  const heights = way.map(({ high: here }) => here).filter(Number.isFinite), calm = heights.map((unused, i) => { const near = heights.slice(Math.max(0, i - 7), i + 8).sort((a, b) => a - b); return near[Math.floor(near.length / 2)]; });
  for (const here of calm) { if (!(here >= low)) { if (high - low >= 3) up += high - low; low = high = here; } else if (here > high) high = here; else if (high - here >= 3) { if (high - low >= 3) up += high - low; low = high = here; } }
  if (high - low >= 3) up += high - low;
  if (m < 50) return null;
  let metres = 4, line = lineShort(way, metres); while (line.length > 500) line = lineShort(way, metres *= 1.6);
  const track = text.slice(0, 20000), type = /<type>\s*([^<]+)/.exec(track)?.[1] || '', name = /<name>\s*(?:<!\[CDATA\[)?([^<\]]+)/.exec(track)?.[1] || '', known = ROUTE_KINDS.find(([test]) => test.test(type)) || ROUTE_KINDS.find(([test]) => test.test(name));
  return { id: new Date(points[0].at).toISOString().slice(0, 19).replace(/[-:]/g, ''), date: isoOf(points[0].at), kind: known?.[1] || movementName(/[a-zåäö]/i.test(type) ? type : ''), m: Math.round(m), s: Math.round(s), up: Math.round(up), line: lineWrite(line), ...(/https:\/\/www\.strava\.com\/activities\/\d+/.exec(track) ? { link: /https:\/\/www\.strava\.com\/activities\/\d+/.exec(track)[0] } : {}) };
};

/* ---------- to and from the server ---------- */
const routesAsk = (body) => timedFetch('/api/routes', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify(body) }, 30000);
const routePut = (route) => { const kept = routesKept(); kept.list = [route, ...kept.list.filter((one) => one.id !== route.id)].sort((a, b) => (a.id < b.id ? 1 : -1)).slice(0, 600); routesSave(); };
const routeKin = (one, other) => one === other || (/^(Hiking|Walk)$/.test(one) && /^(Hiking|Walk)$/.test(other)); /* Strava's walk is what you call a hike */
// Into the log, once, by the device that read it. What you wrote yourself stays: only a missing distance, or a time that was guessed, is
// filled in. Its own row only when the day has nothing like it, or when the row there is already another route.
const routeInLog = (route) => {
  const session = ensureSession(route.date), parts = cardioParts(session), same = parts.find((part) => routeKin(part.name, route.kind)), others = routesKept().list.filter((one) => one.date === route.date && one.id !== route.id && routeKin(one.kind, route.kind)).reduce((all, one) => all + one.m, 0), minutes = Math.max(1, Math.round(route.s / 60));
  if (!same) parts.push({ name: route.kind, minutes, meters: route.m });
  else if (!same.meters || same.guess) { if (same.guess) same.minutes = minutes; same.meters = route.m + (same.guess ? 0 : others); delete same.guess; delete same.aboutTime; delete same.aboutMeters; }
  else if (others && Math.abs(same.meters - others) < others * 0.1) { same.meters += route.m; same.minutes += minutes; }
  setCardioParts(session, parts); save();
};
const routeSay = (route) => `${route.kind} ${humanMeters(route.m)}`;
const routeSent = async (route, back = false) => {
  const { id, date, kind, m, s, up, line, link } = route, response = await routesAsk({ action: 'put', id, date, route: { kind, m, s, up, line, link }, back });
  if (!response.ok) throw new Error(String(response.status));
  return (await response.json()).mine;
};
const routeTaken = async (text, id = '') => {
  const route = await routeRead(text);
  if (!route) return null;
  if (id) route.id = id;
  const from = ROUTES_KEY(), mine = await routeSent(route);
  if (from !== ROUTES_KEY()) return null;
  if (!mine) return { ...route, had: true };
  routePut(route); routeInLog(route);
  return route;
};
let routesBusy = false, routesAt = 0;
const routesRound = async (now = false) => {
  if (!routesOn() || routesBusy || document.hidden || !navigator.onLine || view.editDay || typingDay()) return;
  if (!now && Date.now() - routesAt < (routesKept().on ? 20000 : 600000)) return;
  routesBusy = true; routesAt = Date.now();
  const from = ROUTES_KEY(), was = JSON.stringify([routesKept().on, routesKept().used, routesKept().at]);
  try {
    const response = await routesAsk({ since: routesKept().at });
    if (!response.ok || from !== ROUTES_KEY()) return;
    const { on, used, waiting, routes, gone, at } = await response.json(), kept = routesKept();
    Object.assign(kept, { on, used, at });
    for (const route of routes) routePut(route);
    if (gone.length) kept.list = kept.list.filter((one) => !gone.includes(one.id));
    routesSave();
    const came = [];
    for (const id of waiting) {
      const file = await routesAsk({ action: 'file', id }); if (!file.ok || from !== ROUTES_KEY()) continue;
      const route = await routeTaken(await file.text(), id).catch(() => null);
      if (route && !route.had) came.push(route); else if (!route) await routesAsk({ action: 'gone', id }); /* nothing in it that can be drawn */
    }
    if (came.length && !view.toast) { view.toast = { kind: 'ask', title: `${routeSay(came[0])} ${came.length > 1 ? `and ${came.length - 1} more are` : 'is'} here`, no: { label: 'Close', action: 'dismiss-toast' }, act: { label: 'See the route', action: 'route-see' }, route: came[0].id }; clearTimeout(view.toastTimer); view.toastTimer = setTimeout(clearToast, 12000); }
    if (came.length || was !== JSON.stringify([on, used, at])) renderSoon();
  } catch { /* the next round */ } finally { routesBusy = false; }
};
setTimeout(() => routesRound(), 3500);
setInterval(() => routesRound(), 60000);
window.addEventListener('online', () => routesRound());
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(() => routesRound(), 900); });
// A GPX you drop in or choose yourself lands the same way (an older hike, downloaded from Strava's website).
const routeFiles = (files) => {
  const mine = routesOn() ? files.filter((file) => /\.gpx$/i.test(file.name)) : [];
  if (!mine.length) return files;
  (async () => {
    const came = []; let failed = '';
    for (const file of mine) { try { const route = await routeTaken(await file.text()); if (route) came.push(route); else failed = `There is no route in ${file.name}.`; } catch { failed = navigator.onLine ? 'That didn’t go through. Try again in a moment.' : 'You’re offline. Add it again when you are back.'; } }
    view.status = failed;
    if (came.length) { clearTimeout(view.toastTimer); view.toast = { kind: 'ask', title: `${routeSay(came[0])} ${came[0].had ? 'was here already' : 'is here'}`, no: { label: 'Close', action: 'dismiss-toast' }, act: { label: 'See the route', action: 'route-see' }, route: came[0].id }; view.toastTimer = setTimeout(clearToast, 12000); }
    render();
  })();
  return files.filter((file) => !mine.includes(file));
};

/* ---------- on the day ---------- */
// One that lands while its day is open waits until you open that day again, so nothing under your finger moves.
const routesOpen = new Map();
const dayRoutes = (date) => {
  const all = routesOn() ? routesKept().list.filter((route) => route.date === date) : [];
  if (!routesOpen.has(date)) routesOpen.set(date, new Set(all.map(({ id }) => id)));
  return all.filter(({ id }) => routesOpen.get(date).has(id)).reverse();
};
const routeShape = (route) => { const all = routeLines(route).flat().map(mapSpot), xs = all.map(({ x }) => x), ys = all.map(({ y }) => y), [left, right, top, low] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; return { left, top, wide: Math.max(1e-9, right - left), tall: Math.max(1e-9, low - top) }; };
const ROUTE_ROOM = 34; /* px round the way, where the map goes up in smoke */
const routeMap = (route) => {
  const lines = routeLines(route); if (!lines.length) return '';
  const { left, top, wide, tall } = routeShape(route), k = 1000 / Math.max(wide, tall), high = Math.round(Math.max(150, Math.min(250, 300 * tall / wide))), put = ({ lat, lon }) => { const { x, y } = mapSpot({ lat, lon }); return `${((x - left) * k).toFixed(1)} ${((y - top) * k).toFixed(1)}`; }, way = lines.map((line) => `M${line.map(put).join('L')}`).join('');
  const inside = `<route-map data-route="${esc(route.id)}" style="height:${high}px"><svg viewBox="0 0 ${(wide * k).toFixed(1)} ${(tall * k).toFixed(1)}" aria-hidden="true"><path class="routeUnder" d="${way}"/><path d="${way}"/></svg></route-map>`, says = `${routeSay(route)} on the map`;
  return earthOn() ? `<button class="dayRoute" data-earth="${route.date}" data-trip="route-${esc(route.id)}" aria-label="${esc(says)}">${inside}</button>` : `<div class="dayRoute" role="img" aria-label="${esc(says)}">${inside}</div>`;
};
// Under the row they belong to: the first of its kind that day.
const routesUnder = (session, parts, index) => {
  const first = parts.findIndex((part) => routeKin(part.name, parts[index].name)), mine = first === index ? dayRoutes(session.date).filter((route) => routeKin(route.kind, parts[index].name)) : [];
  return mine.length ? `<div class="dayRoutes">${mine.map(routeMap).join('')}<button class="textBtn routeAdd" data-note-file="day-${session.date}">+ Picture or video</button></div>${session.note ? '' : dayPictures(session.date)}` : '';
};
const friendRoutesUnder = (friend, day, name) => friendRoutes(friend).filter((route) => route.date === day.date && routeKin(route.kind, name)).map(routeMap).join('');

// The streets under the way: the map's own squares, drawn see-through so the page is the ground, and gone in smoke before any edge.
const routePictures = new Map();
const smokeOut = (ink, wide, high) => {
  const veil = document.createElement('canvas'), k = 0.25, w = Math.round(wide * k), h = Math.round(high * k), pen = veil.getContext('2d'); veil.width = w; veil.height = h;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const puff = (x, y, r, strong) => { const soft = pen.createRadialGradient(x, y, 0, x, y, r); for (const [at, left] of [[0, 1], [0.35, 0.8], [0.7, 0.25], [1, 0]]) soft.addColorStop(at, `rgb(0 0 0 / ${left * strong})`); pen.fillStyle = soft; pen.fillRect(x - r, y - r, r * 2, r * 2); };
  const far = h * 0.34;
  for (let x = far; x <= w - far; x += far * 0.5) puff(x, h / 2, far * 1.25, 0.75);
  for (let i = 0; i < 46; i += 1) { const r = h * (0.16 + 0.16 * rnd()); puff(r + rnd() * (w - r * 2), r + rnd() * (h - r * 2), r, 0.5); }
  ink.save(); ink.setTransform(1, 0, 0, 1, 0, 0); ink.globalCompositeOperation = 'destination-in'; ink.globalAlpha = 1; ink.imageSmoothingQuality = 'high'; ink.drawImage(veil, 0, 0, ink.canvas.width, ink.canvas.height); ink.restore();
};
const routePicture = async (route, wide, high) => {
  const sharp = Math.min(2, devicePixelRatio || 1), { left, top, wide: w, tall: h } = routeShape(route), scale = Math.min((wide - ROUTE_ROOM * 2) / w, (high - ROUTE_ROOM * 2) / h), x0 = left + w / 2 - wide / 2 / scale, y0 = top + h / 2 - high / 2 / scale;
  const z = Math.max(SQUARE_FAR, Math.min(SQUARE_DEEP, Math.ceil(Math.log2(scale / 420)))), n = 2 ** z, side = scale / n, need = [];
  for (let y = Math.floor(y0 * n); y <= Math.floor((y0 + high / scale) * n); y += 1) for (let x = Math.floor(x0 * n); x <= Math.floor((x0 + wide / scale) * n); x += 1) need.push([x, y]);
  const canvas = document.createElement('canvas'), ink = canvas.getContext('2d'); canvas.width = Math.round(wide * sharp); canvas.height = Math.round(high * sharp); ink.scale(sharp, sharp); ink.imageSmoothingQuality = 'high';
  let all = true;
  for (const [x, y] of need) { const got = await streetsAsk({ z, x, y, bare: true }); if (!got?.picture) { all = false; continue; } ink.drawImage(got.picture, (x / n - x0) * scale, (y / n - y0) * scale, side, side); got.picture.close(); }
  smokeOut(ink, wide, high);
  return { canvas, all };
};
customElements.define('route-map', class extends HTMLElement {
  connectedCallback() { this.watch = new ResizeObserver(() => this.draw()); this.watch.observe(this); }
  disconnectedCallback() { this.watch?.disconnect(); }
  async draw() {
    const wide = Math.round(this.clientWidth), high = Math.round(this.clientHeight), route = routeBy(this.dataset.route), key = `${this.dataset.route}|${wide}|${high}`;
    if (!wide || !route || this.drawn === key) return;
    this.drawn = key;
    const ready = routePictures.get(key); let made = ready;
    if (!made) { const work = routePicture(route, wide, high); made = await work.catch(() => null); if (made?.all) { routePictures.set(key, made); if (routePictures.size > 24) routePictures.delete(routePictures.keys().next().value); } }
    if (!made || !this.isConnected || this.drawn !== key) return;
    const sheet = document.createElement('canvas'); sheet.width = made.canvas.width; sheet.height = made.canvas.height; sheet.getContext('2d').drawImage(made.canvas, 0, 0);
    sheet.setAttribute('aria-hidden', 'true'); this.querySelector('canvas')?.remove(); this.prepend(sheet);
    if (!ready) { sheet.style.opacity = 0; nextFrames(1, () => { sheet.style.opacity = ''; }); }
    if (!made.all) setTimeout(() => { if (this.isConnected && this.drawn === key) { this.drawn = ''; this.draw(); } }, 20000);
  }
});

/* ---------- on the map (a pick on the Earth, 23-earth.js) ---------- */
const routeStrava = (route) => {
  if (route.link) return route.link;
  /* the link you copied in Strava and put in that day's note */
  const words = [sessionFor(route.date)?.note || '', ...dayNotesOf(route.date).map((note) => note.text)].join(' ');
  return /https:\/\/(?:www\.)?(?:strava\.com\/activities\/\d+|strava\.app\.link\/[\w-]+)/.exec(words)?.[0] || '';
};
const routePick = (id) => {
  const route = routeBy(id.replace(/^route-/, '')); if (!route) return null;
  const lines = routeLines(route), all = lines.flat(); if (!all.length) return null;
  return { route, lines, own: !route.whose, title: route.whose ? `${route.whose}, ${route.kind}` : route.kind, trips: [{ id: `route-${route.id}`, from: route.date, to: route.date, legs: [], stops: [] }], points: all.map(({ lat, lon }) => ({ lat, lon, name: '' })) };
};
const routeCam = (pick) => camFit(pick.points, STREET_LEVEL, 0, earth.box.querySelector('.earthStage').offsetHeight - 40);
const routeWords = ({ route, own }) => {
  const link = own ? routeStrava(route) : '', minutes = Math.round(route.s / 60), facts = [humanMeters(route.m), ...(minutes ? [minutes >= 60 ? clockMinutes(minutes) : humanMinutes(minutes)] : []), ...(route.up >= 10 ? [`${route.up} m up`] : [])];
  return `<section class="tripOne"><button class="tripWhen" data-trip-day="${route.date}" aria-label="${dayMonth(route.date)}, see the day"><span class="num">${EARTH_DATE.format(new Date(`${route.date}T00:00Z`)).replace(',', '')} · ${facts.join(' · ')}</span>${ICONS.chevRight}</button>
    ${own ? dayPictures(route.date) : ''}${own ? `<div class="routeActs"><button class="textBtn" data-note-file="day-${route.date}">+ Picture or video</button><a class="textBtn" href="${esc(link || 'https://www.strava.com/dashboard')}" target="_blank" rel="noopener">${link ? 'Open in Strava' : 'Open Strava'}</a><button class="textBtn" data-route-do="gone">${route.out ? 'Put back' : 'Delete route'}</button></div>` : '<p class="tripSaid">Without the first and last 500 m.</p>'}</section>`;
};
// The line itself, on the sheet over the streets. Where it began and ended only on your own.
const routeInk = (ink, colours) => {
  const { lines, own, balls } = earth.pick, put = (balls || (earth.pick.balls = lines.map((line) => line.map(earthBall)))).map((line) => line.map(earthPut));
  ink.save(); ink.lineJoin = ink.lineCap = 'round';
  for (const [wide, colour, strong] of [[8, '--room', 0.85], [4, '--clay', 1]]) { ink.lineWidth = wide; ink.strokeStyle = colours[colour]; ink.globalAlpha = earth.pick.route.out ? strong * 0.3 : strong; ink.beginPath(); for (const line of put) { let on = false; for (const at of line) { if (!at.front) { on = false; continue; } ink[on ? 'lineTo' : 'moveTo'](at.x, at.y); on = true; } } ink.stroke(); }
  if (own) for (const at of [put[0][0], put.at(-1).at(-1)]) if (at.front) { ink.globalAlpha = 1; ink.fillStyle = colours['--room']; ink.beginPath(); ink.arc(at.x, at.y, 8, 0, 7); ink.fill(); ink.fillStyle = colours['--onRoom']; ink.beginPath(); ink.arc(at.x, at.y, 5.5, 0, 7); ink.fill(); }
  ink.restore();
};

/* ---------- Settings: on, off, the address and how to set up the iPhone ---------- */
const routeDoorSays = () => {
  const { on, used, list } = routesKept();
  if (view.routeSaid) return view.routeSaid;
  if (!on) return 'Hikes, runs and rides from Strava land on their day, with the route.';
  const last = list[0];
  return last ? `Last route: ${routeSay(last)}, ${onDay(last.date)}` : used ? `Your phone got through at ${hourOf(used)}. No route yet.` : 'Waiting for your phone. Set it up below.';
};
const ROUTE_STEPS = ['In <b>Strava</b>: Settings, Manage Apps and Devices, Health. Turn on Send to Health.', 'Install <a href="https://apps.apple.com/app/workoutgpx/id6743941036" target="_blank" rel="noopener">WorkoutGPX</a> (free). Open it and allow workouts and routes.', 'In <b>Shortcuts</b>: Automation, +, App. Choose Strava, Is Closed and Run Immediately.', 'New Blank Automation. Add <b>Export Latest Workout</b> from WorkoutGPX.', 'Add <b>Get Contents of URL</b> and paste the address. Method: POST. Request Body: File. File: the workout above.', 'Open Strava, close it, and come back here.'];
const routesRow = () => {
  if (!routesOn()) return '';
  const { on } = routesKept(), address = kept(ROUTE_DOOR());
  return `<p class="section">Apple Health</p><div class="fxSettings setToggles"><button class="fxSet" role="switch" aria-checked="${on}" data-route-do="switch"><span class="fxSetText"><b>Routes from Strava</b><small>${esc(routeDoorSays())}</small></span><i class="fxSwitch" aria-hidden="true"></i></button>${on ? `<div class="row routeDoor">${address ? `<span class="muted">${esc(address)}</span><button class="textBtn" data-route-do="copy">${view.routeCopied ? 'Copied' : 'Copy'}</button>` : '<span class="muted">The address is on the device that made it</span><button class="textBtn" data-route-do="new">New address</button>'}</div><ol class="routeSteps">${ROUTE_STEPS.map((step) => `<li>${step}</li>`).join('')}</ol><p class="note">Only your phone should have this address. Switched off, it stops working. An older hike: download its GPX on strava.com and add it here as a file.</p>` : ''}</div>`;
};
const routeDoorSet = async (on) => {
  const keptNow = routesKept(), was = keptNow.on; keptNow.on = on; view.routeSaid = ''; view.routeCopied = false; render();
  try {
    const response = await routesAsk({ action: on ? 'open' : 'shut' }); if (!response.ok) throw new Error('no');
    keep(ROUTE_DOOR(), on ? (await response.json()).address : ''); routesKept().used = 0;
  } catch { routesKept().on = was; view.routeSaid = navigator.onLine ? 'That didn’t go through. Try again in a moment.' : 'You’re offline. Nothing changed.'; }
  routesSave(); render();
};
const routeGone = async () => {
  const { route } = earth.pick, out = !route.out;
  route.out = out; earthTold(); groundSoon();
  try {
    if (out) { const response = await routesAsk({ action: 'gone', id: route.id }); if (!response.ok) throw new Error('no'); const all = routesKept(); all.list = all.list.filter((one) => one.id !== route.id); routesSave(); }
    else { await routeSent(route, true); const { out: unused, ...whole } = route; routePut(whole); }
    renderSoon();
  } catch { route.out = !out; if (earth?.pick?.route === route) { earthTold(); groundSoon(); } }
};
document.addEventListener('click', (event) => {
  const hit = event.target.closest?.('[data-route-do], [data-action="route-see"]'); if (!hit) return;
  const does = hit.dataset.routeDo;
  if (!does) { event.stopImmediatePropagation(); const route = routeBy(view.toast?.route || ''); clearToast(); if (route) { routesOpen.delete(route.date); if (earthOn()) earthOpen(route.date, 0, `route-${route.id}`); } return; }
  if (does === 'switch') routeDoorSet(!routesKept().on);
  else if (does === 'new') routeDoorSet(true);
  else if (does === 'copy') navigator.clipboard.writeText(kept(ROUTE_DOOR())).then(() => { view.routeCopied = true; render(); setTimeout(() => { view.routeCopied = false; renderSoon(); }, 2000); }, () => {});
  else if (does === 'gone' && earth?.pick?.route) routeGone();
}, true);

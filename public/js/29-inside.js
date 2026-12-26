// Inside the brain (Marcus, 22 Dec): a small icon in the brain puts you in the middle of it. Turn the phone and you look around,
// swipe and you look around too (Marcus, 26 Dec), hold still and then push, or take a few steps, and you walk. /inside3d.js draws it, from the brain's own dots. Beta `brain`.
//
// The same note is always the same way in the room: the brain's front is north. One turn of the phone is two turns of the
// brain (TURN), so half a turn shows everything. It must be a whole number: only then is a direction in the room always the
// same place in the brain. Every note has two spots in the room, one opposite the other.
const TURN = 2, RISE = 1.4, HELD = 25; /* up and down: how much faster than the phone, and how far down it points when you hold it to read */
const INSIDE_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5V6A2.5 2.5 0 0 1 6 3.5h2.5M15.5 3.5H18A2.5 2.5 0 0 1 20.5 6v2.5M20.5 15.5V18a2.5 2.5 0 0 1-2.5 2.5h-2.5M8.5 20.5H6A2.5 2.5 0 0 1 3.5 18v-2.5"/><circle cx="12" cy="12" r="3.2"/></svg>';
const insideTool = () => (brainOn() ? `<button class="iconBtn b3dTool insideTool${inside ? ' on' : ''}" data-inside aria-pressed="${Boolean(inside)}" aria-label="${inside ? 'Back out of the brain' : 'Step inside your brain'}">${INSIDE_ICON}</button>` : '');
let inside = null, insideMade = null, insidePace = null; /* what is drawn is kept between visits */
const INSIDE_RAD = Math.PI / 180, turnGap = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), within = (v, most) => Math.max(-most, Math.min(most, v));

// ----- Which way the phone points -----
// From the sensor's three angles: the way the back of the phone looks (clockwise from the sensor's own zero), how high, and how it leans.
const phoneLooks = ({ alpha, beta, gamma }, screenAt = 0) => {
  const [a, b, g, s] = [alpha, beta, gamma, screenAt].map((deg) => deg * INSIDE_RAD), sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b), sg = Math.sin(g), cg = Math.cos(g), ss = Math.sin(s), cs = Math.cos(s);
  const x = [ca * cg - sa * sb * sg, cg * sa + ca * sb * sg, -cb * sg], y = [-cb * sa, ca * cb, sb], look = [-(cg * sa * sb + ca * sg), -(sa * sg - ca * cg * sb), -cb * cg];
  const up = [0, 1, 2].map((i) => ss * x[i] + cs * y[i]), right = cs * x[2] - ss * y[2], level = Math.hypot(look[0], look[1]), near = within(Math.max(0, (Math.abs(look[2]) - 0.75) / 0.22), 1), flat = -Math.sign(look[2]) * near * near * (3 - 2 * near);
  /* lying flat the back looks at the floor: then the top of the screen says which way */
  return { way: Math.atan2(look[0] + up[0] * flat, look[1] + up[1] * flat), high: Math.asin(within(look[2], 1)), lean: Math.atan2(right, up[2]) * Math.min(1, level * 2) };
};
// An iPhone's own angles start anywhere; its compass says where north is. That number is the phone's turn once its tilt is taken
// away (measured on an iPhone, AR-js-org/locar.js pull request 39), and it flips when the phone looks more than 45 degrees up.
const northOf = ({ alpha, beta, gamma, webkitCompassHeading: compass }) => { const b = beta * INSIDE_RAD / 2, g = gamma * INSIDE_RAD / 2; return -compass * INSIDE_RAD - alpha * INSIDE_RAD - 2 * Math.atan2(Math.sin(b) * Math.sin(g), Math.cos(b) * Math.cos(g)); };
// The gyroscope turns the view, smooth and at once. The compass only says where north is, slowly: indoors it wanders with every
// fridge and radiator, and that must never be seen as a jump.
const senseMade = () => ({ raw: null, north: null, sum: [0, 0], n: 0, from: 0, last: 0, off: 0, fast: 0 });
const senseNorth = (sense, sample, now, unsure = 0) => {
  if (sense.north === null || sense.n < 12) { sense.from ||= now; sense.n++; sense.sum[0] += Math.sin(sample); sense.sum[1] += Math.cos(sample); sense.north = Math.atan2(sense.sum[0], sense.sum[1]); sense.last = now; return; }
  const gap = turnGap(sample, sense.north), dt = Math.min(200, now - sense.last); sense.last = now;
  sense.off = Math.abs(gap) > 0.5 ? sense.off + dt : 0; /* wrong for three seconds on end: it really was wrong */
  const slow = sense.off > 3000 ? 1500 : now - sense.from < 3000 ? 1200 : unsure > 35 ? 40000 : 15000;
  sense.north += gap * (1 - Math.exp(-dt / slow));
};
/* a phone held sideways has the page turned back upright (html.turned), so the page's top is the phone's */
const screenAt = () => (document.documentElement.classList.contains('turned') ? 0 : screen.orientation?.angle ?? ((window.orientation || 0) + 360) % 360);
const insideTurned = (event) => {
  if (!inside || event.alpha === null || event.beta === null) return;
  const { sense } = inside, now = performance.now(), saw = phoneLooks(event, screenAt());
  const quick = sense.raw && now > sense.at ? Math.abs(turnGap(saw.way, sense.raw.way)) / (now - sense.at) * 1000 > 1 : false; /* the compass is behind while you turn */
  sense.raw = saw; sense.at = now;
  if (sense.absolute !== undefined) { if (!quick) senseNorth(sense, sense.absolute, now); sense.absolute = undefined; }
  else if (IPHONE_ASKS && event.webkitCompassHeading >= 0 && event.webkitCompassAccuracy >= 0 && saw.high < 35 * INSIDE_RAD && !quick) senseNorth(sense, northOf(event), now, event.webkitCompassAccuracy);
};
/* Android says it straight, in an event of its own: the same pose, counted from north. */
const insideNorth = (event) => { if (inside?.sense.raw && event.alpha !== null && event.absolute !== false) inside.sense.absolute = turnGap(inside.sense.raw.way, phoneLooks(event, screenAt()).way); };
const IPHONE_ASKS = typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';

// ----- Real steps -----
// A web page can't know where in the room you are, but it feels each step: three in a row, evenly, and every one takes you a little
// further the way you look.
const stepFelt = (walk, { x, y, z }, now) => {
  const pull = Math.hypot(x, y, z), dt = Math.min(100, now - (walk.last || now)); walk.last = now; walk.calm = walk.calm === undefined ? pull : walk.calm + (pull - walk.calm) * (1 - Math.exp(-dt / 400)); walk.now = (walk.now || 0) + (pull - walk.calm - (walk.now || 0)) * (1 - Math.exp(-dt / 37));
  if (walk.now < -0.5) walk.low = true;
  if (!walk.low || walk.now < 0.8) return false;
  walk.low = false; const gap = now - (walk.at || 0); walk.at = now;
  walk.row = gap > 300 && gap < 1000 ? (walk.row || 0) + 1 : 0;
  return walk.row >= 2;
};
const insideFelt = ({ accelerationIncludingGravity: pull }) => { if (inside && pull && pull.x !== null && stepFelt(inside.walk, pull, performance.now())) insideMove(0.0075, 0, true); };

// ----- Walking -----
const ROOM_AT = [0, 0.822, -0.010], ROOM = [0.050, 0.044, 0.074]; /* as far as you get: just inside the dust */
const insideAhead = (level) => { const { turn, up } = inside.view, rise = level ? 0 : up; return [-Math.sin(turn) * Math.cos(rise), Math.sin(rise), Math.cos(turn) * Math.cos(rise)]; };
const insideMove = (ahead, aside, level = false) => { const way = insideAhead(level), { turn } = inside.view, side = [-Math.cos(turn), 0, -Math.sin(turn)]; for (let i = 0; i < 3; i++) inside.glide[i] += way[i] * ahead + side[i] * aside; };

// ----- The names -----
// Every note has its short name by its dot, those in the middle of what you see first; the parts have theirs. A name that is there stays
// until it has to go, so nothing flickers.
const insideNames = () => {
  const { box, made } = inside, names = box.querySelector('.insideNames'), spots = made.beads.geometry.getAttribute('position'), ids = made.beadIds(), known = new Map(brainNotes().map((note) => [note.id, note]));
  names.textContent = ''; inside.ids = ids; inside.list = [];
  BRAIN_PARTS.forEach((part, index) => { const { x, y, z } = made.centre[index], sides = part.id === 'memories' ? [x, -x] : part.id === 'training' ? [0] : [x]; for (const side of sides) inside.list.push({ part: index, name: part.name, at: [side, y, z] }); });
  ids.forEach((id, i) => { const note = known.get(id); inside.list.push({ note: id, part: note ? partOf(note.place) : 0, name: note && !note.locked && !note.done ? shortName(note.text) : '', at: [spots.getX(i), spots.getY(i), spots.getZ(i)] }); });
  for (const one of inside.list) { if (!one.name) continue; one.tag = document.createElement('span'); one.tag.textContent = one.name; if (!one.note) { one.tag.className = 'part'; one.tag.style.setProperty('--place', `var(${BRAIN_PARTS[one.part].color})`); } names.appendChild(one.tag); }
  for (const one of inside.list) if (one.tag) { one.wide = one.tag.offsetWidth; one.tall = one.tag.offsetHeight; }
  inside.laid = 0;
};
const insideLaid = () => {
  const { list, wide } = inside, sel = insideLit(), taken = [], most = desktopQuery.matches ? 22 : 13, end = inside.low, edge = desktopQuery.matches ? wide - Math.min(356, wide * 0.26 + 16) - 66 : wide; /* the list stands on the right */
  let count = 0;
  const seen = list.filter((one) => one.tag && one.spot && one.spot.off < 0.55 && one.spot.y > 64 && one.spot.y < end && (sel === null || one.part === sel)).map((one) => ({ one, score: one.spot.off - (one.on ? 0.14 : 0) - (one.note ? 0 : 0.2) - (one.note && one.note === (peek || view.brain).note ? 1 : 0) })).sort((a, b) => a.score - b.score);
  const now = new Set();
  for (const { one } of seen) {
    if (count >= most) break;
    const sides = one.note ? [[14, -one.tall / 2], [-14 - one.wide, -one.tall / 2]] : [[-one.wide / 2, -one.tall / 2]];
    if (one.on && one.dx === sides[1]?.[0]) sides.reverse();
    for (const [dx, dy] of sides) {
      const x = one.spot.x + dx, y = one.spot.y + dy, area = [x - 5, y - 3, x + one.wide + 5, y + one.tall + 3];
      if (area[0] < 4 || area[2] > edge - 4 || area[3] > end || taken.some((other) => area[0] < other[2] && area[2] > other[0] && area[1] < other[3] && area[3] > other[1])) continue;
      if (one.on && one.dx !== dx) break; /* it goes away and comes back on the other side, never jumps over */
      one.dx = dx; one.dy = dy; taken.push(area); now.add(one); count++; break;
    }
  }
  for (const one of list) if (one.tag && Boolean(one.on) !== now.has(one)) { one.on = now.has(one); one.tag.classList.toggle('on', one.on); one.gone = one.on ? 0 : performance.now(); }
};

// ----- Looking around with a finger -----
// The finger turns the view itself. With the phone in the room it comes on top of where the phone points, so both work at once.
const insideTilt = () => within((inside.sense.raw.high + HELD * INSIDE_RAD) * RISE, 1.54);
const insideWay = () => TURN * (inside.sense.raw.way - (inside.sense.north ?? 0));
const insideSwipe = (turn, up) => {
  const { view: at, swiped, sense } = inside, was = at.up;
  at.turn += turn; at.up = within(at.up + up, 1.54);
  if (sense.raw) { swiped[0] += turn; swiped[1] = within(insideTilt() + swiped[1] + at.up - was, 1.54) - insideTilt(); }
};
const insideCoast = (ms) => { const { spin, push } = inside; if (push || Math.abs(spin[0]) + Math.abs(spin[1]) <= 0.00001) return; insideSwipe(spin[0] * ms, spin[1] * ms); for (const i of [0, 1]) spin[i] *= Math.exp(-ms / 260); };

// Back to what you saw first, when you swipe back past the first part: the middle of the brain, straight ahead (with the phone in the
// room: where it points), nothing nearer or wider. Your own finger wins.
const insideHome = () => insideTrip({ eye: [0, 0.812, -0.012], turn: inside.sense.raw ? insideWay() : 0, up: inside.sense.raw ? insideTilt() : 0, fit: { zoom: 1, lift: 0 } });

// ----- One picture after the other -----
const insideTick = (now) => {
  if (!inside) return;
  if (!view.brain || earth || inside.art.lost()) { insideGone(); return; } /* lost: the phone took its graphics away, the brain from outside is still there */
  inside.frame = requestAnimationFrame(insideTick);
  const { art, sense, view: at, glide, eye, push } = inside, gap = inside.was ? now - inside.was : 16, ms = Math.min(50, gap), soft = (to) => 1 - Math.exp(-ms / to); inside.was = now;
  if (gap > 1 && gap < 1000) { insidePace.n++; insidePace.sum += gap; insidePace.worst = Math.max(insidePace.worst, gap); if (gap > 25) { insidePace.slow++; inside.late++; } else inside.late = Math.max(0, inside.late - 0.2); }
  if (inside.late > 10 && inside.sharp > 1.25) { inside.late = 0; inside.sharp = Math.max(1.25, inside.sharp - 0.5); insideSize(); } /* a slow phone gets fewer pixels, never a slow turn */
  if (inside.go) insideGoing(ms); inside.lit = insideLit();
  inside.made.tripLight(ms, Boolean(inside.go?.way));
  if (sense.raw) {
    const { swiped } = inside; insideCoast(ms);
    if (inside.joins) { if (sense.n >= 12 || now - inside.joins > 700) inside.joins = 0; swiped[0] = at.turn - insideWay(); swiped[1] = at.up - insideTilt(); } /* switched on in here (insideMotion): it goes on from what you see, once the compass has settled */
    const turn = insideWay() + swiped[0], up = within(insideTilt() + swiped[1], 1.54);
    if (!inside.aimed) { inside.aimed = true; at.turn = turn; at.up = up; at.roll = sense.raw.lean; }
    at.turn += turnGap(turn, at.turn) * soft(45); at.up += (up - at.up) * soft(45); at.roll += (sense.raw.lean - at.roll) * soft(70);
  } else {
    if (inside.face) { const { turn, up } = inside.face, k = soft(260); at.turn += turnGap(turn, at.turn) * k; at.up += (up - at.up) * k; if (Math.abs(turnGap(turn, at.turn)) + Math.abs(up - at.up) < 0.004) inside.face = null; }
    if (at.roll) at.roll = Math.abs(at.roll) < 0.002 ? 0 : at.roll * (1 - soft(160)); /* switched off: upright */
    if (inside.keyTurn) at.turn += inside.keyTurn * ms / 1000 * 1.6;
    insideCoast(ms);
  }
  /* a finger held away from where it landed: you walk that way for as long as it is there, and glide to a stop */
  const pace = push?.walks ? [within((push.y0 - push.y) / 80, 1), within((push.x - push.x0) / 80, 1)] : [inside.keyWalk || 0, 0];
  for (const i of [0, 1]) inside.pace[i] += (pace[i] - inside.pace[i]) * soft(160);
  if (Math.abs(inside.pace[0]) + Math.abs(inside.pace[1]) > 0.001) insideMove(inside.pace[0] * 0.042 * ms / 1000, inside.pace[1] * 0.034 * ms / 1000);
  const k = soft(140); for (let i = 0; i < 3; i++) { eye[i] += glide[i] * k; glide[i] *= 1 - k; }
  const far = Math.hypot(...eye.map((v, i) => (v - ROOM_AT[i]) / ROOM[i])); if (far > 1) for (let i = 0; i < 3; i++) eye[i] = ROOM_AT[i] + (eye[i] - ROOM_AT[i]) / far;
  if (inside.fly) { let left = 0; for (let i = 0; i < 3; i++) { const to = inside.fly[i] - eye[i]; eye[i] += to * soft(320); left += Math.abs(to); } if (left < 0.0004) inside.fly = null; }
  insideFrame(ms);
  const { note } = peek || view.brain, sel = insideLit(), over = inside.push ? -1 : inside.over ?? -1, U = art.U, light = (list, i, to) => { list[i] += (to - list[i]) * soft(200); };
  for (let i = 0; i < 9; i++) light(U.uSel.value, i, sel === i || (i === 8 && sel === 6) ? 1 : over === i || (i === 8 && over === 6) ? 0.55 : 0);
  U.uAny.value += ((sel !== null ? 1 : over >= 0 ? 0.3 : 0) - U.uAny.value) * soft(200); U.uPick.value = inside.go?.way && inside.go.u < 0.75 ? inside.go.way.a : note ? inside.made.beadIds().indexOf(note) : -1; U.uLive.value = inside.made.BU.uLive.value;
  if (inside.paris) { const u = (now - inside.paris.from) / PARIS_MS; U.uParis.value[inside.paris.part] = u >= 1 ? 0 : Math.min(1, u * 9) * (1 - within(Math.max(0, (u - 0.72) / 0.28), 1)); if (u >= 1) inside.paris = null; }
  art.aim(at.turn, at.up, at.roll, eye); art.draw((now - inside.from) / 1000 % 3600 + 20);
  if (inside.ids !== inside.made.beadIds() || inside.stamp !== view.brainNotes.length) { inside.stamp = view.brainNotes.length; insideNames(); }
  for (const one of inside.list) one.spot = art.spot(...one.at);
  if (now - inside.laid > 130) { inside.laid = now; const panel = document.documentElement.classList.contains('insideOpen') && !desktopQuery.matches && document.querySelector('.brainOne'); inside.low = insideTop(panel || document.querySelector('.dock .prompt')) - 6; insideLaid(); }
  for (const one of inside.list) if (one.tag && (one.on || now - one.gone < 240) && one.spot) one.tag.style.transform = `translate3d(${(one.spot.x + one.dx).toFixed(1)}px,${(one.spot.y + one.dy).toFixed(1)}px,0)`;
};
const insideTop = (element) => { const at = element?.getBoundingClientRect(); return at?.width ? Math.min(earthPoint({ clientX: at.left, clientY: at.top })[1], earthPoint({ clientX: at.right, clientY: at.bottom })[1]) : inside.high; };
const insideParis = (part) => { if (inside) inside.paris = { part, from: performance.now() }; };
const insideSize = () => { const { clientWidth: w, clientHeight: h } = inside.box; if (!w || !h) return; inside.wide = w; inside.high = h; inside.art.size(w, h, inside.sharp); };

// ----- A finger, a mouse, the arrows -----
const insideHit = (x, y) => {
  const near = inside.list.filter((one) => one.spot && one.spot.off < 0.7), name = near.find((one) => one.on && x > one.spot.x + one.dx - 6 && x < one.spot.x + one.dx + one.wide + 6 && y > one.spot.y + one.dy - 9 && y < one.spot.y + one.dy + one.tall + 9);
  if (name) return name;
  return near.filter((one) => one.note).map((one) => ({ one, far: Math.hypot(one.spot.x - x, one.spot.y - y) })).filter(({ far }) => far < 26).sort((a, b) => a.far - b.far)[0]?.one || null;
};
// ----- A trip -----
// Every way from one place to another in here is this one (Marcus, 26 Dec: "when inside the mind, you travel from, let's say, the
// movement area, the green one, to do, make it turn around clearly"): along the line to a linked note, to a dot, and to a zone by a
// swipe, the list or the guide. It sets off softly, the part you leave stays lit, you see the whole turn, by the short way, and the part
// you come to lights up as it comes into view. The further round, the longer, never longer than it takes to see. It is added to the
// view as a swipe is, so with the phone in the room both work at once. A finger on the way ends it where you are.
// Where a trip ends, in one place: a part whole over its name, a note a little closer, looking at it.
const insideLit = () => (inside.go && inside.go.e < 0.5 ? inside.go.home : peek ? peek.part : view.brain.sel); /* the part that is lit: on the way the one you leave, then the one you come to */
const insideSeat = ({ at, part, note }) => {
  inside.side = Math.sign(at[0]) || 1;
  if (!note && !desktopQuery.matches) { const { eye, look, fit } = insideWhole(part); return { eye, ...look, fit }; } /* a part: the whole of it */
  const eye = ROOM_AT.map((v, i) => v + (at[i] - v) * 0.3); return { eye, ...insideToward(at.map((v, i) => v - eye[i])), fit: desktopQuery.matches ? null : {} };
};
const insideStop = () => { inside.go = inside.fly = inside.face = null; };
const insideTrip = (seat, line = null) => {
  const { view: at, made } = inside, { Vector3 } = body3d.brainMade().THREE; insideStop(); inside.spin = [0, 0]; inside.glide = [0, 0, 0]; inside.fit = seat.fit;
  let by = turnGap(seat.turn, at.turn); const rise = seat.up - at.up;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { insideSwipe(by, rise); inside.eye = [...seat.eye]; insideFrame(Infinity); inside.box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); return; } /* less motion: no flight, you are there */
  if (line && Math.abs(by) > 2.2) { /* nearly behind you: round on the side the light takes */
    const spot = new Vector3(), way = (k) => { const { x, z } = line.way.at(k / 12, spot); return Math.atan2(ROOM_AT[0] - x, z - ROOM_AT[2]); }; let round = 0; for (let k = 0; k < 12; k++) round += turnGap(way(k + 1), way(k));
    if (round * by < 0) by -= Math.sign(by) * 2 * Math.PI;
  }
  const far = Math.hypot(by, rise);
  inside.go = { ...line, seat, by, rise, e: 0, u: 0, ms: line ? Math.min(2000, 1250 + 260 * far) : Math.min(1700, 560 + 380 * far), start: [...inside.eye], turn: at.turn, up: at.up, lean: [0, 0], off: [0, 0], home: inside.lit ?? null, sel: view.brain.sel, spot: new Vector3(), behind: new Vector3(), ids: made.beadIds() };
  if (line) { made.BU.uGo.value = 0; made.BU.uGoE.value.set(line.way.a, line.way.b); }
};
const insideTravel = (from, to) => {
  const { made } = inside, way = made.wayOf(from, to), at = way?.at(1, new (body3d.brainMade().THREE.Vector3)()).toArray();
  if (at) insideTrip(insideSeat({ at, note: to }), { way, from, to }); else insideFly(view.brain.sel, to);
};
const insideGoing = (ms) => {
  const { go, made, eye } = inside;
  if (go.sel !== view.brain.sel || inside.push || inside.keyTurn || inside.keyWalk) { insideStop(); return; }
  if (go.way && go.ids !== made.beadIds()) { const way = made.wayOf(go.from, go.to); go.ids = made.beadIds(); go.way = way; if (way) made.BU.uGoE.value.set(way.a, way.b); } /* a note saved while you are on your way: you go on */
  go.u = Math.min(1, go.u + ms / go.ms);
  const e = go.u * go.u * (3 - 2 * go.u); insideSwipe(go.by * (e - go.e), go.rise * (e - go.e)); go.e = e;
  const to = go.start.map((v, i) => v + (go.seat.eye[i] - v) * e);
  if (go.way) { /* you run a little behind the light, out to the line in the middle of the trip */
    made.BU.uGo.value = e; const late = go.way.at(Math.max(0, e - 0.2), go.behind).toArray(), out = 0.28 * Math.sin(Math.PI * go.u); for (let i = 0; i < 3; i++) to[i] += (late[i] - to[i]) * out;
    /* on a long way round the light can run out of sight: you lean after it, and are back on your way before you arrive */
    const [x, y, z] = go.way.at(e, go.spot).toArray().map((v, i) => v - to[i]), left = within(Math.max(0, (1 - go.u) / 0.45), 1), back = left * left * (3 - 2 * left);
    [turnGap(Math.atan2(-x, z), go.turn + go.by * e), Math.atan2(y, Math.hypot(x, z)) - go.up - go.rise * e].forEach((v, i) => { go.off[i] += (Math.sign(v) * within(Math.max(0, Math.abs(v) - (i ? 0.6 : 0.4)), 0.55) - go.off[i]) * (1 - Math.exp(-ms / 240)); });
    const lean = go.off.map((v) => v * back);
    insideSwipe(lean[0] - go.lean[0], lean[1] - go.lean[1]); go.lean = lean;
  }
  for (let i = 0; i < 3; i++) eye[i] = to[i];
  if (go.u >= 1) inside.go = null;
};
// No name or note under the finger: the part it landed on (Marcus, 25 Dec: the section itself, not only its text). It is the part whose
// dust you see there, most of it and brightest. Memories stands in front of
// its neighbours with fewer dots, so each counts for more. The dots lie in an order where the first third is spread as evenly as all of them.
const TAP_REACH = 44;
const insideSection = (x, y) => {
  const { art, made } = inside, { geometry } = made.grain, at = geometry.getAttribute('position').array, kinds = geometry.getAttribute('aR').array, open = geometry.getAttribute('aO'), sum = new Array(9).fill(0);
  for (let i = 0, end = Math.ceil(kinds.length / 3); i < end; i++) {
    const spot = art.spot(at[i * 3], at[i * 3 + 1], at[i * 3 + 2]);
    if (!spot || Math.abs(spot.x - x) > TAP_REACH || Math.abs(spot.y - y) > TAP_REACH) continue;
    const part = Math.floor(kinds[i]) % 16, far = Math.hypot(spot.x - x, spot.y - y);
    if (far < TAP_REACH) sum[part] += Math.exp(-((far / 18) ** 2)) * (0.3 + open.getX(i)) * (part === 7 ? 2.5 : 1) * Math.min(1, 0.066 / spot.far);
  }
  sum[6] += sum[8]; sum[8] = 0;
  const most = Math.max(...sum);
  return most > 0 ? sum.indexOf(most) : null;
};
const insideTap = (x, y) => {
  const { activeElement: at } = document;
  if (at?.matches?.('#draft, .bnText')) { at.blur(); if (!desktopQuery.matches) return; }
  const hit = insideHit(x, y);
  if (!hit) { /* the part itself: the view stays where it is. Tapped again it closes, there is no beside in here */
    const { sel, note } = view.brain, part = insideSection(x, y);
    if (part !== null && (part !== sel || note)) brainGo({ sel: part, note: null }); else if (sel !== null) brainGo({ sel: null, note: null });
    return;
  }
  const note = hit.note && view.brainNotes.find((one) => one.id === hit.note);
  if (note) brainTo(note); else brainGo({ sel: hit.part, note: null });
  if (inside.go) return; /* the way there turns you */
  insideFlyTo(hit);
};
// You turn to a part or a note and come closer to it (Marcus, 25 Dec). A part is shown whole, in the room over its name (Marcus, 26 Dec:
// "they don't show fully", "like you see everything"): from as close as it still fits, else a little wider. A part on both
// sides: the one nearer to where you look. It is a trip, wherever the phone points; your own finger, wheel or key wins.
const insideToward = ([a, b, c]) => ({ turn: Math.atan2(-a, c), up: within(Math.atan2(b, Math.hypot(a, c)), 1.5) });
/* the room for a part: under the cross's top edge, over the name in the list, clear of the sides */
const insideRoom = () => {
  const name = document.querySelector('.brainOne h2'), top = insideTop(document.querySelector('.body3dOver .body3dClose')) + 8, end = insideTop(name) - 10;
  return { wide: inside.wide - 20, high: Math.max(90, end - top), lift: inside.high / 2 - (top + end) / 2 };
};
/* a few hundred of a part's dots stand for all of it (they lie in an order that is even all over); of a part on both sides, those on the
   side you look at (`side` is -1 or 1) */
const insideDots = (part, side = inside.side) => {
  const both = BRAIN_PARTS[part].id === 'memories', key = both ? `${part}:${side}` : part, kept = (inside.made.zoneDots ||= {}); if (kept[key]) return kept[key];
  const { geometry } = inside.made.grain, at = geometry.getAttribute('position').array, kinds = geometry.getAttribute('aR').array, dots = [];
  for (let i = 0; i < kinds.length && dots.length < 400; i++) if (Math.floor(kinds[i]) % 16 === part && (!both || at[i * 3] * side > 0)) dots.push([at[i * 3], at[i * 3 + 1], at[i * 3 + 2]]);
  return (kept[key] = dots);
};
/* how a part looks from there: the direction that has it in the middle, and its size on the ball the picture is (inside3d.js) */
const insideSeen = (dots, eye) => {
  const middle = [0, 1, 2].map((m) => dots.reduce((sum, dot) => sum + dot[m], 0) / dots.length); let look = insideToward(middle.map((v, m) => v - eye[m])), size = null;
  for (let round = 0; round < 5; round++) {
    const st = Math.sin(look.turn), ct = Math.cos(look.turn), su = Math.sin(look.up), cu = Math.cos(look.up), xs = [], ys = [];
    for (const dot of dots) { const a = dot[0] - eye[0], b = dot[1] - eye[1], c = dot[2] - eye[2], far = Math.hypot(a, b, c) || 1, f = (-st * cu * a + su * b + ct * cu * c) / far; if (f < -0.6) continue; xs.push((-ct * a - st * c) / far / (1 + f)); ys.push((st * su * a + cu * b - ct * su * c) / far / (1 + f)); }
    const l = Math.min(...xs), r = Math.max(...xs), d = Math.min(...ys), u = Math.max(...ys), x = (l + r) / 2, y = (d + u) / 2; size = [r - l, u - d];
    if (Math.abs(x) + Math.abs(y) < 0.004) break;
    look = { turn: look.turn + 2 * Math.atan(x) / Math.max(0.3, cu), up: within(look.up + 2 * Math.atan(y), 1.5) };
  }
  return { look, size };
};
const insideWhole = (part) => {
  const dots = insideDots(part), room = insideRoom(), { whole } = inside.art, middle = [0, 1, 2].map((m) => dots.reduce((sum, dot) => sum + dot[m], 0) / dots.length); let best = null;
  for (let near = 0.3; near > -0.75; near -= 0.15) {
    const eye = ROOM_AT.map((v, m) => v + (middle[m] - v) * near), far = Math.hypot(...eye.map((v, m) => (v - ROOM_AT[m]) / ROOM[m])); if (far > 1) break;
    const seen = insideSeen(dots, eye), zoom = Math.min(1, room.wide / (seen.size[0] * whole), room.high / (seen.size[1] * whole));
    if (!best || zoom > best.fit.zoom + 0.01) best = { eye, look: seen.look, size: seen.size, fit: { size: seen.size, zoom } };
    if (zoom === 1) break;
  }
  return best;
};
/* the picture itself: how wide it is and where its middle stands, in the room there is now (the keyboard takes some) */
const insideFrame = (ms) => {
  const { fit } = inside; if (!fit) return;
  const open = document.documentElement.classList.contains('insideOpen'), k = 1 - Math.exp(-ms / 260), now = performance.now(); if (!fit.at || now - fit.at > 130) { fit.at = now; fit.room = fit.lift === undefined && open ? insideRoom() : null; } /* measured now and then, not in every picture */
  const { room } = fit;
  const lift = room ? room.lift : 0, zoom = fit.size && room ? Math.min(1, room.wide / (fit.size[0] * inside.art.whole), room.high / (fit.size[1] * inside.art.whole)) : 1;
  inside.lift += (lift - inside.lift) * k; inside.zoom += (zoom - inside.zoom) * k; inside.art.frame(inside.zoom, inside.lift);
};
const insideFlyTo = (one) => insideTrip(insideSeat(one));
/* the mouse resting on a row (30-hover.js) only glides there; with the phone in the room you turn to that yourself */
const insideGlide = (one) => {
  if (inside.sense.raw) return;
  const { eye, turn, up, fit } = insideSeat(one); inside.spin = [0, 0]; inside.glide = [0, 0, 0]; inside.fly = eye; inside.face = { turn, up }; inside.fit = fit;
};
const insideFly = (part, note = null, glide = false) => {
  const off = ({ at }) => Math.abs(turnGap(Math.atan2(-(at[0] - ROOM_AT[0]), at[2] - ROOM_AT[2]), inside.view.turn));
  const to = (note && inside.list.find((one) => one.note === note)) || inside.list.filter((one) => !one.note && one.part === part).sort((a, b) => off(a) - off(b))[0];
  if (to && glide) { if (!inside.go) insideGlide(to); } else if (to) insideFlyTo(to);
};
// The mouse over the room, no button down: the part it is on lifts, and its row in the list unfolds (30-hover.js).
let insideOverAt = 0;
const insideOver = (event, [x, y]) => {
  const now = performance.now(); if (event.pointerType !== 'mouse' || !desktopQuery.matches || now - insideOverAt < 100) return; insideOverAt = now;
  const part = (insideHit(x, y) || { part: insideSection(x, y) }).part ?? -1;
  if (part !== inside.over) { inside.over = part; brainOver(part); }
};
const insideOff = () => { if (inside && inside.over !== -1) { inside.over = -1; brainOver(-1); } };
const HOLD_WALKS = 300; /* ms: a finger that has been still this long pushes you, a swipe looks around */
const insideFinger = (event) => {
  const { type, pointerId: id, timeStamp: at } = event, [x, y] = earthPoint(event), { fingers } = inside; event.stopPropagation();
  if (type === 'pointerdown') {
    if (event.button > 0) return;
    event.currentTarget.setPointerCapture?.(id); fingers.set(id, { x, y }); insideStop(); inside.spin = [0, 0]; inside.fit = null;
    if (fingers.size === 1) inside.push = { id, x0: x, y0: y, x, y, at, moved: false, walks: false }; else { if (inside.push) { inside.push.moved = true; inside.push.walks = false; } inside.apart = 0; }
    return;
  }
  const finger = fingers.get(id), { push } = inside; if (!finger) { if (type === 'pointermove') insideOver(event, [x, y]); return; }
  if (type === 'pointermove') {
    const dx = x - finger.x, dy = y - finger.y; finger.x = x; finger.y = y;
    if (fingers.size > 1) { const [one, two] = [...fingers.values()], apart = Math.hypot(one.x - two.x, one.y - two.y); if (inside.apart) insideMove((apart - inside.apart) * 0.00028, 0); inside.apart = apart; insideHintOff(); return; } /* two fingers: apart is closer, as on a map */
    if (!push || push.id !== id) return;
    push.x = x; push.y = y;
    if (!push.moved && Math.hypot(x - push.x0, y - push.y0) > 8) { push.moved = true; push.walks = Boolean(inside.sense.raw || insideStill()) && at - push.at > HOLD_WALKS; if (push.walks) { push.x0 = x; push.y0 = y; } insideHintOff(); }
    if (push.moved && !push.walks) { const { roll } = inside.view, sr = Math.sin(roll), cr = Math.cos(roll), aside = dx * cr + dy * sr, down = dy * cr - dx * sr, rad = 2 / (inside.art.U.uView.value.x * inside.wide / 2), ms = Math.max(4, at - (push.last || at - 16)); insideSwipe(-aside * rad, down * rad); inside.spin = [within(-aside * rad / ms, 0.006), within(down * rad / ms, 0.006)]; push.last = at; }
    return;
  }
  fingers.delete(id); inside.apart = 0;
  if (push?.id !== id) return;
  inside.push = null;
  if (push.walks || at - (push.last || 0) > 90) inside.spin = [0, 0]; /* put down, not thrown */
  if (type === 'pointerup' && !push.moved && !veilBusy) insideTap(x, y);
};
const insideWheel = (event) => { event.preventDefault(); event.stopPropagation(); insideStop(); insideMove(within(-event.deltaY * (event.ctrlKey ? 6 : 1), 90) * 0.00012, 0); insideHintOff(); };
const insideKey = (event) => {
  const walk = { ArrowUp: 1, ArrowDown: -1 }[event.key] || 0, turn = { ArrowRight: 1, ArrowLeft: -1 }[event.key] || 0;
  if (!walk && !turn) return;
  if (event.type === 'keydown' && (event.target.closest?.('input, textarea, select, [contenteditable]') || event.metaKey || event.altKey || event.ctrlKey)) return;
  const on = event.type === 'keydown'; if (on) { event.preventDefault(); insideHintOff(); } event.stopImmediatePropagation();
  insideStop(); if (walk) inside.keyWalk = on ? walk : 0; else inside.keyTurn = on ? turn : 0;
};

// ----- In and out -----
const INSIDE_HINTS = 'exodia.insideHints2'; /* 2: a swipe looks around, so everyone sees the hint again */
const insideHint = () => {
  let shown = 0; try { shown = Number(localStorage.getItem(INSIDE_HINTS)) || 0; if (shown < 3) localStorage.setItem(INSIDE_HINTS, shown + 1); } catch { /* private mode */ }
  if (shown >= 3) return;
  const hint = inside.box.querySelector('.insideHint');
  hint.innerHTML = desktopQuery.matches ? 'Drag to look around<br>Scroll to walk' : inside.sense.raw ? 'Turn or swipe to look around<br>Hold, then push to walk' : insideStill() ? 'Swipe to look around<br>Hold, then push to walk' : 'Drag to look around<br>Two fingers to walk';
  hint.classList.add('on'); inside.hint = setTimeout(insideHintOff, 6000, true);
};
/* one line where the hint stands, for a moment */
const insideSays = (words) => { const hint = inside.box.querySelector('.insideHint'); clearTimeout(inside.hint); hint.textContent = words; hint.style.bottom = `${inside.high - inside.low + 12}px`; hint.classList.add('on'); inside.hint = setTimeout(insideHintOff, 1800, true); };
const insideHintOff = (now) => { if (inside?.hint) { clearTimeout(inside.hint); inside.hint = 0; setTimeout(() => inside?.box.querySelector('.insideHint').classList.remove('on'), now ? 0 : 700); } };
const insideBuild = async (made3) => {
  if (insideMade && insideMade.made === made3.made && !insideMade.art.lost()) return insideMade;
  const { makeInside } = await import('/inside3d.js'), canvas = document.createElement('canvas'), art = makeInside(made3.THREE, made3.made, canvas, getComputedStyle(document.documentElement).getPropertyValue('--room').trim());
  art.size(innerWidth, innerHeight, 1); await art.ready().catch(() => {}); art.aim(0, 0, 0, [0, 0.812, -0.012]); art.draw(0); /* everything on the graphics chip before you see it */
  return (insideMade = { art, canvas, made: made3.made });
};
const insideListen = (on, moves) => {
  const change = on ? 'addEventListener' : 'removeEventListener';
  if (moves) { window[change]('deviceorientation', insideTurned); window[change]('deviceorientationabsolute', insideNorth); window[change]('devicemotion', insideFelt); }
  else { window[change]('keydown', insideKey, true); window[change]('keyup', insideKey, true); window[change]('resize', insideResized); }
};
const insideResized = () => { if (inside?.box.isConnected) insideSize(); };
/* iPhone asks, and only from the tap itself; the same yes as Tilt's. */
const insideAsks = async () => {
  let moves = TILT_OK;
  if (moves && IPHONE_ASKS && !motionAllowed) { try { moves = await DeviceOrientationEvent.requestPermission() === 'granted'; motionAllowed ||= moves; } catch { moves = false; } }
  if (moves && typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) DeviceMotionEvent.requestPermission().catch(() => {});
  return moves;
};
// Tilt's button, in here (Marcus, 26 Dec: "you can also be inside the mind, but moving the phone does not move it. You can like toggle
// that off"): off, and only your finger looks around, steps don't walk either. This device remembers it, and then isn't asked for motion.
const INSIDE_STILL = 'exodia.insideStill';
const insideStill = () => { try { return localStorage.getItem(INSIDE_STILL) === '1'; } catch { return inside?.still || false; } };
const insideMotion = async () => {
  const mine = inside, on = !mine.moves; insideStop(); mine.spin = [0, 0];
  if (on && !await insideAsks()) { if (inside === mine) insideSays('Motion access is off for Exodia'); return; }
  if (inside !== mine || mine.moves === on) return;
  mine.moves = on; mine.still = !on; try { localStorage.setItem(INSIDE_STILL, on ? '0' : '1'); } catch { /* private mode: until you leave */ }
  mine.sense.raw = null; if (on) { mine.aimed = true; mine.joins = performance.now(); } insideListen(on, true);
  insideToolNow(); insideSays(on ? 'Moving the phone looks around' : 'Only your finger looks around');
};
const insideOpen = async () => {
  if (inside || veilBusy || !view.brain) return;
  const moves = !insideStill() && await insideAsks();
  const made3 = body3d?.brainMade?.();
  if (inside || veilBusy || !view.brain || !made3) return;
  document.activeElement?.blur?.();
  const box = document.createElement('div'); box.className = 'insideBox'; box.innerHTML = '<div class="insideNames" aria-hidden="true"></div><p class="insideHint"></p>';
  const mine = (inside = { box, made: made3.made, sense: senseMade(), walk: {}, view: { turn: 0, up: 0, roll: 0 }, eye: [0, 0.812, -0.012], glide: [0, 0, 0], pace: [0, 0], spin: [0, 0], swiped: [0, 0], fingers: new Map(), push: null, list: [], sharp: Math.min(devicePixelRatio || 1, 2), late: 0, zoom: 1, lift: 0, fit: null, side: 1, laid: 0, low: innerHeight, from: performance.now(), moves });
  if (moves) insideListen(true, true); /* it knows the way you face before the dark opens */
  const facing = async () => { for (let i = 0; moves && i < 14 && !(mine.sense.raw && mine.sense.n >= 12); i++) await new Promise((done) => setTimeout(done, 50)); };
  throughDark('in', () => insideEnter(mine), Promise.all([insideBuild(made3).then((one) => { mine.art = one.art; mine.canvas = one.canvas; }).catch(() => {}), facing()]));
};
const insideEnter = (mine) => {
  const over = document.querySelector('.body3dOver.on');
  if (inside !== mine) return;
  if (!mine.art || !view.brain || !over) { insideListen(false, true); inside = null; return; }
  handsStop(); tiltStop(); lookStop();
  insideListen(true, false);
  mine.box.prepend(mine.canvas); over.insertBefore(mine.box, over.querySelector('.body3dWho'));
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) mine.box.addEventListener(type, insideFinger);
  mine.box.addEventListener('pointerleave', insideOff);
  mine.box.addEventListener('wheel', insideWheel, { passive: false }); mine.box.addEventListener('click', (event) => event.stopPropagation());
  document.documentElement.classList.add('brainInside');
  body3d.pause(true); insidePace ||= { n: 0, slow: 0, worst: 0, sum: 0 };
  brainGo({ sel: null, note: null }); insideLook(); insideSize(); insideHint(); insideToolNow();
  insideTick(performance.now());
};
const insideToolNow = () => { document.querySelectorAll('.insideTool').forEach((tool) => { tool.outerHTML = insideTool(); }); document.querySelectorAll('.openTools .tiltTool').forEach((tool) => { tool.outerHTML = tiltTool(); }); };
// What is open is read under the brain on a phone, beside it on the computer: the brain's own list, with all it does.
const insideLook = () => { if (view.brain && view.brain.sel !== null) insideHintOff(true); document.documentElement.classList.toggle('insideOpen', Boolean(inside && view.brain && view.brain.sel !== null)); };
const insideGone = () => {
  if (!inside) return;
  const { box, frame, hint, art } = inside; art?.size(2, 2, 1); /* its large picture gives the phone its memory back */ cancelAnimationFrame(frame); clearTimeout(hint); insideListen(false, true); insideListen(false, false);
  inside.made.BU.uGoK.value = 0; inside.made.BU.uGoE.value.set(-9, -9); box.remove(); inside = null;
  document.documentElement.classList.remove('brainInside', 'insideOpen');
  body3d?.pause?.(Boolean(earth)); insideToolNow();
};
const insideClose = () => { if (inside && !veilBusy) throughDark('out', () => { insideGone(); if (view.brain) brainShow(); }); };
document.addEventListener('click', (event) => {
  if (!event.target.closest?.('[data-inside]')) return;
  event.preventDefault(); event.stopImmediatePropagation();
  if (inside) insideClose(); else insideOpen();
}, true);

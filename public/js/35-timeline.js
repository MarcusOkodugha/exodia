// The one timeline, the same in the log, Mind and on the Earth (Marcus, 26 Dec: "I can see the sun, the chart, the strength
// level going up and down. It needs to work the same"; he picked "one strip everywhere"). The calendar icon in the box opens and
// closes it. It is open by itself only on the Earth, where it stands instead of the year the sun had for itself; everywhere else it
// waits for a tap. You scroll the days under a still clay line and what is above it follows: your body as strong as it was that day,
// the notes you had, the sun on the Earth. The clock by the body (See how you grew) opens the same strip, on a friend's page with
// their days (Marcus, 26 Dec: "I go into the sun thing and it looks like one way. I go into anatomy train and you see how you grew,
// and it's all different. Like we had one beautiful thing that should be the same").
// Under the strip stands the day itself (Marcus, 28 Dec: "show straight under, like everything ... Open the day, open that note, open
// anything"): its lifts with a PR first, its notes, where you were. Its line drags it higher. And everything goes both ways ("You can get
// from anywhere to anywhere"): the days turn the brain to what was added then and take the map to where you were; a note's dot, or a
// place on the map, brings its day. Every way to a day passes timeVisit().
// view.time: the day under the line, while it is open. view.timeHeld: you opened it, so it goes along when you leave the Earth.
const TIME_ICON = doorIcon('<rect x="3.8" y="5" width="16.4" height="15.4" rx="3"/><path d="M3.8 10.1h16.4M8.2 3.2v3.6M15.8 3.2v3.6"/>');
const timeDoor = () => `<button class="roundBtn door" data-time="open" aria-pressed="${Boolean(view.time)}" aria-label="Timeline">${TIME_ICON}</button>`;
const TIME_PICK = 72; /* how wide the day you are on can be clicked, around its line (Marcus, 28 Dec: "expanded to a size where it's clickable", then "this highlighted zone looks weird": no box, the day stands out by its line, dots, date and lift) */
const TIME_TILE = 90, TIME_SICK = /\b(sick|ill|fever|flu|covid|sjuk|feber|förkyld|magsjuk|influensa|injured|skadad)\b/i;
let time = null; /* { box, scroll, host, per, tall, body, tiles, ... } while it is on screen */

/* ---------- what there is to see ---------- */
// The lift the white line follows: a tap changes it. Squat, Bench and Deadlift, the ones you have done; without them your three most used.
const timeLifts = () => remember(`timeLifts|${savedCount()}`, () => {
  const times = new Map(); for (const session of state.sessions) for (const { name } of session.exercises) times.set(name, (times.get(name) || 0) + 1);
  const big = ['Bench Press', 'Squat', 'Deadlift'].filter((name) => times.get(name) > 1);
  return big.length ? big : [...times].sort((one, two) => two[1] - one[1]).slice(0, 3).map(([name]) => name);
});
const timeLift = () => (!brief?.year && timeLifts().includes(view.timeLift) ? view.timeLift : timeLifts()[0]); /* in the Wrap one of the big ones */
const timePoints = (lift) => remember(`timePoints|${savedCount()}|${lift}`, () => {
  const best = new Map();
  for (const session of state.sessions) for (const exercise of session.exercises) if (exercise.name === lift) { const kg = topEstimate(exercise); if (kg > (best.get(session.date) || 0)) best.set(session.date, kg); }
  return [...best].sort(([one], [two]) => (one < two ? -1 : 1));
});
const timeNotes = () => (notesOn() && !asFriend ? brainNotes() : []).filter((note) => !note.under || note.own);
// What lasts or changes everything that day: sick, or away. A soft band through every lane, with its word beside it.
const timeBands = (list) => list.filter((note) => note.place !== 'todo').flatMap((note) => {
  const { iso, to } = noteOn(note), sick = TIME_SICK.test(note.text), trip = !sick && note.trip?.legs?.length;
  if (!sick && !(to > iso)) return [];
  const word = sick ? 'Sick' : trip ? note.trip.legs[0].b.name : note.text.split(/[\s,.:]+/)[0];
  return [{ from: iso, to: to > iso ? to : iso, word: String(word || '').slice(0, 16), blue: Boolean(trip) }];
}).sort((one, two) => (one.from < two.from ? -1 : 1));

/* ---------- drawing ---------- */
const timeX = (iso) => daysBetween(time.from, iso) * time.per + time.per / 2;
const timeSunY = (iso) => time.tall * 0.24 - (sunDay(iso).minutes - 330) / 820 * (time.tall * 0.24 - 4);
// Everything worked out once, when it opens, when your log or notes change or when you pick another lift.
/* read again each time it is built: the page can have turned dark or light since (after the brief its line and months stayed white on the light page, 29 Dec) */
const timeColours = (look, colour = (name) => look.getPropertyValue(name).trim()) => ({ text: look.color, sun: colour('--timeSun'), sunOut: `color-mix(in srgb, ${colour('--timeSun')} 0%, transparent)`, clay: colour('--clay'), blue: colour('--exodiaBlue'), places: {} });
const timeBuild = () => {
  time.colours = timeColours(time.look);
  const { tall } = time, room = Math.max(90, Math.ceil(time.half / time.per) + 7) /* days all the way to both edges */, today = todayIso(), here = view.time || today, list = timeNotes(), days = [...calendarDays().all.keys()], said = list.map((note) => noteOn(note)), clamp = (iso) => (iso < '2000-01-02' ? '2000-01-02' : iso > '2099-12-30' ? '2099-12-30' : iso);
  time.sig = timeSig(); time.today = today; time.lift = timeLift();
  time.from = clamp([addDays(today, -366), addDays(here, -room), ...days, ...said.map(({ iso }) => iso)].sort()[0]);
  time.until = clamp([addDays(today, 366), addDays(here, room), ...said.map(({ to, iso }) => (to > iso ? to : iso))].sort().at(-1));
  time.days = daysBetween(time.from, time.until) + 1;
  const points = time.lift ? timePoints(time.lift) : [], values = points.map(([, kg]) => kg), low = Math.min(...values), high = Math.max(...values), top = tall * 0.32, foot = tall * 0.68;
  time.lineY = (kg) => (high > low ? foot - (kg - low) / (high - low) * (foot - top) : (top + foot) / 2);
  time.points = points; time.line = points.length > 1 ? new Path2D(smoothPath(points.map(([iso, kg]) => [timeX(iso), time.lineY(kg)]))) : null;
  time.volumes = calendarDays().all; time.most = Math.max(1, ...[...time.volumes.values()].map(({ volume }) => volume || 0)); time.hits = new Set(asFriend ? [] : exodiaHistory().days || []); /* a friend's old days hold only their bests */
  const times = earth && time.host === 'earth' && placePicked(earth.pick) ? new Set(earth.pick.trips.map(({ from }) => from)) : null; /* a place is open on the map: its times stand out */
  time.dots = list.map((note) => ({ x: timeX(noteOn(note).iso), colour: placeOf(note.place).colour }));
  time.times = times ? [...times].map(timeX) : null;
  time.order = list.map((note) => [noteOn(note).iso, note]).sort(([one], [two]) => (one < two ? -1 : one > two ? 1 : 0));
  time.marks = [...new Set([...days, ...said.map(({ iso }) => iso)])].filter((iso) => iso >= time.from && iso <= time.until).sort();
  time.dots = [...new Map(time.dots.map((one) => [`${one.x}|${one.colour}`, one])).values()];
  time.bands = timeBands(list).map((band) => ({ ...band, x: timeX(band.from) - time.per / 2, wide: (daysBetween(band.from, band.to) + 1) * time.per }));
  const ink = time.ink; ink.font = time.font;
  let ends = [-1, -1];
  for (const band of time.bands) { const at = band.x + band.wide + 5, row = at > ends[0] ? 0 : at > ends[1] ? 1 : -1; band.row = row; if (row >= 0) ends[row] = at + ink.measureText(band.word).width + 6; }
  time.notesOn = new Map(); for (const note of list) for (let iso = noteOn(note).iso, { to } = noteOn(note), count = 0; count < 60; iso = addDays(iso, 1), count += 1) { time.notesOn.set(iso, [...(time.notesOn.get(iso) || []), note]); if (!(to > iso)) break; }
  const wide = time.days * time.per; time.inner.style.width = `${wide}px`; time.inner.style.marginInline = `${time.half}px`; /* the first and the last day both come under the line */
  let word = time.inner.querySelector('.timeNow'); if (!word) { word = document.createElement('span'); word.className = 'timeNow'; word.textContent = 'Today'; time.inner.append(word); } word.style.left = `${timeX(today)}px`;
  for (const tile of time.tiles.values()) tile.remove();
  time.tiles.clear();
};
const timeSig = () => `${savedCount()}|${notesOn() ? notesStamp : 0}|${view.unlocked}|${timeLift()}|${todayIso()}|${document.documentElement.classList.contains('night')}|${asFriend ? view.friendHandle : ''}|${time?.host === 'earth' && earth && placePicked(earth.pick) ? earthPickId(earth.pick) : ''}`;
/* ---------- the strip itself ---------- */
// What scrolls under the still clay line, the same for the days and for the Wrapped's chapters (53-chapters.js; Marcus, 29 Dec: "I said reuse the
// timeline for chapters"): `one` is what is on it, `one.days` of them, each `one.per` wide. `paint` draws a piece, `moves` goes with every picture,
// `passes` says which one lies under the line when you moved it, `at` which one is under the mouse or the finger, `tapped` a tap on it, `step` an arrow.
const stripHtml = ({ label, day, foot = '', dots, grab = '' }) => `${grab}
    <div class="timeTop"><div class="timeHead"><span class="timeKind"></span><button class="timeDay" ${day}></button><span class="timeLevel"></span></div>
    <div class="timeStrip"><div class="timeScroll" role="slider" tabindex="0" aria-label="${label}" aria-valuemin="0"><div class="timeDays"></div></div><i class="timeLine"></i>${dots.map((name) => `<i class="timeDot ${name}"></i>`).join('')}</div>
    ${foot}</div>`;
const stripFrame = window.requestAnimationFrame.bind(window); /* the Wrapped's chapters still move while it is held still: storyHold in 53-chapters.js */
const stripNth = (one) => Math.max(0, Math.min(one.days - 1, Math.floor(one.x / one.per)));
const stripTo = (one, nth, smooth = false) => {
  const left = Math.max(0, Math.min(one.days - 1, nth)) * one.per + one.per / 2;
  if (!smooth) one.put = left;
  one.scroll.scrollTo({ left, behavior: smooth && !reducedMotion.matches ? 'smooth' : 'instant' });
  one.x = one.scroll.scrollLeft;
};
// A piece of the strip, three months wide, drawn when it is about to come in sight and then only moved: scrolling draws nothing.
const stripTile = (one, index) => {
  const piece = one.piece || TIME_TILE; if (index < 0 || index * piece >= one.days || one.tiles.has(index)) return false;
  const { per, tall } = one, first = index * piece, many = Math.min(piece, one.days - first), left = first * per, wide = many * per, sharp = Math.min(3, devicePixelRatio || 1);
  const tile = document.createElement('canvas'), ink = tile.getContext('2d');
  tile.width = Math.round(wide * sharp); tile.height = Math.round(tall * sharp); tile.style.cssText = `left:${left}px;width:${wide}px;height:${tall}px`;
  ink.scale(sharp, sharp); ink.translate(-left, 0); ink.font = one.font;
  one.paint(ink, { first, many, left, wide });
  one.inner.append(tile); one.tiles.set(index, tile);
  return true;
};
const stripTiles = (one) => {
  const { per, half } = one, wide = (one.piece || TIME_TILE) * per, first = Math.floor((one.x - half) / wide), last = Math.floor((one.x + half) / wide);
  for (let index = first; index <= last; index++) stripTile(one, index);
  if (one.ahead) return;
  one.ahead = (window.requestIdleCallback || setTimeout)(() => { if (!one.box.isConnected) return; one.ahead = 0; growHere(() => { if (stripTile(one, last + 1) || stripTile(one, first - 1)) stripTiles(one); }); });
};
// Scrolling, dragging with the mouse, a trackpad, a tap and the arrows.
const stripLive = (one) => {
  const { scroll } = one; let tick = 0, touched = null;
  scroll.addEventListener('scroll', () => { if (!tick) tick = stripFrame(() => growHere(() => {
    tick = 0; if (!one.box.isConnected) return;
    one.x = scroll.scrollLeft; /* read once, before anything is written: reading it again would lay the page out again */
    stripTiles(one); one.moves();
    if (one.put !== undefined && Math.abs(one.x - one.put) < 1) return; /* put there by the app, not by you */
    one.put = undefined; one.passes(stripNth(one));
  })); }, { passive: true });
  scroll.addEventListener('touchmove', () => { one.x = scroll.scrollLeft; const nth = stripNth(one); if (nth !== touched && one.ticks(nth)) buzz(4); touched = nth; }, { passive: true });
  sideways(one.box.querySelector('.timeStrip'), scroll);
  scroll.addEventListener('pointerdown', (event) => { if (event.pointerType === 'mouse' && event.button === 0) growDrag = { scroll, x: event.clientX, left: scroll.scrollLeft, moved: false }; });
  scroll.addEventListener('click', (event) => one.tapped(event));
  scroll.addEventListener('keydown', (event) => { const by = { ArrowLeft: -1, ArrowRight: 1, PageUp: -30, PageDown: 30 }[event.key]; if (by) { event.preventDefault(); event.stopPropagation(); one.step(by); } });
};
// Three months of days.
const timePaint = (ink, { first, many, left, wide }) => {
  const { per, tall, colours } = time, under = tall - 18, days = Array.from({ length: many + 2 }, (_, at) => addDays(time.from, first - 1 + at));
  const near = (x, room = 120) => x > left - room && x < left + wide + room;
  for (const { x, wide: long, word, blue, row } of time.bands) if (x + long > left - 160 && x < left + wide + 10) {
    ink.fillStyle = blue ? colours.blue : colours.text; ink.globalAlpha = 0.2; ink.beginPath(); ink.roundRect(x, 0, long, under, Math.min(5, long / 2)); ink.fill();
    if (row >= 0) { ink.globalAlpha = 0.95; ink.fillText(word, x + long + 5, tall * 0.32 + 2 + row * 15); }
  }
  const low = tall * 0.24, glow = ink.createLinearGradient(0, 0, 0, low); glow.addColorStop(0, colours.sun); glow.addColorStop(1, colours.sunOut);
  const sun = new Path2D(); days.forEach((iso, at) => sun[at ? 'lineTo' : 'moveTo'](timeX(iso), timeSunY(iso)));
  const lit = new Path2D(sun); lit.lineTo(timeX(days.at(-1)), low); lit.lineTo(timeX(days[0]), low); lit.closePath();
  ink.globalAlpha = 0.4; ink.fillStyle = glow; ink.fill(lit); ink.globalAlpha = 0.9; ink.strokeStyle = colours.sun; ink.lineWidth = 1.5; ink.stroke(sun);
  ink.strokeStyle = colours.text; ink.lineWidth = 2.25; ink.lineJoin = ink.lineCap = 'round'; ink.globalAlpha = 1;
  if (time.line) ink.stroke(time.line);
  const last = time.points.at(-1);
  if (last && last[0] < time.today) { const y = time.lineY(last[1]); ink.globalAlpha = 0.4; ink.beginPath(); ink.moveTo(timeX(last[0]), y); ink.lineTo(timeX(time.today), y); ink.stroke(); } /* what you last lifted, carried to today */
  ink.globalAlpha = 1;
  for (const iso of days) {
    const day = time.volumes.get(iso); if (!day) continue;
    const high = 4 + (day.volume || 0) / time.most * (tall * 0.1 - 4), thick = Math.min(6, per * 0.84);
    ink.fillStyle = time.hits.has(iso) || day.pr ? colours.blue : colours.clay; ink.beginPath(); ink.roundRect(timeX(iso) - thick / 2, tall * 0.82 - high, thick, high, 1.5); ink.fill();
  }
  for (const { x, colour } of time.dots) if (near(x, 4)) { ink.fillStyle = colours.places[colour] ||= time.look.getPropertyValue(colour).trim(); ink.globalAlpha = time.times ? 0.3 : 1; ink.beginPath(); ink.arc(x, tall * 0.82 + 8, 3, 0, 7); ink.fill(); }
  ink.globalAlpha = 1; ink.fillStyle = colours.text;
  for (const x of time.times || []) if (near(x, 6)) { ink.beginPath(); ink.arc(x, tall * 0.82 + 8, 4, 0, 7); ink.fill(); }
  ink.fillStyle = colours.text; ink.globalAlpha = 0.6;
  for (let at = -14; at < many; at++) { const iso = addDays(time.from, first + at); if (iso.endsWith('-01')) ink.fillText(`${CAL_MONTHS[Number(iso.slice(5, 7)) - 1]}${iso.slice(5, 7) === '01' ? ` ${iso.slice(0, 4)}` : ''}`, timeX(iso), tall - 4); }
  const now = timeX(time.today);
  if (near(now, 60)) { ink.globalAlpha = 0.35; ink.fillRect(now - 0.5, 0, 1, under); } /* its word is .timeNow: not there while you are on it, the date says it already */
};
const timeTiles = () => stripTiles(time);
// A redraw of the page that nobody asked for (a pill that leaves, the figure that is ready) waits while you scroll the days, and comes when they stand still.
const timeStill = (fn) => { if (time && performance.now() - time.rolled < 300) setTimeout(() => timeStill(fn), 300); else fn(); };

/* ---------- the day under the line ---------- */
const timeAt = () => addDays(time.from, stripNth(time));
const timeTo = (iso, smooth = false) => stripTo(time, daysBetween(time.from, iso), smooth);
const timeKg = (iso) => time.points.filter(([day]) => day <= iso).at(-1)?.[1] || 0;
const timeMark = () => { /* the two dots ride on their lines, every frame, by the graphics alone */
  const { x } = time, day = Math.max(0, Math.min(time.days - 1.001, x / time.per - 0.5)), iso = addDays(time.from, Math.floor(day)), next = addDays(iso, 1), part = day - Math.floor(day);
  time.sunDot.style.transform = `translate3d(0,${(timeSunY(iso) + (timeSunY(next) - timeSunY(iso)) * part).toFixed(1)}px,0)`;
  const { points } = time, after = points.findIndex(([at]) => at > iso), one = points[after < 0 ? points.length - 1 : after - 1], two = after > 0 ? points[after] : null;
  const here = one && iso <= time.today;
  time.kgDot.style.opacity = here ? 1 : 0;
  if (here) { const from = timeX(one[0]), kg = two ? one[1] + (two[1] - one[1]) * Math.max(0, x - from) / (timeX(two[0]) - from) : one[1]; time.kgDot.style.transform = `translate3d(0,${time.lineY(kg).toFixed(1)}px,0)`; }
};
// Only the words are changed when the rest stays: a new element in the page makes the browser work out the styles of everything under the strip again (2 Jan).
const timeSay = (name, html) => {
  const spot = time.says[name]; if (spot.said === html) return;
  const words = html.split('<', 1)[0], rest = html.slice(words.length);
  if (words && !words.includes('&') && spot.said && spot.rest === rest && spot.firstChild?.nodeType === 3) spot.firstChild.data = words; else spot.innerHTML = html;
  spot.said = html; spot.rest = rest;
};
const timeShow = (iso, moving = false) => {
  view.time = iso; time.inner.classList.toggle('onNow', iso === time.today);
  const session = sessionFor(iso), said = time.notesOn.get(iso) || [], wanted = said.find((note) => note.id === time.want), has = asFriend ? {} : dayHas(iso), kg = timeKg(iso), grew = time.figure && growChanges().has(iso);
  timeSay('day', `${dayLabel(iso)}${ICONS.chevRight}`); /* its arrow is away while it opens nothing: .timeDay:disabled */ if (time.says.day.disabled !== !(has.trained || has.notes)) time.says.day.disabled = !(has.trained || has.notes);
  timeSay('kind', [session ? esc(`${dayKind(session) || 'Trained'}${asFriend ? '' : withWords(iso)}`) : said.length || asFriend || iso > time.today ? '' : 'Rest', grew ? 'anatomy changed' : ''].filter(Boolean).join(' · '));
  time.note = (wanted || said[0])?.id || null;
  timeSay('sun', `Sun ${hoursMinutes(sunDay(iso).minutes)}`);
  timeSay('kg', time.lift ? `${esc(time.lift.replace(' Press', ''))} ${kg ? `${Math.round(kg)} kg` : '–'}` : '');
  time.scroll.setAttribute('aria-valuetext', dayLabel(iso)); time.scroll.setAttribute('aria-valuenow', daysBetween(time.from, iso));
  if (time.host === 'earth' && earthClock(earth.at).iso !== iso) { earth.spin = 0; earthMove(earthMoment(iso, earthClock(earth.at).minutes)); } /* at once: the Earth and the strip are never on two days */
  timeFollowSoon(moving);
};
// What is above it follows at most every 110 ms while the days move, and always lands on the day you stop at (as the clock does).
const timeFollowSoon = (moving = false) => {
  clearTimeout(time.timer);
  const mine = time, wait = 110 - (performance.now() - (time.followed || 0));
  if (wait > 0 || moving) time.timer = setTimeout(() => { if (time === mine) growHere(timeFollow); }, Math.max(0, wait)); else timeFollow(); /* while you scroll in a turn of its own, after the strip is drawn */
};
const timeFollow = () => {
  time.followed = performance.now();
  const iso = view.time;
  timeMore(iso);
  if (state.body?.kg && state.body?.sex && growDays().length) { const levels = strengthNow(growLevels(timeTrained(iso)), [], 0, '', ''); timeSay('level', `${levels.tier?.[1] || 'Beginner'} ${levels.number}`); }
  if (time.host === 'brain') {
    const list = beadList();
    const last = time.note || timeLast(iso)?.id || null, part = last ? partOf(brainNotes().find((one) => one.id === last)?.place) : -1;
    if (time.beads !== list.length || (time.moved && time.lit !== last)) { time.beads = list.length; time.lit = last; body3d?.brainNotes?.(list, notePairs(), last, true); }
    if (time.moved && part >= 0 && time.part !== part) { time.part = part; body3d?.brainLook?.(part); } /* it turns with the days, to what was added last */
  }
  if (time.host === 'earth') timesOn();
  if (time.host === 'earth' && time.moved) { clearTimeout(time.going); const mine = time; time.going = setTimeout(() => { if (time === mine && earth) timeWhere(); }, 160); } /* where you stop, not every place on the way */
  if (time.figure) timeFigure();
};
const timeLast = (iso) => { const { order } = time; let low = 0, high = order.length; while (low < high) { const middle = (low + high) >> 1; if (order[middle][0] <= iso) low = middle + 1; else high = middle; } return order[low - 1]?.[1] || null; }; /* the newest note you had by then */

/* ---------- the day itself, under the strip ---------- */
const timeLifted = (session) => topSets(session).map(({ name, set }) => ({ name, set, pr: dayPrKind(session, name) })).sort((one, two) => (two.pr === 'max') - (one.pr === 'max') || Boolean(two.pr) - Boolean(one.pr));
const timeNear = (iso, way) => { const { marks } = time, after = marks.findIndex((day) => day > iso), at = way > 0 ? after : (after < 0 ? marks.length : after) - 1; return marks[at] === iso ? marks[at - 1] : marks[at]; };
const timeWay = (iso, way) => (iso ? `<button class="timeRow timeWay${way < 0 ? ' back' : ''}" data-time="go" data-iso="${iso}">${ICONS.chevRight}<span class="cut">${dayLabel(iso)}</span><span class="num">${esc((sessionFor(iso) && dayKind(sessionFor(iso))) || (time.notesOn.get(iso)?.[0]?.text ?? 'Trained'))}</span></button>` : '');
// beside: what you wrote and where you were, for the corner at the top left on the computer (44-corner.js); else the day under the strip, there without them.
const timeMoreHtml = (iso, beside = false) => {
  const session = sessionFor(iso), notes = asFriend ? [] : [...(dayNotes().get(iso) || [])].sort((one, two) => noteOn(one).at - noteOn(two).at), door = asFriend ? 'disabled' : 'data-time="day"';
  const lifts = session ? (brief?.year ? wrapBig(timeLifted(session).filter(({ name }) => musclesFor(name)?.[1]?.length)) : timeLifted(session)).map(({ name, set, pr }) => `<button class="timeLift" ${door}>${dayRow(name, pr, setKgText(name, set), isHold(set) ? holdTime(set.sec) : set.reps, '')}</button>`) : [];
  if (session) for (const part of cardioParts(session)) lifts.push(`<button class="timeRow" ${door}><span class="cut">${esc(part.name)}</span><span class="num">${cardioAmount(part)}</span></button>`);
  const said = notes.map((note) => { const { at, timed } = noteOn(note), wrote = isoOf(note.at) === iso; return `<div class="timeRow${note.id === time.want ? ' on' : ''}">${noteTick(note)}<button class="timeNote" data-time="note" data-id="${note.id}">${hasTick(note) ? '' : dot(note.place)}<span class="cut">${esc(note.text)}</span><span class="num">${wrote ? clock(note.at) : timed ? clock(at) : ''}</span></button>${timeSpot(note, iso)}</div>${beside ? noteFiles(note) : ''}`; });
  /* where your phone was that day without a note there */
  const stops = asFriend || !earthOn() ? [] : weekStops(weekStart(iso)).filter((stop) => stop.iso === iso && !stop.notes.length).map((stop) => `<button class="timeRow" data-time="spot" data-lat="${stop.lat}" data-lon="${stop.lon}">${EARTH_ICON}<span class="cut">${esc(stopSays(stop))}</span><span class="num">${hourOf(stop.at)}</span></button>`);
  if (beside) return [...said, ...stops].join('');
  const right = cornerNotes() ? [] : [...said, ...stops];
  if (!lifts.length && !right.length) return `<div>${timeWay(timeNear(iso, -1), -1)}${timeWay(timeNear(iso, 1), 1)}</div>`; /* nothing that day: the nearest that have something */
  return `${lifts.length ? `<div>${lifts.join('')}</div>` : ''}${right.length ? `<div>${right.join('')}</div>` : ''}`;
};
// The place of a note, beside it: over the log and Mind it opens the map there, on the map it takes you there.
const timeSpot = (note, iso) => { const spot = earthOn() && whereOfNote(note)?.spot; return spot ? `<button class="timePlace" data-time="spot" data-id="${note.id}" data-iso="${iso}" aria-label="${esc(spotSays(spot))} on the map">${EARTH_ICON}</button>` : ''; };
const timeMore = (iso) => {
  const { more, here } = time.says, html = timeMoreHtml(iso);
  const roll = timeRoll(), wide = (roll === more && timeWide()) || roll.scrollTop > 0, was = here.offsetHeight, down = more.scrollTop; /* all measured before anything is written */
  timeWeeks(); timeMonths(); cornerShow(iso);
  if (here.said === html) return;
  here.style.minHeight = ''; timeSay('here', html);
  if (wide) { const now = here.offsetHeight; if (now < was) here.style.minHeight = `${was}px`; else roll.scrollTop += now - was; } /* what you tapped under the day stands still, however long that day is */
  else if (time.moreDay !== iso && down) more.scrollTop = 0;
  time.moreDay = iso;
  const on = time.want && !wide && here.querySelector('.timeRow.on'); if (on) { const room = roll.getBoundingClientRect(), row = on.getBoundingClientRect(); if (row.bottom > room.bottom - 32) roll.scrollTop += row.top - room.top - 4; }
};
// The mouse on a day of the strip, the boxes or the months shows that day, everything a click brings (Marcus, 28 Dec: "I don't have to click it"),
// while the strip and the days stay where they are; away from it you are on your own day again. A click goes there (43-shows.js has the resting).
const timeUnder = (one, at) => (brief?.strip?.box.contains(one) ? partsUnder(at) : !time?.box.contains(one) ? null : one.dataset.iso || (one.matches('.timeWeeks') ? timeWeekAt(at) : timeStripAt(at)));
const timePeek = (iso) => {
  if (brief?.strip && (partsPeek(iso) || !iso && !time)) return; /* the Wrapped's chapters */
  if (!time || (!iso && !time.peek)) return;
  const back = iso ? null : time.peek, was = time.peek || { iso: view.time, want: time.want, moved: time.moved, at: earth?.at, live: earth?.live, cam: earth && { lat: earth.cam.lat, lon: earth.cam.lon, s: earth.cam.s } };
  time.peek = iso ? was : null; time.want = back ? back.want : null; time.moved = true;
  growHere(() => { timeShow(iso || back.iso); clearTimeout(time.timer); timeFollow(); });
  if (!back) return;
  time.moved = back.moved; clearTimeout(time.going);
  if (earth && back.at) { earthMove(back.at); earth.live = back.live; }
  if (back.cam && earth && !earth.pick && Math.abs(earth.cam.s - back.cam.s) + Math.abs(earth.cam.lat - back.cam.lat) + Math.abs(earth.cam.lon - back.cam.lon) > 1e-3) earthFly(back.cam); /* the map as you had it */
};
const timePeeked = () => { if (!time?.peek) return; view.time = time.peek.iso; time.moved = time.peek.moved; time.peek = null; }; /* a click: it starts from where you were, as always */
// To a day from anywhere: a note, a place on the map, a row. The strip opens if it is closed and glides there if it is open.
const timeVisit = (iso, note = null) => {
  timePeeked();
  if (earth && note && isoOf(note.at) === iso) earthMove(earthMoment(earthClock(earth.at).iso, earthClock(note.at).minutes)); /* the sun as it stood when you wrote it; the day itself comes with the strip */
  if (!time) { if (earth) { if (earthClock(earth.at).iso !== iso) earthMove(earthMoment(iso, earthClock(earth.at).minutes)); view.time = iso; } growHere(() => timeOpen(iso)); if (!time) return; }
  time.want = note?.id || null; time.moved = true;
  if (iso < time.from || iso > time.until) { view.time = iso; growHere(timeBuild); }
  if (view.time === iso) { timeTo(iso); growHere(() => { timeTiles(); timeMark(); timeShow(iso); }); } else timeTo(iso, true);
};
// Where you were on a day: the exact point your phone kept, else the place you were away in, else home.
const timeSpotOn = (iso) => {
  const stop = weekStops(weekStart(iso)).filter((one) => one.iso === iso).at(-1); if (stop) return { lat: stop.lat, lon: stop.lon, exact: true };
  const trip = tripsOn(iso)[0], leg = trip?.legs.filter((one) => one.iso <= iso).at(-1), place = leg ? leg.b : trip?.legs[0]?.a || trip?.stops[0];
  return place || (allTrips().homes.some((one) => one.from === iso) ? EARTH_PLACE : null);
};
// The map goes to where you were that day; a day without a place leaves it where it is, and so does a place you have open.
const timeWhere = (spot = timeSpotOn(view.time), asked = false) => {
  if (!spot || earth.drag || earth.leaving || (!asked && earth.pick)) { if (!asked && !earth.pick) groundHere(null); return; }
  groundHere(spot);
  const { cam } = earth, near = cam.s > 0.35, town = camAt(spot.lat, spot.lon, 9.5).s;
  if (!near && !asked && isHome(spot)) return; /* the whole Earth shows home already */
  const s = asked && spot.exact ? camAt(spot.lat, spot.lon, STREET_LEVEL).s : near ? (spot.exact ? cam.s : Math.min(cam.s, town)) : 1.8;
  if (Math.abs(s - cam.s) < 0.05 && earthApart(cam, spot) / 6371 * earth.radius < 8) return;
  if (asked) earthStep(); else earthRoam();
  earthFly({ lat: spot.lat, lon: spot.lon, s });
};
// The line over the strip drags the day under it higher, over what stands above; that never changes size with it.
const TIME_MORE = () => (desktopQuery.matches ? 48 : innerHeight < 740 ? 60 : 88), timeTall = () => (innerHeight < 740 ? 112 : innerWidth >= 1024 ? 120 : 128); /* a low screen keeps its room for what stands above */
// What stands above it is seen whole, never cut off at the waist (Marcus, 28 Dec: "don't cut off the scrolling like this"): it gets smaller as the
// day and the calendar come up, by the graphics alone, and goes away where only a strip would be left of it.
const timeStage = (height = time.says.more.offsetHeight, animate = false) => {
  if (time.host === 'earth') return;
  cornerRoom(time.box.getBoundingClientRect().top + 48 + time.says.more.offsetHeight - height);
  /* kept on the overlay, never on the picture itself: the same picture goes back to Home and Trends, and is its own size there at once (Marcus, 28 Dec) */
  const over = document.querySelector('.body3dOver.on'); if (!over || !['log', 'brain', 'body'].includes(time.host)) return;
  /* in the Wrapped on the phone your body has the whole height down to the words (wrapStage in 53-chapters.js) */
  const { more } = time.says, strip = time.box.getBoundingClientRect().top + 48 + more.offsetHeight - height, room = typeof wrapStage === 'function' ? wrapStage(over, strip) : null;
  const floor = room ? room.floor : strip, whole = room ? room.whole : floor + height - TIME_MORE() + boxLift /* the box brought up under it: 54-box-up.js */, part = Math.max(0, Math.min(1, floor / whole)), small = part < 0.995;
  over.style.setProperty('--figMove', animate && !reducedMotion.matches ? 'scale 0.28s cubic-bezier(0.2, 0.8, 0.2, 1), translate 0.28s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.28s' : 'none'); over.style.setProperty('--figDown', room ? `0 ${Math.round(room.down * part)}px` : 'none');
  over.style.setProperty('--figScale', small ? part.toFixed(4) : 'none'); over.style.setProperty('--figSeen', small ? Math.max(0, Math.min(1, (floor - 90) / 40)).toFixed(2) : '1');
};
const timeGrab = () => {
  const { more } = time.says, top = time.box.querySelector('.timeIn').getBoundingClientRect().top, usual = TIME_MORE();
  return { size: () => more.offsetHeight, usual, least: 28, most: Math.max(usual, Math.min(more.scrollHeight + 8, Math.round(more.offsetHeight + top - GRAB_TOP))),
    set: (height, animate) => { more.style.transition = animate && !reducedMotion.matches ? 'height 0.28s cubic-bezier(0.2, 0.8, 0.2, 1)' : 'none'; grabKeep('timeDay', height === usual ? null : height); document.documentElement.classList.toggle('timeTall', height > usual + 24); timeHinted(height > usual + 24); timeStage(height, animate); } };
};


/* ---------- the weeks and the calendar, further down ---------- */
// Marcus, 28 Dec: "the timeline and the GitHub-style boxes right under, on the same line. When I scroll, I see the boxes, and I can tap the
// boxes. I can even scroll more down and see a calendar, and it should be clear that it can be done." Each column of boxes is a week and stands
// under its seven days in the strip, and moves with it. Scrolling down, the line over the strip or the words under the day bring them up.
const timeRoll = () => (time.host === 'earth' && !desktopQuery.matches ? earth.box.querySelector('.earthRoll') : time.says.more); /* what scrolls: on the phone's map all the words together */
const timeWide = () => time.host === 'earth' && !desktopQuery.matches ? true : time.says.more.offsetHeight > TIME_MORE() + 24;
const timeHinted = (open) => { const hint = time?.box.querySelector('.timeHint'); if (!hint) return; hint.setAttribute('aria-expanded', String(open)); if (open) { timeWeeks(true); timeMonths(true); } };
const timeWider = () => {
  const roll = timeRoll(), hint = time.box.querySelector('.timeHint'), behavior = reducedMotion.matches ? 'auto' : 'smooth';
  if (roll !== time.says.more) { const top = roll.scrollTop + time.box.querySelector('.timeWeeks').getBoundingClientRect().top - roll.getBoundingClientRect().top - 40, down = roll.scrollTop < top - 40; roll.scrollTo({ top: down ? top : 0, behavior }); hint.setAttribute('aria-expanded', String(down)); return; }
  const grab = timeGrab(), open = grab.size() > grab.usual + 24;
  if (open) roll.scrollTo({ top: 0, behavior });
  grab.set(open ? grab.usual : grab.most, true); if (open) time.says.here.style.minHeight = '';
};
const timeWeeks = (seen = false) => {
  const box = time.box.querySelector('.timeWeeks'), { per, x, colours } = time, wide = box.clientWidth, step = per * 7, side = step - (per > 3 ? 4 : 3), sharp = Math.min(3, devicePixelRatio || 1);
  if (!wide || (!seen && !timeWide() && !time.says.more.scrollTop)) return; /* not in sight */
  const tall = step * 7, ink = box.getContext('2d'), { steps } = calendarDays(), notes = asFriend ? null : dayNotes();
  if (box.width !== Math.round(wide * sharp)) { box.width = Math.round(wide * sharp); box.height = Math.round(tall * sharp); box.style.height = `${tall}px`; }
  ink.setTransform(sharp, 0, 0, sharp, 0, 0); ink.clearRect(0, 0, wide, tall);
  const left = x - time.half, first = weekStart(addDays(time.from, Math.max(0, Math.floor(left / per)))), many = Math.ceil(wide / step) + 1, now = view.time;
  for (let week = 0; week <= many; week += 1) for (let day = 0; day < 7; day += 1) {
    const iso = addDays(first, week * 7 + day); if (iso < time.from || iso > time.until) continue;
    const atX = timeX(addDays(first, week * 7)) - per / 2 - left + (step - side) / 2, atY = day * step + (step - side) / 2, had = time.volumes.get(iso), hit = time.hits.has(iso);
    ink.beginPath(); ink.roundRect(atX, atY, side, side, side * 0.24);
    ink.globalAlpha = !had || hit ? (iso > time.today ? 0.05 : 0.11) : had.pr ? 1 : had.volume > steps[2] ? 1 : had.volume > steps[1] ? 0.75 : had.volume > steps[0] ? 0.5 : 0.28;
    ink.fillStyle = !had || hit ? colours.text : had.pr ? colours.blue : colours.clay; ink.fill(); ink.globalAlpha = 1;
    if (hit) { ink.strokeStyle = colours.blue; ink.lineWidth = 2; ink.beginPath(); ink.roundRect(atX + 1, atY + 1, side - 2, side - 2, side * 0.2); ink.stroke(); }
    if (notes?.get(iso)?.size) { ink.fillStyle = colours.text; ink.beginPath(); ink.arc(atX + side / 2, atY + side / 2, side * 0.16, 0, 7); ink.fill(); }
    if (iso === now) { ink.strokeStyle = colours.text; ink.lineWidth = 2; ink.beginPath(); ink.roundRect(atX - 1, atY - 1, side + 2, side + 2, side * 0.28); ink.stroke(); }
  }
};
const timeWeekAt = (event) => { /* the day under the finger */
  const box = time.box.querySelector('.timeWeeks').getBoundingClientRect(), step = time.per * 7, x = event.clientX - box.left + time.x - time.half, first = weekStart(time.from), week = Math.floor((x - timeX(first) + time.per / 2) / step), iso = addDays(first, week * 7 + Math.max(0, Math.min(6, Math.floor((event.clientY - box.top) / step))));
  return iso < time.from || iso > time.until ? null : iso;
};
// A month as in any calendar, with your days on it: the month of the day you are on, on a wide screen also the ones beside it.
const timeMonths = (seen = false) => {
  const box = time.says.months, side = desktopQuery.matches ? Math.max(1, Math.min(4, Math.floor((box.clientWidth / 236 - 1) / 2))) : 0, near = Array.from({ length: side * 2 + 1 }, (_, nth) => nth - side) /* as many as the width holds, the day's own in the middle */, at = time.peek?.iso || view.time /* the months stand still under the mouse */, { steps } = calendarDays(), notes = asFriend ? null : dayNotes();
  const month = (off) => {
    const from = new Date(Date.UTC(Number(at.slice(0, 4)), Number(at.slice(5, 7)) - 1 + off, 1)).toISOString().slice(0, 10), blank = (parseIso(from).getDay() + 6) % 7, long = new Date(Date.UTC(Number(from.slice(0, 4)), Number(from.slice(5, 7)), 0)).getUTCDate();
    const day = (nth) => { const iso = addDays(from, nth), had = time.volumes.get(iso), hit = time.hits.has(iso), kind = hit ? ' hit' : had?.pr ? ' pr' : had ? ` s${1 + steps.filter((one) => had.volume > one).length}` : ''; return `<button class="timeDate${kind}${notes?.get(iso)?.size ? ' noted' : ''}${iso === time.today ? ' now' : ''}" data-time="go" data-iso="${iso}" aria-label="${dayLabel(iso)}"${nth ? '' : ` style="grid-column:${blank + 1}"`}>${nth + 1}</button>`; };
    return `<div class="timeMonth"><p>${off === near[0] ? `<button data-time="month" data-step="-1" aria-label="The month before">${ICONS.chevRight}</button>` : ''}<b>${EARTH_MONTH.format(new Date(`${from}T00:00Z`))}</b>${off === near.at(-1) ? `<button data-time="month" data-step="1" aria-label="The month after">${ICONS.chevRight}</button>` : ''}</p><div>${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((one) => `<i>${one}</i>`).join('')}${Array.from({ length: long }, (_, at) => day(at)).join('')}</div></div>`;
  };
  if (!seen && box.said && !timeWide() && !time.says.more.scrollTop) return; /* not in sight */
  const drawn = `${at.slice(0, 7)}|${near.length}|${time.sig}`;
  if (box.drawn !== drawn) { box.drawn = drawn; timeSay('months', near.map(month).join('')); }
  const on = box.querySelector('.timeDate.on'), day = box.querySelector(`[data-iso="${view.time}"]`); /* only the mark moves: what is under your finger stays the same button */
  if (on !== day) { on?.classList.remove('on'); day?.classList.add('on'); }
};
const EARTH_MONTH = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const timeStepMonth = (step) => { const at = new Date(Date.UTC(Number(view.time.slice(0, 4)), Number(view.time.slice(5, 7)) - 1 + step, 1)), last = new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth() + 1, 0)).getUTCDate(); at.setUTCDate(Math.min(last, Number(view.time.slice(8)))); timeVisit(at.toISOString().slice(0, 10)); };
// Scrolling under the strip first makes room upwards, exactly as far as you scroll, and then scrolls; back up it gives the room back.
const timeScrolls = (more) => {
  const by = (far) => { /* true: used for the room */
    if (timeRoll() !== more) return false;
    const grab = timeGrab(), size = grab.size();
    if (far > 0 && size < grab.most - 0.5) { grab.set(Math.min(grab.most, size + far), false); return true; }
    if (far < 0 && more.scrollTop <= 0 && size > grab.usual + 0.5) { grab.set(Math.max(grab.usual, size + far), false); if (size + far <= grab.usual) time.says.here.style.minHeight = ''; return true; }
    return false;
  };
  more.addEventListener('wheel', (event) => { if (event.ctrlKey) return; if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) { event.preventDefault(); time.scroll.scrollLeft += event.deltaX * (event.deltaMode ? 30 : 1); return; } if (by(event.deltaY * (event.deltaMode ? 30 : 1))) event.preventDefault(); }, { passive: false });
  let was = null, side = 0;
  more.addEventListener('touchstart', ({ touches }) => { was = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null; side = 0; }, { passive: true });
  more.addEventListener('touchmove', (event) => {
    if (!was) return;
    const { clientX: x, clientY: y } = event.touches[0];
    if (!side) { if (Math.hypot(x - was.x, y - was.y) < 6) return; side = Math.abs(x - was.x) > Math.abs(y - was.y) ? 1 : 2; }
    if (side === 2 && event.cancelable && by(was.y - y)) event.preventDefault();
    was = { x, y };
  }, { passive: false });
  /* The boxes and the months: a tap is a day, a drag to the side moves the days as in the strip, also after you let go (Marcus, 28 Dec:
     "Scrolling horizontally on them, of course, should work, not only the one at the top"). */
  const weeks = more.querySelector('.timeWeeks'); let held = null, glide = 0;
  const eat = (event) => { event.preventDefault(); event.stopImmediatePropagation(); };
  for (const part of [weeks, more.querySelector('.timeMonths')]) {
    part.addEventListener('pointerdown', (event) => { cancelAnimationFrame(glide); held = event.button ? null : { x: event.clientX, left: time.scroll.scrollLeft, moved: false, speed: 0, at: event.timeStamp, last: event.clientX }; });
    part.addEventListener('pointermove', (event) => {
      if (!held || (event.pointerType === 'mouse' && !event.buttons)) return;
      const far = event.clientX - held.x; if (!held.moved && Math.abs(far) < 6) return;
      if (!held.moved) { held.moved = true; part.setPointerCapture(event.pointerId); }
      const past = event.timeStamp - held.at; if (past > 0) { held.speed = held.speed * 0.6 + (held.last - event.clientX) / past * 0.4; held.at = event.timeStamp; held.last = event.clientX; }
      time.scroll.scrollLeft = held.left - far;
    });
    part.addEventListener('pointerup', (event) => {
      const one = held, mine = time; held = null; if (!one?.moved) return;
      window.addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => window.removeEventListener('click', eat, true), 0); /* a drag never picks the day it ends on */
      let speed = event.timeStamp - one.at > 60 || reducedMotion.matches ? 0 : one.speed, left = mine.scroll.scrollLeft, was = performance.now();
      const on = (now) => { const past = Math.min(40, now - was); was = now; if (time !== mine || Math.abs(speed) < 0.03) return; left += speed * past; speed *= Math.exp(-past / 325); mine.scroll.scrollLeft = left; glide = requestAnimationFrame(on); };
      if (Math.abs(speed) > 0.1) glide = requestAnimationFrame(on);
    });
    part.addEventListener('pointercancel', () => { held = null; });
  }
  weeks.addEventListener('click', (event) => { const iso = timeWeekAt(event); if (iso) { time.want = null; timeVisit(iso); } });
  more.addEventListener('scroll', () => { if (time && more.scrollTop < 40) timeWeeks(); }, { passive: true });
};

const timeTrained = (iso) => { const days = growDays(); let low = 0, high = days.length; while (low < high) { const middle = (low + high) >> 1; if (days[middle] <= iso) low = middle + 1; else high = middle; } return days[Math.max(0, low - 1)]; };
const timePerson = () => (time?.figure && asFriend === (time.route === 'friend') ? growPerson(timeTrained(view.time)) : null); /* the page draws the same figure while it is open */
const timeFigure = (person = timePerson(), fade = 300) => { if (person) growShown(person, fade); }; /* on the figure of the page, also the one beside Home */
const timeToday = () => (view.muscleMode === 'recovery' && view.route === 'trends' ? body3dPerson('me', state.name || '', state.body?.cm, recoveryColour(muscleLoad()), recoveryLabel) : body3dPerson('me', state.name || '', state.body?.cm, strengthColour, strengthLabel)); /* the figure as the page has it without the timeline */
const timeUntil = (note) => time?.host !== 'brain' || view.time >= time.today || noteOn(note).iso <= view.time; /* the notes you had by then; from today on, all of them */

// Where the strip stands: the whole body in the dark is a place of its own.
const timePlace = () => (view.brain?.body && !earth ? 'body' : placeNow());

// What the first opening needs, worked out on Home in quiet moments, a piece at a time.
const timeWarm = () => {
  if (!doorsOn()) return;
  const jobs = [() => calendarDays(), () => timePoints(timeLift()), () => exodiaHistory(), () => growLevels(todayIso()), () => timeNotes().map(noteOn), ...[-160, -110, -60, -10, 40].map((first) => () => { for (let at = first; at < first + 50; at++) sunDay(addDays(todayIso(), at)); })];
  const next = () => requestIdleCallback(() => { jobs.shift()(); if (jobs.length) setTimeout(next, 30); });
  if (window.requestIdleCallback) next();
};

/* ---------- opening and closing ---------- */
const timeFits = () => ['trends', 'home', 'friend'].includes(view.route) && body3d && state.body?.kg && state.body?.sex && growDays().length > 1;
const timeRoom = () => {
  const { box, host } = time, bar = ['log', 'brain'].includes(host) && !(host === 'log' && view.route === 'friend' && featureOn('friends')) ? document.querySelector('.dock .prompt')?.getBoundingClientRect() : null;
  time.half = time.scroll.clientWidth / 2;
  if (host !== 'earth' && typeof grabKeep === 'function' /* a reload with it open draws it before 20-gestures.js is there, which calls this again */) { const { more } = time.says, over = GRAB_TOP - box.querySelector('.timeIn').getBoundingClientRect().top; if (over > 0 && more.offsetHeight > TIME_MORE()) { const height = Math.max(TIME_MORE(), Math.round(more.offsetHeight - over)); more.style.transition = 'none'; grabKeep('timeDay', height === TIME_MORE() ? null : height); } } /* a lower window: never higher than there is room for */
  if (host === 'earth') return; /* it has its own place there, under the words of the sun */
  box.classList.toggle('noBox', !bar?.height); /* a friend's page and the body in the dark have no box: it stands at the bottom */
  const words = bar?.height || host !== 'log' ? null : document.querySelector('.briefBar')?.getBoundingClientRect(); if (words) box.style.bottom = `${Math.round(innerHeight - words.top + 12)}px`; /* a friend's Wrapped (52): clear of its words, and it stays there after */
  if (bar?.height && !document.documentElement.classList.contains('keyboard')) box.style.bottom = `${Math.round(innerHeight - bar.top + 12)}px`;
  document.documentElement.classList.toggle('timeTall', time.says.more.offsetHeight > TIME_MORE() + 24);
  document.documentElement.style.setProperty('--timeUp', `${Math.round(innerHeight - box.getBoundingClientRect().bottom)}px`);
  document.documentElement.style.setProperty('--timeH', `${Math.round(innerHeight - box.getBoundingClientRect().top - 56 - (time.says.more.offsetHeight - TIME_MORE()))}px`); /* as at its usual height, however far you dragged it */
  timeStage();
};
const timeStripAt = (event) => { /* the day of the strip under a tap or the mouse, null for the one you are on */
  const { scroll } = time, room = scroll.getBoundingClientRect(), x = event.clientX - room.left + scroll.scrollLeft - time.half;
  if (Math.abs(x - scroll.scrollLeft) < TIME_PICK / 2 && event.clientY - room.top < time.tall * 0.7) return null;
  const off = (one) => Math.abs(one.x - x), near = [...(time.times ? [] : time.dots), ...time.marks.filter((iso) => Math.abs(timeX(iso) - x) < 9).map((iso) => ({ x: timeX(iso) + 0.01 })), ...(time.times || []).map((at) => ({ x: at }))].filter((one) => off(one) < 9).sort((one, two) => (time.times ? time.times.includes(two.x) - time.times.includes(one.x) : 0) || off(one) - off(two))[0];
  return addDays(time.from, Math.max(0, Math.min(time.days - 1, Math.floor((near?.x ?? x) / time.per))));
};
const timeDraw = (iso) => {
  const host = timePlace(), box = document.createElement('div'), wide = innerWidth >= 1024;
  box.className = `timeline ${{ earth: 'onEarth', brain: 'inMind', body: 'inMind onBody', log: 'inLog' }[host]}`; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Timeline');
  box.innerHTML = `<div class="timeIn">${stripHtml({ label: 'Day', day: 'data-time="day"', dots: ['sun', 'kg'], grab: host === 'earth' ? '' : grabLine('time'), foot: `<div class="timeFoot num"><span class="timeSun"></span><button class="timeKg" data-time="lift" aria-label="Another lift"></button><button class="timeHint" data-time="wide" aria-expanded="false" aria-label="Weeks and calendar"><span>Calendar</span>${ICONS.chev}</button></div>` })}
    <div class="timeMore"><div class="timeHere"></div><canvas class="timeWeeks" aria-hidden="true"></canvas><div class="timeMonths"></div></div></div>${host === 'earth' ? '' : cornerHtml()}`;
  (host === 'earth' ? earth.box.querySelector('.earthDays') : document.body).append(box);
  const find = (name) => box.querySelector(`.time${name}`), look = getComputedStyle(box);
  time = { box, host, route: view.route, look, scroll: find('Scroll'), inner: find('Days'), sunDot: box.querySelector('.timeDot.sun'), kgDot: box.querySelector('.timeDot.kg'), per: 3, tall: timeTall(), tiles: new Map(), ink: document.createElement('canvas').getContext('2d'),
    says: { day: find('Day'), kind: find('Kind'), more: find('More'), here: find('Here'), months: find('Months'), sun: find('Sun'), kg: find('Kg'), level: find('Level') }, font: `500 ${wide ? 11 : 12}px ${look.fontFamily}`,
    colours: null, paint: timePaint, moves: () => { time.rolled = performance.now(); timeWeeks(); timeMark(); }, /* the one that measures first: after a change it would lay the page out again */
    passes: () => { if (time.peek) time.peek = null; /* you scroll: that is where you are */ time.moved = true; const day = timeAt(); if (day !== view.time) timeShow(day, true); },
    ticks: (nth) => time.notesOn.has(addDays(time.from, nth)), /* for every day with a note */
    tapped: (event) => { /* a tap goes to that day, or to the note's you meant */
      const iso = timeStripAt(event); timePeeked(); if (!iso) { time.says.day.click(); return; } /* the day you are on: open it. The bars and dots at its foot still pick their own day */
      time.want = null; time.moved = true; timeTo(iso, true);
    },
    step: (days) => { timePeeked(); time.moved = true; timeTo(addDays(view.time, days)); time.put = undefined; growHere(() => timeShow(timeAt())); } };
  box.querySelector('.timeStrip').style.height = `${time.tall}px`;
  view.time = iso; timeRoom(); timeBuild(); time.scroll.setAttribute('aria-valuemax', time.days - 1);
  timeTo(iso); timeTiles(); timeMark(); timeShow(iso); if (timeRoll() === time.says.more && timeWide()) timeHinted(true); /* left open the last time */
  stripLive(time); timeScrolls(time.says.more);
  if (host === 'earth') for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel']) box.addEventListener(type, (event) => event.stopPropagation()); /* the globe under it doesn't turn with it */
};
const timeGone = () => { if (!time) return; cornerGone(); for (const over of document.querySelectorAll('.body3dOver')) for (const name of ['--figMove', '--figScale', '--figSeen', '--figDown']) over.style.removeProperty(name); document.documentElement.classList.remove('timeTall'); clearTimeout(time.timer); clearTimeout(time.going); time.box.remove(); time = null; };
// full: the body already had the whole screen, and keeps it when the strip closes.
const timeOpen = (iso = null) => {
  if (!doorsOn()) return;
  view.timeHeld = true;
  if (time) return;
  const full = Boolean(view.body3dOpen && !view.brain);
  guideClose(); /* it stands in the same room on the phone */
  view.time = iso || (earth ? earthClock(earth.at).iso : todayIso());
  document.activeElement?.blur?.(); if (view.growOpen) view.growOpen = null;
  timeSync(); if (time) { time.full = full; time.box.classList.add('in'); if (time.figure && desktopQuery.matches) time.scroll.focus({ preventScroll: true }); } /* the arrows step a day at once, as by the clock before */
};
const timeClose = () => {
  if (!time) return;
  const { host, body, figure, full } = time;
  pageLeft = Date.now();
  timeGone(); view.time = null; view.timeHeld = false; timeSync();
  if (figure && ['trends', 'home', 'friend'].includes(view.route)) growHere(() => timeFigure(timeToday()));
  if (full) document.documentElement.classList.remove('timeDock');
  if (body && !full) { if (view.body3dOpen) { view.body3dOpen = false; body3d?.collapse(); drawOver(); } }
  if (host === 'brain') beadsNow();
};
// The box stays in sight while the body flies back to its page.
const timeDockDown = () => { if (time || !document.documentElement.classList.contains('timeDock')) return; if (document.querySelector('.body3dOver.on') && !view.brain) setTimeout(timeDockDown, 50); else document.documentElement.classList.remove('timeDock'); };
// After every redraw and every way in or out: the strip stands where you are, on the same day. The log is as you left it, so there it closes.
const timeSync = () => { growHere(timeSyncHere); boxSync(); };
const timeSyncHere = () => {
  const root = document.documentElement, host = timePlace();
  if (time && time.host !== host) {
    const { figure, host: was } = time; timeGone();
    if (host === 'log' || (was === 'earth' && !view.timeHeld)) { view.time = null; view.timeHeld = false; }
    if (figure) timeFigure(timeToday());
    if (was === 'brain' && host === 'body') beadsNow();
  }
  if (time?.host === 'log' && ((time.body && !view.body3dOpen) || time.route !== view.route)) { timeClose(); return; } /* the body was closed, or you went to another page */
  if (view.time && !(doorsOn() || earth)) { timeGone(); view.time = null; }
  if (view.time && !time) timeDraw(host === 'earth' ? earthClock(earth.at).iso : view.time);
  const figure = Boolean(time && (time.host === 'log' ? time.body || timeFits() : time.host === 'body' && timeFits())), wasOn = root.classList.contains('timeOn');
  root.classList.toggle('timeOn', Boolean(time));
  root.classList.toggle('timeBody', figure);
  if (figure && time.host === 'log' && !time.box.classList.contains('noBox')) root.classList.add('timeDock'); else if (root.classList.contains('timeDock')) timeDockDown();
  if (wasOn !== Boolean(time) && document.querySelector('.body3dOver.on')) dispatchEvent(new Event('resize')); /* the figure has another height to stand in */
  if (time && time.sig !== timeSig()) { time.peek = null; timeBuild(); timeTo(view.time); timeTiles(); timeMark(); timeShow(view.time); }
  if (time?.host === 'log' && !time.body && timeFits()) {
    view.growOpen = null;
    if (view.body3dOpen || body3d.expand(0)) { view.body3dOpen = true; time.body = time.figure = true; timeFigure(timePerson(), 0); drawOver(); timeStage(); }
  }
  if (time?.host === 'body' && figure && !time.figure) { time.figure = true; growBuildSoon(); timeFigure(); }
  for (const door of document.querySelectorAll('[data-time="open"]')) door.setAttribute('aria-pressed', String(Boolean(time)));
  if (doorsOn()) for (const clock of document.querySelectorAll('[data-action="grow-open"]')) { clock.classList.toggle('on', Boolean(time)); clock.setAttribute('aria-pressed', String(Boolean(time))); clock.setAttribute('aria-label', time ? 'Back to today' : 'See how you grew'); }
};
// The Earth turned to another day by itself (you turned the globe, or went back to now): the strip goes along.
const timeEarth = (iso) => { if (time?.host !== 'earth' || iso === view.time) return; if (iso < time.from || iso > addDays(time.from, time.days - 1)) { view.time = iso; timeBuild(); } timeTo(iso); timeTiles(); timeMark(); timeShow(iso); };
addEventListener('resize', () => { if (!time) return; const iso = view.time, was = time.half; if (time.tall !== timeTall() && !document.documentElement.classList.contains('keyboard')) { time.tall = timeTall(); time.box.querySelector('.timeStrip').style.height = `${time.tall}px`; timeRoom(); growHere(() => { timeBuild(); timeTo(iso); timeTiles(); timeMark(); }); return; }
  timeRoom(); if (time.half !== was) { time.inner.style.marginInline = `${time.half}px`; timeTo(iso); growHere(timeTiles); } });
addEventListener('keydown', (event) => { if (event.key === 'Escape' && time && !time.body && time.host !== 'earth') { event.preventDefault(); event.stopImmediatePropagation(); timeClose(); } }, true);
document.addEventListener('click', (event) => {
  const hit = event.target.closest?.('[data-time]');
  if (!hit) return;
  event.preventDefault(); event.stopImmediatePropagation();
  const { time: what } = hit.dataset, iso = view.time;
  if (what === 'open') { if (!veilBusy) { if (time) timeClose(); else timeOpen(); } return; }
  if (!time) return;
  if (what === 'lift') { growHere(() => { const lifts = timeLifts(); view.timeLift = lifts[(lifts.indexOf(timeLift()) + 1) % lifts.length]; }); timeSync(); return; }
  if (what === 'go') { timeVisit(hit.dataset.iso); return; }
  if (what === 'wide') { timeWider(); return; }
  if (what === 'month') { timePeeked(); timeStepMonth(Number(hit.dataset.step)); return; }
  if (what === 'spot') {
    const { id, lat, lon } = hit.dataset, note = id && brainNotes().find((one) => one.id === id), at = note ? whereOfNote(note)?.spot : { lat: Number(lat), lon: Number(lon), m: 1 };
    if (!at) return;
    const go = () => timeWhere({ lat: at.lat, lon: at.lon, exact: Boolean(at.m) }, true);
    if (earth) { if (earth.pick) earthPick(null, true); go(); return; }
    const held = time.want; if (!veilBusy) { earthOpen(iso, note && isoOf(note.at) === iso ? note.at : 0); earthThen = () => { if (time) time.want = held; const { aim } = earth; go(); if (earth.aim && earth.aim !== aim) { const { to } = earth.aim; earth.aim = null; earth.steps = []; earthWay(); earthLook(to); } }; }
    return;
  }
  if (what === 'day') { if (earth) earthClose(iso); else { timeClose(); dayGo(iso); } return; }
  const note = brainNotes().find((one) => one.id === hit.dataset.id); if (!note) return;
  const into = { sel: partOf(note.place), note: note.id };
  timeClose();
  if (view.brain) { brainGo(into); if (earth) earthClose(); return; } /* Mind is what lies under the Earth: the note is open there when it lifts */
  brainLeft = into; doorGo('brain');
}, true);

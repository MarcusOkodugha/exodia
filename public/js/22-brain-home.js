// The brain on Home: the card under the Exodia card, and the Dev menu on top of the page (light or dark, how fast the way
// into the brain ran). Both only while brainOn() (21-brain.js).
// The dark page itself (nightNow, darkSet) is for everyone.
const devSaved = (key) => { try { return localStorage.getItem(`exodia.${key}`); } catch { return null; } };
const devSave = (key, value) => { try { localStorage.setItem(`exodia.${key}`, value); } catch { /* private mode: until the page closes */ } };
// Light or dark is what the phone or computer says, also when it changes in the evening (Marcus, 30 Dec: "make it follow the user's system").
// exodia.night holds only a pick that differs from it: 'dark' or 'light'; empty follows. A '1' is from the old switch, which knew no
// following: it stays dark until the phone is dark too, and follows from then on. index.html reads the same before the first frame.
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
let nightPick = devSaved('night') || '', systemWas = systemDark.matches;
const pickSettles = () => { if (nightPick !== '1' || !systemDark.matches || document.hidden) return; nightPick = ''; devSave('night', ''); view.cardNight = false; devSave('cardNight', ''); };
const nightWanted = () => (nightPick === '1' || nightPick === 'dark' ? true : nightPick === 'light' ? false : systemDark.matches);
view.night ??= nightWanted();
view.cardNight ??= devSaved('cardNight') === '1';
pickSettles();
view.cardOff ??= devSaved('cardOff') === '1';
view.lift ??= ({ 1: 'on', top: 'top' })[devSaved('lift')] || ''; /* your figure stands in the deadlift, on its way up or locked out (Marcus, 30 Dec) */
const devRow = (name, options) => `<div class="devTopRow"><span>${name}</span><p>${options.map(([label, key, value, on]) => `<button data-switch="${key}" data-value="${value}" aria-pressed="${on}">${label}</button>`).join('')}</p></div>`;
// How the last way into the brain ran on this phone, measured while it moved.
const devPace = () => { const pace = body3d?.brainPace?.(); return pace?.frames ? `<div class="devTopRow"><span>Speed</span><p>Slowest picture on the way in ${pace.slowest} ms, ${pace.slow} of ${pace.frames} slow</p></div>` : ''; };
// The owner's phone sends how smoothly the body ran, by itself, when Exodia is put away: "v745 turn n120 slow3 …" as
// frames, slow ones (over 25 ms), the slowest and the average, the sharpness and the screen's width; "brainturn" is a turn
// inside the brain. Times only (/api/pace shows the last ones).
// "lost n2": how often the phone took the graphics away since the last time (28 Dec: half of Home blinked black on the iPhone, never
// seen here; this says whether that was it).
let lostTook = null;
const lostOnce = () => { lostTook ||= { n: 0, worst: 0, sum: 0 }; lostTook.n += 1; };
document.addEventListener('webglcontextlost', lostOnce, true);
const paceSend = () => {
  if (!view.isAdmin || !body3d?.paces) return;
  const all = { ...body3d.paces(), ...(darkTook ? { dark: darkTook } : {}), ...(lostTook ? { lost: lostTook } : {}), ...(insidePace ? { inside: insidePace } : {}) }, { sharp } = all; darkTook = lostTook = null; insidePace = inside ? { n: 0, slow: 0, worst: 0, sum: 0 } : null; delete all.sharp;
  for (const [what, one] of Object.entries(all)) if (one.n >= (['touch', 'dark', 'lost'].includes(what) ? 1 : 20)) noteUse('pace', `v${installedVersion()} ${what} n${one.n} s${one.slow || 0} w${Math.round(one.worst)} a${(one.sum / one.n).toFixed(1)} m${what.startsWith('brain') ? sharp.brain : sharp.move} r${sharp.spin} i${innerWidth}`);
  sendUse();
};
document.addEventListener('visibilitychange', () => { if (document.hidden) paceSend(); });
// How the start went on the owner's phone, sent a moment later by itself (a phone that swipes Exodia away says nothing
// more): "v748 cold i393 c310 p330 b1900", the screen's width, then when the card, its picture and the living brain were
// there, and after an opening "k480", the time from the tap until it stood there. Milliseconds since Exodia opened. Also l
// when loading began, f the figure built, h time out of sight, g the general picture stood in for a blank one, q how much
// of the living picture is drawn (percent) and t how often it was still blank.
const cold = { card: 0, picture: 0, brain: 0, away: 0 };
/* the time Exodia was out of sight is not waiting: it is taken off */
let awayFrom = document.hidden ? 0 : null;
document.addEventListener('visibilitychange', () => { if (document.hidden) awayFrom = performance.now(); else if (awayFrom !== null) { if (!cold.brain) cold.away += performance.now() - awayFrom; awayFrom = null; } });
const coldAt = (what) => { cold[what] ||= performance.now() - cold.away; };
const coldSend = ({ tap = 0 } = {}) => {
  if (!view.isAdmin) return;
  const more = [['l', cold.list], ['f', cold.figure], ['h', cold.away], ['g', cold.general], ['q', cold.share], ['t', cold.tries], ['k', tap]].map(([key, value]) => (value ? ` ${key}${Math.round(value)}` : '')).join('');
  noteUse('pace', `v${installedVersion()} cold i${innerWidth} c${Math.round(cold.card)} p${Math.round(cold.picture)} b${Math.round(cold.brain)}${more}`);
  setTimeout(sendUse, 1500);
};
// The card's figure takes a second or two to build. Until then you see it as this phone filmed it last time: a still picture
// in the first frame, and the film of its own turn on top a moment later, so it moves from the start (Marcus, 23 Dec: "the
// brain is frozen and then it starts to move"). The living figure starts behind it in the same pose at the same speed, and
// takes over in a quarter of a second. The very first time there is only the general still picture.
let headLive = false;
const HEAD_POSE = 1.2, STILLS = 'exodia-still-8';
const stillKind = () => (view.cardNight || view.night ? 'dark' : 'light');
const stillKept = () => { try { return JSON.parse(localStorage.getItem('exodia.stills8') || '{}'); } catch { return {}; } };
const stillGeneral = (kind) => `/head-${kind}.webp`;
const headStill = () => { const kind = stillKind(), kept = stillKept()[kind]; return headLive && !view.besideOpen ? '' : `<img class="headStill" src="${kept ? `/still/${kind}?k=${kept}` : stillGeneral(kind)}" data-general="${stillGeneral(kind)}" onerror="this.onerror=null;this.src=this.dataset.general" alt="" decoding="sync" draggable="false">`; };
// How much of a picture is drawn at all, in percent: 0 is an empty one. An iPhone can hand over an empty copy (22 Dec: the
// card stood empty), and an empty picture must never be kept or shown.
const headShare = (picture) => {
  const small = document.createElement('canvas'); small.width = small.height = 24;
  const pen = small.getContext('2d', { willReadFrequently: true }); pen.drawImage(picture, 0, 0, 24, 24);
  const dots = pen.getImageData(0, 0, 24, 24).data; let drawn = 0;
  for (let i = 0; i < dots.length; i += 4) if (Math.abs(dots[i] - dots[0]) + Math.abs(dots[i + 1] - dots[1]) + Math.abs(dots[i + 2] - dots[2]) + Math.abs(dots[i + 3] - dots[3]) > 24) drawn++;
  return drawn / 5.76;
};
const HEAD_DRAWN = 12;
// The film: FILM_COUNT pictures, about four seconds of the slow turn, from HEAD_POSE on. It only ever turns the one way (Marcus, 30 Dec: "it
// changes direction, the spin, and flashes"; v781 to v1108 it went back the same way, and the living figure went on backwards): when the
// living figure takes longer it slows down softly and waits there. film.js draws it in a worker, picture by picture, on one small canvas;
// before, one sheet of 14 million dots was moved about, and the card stood empty until the phone had drawn that part of it. The still
// picture stays behind it, so there is never nothing. Only the part of the card that is seen (its left is faded out).
const FILM_COUNT = 100, FILM_SOFT = 28, FILM_LEFT = 43, FILM_KEY = 'exodia.film7';
const SPIN = 0.006; // the figure's own slow turn, for each sixtieth of a second (idleSpeed in body3d.js)
const filmsKept = () => { try { return JSON.parse(localStorage.getItem(FILM_KEY) || '{}'); } catch { return {}; } };
const lookName = (canvas) => { let sum = 0; for (const letter of body3dSig) sum = (sum * 31 + letter.charCodeAt(0)) | 0; return [canvas.width, installedVersion(), sum].join('-'); };
let headFilm = null; // { el, crew, from, angles, times } while it plays
/* how long each picture stands: as long as the figure took to turn that far, and longer and longer towards the end, where it comes to rest */
const filmTimes = ({ angles, gap }) => { let at = 0; return angles.map((_, i) => { const slow = Math.max(0, (i - angles.length + 1 + FILM_SOFT) / FILM_SOFT), from = at; at += (i < angles.length - 1 ? (angles[i + 1] - angles[i]) / SPIN * 16.7 : gap) / (1 - 0.75 * slow * slow); return from; }).concat(at); };
const filmStart = async () => {
  const kind = stillKind(), kept = filmsKept()[kind];
  if (!kept || headLive || headFilm || matchMedia('(prefers-reduced-motion: reduce)').matches || !window.caches || !window.Worker || !HTMLCanvasElement.prototype.transferControlToOffscreen) return;
  const mine = headFilm = { el: null };
  try {
    const found = await (await caches.open(STILLS)).match(`/film/${kind}`), film = found && await found.blob();
    if (headFilm !== mine) return;
    if (!film || headLive || kind !== stillKind()) { headFilm = null; return; }
    const el = document.createElement('canvas'), { wide, high, k, angles, sizes } = kept, times = filmTimes(kept);
    el.className = 'headFilm'; el.setAttribute('aria-hidden', 'true'); el.width = Math.round(wide * k); el.height = Math.round(high * k); el.style.cssText = `left:${FILM_LEFT}px;width:${wide}px;height:${high}px`;
    const paper = el.transferControlToOffscreen(), crew = new Worker('/film.js');
    Object.assign(mine, { crew, angles, times });
    /* it says when its first picture stood there, by a clock both share */
    crew.onmessage = ({ data }) => { if (headFilm !== mine || !data.began) return; const now = performance.now(), told = data.began - performance.timeOrigin; mine.from = told > now || told < now - 3000 ? now : told; mine.el = el; filmHere(); };
    crew.onerror = () => { if (headFilm === mine) filmGone(); };
    crew.postMessage({ play: { canvas: paper, film, sizes, times } }, [paper]);
  } catch { if (headFilm === mine) filmGone(); }
};
/* the page was drawn: the film goes on in the new card */
const filmHere = () => {
  const box = headFilm?.el && document.querySelector('.brainCard .ideaFig');
  if (box && headFilm.el.parentNode !== box) box.querySelector('.headStill')?.after(headFilm.el);
};
/* where the film is right now, and how fast it turns (a step of the figure's own clock) */
const filmNow = () => {
  if (!headFilm?.el) return { at: HEAD_POSE, going: SPIN };
  const { from, angles, times } = headFilm, t = Math.max(0, performance.now() - from);
  if (t >= times[angles.length - 1]) return { at: angles.at(-1), going: 0 }; /* it waits: the living figure sets off from there, the same way */
  let i = times.findIndex((from) => from > t) - 1; if (i < 0) i = angles.length - 1;
  const j = Math.min(angles.length - 2, i), step = times[j + 1] - times[j];
  return { at: angles[j] + (angles[j + 1] - angles[j]) * Math.min(1, (t - times[j]) / step), going: (angles[j + 1] - angles[j]) / step * 16.7 };
};
const filmGone = () => { const film = headFilm; headFilm = null; film?.crew?.terminate(); film?.el?.remove(); };
// Filming: while the living figure passes the same place on its own round, nothing else going on, each picture it draws is
// handed to a worker (film.js). Once for every look and version; a round that is disturbed is thrown away, the next one counts.
let filmCrew = null;
const filmSoon = () => {
  const box = document.querySelector('.brainCard .ideaFig'), canvas = box?.querySelector('.body3dCanvas'), kind = stillKind();
  if (!canvas || !window.Worker || !window.OffscreenCanvas || !window.createImageBitmap || filmsKept()[kind]?.name === lookName(canvas)) return;
  let taken = null, last = 0, was = null, tries = 0, still = null;
  const paper = getComputedStyle(box.closest('.brainCard')).backgroundColor, stop = () => { body3d?.film(null); filmCrew?.terminate(); filmCrew = null; };
  const start = (from, to, k) => {
    taken = []; const wide = Math.round((to.width - FILM_LEFT) * k), high = Math.round(to.height * k);
    try { filmCrew ||= new Worker('/film.js'); } catch { stop(); return null; }
    filmCrew.postMessage({ begin: { count: FILM_COUNT, wide, high, paper } });
    return { x: Math.round((to.left - from.left + FILM_LEFT) * k), y: Math.round((to.top - from.top) * k), wide, high, k };
  };
  let cut = null;
  body3d.film((picture, angle, now, speed) => {
    const round = Math.atan2(Math.sin(angle - HEAD_POSE), Math.cos(angle - HEAD_POSE)), before = was; was = round;
    if (view.route !== 'home' || view.brain || view.body3dOpen || view.menu || !canvas.isConnected || kind !== stillKind()) { stop(); return; }
    if (taken && (speed < 0.0055 || now - last > 110)) { taken = null; if (++tries > 6) stop(); }
    if (!taken) {
      if (speed < 0.0055 || round < 0 || round > 0.1 || before > 0) return; /* before: null at the very start, when it sets off from there */
      const here = document.querySelector('.brainCard .ideaFig'); if (!here?.contains(canvas)) return;
      const from = canvas.getBoundingClientRect(), to = here.getBoundingClientRect(); cut = start(from, to, canvas.width / from.width);
      if (!cut) return;
      still = headCopy(canvas, here, kind); /* the still picture is the film's first one */
    }
    last = now; taken.push([angle, now]);
    createImageBitmap(picture, cut.x, cut.y, cut.wide, cut.high).then((one) => filmCrew?.postMessage({ picture: one }, [one])).catch(stop);
    if (taken.length < FILM_COUNT) return;
    body3d.film(null);
    const all = taken, name = lookName(canvas), begun = all[0][0];
    filmCrew.onmessage = ({ data }) => {
      filmCrew?.terminate(); filmCrew = null;
      if (!data.kept) return;
      try { localStorage.setItem(FILM_KEY, JSON.stringify({ ...filmsKept(), [kind]: { name, wide: cut.wide / cut.k, high: cut.high / cut.k, k: cut.k, sizes: data.sizes, gap: Math.round((all.at(-1)[1] - all[0][1]) / (all.length - 1) * 10) / 10, angles: all.map(([one]) => Math.round((HEAD_POSE + one - begun + Math.atan2(Math.sin(begun - HEAD_POSE), Math.cos(begun - HEAD_POSE))) * 10000) / 10000) } })); } catch { return; }
      stillKeep(still, kind, name);
    };
    setTimeout(() => filmCrew?.postMessage({ keep: { cache: STILLS, url: `/film/${kind}` } }), 300);
  });
};
const headCopy = (canvas, box, kind) => {
  const from = canvas.getBoundingClientRect(), to = box.getBoundingClientRect(), k = canvas.width / from.width;
  const copy = document.createElement('canvas'); copy.width = Math.round(to.width * k); copy.height = Math.round(to.height * k);
  const pen = copy.getContext('2d');
  if (kind === 'dark') { pen.fillStyle = getComputedStyle(box.closest('.brainCard')).backgroundColor; pen.fillRect(0, 0, copy.width, copy.height); } /* light on black has no edge of its own to cut out */
  if (copy.width && copy.height) pen.drawImage(canvas, Math.round((to.left - from.left) * k), Math.round((to.top - from.top) * k), copy.width, copy.height, 0, 0, copy.width, copy.height);
  return copy;
};
const stillKeep = (copy, kind, name) => { if (!copy?.width || headShare(copy) < HEAD_DRAWN || !window.caches) return; copy.toBlob((picture) => { if (picture) caches.open(STILLS).then((cache) => cache.put(`/still/${kind}`, new Response(picture))).then(() => localStorage.setItem('exodia.stills8', JSON.stringify({ ...stillKept(), [kind]: name }))).catch(() => {}); }, 'image/webp', 0.92); };
let headComing = null; // the figure it is waiting for
const headArrives = (tries = 0) => {
  if (headLive || !body3d || body3d.debug.state().lost || (!tries && headComing === body3d)) return; /* its graphics are gone: headLost or a new figure calls again */
  const one = headComing = body3d, first = !cold.brain;
  coldAt('brain');
  const box = document.querySelector('.brainCard .ideaFig'), canvas = box?.querySelector('.body3dCanvas'), kind = stillKind();
  const root = document.documentElement.classList;
  const done = () => { if (headLive || headComing !== one) return; headLive = true; headComing = null; root.add('headLive'); setTimeout(() => { if (headLive) filmGone(); }, 400); if (first) setTimeout(() => coldSend(), 1500); filmSoon(); };
  if (!canvas || view.body3dOpen || view.brain) { done(); return; }
  const { at, going } = filmNow();
  body3d.pose(at, () => {
    if (headComing !== one) return;
    const copy = headCopy(canvas, box, kind);
    cold.share = copy.width && copy.height ? headShare(copy) : 0; cold.tries = tries;
    /* Nothing drawn yet: the picture stays where it is until there is. */
    if (cold.share < HEAD_DRAWN && tries < 12) { setTimeout(() => { if (headComing === one) headArrives(tries + 1); }, 250); return; }
    /* it stands there behind the film first, then the film goes: a phone can take a moment to show it */
    /* and its first picture takes the phone a while to draw: by then the film has gone on, so it is put where the film is now */
    root.add('headHere'); requestAnimationFrame(() => setTimeout(() => { if (headComing !== one || body3d !== one) return; const now = filmNow(); if (view.body3dOpen || view.brain) done(); else one.pose(now.at, done, now.going); }, 100));
  }, going);
};
// The phone took the graphics away: the card shows its picture and film again until the figure is back (30 Dec: Home stood without its brain).
const headLost = ({ target }) => {
  if (!brainOn() || !body3d || target !== body3d.debug.state().canvas) return;
  const was = headLive; headLive = false; headComing = null; document.documentElement.classList.remove('headLive', 'headHere');
  if (was) { filmGone(); if (!view.brain && !view.body3dOpen) render(); }
};
document.addEventListener('webglcontextlost', headLost, true);
document.addEventListener('webglcontextrestored', ({ target }) => { if (body3d && target === body3d.debug.state().canvas) setTimeout(() => { if (body3d?.brainState().ready) headArrives(); }, 100); }, true);
document.addEventListener('load', ({ target }) => {
  if (!target?.classList?.contains('headStill')) return;
  coldAt('picture');
  if (target.src.endsWith(target.dataset.general)) return;
  try { if (headShare(target) >= HEAD_DRAWN) return; } catch { /* then the general one is the safe one */ }
  cold.general = 1; target.src = target.dataset.general;
}, true);
// In the Developer list (07-admin.js), the only place for things like this (Marcus, 25 Dec: no second Dev button on Home).
const brainDev = () => (brainOn() ? `<div class="devTopIn">
    ${devRow('Dark mode', [['Off', 'dark', 'off', !view.night && !view.cardNight], ['Mind only', 'dark', 'card', !view.night && view.cardNight], ['Everything', 'dark', 'all', view.night]])}
    ${devRow('Mind card', [['Shown', 'mind', 'shown', !view.cardOff], ['Hidden', 'mind', 'hidden', view.cardOff]])}
    ${devRow('Your body', [['Standing', 'lift', '', !view.lift], ['Deadlift', 'lift', 'on', view.lift === 'on'], ['Locked out', 'lift', 'top', view.lift === 'top']])}
    ${menuDev()}
    ${devPace()}
  </div>` : '');
// Dark on this device: 'off', 'card' (the Mind card only, Developer list) or 'all'. The switch in Settings (darkRow, 08) and the Developer list both set it here.
const devKeep = (key, on) => { view[key] = on; devSave(key, on ? '1' : ''); };
// A pick that is what the phone says anyway is no pick: from there it follows again. So one switch does it all, without a third choice.
const darkSet = (value) => {
  view.night = value === 'all'; nightPick = view.night === systemDark.matches ? '' : view.night ? 'dark' : 'light'; devSave('night', nightPick);
  devKeep('cardNight', value === 'card'); nightNow(); render();
};
let lookHeld = false;
// The phone went light or dark. Only while Exodia is in sight: on the way out iOS takes a picture of the app in both looks and says so each time.
const systemTurned = () => {
  if (document.hidden || systemWas === systemDark.matches) return;
  systemWas = systemDark.matches; pickSettles();
  const night = nightWanted(); if (night === view.night) return;
  view.night = night; lookHeld = true; nightNow();
};
systemDark.addEventListener?.('change', systemTurned);
document.addEventListener('visibilitychange', systemTurned);
for (const type of ['pageshow', 'focus']) window.addEventListener(type, systemTurned);
const nightNow = () => {
  const night = Boolean(view.night || view.briefDark), card = brainOn() && view.route === 'home' && !view.cardOff && !view.besideOpen;
  if (night !== document.documentElement.classList.contains('night')) {
    document.documentElement.classList.toggle('night', night);
    barTint();
    if (tintShown) { tintShown = null; topTint(); } /* an open menu: the bar takes the dimmed colour of the new page */
  }
  if (lookHeld && !view.briefDark) { lookHeld = false; renderSoon(); } /* the brief and the Wrapped are dark by themselves: the page under them waits */
  body3d?.brainNight?.(card && (night || view.cardNight), night, card);
};
document.addEventListener('click', (event) => {
  const hit = event.target.closest?.('.devTopRow [data-switch]');
  if (!hit) return;
  event.preventDefault(); event.stopImmediatePropagation();
  const { switch: name, value } = hit.dataset;
  if (name === 'dark') { darkSet(value); return; }
  if (name === 'menu') { menuSet(value); return; }
  if (name === 'lift') { view.lift = value; devSave('lift', value === 'on' ? '1' : value); render(); return; }
  devKeep('cardOff', value === 'hidden');
  nightNow(); render();
}, true);
const noteTap = (note) => { const tick = notesOn() ? noteTick(note) : ''; return `${tick && `<div class="inNoteRow${note.done ? ' done' : ''}">`}${tick}<button class="inNote" data-brain-note="${note.id}" style="--place:var(${placeOf(note.place).colour})">${tick ? '' : '<i></i>'}<span>${esc(note.text)}</span></button>${tick && '</div>'}`; };
// A twin of the Exodia card for the brain: your newest notes, and your own head. Tap the head to go in.
const brainCard = () => {
  if (!brainOn() || view.cardOff) return '';
  // The figure is built when Exodia has been open for a moment (the end of 19-inputs.js), never while Home starts, so the
  // box answers at once. Until then a still picture stands there (headStill).
  // Whatever is missing, the card stays and says what it needs (22 Dec: it must never just be gone).
  // Mind needs no weight or sex: somebody new sees a plain figure and gets in at once (29 Dec; before, without them, the brain icon and the
  // brief led nowhere). Their own shape comes when they add them; the pill over the box asks for that.
  const growing = view.body3dOpen && growOn(); /* the clock's strip under the whole body, as on Trends */
  const slot = body3d ? body3dSlot('one', [timePerson() || (growing ? growPerson(growDate()) : body3dPerson('me', state.name || '', state.body?.cm, strengthColour, strengthLabel))], '') : '';
  coldAt('card');
  const needs = body3dState === 'failed' ? '<button class="inNote brainEmpty" data-brain-open>Your head did not load. Tap to try again</button>' : '';
  const own = brainNotes().filter((note) => !note.under), notes = notesOn() ? byDay(own) : own;
  if (!headLive && !headFilm) setTimeout(filmStart, 0);
  return `<section class="card brainCard${view.cardNight || view.night ? ' night' : ''}">
    <div class="brainCardIn"><button class="oneHead" data-brain-open><span class="headName">Mind</span>${notes.length ? `<span class="brainCount num">${notes.length} ${notes.length === 1 ? 'note' : 'notes'}</span>` : ''}</button>${needs || (notes.length ? notes.filter((note) => !note.done || doneHere.has(note.id)).slice(0, 3).map(noteTap).join('') : '<button class="inNote brainEmpty" data-brain-open>Tap your head and write what is on your mind</button>')}</div>
    <div class="ideaFig bust" style="height:178px"><div class="ideaFigIn" style="--tall:800px">${slot}</div>${headStill()}<button class="ideaTap" data-brain-open aria-label="Open mind"></button></div>
  </section>${growing ? growPanel() : ''}`;
};
nightNow();
addEventListener('hashchange', () => { if (!view.brain) { doneHere.clear(); orderHere.clear(); } setTimeout(nightNow, 0); });

// A line cut off at the edge fades there; with the mouse resting on it the rest slides into view, and back (Marcus, 23 Dec).
document.addEventListener('pointerover', (event) => {
  if (event.pointerType !== 'mouse') return;
  const line = event.target.closest?.('.inNote > span');
  if (!line || line.readAnim || line.contains(event.relatedTarget)) return;
  const over = line.scrollWidth - line.clientWidth;
  if (over < 2 || reducedMotion.matches) return;
  line.readAnim = line.animate([{ textIndent: '0px' }, { textIndent: `-${over + 6}px` }], { duration: Math.min(6000, 500 + over * 24), easing: 'ease-in-out', fill: 'forwards' });
});
document.addEventListener('pointerout', (event) => {
  const line = event.target.closest?.('.inNote > span');
  if (!line?.readAnim || line.contains(event.relatedTarget)) return;
  const slide = line.readAnim; line.readAnim = null;
  slide.reverse(); slide.onfinish = () => slide.cancel();
});

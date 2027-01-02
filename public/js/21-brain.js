// The brain on the anatomy (brain3d.js draws it, body3d.js holds it): your notes live in the parts of the brain, and
// training notes light the muscles they are about. One figure and one opened page: the muscles, their list and the tools
// are the anatomy page's own; tapping the brain adds its parts to that same page.
//
// view.brain: null (the body) or { sel, note }: in the brain, the open part (0 to 7) and the open note.
// view.unlocked: locked notes show. It hides them on screen for a demo; it is not encryption.
// A beta (docs/OPERATIONS.md): brainOn() is false for everyone but Marcus until it is launched, and then nothing here is
// loaded, drawn or listened to. Notes are kept on this device (NOTES_KEY, one list per profile) and on your other devices (17d-notesync.js); a locked one is never sent.
const brainOn = () => featureOn('brain');
// Every kind of note lies in one direction, with a colour and a brain part of its own: "you only need to look in one direction to
// find all the things about that category. Only the symmetrical one, like maybe projects can be big in the center" (Marcus, 26 Dec).
// No brain part says left or right (Marcus, 26 Dec: "why even put right and left?"): each is in one place, and from outside, face to face, its left is on your right.
// So Projects (in front), Thoughts (at the back) and Movement (underneath) are in the middle, the others on one side. `where` is how you
// find it from inside, looking at Projects. Where a note goes, the first yes wins: something to do, an idea, my body, a project, a person, a thing or a place; else it is a thought.
const BRAIN_PARTS = [
  { id: 'work', name: 'Projects', latin: 'Prefrontal cortex', where: 'Straight ahead', why: 'Plans what comes next', color: '--clay' },
  { id: 'todo', name: 'To do', latin: 'Motor cortex', where: 'Left', why: 'Turns a plan into action', color: '--exodiaInk' },
  { id: 'ideas', name: 'Ideas', latin: 'Parietal lobe', where: 'Right', why: 'Puts things together in a new way', color: '--mindIdeas' },
  { id: 'finds', name: 'Finds', latin: 'Temporal lobe', where: 'Left, low', why: 'Knows what things are called', color: '--mindFinds' },
  { id: 'people', name: 'People', latin: 'Fusiform gyrus', where: 'Right, low', why: 'Knows faces', color: '--mindPeople' },
  { id: 'thoughts', name: 'Thoughts', latin: 'Precuneus', where: 'Behind you', why: 'Where your mind wanders', color: '--mindThoughts' },
  { id: 'training', name: 'Movement', latin: 'Cerebellum, spinal cord', where: 'Below', why: 'Training, sleep, food and how it feels', color: '--avatar4' },
  { id: 'memories', name: 'Memories', latin: 'Hippocampus', where: 'Left, deep', why: 'What you have lived, deep inside', color: '--mindMemories' }
];
const partOf = (id) => BRAIN_PARTS.findIndex((part) => part.id === id);
const LOCK_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2.4"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>';
const UNLOCK_ICON = LOCK_ICON.replace('M8 10.5V8a4 4 0 0 1 8 0v2.5', 'M8 10.5V8a4 4 0 0 1 7.7-1.5');

// The notes on this device: [{ id, place, text, date, time, muscles?, locked? }], newest first.
const NOTES_KEY = () => `exodia.notes.${syncState?.profile || 'new'}`;
let notesFrom = null; // whose notes are open
const loadBrainNotes = () => {
  if (notesFrom === NOTES_KEY()) return;
  notesFrom = NOTES_KEY();
  view.brainNotes = [];
  if (view.sandbox || state.demo) return;
  try { const kept = JSON.parse(localStorage.getItem(notesFrom) || '[]'); if (Array.isArray(kept)) view.brainNotes = kept; } catch { /* private mode: they last as long as the page */ }
};
const saveBrainNotes = () => {
  if (view.sandbox || state.demo) return;
  if (notesOn()) brainSaved(); // the box and the calendar (17b-notes.js) keep the same list
  try { localStorage.setItem(NOTES_KEY(), JSON.stringify(view.brainNotes)); } catch { view.status = 'This phone has no room for the note. Copy it before you close Exodia.'; }
  if (notesOn()) noteSaved(); // and it goes to your other devices (17d-notesync.js)
};
view.brainNotes = [];
// A note about something that happens on a date shows that date. Notes under another note (same topic) stay folded into it.
const SHORT_DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }), LONG_DAY = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const spanText = ({ from, to }) => [from, to].filter(Boolean).map((at) => `${LONG_DAY.format(new Date(at)).replace(',', '')} ${at.slice(11, 16)}`).join(' to ');
const topicNotes = (note) => brainNotes().filter((one) => one.id !== note.id && one.under && (one.under === note.id || one.under === note.under));
const noteWhen = (note) => (notesOn() && note.place !== 'todo' && noteOn(note).iso !== isoOf(note.at) ? noteStamp(note) : note.from ? SHORT_DAY.format(new Date(note.from)) : note.date === todayIso() ? note.time || 'Today' : dayLabel(note.date));
const brainNotes = () => (loadBrainNotes(), view.brainNotes).filter((note) => view.unlocked || !note.locked);
const notesIn = (part) => { const list = brainNotes().filter((note) => note.place === BRAIN_PARTS[part].id && (note.id === view.brain?.note || listed(note))); return notesOn() ? (BRAIN_PARTS[part].id === 'training' ? trainingFirst(byDay(list)) : BRAIN_PARTS[part].id === 'work' ? projNotes(true) : inProjects(byDay(list))) : list; };
const listed = (note) => (!note.under || note.own) && (!note.done || doneHere.has(note.id)); /* a note folded into another shows in its part only while it is open: you came to it by a link */
const doneHere = new Set(); /* done while you are in the brain: it stays in its list until you leave */
// A dot for every note, and a line between two that really belong together (relatedTo in 17b-notes.js: about the same thing, or one
// came from the other; never only the same project, topic or person). The newest 80 notes, at most two lines out of each. Worked out once per change of the list.
let pairsWere = { key: '', pairs: [] };
const notePairs = () => {
  const list = brainNotes(), key = `${list.length}|${list[0]?.id}|${notesOn() ? notesStamp : 0}|${view.unlocked}|${typeof WORDS_EN}`;
  if (pairsWere.key === key) return pairsWere.pairs;
  const pairs = new Map(), add = (one, two) => pairs.set([one, two].sort().join('|'), [one, two]);
  const there = new Set(list.map((note) => note.id));
  for (const note of list) for (const id of note.ties || []) if (there.has(id)) add(note.id, id); /* by hand: always, however old */
  for (const note of list.slice(0, 80)) { if (note.under) add(note.id, note.under); if (notesOn() && note.tags) for (const other of relatedTo(note, 2)) add(note.id, other.id); }
  if (notesOn()) songsAll().forEach((note, at, all) => { if (at) add(all[at - 1].id, note.id); }); /* 46-projects.js */
  pairsWere = { key, pairs: [...pairs.values()] };
  return pairsWere.pairs;
};
const beadList = () => (view.brain?.find ? mindFound() : brainNotes()).filter(timeUntil).map((note) => ({ id: note.id, section: partOf(note.place) }));
let tied = null; /* the two notes you went between that have no line of their own */
const beadsNow = () => { brainLive = null; body3d?.brainFull?.(partsFull()); /* a part nothing is in yet is dim */ if (growing) return; /* they are coming one by one (33-mind.js) */ body3d?.brainNotes?.(beadList(), tied ? [...notePairs(), tied] : notePairs()); };
// While you write, the note's dot is already there, in the part it will land in, and its lines grow to the notes it goes
// with. The dot keeps its place when you send: the note gets the same id.
let brainLive = null, liveTimer = 0;
const brainDraft = () => {
  if (!view.brain || !body3d?.brainNotes) return;
  if (findAsked() !== null || view.brain.find?.live) { if (brainLive) beadsNow(); findLive(); if (findAsked() !== null) return; } /* a search: what it finds is lit (45-find.js) */
  const text = (document.getElementById('draft')?.value || (view.listening && view.heardSoFar) || '').trim();
  if (text.length < 3 || view.noteAdd /* it goes to the note you have open: the brain stays there */ || forTheLog(text) || /\n/.test(text)) { if (brainLive) { beadsNow(); syncBrainList(); } return; }
  const { sel } = view.brain, sorted = notesOn() ? sortNote(text) : { place: PLACE_RULES.find(([, rule]) => rule.test(text))?.[0] || 'thoughts', tags: [], topic: '' };
  const project = PROJECT_SAID.test(text) ? 'Exodia' : '', place = notesOn() ? placeGoes(text) : sel !== null ? BRAIN_PARTS[sel].id : sorted.place;
  const note = { id: brainLive?.id || `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, at: Date.now(), text, place, tags: sorted.tags, topic: sorted.topic, project };
  const goes = notesOn() ? relatedTo(note, 3) : [], key = `${place}|${goes.map((one) => one.id).join()}`;
  if (brainLive?.key === key) return;
  const fresh = !brainLive || brainLive.key.split('|')[0] !== place || goes.length > 0;
  brainLive = { id: note.id, key, place, goes: goes.map((one) => one.id) };
  const part = partOf(place);
  body3d.brainNotes([...beadList(), { id: note.id, section: part }], [...notePairs(), ...goes.map((one) => [note.id, one.id])], note.id, fresh);
  if (sel === null) body3d.brainLook?.(part);
  syncBrainList();
};
document.addEventListener('input', (event) => { if (event.target.id === 'draft' && view.brain) { clearTimeout(liveTimer); liveTimer = setTimeout(brainDraft, 140); } });

// Where the brain sits on the screen: left of the list on the computer; in the middle, high up, on a phone, with its cord
// running down the whole screen.
const LEG_MUSCLES = new Set(['quads', 'glutes', 'hamstrings', 'adductors', 'calves', 'lowerBack', 'abs']);
// On a wide screen the list is a little wider and the head stands in the middle of the screen; on a narrower one it only steps aside as
// far as the list needs (Marcus, 27 Dec: "the head should still be centered. Dynamic, but try to keep it centered if it's possible").
const mindWide = () => Math.max(Math.min(460, innerWidth * 0.26 + 16), Math.min(600, innerWidth * 0.5 - 376)) + 58; /* the list and the icons at its right: --mindWide in brain.css is the same */
const headX = (half) => Math.max(0.36, 0.5 - Math.max(0, mindWide() + half - innerWidth / 2) / innerWidth);
// The box and the head stand on one line, always (Marcus, 28 Dec: "I told you to center the head, and you didn't center the prompt box"): the
// head steps aside as far as the list needs beside the head or the box, whichever is wider; under the timeline the list is away and both stand in
// the middle, on the line of the day. --mindMid in brain.css is the same place for the box, held by tools/line-check.cjs.
const mindMid = () => Math.round(document.documentElement.classList.contains('timeOn') ? innerWidth / 2 : headX(Math.max(innerHeight * 0.3 + 40, Math.min(304, innerWidth / 2 - 342) + 8)) * innerWidth);
const brainFrame = (look = 'brain') => (desktopQuery.matches
  ? { view: look, fx: look === 'whole' ? headX(innerHeight * 0.2) : mindMid() / innerWidth /* the names keep clear of the list by themselves (namesLaid) */, fy: look === 'whole' ? 0.5 : look === 'brain' ? 0.43 : 0.41, wide: 0.42, tall: look === 'whole' ? 0.92 : look === 'brain' ? 0.56 : 0.74 }
  : look === 'whole' ? { fx: 0.5, fy: 0.5, wide: 0.94, tall: 0.84 } : { view: look, fx: 0.5, fy: look === 'brain' ? Math.max(0.2, 0.145 + 46 / innerHeight) : 0.26, /* the top of the head just under the cross (Marcus, 23 Dec) */ wide: look === 'brain' ? 0.60 : 0.9, tall: look === 'brain' ? 0.30 : 0.5 });
// The bar on top of an iPhone, one colour with the page under it. An installed app copies it from a solid strip that stands still
// at the top (.barStrip, never seen itself), and looks at it only when such a strip comes or goes (WebKit's willCommitMainFrameData
// and fixedContainerEdges, read 23 Dec): so every step of colour is a new strip in the old one's place. Safari itself reads theme-color.
let barWas = '';
const barPaint = (colour, again = false) => {
  if (!colour || (colour === barWas && !again)) return;
  barWas = colour;
  const meta = document.querySelector('meta[name="theme-color"]'), strip = document.querySelector('.barStrip'), next = strip?.cloneNode();
  if (meta && meta.getAttribute('content') !== colour) meta.setAttribute('content', colour);
  if (next) { next.style.backgroundColor = colour; strip.replaceWith(next); }
};
const inTheDark = () => Boolean(view.brain || (typeof earth !== 'undefined' && earth)); /* asked before 23-earth.js is there, too */
const barColour = () => getComputedStyle(document.documentElement).getPropertyValue(inTheDark() || (typeof music !== 'undefined' && music) ? '--room' : '--bg').trim();
// Dark in the brain and on the Earth, the page's own colour everywhere else. While the smoke moves, the smoke colours the bar.
const barTint = () => {
  const dark = inTheDark(), meta = document.querySelector('meta[name="theme-color"]'), colour = barColour();
  document.documentElement.classList.toggle('brainDark', dark);
  if (meta && !dark) meta.dataset.base = colour;
  if (!veilBusy) barPaint(colour);
};
/* On the hint itself: set on the whole page, the phone works out every element's look again. */
const onMap = () => typeof earth !== 'undefined' && Boolean(earth); /* asked before 23-earth.js is there, too */
const brainHint = () => { if (view.brain || onMap()) document.querySelectorAll('.dock .hint').forEach((hint) => hint.style.setProperty('--bnHint', JSON.stringify(deciding() ? decideHint() : view.noteAdd ? noteHint() : onMap() || view.brain.sel === null ? 'Write a note' : `Write in ${BRAIN_PARTS[view.brain.sel].name}`))); };
const brainShow = () => {
  const { brain } = view, root = document.documentElement;
  if (brain && !body3d?.brainSet) return;
  root.classList.toggle('inBrain', Boolean(brain)); mindWrap();
  barTint();
  insideLook();
  if (!brain) { namesOut(); pageBack(); insideGone(); guideClose(); if (root.classList.contains('brainBody')) view.growOpen = null; root.classList.remove('brainBody'); body3d?.brainSet?.({ on: false }); boxSync(); return; }
  brainHint();
  const at = peek || brain, note = view.brainNotes.find((one) => one.id === at.note); /* peek: what the mouse rests on (30-hover.js) */
  const lit = (!peek && note?.muscles) || [];
  const whole = Boolean(brain.body);
  root.classList.toggle('brainBody', whole); fleshSays();
  if (!whole && growOn()) view.growOpen = null; /* the clock belongs to the whole body */
  const look = whole ? 'body' : lit.length ? (lit.some((key) => LEG_MUSCLES.has(key)) ? 'body' : 'cord') : at.sel === 6 || at.part === 6 ? 'cord' : 'brain';
  body3d.brainSet({ on: true, sel: peek ? peek.part : brain.sel, lit, bead: note || (frontId && !whole) ? body3d.brainBead?.(note?.id || frontId) ?? -1 : -1, ...brainFrame(whole ? 'whole' : look), view: look, whole, turn: !brain.stay, flesh: Boolean(view.flesh), now: Boolean(peek) });
  if (lit.length) body3d.brainFace?.(lit[0]);
  boxSync();
};
const brainGo = (brain) => { guideLeft(); if (view.wrapOpen && !brief && !desktopQuery.matches && brain && (brain.sel !== null || brain.note || brain.find)) wrapPanel(false); /* a tap on the brain or a note: the notes are there again */ if (view.decide && (!brain || brain.body || brain.sel !== view.brain?.sel || (brain.note && brain.note !== view.decide.note))) decideOff(); const found = JSON.stringify(view.brain?.find), key = mindKey(); mindGrowEnd(); peek = null; dotPicked(); if (brain?.note && brain.note !== view.brain?.note) noteUsed(brain.note); const part = view.brain?.sel; if (!brain || brain.body || brain.sel !== view.brain?.sel || brain.note) frontId = null; view.brain = brain; if (mindKey() !== key) { mindWas = mindShown; mindShown = MIND_FIRST; touchHere.clear(); frontId = null; } const again = JSON.stringify(brain?.find) !== found; if (again) beadsNow(); brainShow(); timeSync(); /* the strip goes along between the brain and the whole body, on the same day */ syncBrainList(); if (brain && !brain.body && again) namesIn(); else if (brain) namesOf(); /* a part's own names */ if (again && brain?.find && mindFound().length) body3d?.brainLook?.(partOf(mindFound()[0].place)); };
// To another note, by a link, its dot or its name. Tied to the one you are at: you travel along the line between them, so you
// see how they belong together (Marcus, 25 Dec). Your words are there at once, the figure follows. The way back stays first in its links.
// at: the note whose link was tapped, also when it isn't the open one (Marcus, 26 Dec: "it should be easy to travel between them").
let cameFrom = null; /* { id, from } */
const brainTo = (note, at = null) => {
  const from = at || view.brain.note || frontId, was = view.brainNotes.find((one) => one.id === from), sel = partOf(note.place);
  if (was && was !== note) cameFrom = { id: note.id, from };
  brainGo({ sel, note: note.id });
  if (was && was !== note) { const home = partOf(was.place); tieFor(was, note, Boolean(at)); if (inside) insideTravel(from, note.id); else body3d?.brainTravel?.(from, note.id, home); }
  if (desktopQuery.matches) setTimeout(() => { if (view.brain?.note === note.id && !writing) brainStepNote(); }, 380); /* its part has folded out by then */
};
// Only the strongest ties have a line in the brain (notePairs). One you go along gets its line too, until you go along another.
const tieFor = (one, two, linked) => {
  const made = body3d?.brainMade?.()?.made;
  if (!made || made.wayOf(one.id, two.id) || !(linked || (notesOn() && one.tags && relatedTo(one, 8).includes(two)))) return;
  tied = [one.id, two.id]; beadsNow();
};
// From a note on a page to one it is tied to: the dark opens at the first and you go along the line to the other.
const brainArrive = (note, from) => {
  const was = brainNotes().find((one) => one.id === from);
  if (!was || was === note || view.brain?.note !== note.id) return;
  cameFrom = { id: note.id, from }; tieFor(was, note, true); syncBrainList();
  body3d.brainTravel?.(from, note.id, partOf(was.place), 420);
};
// A second tap that lands on what the first one just opened is not meant for it.
let brainOpenedAt = 0;
/* by when the finger landed, not when a busy phone got round to it */
const justOpened = () => (window.event?.timeStamp ?? performance.now()) - brainOpenedAt < 400;
// The 3D body didn't start (no answer from the network, or the graphics gave up): a tap asks for it again.
const brainRetry = () => { body3dState = 'idle'; loadBody3d(); render(); };
// The way in and out. Darkness grows from the middle out until it has swallowed the page; behind the dark everything heavy happens
// at once (the figure moves, the page redraws), then it opens, from the middle out too. It is drawn live in a worker of its own
// (public/smoke.js), so it runs evenly however busy Exodia is; a phone that can't do that gets a plain soft dark.
let veil = null, veilBusy = false, darkTook = null; /* how long the work behind the dark held the phone up (22-brain-home.js sends it) */
let smoke = null; /* the worker, once it says it can draw */
let smokeComing = null; /* the worker while it gets ready */
// The computer or phone can take the graphics away (sleep, a long time in the background). The smoke then gets a new sheet and a new
// worker by itself; before, one such loss left a plain dark until you reloaded (Marcus, 27 Dec: "Where is the doom smoke", tools/smoke-check.cjs).
const smokeMake = () => {
  if (smoke || smokeComing || !veil) return;
  if (veil.classList.contains('on')) { setTimeout(smokeMake, 300); return; }
  try {
    const sheet = document.createElement('canvas'); veil.firstChild.replaceWith(sheet);
    const worker = smokeComing = new Worker('/smoke.js'), canvas = sheet.transferControlToOffscreen();
    const gone = () => { worker.terminate(); if (smoke === worker) smoke = null; if (smokeComing === worker) smokeComing = null; };
    worker.onmessage = ({ data }) => {
      if (data.ok) { smoke = worker; smokeComing = null; return; }
      gone(); if (data.lost) lostOnce(); if (data.lost && !document.hidden) setTimeout(smokeMake, 300);
    };
    worker.onerror = gone;
    worker.postMessage({ canvas }, [canvas]);
  } catch { smokeComing = null; /* no worker that draws */ }
};
document.addEventListener('visibilitychange', () => { if (!document.hidden) smokeMake(); });
const veilMade = () => {
  if (veil) return veil;
  veil = document.createElement('div');
  veil.setAttribute('aria-hidden', 'true');
  veil.className = 'brainVeil';
  veil.innerHTML = '<canvas></canvas><i></i>';
  document.body.appendChild(veil);
  /* The dark lies over everything while it opens. A tap on a way out that you already see goes through it. */
  veil.addEventListener('click', (event) => {
    if (!veil.classList.contains('lift')) { veilSkip?.(); return; }
    veil.style.pointerEvents = 'none'; const under = document.elementFromPoint(event.clientX, event.clientY); veil.style.pointerEvents = '';
    const door = under?.closest?.('[data-door]');
    if (door) doorGo(door.dataset.door); else if (under?.closest?.('.earthClose')) earthClose(); else if (under?.closest?.('.body3dClose')) brainClose();
  });
  smokeMake();
  return veil;
};
const toneOf = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const smokeGo = (way, ms, from, flow, top) => {
  const root = getComputedStyle(document.documentElement), tone = (name) => toneOf(root.getPropertyValue(name).trim()).map((v) => v / 255);
  smoke?.postMessage({ way, ms, from: performance.timeOrigin + from, flow, top, wide: innerWidth, high: innerHeight, room: tone('--room'), light: tone('--onRoom') });
};
// How much of the page's top edge the smoke covers (0 to 1), t of the way: the smoke's own sum (public/smoke.js), taken along
// that edge, so the bar turns with the smoke as it gets there and not on a clock of its own.
const smokeLean = (x, y) => { const f = (v) => v - Math.floor(v); let [a, b, c] = [f(x * 0.1031), f(y * 0.1030), f(x * 0.0973)]; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return [f((a + b) * c) * 2 - 1, f((a + c) * b) * 2 - 1]; };
const smokeNoise = (x, y) => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = (v) => v * v * v * (v * (v * 6 - 15) + 10), mix = (p, q, k) => p + (q - p) * k, dot = (dx, dy) => { const [p, q] = smokeLean(ix + dx, iy + dy); return p * (fx - dx) + q * (fy - dy); };
  return 0.5 + 0.62 * mix(mix(dot(0, 0), dot(1, 0), u(fx)), mix(dot(0, 1), dot(1, 1), u(fx)), u(fy));
};
const smokeCloud = (x, y) => { let n = 0, k = 0.52; for (let i = 0; i < 4; i++) { n += k * smokeNoise(x, y); [x, y] = [1.6 * x - 1.2 * y + 7.3, 1.2 * x + 1.6 * y + 7.3]; k *= 0.5; } return n; };
const smooth = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
const smokeAtTop = (way, t, flow) => {
  const lift = way === 'lift', go = lift ? 0.22 + 0.72 * t ** 1.1 : 0.20 + 0.78 * t ** 1.25, [w, h] = [innerWidth, innerHeight], long = Math.hypot(w, h), POINTS = 7; let sum = 0;
  for (let i = 0; i < POINTS; i++) {
    const across = (i + 0.5) / POINTS * 2 - 1, x = across * w / 2, y = h / 2, far = (Math.hypot(x, y) / (0.5 * long) + Math.hypot(across, 1) / 1.4142) / 2, a = (1 - far) * 0.8 + flow * 0.16, size = 118 * Math.max(1, Math.sqrt(Math.min(w, h) / 430)) * (0.72 + 0.55 * go);
    const px = (Math.cos(a) * x - Math.sin(a) * y) / size, py = (Math.sin(a) * x + Math.cos(a) * y) / size, qx = px + 11, qy = py + 11;
    const wx = smokeCloud(qx + flow * 0.35, qy + flow * 0.35), wy = smokeCloud(qx * 1.1 + 5.2 - flow * 0.28, qy * 1.1 + 1.3 - flow * 0.28);
    const bank = smooth(0.24, 0.74, smokeCloud(qx + 3.2 * (wx - 0.5) + flow * 0.22, qy + 3.2 * (wy - 0.5) + flow * 0.22)), arms = smokeCloud(px * 0.42 + flow * 0.2, py * 0.42 + 3.7);
    let d = go * 3.9 - far * 1.55 - (1 - bank) * 1.05 - (0.72 - arms) * 1.9 * smooth(0.02, 0.4, far + go * 0.3) + 0.10;
    if (lift) d = 1 - d;
    const thick = smooth(0, 1.05, d); sum += thick * thick * (3 - 2 * thick);
  }
  return sum / POINTS;
};
const TOP_STEPS = 24, topAt = (top, t) => { const at = t * TOP_STEPS, i = Math.min(TOP_STEPS - 1, Math.floor(at)); return top[i] + (top[i + 1] - top[i]) * (at - i); };
/* the whole movement at once: the bar and the smoke right under it both follow this list, so no edge shows between them */
const topOf = (way, ms, flow, live) => Array.from({ length: TOP_STEPS + 1 }, (_, i) => { const t = i / TOP_STEPS; return live ? smokeAtTop(way, t, flow + t * ms / 1000 * SMOKE_FLOW) : way === 'lift' ? 1 - smooth(0, 1, t) : smooth(0, 1, t); });
// One movement of the dark, from a moment both the smoke and the bar count from. page: the bar's colour without any smoke.
const barWith = (way, ms, from, top, page) => {
  const room = getComputedStyle(document.documentElement).getPropertyValue('--room').trim();
  if (page === room || !/^#[0-9a-f]{6}$/i.test(page)) { barPaint(way === 'lift' ? page : room); return; }
  const [a, b] = [toneOf(page), toneOf(room)];
  const step = () => {
    if (veilRun !== from) return;
    const t = Math.min(1, Math.max(0, (performance.now() - from + BAR_AHEAD) / ms)), cover = t === 1 ? (way === 'lift' ? 0 : 1) : topAt(top, t);
    barPaint(`#${a.map((v, i) => Math.round(v + (b[i] - v) * cover).toString(16).padStart(2, '0')).join('')}`);
    if (t < 1) requestAnimationFrame(step);
  };
  step();
};
const BAR_AHEAD = 60; /* ms: the phone looks at the strip a frame or two later and then fades to its colour, so the bar sets off that much before the smoke is there */
const SMOKE_FLOW = 1.1; let veilRun = 0; /* how fast it drifts, as in smoke.js; which movement is going on */
const nextFrames = (count, then) => (count ? requestAnimationFrame(() => nextFrames(count - 1, then)) : then());
// until: something the change waits for (the figure still being built right after Exodia opens): it stays dark that long.
// once: the smoke comes once, over the page you leave; what is behind it then comes up softly out of the dark, without a second smoke
// (Marcus, 27 Dec, on the way into Mind: "I think one is enough, right? When exiting Mind, it's only one. I think it's cleaner.").
const throughDark = (way, change, until = null, once = false) => {
  if (veilBusy) return;
  veilBusy = true;
  const cover = veilMade(), still = matchMedia('(prefers-reduced-motion: reduce)').matches, live = smoke && !still;
  const shut = live ? (way === 'in' ? 420 : 240) : 180, open = live ? (way === 'in' ? 480 : 320) : 260; /* quick, and out quicker still: slower, the bar on top was felt as a thing of its own (Marcus, 23 Dec) */
  const look = `brainVeil on ${live ? 'live' : 'plain'}`, flow = Math.random() * 40;
  cover.style.setProperty('--shut', `${shut}ms`); cover.style.setProperty('--open', `${open}ms`);
  const drift = flow + shut / 1000 * SMOKE_FLOW, [closes, opens] = [topOf('close', shut, flow, live), topOf('lift', open, drift, live && !once)];
  veilRun = performance.now();
  if (live) smokeGo('close', shut, veilRun, flow, closes);
  cover.className = look; barWith('close', shut, veilRun, closes, barWas || barColour());
  setTimeout(async () => {
    /* never dark for good: it opens after ten seconds whatever happens, and with a tap once it has taken a while */
    if (until) await Promise.race([until, new Promise((done) => { setTimeout(done, 9500); setTimeout(() => { veilSkip = done; }, 1500); })]).catch(() => {});
    veilSkip = null;
    const from = performance.now();
    try { change(); } finally {
      const took = performance.now() - from; darkTook ||= { n: 0, worst: 0, sum: 0 }; darkTook.n += 1; darkTook.sum += took; darkTook.worst = Math.max(darkTook.worst, took);
      let gone = false;
      const lift = () => {
        if (gone) return; gone = true; veilRun = performance.now();
        if (live) smokeGo('lift', once ? 1 : open, veilRun, drift, opens); /* once: only wipes the sheet, unseen, for the next time */
        cover.className = `${look} lift${once ? ' once' : ''}`; barWith('lift', open, veilRun, opens, barColour());
        setTimeout(() => { cover.className = 'brainVeil'; veilBusy = false; veilRun = 0; pageClear = Date.now(); placeCheck(); smokeMake(); }, open + 40);
      };
      nextFrames(3, lift); setTimeout(lift, 700); /* a page that is out of sight gets no frames */
    }
  }, shut + 20);
};
let veilSkip = null;
// The brain without its page would be a dark top and a white page with no way out (Marcus, 23 Dec). Whatever led there: the
// page comes back whole. Looked at after every dark and whenever Exodia comes back on the screen.
const placeCheck = (again = false) => {
  if (veilBusy) return;
  if (view.brain && !document.querySelector('.body3dOver.on')) { view.brain = null; view.body3dOpen = false; brainShow(); render(); }
  if (!view.brain && underBack()) render(); /* never left on Home's page with another page's address */
  barTint(); if (again && !document.documentElement.classList.contains('menuOpen')) barPaint(barColour(), true);
};
document.addEventListener('visibilitychange', () => { if (!document.hidden && brainOn()) setTimeout(placeCheck, 60, true); });
const brainReady = () => Boolean(body3d?.brainState?.().ready);
let brainWaits = []; /* taps that came before the brain was built */
const brainComing = () => new Promise((done) => { brainWaits.push(done); setTimeout(done, 9000); });
let notesWere = ''; const notesNow = () => JSON.stringify([view.brainNotes, view.unlocked, view.musclePick]);
// Out of Mind you are where you were before it (Marcus, 26 Dec: "after exiting Mind I always find myself scrolled down"): a scroll over
// the brain, or past the end of its list, moved the page behind it too. Every way out goes through brainShow, which puts it back.
let pageStood = null, mindFrom = null; /* mindFrom: the page Mind left for Home, for the browser's Back */
const pageBack = () => { if (pageStood === null) return; pageLeft = Date.now(); const top = pageStood; pageStood = null; if (scroller().scrollTop !== top) scrollPage(top); };
// Mind is Home's on every page, so nothing of another page can stand in it (Marcus, 27 Dec: from Train together its Strength / Recovery
// switch lay in Mind, and the box was gone). Train together has figures of its own: behind the dark Home takes its place, the address and
// all you picked there stay, and the cross brings it back. Held by tools/leave-check.cjs.
let mindUnder = null;
const mindHome = () => { mindUnder = view.route; if (view.musclePick) pickMuscle(null); body3d.brainShut(); document.querySelector('.b3dList')?.remove(); view.route = 'home'; view.body3dOpen = true; render(); }; /* open from the start: hands and tilt stay on */
const underBack = () => { if (!mindUnder) return false; view.route = mindUnder; mindUnder = null; return true; };
// What changes behind the dark, in and out (26-doors.js goes here from the Earth too).
const brainEnter = (into = { sel: null, note: null }) => {
  brainOpenedAt = performance.now();
  mindFrom = null;
  if (!ownHead()) { mindFrom = { hash: location.hash, top: scroller().scrollTop }; history.pushState(null, '', '#/'); route(); } /* the other pages have no figure, and without one Mind is empty: it is Home's, behind the dark, and Home is the way back */
  pageStood = scroller().scrollTop;
  if (view.route === 'together') mindHome();
  if (!view.body3dOpen || !document.querySelector('.body3dOver.on')) {
    view.body3dOpen = true; body3d.brainSoon?.();
    if (!body3d.expand(ownFigure())) { render(); if (!body3d?.expand(ownFigure())) { view.body3dOpen = false; return; } } /* a figure just built has nobody in it until the page is drawn; without its page there would be no way out */
  }
  if (view.musclePick) pickMuscle(null);
  orderHere.clear(); touchHere.clear(); const { from = null, ...to } = into; view.brain = to; view.memory = memoryForMind(); frontId = null; brainListWas = null; notesWere = notesNow(); mindShown = MIND_FIRST;
  if (into.find) { beadsNow(); if (mindFound().length) body3d.brainLook?.(partOf(mindFound()[0].place)); }
  brainShow(); drawOver(); syncBrainList(); syncDock(); namesIn();
  if (from) brainArrive(brainNotes().find((one) => one.id === to.note), from);
  guideFirst(into);
};
const brainLeave = () => {
  if (!brief) view.wrapOpen = false;
  mindGrowEnd(); doneHere.clear(); orderHere.clear();
  if (view.musclePick) pickMuscle(null);
  decideOff(); noteLetGo(); view.brain = null; brainLive = null;
  const top = pageStood, under = underBack();
  beadsNow(); brainShow();
  view.body3dOpen = false; body3d.brainShut?.(); /* the cross is the way out, always to the page (Marcus, 22 Dec) */
  if (view.route === 'home') body3d.pose?.(HEAD_POSE, null, SPIN); /* the card shows your face again, not the back of the head */
  syncBrainList(); if (under) { render(); scrollPage(top || 0); } else if (notesWere === notesNow()) { drawOver(); syncDock(); } else render(); /* Home's card counts your notes */
};
const brainOpen = (into = { sel: null, note: null }) => {
  if (body3dState === 'failed') { brainRetry(); return; }
  if (view.brain) { brainGo(into); return; }
  if (veilBusy) return;
  const early = !brainReady(), tapped = performance.now();
  if (early) loadBody3d();
  brainOpenedAt = tapped;
  throughDark('in', () => {
    if (!brainReady()) { if (into.note) mindMissed(into); return; } /* it never came (no network, no graphics): back out, the card says so */
    brainEnter(into); coldSend({ tap: brainOpenedAt - tapped });
  }, early ? brainComing() : null, true);
};
const brainClose = () => {
  clearTimeout(closeSoon);
  if (!view.brain) return;
  if (veilBusy) { closeSoon = setTimeout(brainClose, 40); return; } /* tapped while the dark still opens: it closes as soon as that is done, the tap is never lost */
  throughDark('out', brainLeave);
};
let closeSoon = 0;
// From the figure: 'open' (tapped on the page), the number of a part, { note } (its dot), 'close' (the cross, Escape), or null
// (beside the brain: the whole body), 'in' (the head of the whole body: back to the brain).
/* Home, Trends and Train together (your own figure, wherever it stands in the row): the head is yours to open */
const ownHead = () => ['trends', 'home'].includes(view.route) || (view.route === 'together' && (view.squadMe ?? 0) >= 0);
const ownFigure = () => (view.route === 'together' ? Math.max(0, view.squadMe ?? 0) : 0);
const brainTap = (hit) => {
  if (hit?.over !== undefined) { overDot = hit.note || null; if (hit.over !== overPart || hit.over < 0) brainOver(hit.over); dotRests(); return; }
  if (veilBusy || (view.brain && justOpened())) return;
  if (hit === 'open') { if (!ownHead()) return false; nervesTap(); return true; }
  if (typeof hit === 'number' && !view.brain) { brainOpen(); return; }
  if (!view.brain) return;
  if (hit === 'close') { brainClose(); return; }
  const named = nameUnder(window.event); if (named) hit = { note: named };
  if (hit?.note) { const note = view.brainNotes.find((one) => one.id === hit.note); if (note && time?.host === 'brain') timeVisit(noteOn(note).iso, note); /* the timeline is open: its day comes under it */ else if (note) brainTo(note); return; }
  if (typeof hit === 'number') { brainGo({ sel: hit, note: null }); return; } /* a part always shows its notes; a second tap never puts them away */
  if (hit === 'in') { brainBack(); return; }
  const { activeElement: at } = document;
  if (!desktopQuery.matches && at?.matches?.('#draft, .bnText')) { at.blur(); return; } /* the keyboard is up: a tap beside puts it away */
  if (readShut()) return; /* the note you have open closes first */
  brainBody();
};
// The whole body, still in the dark: brain, cord and nerves lit, the muscles as thin light. A muscle is picked here by the
// anatomy's own code, with its own name line, info and list. The head leads back in.
const brainBody = () => brainGo({ sel: null, note: null, body: true });
const brainBack = () => { if (view.musclePick) pickMuscle(null); brainGo({ sel: null, note: null }); };

// The list beside the figure. In the body: the muscles, with the brain as the first row. In the brain: its parts, opened
// downwards like a muscle's explanation.
// Every note is a text you can click into and type in: no edit button, no other page.
// Under an open note, one short line each: when it is, what Claude suggests, and the rest of the topic, folded.
// The dot of a note tied to this one: only when it lives somewhere else. Inside Projects every dot would say Projects (Marcus, 26 Dec).
const placeDot = (note, one, style = '') => (one.place === note.place && !brainLive && (view.brain?.sel === partOf(note.place) || peeked.has(partOf(note.place))) ? '' : `<i${style}></i>`);
const noteMore = (note) => {
  const topic = topicNotes(note), open = view.brainTopic === note.id;
  const part = (one) => BRAIN_PARTS[partOf(one.place)];
  return `${notesOn() ? noteTold(note) : ''}${note.from ? `<p class="bnWhen num">${spanText(note)}</p>` : ''}${note.suggest ? `<p class="bnAsk"><i style="background:var(${part(note.suggest).color})"></i><span>${esc(note.suggest.text)}</span><button data-note-yes="${note.id}">Add to ${part(note.suggest).name}</button><button class="no" data-note-no="${note.id}" aria-label="No thanks">${ICONS.x || '×'}</button></p>` : ''}${topic.length ? `<button class="bnTopic${open ? ' open' : ''}" data-note-topic="${note.id}" aria-expanded="${open}">${topic.length} more about this ${ICONS.chev}</button>${open ? topic.map((one) => `<div class="bnTopicRow${one.done ? ' done' : ''}">${noteTick(one, 'data-note-done')}<button class="bnAsk" data-note-link="${one.id}">${placeDot(note, one, ` style="background:var(${part(one).color})"`)}<span>${esc(one.text)}</span><em>${part(one).name}</em></button></div>`).join('') : ''}` : ''}`;
};
// What a note is tied to, in the other parts (Marcus, 23 Dec: the links go both ways). A short name each; a tap goes there and the brain turns with it.
const noteLinks = (note) => {
  const list = brainNotes(), seen = new Set(), found = [];
  for (const [one, two] of notePairs()) {
    const other = one === note.id ? two : two === note.id ? one : null;
    if (!other || seen.has(other)) continue;
    seen.add(other);
    const there = list.find((item) => item.id === other);
    if (there && (!there.done || doneHere.has(there.id)) && partOf(there.place) >= 0) found.push(there);
  }
  const came = cameFrom, back = came?.id === note.id ? found.findIndex((one) => one.id === came.from) : -1;
  if (back > 0) found.unshift(...found.splice(back, 1));
  return found;
};
// A tie to a note of the same place waits until its note is open, as it stands in this very list, and never says that place again (Marcus,
// 26 Dec: "don't say things twice everywhere, like you click on sand and sand that moves"). A tie to another place is always there.
// Each is a row that looks like what it is, something to click (Marcus, 26 Dec: "the least clickable thing when it's the one I want them
// to click the most"): its name in its part's colour, the arrow every row that opens something has, and a to do has its checkbox.
/* It hangs from its note by the bend a tree has (36-tree.js; Marcus, 27 Dec: "make it so it feels like that is connected") */
/* tree: the rest of its project stands right there in the list, never a second time as a link */
const linkLine = (note, tree = false) => {
  const near = (one) => one.place === note.place, all = noteLinks(note).filter((one) => !tree || (projectOf(one) || one) !== (projectOf(note) || note)).filter((one) => !tree || !hangHere(note)?.deep || tiedBy(note, one) || !sameProject(note, one)), found = [...all.filter((one) => !near(one)), ...all.filter(near)], mates = notesOn() ? songMates(note) : [], songs = mates.filter((one) => !found.includes(one)), later = (one) => near(one) || songs.includes(one) || (hangHere(note)?.deep && mates.includes(one)) /* under Songs the others stand right there */, about = notesOn() ? aboutLinks(note) : ''; /* the first three, the rest when it is open */
  const rows = [...found, ...songs].slice(0, 12); return rows.length || about ? `<div class="bnLinks${rows.some(hasTick) ? ' ticks' : ''}">${rows.map((one, at) => `<div class="bnLinkRow${at > 2 || later(one) ? ' more' : ''}${one.done ? ' done' : ''}"><i class="treeBend" style="--at:1"></i>${noteTick(one, 'data-note-done')}<button class="bnLink" data-note-link="${one.id}" style="--place:var(${placeOf(one.place).colour})">${placeDot(note, one)}<span>${esc((notesOn() ? songName(one) : shortName(one.text)) || BRAIN_PARTS[partOf(one.place)].name)}</span>${near(one) ? '' : `<em>${BRAIN_PARTS[partOf(one.place)].name}</em>`}${ICONS.chevRight}</button></div>`).join('')}${about}</div>` : '';
};
const inTree = () => Boolean(view.brain && !view.brain.find && (!brainLive || desktopQuery.matches)); /* the lists that stand as inProjects() puts them */
const stepBend = '<i class="treeRail" style="--at:1"></i><i class="treeBend" style="--at:1"></i>';
const isStep = (note, resting = false) => Boolean((resting || inTree()) && projectOf(note)); /* it hangs from its project (17b-notes.js) */
/* resting: in a list the mouse unfolded (30-hover.js), the same row; only what is picked is never marked there */
const noteLine = (note, resting = false) => { const hang = hangHere(note), short = hang && songHere(note); return `<div class="bnNote${isStep(note, resting) ? ' step' : ''}${hang?.deep ? ' hang' : ''}${short ? ' says' : ''}${hasTick(note) ? ' ticks' : ''}${!resting && view.brain?.note === note.id ? ' on' : ''}${note.done ? ' done' : ''}" data-line="${note.id}" style="--rowc:var(${placeOf(note.place).colour})${hang?.deep ? `;--deep:${hang.deep}` : ''}">${isStep(note, resting) ? stepBend : ''}${hang ? hangLines(hang) : ''}<span class="bnWords">${short ? `<span class="bnShort">${esc(short)}</span>` : ''}<span class="bnText" ${editable} role="textbox" aria-label="Note" data-text="${note.id}">${madeWords(note)}</span>${notesOn() ? hereSpot(note) : ''}</span>${note.project && !hang?.deep ? `<em class="bnProject">${esc(note.project)}</em>` : ''}${note.locked ? `<i class="bnLock" aria-label="Locked">${LOCK_ICON}</i>` : ''}${notesOn() ? placeSpot(note) : ''}<time data-part="${BRAIN_PARTS[partOf(note.place)].name}">${noteWhen(note)}</time>${noteTick(note, 'data-note-done')}${notesOn() && note.lines?.length ? `<div class="bnLines">${linesHtml(note)}</div>` : ''}${linkLine(note, resting || inTree())}${notesOn() ? noteFiles(note) : ''}${madePanel(note)}<div class="bnMore">${noteMore(note)}</div>${notesOn() ? tiePanel(note) : ''}${!resting && openHere(note) ? noteTools(note) : ''}</div>`; };
// Open, a part says its name and then come its notes, nothing between (Marcus, 27 Dec: "what is the title, what is the what"): what it is called in
// the brain stands in the closed rows and on the head, what it is for in the guide. A new note is written in the box, as on the phone.
const brainRow = (part, index, open) => `<div class="muscleRow${open ? ' picked open' : peeked.has(index) ? ' peek' : ''}" style="--rowc:var(${part.color})" data-brain-part="${index}" role="button" tabindex="0" aria-expanded="${open}"><i class="muscleSwatch" style="background:var(${part.color})"></i><span>${part.name} <span class="muscleLatin"${open ? ' aria-hidden="true"' : ''}>${part.latin}</span></span><span class="num">${notesIn(index).filter(listed).length}${ICONS.chevRight}</span></div>${open ? `<div class="b3dWhy${view.brainFresh === index ? '' : ' on'}" data-block="${index}" style="--rowc:var(${part.color})"><div class="b3dWhyIn">${view.brainGone?.note.place === part.id ? '<p class="bnSaid">Deleted. <button data-note-undo>Undo</button></p>' : ''}${partNotes(index, mindSeen()) || `<p class="b3iHead">${part.why}</p>`}</div></div>` : peeked.has(index) ? peekBlock(index, true) : ''}`;
// On a phone: one thing at a time under the brain. First your newest notes from everywhere; swipe, tap a part of the brain or
// a dot in the row to see one part. While you write: where the note is going and what it goes with.
// The row of dots is the heading too (Marcus, 26 Dec: "maybe those dots can expand", "less stuff in the most expensive place"): the dot of
// where you are is open and says its name. The row itself stays in the page from one part to the
// next, so the dots open and close under your finger as you swipe.
const dotsMeasure = (list) => { const dots = [...list.querySelectorAll('.mindDot > span')], wide = dots.map((dot) => dot.offsetWidth); dots.forEach((dot, at) => dot.parentElement.style.setProperty('--wide', `${wide[at]}px`)); };
const dotsTake = (list, next) => {
  const were = list.querySelectorAll('nav button');
  next.querySelectorAll('nav button').forEach((dot, at) => { const was = were[at]; for (const name of ['aria-pressed', 'aria-label']) was.setAttribute(name, dot.getAttribute(name)); const said = was.querySelector('.mindDot > span'), now = dot.querySelector('.mindDot > span'); if (said.innerHTML !== now.innerHTML) said.replaceWith(now); });
  list.querySelector('header .mindTool')?.remove(); const tool = next.querySelector('header .mindTool'); if (tool) list.querySelector('header').append(tool);
  list.querySelector('.bnPage').replaceWith(next.querySelector('.bnPage')); dotsMeasure(list);
};
/* on the way to the next part: how far open the two dots are, 0 to 1 */
const dotsSlide = (list, dx) => {
  const dots = [...list.querySelectorAll('nav button')], at = dots.findIndex((dot) => dot.getAttribute('aria-pressed') === 'true'), to = dots[at + (dx < 0 ? 1 : -1)], open = to ? Math.min(1, Math.abs(dx) / 240) : 0;
  list.classList.toggle('sliding', Boolean(dx)); dots.forEach((dot) => dot.style.removeProperty('--open'));
  if (dx && at >= 0) { dots[at].style.setProperty('--open', (1 - open).toFixed(3)); to?.style.setProperty('--open', open.toFixed(3)); }
};
const brainPage = () => {
  const { sel } = view.brain, live = brainLive && brainNotes().filter((note) => brainLive.goes.includes(note.id));
  const at = brainLive ? partOf(brainLive.place) : sel, part = at === null ? null : BRAIN_PARTS[at];
  const list = brainLive ? live : mindSeen();
  const { find } = view.brain, memory = at === null && !brainLive && !find ? memoryCard() : '', twice = memory ? list.findIndex((note) => note.id === view.memory.note.id) : -1; if (twice >= 0) list.splice(twice, 1); /* back as a memory: not a second time under it */
  const quiet = find && !brainLive ? 'Nothing about that yet' : brainLive ? 'Nothing it goes with yet' : sel === null ? 'Write or say what is on your mind. It finds its own place' : part.why;
  return `${grabLine('mind')}<header>
    <nav aria-label="Parts">${[null, ...BRAIN_PARTS.keys()].map((index) => `<button data-brain-page="${index ?? ''}" aria-label="${index === null ? 'Newest' : BRAIN_PARTS[index].name}" aria-pressed="${index === at}" style="--rowc:var(${index === null ? '--onRoom' : BRAIN_PARTS[index].color})"><i></i><span class="mindDot"><span>${index === null ? `<b>${find ? esc(find.query) : brainNotes().length ? 'Newest' : 'Mind'}</b>${brainNotes().length ? `<em class="num">${mindSaid()}</em>` : ''}` : `<b>${BRAIN_PARTS[index].name}</b>${live?.length ? '<em>Goes with</em>' : ''}`}</span></span></button>`).join('')}</nav>${brainLive ? '' : (at === null && mindTool()) || everyTool(at === null)}</header>
    <div class="bnPage${at === null ? ' all' : ''}${at === null && !brainLive && everyOn() ? ' every' : ''}${list.some(hasTick) ? ' ticks' : ''}">${view.brainGone && part && view.brainGone.note.place === part.id ? '<p class="bnSaid">Deleted. <button data-note-undo>Undo</button></p>' : ''}${at === null && !brainLive && !find ? cutLine() : ''}${memory}${list.length || (part?.id === 'work' && !brainLive && notesOn() && projRows().length) ? (at === null && !brainLive && everyOn() ? everyRows(list) : at === null || brainLive ? list.map((note) => noteLine(note)).join('') : inGroups(list, (note) => noteLine(note), null, part.id)) : `<p class="bnQuiet">${quiet}</p>`}</div>`;
};
// The brain is one more row in the anatomy, picked, explained and let go by the same code as the muscles (Marcus, 22 Dec: one
// anatomy, one set of mechanics). Only the way in to your notes is its own.
// It is off on every page until you turn it on (Marcus, 25 Dec), in its row above Traps, with its tool or with a tap on the
// head. On, the muscles step back; then a tap on the brain goes in, and a tap beside goes back to the page as it was.
const brainWhy = () => `<p class="b3iHead">Your brain and spinal cord, and the nerves out to your body</p><p class="b3iNext">Tap the brain or CNS again to go into your Mind. Tap beside it to go back.</p>`;
const bodyBrainRow = () => `<div class="muscleRow brainEntry${view.musclePick === 'brain' ? ' picked' : ''}" style="--rowc:var(--clay)" data-action="pick-muscle" data-muscle="brain" role="button" tabindex="0"><i class="muscleSwatch bnSwatch"></i><span>CNS</span><span class="num"><span class="nsOff">Off</span><span class="nsOn">Open</span></span></div>`;
const nervesRow = () => (brainOn() && view.route === 'trends' && !asFriend ? cnsRows() : '');
const nervesTap = () => { if (view.brain?.body && view.musclePick === 'brain') brainBack(); else if (view.musclePick === 'brain' || (view.route === 'home' && !view.body3dOpen) || (view.route === 'together' && view.together?.picking)) brainOpen(); else pickMuscle('brain'); };
const NERVES_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.4C10.6 1.9 7.9 2.2 7.2 4 5 4.1 3.9 6.3 4.9 8.1 4.5 10.2 6.5 11.7 8.4 11.1c1 1.1 2.7 1.2 3.6.2.9 1 2.6.9 3.6-.2 1.9.6 3.9-.9 3.5-3 1-1.8-.1-4-2.3-4.1-.7-1.8-3.4-2.1-4.8-.6z"/><path d="M12 3.4v18.2M12 14.3c-1.3 0-2.9.6-3.6 2M12 14.3c1.3 0 2.9.6 3.6 2M12 18c-1.1 0-2.1.5-2.7 1.6M12 18c1.1 0 2.1.5 2.7 1.6"/></svg>'; /* the brain from the front with the cord and its nerves under it (Marcus, 28 Dec: the ones before were "not good enough") */
const nervesTool = () => (brainOn() && ownHead() ? `<button class="iconBtn b3dTool nervesTool${view.musclePick === 'brain' ? ' picked' : ''}" data-action="pick-muscle" data-muscle="brain" aria-label="CNS: brain and spinal cord, tap again for your Mind">${NERVES_ICON}</button>` : '');
// Anatomy (Marcus, 26 Dec: "I want to be able to toggle on the whole anatomy to show ... and have the CNS on at the same time"): in the
// whole body in the dark every muscle stands there in its own colour. By itself it covers the cord; with CNS on too the nerves shine through it.
// A row under CNS on the computer, a tool under CNS's on the phone; it stays as you left it until the app closes.
// The same wherever your body stands (Marcus, 27 Dec: "I click on CNS, and I want to turn the body on too, and it doesn't work.
// Consistency"): cnsRows() and cnsTools() are the only way to show either, so one is never there without the other (tools/flesh-check.cjs).
// On a page the anatomy is on until you turn it off (view.bare, that page only), and it steps back for CNS or a picked muscle until you turn it on.
const bareNow = () => !view.brain && !view.moment /* a level-up is shown on the muscles */ && view.bare === view.route && !growOn() && !view.time;
const fleshOn = () => (inBrainNow() ? false /* only the brain stands there */ : view.brain || view.musclePick === 'brain' ? Boolean(view.flesh) : !view.musclePick && !bareNow());
const fleshShown = (now = false) => { body3d?.anatomy?.(Boolean(view.flesh), bareNow(), now); fleshSays(); };
const fleshSays = () => { const on = String(fleshOn()); for (const one of document.querySelectorAll('[data-flesh]')) if (one.getAttribute('aria-pressed') !== on) one.setAttribute('aria-pressed', on); };
const FLESH_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 2.5v2.2L5.3 6.3C3.6 7 2.8 8.5 2.8 10.3v3.2M14.5 2.5v2.2l4.2 1.6c1.7.7 2.5 2.2 2.5 4v3.2M6.8 11l1.4 6-.7 4.5M17.2 11l-1.4 6 .7 4.5"/><path d="M12 8.2v9.6M7 11.2c1.2 1.7 3.7 1.9 5 .5 1.3 1.4 3.8 1.2 5-.5"/></svg>'; /* a chest with its muscles (Marcus, 28 Dec: the ones before were "not good enough") */
const fleshRow = () => `<div class="muscleRow fleshEntry" data-flesh role="button" tabindex="0" aria-pressed="${fleshOn()}"><i class="muscleSwatch fleshSwatch"></i><span>Anatomy</span><span class="num"><span class="nsOff">Off</span><span class="nsOn">On</span></span></div>`;
const fleshTool = () => (brainOn() && ownHead() ? `<button class="iconBtn b3dTool fleshTool" data-flesh aria-pressed="${fleshOn()}" aria-label="Anatomy: every muscle, on or off">${FLESH_ICON}</button>` : '');
const cnsRows = () => bodyBrainRow() + fleshRow();
const cnsTools = () => nervesTool() + fleshTool();
const fleshSet = (on = !fleshOn()) => {
  if (inBrainNow()) { view.flesh = true; view.bare = null; brainBody(); fleshShown(); return; } /* from the brain: out to the whole body with every muscle on (Marcus, 2 Jan: "click spine and anatomy icon also in this view") */
  if (view.brain || view.musclePick === 'brain') { view.flesh = on; if (on) view.bare = null; }
  else { view.bare = on ? null : view.route; if (!on) view.flesh = false; if (view.musclePick) pickMuscle(null); }
  fleshShown(); if (view.brain) brainShow();
};
// The mouse on its row: the body stands as a click would leave it (Marcus, 28 Dec: "I hover quickly on my mouse, anatomy, traps, shoulder"). Nothing is
// switched by it: `view` is as it was right after. The same choice as fleshSet makes.
const fleshRests = () => {
  const { flesh, bare, musclePick } = view, on = !fleshOn();
  if (view.brain || musclePick === 'brain') { view.flesh = on; if (on) view.bare = null; }
  else { view.bare = on ? null : view.route; if (!on) view.flesh = false; view.musclePick = null; }
  const at = view.musclePick; fleshShown(true); Object.assign(view, { flesh, bare, musclePick });
  return at;
};
let brainListWas = null;
const syncBrainList = () => {
  const old = document.querySelector('.b3dList');
  document.querySelector('.brainAll')?.remove(); everyDraw();
  if (!view.body3dOpen || !view.brain || view.brain.body) {
    peekEnd();
    if (old?.classList.contains('brainList')) {
      if (view.brain && !desktopQuery.matches) { old.classList.replace('b3dList', 'brainGone'); old.inert = true; old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).onfinish = () => old.remove(); } else old.remove();
      brainListWas = null; syncB3dList();
    }
    return false;
  }
  if (tieHeld()) return true;
  const lock = document.querySelector('[data-brain-lock]');
  if (lock) lock.outerHTML = lockTool();
  if (old?.classList.contains('brainList') && document.activeElement.closest?.('.brainList') && (document.activeElement.isContentEditable || document.activeElement.matches('.madePanel input, .tiePanel input, .projField'))) return true; // someone is writing: nothing moves under the cursor
  const top = old?.classList.contains('brainList') ? old.scrollTop : 0;
  everyKeep(); /* 33-mind.js */
  if (!desktopQuery.matches) {
    const made = old?.classList.contains('brainOne') ? old : document.createElement('div'), html = brainPage(), was = brainListWas, now = brainLive ? partOf(brainLive.place) : mindKey();
    made.className = `b3dList brainList brainOne still${made.classList.contains('going') && frontId ? ' going' : ''}`; made.style.height = '';
    if (made !== old) { old?.remove(); document.body.appendChild(made); if (brainListWas === null && !veilBusy) made.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); }
    if (made.page !== html) {
      const keep = was === now ? made.querySelector('.bnPage')?.scrollTop || 0 : 0;
      if (made.querySelector('nav')) { const next = document.createElement('div'); next.innerHTML = html; dotsTake(made, next); } else { made.innerHTML = html; dotsMeasure(made); }
      made.page = html;
      const page = made.querySelector('.bnPage'); page.scrollTop = keep; frontAt = null; if (was !== now) frontHand = false;
      if (view.brain.note && !view.decide) page.querySelector('.bnNote.on')?.scrollIntoView({ block: was === now ? 'nearest' : 'start' });
      if (was !== now && made === old) { const from = (was ?? -1) < (now ?? -1) ? 28 : -28; page.animate?.([{ opacity: 0, transform: `translateX(${from}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' }); }
    }
    brainListWas = now;
    noteFront(); mindMoreSoon();
    return true;
  }
  const { sel } = view.brain;
  if (old && brainListWas !== null && brainListWas !== mindKey()) peekStays(brainListWas, old);
  const key = mindKey(), were = key !== brainListWas && old ? peekHeights(old) : null;
  view.brainFresh = key !== brainListWas && !peeked.has(sel) ? sel : null;
  brainListWas = key;
  const side = old?.classList.contains('brainList') ? old : document.createElement('div');
  side.className = `b3dList brainList${old?.classList.contains('brainList') ? ' still' : ''}`;
  side.innerHTML = `<div class="muscleList">${notesOn() && brainNotes().length ? mindRow() : ''}${BRAIN_PARTS.map((part, index) => brainRow(part, index, sel === index)).join('')}</div>${memoryCard()}`;
  if (side !== old) { old?.remove(); document.body.appendChild(side); }
  side.scrollTop = top; everyEdge(side); peekKept(side); frontAt = null; noteFront(); mindMoreSoon();
  if (dotRead) dotShow(dotRead, true); /* the mouse is on its dot: it stays open */
  if (were) peekGrow(side, were);
  const fresh = side.querySelector('.b3dWhy:not(.on)');
  if (fresh) requestAnimationFrame(() => requestAnimationFrame(() => fresh.classList.add('on')));
  return true;
};
// Going through a part's notes (Marcus, 23 Dec): the note at the top of the list is the one you are at. It is bright, its dot
// lights up and the head turns to it, while the list itself scrolls freely under your finger. Newest starts with nothing
// picked: there it begins when you scroll, and goes on to your very last note (Marcus, 26 Dec: "the head just keeps moving around").
// On the computer Newest goes by the mouse: the note under it is the one you are at, also while the wheel turns the list.
// A note you write in or opened with a tap is picked as before.
let frontAt = null, frontId = null, frontSoon = 0, frontHand = false, frontRest = 0; /* where the notes start in the list; the one in front; scrolled by you, not by Exodia */
const frontLines = (page, lines) => { const desk = desktopQuery.matches, from = desk && page.scrollTop - page.getBoundingClientRect().top; return lines.map((line) => ({ line, id: line.dataset.line, top: desk ? line.getBoundingClientRect().top + from : line.offsetTop })); };
let mouseAt = 0; /* how far down the screen the mouse is */
const noteFront = (scrolled = false) => {
  const desk = desktopQuery.matches, { brain } = view, page = document.querySelector(!desk ? '.brainOne .bnPage' : brain?.all || brain?.find ? '.b3dList.brainList' : '.none');
  if (!page || !brain || brain.body || writing || brainLive || inside) { if (!page || !brain || brain.body) frontId = null; return; }
  frontAt ||= frontLines(page, [...page.querySelectorAll(desk ? '.mindAll .bnNote' : '.bnNote')]);
  if (!frontAt.length) { frontId = null; return; }
  const top = page.scrollTop, under = desk && scrolled ? top + mouseAt - page.getBoundingClientRect().top : 0;
  const one = desk ? (scrolled && frontAt.findLast((at) => at.top <= under)) || frontAt.find((at) => at.id === frontId) : frontAt.reduce((best, at) => (Math.abs(at.top - top) < Math.abs(best.top - top) && (at.top <= top || at.top - top < page.clientHeight * 0.4) ? at : best)); /* in a long note you are at that note until the next one is well in sight */
  const picked = scrolled ? one : brain.note ? frontAt.find((at) => at.id === brain.note) : brain.sel === null && !frontId ? null : one;
  const id = picked?.id || null, fresh = id !== frontId;
  /* in Newest another name for it, which no rule looks for in the whole list: with hundreds of notes only two are drawn again */
  const mark = brain.sel === null ? 'here' : 'front'; page.closest('.brainList').classList.toggle('going', Boolean(id) && brain.sel === null);
  if (fresh || !picked?.line.classList.contains(mark)) { page.querySelectorAll(`.bnNote.${mark}`).forEach((line) => { if (line !== picked?.line) line.classList.remove(mark); }); picked?.line.classList.add(mark); }
  frontId = id;
  if (!id || !fresh || (brain.note && !scrolled)) return;
  if (scrolled) buzz(4);
  /* in a fast flick the head waits for the note you slow down at */
  clearTimeout(frontSoon); frontSoon = setTimeout(() => { if (view.brain && frontId === id && !writing) body3d?.brainAt?.(id, brain.sel === null); }, scrolled ? 70 : 0);
};
/* You scrolled on from an opened note: once the list stands still it closes, and what you see stays where it is. */
const frontCloses = () => {
  const list = document.querySelector('.brainOne'), page = list?.querySelector('.bnPage'), open = page?.querySelector('.bnNote.on'), here = page?.querySelector('.bnNote:is(.front, .here)');
  if (!open || !here || open === here || writing || view.madeFor || !view.brain) return;
  const was = here.offsetTop; open.classList.remove('on'); page.scrollTop += here.offsetTop - was; frontAt = null;
  view.brain = { ...view.brain, note: null }; list.page = brainPage();
};
// The note you clicked or tapped is the one with the line, also when another was in front (Marcus, 29 Dec: "it is hard to select").
const frontPick = (line) => {
  const { brain } = view, desk = desktopQuery.matches, page = line.closest(desk ? '.b3dList.brainList' : '.brainOne .bnPage');
  if (!page || !brain || brain.body || inside || (desk && !line.matches('.mindAll .bnNote:not(.peekList *)'))) return;
  const mark = brain.sel === null ? 'here' : 'front';
  page.querySelectorAll(`.bnNote.${mark}`).forEach((one) => { if (one !== line) one.classList.remove(mark); });
  line.classList.add(mark); page.closest('.brainList').classList.toggle('going', brain.sel === null); frontId = line.dataset.line;
};
let frontAsked = false;
for (const type of ['touchstart', 'wheel']) document.addEventListener(type, ({ target, clientY }) => { if (target.closest?.('.brainOne .bnPage, .brainList .mindAll')) { frontHand = true; mouseAt = clientY ?? 0; } }, { capture: true, passive: true });
document.addEventListener('scroll', ({ target }) => {
  if (!frontHand || !target.classList?.contains(desktopQuery.matches ? 'brainList' : 'bnPage')) return;
  clearTimeout(frontRest); frontRest = setTimeout(frontCloses, 180);
  if (frontAsked) return;
  frontAsked = true; requestAnimationFrame(() => { frontAsked = false; if (frontHand) noteFront(true); });
}, { capture: true, passive: true });
// The lock, in the same column as the clock, the 3D view and the hand.
// Swiping the page under the brain: it follows the finger, and lands on the next part or goes back.
let partSwipe = null;
const pageTo = (step) => { const at = Math.max(-1, Math.min(BRAIN_PARTS.length - 1, (view.brain.sel ?? -1) + step)); brainGo({ sel: at < 0 ? null : at, note: null }); if (inside) { if (at >= 0) insideFly(at); else insideHome(); } };
document.addEventListener('pointerdown', (event) => { const one = event.target.closest?.('.brainOne'); if (one && !writingIn() && view.brain && !event.target.closest('.grabber, .decidePicks')) partSwipe = { x: event.clientX, y: event.clientY, id: event.pointerId, at: performance.now(), one, on: false }; }, { passive: true });
document.addEventListener('pointermove', (event) => {
  if (!partSwipe || event.pointerId !== partSwipe.id) return;
  const dx = event.clientX - partSwipe.x, dy = event.clientY - partSwipe.y;
  if (!partSwipe.on) { if (heldWords(event, partSwipe.at)) { partSwipe = null; return; } if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { partSwipe = null; return; } if (Math.abs(dx) < 10) return; partSwipe.on = true; }
  const end = (dx > 0 && view.brain?.sel === null) || (dx < 0 && view.brain?.sel === BRAIN_PARTS.length - 1);
  partSwipe.one.style.setProperty('--slide', `${end ? dx * 0.25 : dx}px`); dotsSlide(partSwipe.one, dx);
}, { passive: true });
for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, (event) => {
  if (!partSwipe || event.pointerId !== partSwipe.id) return;
  const { one, on, x, at } = partSwipe, dx = event.clientX - x, quick = Math.abs(dx) / Math.max(1, performance.now() - at) > 0.45;
  partSwipe = null;
  if (!on) return;
  swipedAt = performance.now();
  one.style.removeProperty('--slide'); dotsSlide(one, 0);
  if (type === 'pointerup' && view.brain && (Math.abs(dx) > 70 || (quick && Math.abs(dx) > 24))) pageTo(dx < 0 ? 1 : -1);
}, { passive: true });
let swipedAt = -1000;
const lockTool = () => (view.body3dOpen && brainOn() ? `<button class="iconBtn b3dTool bnLockTool${view.unlocked ? ' on' : ''}" data-brain-lock aria-pressed="${Boolean(view.unlocked)}" aria-label="${view.unlocked ? 'Hide locked notes' : 'Show locked notes'}">${view.unlocked ? UNLOCK_ICON : LOCK_ICON}</button>` : '');
document.addEventListener('visibilitychange', () => { if (document.hidden && view.unlocked) { view.unlocked = false; beadsNow(); syncBrainList(); render(); } });

// Simple word rules stand in for the AI that will place a note.
const PLACE_RULES = [['training', /\d\s*(x|×|for)\s*\d|\b(bench|squat|deadlift|press|curl|row|sets|reps|elbows|knees|workout|training|sore|tight)\b/i], ['finds', /https?:|www\.|\b(link|restaurant|food|place|noodle|film|movie|book|podcast|song|article|video|shop|store)\b/i], ['todo', /\b(buy|order|call|remember|remind|fix|pay|renew|send|clean|return|need to|have to|must|köp|boka|ring|betala)\b/i], ['ideas', /\b(idea|what if|we could|imagine|build|invent)\b|\bidé(?![a-zåäö])/i], ['work', /\b(work|meeting|client|project|team|deadline|demo|boss|office|jobb|möte|kund)\b/i], ['people', /\b(mum|mom|dad|brother|sister|friend|birthday|likes|allergic|met|mamma|pappa|vän)\b/i]];
const NOTE_MUSCLES = [[/bench|push.?up/i, ['chest', 'triceps']], [/squat|leg press/i, ['quads', 'glutes']], [/deadlift/i, ['hamstrings', 'lowerBack']], [/\brow\b|pull/i, ['upperBack', 'biceps']], [/curl/i, ['biceps']], [/press|shoulder/i, ['shoulders']]];
const fileNote = (text) => {
  if (notesOn()) { // the box's own way of sorting, dating and spelling a note
    if (deciding() && decideTake(stripped(text).text || text)) { Object.assign(view, { noteForce: null, noteLock: false, heardSoFar: '' }); placeForget(); return; } /* into the decision tree (40-decide.js) */
    openNotes();
    const { text: words, locked } = stripped(text), { sel } = (!earth && view.brain) || {}, note = addNote(words || text, { locked, asked: noteAsked(text), id: brainLive?.id, forced: typeof sel === 'number' ? BRAIN_PARTS[sel].id : '', pick: view.notePick });
    Object.assign(view, { noteForce: null, noteLock: false, brainGone: null, heardSoFar: '' }); placeForget();
    showFiled(note);
    return;
  }
  const place = PLACE_RULES.find(([, rule]) => rule.test(text))?.[0] || 'thoughts';
  const muscles = place === 'training' ? NOTE_MUSCLES.find(([rule]) => rule.test(text))?.[1] : null;
  const at = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  // Kept at once; the way up the cord is only something to look at, and it never opens a brain you have left.
  const note = { id: `n${Date.now()}${view.brainNotes.length}`, place, text: text.charAt(0).toUpperCase() + text.slice(1), date: todayIso(), time: at, ...(muscles ? { muscles } : {}) };
  view.brainNotes.unshift(note);
  view.brainGone = null;
  saveBrainNotes();
  showFiled(note);
};
const showFiled = (note) => {
  if (earth) { beadsNow(); earthNoted(note); return; }
  const part = partOf(note.place);
  if (!view.brain) { beadsNow(); render(); return; }
  beadsNow();
  flown = note.id; flying = reducedMotion.matches ? null : note.id;
  body3d.brainFile(part);
  brainGo({ sel: part, note: note.id });
  namesIn(); /* its title stands by its dot from now on */
  if (flying) noteFly(note);
};
// Many notes at once, pasted: "Notes" on the first line, then one note on each line. A line can say where it goes ("To do:
// …", "Exodia: …"); a line that starts with "-" belongs under the one above it. The same list twice adds nothing twice.
const LIST_SAID = /^\s*(?:my\s+)?(?:notes|anteckningar)\s*:?\s*\n/i;
// ids: what each note's id starts with, when the same list goes to several of your devices (25-travels.js).
const listNotes = (text, ids = '') => {
  openNotes();
  const have = new Set(notes.flatMap((note) => [note.text, note.said || note.text]).map(fold)), rows = [];
  for (const line of text.replace(LIST_SAID, '').split('\n')) {
    const under = /^\s*[-•–]\s+/.test(line), bare = line.replace(/^\s*[-•–]\s+/, '').trim();
    if (!bare) continue;
    const place = PLACES.find((one) => bare.toLowerCase().startsWith(`${one.name.toLowerCase()}:`) || (one.id === 'training' && /^(?:training|body):/i.test(bare))), words = place ? bare.slice(bare.indexOf(':') + 1).trim() : bare; /* what Movement was called before */
    if (under && rows.length) rows.at(-1).under.push([words, place?.id]); else rows.push({ words, place: place?.id, under: [] });
  }
  let added = 0, count = 0;
  const put = (words, forced) => {
    count += 1;
    view.meeting = null; view.noteAdd = null; const was = have.has(fold(words.replace(PROJECT_SAID, ''))); if (was || (ids && noteKnown(`${ids}-${count}`))) return null; const note = addNote(words, { forced, onDay: false, id: ids && `${ids}-${count}` });
    have.add(fold(note.text)); added += 1; return note;
  };
  const made = [];
  for (const { words, place, under } of rows) {
    const fresh = put(words, place), note = fresh || notes.find((one) => fold(one.text) === fold(words));
    if (fresh) { made.push(fresh); if (place && !ids) fresh.moved = true; } /* your list says where it goes */
    for (const [inside, where] of under) { const child = put(inside, where || note?.place); if (child) made.push(child); if (child && note) { child.under = note.id; if (child.place === 'todo') child.own = true; } }
  }
  /* in the order of the list, everywhere */
  const now = Date.now();
  for (const note of made) notes.splice(notes.indexOf(note), 1);
  notes.unshift(...made);
  made.forEach((note, index) => { note.at = now - index; });
  view.meeting = null;
  saveNotes(); beadsNow();
  return added;
};
const takeList = (text) => {
  if (!notesOn() || !LIST_SAID.test(text)) return false;
  const added = listNotes(text);
  view.status = added ? `${added} ${added === 1 ? 'note is' : 'notes are'} in your mind` : 'Those notes are already here';
  if (view.brain) brainGo({ sel: null, note: null }); else brainOpen();
  return true;
};
// In the brain, what you write or say in the box is a note. Everywhere else the box works as always. Sets the phone
// reads by itself and commands are never kept as notes: they leave the brain and go the box's normal way.
const forTheLog = (text) => /^\s*\//.test(text) || !(notesOn() && saysTodo(text)) && (Boolean(parseLocally(text)?.exercises.length) || movedOnly(text) || setsInMind(text));
// Sets said in your own words while Mind is open ("bench 100 for 5 felt easy", "last set was 80 for 6", "100x5"): the log, as the pill says.
// Something to do, a plan or a day to come stays a note, and so does what you placed or locked by hand.
const setsInMind = (text) => {
  if (!notesOn() || /\n/.test(text) || view.noteForce === 'note' || view.notePick || view.noteAdd || view.noteLock || view.noteFiles?.length || deciding() || TODO_START.test(text.trim()) || DUE.test(text) || /\b(?:want|goal|plan|try|could|would|should|will|next|if|idea|mål|vill|ska)\b/i.test(text)) return false;
  const typed = spokenAsTyped(text);
  return setsMaybe(typed) && !LOCK_SAID.test(text) && ((gymLift(text) && (readsAsTraining(text) || readsAsTraining(typed))) || /\b(?:sets?|reps?)\b/i.test(text) || /^(?:[\d\s.,x×*@+]|kgs?|kilos?|for)+$/i.test(typed));
};
// "Bike 10", "I ran 5 km today", "Padel 1 hour": a movement and how much, nothing else, is training too (Marcus, 28 Dec: "This was
// supposed to go on my tranig today"; the pill said Training and Mind kept a note). Anything more in it ("Walk 2 dogs", "Run 5 km
// with Sam", "Bike 10 km tomorrow") stays a note, and so does what you placed or locked by hand.
const MOVED_SPORT = /^(?:football|soccer|fotboll|futsal|padel|tennis|squash|badminton|pickleball|pingis|spin|spinning|skiing|skidor|snowboard|snowboarding|boxing|climbing|bouldering|klättring|basketball|basket|handball|handboll|floorball|innebandy|hockey|yoga|pilates|plyometrics)$/;
const MOVED_FILLER = /^(?:i|we|jag|vi|just|did|do|went|played|spelade|körde|for|i|in|on|of|the|a|an|en|ett|my|some|about|ungefär|today|idag|yesterday|igår|now|nu|intense|intensive|intensivt|hard|hårt|tough|tufft|easy|light|lätt|lugnt|ride|session|to|work|home|till|jobbet|hem)$/;
const movedOnly = (text) => {
  if (!notesOn() || /\n/.test(text) || view.noteForce === 'note' || view.notePick || view.noteAdd || view.noteLock || view.noteFiles?.length || deciding()) return false;
  const amount = /(\d+(?:[.,]\d+)?)\s*(min|mins|minutes?|minuter|h|hours?|hrs?|timmar?|timme|tim|km|k|kilometers?|kilometres?|mil|mi|miles?|m|meters?|metres?)?(?!\p{L}|\d)/gu;
  let units = 0, numbers = 0;
  const words = spokenAsTyped(text).replace(amount, (all, number, unit) => { numbers += 1; units += unit ? 1 : 0; return ' '; }).split(/\s+/).filter((word) => word && !MOVED_FILLER.test(word));
  if (words.length !== 1 || !numbers || numbers > 2) return false;
  return (CARDIO_NAMES.includes(words[0]) || (units > 0 && MOVED_SPORT.test(words[0]))) && (readsAsTraining(text) || readsAsTraining(spokenAsTyped(text)) || isLog(text));
};
const leaveBrain = () => { if (earth) { doorGo('log'); return; } underBack(); brainGo(null); body3d?.brainShut?.(); view.body3dOpen = false; };
const takeNote = () => {
  const draft = document.getElementById('draft');
  const text = draft?.value.trim();
  if (text && findSend()) return true; /* 45-find.js */
  if ((!text && !((view.brain || earth) && view.noteFiles?.length)) || recording || view.files?.length) return false;
  const long = text && takeLong(draft.value); /* several ideas in one text: shown as whole notes before anything is saved (17i-ideas.js) */
  if (long === null) return true;
  if (long) { draft.value = ''; draft.dispatchEvent(new Event('input', { bubbles: true })); draft.blur(); closeComposer(); cutPage(); return true; }
  if (LIST_SAID.test(`${text}\n`) && notesOn()) { if (!/\n/.test(text)) return false; draft.value = ''; draft.dispatchEvent(new Event('input', { bubbles: true })); draft.blur(); return takeList(text); }
  if (!view.brain && !earth) return false;
  if (earth && /^\/(sun|earth)(\s|$)/i.test(text)) { draft.value = ''; draft.dispatchEvent(new Event('input', { bubbles: true })); draft.blur(); timeVisit(earthSaid(text) || todayIso()); return true; }
  const asks = notesOn() && destination() === 'find';
  if (forTheLog(text) || (notesOn() && view.noteForce === 'training') || (asks && howAnswer(text))) { leaveBrain(); return false; }
  if (asks) { askNotes(askWords(text)); return true; } /* found right here, in the brain */
  clearTimeout(liveTimer); if (!earth) brainDraft(); /* the last letters count: the dot is where it lands */
  const kept = brainLive, { notePick } = view;
  draft.value = '';
  draft.dispatchEvent(new Event('input', { bubbles: true }));
  clearTimeout(liveTimer); brainLive = kept; view.notePick = notePick; /* an empty box forgets where you wanted it; this one is on its way */
  if (!desktopQuery.matches) draft.blur();
  const pictures = view.noteFiles;
  fileNote(text); syncDock();
  if (pictures && !view.noteFiles) render(); /* their chips leave the box */
  return true;
};
// Said instead of typed (send() in 17-send.js): Whisper writes it down, then it is filed the same way. Not heard: the
// recording waits in the box, so send tries again.
const sayNote = async (text, voice, live) => {
  Object.assign(view, { draft: '', status: 'Listening to your note…' });
  render();
  const heard = await heardWords(voice); /* knows it can be a note, and your names (17-send.js) */
  const words = [text, heard || live].filter(Boolean).join(' ').trim();
  view.status = words ? '' : 'Not heard. Tap send to try again.';
  if (!words) view.voiceBlob = voice;
  else if (forTheLog(words) || view.noteForce === 'training') { leaveBrain(); view.draft = words; view.noteForce = 'training'; placeForget(); return send(); }
  else if (notesOn() && !view.notePick && spokenKind(words) === 'find') { askNotes(askWords(words)); return; }
  render();
  saidAloud = true;
  if (words) fileNote(words);
  saidAloud = false;
};
// Writing in a note: the keys, the buttons and the saving are 17h-write.js.
const lineOf = (element) => element?.closest?.('.bnNote');
let writing = null; // { id } while the cursor is in a note
const leaveNote = () => {
  if (!writing) return null;
  const { id, element } = writing, words = boxWords(element), { text } = words;
  writing = null;
  const list = element.closest('.b3dList'); underGone(list); if (list) delete list.page; /* drawn fresh once you are done */
  const note = view.brainNotes.find((one) => one.id === id);
  if (!note) return null;
  if (!text && !note.lines?.length && !note.files?.length && notesOn()) { writeFrom = null; setTimeout(() => noteGone(note), 0); return null; }
  if (!text && !note.lines?.length && !note.files?.length) { writeFrom = null; view.brainGone = { at: view.brainNotes.indexOf(note), note }; view.brainNotes.splice(view.brainGone.at, 1); saveBrainNotes(); beadsNow(); return null; }
  if (writeEnd(element)) saveBrainNotes();
  writeDraw(element);
  return note;
};
document.addEventListener('focusin', (event) => {
  const element = event.target.closest?.('.bnText');
  if (!element) return;
  const line = lineOf(element), list = element.closest('.brainOne');
  const { text: id } = element.dataset;
  if (writing?.element === element) return;
  if (list && document.documentElement.classList.contains('brainInside')) { list.style.height = `${list.offsetHeight}px`; if (!line.classList.contains('on')) list.classList.add('whole'); } /* the words you touched stay where they are */
  writing = { id, element };
  document.querySelectorAll('.bnNote.on').forEach((one) => one.classList.remove('on'));
  line.classList.add('on');
  underGone(document);
  const note = view.brainNotes.find((one) => one.id === id);
  line.insertAdjacentHTML('beforeend', notesOn() && desktopQuery.matches ? noteTools(note) : `<div class="bnTools">${notesOn() ? noteActs(note, true) : `<button data-note-lock="${id}">${note?.locked ? 'Unlock' : 'Lock'}</button><button data-note-delete="${id}">Delete</button>`}</div>`);
  if (view.brain) { peek = null; dotPicked(); view.brain = { ...view.brain, note: id }; brainShow(); frontPick(line); }
});
// A line under a note opens the same as its first words: what you can do with the note stands under it (Marcus, 26 Dec).
document.addEventListener('focusin', (event) => {
  const element = event.target.closest?.('.bnLines .noteText'), line = lineOf(element);
  if (!line || !view.brain) return;
  const id = line.dataset.line, list = line.closest('.b3dList');
  if (!line.querySelector('.bnTools')) {
    document.querySelectorAll('.bnNote.on').forEach((one) => one.classList.remove('on'));
    line.classList.add('on'); underGone(document);
    const note = view.brainNotes.find((one) => one.id === id); line.insertAdjacentHTML('beforeend', desktopQuery.matches ? noteTools(note) : `<div class="bnTools">${noteActs(note, true)}</div>`);
  }
  if (list) delete list.page;
  peek = null; dotPicked(); view.brain = { ...view.brain, note: id }; brainShow(); frontPick(line);
});
document.addEventListener('focusout', (event) => { if (event.target.closest?.('.bnLines .noteText') && !desktopQuery.matches) document.querySelector('.bnTools')?.remove(); });
document.addEventListener('focusout', (event) => { if (event.target.closest?.('.bnText') && writing) { leaveNote(); setTimeout(() => { if (!writing) syncBrainList(); }, 0); } });
const finishNote = () => {
  const element = writing?.element;
  if (!element) return;
  const note = leaveNote();
  element.blur();
  if (note && view.brain) { view.brain = { ...view.brain, note: note.id }; brainShow(); }
  syncBrainList();
};
document.addEventListener('pointerdown', (event) => { if (event.target.closest?.('[data-note-undo], .bnTools, .bnMore, .noteTick')) event.preventDefault(); }, true);
document.addEventListener('mousedown', (event) => { if (event.target.closest?.('[data-note-undo], .bnTools, .bnMore, .noteTick')) event.preventDefault(); }, true);

document.addEventListener('keydown', (event) => {
  if (event.target.closest?.('.bnText')) {
    event.stopImmediatePropagation(); // the page's own keys stay out of a note
    writeKey(event, event.target.closest('.bnText'));
    return;
  }
  if (event.target.id === 'draft' && event.key === 'Enter' && !event.shiftKey && !event.isComposing && takeNote()) { event.preventDefault(); event.stopImmediatePropagation(); }
  if ((event.key === 'Enter' || event.key === ' ') && event.target.closest?.('[data-brain-part], [data-brain-open]')) { event.preventDefault(); event.target.click(); }
}, true);
document.addEventListener('click', (event) => {
  const { target } = event;
  if ((veilBusy || (view.brain && justOpened()) || performance.now() - swipedAt < 60) && !target.closest?.('[data-action="send"]') && !briefTapped(target)) { event.preventDefault(); event.stopImmediatePropagation(); return; }
  if (view.brain && projTap(event)) { event.preventDefault(); event.stopImmediatePropagation(); return; } /* 46-projects.js */
  if (target.closest?.('.dock [data-action="send"]') && takeNote()) { event.preventDefault(); event.stopImmediatePropagation(); return; }
  const under = target.closest?.('.bnTools button') && editing()?.closest('.brainList') && editing(); /* you were in a line under the note */
  if (under) { keepEdit(); if (!target.closest('[data-note-move]')) under.blur(); }
  const change = target.closest?.('[data-note-lock], [data-note-delete], [data-note-undo]');
  if (change) {
    event.preventDefault(); event.stopImmediatePropagation();
    const { element } = writing || {}; if (element) { leaveNote(); element.blur(); }
    const { noteLock, noteDelete } = change.dataset;
    const at = view.brainNotes.findIndex((one) => one.id === (noteLock || noteDelete));
    if (noteLock && at >= 0) { view.brainNotes[at].locked = !view.brainNotes[at].locked; if (notesOn()) filesLocked(view.brainNotes[at]); if (view.brainNotes[at].locked) view.unlocked = true; /* it stays in sight until you tap the lock or leave Exodia */ }
    else if (noteDelete && at >= 0 && notesOn()) { const note = view.brainNotes[at]; document.querySelectorAll(`.brainList [data-line="${noteDelete}"]`).forEach((one) => one.remove()); setTimeout(() => noteGone(note), 0); return; } /* gone in the same frame; Undo comes in the box, as everywhere */
    else if (noteDelete && at >= 0) { view.brainGone = { at, note: view.brainNotes.splice(at, 1)[0] }; document.querySelectorAll(`.brainList [data-line="${noteDelete}"]`).forEach((one) => one.remove()); /* gone from the screen in the same frame; saving and the dots follow right after */ }
    else if (view.brainGone) { view.brainNotes.splice(view.brainGone.at, 0, view.brainGone.note); view.brainGone = null; }
    if (noteDelete) { if (view.brain) view.brain = { ...view.brain, note: null }; brainShow(); syncBrainList(); setTimeout(() => { saveBrainNotes(); beadsNow(); }, 0); return; }
    saveBrainNotes(); beadsNow();
    if (view.brain) view.brain = { ...view.brain, note: null };
    brainShow(); syncBrainList(); return;
  }
  /* the same as under a note in the calendar (noteOpened in 17b-notes.js), without leaving the brain */
  const more = target.closest?.('[data-note-fix], [data-note-move], [data-note-to]');
  if (more) {
    event.preventDefault(); event.stopImmediatePropagation();
    const { noteFix, noteMove, noteTo } = more.dataset, note = view.brainNotes.find((one) => one.id === (noteFix || noteMove || noteTo)), tools = more.closest('.bnTools');
    if (!note) return;
    if (noteMove) { /* the cursor stays in the words */
      const shown = tools.querySelector('.notePlaces'); more.setAttribute('aria-expanded', String(!shown));
      if (shown) tools.querySelectorAll('.notePlaces').forEach((row) => row.remove()); else { tools.insertAdjacentHTML('beforeend', hangChips(note) + placeChips(note, `data-note-to="${note.id}"`)); for (const row of tools.querySelectorAll('.notePlaces')) growIn(row); }
      return;
    }
    const { element } = writing || {}; if (element) { leaveNote(); element.blur(); }
    if (noteTo) { movedTo(note, more.dataset.place); beadsNow(); if (view.brain) brainTo(note); } else fixNote(note);
    brainShow(); syncBrainList(); return;
  }
  const jump = target.closest?.('[data-note-link]');
  if (jump) {
    event.preventDefault(); event.stopImmediatePropagation();
    const other = view.brainNotes.find((one) => one.id === jump.dataset.noteLink);
    const { element } = writing || {}; if (element) { leaveNote(); element.blur(); }
    if (other && view.brain) brainTo(other, jump.closest('.bnNote')?.dataset.line || null);
    return;
  }
  const ask = target.closest?.('[data-note-yes], [data-note-no], [data-note-topic], [data-note-done]');
  if (ask) {
    event.preventDefault(); event.stopImmediatePropagation();
    const { noteYes, noteNo, noteTopic, noteDone } = ask.dataset, id = noteYes || noteNo || noteTopic || noteDone;
    const note = view.brainNotes.find((one) => one.id === id);
    const { element } = writing || {}; if (element) { leaveNote(); element.blur(); }
    if (noteDone) { noteAction('note-done', { dataset: { id } }); return; } /* the same as everywhere; it opens nothing */
    if (noteTopic) view.brainTopic = view.brainTopic === id ? null : id;
    else if (note?.suggest) { if (noteYes) { view.brainNotes.unshift({ id: `n${Date.now()}`, ...note.suggest, under: note.id, own: true, date: todayIso(), time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) }); view.brainTopic = id; } delete note.suggest; saveBrainNotes(); beadsNow(); }
    if (view.brain) view.brain = { ...view.brain, note: id };
    brainShow(); syncBrainList(); return;
  }
  if (target.closest?.('.noteFiles, [data-note-file], .fileView')) return; /* a picture opens large, or one is added (17g-files.js) */
  if (target.closest?.('.madePanel, .tiePanel, .tieCould, [data-note-tie]')) return; /* what Exodia made, being changed (17e-made.js) */
  if (target.closest?.('.bnLines, .bnNote a, .bnNote [data-action^="note-"], .bnNote [data-day-go], .bnNote [data-mind], [data-mind]')) return; /* a line added later, a link, what is under a note (17b-notes.js, 33-mind.js) */
  if (target.closest?.('.bnNote [data-earth]')) return; /* the small Earth in a note opens the map (23-earth.js) */
  const line = target.closest?.('.brainList .bnNote');
  if (line?.closest('.peekList')) { event.preventDefault(); event.stopImmediatePropagation(); peekWrite(line, event.clientX, event.clientY); return; }
  if (line) { if (!target.closest('.bnText')) line.classList.add('on'); /* its own words come out before the cursor goes in */ if (!target.closest('.bnText')) writeAt(line.querySelector('.bnText'), event.clientX, event.clientY); return; }
  if (target.closest?.('[data-flesh]')) { event.preventDefault(); event.stopImmediatePropagation(); fleshSet(); return; }
  const hit = target.closest?.('[data-brain-part], [data-brain-note], [data-brain-open], [data-brain-lock], [data-brain-page]');
  if (!hit) {
    const card = !view.brain && target.closest?.('.brainCard');
    if (card && !target.closest('a, button, input, textarea, [data-action]')) { event.preventDefault(); event.stopImmediatePropagation(); brainOpen(); } /* anywhere on the card opens the mind */
    return;
  }
  event.preventDefault();
  event.stopImmediatePropagation();
  if (hit.dataset.brainPage !== undefined) { brainGo({ sel: hit.dataset.brainPage === '' ? null : Number(hit.dataset.brainPage), note: null }); if (inside && hit.dataset.brainPage !== '') insideFly(Number(hit.dataset.brainPage)); return; }
  if (hit.dataset.brainPart !== undefined) { const part = Number(hit.dataset.brainPart);
    if (everyOn()) { const shut = everyHas(part), { sel } = view.brain; if (shut) { everyShut.add(part); peeked.delete(part); } else everyShut.delete(part); brainGo({ sel: shut ? (sel === part ? null : sel) : part, note: null }); if (inside && view.brain.sel === part) insideFly(part); return; } /* all are open: a click folds one away, or back */
    brainGo({ sel: view.brain?.sel === part ? null : part, note: null }); if (inside && view.brain.sel === part) insideFly(part); return; }
  if (hit.dataset.brainNote) {
    const note = view.brainNotes.find((one) => one.id === hit.dataset.brainNote);
    if (!note) return;
    /* the computer: a note on Home's card opens on the right side, the head still goes into the brain (Marcus, 26 Dec) */
    if (notesOn() && asideFits() && hit.closest('.brainCard')) { if (view.aside?.key === note.id) asideGone(); else { view.musclePick = null; view.noteOpen2 = note.id; asideOpen('note', note.id); noteInto(note.id, document.querySelector('.asideIn')); } return; }
    const again = view.brain?.note === note.id;
    const into = { sel: partOf(note.place), note: again ? null : note.id };
    if (view.brain) brainGo(into); else brainOpen(into);
    return;
  }
  if (hit.dataset.brainLock !== undefined) { view.unlocked = !view.unlocked; beadsNow(); if (!syncBrainList()) hit.outerHTML = lockTool(); if (view.brain) brainShow(); return; }
  brainOpen();
}, true);
addEventListener('resize', () => { if (view.brain) brainShow(); });
// Puts the brain in the figure: once per figure, at the first redraw that finds both the figure and the switch ready (the
// switch can come later: Exodia learns whose log it is from the first sync).
let brainIn = null;
const brainStart = () => {
  const on = brainOn(), was = document.documentElement.classList.contains('brainOn');
  document.documentElement.classList.toggle('brainOn', on);
  if (on && !was) barTint();
  if (was && !on) nightNow();
  brainHint();
  if (on && !was) setTimeout(() => (window.requestIdleCallback || ((run) => setTimeout(run, 200)))(() => { veilMade(); if (body3dOn()) { loadBody3d(); import('/brain3d.js').catch(() => {}); } }, { timeout: 1500 }), 900); /* sooner than for everyone else: the card's figure is waited for */
  if (!on || !body3d?.addBrain || brainIn === body3d) return;
  brainIn = body3d;
  nightNow();
  (window.requestIdleCallback || ((run) => setTimeout(run, 200)))(() => brainIn?.addBrain().then((ready) => {
    if (!ready) return;
    beadsNow(); nightNow(); headArrives();
    for (const go of brainWaits.splice(0)) go();
    if (view.brain) brainShow();
    if (notesOn()) setTimeout(() => { openNotes(); sortNote('warm up'); setTimeout(() => readsAsTraining('warm up'), 60); }, 60); /* so the first letter you type answers at once */
  }).catch(() => {}), { timeout: 2000 }); // without it the body works as before
};
brainStart();

// A swipe from the left edge over the big figure opens the sidebar, as on Home. The strip takes that finger before the
// figure does, so it doesn't turn; a tap on it goes to what is under it.
const edgeStrip = document.createElement('div');
edgeStrip.className = 'edgeStrip';
edgeStrip.setAttribute('aria-hidden', 'true');
document.body.appendChild(edgeStrip);
let edgeFrom = null;
edgeStrip.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false }); /* Safari's own swipe back stays out of it */
edgeStrip.addEventListener('pointerdown', (event) => { edgeFrom = { x: event.clientX, y: event.clientY, id: event.pointerId }; edgeStrip.setPointerCapture?.(event.pointerId); });
edgeStrip.addEventListener('pointermove', (event) => {
  if (!edgeFrom || event.pointerId !== edgeFrom.id) return;
  const dx = event.clientX - edgeFrom.x, dy = event.clientY - edgeFrom.y;
  if (Math.hypot(dx, dy) > 8) edgeFrom.moved = true;
  if (dx < 36 || dx < Math.abs(dy) * 1.2) return;
  edgeFrom = null;
  document.activeElement?.blur?.();
  view.menu = true;
  render();
});
edgeStrip.addEventListener('pointerup', (event) => {
  const from = edgeFrom; edgeFrom = null;
  if (!from || from.moved) return;
  edgeStrip.style.pointerEvents = 'none';
  const under = document.elementFromPoint(from.x, from.y);
  edgeStrip.style.pointerEvents = '';
  for (const type of ['pointerdown', 'pointerup']) under?.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: from.x, clientY: from.y, pointerId: event.pointerId, pointerType: 'touch', isPrimary: true }));
  under?.click?.();
});
edgeStrip.addEventListener('pointercancel', () => { edgeFrom = null; });
// The sidebar's link to the page the figure stands on: the figure closes, the page is there.
document.addEventListener('click', (event) => {
  const link = view.body3dOpen && event.target.closest?.(':is(.drawer, .menuRail, .menuBar) a[href^="#"]:not([data-door], [data-brief])');
  if (!link || link.getAttribute('href') !== (location.hash || '#/')) return;
  event.preventDefault(); event.stopImmediatePropagation();
  route();
}, true);

// Feeling at home in the brain: every note has a place that never moves, and you learn it by seeing it (a memory palace).
// A note written on the page makes its part of the head glow once, with the part's name. In the brain, the few notes you open
// most have a short name by their dot. Something finished sparkles there like the Eiffel Tower. Beta `brain`; how often you open a note is counted on this device only.

// ----- It lands, seen from the page -----
let landing = null, landTimer = 0;
const LAND_MS = 1300;
const noteLanded = (note) => {
  if (!note || note.locked || !brainOn() || view.brain) return;
  landing = { part: partOf(note.place), until: Date.now() + 120000 };
  clearTimeout(landTimer); landTimer = setTimeout(landSoon, 420);
};
// Paris lighting (Marcus, 22 Dec): a to-do done or a new best, and that part of the brain sparkles for a few seconds. In the
// brain at once; from anywhere else the next time you see it, within ten minutes.
const PARIS_MS = 5200;
const parisFor = (part, wait = 420) => {
  if (!brainOn()) return;
  if (view.brain && !veilBusy) { landing = null; parisNow(part); return; }
  landing = { part, paris: true, until: Date.now() + 600000 };
  clearTimeout(landTimer); landTimer = setTimeout(landSoon, wait);
};
const parisNow = (part) => (inside ? insideParis(part) : reducedMotion.matches ? body3d?.brainFile?.(part) : body3d?.brainParis?.(part, PARIS_MS));
const parisOff = (part) => { if (landing?.paris && landing.part === part) landing = null; }; /* it wasn't done after all */
// A part's name on the card, over the count: nothing moves for it.
const partNamed = (row, count, part) => {
  const name = document.createElement('span');
  name.className = 'landName'; name.textContent = BRAIN_PARTS[part].name; name.style.setProperty('--place', `var(${BRAIN_PARTS[part].color})`); name.style.left = `${count.offsetLeft}px`;
  row.appendChild(name); return name;
};
// The box may cover the head while you write: it waits until you can see it, and no longer than two minutes.
const landSoon = () => {
  clearTimeout(landTimer);
  if (!landing || Date.now() > landing.until || (view.brain && !landing.paris)) { landing = null; return; }
  if (view.brain && !veilBusy) { const { part } = landing; landing = null; parisNow(part); return; }
  const head = view.route === 'home' && !earth && !veilBusy && !view.body3dOpen && headLive && !document.hidden ? document.querySelector('.brainCard .ideaFig')?.getBoundingClientRect() : null;
  const seen = head && head.top >= 0 && document.elementFromPoint(head.left + head.width / 2, head.top + head.height * 0.4)?.closest('.brainCard');
  if (!seen) { landTimer = setTimeout(landSoon, 400); return; }
  const { part, paris } = landing, long = paris ? PARIS_MS - 900 : LAND_MS; landing = null;
  body3d.brainLand?.(part, long);
  if (paris && !reducedMotion.matches) body3d.brainParis?.(part, PARIS_MS);
  const row = seen.querySelector('.oneHead'), count = row?.querySelector('.brainCount');
  if (!count) return;
  const name = partNamed(row, count, part);
  const soft = { duration: long + 500, easing: 'ease', fill: 'both' };
  count.animate([{ opacity: 1 }, { opacity: 0, offset: 0.14 }, { opacity: 0, offset: 0.84 }, { opacity: 1 }], { ...soft, fill: 'none' });
  name.animate([{ opacity: 0 }, { opacity: 1, offset: 0.16 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], soft).onfinish = () => name.remove();
};

// ----- The ones you use a lot -----
const USED_KEY = () => `exodia.noteUse.${syncState?.profile || 'new'}`, USED_HALF = 14 * 86400000;
const usedNotes = () => { try { return JSON.parse(localStorage.getItem(USED_KEY()) || '{}'); } catch { return {}; } };
const usedNow = (one) => (one ? one.n * 0.5 ** ((Date.now() - one.at) / USED_HALF) : 0);
let usedLast = '', passing = false; /* passing by hand is not opening */
const noteUsed = (id) => {
  if (!id || passing || id === usedLast) return;
  usedLast = id; setTimeout(() => { if (usedLast === id) usedLast = ''; }, 4000); /* tapped to and fro is once */
  const used = usedNotes(), known = new Set(view.brainNotes.map((note) => note.id));
  used[id] = { n: Math.round((usedNow(used[id]) + 1) * 100) / 100, at: Date.now() };
  for (const one of Object.keys(used)) if (one !== id && known.size && !known.has(one)) delete used[one];
  try { localStorage.setItem(USED_KEY(), JSON.stringify(used)); } catch { /* private mode */ }
};
// What you would call it: "Buy flowers for Sara" is "Flowers for Sara".
const NAME_LEAD = /^(?:(?:idea|note|find|todo|to do|idé)\s*:\s*|(?:remember to|remember|don'?t forget to|don'?t forget|buy|get|call|ask|pay|book|write|send|check|find|fix|look at|look for|try|kom ihåg att|kom ihåg|köp|ring|fråga|betala|boka|skriv|skicka|kolla|hitta|fixa|testa)\s+)/i;
const NAME_SMALL = /^(?:a|an|the|my|our|en|ett|min|mitt|for|to|at|with|in|on|of|and|or|about|per|from|som|för|till|med|på|i|och|om|av)$/i;
const NAME_STOP = /^(?:at|about|that|which|when|if|because|so|but|before|after|until|som|när|eftersom|innan|efter|att)$/i;
const shortName = (text) => {
  const words = text.trim().replace(NAME_LEAD, '').split(/[,.;:(!?\n–—]/)[0].trim().split(/\s+/).filter(Boolean), said = [];
  while (words.length > 1 && NAME_SMALL.test(words[0])) words.shift();
  for (const word of words) { if (said.length && (NAME_STOP.test(word) || said.length === 4 || `${said.join(' ')} ${word}`.length > 20)) break; said.push(word); }
  while (said.length > 1 && NAME_SMALL.test(said.at(-1))) said.pop();
  const name = said.join(' ').slice(0, 22);
  return name.charAt(0).toUpperCase() + name.slice(1);
};
// At most two a part, five on a phone and eight on the computer. Until you have opened some, the notes most others belong with.
const namedNotes = (sel = null) => {
  const used = usedNotes(), ties = new Map(), inPart = {};
  if (typeof sel === 'number' && sel !== 5) { /* a part picked: its most useful notes, named on their dots (Marcus, 23 Dec: "Pressure washer", not the whole note) */
    for (const pair of notePairs()) for (const id of pair) ties.set(id, (ties.get(id) || 0) + 1);
    const mine = brainNotes().filter((note) => !note.locked && !note.done && (!note.under || note.own) && partOf(note.place) === sel);
    return mine.map((note, index) => ({ note, score: usedNow(used[note.id]) * 2 + Math.min(1.2, (ties.get(note.id) || 0) * 0.35) + (note.project ? 0.3 : 0) + 0.5 * 0.9 ** index }))
      .sort((one, two) => two.score - one.score).slice(0, desktopQuery.matches ? 6 : 4)
      .map(({ note }) => ({ id: note.id, part: sel, name: shortName(note.text) })).filter((one) => one.name);
  }
  for (const pair of notePairs()) for (const id of pair) ties.set(id, (ties.get(id) || 0) + 1);
  return brainNotes().filter((note) => !note.locked && !note.done && !note.under && partOf(note.place) !== 5)
    .map((note) => ({ note, part: partOf(note.place), score: usedNow(used[note.id]) + Math.min(0.9, (ties.get(note.id) || 0) * 0.2) }))
    .filter((one) => one.score > 0.15).sort((one, two) => two.score - one.score)
    .filter((one) => (inPart[one.part] = (inPart[one.part] || 0) + 1) <= 2).slice(0, desktopQuery.matches ? 8 : 5)
    .map(({ note, part }) => ({ id: note.id, part, name: shortName(note.text) })).filter((one) => one.name);
};
let names = null; /* { box, list }: chosen as you come in, the same until you leave */
const namesIn = () => {
  namesOut();
  const list = body3d?.brainNames ? namedNotes(view.brain?.sel) : [];
  if (!list.length) return;
  const box = document.createElement('div');
  box.className = 'brainNames'; box.setAttribute('aria-hidden', 'true');
  for (const one of list) { one.tag = document.createElement('span'); one.tag.textContent = one.name; box.appendChild(one.tag); }
  document.body.appendChild(box);
  for (const one of list) one.wide = one.tag.offsetWidth;
  names = { box, list, laid: false };
  body3d.brainNames(list.map((one) => one.id), namesPut);
};
const namesOut = () => { stepList = null; partSays(); if (!names) return; body3d?.brainNames?.([], null); for (const one of names.list) body3d?.brainRoom?.(one.id, null); names.box.remove(); names = null; };
// Each name goes to the side of its dot where nothing else is; one that has no room is left out this time.
const NAME_TALL = 20, NAME_GAP = 9;
const namesLaid = (spots) => {
  const taken = [];
  names.list.forEach((one, index) => {
    const at = spots[index]; one.out = true;
    if (!at) return;
    for (const [dx, dy] of [[NAME_GAP, -NAME_TALL / 2], [-NAME_GAP - one.wide, -NAME_TALL / 2], [-one.wide / 2, -NAME_TALL - 6], [-one.wide / 2, 7]]) {
      const x = at.x + dx, y = at.y + dy, area = [x - 6, y - 3, x + one.wide + 6, y + NAME_TALL + 3];
      if (area[0] < 6 || area[2] > (desktopQuery.matches ? innerWidth - mindWide() : innerWidth) - 6 || taken.some((other) => area[0] < other[2] && area[2] > other[0] && area[1] < other[3] && area[3] > other[1])) continue;
      Object.assign(one, { dx, dy, out: false }); taken.push(area, [at.x - 8, at.y - 8, at.x + 8, at.y + 8]); return;
    }
  });
  names.laid = true;
};
const noteAt = () => (peek || view.brain)?.note || (peek ? null : frontId);
const namesPut = (spots) => { /* called with every picture that is drawn */
  if (!names || !view.brain) return;
  if (!spots) { for (const one of names.list) if (one.shown !== '0') { one.shown = '0'; one.tag.style.opacity = '0'; body3d.brainRoom(one.id, null); } return; } /* on the way along a line (body3d.js): they come back where you arrive */
  if (!names.laid) namesLaid(spots);
  const { sel, body } = view.brain, quiet = body || Boolean(brainLive), at0 = noteAt(); /* the note you are at has its ring, and its words stand in the list: its short name beside them said it twice (Marcus, 26 Dec) */
  names.list.forEach((one, index) => {
    const at = spots[index], under = partArea && at && at.x + one.dx < partArea[2] && at.x + one.dx + one.wide > partArea[0] && at.y + one.dy < partArea[3] && at.y + one.dy + NAME_TALL > partArea[1], on = !one.out && at && !quiet && !under && one.id !== at0 && (sel === null || sel === one.part) ? 1 : 0, far = Boolean(on) && at.front < -0.05 /* a dot on the far side shines through too, its name a little softer */, shown = String(on);
    if (one.far !== far) { one.far = far; one.tag.classList.toggle('far', far); }
    if (one.shown !== shown) { one.shown = shown; one.tag.style.opacity = shown; if (!on) body3d.brainRoom(one.id, null); }
    if (on && at) { one.x = at.x + one.dx; one.y = at.y + one.dy; one.tag.style.transform = `translate3d(${one.x.toFixed(1)}px,${one.y.toFixed(1)}px,0)`; body3d.brainRoom(one.id, [one.x, one.y, one.x + one.wide, one.y + NAME_TALL]); }
  });
};
// A tap on a name is a tap on its dot.
const nameUnder = (event) => {
  if (!names || event?.clientX === undefined) return null;
  const { clientX: x, clientY: y } = event;
  return names.list.find((one) => Number(one.shown) > 0.5 && x > one.x - 4 && x < one.x + one.wide + 4 && y > one.y - 6 && y < one.y + NAME_TALL + 6)?.id || null;
};
document.addEventListener('click', (event) => { const open = brainOn() && event.target.closest?.('[data-action="note-go"], [data-action="note-open"]:not([aria-expanded="true"])'); if (open) noteUsed(open.dataset.id); }, true);

// ----- By hand (13-friends.js reads the camera) -----
// A raised finger goes through the parts; with a part open, first its own notes and then the parts after it, so you get
// everywhere without going back. Opening both hands stops there.
const brainSteps = () => {
  const { sel } = view.brain, parts = BRAIN_PARTS.map((_, part) => ({ part, note: null }));
  return sel === null ? parts : [...notesIn(sel).map((note) => ({ part: sel, note: note.id })), ...parts.slice(sel + 1), ...parts.slice(0, sel + 1)];
};
let stepList = null; /* the same list for as long as the finger is up: it was made where you stood when you raised it */
const brainStepAt = () => { stepList = brainSteps(); return view.brain.note ? Math.max(0, stepList.findIndex((one) => one.note === view.brain.note)) : 0; };
const brainStepNote = () => { const line = document.querySelector('.brainList .bnNote.on'); line?.scrollIntoView({ block: 'nearest', behavior: reducedMotion.matches ? 'auto' : 'smooth' }); };
const brainStep = ({ part, note }) => {
  if (view.brain.sel === part && view.brain.note === note) return;
  passing = true; brainGo({ sel: part, note }); passing = false;
  if (note) brainStepNote();
};
const brainStop = ({ part, note }) => {
  stepList = null;
  if (view.brain.sel !== part || view.brain.note !== note) brainGo({ sel: part, note });
  if (note) { noteUsed(note); brainStepNote(); }
};

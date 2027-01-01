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
const NAME_SMALL = /^(?:a|an|the|my|our|your|his|her|their|en|ett|min|mitt|för|till|for|to|at|with|in|on|of|and|or|about|per|by|as|from|into|near|som|med|på|i|och|om|av|från|each|every|varje)$/i;
const NAME_EMPTY = /^(?:i|we|you|he|she|it|they|me|us|them|this|that|these|those|there|here|then|also|just|really|very|much|many|more|most|lots|all|again|mycket|många|mer|alla|igen|some|one|is|are|was|were|be|been|am|can|could|will|would|should|may|might|must|has|have|had|do|does|did|get|got|take|make|made|want|need|like|use|used|so|but|if|when|where|what|which|who|how|because|up|out|not|no|show|back|good|add|after|before|efter|innan|must|måste|why|varför|jag|vi|du|han|hon|den|det|de|är|var|blir|kan|ska|vill|har|hade|att|men|så|när|där|här|vad|hur|också|bara|inte|bra)$/i;
const NAME_KIND = /^(?:flight|flights|flyg|flyget|flygresa|train|tåg|trip|resa|hotel|hotell|meeting|möte|dinner|middag|lunch|birthday|concert|konsert|song|songs|låt|film|movie|book|bok|podcast|recipe|recept|exercise|övning|party|fest|wedding|bröllop|race|lopp)$/i;
// The words that say what a note is about, in the order you wrote them (Marcus, 28 Dec: "you pick the wrong word to summarize it. Just Stockholm
// flight. You should probably put Flight Gdańsk Empire"): names, places and what kind of thing it is before the rest, never the day, never the
// town you live in beside another one. A short note is its own name. words, letters: how much room there is.
const gists = new Map();
const gistOf = (text, words = 4, letters = 26) => {
  const key = `${words} ${text}`;
  if (gists.has(key)) return gists.get(key);
  const bare = (word) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''), cap = (name) => name.charAt(0).toUpperCase() + name.slice(1);
  const plain = text.trim().replace(/https?:\/\/(?:www\.)?([^\s/]+)\S*/g, '$1').replace(NAME_LEAD, ''), line = plain.split(/[!?\n;(–—]|\.(?=\s|$)/).find((part) => part.trim()) || plain;
  const undated = line.replace(new RegExp(`[\\s,]*(?:(?<!\\p{L})(?:on|from|to|till|until|between|den|från|-|–)\\s+)*(?:\\d{1,2}\\s*(?:-|–|to|till)\\s*)?(?:${DATE_SAID})(?:\\s+20\\d\\d)?(?:\\s+${TIME_SAID})?(?!\\p{L})`, 'giu'), ' '), said = (undated.trim() ? undated : line).trim().split(/\s+/);
  while (said.length > 1 && NAME_SMALL.test(said[0])) said.shift();
  while (said.length > 1 && NAME_SMALL.test(bare(said.at(-1)))) said.pop();
  const whole = said.join(' ').replace(/[,.:]+$/, '');
  let name = whole;
  if (whole.length > Math.max(letters, 30) || said.length > words + 1) {
    let later = false;
    const units = []; /* a name of two words is one piece: Sean Kingston */
    said.forEach((raw, at) => {
      const word = bare(raw), small = !word || NAME_SMALL.test(word), empty = NAME_EMPTY.test(word), big = !small && !empty && (/\p{Lu}/u.test(word) && (at > 0 || CASED.has(word.toLowerCase())) || /^exodias?$/i.test(word));
      const last = units.at(-1);
      if (big && last?.big && last.to === at - 1 && !/[,:]$/.test(said[at - 1])) { last.word += ` ${word}`; last.to = at; } else units.push({ word, at, to: at, small, big, empty, score: small ? 0 : empty ? 0.2 : (/^exodias?$/i.test(word) ? 1.7 : big ? 4 : NAME_KIND.test(word) ? 5 : TOPIC_WORD.has(fold(word)) ? 2.6 : /^\d/.test(word) ? 1 : 2) * (later && !big ? 0.3 : 1) - at * 0.04 + (small || empty || units.some((one) => !one.small && !one.empty) ? 0 : 2) }); /* what it starts with is mostly what it is about */
      if (/,$/.test(raw)) later = true;
    });
    const home = fold(EARTH_PLACE.name), names = units.filter((one) => one.big);
    if (names.length > 1) for (const one of names) if (fold(one.word) === home) one.score = 0;
    let kept = new Set();
    /* small words come along between two that stand close: "Stronger by Kanye West" */
    const joins = (set) => !names.some((one) => !one.score) && joined(set, true).length <= letters, written = (set) => joined(set, joins(set));
    const joined = (set, whole) => { let out = '', was = -1; units.forEach((one, at) => { if (!set.has(one)) return; const between = units.slice(was + 1, at), join = whole && was >= 0 && between.length <= 2 && between.length && between.every((small) => small.small && small.word); out += `${out ? ' ' : ''}${join ? `${between.map((small) => small.word).join(' ')} ` : ''}${one.word}`; was = at; }); return out; };
    const beside = (one, set) => { const at = units.indexOf(one); for (const way of [-1, 1]) { let next = at + way; while (units[next]?.small || units[next]?.empty) next += way; if (set.has(units[next])) return true; } return false; };
    for (const one of [...units].filter((unit) => unit.score > 0.8).sort((first, second) => second.score - first.score)) {
      const next = new Set([...kept, one]), count = [...next].reduce((sum, unit) => sum + unit.word.split(' ').length, 0);
      if (count <= words && written(next).length <= letters && (!kept.size || one.score > 3.2 || (beside(one, kept) && (joins(next) || !joins(kept))))) kept = next;
    }
    name = written(kept) || whole.slice(0, letters).replace(/\s+\S*$/, '');
  }
  name = cap(name);
  if (gists.size > 600) gists.clear();
  gists.set(key, name);
  return name;
};
const shortName = (text) => gistOf(text);
// At most two a part, five on a phone and eight on the computer. Until you have opened some, the notes most others belong with.
const namedNotes = (sel = null) => {
  const used = usedNotes(), ties = new Map(), inPart = {};
  if (typeof sel === 'number' && sel !== 5) { /* a part picked: its most useful notes, named on their dots (Marcus, 23 Dec: "Pressure washer", not the whole note) */
    for (const pair of notePairs()) for (const id of pair) ties.set(id, (ties.get(id) || 0) + 1);
    const mine = brainNotes().filter((note) => !note.locked && !note.done && (!note.under || note.own) && partOf(note.place) === sel);
    return mine.map((note, index) => ({ note, score: (note.id === flown ? 9 : 0) + usedNow(used[note.id]) * 2 + Math.min(1.2, (ties.get(note.id) || 0) * 0.35) + (note.project ? 0.3 : 0) + 0.5 * 0.9 ** index }))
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
const partHere = () => (peek ? peek.part : view.brain?.sel ?? null); /* the part you are at: what the mouse rests on shows as if you had clicked it (Marcus, 28 Dec: "Hover and click should be the same") */
const namesOf = () => { if (view.brain && !view.brain.body && (names ? names.sel : undefined) !== partHere()) namesIn(); };
const namesIn = () => {
  namesOut();
  const sel = partHere(), list = body3d?.brainNames ? namedNotes(sel) : [];
  if (!list.length) return;
  const box = document.createElement('div');
  box.className = 'brainNames'; box.setAttribute('aria-hidden', 'true');
  for (const one of list) { one.tag = document.createElement('span'); one.tag.textContent = one.name; box.appendChild(one.tag); }
  document.body.appendChild(box);
  for (const one of list) one.wide = one.tag.offsetWidth;
  names = { box, list, sel, laid: false };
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
    const gap = one.id === flown ? 18 : NAME_GAP; /* the note that just landed has a ring: its name stands clear of it */
    for (const [dx, dy] of [[gap, -NAME_TALL / 2], [-gap - one.wide, -NAME_TALL / 2], [-one.wide / 2, -NAME_TALL - 6], [-one.wide / 2, 7]]) {
      const x = at.x + dx, y = at.y + dy, area = [x - 6, y - 3, x + one.wide + 6, y + NAME_TALL + 3];
      if (area[0] < 6 || area[2] > (desktopQuery.matches ? innerWidth - mindWide() : names.box.clientWidth || innerWidth) - 6 || taken.some((other) => area[0] < other[2] && area[2] > other[0] && area[1] < other[3] && area[3] > other[1])) continue;
      Object.assign(one, { dx, dy, out: false }); taken.push(area, [at.x - 8, at.y - 8, at.x + 8, at.y + 8]); return;
    }
  });
  names.laid = true;
};
const noteAt = () => (peek || view.brain)?.note || (peek ? null : frontId);
const namesPut = (spots) => { /* called with every picture that is drawn */
  if (!names || !view.brain) return;
  if (!spots || brief?.way /* the brief tells a decision: nothing else to read (Marcus, 28 Dec) */) { for (const one of names.list) if (one.shown !== '0') { one.shown = '0'; one.tag.style.opacity = '0'; body3d.brainRoom(one.id, null); } return; } /* on the way along a line (body3d.js): they come back where you arrive */
  if (!names.laid) namesLaid(spots);
  const { body } = view.brain, sel = partHere(), quiet = body || Boolean(brainLive), at0 = noteAt(); /* the note you are at has its ring, and its words stand in the list: its short name beside them said it twice (Marcus, 26 Dec) */
  names.list.forEach((one, index) => {
    const at = spots[index], crosses = (area) => area && at && at.x + one.dx < area[2] && at.x + one.dx + one.wide > area[0] && at.y + one.dy < area[3] && at.y + one.dy + NAME_TALL > area[1], under = crosses(partArea), on = !one.out && at && !quiet && !under && (one.id !== at0 || (one.id === flown && !flying)) && (sel === null || sel === one.part) ? 1 : 0, far = Boolean(on) && at.front < -0.05 /* a dot on the far side shines through too, its name a little softer */, shown = String(on);
    one.dot = at; if (one.far !== far) { one.far = far; one.tag.classList.toggle('far', far); }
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

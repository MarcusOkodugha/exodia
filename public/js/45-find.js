'use strict';
// Find anything from the box (Marcus, 28 Dec: "make it super easy to search for anything through the prompt box", "it should have brought it up
// as an alternative result, and you have the option to click for / search", "show it through the coolest way possible"). One search for all of
// it: notes, lifts, days, PRs, places, friends, pages, settings. Beta `notes`.
//
// While you write a note, what you already have on it stands over the box, and one row turns your words into a search. "/" does the same: first,
// last or in the middle, with or without "search", spelled wrong too. The words stay in the box and never become a note by it. In Mind the dots
// it finds light up and the head turns to the best one as you type. What you pick opens where it lives: a note at its dot, a place on the Earth,
// a day on the timeline, a lift at its chart. Nothing of this runs while the box holds training, so logging never waits for it.
//
// Found on this device, at once. Only when that finds nothing good is Cloudflare's AI asked which notes fit (/api/note-find), never a locked
// one; about training it is the search in the menu (/api/search), as before.

Object.assign(view, { findOn: false, findAt: 0 });

/* ---------- is it a search ---------- */
const FIND_WORDS = ['search', 'find', 'sök', 'hitta'];
const saysFind = (word) => { const low = word.toLowerCase(); return FIND_WORDS.includes(low) || low === 'sok' || (low.length > 3 && slips(low, 'search') <= 2) || (low.length > 3 && slips(low, 'find') === 1); };
const startsFind = (word) => FIND_WORDS.some((one) => one.startsWith(word.toLowerCase()));
// The words to look for, or null when it is no search. "/" alone lists the commands, as always, and every other command keeps its own meaning.
const findSaid = (text) => {
  const first = text.match(/^\s*\/(\s*)(\p{L}*)(?=\s|$)/u);
  if (first) {
    const [lead, gap, word] = first, rest = text.slice(lead.length).trim();
    if (gap) return `${word} ${rest}`.trim() || null;
    if (!word) return rest || null;
    if (slashes().some(([cmd]) => cmd !== '/search' && (cmd === `/${word.toLowerCase()}` || (!rest && cmd.startsWith(`/${word.toLowerCase()}`)))) || word.toLowerCase() === 'sun') return null;
    if (saysFind(word)) return rest;
    return !rest && startsFind(word) ? null : `${word} ${rest}`.trim();
  }
  const last = text.match(/^([\s\S]*\S)\s+\/\s?(\p{L}*)\s*$/u);
  if (last && (!last[2] || saysFind(last[2]) || startsFind(last[2]))) return last[1].trim();
  const middle = text.match(/^([\s\S]*\S)\s+\/(\p{L}+)\s+(\S[\s\S]*)$/u);
  return middle && saysFind(middle[2]) ? `${middle[1]} ${middle[3]}`.trim() : null;
};
const findAsked = (text = view.draft) => {
  if (!notesOn() || !text || ['admin', 'feedback'].includes(view.route) || view.listening) return null;
  return findSaid(text) ?? (view.findOn && text === view.draft && text.trim() ? text.trim() : null);
};

/* ---------- words that fit, also misspelled or said another way ---------- */
const SAME_THING = ['code coding coder program programming programmering kod koda developer', 'test exam quiz prov tenta', 'interview intervju', 'car bil auto', 'bike bicycle cykel', 'phone mobile iphone telefon mobil', 'flight fly plane flyg flyga', 'trip travel journey resa', 'job work jobb arbete', 'money pengar cash', 'house home hus hem', 'apartment flat lägenhet', 'food mat eat', 'gift present julklapp', 'film movie', 'song music låt musik', 'doctor läkare', 'shoes skor sneakers', 'clothes kläder outfit', 'idea idé ide', 'decision decide beslut choice', 'goal target mål', 'sleep slept sömn sov', 'pain hurt sore ont', 'party fest', 'birthday födelsedag bday', 'computer laptop dator mac', 'picture photo image bild foto', 'video clip', 'book bok', 'buy köp köpa purchase', 'fix repair laga', 'meeting möte', 'friend vän kompis', 'brain mind hjärna'];
const SAME_WORD = new Map(); SAME_THING.forEach((line, at) => line.split(' ').forEach((word) => SAME_WORD.set(word, at)));
const sameThing = (word) => SAME_WORD.get(word) ?? SAME_WORD.get(stem(word));
/* 0 to 1: how well one word you typed fits a list of words */
const wordFit = (word, list) => {
  let best = 0; const root = stem(word), kind = sameThing(word);
  for (const other of list) {
    if (other === word) return 1;
    let fit = 0;
    if (stem(other) === root) fit = 0.95;
    else if (word.length > 2 && other.startsWith(word)) fit = 0.9;
    else if (kind !== undefined && sameThing(other) === kind) fit = 0.8;
    else if (word.length > 3 && other.length > 3 && other[0] === word[0]) { const off = slips(word, other); if (off === 1) fit = 0.75; else if (off === 2 && word.length > 4 && other[1] === word[1]) fit = 0.6; }
    if (fit > best) best = fit;
  }
  return best;
};
const lookFor = (query) => { const all = wordsIn(query), words = all.filter((word) => !ASK_WORDS.has(word)); return [...new Set(words.length ? words : all)]; };
const noteListed = new WeakMap(); /* the words of a note, worked out once until it changes */
const listOf = (note) => { const text = [fullText(note), ...(note.files || []).map((file) => file.name.replace(/[._-]+/g, ' '))].join(' '); let kept = noteListed.get(note); if (kept?.text !== text) noteListed.set(note, kept = { text, list: [...new Set(wordsIn(text))] }); return kept.list; };
// The search there always was first (matchNotes), in its own order; then what only nearly fits. A rare word counts for more than a common one.
const findNotes = (query, among = seenNotes(), enough = 0.45) => {
  const sure = matchNotes(query, among), had = new Set(sure), words = lookFor(query);
  if (!words.length) return sure;
  const fits = among.map((note) => words.map((word) => wordFit(word, listOf(note)))), rare = words.map((word, at) => { const many = fits.filter((fit) => fit[at]).length; return many ? Math.log(1 + among.length / many) : 0.7; }), all = rare.reduce((one, two) => one + two, 0);
  const near = among.map((note, at) => ({ note, points: fits[at].reduce((sum, fit, word) => sum + fit * rare[word], 0) / all })).filter(({ note, points }) => points >= enough && !had.has(note));
  return [...sure, ...near.sort((one, two) => two.points - one.points || lastAt(two.note) - lastAt(one.note)).map(({ note }) => note)];
};

/* ---------- everything that is no note ---------- */
/* 0, or 6 to 10: a name that holds every word you typed */
const nameFit = (words, name, more = '') => {
  const own = wordsIn(name), list = [...own, ...wordsIn(more)]; let sum = 0;
  for (const word of words) { const fit = wordFit(word, list); if (!fit) return 0; sum += fit; }
  return 6 + 3 * sum / words.length + own.filter((word) => words.some((one) => wordFit(one, [word]) >= 0.75)).length / Math.max(1, own.length);
};
const pageGo = (route) => { if (location.hash === `#/${route}`) render(); else location.hash = `#/${route}`; };
/* a part of Settings: the page, at that heading */
const setGo = (title) => { pageGo('you'); setTimeout(() => [...document.querySelectorAll('.page .section')].find((one) => one.textContent.trim().startsWith(title))?.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'auto' : 'smooth' }), 120); };
const findPages = () => [
  ['Home', 'today log hem start', () => pageGo('')], ['Trends', 'charts graphs progress strength levels recovery', () => pageGo('trends')], ...(brainOn() ? [['Mind', 'brain notes anteckningar', () => mindGo(), true]] : []),
  ...(earthOn() ? [['Map', 'earth world globe places karta jorden', () => doorGo('earth'), true], ['Timeline', 'calendar days kalender tidslinje', () => timeVisit(view.time || todayIso()), true]] : []),
  ...(musicOn() ? [['Music', 'songs spotify sand musik', () => musicOpen()]] : []), ['Friends', 'vänner', () => pageGo('friends')], ['Notifications', 'missed bell notiser', () => pageGo('notifications')], ['Log', 'history all days logg', () => pageGo('log')],
  ['Add your data', 'import file upload csv export app', () => pageGo('import')], ['Help', 'how shortcuts tips hjälp', () => pageGo('help')], ['Feedback', 'bug idea', () => pageGo('feedback')], ['Settings', 'inställningar', () => pageGo('you')],
  ...[['Dark mode', 'night light look mörkt läge', 'Look'], ['Your body', 'weight height birth bodyweight vikt längd', 'Your body'], ['Share Exodia', 'invite link bjud in', 'Share Exodia'], ["What's new", 'versions updates changes', "What's new"], ['Backup', 'export download save copy', 'Backup'], ['Sync', 'private link device', view.isAdmin ? 'Your private link' : 'Sync']].map(([name, more, title]) => [name, more, () => setGo(title), false, 'Settings']),
  ...(brainOn() ? BRAIN_PARTS.map((part, at) => [part.name, part.latin, () => mindGo({ sel: at, note: null }), true, 'Mind']) : [])
];
/* stays: it opens where you are, or finds its own way through the dark; the rest first leaves Mind or the map */
const dayFound = (date, line, points) => ({ kind: 'day', id: date, name: dayLabel(date), line, points, stays: true, open: () => dayOpen(date) });
const dayOpen = (date) => { if (doorsOn()) growHere(() => timeVisit(date)); if (time) return; findAway(() => { homeDay(date); if (view.route === 'home') render(); else location.hash = '#/'; }); };
const placeOpen = (id, iso) => { if (earth) { const pick = earthFind(id); if (pick) earthPick(pick); return; } earthOpen(iso, 0, id); };
const placesFound = (words) => {
  if (!earthOn()) return [];
  const { list, about } = allTrips(), trips = [...list, ...(about || [])].filter((trip) => trip.from).map((trip) => ({ id: trip.id, name: tripName(trip), iso: trip.from, when: earthWhen(trip.from, trip.to) }));
  return [...trips, ...earthExact().map(({ spot, iso }) => ({ id: `at-${spot.lat},${spot.lon}`, name: spotSays(spot), more: spot.address ? spot.name : '', iso, when: earthWhen(iso, iso) }))]
    .map((one) => ({ kind: 'place', id: one.id, name: one.name, line: `Map · ${one.when}`, points: nameFit(words, one.name, one.more), stays: true, open: () => placeOpen(one.id, one.iso) }));
};
// All that fits, best first. asked: you are searching; else only what clearly is what you wrote, beside the notes.
let foundLast = { key: '', list: [] };
const findAll = (query, asked) => {
  const key = `${query}|${asked}|${notesStamp}|${view.unlocked}|${state.sessions.length}|${todayIso()}|${friendsList().length}|${aiFound.at}`;
  if (foundLast.key === key) return foundLast.list;
  const words = lookFor(query), all = wordsIn(query), found = [], names = [], plain = fold(query).replace(/\?$/, '').trim();
  if (all.length) {
    const sure = new Set(matchNotes(query));
    findNotes(query, seenNotes(), asked ? 0.45 : 0.6).slice(0, asked ? 8 : 3).forEach((note, at) => found.push({ kind: 'note', id: note.id, note, points: (sure.has(note) ? (fold(fullText(note)).includes(plain) ? 9.2 : 7.6) : 6.4) - at * 0.01 }));
    if (asked || all.length < 4) {
      const use = liftUse(), said = new Set(searchLifts(query.toLowerCase()));
      for (const [name, days] of use) names.push({ kind: 'lift', id: name, name, line: `Trends · ${days} ${days === 1 ? 'day' : 'days'}`, points: said.has(name) ? 9.5 : nameFit(words, name, (libraryEntry(name)?.aliases || []).join(' ')), open: () => liftOpen(name) });
      for (const one of friendsList()) names.push({ kind: 'friend', id: one.handle, name: one.name, line: 'Friend', points: nameFit(words, one.name), open: () => pageGo(`friend/${one.handle}`) });
      for (const [name, more, open, stays = false, under = ''] of findPages()) names.push({ kind: 'page', id: name, name, line: under || 'Page', points: nameFit(all, name, more), stays, open });
      names.push(...placesFound(words));
      found.push(...names.filter(({ points }) => points >= (asked ? 6.5 : 8.7)).sort((one, two) => two.points - one.points).slice(0, asked ? 6 : 2));
    }
    if (asked) {
      const days = [], answer = searchAnswer(query), named = answer ? null : guessDate(query, null), day = named && sessionFor(named);
      if (answer) days.push(...answer.rows.slice(0, 3).map(({ date, line }, at) => dayFound(date, line, 9.8 - at * 0.01)));
      if (named) days.push(dayFound(named, day ? dayName(day) : 'Timeline', 9.7));
      days.push(...(answer ? [] : searchLocal(query)).slice(0, 4).map(({ date, line }, at) => dayFound(date, line, 7 - at * 0.01)));
      if (aiFound.query === query) { days.push(...aiFound.days.map(({ date, why }) => dayFound(date, why, 5.5))); found.push(...aiFound.notes.map((id) => seenNotes().find((note) => note.id === id)).filter(Boolean).map((note) => ({ kind: 'note', id: note.id, note, points: 6 }))); }
      found.push(...days.filter(({ id }) => sessionFor(id) || id === named));
    }
  }
  const once = new Set(), list = found.sort((one, two) => two.points - one.points).filter(({ kind, id }) => !once.has(`${kind}|${id}`) && once.add(`${kind}|${id}`)).slice(0, 8);
  foundLast = { key, list };
  return list;
};
/* while you write: a question whole, of a longer note its last few words that say something */
const findBy = () => { const asks = destination() === 'find', { text } = stripped(view.draft); return [asks ? text : wordsIn(text).filter((word) => !ASK_WORDS.has(word)).slice(-4).join(' '), asks]; };
const foundNow = () => { const query = findAsked(); return query !== null ? findAll(query, true) : destination() ? findAll(...findBy()) : []; };

/* the "/" and its word in clay, as every command */
const findMirror = () => {
  const at = findAsked() !== null && !view.findOn && /(?:^|\s)\/(\p{L}*)(?=\s|$)/u.exec(view.draft);
  if (!at) return '';
  const from = view.draft.indexOf('/', at.index), to = from + 1 + (saysFind(at[1]) ? at[1].length : 0);
  return `${esc(view.draft.slice(0, from))}<span class="slashCmd">${esc(view.draft.slice(from, to))}</span>${esc(view.draft.slice(to))}\u200b`;
};

/* ---------- how it looks: the same rows in the panel, and over the box in Mind and on the map ---------- */
const FIND_ICONS = { lift: () => ICONS.trends, day: () => TIME_ICON, place: () => EARTH_ICON, friend: () => ICONS.you, page: ({ line }) => (line === 'Settings' ? ICONS.settings : line === 'Mind' ? NERVES_ICON : ICONS.menu) };
const foundRow = (one, at, words) => {
  const line = one.note && !words.some((word) => wordFit(word, wordsIn(one.note.text)) > 0.5) && one.note.lines?.find((part) => words.some((word) => wordFit(word, wordsIn(part.text)) > 0.5));
  return `<div class="findRow${findAsked() !== null && at === view.findAt ? ' on' : ''}" data-found="${at}">${one.note ? noteMini(one.note, words, line ? line.text : '') : `<button class="searchRow" data-action="find-go"><span class="searchTop"><span class="noteMiniText">${lit(one.name, words)}</span></span><span class="searchLine"><i class="findIcon">${FIND_ICONS[one.kind](one)}</i>${esc(one.line)}</span></button>`}</div>`;
};
/* one row that is always there while you write a note: your words, looked for */
const findOffer = () => { const text = stripped(view.draft).text; return destination() === 'note' && !view.noteAdd && !view.meeting && text.length > 2 && !/\n/.test(text) ? `<button class="findOffer" data-action="find-on">${ICONS.search}<span>Search for “${esc(text.length > 32 ? `${text.slice(0, 32)}…` : text)}”</span><kbd>/</kbd></button>` : ''; };
const foundRows = (most = 8) => { const list = foundNow(), text = findAsked() ?? stripped(view.draft).text, words = wordsIn(text).filter((word) => word.length > 1 && !ASK_WORDS.has(word)); return list.slice(0, most).map((one, at) => foundRow(one, at, words)).join(''); };
const findSays = () => { const query = findAsked(); return foundNow().length ? 'Found' : !query ? 'Search for anything' : aiFound.busy && aiFound.query === query ? 'Exodia is looking…' : 'Nothing found yet'; };
const findKeep = () => { const text = findAsked() ?? ''; return text ? `<button class="noteKeep" data-action="find-keep">Save “${esc(text.slice(0, 40))}” as a note</button>` : ''; };
const findPanel = () => `<div class="notePanel findList"><p class="section">${findSays()}</p>${foundRows()}${findKeep()}</div>`;
// In Mind and on the map there is no panel: the few best stand over the box, in the same rows.
const findOver = () => {
  if (!(view.brain || earth) || view.placeOpen || !destination()) return '';
  const asked = findAsked() !== null, text = stripped(view.draft).text; if (!asked && (text.length < 3 || view.noteAdd || view.meeting)) return '';
  const rows = foundRows(innerHeight < 700 || !desktopQuery.matches ? (asked ? 4 : 2) : asked ? 5 : 3);
  return rows || asked || findOffer() ? `<div class="findOver findList">${rows || (asked ? `<p class="section">${findSays()}</p>` : '')}${findOffer()}${findKeep()}</div>` : '';
};
const findPaint = () => { syncDock(); paintSlash(); const box = document.querySelector('.sheet .sheetBody'), html = findAsked() !== null && box?.querySelector('.findList') && findPanel(); if (html) box.innerHTML = html; };

/* ---------- the brain shows it as you type ---------- */
let findShown = null; /* the note the head is turned to */
const findTurn = () => {
  const one = findAsked() !== null && foundNow()[view.findAt], note = one && one.note, id = note ? note.id : null;
  if (!view.brain || view.brain.body || inside || id === findShown) return;
  findShown = id; peekShow(note ? { part: partOf(note.place), note: id } : null, null);
};
const findLive = () => {
  if (!view.brain || view.brain.body) return;
  const query = findAsked(), { find } = view.brain;
  if (query === null) { findShown = null; if (find?.live) { const { was } = find; brainGo(was); } return; }
  if (find?.query !== query || !find.live) { const was = find?.live ? find.was : view.brain; findShown = null; brainGo({ sel: null, note: null, find: { query, tag: '', live: true, was } }); }
  findTurn();
};

/* ---------- the AI, only when this device finds nothing good ---------- */
let aiFound = { at: 0, query: '', notes: [], days: [], busy: false }, aiSoon = 0;
const AI_WAIT = 700, GOOD_FIND = 7;
const findAi = async (query) => {
  const run = aiFound = { at: aiFound.at + 1, query, notes: [], days: [], busy: true }, headers = { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, open = notes.filter((note) => !note.locked).slice(0, 300);
  findPaint();
  const ask = (path, body) => timedFetch(path, { method: 'POST', headers, body: JSON.stringify(body) }, 12000).then((response) => (response.ok ? response.json() : {})).catch(() => ({}));
  const training = trainingWord(query) || searchLifts(query.toLowerCase()).length > 0;
  const [fits, days] = await Promise.all([open.length ? ask('/api/note-find', { query, notes: open.map((note) => fullText(note).replace(/https?:\/\/\S+/g, ' ').replace(/\s+/g, ' ').slice(0, 140)) }) : {}, training ? ask('/api/search', { query, index: searchIndex(), today: todayIso() }) : {}]);
  if (aiFound !== run) return;
  aiFound = { at: run.at + 1, query, busy: false, notes: (Array.isArray(fits.found) ? fits.found : []).map((at) => open[at]?.id).filter(Boolean), days: (Array.isArray(days.results) ? days.results : []).filter((one) => one?.date && sessionFor(one.date)) };
  if (findAsked() === query) { findPaint(); findLive(); }
};
const findAiSoon = () => {
  clearTimeout(aiSoon); const query = findAsked();
  if (!query || query.length < 3 || aiFound.query === query || !navigator.onLine || (findAll(query, true)[0]?.points || 0) >= GOOD_FIND) return;
  aiSoon = setTimeout(() => { if (findAsked() === query) findAi(query); }, AI_WAIT);
};

/* ---------- picking ---------- */
const findAway = (go) => { if (earth || view.brain) throughDark('out', () => { if (earth) earthGone(); if (view.brain) brainLeave(); go(); }); else go(); };
const liftOpen = (name) => { const tap = document.createElement('button'); Object.assign(tap.dataset, { action: 'open-trend', name, chart: '1' }); document.getElementById('app').append(tap); tap.click(); tap.remove(); };
const draftSet = (text) => { view.draft = text; const box = document.getElementById('draft'); if (box) { box.value = text; fitDraft(box); if (document.activeElement === box) box.setSelectionRange(text.length, text.length); } keepDraft(); };
// Few words were only there to find it; a longer text you were writing waits in the box.
const findOpen = (one) => {
  if (!one || veilBusy) return;
  const query = findAsked(), text = stripped(view.draft).text;
  if (one.note) { view.lastFind = { query: query ?? text, key: findKey(query ?? text), at: Date.now() }; foundFor(one.note, one.note.id); }
  const kept = query === null && wordsIn(text).length > 4 ? view.draft : '';
  if (!kept) { draftSet(''); view.noteForce = null; view.noteLock = false; placeForget(); }
  view.findOn = false; view.findAt = 0; findShown = null; clearTimeout(liveTimer); if (view.brain) { beadsNow(); if (view.brain.find?.live) view.brain = view.brain.find.was; }
  document.activeElement?.blur?.();
  if (view.composer) { closeComposer(); view.composer = false; if (kept) view.draft = kept; render(); } else { syncDock(); paintSlash(); }
  if (one.note) mindNote(one.note); else if (one.stays) one.open(); else findAway(one.open);
};
const findOff = (force = null) => { const text = findAsked(); view.findOn = false; view.findAt = 0; if (text !== null) draftSet(text); view.noteForce = force; findPaint(); findLive(); };
/* Enter, or the arrow: the marked row. True when the box held a search. */
const findSend = () => { if (findAsked() === null) return false; findOpen(foundNow()[view.findAt]); return true; };
const findStep = (by) => { const { length } = foundNow(); if (!length) return; view.findAt = (view.findAt + by + length) % length; for (const row of document.querySelectorAll('.findRow')) row.classList.toggle('on', Number(row.dataset.found) === view.findAt); document.querySelector('.findRow.on')?.scrollIntoView({ block: 'nearest' }); findTurn(); };
document.addEventListener('click', (event) => {
  const row = event.target.closest?.('.findRow'), act = event.target.closest?.('[data-action]')?.dataset.action;
  if (row && ['note-go', 'find-go'].includes(act)) { event.preventDefault(); event.stopImmediatePropagation(); findOpen(foundNow()[Number(row.dataset.found)]); }
  else if (act === 'find-on') { event.preventDefault(); event.stopImmediatePropagation(); view.findOn = true; view.findAt = 0; findPaint(); findLive(); findAiSoon(); }
  else if (act === 'find-keep') { event.preventDefault(); event.stopImmediatePropagation(); findOff('note'); if (!takeNote()) sendNotes(); }
}, true);
/* the box keeps its cursor and the keyboard stays up */
document.addEventListener('mousedown', (event) => { if (event.target.closest?.('.findList button')) event.preventDefault(); }, true);
document.addEventListener('input', (event) => { if (event.target.id !== 'draft' || !notesOn()) return; view.findAt = 0; if (!event.target.value.trim()) view.findOn = false; }, true);
document.addEventListener('input', (event) => { if (event.target.id === 'draft' && notesOn()) setTimeout(findAiSoon, 0); }); /* after the box itself has read the key */
document.addEventListener('keydown', (event) => {
  if (event.target.id !== 'draft' || event.isComposing || findAsked() === null) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') findStep(event.key === 'ArrowDown' ? 1 : -1);
  else if (event.key === 'Escape') findOff();
  else return;
  event.preventDefault(); event.stopImmediatePropagation();
}, true);
// The mouse shows what a click shows: in Mind the head turns to the note, on Home it stands at the right, on the map you go to the place.
restOn({
  on: '.findRow', stays: '.asidePeek', key: (row) => foundNow()[Number(row.dataset.found)] && `${row.dataset.found}|${foundNow()[Number(row.dataset.found)].id}`, can: () => !veilBusy,
  show: (key) => {
    const one = key && foundNow()[Number(key.split('|')[0])], id = one && one.note ? one.id : null;
    if (view.brain && !view.brain.body) { if (id) peekShow({ part: partOf(one.note.place), note: id }, null); else { peekShow(null); findShown = null; findTurn(); } }
    else if (earth) { const pick = one && one.kind === 'place' && earthFind(one.id); if (pick) { earthRoam(); earth.intro = null; earthFly(pickCam(pick)); } }
    else { asideRest('note', id); cardShow(id ? partOf(one.note.place) : null); }
  }
});

'use strict';
// A name your notes share is a project by itself, and they hang under it (Marcus, 28 Dec: "exodia should automatically, and you can edit
// manually, obviously, be the main, and all sub notes with exodia link to it, and one sub for songs and then all songs"). In Projects: the
// project, then the kinds of notes in it that there are more of (Songs), then the rest. Beta `notes`.
//
// Read out of the words, never stored, so an old note and a new one find their place the same way on every device. Only what he does himself
// is kept, on the note: hang ('exodia/songs' where he put it, '' by itself) and calls (a name he gave a group). That is never changed back.
// His own words stay his: a row under Songs shows the song only while the note is closed.
const PROJECT_LEADS = 3; /* so many notes that start with the same name are a project; Exodia is one from the second note */
const KIND_SONG = 'songs', KIND_ELSE = '~';
const NOT_A_NAME = /^(?:connect|show|research|test|design|develop|training|exercise|make|build|write|read|learn|please|today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/i;
const SONG_LEAD = /^(?:songs?|låt(?:ar|arna|en)?|track|music)\s*[:,–-]?\s+(.+)$/isu, SONG_BY = /^(\p{Lu}.{0,38}?)\s+(?:by|av|med)\s+(\p{Lu}[\p{L}\d'’.&-]*(?:\s+(?:&\s+|and\s+)?\p{Lu}[\p{L}\d'’.&-]*){0,3})/u;
const SONG_NOT = /^(?:that|should|shall|to|for|in|on|and|or|with|can|could|when|from|which|is|are|must|need|needs|ideas?|page|list|player|will|som|ska|för|och|att)(?!\p{L})/iu;
const afterName = (text, name) => { const low = text.trimStart(), at = low.toLowerCase().startsWith(name) && !/^\p{L}/u.test(low.slice(name.length)) ? low.slice(name.length) : null; return at === null ? null : at.replace(/^\s*[:,–-]?\s*/, ''); };
// The song a note is about, as its row says it, or ''. name: the project's, which it may start with.
const songOf = (text, name = '') => {
  const line = text.trim().split('\n')[0], own = (name && afterName(line, name)) ?? line, lead = SONG_LEAD.exec(own)?.[1].trim();
  if (lead && !SONG_NOT.test(lead) && (/^[\p{Lu}\d"“'(]/u.test(lead) || lead.split(/\s+/).length < 7)) { const by = SONG_BY.exec(lead); return by && lead.length > 48 ? by[0] : lead.charAt(0).toUpperCase() + lead.slice(1); }
  const by = SONG_BY.exec(own);
  return by && by[1].split(/\s+/).length < 7 && !/(?:ed|made|written)$/i.test(by[1]) && /(?<!\p{L})(?:songs?|music|musik|låt(?:en)?|listen|lyssna|spotify|sand|track|album|alarm)(?!\p{L})/iu.test(line) ? by[0] : '';
};
const GROUPS_KEY = 'exodia.projects.open';
const groupsShut = () => { try { return JSON.parse(kept(GROUPS_KEY) || '{}'); } catch { return {}; } };
const groupOpen = (key) => groupsShut()[key] ?? !key.endsWith(KIND_ELSE);
const kindName = (word) => word.charAt(0).toUpperCase() + word.slice(1);
let treeWere = { key: '', groups: new Map(), of: new Map(), songs: new Map() };
// Every group there is and where each note of Projects stands: of: note id > group key.
const projTree = () => {
  const key = `${notesStamp}|${view.unlocked}|${brainNotes().length}|${doneHere.size}`;
  if (treeWere.key === key) return treeWere;
  const mine = notesOn() ? brainNotes().filter((note) => note.place === 'work' && listed(note)) : [], groups = new Map(), of = new Map(), songs = new Map(), names = new Map([['exodia', 'Exodia']]), leads = new Map();
  for (const note of mine) { const lead = /^[\p{L}][\p{L}\d]{3,}/u.exec(note.text.trim())?.[0], low = lead?.toLowerCase(); if (low && !COMMON.has(low) && !SAYS_LITTLE.has(low) && !SAYS_LITTLE.has(stem(low)) && !NOT_A_NAME.test(low) && !NAME_LEAD.test(`${low} x`)) leads.set(low, [...(leads.get(low) || []), lead]); }
  for (const [low, all] of leads) if (all.length >= PROJECT_LEADS && !names.has(low)) names.set(low, kindName(all[0]));
  const about = (note, low) => (low === 'exodia' ? saysExodia(note) : new RegExp(`(?<!\\p{L})${low}(?!\\p{L})`, 'iu').test(fullText(note))), inside = new Map();
  for (const note of mine) {
    if (typeof note.hang === 'string') { if (note.hang) inside.set(note, note.hang.split('/')[0]); continue; }
    const all = [...names.keys()].filter((low) => about(note, low)), first = all.find((low) => afterName(note.text, low) !== null) || (all.includes('exodia') ? 'exodia' : all[0]);
    if (first) inside.set(note, first);
  }
  for (const low of new Set(inside.values())) {
    const its = mine.filter((note) => inside.get(note) === low); if (its.length < 2 && !its.some((note) => note.hang)) continue;
    const kinds = new Map(), kindOf = (note) => {
      if (songs.has(note.id)) return KIND_SONG;
      const word = /^[\p{L}]{3,}/u.exec(afterName(note.text, low) || '')?.[0].toLowerCase(); /* "Kitchen lamps over the table" is one of the lamps */
      return word && (NAME_KIND.test(word) || (word.length > 3 && !COMMON.has(word) && !SAYS_LITTLE.has(word) && !SAYS_LITTLE.has(stem(word)) && !NOT_A_NAME.test(word) && !NAME_LEAD.test(`${word} x`))) && !/^(?:songs?|låt)$/.test(word) ? stem(word) : '';
    };
    for (const note of its) { const song = songOf(note.text, low); if (song) songs.set(note.id, song); }
    for (const note of its) { if (typeof note.hang === 'string') continue; const kind = kindOf(note); if (kind) kinds.set(kind, [...(kinds.get(kind) || []), note]); }
    groups.set(low, { key: low, name: names.get(low) || kindName(low), deep: 0 });
    for (const note of its) {
      const kind = typeof note.hang === 'string' ? note.hang.split('/')[1] || '' : kindOf(note), put = kind && (note.hang || kinds.get(kind)?.length > 1 || its.some((one) => one.hang === `${low}/${kind}`)) ? `${low}/${kind}` : low;
      if (put !== low && !groups.has(put)) { const word = kind === KIND_SONG ? 'songs' : /^[\p{L}]{3,}/u.exec(afterName(kinds.get(kind)?.[0]?.text || '', low) || '')?.[0] || kind; groups.set(put, { key: put, name: kindName(word), deep: 1 }); }
      of.set(note.id, put);
    }
  }
  /* what he called them himself, the latest one */
  const said = new Map(); for (const note of mine) for (const [group, [name, at]] of Object.entries(note.calls || {})) if (groups.has(group) && !(said.get(group) > at)) { said.set(group, at); groups.get(group).name = name; }
  treeWere = { key, groups, of, songs }; return treeWere;
};
// Notes about it that live in another part of the mind: they stay there, and a row leads to each.
const projElse = (low) => (low === 'exodia' ? brainNotes().filter((note) => note.place !== 'work' && listed(note) && saysExodia(note) && partOf(note.place) >= 0) : brainNotes().filter((note) => note.place !== 'work' && listed(note) && new RegExp(`(?<!\\p{L})${low}(?!\\p{L})`, 'iu').test(fullText(note))));
// The whole list of Projects from top to bottom, each row with how deep it hangs and which lines pass it. all: closed ones too.
const projRows = (all = false) => {
  const { groups, of } = projTree(), list = byDay(brainNotes().filter((note) => note.place === 'work' && (note.id === view.brain?.note || listed(note)))), rows = [], here = view.brain?.note;
  const notesOf = (key, deep, open) => { for (const note of list) if (of.get(note.id) === key && (open || note.id === here)) rows.push({ note, deep }); };
  for (const [key, group] of groups) {
    if (group.deep) continue;
    const subs = [...groups.values()].filter((one) => one.key.startsWith(`${key}/`)), open = all || groupOpen(key), other = projElse(key), many = (its) => list.filter(its).length;
    rows.push({ head: group, deep: 0, open, count: many((note) => of.get(note.id)?.split('/')[0] === key) });
    for (const sub of subs) {
      const shown = all || groupOpen(sub.key), its = many((note) => of.get(note.id) === sub.key);
      if (open || of.get(here) === sub.key) { rows.push({ head: sub, deep: 1, open: shown, count: its }); notesOf(sub.key, 2, open && shown); }
    }
    notesOf(key, 1, open);
    if (open && other.length && !all) { const more = { key: `${key}/${KIND_ELSE}`, name: 'In other parts' }, shown = groupOpen(more.key); rows.push({ head: more, deep: 1, open: shown, count: other.length }); if (shown) for (const link of byDay(other)) rows.push({ link, deep: 2 }); }
  }
  for (const note of list) if (!of.has(note.id)) rows.push({ note, deep: 0 });
  rows.forEach((row, at) => { row.rails = []; for (let level = 1; level <= row.deep; level += 1) { const next = rows.slice(at + 1).find((one) => one.deep <= level); if (next?.deep === level) row.rails.push(level); } });
  return rows;
};
const projNotes = (all = false) => projRows(all).filter((row) => row.note).map((row) => row.note);
const hangLines = (row) => `${row.rails.map((level) => `<i class="treeRail" style="--at:${level}"></i>`).join('')}${row.deep ? `<i class="treeBend" style="--at:${row.deep}"></i>` : ''}`;
let hangs = null; /* the row being drawn, for noteLine and noteTap */
const hangHere = (note) => (hangs?.note === note ? hangs : null);
const songHere = (note) => { const { of, songs } = projTree(); return hangHere(note)?.deep === 2 && of.get(note.id).endsWith(`/${KIND_SONG}`) ? songs.get(note.id) || '' : ''; };
const sameProject = (one, two) => { const { of } = projTree(), at = of.get(one.id)?.split('/')[0]; return Boolean(at) && of.get(two.id)?.split('/')[0] === at; };
let naming = null; /* the group whose name you are writing */
const headRow = ({ head, open, count }, row) => (naming === head.key
  ? `<div class="hang projHead naming" style="--deep:${row.deep}" data-row="${head.key}">${hangLines(row)}<input class="projField" value="${esc(head.name)}" maxlength="40" aria-label="Name" enterkeyhint="done" autocomplete="off"></div>`
  : `<div class="hang projHead" style="--deep:${row.deep}" data-row="${head.key}">${hangLines(row)}<button class="projOpen" data-proj="${head.key}" aria-expanded="${open}"><b>${esc(head.name)}</b><span class="num">${count}</span>${ICONS.chevRight}</button>${open && !head.key.endsWith(KIND_ELSE) ? `<button class="projName" data-proj-name="${head.key}">Rename</button>` : ''}</div>`);
const linkRow = ({ link }, row) => `<div class="hang bnLinkRow${link.done ? ' done' : ''}" style="--deep:${row.deep}" data-row="${link.id}">${hangLines(row)}${noteTick(link, 'data-note-done')}<button class="bnLink" data-note-link="${link.id}" style="--place:var(${placeOf(link.place).colour})"><i></i><span>${esc(shortName(link.text))}</span><em>${BRAIN_PARTS[partOf(link.place)].name}</em>${ICONS.chevRight}</button></div>`;
// Draws a piece of the list of Projects: the notes given, with the heads that stand over each. before: the note above it.
const projDraw = (list, draw, before = null) => {
  const rows = projRows(), start = before ? rows.findIndex((row) => row.note === before) : -1; let at = before && start < 0 ? rows.length : start + 1, out = '';
  const until = (end) => { for (; at < end; at += 1) { const row = rows[at]; if (row.head) out += headRow(row, row); else if (row.link) out += linkRow(row, row); } };
  for (const note of list) {
    const spot = rows.findIndex((row, index) => index >= at && row.note === note);
    if (spot < 0) { until(rows.length); out += draw(note); continue; } /* what is done stands last */
    until(spot); hangs = rows[spot]; out += draw(note); hangs = null; at = spot + 1;
  }
  if (!rows.slice(at).some((row) => row.note)) until(rows.length);
  return out;
};

/* ---------- opening, closing, by hand ---------- */
// The rows glide to where they go, new ones fade in.
const projMove = (change) => {
  const all = () => [...document.querySelectorAll('.b3dList :is([data-row], .bnNote, .muscleRow, .inNoteRow)')], name = (row) => row.dataset.row || row.dataset.line || row.dataset.brainPart || row.dataset.mind || row.querySelector('[data-brain-note]')?.dataset.brainNote, were = new Map(all().map((row) => [name(row), row.getBoundingClientRect().top]));
  change(); brainShow(); syncBrainList(); peekDraw();
  if (reducedMotion.matches) return;
  for (const row of all()) { const was = were.get(name(row)), now = row.getBoundingClientRect().top; if (was === undefined) row.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' }); else if (Math.abs(was - now) > 1 && now < innerHeight + 400) row.animate([{ transform: `translateY(${was - now}px)` }, { transform: 'none' }], { duration: 240, easing: GLIDE }); }
};
const peekDraw = () => { const part = partOf('work'), block = document.querySelector(`.peekWhy[data-block="${part}"]`); if (block && peeked.has(part)) { const top = block.querySelector('.peekList')?.scrollTop || 0; block.outerHTML = peekBlock(part, true); const list = document.querySelector(`.peekWhy[data-block="${part}"] .peekList`); if (list) { list.scrollTop = top; peekEdge(list); } } };
const projNamed = (key, name) => {
  const to = name.trim().replace(/\s+/g, ' '), { groups, of } = projTree(), its = notes.filter((note) => { const at = of.get(note.id); return at === key || at?.startsWith(`${key}/`); });
  if (!to || !groups.has(key) || groups.get(key).name === to || !its.length) return;
  for (const note of its) note.calls = { ...note.calls, [key]: [to, Date.now()] }; /* on each of them, so it stays when one is deleted */
  saveNotes();
};
const projHang = (note, to) => { note.hang = to; saveNotes(); };
// Under Move, for a note in Projects: every group there is, and by itself.
const hangChips = (note) => {
  const { groups, of } = projTree(); if (note.place !== 'work' || !groups.size) return '';
  const at = of.get(note.id) || '', chip = (to, name) => `<button class="chip" data-note-hang="${note.id}" data-to="${to}" aria-pressed="${at === to}"><span class="chipFace">${esc(name)}</span></button>`;
  return `<div class="notePlaces hangPlaces" role="group" aria-label="Under">${[...groups.values()].sort((one, two) => (one.key < two.key ? -1 : 1)).map((one) => chip(one.key, one.deep ? `${groups.get(one.key.split('/')[0]).name}, ${one.name}` : one.name)).join('')}${chip('', 'By itself')}</div>`;
};
/* a tap in the list, before anything else there reads it (21-brain.js) */
const projTap = ({ target }) => {
  const open = target.closest?.('[data-proj]'), name = target.closest?.('[data-proj-name]'), hang = target.closest?.('[data-note-hang]');
  if (target.closest?.('.projField')) return true;
  if (!open && !name && !hang) return false;
  const { element } = writing || {}; if (element) { leaveNote(); element.blur(); }
  if (hang) { const note = notes.find((one) => one.id === hang.dataset.noteHang); if (note) projMove(() => { projHang(note, hang.dataset.to); beadsNow(); }); }
  else if (name) { naming = name.dataset.projName; const peeking = target.closest('.peekList'); if (peeking) peekDraw(); else syncBrainList(); const box = document.querySelector('.projField'); box?.focus({ preventScroll: true }); box?.select(); }
  else { const { proj } = open.dataset; projMove(() => { const now = groupOpen(proj), here = view.brain?.note, at = here && projTree().of.get(here); keep(GROUPS_KEY, JSON.stringify({ ...groupsShut(), [proj]: !now })); if (now && at && (at === proj || at.startsWith(`${proj}/`))) view.brain = { ...view.brain, note: null }; }); }
  return true;
};
const nameEnd = (box, keepIt) => { if (!naming) return; const key = naming; naming = null; if (keepIt) projNamed(key, box.value); box.blur(); setTimeout(() => { syncBrainList(); peekDraw(); }, 0); };
document.addEventListener('keydown', (event) => { if (!event.target.closest?.('.projField') || !['Enter', 'Escape'].includes(event.key)) return; event.preventDefault(); event.stopImmediatePropagation(); nameEnd(event.target, event.key === 'Enter'); }, true);
document.addEventListener('focusout', (event) => { if (event.target.matches?.('.projField')) nameEnd(event.target, true); });

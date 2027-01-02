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
// A song wherever it lives and whatever it starts with (Marcus, 28 Dec: "why songs not linked"): its name, '' when it is one without a name to
// read (a link, a list of songs), null when it is no song. Without the project's name in front only the word song itself, a colon or "by" counts:
// "Track my sleep" is no song.
const SONG_PLAY = /^(?:play|spela|add|listen to|lyssna på)\s+(.+)$/iu, SONG_LINK = /(?:open\.spotify\.com\/(?:intl-\w+\/)?track|spotify\.link|music\.apple\.com)\//i, SONG_COLON = /(?<!\p{L})(?:songs?|låt(?:en|ar)?)\s*:\s*(\S.*)$/iu, SONG_LIST = /^(?:songs|låtar(?:na)?|playlist|spellista)\s*:?$/iu, SONG_FOR = /^(songs?|låt(?:ar|arna|en)?|music|musik)\s+(?:for|in|to|till|för|i)\s+exodia\s*[:,–-]?\s+(?=\S)/iu;
const songIn = (note) => {
  const line = note.text.trim().split('\n')[0].replace(SONG_FOR, '$1: '), named = afterName(line, 'exodia'), own = named ?? line;
  if (SONG_LIST.test(own)) return note.lines?.length || note.text.trim().includes('\n') ? '' : null;
  const play = SONG_PLAY.exec(own)?.[1], by = play && SONG_BY.exec(play); if (by && !NOT_A_NAME.test(by[2]) && (named !== null || saysExodia(note) || !/^add/i.test(own))) return by[0];
  const song = named === null && /^(?:track|music)\s+[^:]*$/iu.test(own) && !SONG_BY.test(own) ? '' : songOf(line, 'exodia'); if (song) return song;
  const said = SONG_COLON.exec(own)?.[1].trim(); if (said) return kindName(said);
  return SONG_LINK.test(fullText(note)) ? '' : null;
};
// A note that says itself where it goes (Marcus, 2 Jan: "this should have went to songs"): a project and a group in it, in front or last, with
// small words between, one or many, English or Swedish: "Halo in Exodia songs", "Put Halo in the songs for Exodia", "Halo, Exodia låtar". Gives
// { low, kind, rest }, rest without the words of the place, or null. What only talks about them is no place: "Too much bass in Exodia songs".
const PLACE_SONG = 'songs?|låt(?:ar(?:na)?|en)?|music|musik(?:en)?|tracks?', PLACE_TO = '(?:in|into|under|among|for|to|i|till|på|för|bland)', PLACE_MY = '(?:the|my|our|mina|min|de)';
const PLACE_PUT = /^(?:(?:please|can you|could you|snälla|kan du)\s+)?(?:put|add|save|move|file|place|lägg(?:\s+(?:till|in))?|spara|sätt|flytta)\s+(?!(?:your|you|it|me|my|a|an|the|on|up|en|ett)(?!\p{L}))(?=\S)/iu;
const TALK_FIRST = /^(?:fix|make|change|remove|delete|show|stop|sort|rename|improve|update|check|test|need|why|how|what|when|where|who|too|more|less|fewer|better|no|all|every|some|many|there|also|remember|remind|don'?t|look|listen|ändra|fixa|gör|visa|varför|hur|vad|när|fler|mer|mindre|alla|bättre|kolla|lyssna|sluta)(?!\p{L})/iu;
const TALK_IN = /(?<!\p{L})(?:should|shouldn'?t|needs?|must|could|doesn'?t|isn'?t|aren'?t|is|are|was|were|bugs?|broken|buttons?|volume|sound|sounds|bass|page|list|icons?|timer|colou?rs?|animation|speed|search|settings?|sand|ska|borde|måste|behöver|funkar|fungerar|är|inte|knapp(?:en|ar)?|ljud(?:et)?|volym(?:en)?|sidan?|färg(?:en|er)?)(?!\p{L})/u;
const TALK_ME = /^(?:i|we|jag|vi)\s+(?:like|liked|love|loved|heard|hate|think|play|played|miss|saw|found|really|gillar|älskar|hörde|tycker|hittade)(?!\p{L})/u, TALK_LAST = /(?<!\p{L})(?:listen(?:ing|ed)?|dan(?:ce|ced|cing)|links?|moves?|goes|go|sync(?:s|ed)?|lyssna(?:r|de)?|dansa(?:r|de)?|länk|idé(?:er)?|ideas?)$/iu;
const talksOf = (words) => { const small = words.charAt(0).toLowerCase() + words.slice(1), named = /^\S+\s+\p{Lu}/u.test(words); return (!named && TALK_FIRST.test(words)) || TALK_IN.test(named ? words.replace(/^\S+/, '') : small) || TALK_ME.test(small) || TALK_LAST.test(words); }; /* "Fix You Coldplay" is a name, "Fix the sound" is talk */
const placeStem = (word) => stem(word.toLowerCase()).replace(/(?<=\p{L}{3})(?:orna|arna|erna|or|na|a)$/u, '');
const placeRead = new Map();
const placeRules = (name, songs) => {
  const key = `${name}|${songs}`; if (placeRead.has(key)) return placeRead.get(key);
  const own = `(?:${name})(?:['’]?s)?`, kind = songs ? `(?<kind>${songs})` : '(?<kind>\\p{L}{3,})', my = songs ? `(?:${PLACE_MY}\\s+)?` : '', kind2 = kind.replace('kind', 'kind2');
  const there = `(?:${my}${own}[\\s,/–-]+${kind}|${my}${kind2}\\s+${PLACE_TO}\\s+${my}${own})(?!\\p{L})`;
  const made = { last: new RegExp(`^(?<rest>.*[^\\s,:;–—-])(?:\\s*[,:;–—]\\s*(?:${PLACE_TO}\\s+)?|[.]\\s+(?:${PLACE_TO}\\s+)?|\\s+-\\s+(?:${PLACE_TO}\\s+)?|\\s+${PLACE_TO}\\s+)${there}[\\s.!)]*$`, 'iu'), first: new RegExp(`^(?:(?:put|add|save|lägg(?:\\s+till)?|spara)\\s+)?(?:${PLACE_TO}\\s+)?${there}\\s*[:,–—-]\\s*(?<rest>\\S.*)$`, 'iu'), open: songs ? new RegExp(`^${PLACE_TO}\\s+${there}\\s+(?<rest>\\S.*)$`, 'iu') : null };
  placeRead.set(key, made); return made;
};
/* name: what the project may be called, as a rule; called: names he gave its groups, [kind, name] */
const placeSaid = (text, low, name = low, called = []) => {
  const line = text.trim().split('\n')[0]; if (line.length > 160 || /\?\s*$/.test(line) || !new RegExp(name, 'iu').test(line)) return null;
  const songs = called.find(([kind]) => kind === KIND_SONG)?.[1], more = called.filter(([kind]) => kind !== KIND_SONG);
  for (const words of [songs ? `${PLACE_SONG}|${ruleSafe(songs)}` : PLACE_SONG, more.length ? more.map(([, one]) => ruleSafe(one)).join('|') : '', '']) {
    const rules = placeRules(name, words), last = rules.last.exec(line), hit = last || rules.first.exec(line) || rules.open?.exec(line); if (!hit) continue;
    const said = (hit.groups.kind || hit.groups.kind2).toLowerCase(), isSong = words.startsWith(PLACE_SONG), put = last && PLACE_PUT.test(hit.groups.rest), rest = hit.groups.rest.replace(put ? PLACE_PUT : /^$/, '').replace(/^["“”']+|["“”'.]+$/gu, '').trim();
    if (!isSong && ['todo', 'ideas'].includes(plainPlace(rest))) return null; /* what is to do and ideas have their own parts, also for a project */
    if (rest.length < 2 || rest.split(/\s+/).length > 10 || (last ? talksOf(rest) : SONG_NOT.test(rest))) return null;
    return { low, kind: isSong ? KIND_SONG : more.find(([, one]) => one.toLowerCase() === said)?.[0] || placeStem(said), rest: kindName(rest) };
  }
  return null;
};
const ruleSafe = (word) => word.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');
/* the place a new note names, among the projects and groups there are; songs are always one of Exodia's */
const placeNamed = (text) => {
  if (!notesOn()) return null; const { groups, rules } = projTree();
  for (const [low, name, called] of rules) { const put = placeSaid(text, low, name, called); if (put && ((low === 'exodia' && put.kind === KIND_SONG) || [...groups.keys()].some((key) => key.startsWith(`${low}/`) && sameKind(key.split('/')[1], put.kind)))) return put; }
  return null;
};
const sameKind = (one, two) => one === two || placeStem(one) === placeStem(two);
const GROUPS_KEY = 'exodia.projects.open';
const groupsShut = () => { try { return JSON.parse(kept(GROUPS_KEY) || '{}'); } catch { return {}; } };
const groupOpen = (key) => (everyOn() && key !== STOIC_KEY /* not his own notes: as he left them */ ? !everyShut.has(key) : groupsShut()[key] ?? !key.endsWith(KIND_ELSE));
const kindName = (word) => word.charAt(0).toUpperCase() + word.slice(1);
let treeWere = { key: '', groups: new Map(), of: new Map(), songs: new Map(), rests: new Map(), rules: [['exodia', 'exodia', []]], away: [] };
// Every group there is and where each note of Projects stands: of: note id > group key.
const projTree = () => {
  const key = `${notesStamp}|${view.unlocked}|${brainNotes().length}|${doneHere.size}`;
  if (treeWere.key === key) return treeWere;
  const everyone = notesOn() ? brainNotes().filter(listed) : [], mine = notesOn() ? brainNotes().filter((note) => note.place === 'work' && listed(note)) : [], groups = new Map(), of = new Map(), songs = new Map(), names = new Map([['exodia', 'Exodia']]), leads = new Map();
  for (const note of mine) { const lead = /^[\p{L}][\p{L}\d]{3,}/u.exec(note.text.trim())?.[0], low = lead?.toLowerCase(); if (low && !COMMON.has(low) && !SAYS_LITTLE.has(low) && !SAYS_LITTLE.has(stem(low)) && !NOT_A_NAME.test(low) && !NAME_LEAD.test(`${low} x`)) leads.set(low, [...(leads.get(low) || []), lead]); }
  for (const [low, all] of leads) if (all.length >= PROJECT_LEADS && !names.has(low)) names.set(low, kindName(all[0]));
  /* what he called them himself, the latest one */
  const said = new Map(), rests = new Map(), put = new Map(); for (const note of mine) for (const [group, [name, at]] of Object.entries(note.calls || {})) if (!(said.get(group)?.[1] > at)) said.set(group, [name, at]);
  const rules = [...names.keys()].map((low) => [low, said.has(low) ? `${low}|${ruleSafe(said.get(low)[0])}` : low, [...said].filter(([group]) => group.startsWith(`${low}/`)).map(([group, [name]]) => [group.split('/')[1], name])]);
  for (const note of everyone) if (typeof note.hang !== 'string') for (const [low, name, called] of rules) { const named = placeSaid(note.text, low, name, called); if (named) { put.set(note, named); break; } }
  for (const note of everyone) { const named = put.get(note), song = note.hang === '' ? null : named?.low === 'exodia' && named.kind === KIND_SONG ? named.rest : songIn(note); if (song !== null) songs.set(note.id, song); }
  const away = everyone.filter((note) => note.place !== 'work' && songs.has(note.id) && partOf(note.place) >= 0); /* these stay where they are, a row under Songs leads to each */
  const about = (note, low) => (low === 'exodia' ? saysExodia(note) : new RegExp(`(?<!\\p{L})${low}(?!\\p{L})`, 'iu').test(fullText(note))), inside = new Map();
  for (const note of mine) {
    if (typeof note.hang === 'string') { if (note.hang) inside.set(note, note.hang.split('/')[0]); continue; }
    const all = [...names.keys()].filter((low) => about(note, low)), named = put.get(note)?.low, first = (named && (all.includes(named) || said.has(named)) ? named : '') || all.find((low) => afterName(note.text, low) !== null) || (all.includes('exodia') ? 'exodia' : all[0]) || (songs.has(note.id) && songs.size > 1 ? 'exodia' : ''); /* every song is one of Exodia's */
    if (first) inside.set(note, first);
  }
  for (const low of new Set(inside.values())) {
    const its = mine.filter((note) => inside.get(note) === low); if (its.length < 2 && !its.some((note) => note.hang) && !(low === 'exodia' && its.length && away.length)) continue;
    const kinds = new Map(), kindOf = (note) => {
      if (songs.has(note.id)) return KIND_SONG;
      const word = /^[\p{L}]{3,}/u.exec(afterName(note.text, low) || '')?.[0].toLowerCase(); /* "Kitchen lamps over the table" is one of the lamps */
      return word && (NAME_KIND.test(word) || (word.length > 3 && !COMMON.has(word) && !SAYS_LITTLE.has(word) && !SAYS_LITTLE.has(stem(word)) && !NOT_A_NAME.test(word) && !NAME_LEAD.test(`${word} x`))) && !/^(?:songs?|låt)$/.test(word) ? stem(word) : '';
    };
    for (const note of its) { const song = songOf(note.text, low); if (song) songs.set(note.id, song); }
    for (const note of its) { if (typeof note.hang === 'string') continue; const kind = kindOf(note); if (kind) kinds.set(kind, [...(kinds.get(kind) || []), note]); }
    /* and the ones that name one of those groups themselves, wherever in the note */
    const known = [...new Set([...[...kinds].filter(([, list]) => list.length > 1).map(([kind]) => kind), ...its.filter((one) => one.hang?.startsWith(`${low}/`)).map((one) => one.hang.split('/')[1])])], kindIs = new Map();
    for (const note of its) { const named = put.get(note); if (named?.low !== low) continue; const kind = known.find((one) => sameKind(one, named.kind)) || (low === 'exodia' && named.kind === KIND_SONG ? KIND_SONG : ''); if (kind) { kindIs.set(note, kind); rests.set(note.id, named.rest); if (!kinds.get(kind)?.includes(note)) kinds.set(kind, [...(kinds.get(kind) || []), note]); } }
    groups.set(low, { key: low, name: names.get(low) || kindName(low), deep: 0 });
    for (const note of its) {
      const kind = typeof note.hang === 'string' ? note.hang.split('/')[1] || '' : kindIs.get(note) || kindOf(note), to = kind && (note.hang || kinds.get(kind)?.length > 1 || (low === 'exodia' && kind === KIND_SONG && away.length) || its.some((one) => one.hang === `${low}/${kind}`)) ? `${low}/${kind}` : low;
      if (to !== low && !groups.has(to)) { const word = kind === KIND_SONG ? 'songs' : /^[\p{L}]{3,}/u.exec(afterName(kinds.get(kind)?.[0]?.text || '', low) || '')?.[0] || kind; groups.set(to, { key: to, name: kindName(word), deep: 1 }); }
      of.set(note.id, to);
    }
  }
  if (away.length && groups.has('exodia') && !groups.has(`exodia/${KIND_SONG}`)) groups.set(`exodia/${KIND_SONG}`, { key: `exodia/${KIND_SONG}`, name: 'Songs', deep: 1 });
  for (const [group, [name]] of said) if (groups.has(group)) groups.get(group).name = name;
  treeWere = { key, groups, of, songs, rests, rules, away }; return treeWere;
};
// Songs belong together, all of them (Marcus, 28 Dec): one line from each to the next in the brain, and an open one shows the others.
const songsAll = () => { const { songs, groups } = projTree(); return songs.size ? byDay(brainNotes().filter((note) => songs.has(note.id) && (note.place !== 'work' || groups.size))) : []; };
const songMates = (note) => { const all = notesOn() ? songsAll() : []; return all.includes(note) ? all.filter((one) => one !== note) : []; };
// Notes about it that live in another part of the mind: they stay there, and a row leads to each.
const projElse = (low) => (low === 'exodia' ? brainNotes().filter((note) => note.place !== 'work' && listed(note) && saysExodia(note) && !projTree().away.includes(note) && partOf(note.place) >= 0) : brainNotes().filter((note) => note.place !== 'work' && listed(note) && new RegExp(`(?<!\\p{L})${low}(?!\\p{L})`, 'iu').test(fullText(note))));
// The whole list of Projects from top to bottom, each row with how deep it hangs and which lines pass it. all: closed ones too.
const projRows = (all = false) => {
  const { groups, of, away } = projTree(), list = byDay(brainNotes().filter((note) => note.place === 'work' && (note.id === view.brain?.note || listed(note)))), rows = [], here = dotRead || view.brain?.note; /* in a closed group the one you are at still stands there */
  const notesOf = (key, deep, open) => { for (const note of list) if (of.get(note.id) === key && (open || note.id === here)) rows.push({ note, deep }); };
  for (const [key, group] of groups) {
    if (group.deep) continue;
    const subs = [...groups.values()].filter((one) => one.key.startsWith(`${key}/`)), open = all || groupOpen(key), other = projElse(key), many = (its) => list.filter(its).length;
    rows.push({ head: group, deep: 0, open, count: many((note) => of.get(note.id)?.split('/')[0] === key) + (key === 'exodia' ? away.length : 0) });
    for (const sub of subs) {
      const shown = all || groupOpen(sub.key), abroad = sub.key === `exodia/${KIND_SONG}` ? away : [], its = many((note) => of.get(note.id) === sub.key) + abroad.length;
      if (open || of.get(here) === sub.key) { rows.push({ head: sub, deep: 1, open: shown, count: its }); notesOf(sub.key, 2, open && shown); if (open && shown && !all) for (const link of byDay(abroad)) rows.push({ link, deep: 2 }); }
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
let hangs = null; /* the row being drawn, for noteLine */
const hangHere = (note) => (hangs?.note === note ? hangs : null);
const songHere = (note) => { const { of, songs, rests } = projTree(); return hangHere(note)?.deep !== 2 ? '' : (of.get(note.id).endsWith(`/${KIND_SONG}`) && songs.get(note.id)) || rests.get(note.id) || ''; };
const songName = (note) => projTree().songs.get(note.id) || shortName(note.text);
const sameProject = (one, two) => { const { of } = projTree(), at = of.get(one.id)?.split('/')[0]; return Boolean(at) && of.get(two.id)?.split('/')[0] === at; };
let naming = null; /* the group whose name you are writing */
const headRow = ({ head, open, count }, row) => (naming === head.key
  ? `<div class="hang projHead naming" style="--deep:${row.deep}" data-row="${head.key}">${hangLines(row)}<input class="projField" value="${esc(head.name)}" maxlength="40" aria-label="Name" enterkeyhint="done" autocomplete="off"></div>`
  : `<div class="hang projHead" style="--deep:${row.deep}" data-row="${head.key}">${hangLines(row)}<button class="projOpen" data-proj="${head.key}" aria-expanded="${open}"><b>${esc(head.name)}</b><span class="num">${count}</span>${ICONS.chevRight}</button>${open && !head.key.endsWith(KIND_ELSE) ? `<button class="projName" data-proj-name="${head.key}">Rename</button>` : ''}</div>`);
const linkRow = ({ link }, row) => `<div class="hang bnLinkRow${link.done ? ' done' : ''}" style="--deep:${row.deep}" data-row="${link.id}">${hangLines(row)}${noteTick(link, 'data-note-done')}<button class="bnLink" data-note-link="${link.id}" style="--place:var(${placeOf(link.place).colour})"><i></i><span>${esc(songName(link))}</span><em>${BRAIN_PARTS[partOf(link.place)].name}</em>${ICONS.chevRight}</button></div>`;
// The Stoics' lines stand in Thoughts, folded under one row until you open it (Marcus, 30 Dec: "have those clenly in the mind"). They are Exodia's, not
// notes: never counted, never sent. An empty zone stays empty.
const STOIC_KEY = `stoic/${KIND_ELSE}`;
const stoicRows = () => { const open = groupOpen(STOIC_KEY); return headRow({ head: { key: STOIC_KEY, name: 'Stoic quotes' }, open, count: STOICS.length }, { deep: 0, rails: [] }) + (open ? STOICS.map(([words, who], at) => `<p class="stoicLine" data-row="stoic${at}">${esc(words)}<span>${esc(who)}</span></p>`).join('') : ''); };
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
  const all = () => [...document.querySelectorAll('.b3dList :is([data-row], .bnNote, .muscleRow)')], name = (row) => row.dataset.row || row.dataset.line || row.dataset.brainPart || row.dataset.mind, were = new Map(all().map((row) => [name(row), row.getBoundingClientRect().top]));
  change(); brainShow(); syncBrainList(); peekDraw();
  if (reducedMotion.matches) return;
  for (const row of all()) { const was = were.get(name(row)), now = row.getBoundingClientRect().top; if (was === undefined) row.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' }); else if (Math.abs(was - now) > 1 && now < innerHeight + 400) row.animate([{ transform: `translateY(${was - now}px)` }, { transform: 'none' }], { duration: 240, easing: GLIDE }); }
};
const peekDraw = () => { for (const place of ['work', 'thoughts']) { const part = partOf(place), block = document.querySelector(`.peekWhy[data-block="${part}"]`); if (block && peeked.has(part)) { const top = block.querySelector('.peekList')?.scrollTop || 0; block.outerHTML = peekBlock(part, true); const list = document.querySelector(`.peekWhy[data-block="${part}"] .peekList`); if (list) { list.scrollTop = top; peekMore(list); } } } };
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
  else { const { proj } = open.dataset; projMove(() => { const now = groupOpen(proj), here = view.brain?.note, at = here && projTree().of.get(here); if (everyOn() && proj !== STOIC_KEY) { if (now) everyShut.add(proj); else everyShut.delete(proj); } else keep(GROUPS_KEY, JSON.stringify({ ...groupsShut(), [proj]: !now })); if (now && at && (at === proj || at.startsWith(`${proj}/`))) view.brain = { ...view.brain, note: null }; }); }
  return true;
};
const nameEnd = (box, keepIt) => { if (!naming) return; const key = naming; naming = null; if (keepIt) projNamed(key, box.value); box.blur(); setTimeout(() => { syncBrainList(); peekDraw(); }, 0); };
document.addEventListener('keydown', (event) => { if (!event.target.closest?.('.projField') || !['Enter', 'Escape'].includes(event.key)) return; event.preventDefault(); event.stopImmediatePropagation(); nameEnd(event.target, event.key === 'Enter'); }, true);
document.addEventListener('focusout', (event) => { if (event.target.matches?.('.projField')) nameEnd(event.target, true); });

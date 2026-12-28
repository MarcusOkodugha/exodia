'use strict';
// A long text becomes whole notes (Marcus, 26 Dec: a pasted list became a note a line, "this can not happen"): paste or type it in
// the box, see the notes on a page of their own (#/ideas), save them all with one tap, take them all back with one Undo.
//
// Your words are never written again by anyone: a note is a piece cut out of your text, from one place to another. The phone finds
// the lines, lists and headings; the AI at Cloudflare (noteSplit in src/worker.js) only answers with the numbers where a new idea starts
// and which place it belongs in. cutWhole() proves that no word fell between two notes, before you see them and again before they
// are saved. No internet, a slow AI or a locked text: the phone's own cut is used.
//
// A heading with its steps or points is one piece and is never cut by itself. Training among your ideas goes to the training log;
// where that is not certain, the page asks, and until you answer it is a note.
//
// What waits lies on this phone (CUTS_KEY) from the moment you send it: [{ id, at, text, locked, pick, state: 'reading' | 'ready',
// parts: [{ from, to, place, log?, ask?, yours? }] }]. Newest first. The whole text stays here after saving, too (TEXTS_KEY).

const CUT_LONG = 600, CUT_WALL = 1500; /* letters: from here a text can be several notes; from here also one without a single line break */
const CUTS_KEY = () => `exodia.notes.cuts.${syncState?.profile || 'new'}`, TEXTS_KEY = () => `exodia.notes.texts.${syncState?.profile || 'new'}`;
Object.assign(view, { cutOpen: '', cutting: false, cutDone: null, cutHidden: false });

/* ---------- lines, lists and headings ---------- */
const CUT_RULE = /^(?:[-–—_*=~•]\s?){3,}$/, CUT_ITEM = /^(\s*)(?:[-•*–·▪◦+]|\[[ xX]?\]|\(?(\d{1,3})[.):]|\(?[a-h][.)])\s+\S/;
const CUT_NAMED = /^\W*(?:idea|idé|ide|part|del|section|avsnitt|chapter|kapitel|project|projekt)\s*#?\d+(?!\p{L})/iu;
const CUT_NEXT = /^(?:(?:okay|ok|so|and|och|sen|sedan)[\s,]+)*(?:another (?:idea|thing|one)|next (?:idea|thing|one)|new idea|(?:en )?(?:annan|till|ny|nästa) (?:idé|sak|grej)|(?:idea|idé)\s*[:,])/iu;
const CUT_SHORT = /(?:^|[\s(])(?:t\.ex|bl\.a|d\.v\.s|m\.m|o\.s\.v|e\.g|i\.e|etc|dr|mr|mrs|st|kl|nr|ca|vs)\.$/i;
// A line that only says where the lines under it go ("To do:", "Idéer") is no note; it is the one thing that may be left out.
const CUT_PLACES = { todo: 'to ?dos?|to-dos?|att göra', finds: 'finds|fynd', work: 'projects|projekt', people: 'people|personer', ideas: 'ideas|idéer', thoughts: 'thoughts|tankar', memories: 'memories|minnen', training: 'body|kropp|movement|training|träning' };
const cutPlace = (words) => Object.keys(CUT_PLACES).find((id) => new RegExp(`^[#*\\s]*(?:my |mina |the )?(?:${CUT_PLACES[id]})\\s*:?[*\\s]*$`, 'iu').test(words)) || '';
const cutSentences = (text, from, to) => {
  const words = text.slice(from, to), at = [from];
  for (const hit of words.matchAll(/[.!?…]+["'”’)]*\s+(?=["“'(]?[\p{Lu}\d])/gu)) if (!CUT_SHORT.test(words.slice(0, hit.index + 1))) at.push(from + hit.index + hit[0].length);
  return at;
};
// The smallest pieces a note is made of, in order: { from, to, start, place }. start: 'sure' always begins a note, 'likely' does when
// only the phone looks, 'maybe' doesn't; between the last two the AI decides.
const cutUnits = (text, listed = false) => {
  const lines = []; let at = 0;
  for (const raw of text.split('\n')) { lines.push({ from: at, to: at + raw.length, raw, words: raw.trim() }); at += raw.length + 1; }
  const full = lines.filter((line) => line.words), level = (line) => /^\s{0,3}(#{1,6})\s+\S/.exec(line.raw)?.[1].length || 0;
  full.forEach((line, index) => {
    const before = index ? lines.indexOf(line, 0) - lines.indexOf(full[index - 1]) - 1 : 9;
    Object.assign(line, { index, gap: before, level: level(line), item: CUT_RULE.test(line.words) || level(line) ? null : CUT_ITEM.exec(line.raw), rule: CUT_RULE.test(line.words) });
  });
  const levels = [1, 2, 3, 4, 5, 6].filter((one) => full.some((line) => line.level === one)), top = levels.find((one) => full.filter((line) => line.level === one).length > 1) || levels[0];
  const text1 = (line) => line && !line.item && !line.rule && !line.level, upper = (words) => /^["“'(*]*[\p{Lu}\d]/u.test(words);
  const wide = full.some((line) => line.gap > 1 && line.gap < 9) && full.some((line) => line.gap === 1);
  /* a paragraph of many lines with no empty line in it: each line is a thought of its own */
  const dense = new Set(); let block = [];
  for (const line of [...full, null]) { if (line && line.gap === 0) { block.push(line); continue; } if (block.length > 4 || (listed && block.length > 1)) block.forEach((one) => dense.add(one)); block = line ? [line] : []; }
  /* "1. A name" with its own paragraph under it, again and again: numbered headings */
  const named = full.filter((line, index) => line.item?.[2] && line.words.length < 80 && text1(full[index + 1]) && upper(full[index + 1].words) && full[index + 1].words.length > 60), titled = named.length > 1 && named.length * 2 > full.filter((line) => line.item?.[2]).length ? named : [];
  const headed = (line) => {
    if (line.rule) return '';
    if (line.level) return line.level <= top ? 'sure' : 'maybe'; /* a smaller heading inside an idea */
    const { words, gap, index } = line, next = full[index + 1], last = full[index - 1], fresh = gap > 0 || !last || last.rule || last.item || (dense.has(line) && /[.!?:)]$/.test(last.words)), weak = levels.length ? 'maybe' : 'likely';
    if (CUT_NAMED.test(words) && words.length < 90) return 'sure';
    if (titled.includes(line)) return 'likely';
    if (line.item || words.length > 70 || words.split(/\s+/).length > 9 || /[.!?,;…]$/.test(words)) return '';
    if (/^\*\*[^*]+\*\*:?$/.test(words) || (/\p{Lu}{4}/u.test(words) && words === words.toUpperCase())) return weak;
    if (!next || next.rule || !fresh) return '';
    if (cutPlace(words)) return 'likely';
    if (last?.head) return ''; /* what the heading above it says about its points */
    if (/:$/.test(words) && next.gap < 2) return weak;
    if (text1(next) && next.gap === 0 && /:$/.test(next.words) && upper(words)) return weak; /* a title, then what its points are about */
    if (next.item) return next.gap < 2 && (!next.item[2] || next.item[2] === '1') && !(listed && !last) ? weak : '';
    if (!text1(next) || !upper(words) || next.words.length < 60 || TODO_START.test(words) ) return '';
    return next.gap === 0 || (next.gap === 1 && words.split(/\s+/).length < 7) ? weak : '';
  };
  const units = []; let place = '', section = false, forced = false, run = null, last = null;
  const add = (line, start, more = {}) => {
    const from = line.from + line.raw.length - line.raw.trimStart().length, spots = !line.item && !more.head && line.words.length > 700 ? cutSentences(text, from, line.to) : [from];
    spots.forEach((spot, index) => units.push({ from: spot, to: spots[index + 1] ?? line.to, start: !units.length || forced ? 'sure' : index ? CUT_NEXT.test(text.slice(spot, spot + 60)) ? 'likely' : 'maybe' : start, ...(place ? { place } : {}), ...(index ? {} : more) }) && (forced = false));
  };
  const grow = (line) => { if (!units.length) add(line, 'sure'); else { const unit = units.at(-1); unit.to = line.to; delete unit.bare; } };
  for (const line of full) {
    const { words, gap, item } = line, head = line.head = headed(line);
    if (listed && !line.index) { forced = true; last = { ...line, places: true }; continue; } /* the word Notes that says it is a list */
    if (line.rule) { forced = true; section = false; place = ''; run = null; last = line; continue; }
    if (head) {
      run = null;
      const goes = cutPlace(words);
      if (goes) { place = goes; section = false; forced = true; last = { ...line, places: true }; continue; }
      if (head === 'sure') place = '';
      section = true; add(line, head, { head: true, bare: true, level: line.level });
    } else if (item) {
      const deep = item[1].length > 1 && run, number = Number(item[2]) || 0;
      if (!run) run = { with: Boolean(last && !last.rule && !last.places && !forced && (units.at(-1)?.bare || section || gap === 0 || /:$/.test(last.words))), number: 0 };
      const again = number === 1 && run.number > 0;
      if (deep) grow(line);
      else if (again) { run.with = true; add(line, 'likely'); }
      else if (run.with) grow(line);
      else if (number === 1 && last && !last.rule && !last.places && !forced && !dense.has(line) && text1(last)) { run.with = true; add(line, 'maybe'); }
      else add(line, 'likely');
      if (!deep) run.number = number;
    } else {
      const small = !upper(words), after = last && !last.rule && !last.places && !forced;
      if (after && gap === 0 && (units.at(-1)?.bare || small || (last.item && /^\s/.test(line.raw)) || (text1(last) && last.words.length > 49 && !/[.!?:…]$/.test(last.words) && !dense.has(line)))) grow(line);
      else if (after && /:$/.test(last.words)) add(line, 'maybe');
      else if (last?.item && !small) { if (gap) place = ''; add(line, 'likely'); } /* a list ends an idea */
      else if (gap === 0) add(line, dense.has(line) ? 'likely' : 'maybe');
      else add(line, wide ? gap > 1 ? 'likely' : 'maybe' : section ? 'maybe' : 'likely');
      run = null;
    }
    last = line;
  }
  /* a heading with nothing of its own under it belongs to what comes next, never a note alone */
  for (let index = units.length - 2; index >= 0; index -= 1) {
    const unit = units[index], next = units[index + 1];
    if (unit.bare && next.start !== 'maybe' && (!next.head || (unit.level && next.level > unit.level))) { Object.assign(next, { from: unit.from, start: unit.start, head: true }); units.splice(index, 1); }
    else if (unit.bare) next.start = next.head ? next.start : 'maybe';
  }
  return units;
};

/* ---------- from pieces to notes ---------- */
const cutWords = (batch, part) => batch.text.slice(part.from, part.to).trim();
// Every word in exactly one note: what lies between two of them may only be space, a line drawn across, or a line that says a place.
const cutWhole = (text, parts) => {
  let at = 0;
  for (const part of [...parts, { from: text.length, to: text.length }]) {
    if (part.from < at || part.to < part.from) return false;
    for (const line of text.slice(at, part.from).split('\n')) if (line.trim() && !CUT_RULE.test(line.trim()) && !cutPlace(line) && !LIST_SAID.test(`${line}\n`) && !/^\s*[-•*–]?\s*exodia\s*[:,–-]\s*$/i.test(line)) return false;
    at = part.to;
  }
  return parts.every((part) => text.slice(part.from, part.to).trim());
};
// Training or not: sets on most of its lines is training; something that only looks a little like it is asked about.
const cutTrains = (words, said) => {
  const lines = words.split('\n').map((line) => line.trim()).filter((line) => line && !/^[#*]/.test(line) && !(line.length < 40 && dayOnly(line))), sets = lines.filter((line) => line.length < 160 && (/\d\s*[x×*]\s*\d/.test(line) || readsAsTraining(line)));
  if (!sets.length) return SAYS_BODY.test(words) && isLog(words) ? { ask: true } : {};
  const share = sets.length / lines.length;
  if (share >= 0.6 && (sets.length > 1 || said === 'log') && sets.some((line) => /\d\s*[x×*]\s*\d|\d\s*(?:kg|km|min|reps?)\b/i.test(line))) return { log: true };
  return share >= 0.3 || said === 'log' || (share >= 0.15 && sets.some(readsAsTraining)) ? { ask: true } : {};
};
// Nothing but training: most of it is sets, or the box already took it for the log and no part of it is plainly something else.
const cutAllTraining = (text, parts) => {
  const size = (list) => list.reduce((sum, part) => sum + part.to - part.from, 0), sets = parts.filter((part) => part.log), other = parts.filter((part) => !part.log && !part.ask);
  return Boolean(sets.length) && size(other) < text.trim().length * 0.15 && size(sets) * 2 > text.trim().length;
};
const dayOnly = (line) => { const left = withoutDay(line).replace(/[\d\s.,:/–-]|week|vecka|day|dag|workout|session|pass/gi, ''); return left.length < 3; };
const cutGoes = (batch, words, said) => {
  if (batch.pick) return batch.pick;
  if (batch.listed && /^exodia\s*[:,–-]/i.test(words)) return projectPlace(sortNote(words.replace(PROJECT_SAID, '')).place);
  const short = words.length < 160, plain = short ? plainPlace(words) : IDEA_SAID.test(words) ? 'ideas' : '';
  if (plain || (short && taughtPlace(words)) || !said || said === 'log') return plain || (said === 'log' ? 'training' : sortNote(words).place);
  return said;
};
// starts: what the AI said, { from: place } of the pieces that begin a note; without it the phone's own cut.
const cutParts = (batch, units, starts = null) => {
  const parts = [];
  for (const unit of units) {
    const begins = !parts.length || unit.start === 'sure' || (starts && unit.asked ? starts.has(unit.from) : unit.start === 'likely');
    if (begins) parts.push({ from: unit.from, to: unit.to, said: unit.place || starts?.get(unit.from) || '' }); else parts.at(-1).to = unit.to;
  }
  return parts.map(({ from, to, said }) => {
    /* "To do: buy milk" in a list that begins with Notes: the words say where, as they always did there */
    const line = batch.listed && /^[-•*–]?\s*([\p{L} -]{4,12}):\s+(?=\S)/u.exec(batch.text.slice(from, to)), goes = line && cutPlace(line[1]);
    const words = batch.text.slice(from, to).trim(), trains = batch.pick ? {} : cutTrains(words, said);
    return { from, to, place: goes || (said && said !== 'log' && units.some((unit) => unit.from === from && unit.place) ? said : cutGoes(batch, words, said)), ...(goes ? { skip: line[0].length } : {}), ...trains };
  });
};
const cutText = (batch, part) => batch.text.slice(part.from + (part.skip || 0), part.to).trim();

/* ---------- the AI at Cloudflare: only where a new idea starts, and its place ---------- */
const CUT_ASK = 6500, CUT_UNITS = 60, CUT_ASKS = 9, CUT_WAIT = 20000;
const cutShort = (words) => (words.length > 420 ? `${words.slice(0, 300)} … ${words.slice(-100)}` : words);
const cutAsks = (text, units) => {
  const asks = []; let ask = null, size = 0;
  for (const unit of units) {
    const words = cutShort(text.slice(unit.from, unit.to).trim());
    /* a new question where a note likely starts anyway, so none is cut in the middle by the asking */
    if (!ask || size + words.length > CUT_ASK * 1.4 || ask.length >= CUT_UNITS || (size > CUT_ASK && unit.start !== 'maybe')) { ask = []; asks.push(ask); size = 0; }
    ask.push({ unit, words }); size += words.length;
  }
  return asks.slice(0, CUT_ASKS);
};
const cutAsk = async (ask, before) => {
  const response = await timedFetch('/api/note-split', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ before, pieces: ask.map(({ words }) => words.replace(/https?:\/\/\S+/g, '…')) }) }, CUT_WAIT);
  if (!response.ok) throw new Error(String(response.status));
  const { starts } = await response.json(), said = new Map((Array.isArray(starts) ? starts : []).filter((one) => Number.isInteger(one?.n) && one.n > 0 && one.n <= ask.length).map((one) => [one.n - 1, String(one.place || '')]));
  if (!said.size) throw new Error('nothing');
  /* an answer that stops halfway, or that lumps nearly everything together, is not taken for the rest */
  const likely = ask.filter(({ unit }) => unit.start !== 'maybe').length, kept = ask.filter(({ unit }, index) => unit.start !== 'maybe' && said.has(index)).length, last = Math.max(...said.keys());
  const lazy = likely > 5 && kept < likely / 4;
  return ask.map(({ unit }, index) => ({ from: unit.from, asked: !lazy && !(index > last && unit.start === 'likely'), begins: said.has(index), place: said.get(index) || '' }));
};
const cutRead = async (batch) => {
  const units = cutUnits(batch.text, batch.listed), asks = cutAsks(batch.text, units), starts = new Map();
  const told = await Promise.all(asks.map((ask, index) => cutAsk(ask, index ? asks[index - 1].slice(-2).map(({ words }) => words).join('\n').slice(-500) : '').catch(() => null)));
  for (const one of told.flat()) if (one) { const unit = units.find(({ from }) => from === one.from); unit.asked = one.asked; if (one.begins) starts.set(one.from, one.place); }
  const parts = cutParts(batch, units, starts);
  return told.some(Boolean) && cutWhole(batch.text, parts) ? parts : null;
};
const cutPhone = (batch) => {
  const parts = cutParts(batch, cutUnits(batch.text, batch.listed));
  if (cutWhole(batch.text, parts)) return parts;
  return [{ from: 0, to: batch.text.length, place: cutGoes(batch, batch.text, '') }]; /* never lose a word: all of it as one */
};

/* ---------- what waits ---------- */
let cutList = null, cutFor = '';
const cuts = () => {
  if (cutFor !== CUTS_KEY()) { cutFor = CUTS_KEY(); cutList = []; if (!view.sandbox) try { const waits = JSON.parse(localStorage.getItem(cutFor) || '[]'); if (Array.isArray(waits)) cutList = waits; } catch { /* nothing waits */ } }
  return cutList;
};
const keepCuts = () => { if (view.sandbox) return true; try { if (cutList.length) localStorage.setItem(cutFor, JSON.stringify(cutList)); else localStorage.removeItem(cutFor); return true; } catch { return false; } };
const cutSame = (words) => words.toLowerCase().replace(/\s+/g, ' ').trim();
// Words that are a note already are shown, and never saved a second time.
const cutHave = () => remember(`cutHave|${notesStamp}`, () => new Set(notes.flatMap((note) => [note.text, note.said || note.text]).map(cutSame)));
const cutOld = (batch, part) => !part.log && cutHave().has(cutSame(cutText(batch, part)));
const cutCount = () => cuts().reduce((sum, batch) => sum + (batch.state === 'ready' ? batch.parts.filter((part) => !part.log && !cutOld(batch, part)).length : 0), 0);
const cutReady = (batch, parts) => { if (batch.state !== 'reading') return; Object.assign(batch, { state: 'ready', parts }); keepCuts(); cutDraw(); };
const cutDraw = () => { if (view.route === 'ideas' || (view.route === 'home' && !view.brain)) render(); };
const cutBegin = (batch) => {
  const ask = noteSyncOn() && navigator.onLine && !batch.locked;
  batch.byPhone = true; /* until the AI has answered */
  if (!ask) { cutReady(batch, cutPhone(batch)); return; }
  const late = setTimeout(() => cutReady(batch, cutPhone(batch)), CUT_WAIT + 1000);
  /* a page that is closing drops the question: then nothing is decided here, the next opening asks again */
  cutRead(batch).catch(() => null).then((parts) => parts || new Promise((done) => setTimeout(done, 700, null))).then((parts) => { clearTimeout(late); if (parts && batch.state === 'reading') delete batch.byPhone; cutReady(batch, parts || cutPhone(batch)); });
};
const cutPage = () => {
  view.cutHidden = false;
  if (view.brain) throughDark('out', () => { location.hash = '#/ideas'; });
  else if (view.route === 'ideas') render(); else location.hash = '#/ideas';
};
// From the box (takeNote in 21-brain.js), on Home and in Mind. True when the text is taken: it waits on the page. False: the box does what it always did.
const takeLong = (raw) => {
  const text = raw.replace(/\r\n?/g, '\n'), listed = LIST_SAID.test(text);
  if (!notesOn() || (text.trim().length < CUT_LONG && !listed) || /\t/.test(text) || view.noteForce === 'training' || view.notePick === 'day' /* all of it to the workout */ || view.noteAdd || view.meeting || view.noteFiles?.length || view.files?.length) return false;
  if (view.confirm || view.renaming || view.fixing || view.replyTo || view.editContext || askedOpen() || ['admin', 'feedback', 'friend', 'together'].includes(view.route) || (/^\s*\//.test(text) && !/^\s*\/(?:note|lock)\b/i.test(text)) || (earthOn() && flightList(text))) return false;
  const locked = Boolean(view.noteLock) || /^\s*\/lock\b/i.test(text), clean = text.replace(/^\s*\/(?:note|lock)\s*/i, '');
  const had = cuts().find((batch) => batch.text === clean);
  if (had) return true; /* pasted twice: the one that waits */
  const units = cutUnits(clean, listed), batch = { id: `cut${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, at: Date.now(), text: clean, state: 'reading', parts: [], ...(listed ? { listed } : {}), ...(locked ? { locked } : {}), ...(view.notePick ? { pick: view.notePick } : {}) };
  const parts = cutParts(batch, units);
  if (parts.length < 2 && (clean.length < CUT_WALL || units.length < 2 || locked || !noteSyncOn() || !navigator.onLine)) return false; /* one note, as always */
  if (view.noteForce !== 'note' && !batch.pick && cutAllTraining(clean, parts)) { if (view.brain) leaveBrain(); view.noteForce = 'training'; return false; } /* all of it training: straight to the log, as always */
  cutList.unshift(batch);
  if (!keepCuts()) { cutList.shift(); view.status = 'This phone is out of room, so your text is still in the box.'; render(); return null; }
  view.cutDone = null; view.cutOpen = '';
  Object.assign(view, { noteForce: null, noteLock: false }); placeForget();
  cutBegin(batch);
  return true;
};

/* ---------- the page ---------- */
const cutKey = (batch, part) => `${batch.id}:${part.from}`;
const cutFind = (key) => { const [id, from] = String(key).split(':'), batch = cuts().find((one) => one.id === id), at = batch ? batch.parts.findIndex((part) => part.from === Number(from)) : -1; return at < 0 ? null : { batch, at, part: batch.parts[at] }; };
// Where a note can be cut in two: at a line, and in a long line at a sentence.
const cutSpots = (batch, part) => {
  const spots = []; let at = part.from;
  for (const raw of batch.text.slice(part.from, part.to).split('\n')) { if (raw.trim()) spots.push(...(raw.length > 160 ? cutSentences(batch.text, at, at + raw.length) : [at])); at += raw.length + 1; }
  return spots;
};
const cutChips = (part, key) => `<div class="notePlaces" role="group" aria-label="Where it goes">${PLACES.map((place) => `<button class="chip" data-cut="place" data-key="${key}" data-place="${place.id}" aria-pressed="${!part.log && part.place === place.id}"><span class="chipFace">${dot(place.id)}${place.name}</span></button>`).join('')}<button class="chip" data-cut="place" data-key="${key}" data-place="log" aria-pressed="${Boolean(part.log)}"><span class="chipFace">${dot('training')}Training log</span></button></div>`;
const cutRow = (batch, part, index) => {
  const key = cutKey(batch, part), open = view.cutOpen === key, words = cutText(batch, part), old = cutOld(batch, part), spots = open ? cutSpots(batch, part) : [], splits = open && view.cutting && spots.length > 1;
  const face = splits ? spots.map((spot, at) => `<span${at ? ` class="cutSpot" role="button" tabindex="0" data-cut="at" data-key="${key}" data-at="${spot}"` : ''}>${esc(batch.text.slice(spot, spots[at + 1] ?? part.to))}</span>`).join('') : esc(words);
  return `<article class="noteRow cutRow${open ? ' open' : ''}${old ? ' old' : ''}">
    <p class="noteText long"${splits ? '' : ` data-cut="open" data-key="${key}"`}>${face}</p>
    <button class="noteMeta" data-cut="open" data-key="${key}" aria-expanded="${open}">${old ? '<span>Already in your mind</span>' : `${dot(part.log ? 'training' : part.place)}<span>${part.log ? 'Training log' : placeOf(part.place).name}</span>${batch.locked ? LOCK : ''}`}</button>
    ${part.ask && !old ? `<div class="cutAsk"><span>Is this training?</span><button class="textBtn" data-cut="place" data-key="${key}" data-place="log">Yes, log it</button><button class="textBtn" data-cut="note" data-key="${key}">No, a note</button></div>` : ''}
    ${open ? `<div class="noteOpened">${splits ? '<p class="noteSaid">Tap where the next note starts</p>' : old ? '' : cutChips(part, key)}<div class="noteActs">${index ? `<button class="textBtn" data-cut="join" data-key="${key}">Join with the one above</button>` : ''}${spots.length > 1 ? `<button class="textBtn" data-cut="split" data-key="${key}" aria-pressed="${Boolean(splits)}">${splits ? 'Done' : 'Split'}</button>` : ''}</div></div>` : ''}
  </article>`;
};
const cutSaid = (many) => `${many} ${many === 1 ? 'note' : 'notes'}`;
const renderIdeas = () => {
  openNotes();
  const list = cuts(), ready = list.filter((batch) => batch.state === 'ready'), count = ready.reduce((sum, batch) => sum + batch.parts.length, 0), all = ready.reduce((sum, batch) => sum + batch.parts.filter((part) => !part.log).length, 0), long = list.reduce((sum, batch) => sum + (batch.text.match(/\S+/g) || []).length, 0);
  const title = !list.length ? 'Nothing waits here' : ready.length ? cutWith(all).replace(/^y/, 'Y') : 'Reading your text';
  return `<main class="page ideasPage"><p class="eyebrow">${list.length ? `<span class="num">${long.toLocaleString('sv-SE')}</span> words, not saved yet` : 'Paste a long text in the box'}</p><h1 class="title">${title}</h1>
    ${list.map((batch) => (batch.state === 'ready' ? batch.parts.map((part, index) => cutRow(batch, part, index)).join('') : `<p class="empty">Finding where each idea starts. Your words stay as you wrote them.</p><div class="noteActs"><button class="textBtn" data-cut="now" data-key="${batch.id}">Don't wait</button></div>`)).join('')}
    ${ready.length ? `<div class="noteActs cutEnd">${ready.some((batch) => batch.byPhone && !batch.locked && !batch.parts.some((part) => part.yours)) && noteSyncOn() ? '<button class="textBtn" data-cut="again">Try again</button>' : ''}${count > ready.length ? '<button class="textBtn" data-cut="one">Keep as one note</button>' : ''}<button class="textBtn" data-cut="box">Back to the box</button></div>` : ''}
  </main>`;
};
const cutLogs = () => cuts().some((batch) => batch.state === 'ready' && batch.parts.some((part) => part.log));
const cutWith = (many) => (many && cutLogs() ? `${cutSaid(many)} and training` : cutLogs() ? 'your training' : cutSaid(many));
// The pill over the box: on the page it saves, on Home it leads here.
const cutPill = () => {
  if (!notesOn() || !cuts().some((batch) => batch.state === 'ready')) return null;
  const many = cutCount(), any = many || cutLogs();
  if (view.route === 'ideas') return { key: 'cut-save', label: any ? `Save ${cutWith(many)}` : 'Done', action: 'ideas-save', dir: 'right' };
  return view.route === 'home' && !view.cutHidden ? { key: 'cut', label: any ? `${cutWith(many)} to save` : 'Your text waits', action: 'ideas-go', dir: 'right' } : null;
};

/* ---------- saving, and taking it back ---------- */
const cutNote = (batch, part, at) => {
  const words = cutText(batch, part), project = batch.listed && PROJECT_SAID.test(words) ? 'Exodia' : '', text = project ? words.replace(PROJECT_SAID, '') : words;
  const note = { id: `${batch.id}-${part.from}`, at, text, place: part.place, topic: topicAt(text, part.place), tags: tagsIn(text), cut: batch.id, moved: true, ...(project ? { project } : {}), ...(batch.locked ? { locked: true } : {}) };
  if (part.place === 'training') { const muscles = musclesIn(text); if (muscles.length) note.muscles = muscles; }
  if (text.length < 300) dateNote(note); /* a day named somewhere in a long text is not the day of all of it */
  const body = needsOf(note).map((one) => one.id); if (body.length) note.body = body;
  if (part.yours) learn(note, part.place);
  return note;
};
const cutTexts = () => { try { const list = JSON.parse(localStorage.getItem(TEXTS_KEY()) || '[]'); return Array.isArray(list) ? list : []; } catch { return []; } };
const cutKeepText = (batches) => {
  let list = [...batches.map(({ id, at, text }) => ({ id, at, text })), ...cutTexts().filter((one) => !batches.some((batch) => batch.id === one.id))];
  while (list.length > 1 && list.reduce((sum, one) => sum + one.text.length, 0) > 300000) list.pop();
  for (; list.length; list = list.slice(0, -1)) try { localStorage.setItem(TEXTS_KEY(), JSON.stringify(list)); return; } catch { /* less of the old ones */ }
};
const cutSave = () => {
  const ready = cuts().filter((batch) => batch.state === 'ready' && cutWhole(batch.text, batch.parts));
  if (!ready.length) return;
  openNotes();
  const now = Date.now(), have = new Set(cutHave()), fresh = [], logs = [];
  for (const batch of ready) for (const part of batch.parts) {
    const words = cutText(batch, part), key = cutSame(words);
    if (part.log) { logs.push(words); continue; }
    if (have.has(key) || notes.some((note) => note.id === `${batch.id}-${part.from}`)) continue; /* here already: closed in the middle of saving, or pasted before */
    have.add(key); fresh.push(cutNote(batch, part, now - fresh.length));
  }
  notes.unshift(...fresh); saveNotes();
  let safe = view.sandbox || !fresh.length; if (!safe) try { safe = localStorage.getItem(NOTES_KEY()).includes(fresh.at(-1).id); } catch { safe = false; }
  if (!safe) { const ids = new Set(fresh.map((note) => note.id)); notes = notes.filter((note) => !ids.has(note.id)); saveNotes(); view.status = 'This phone is out of room. Your text still waits here.'; render(); return; }
  cutKeepText(ready);
  cutList = cutList.filter((batch) => !ready.includes(batch)); keepCuts();
  const done = view.cutDone = { ids: fresh.map((note) => note.id), was: fresh.map((note) => note.text), batches: ready, logs: logs.length };
  if (logs.length) cutLog(done, logs.join('\n\n'), ready);
  view.cutOpen = ''; view.cutting = false; buzz(10);
  if (brainOn() && body3dState !== 'failed') mindGo({ sel: null, note: null, ...(desktopQuery.matches ? { all: true } : {}) });
  else { location.hash = '#/'; setTimeout(() => { view.toast = { kind: 'rep', title: cutDoneSaid(), undo: true, cutBack: true }; clearTimeout(view.toastTimer); view.toastTimer = setTimeout(() => clearToast(), 12000); render(); }, 60); }
};
// The training in it goes the way every pasted training goes; what can't be read waits here again.
const cutLog = (done, text, ready) => {
  const bests = JSON.stringify(state.bests), steps = new Set(undoSteps);
  runImport(text, `Training in your text: ${text.slice(0, 100)}`, () => {
    done.failed = true;
    if (done.back) return;
    cuts().unshift(...ready.map((batch) => ({ ...batch, parts: batch.parts })).filter((batch) => batch.parts.some((part) => part.log))); keepCuts();
  }).then(() => { done.training = { steps: undoSteps.filter((step) => !steps.has(step)), bests, after: JSON.stringify(state.bests) }; if (done.back) cutUnlog(done); });
};
const cutUnlog = ({ training }) => {
  if (!training) return;
  while (undoSteps.length && training.steps.includes(undoSteps.at(-1))) undoStep();
  if (training.bests && JSON.stringify(state.bests) === training.after) { state.bests = JSON.parse(training.bests); save(); }
  training.steps = []; clearToast();
};
const cutBack = () => {
  const done = view.cutDone;
  if (!done || done.back) return;
  done.back = true;
  const ids = new Map(done.ids.map((id, index) => [id, done.was[index]]));
  notes = notes.filter((note) => !(ids.has(note.id) && note.text === ids.get(note.id) && !note.lines?.length && !note.files?.length)); /* one you wrote in since is yours */
  saveNotes(); cutUnlog(done);
  for (const batch of [...done.batches].reverse()) if (!cuts().some((one) => one.id === batch.id)) cutList.unshift(batch);
  keepCuts();
  if (view.brain) { view.brain.note = null; beadsNow(); syncBrainList(); }
};
const cutDoneSaid = () => `${cutSaid(view.cutDone.ids.length)} saved${view.cutDone.logs ? ', training to your log' : ''}`;
// On top of Newest in Mind, right after saving.
const cutLine = () => { const done = view.cutDone; return !done ? '' : done.back ? '<p class="bnSaid cutSaid">Taken back. <button data-cut="go">See your text</button></p>' : `<p class="bnSaid cutSaid">${cutDoneSaid()}. <button data-cut="undo">Undo</button></p>`; };
// Under a note that came out of a longer text, on the phone that has it.
const cutTold = (note) => (note.cut && cutTexts().some((one) => one.id === note.cut) ? `<p class="noteSaid">From a longer text. <button class="noteBack" data-cut="copy" data-key="${esc(note.cut)}">Copy all of it</button></p>` : '');

document.addEventListener('click', (event) => {
  const back = view.toast?.cutBack && event.target.closest?.('[data-action="undo-change"]'), pill = event.target.closest?.('[data-action="ideas-save"], [data-action="ideas-go"]'), hit = event.target.closest?.('[data-cut]');
  if (!back && !pill && !hit) return;
  if (hit && getSelection()?.isCollapsed === false && hit.matches('p')) return; /* you are picking words */
  event.preventDefault(); event.stopImmediatePropagation();
  if (back) { cutBack(); view.toast = null; render(); return; }
  if (pill) { if (pill.dataset.action === 'ideas-save') cutSave(); else cutPage(); return; }
  const { cut, key, place, at } = hit.dataset;
  if (cut === 'undo') { cutBack(); return; }
  if (cut === 'go') { cutPage(); return; }
  if (cut === 'copy') { const one = cutTexts().find((kept) => kept.id === key); if (one) navigator.clipboard?.writeText(one.text).then(() => { hit.textContent = 'Copied'; }, () => {}); return; }
  if (cut === 'now') { const batch = cuts().find((one) => one.id === key); if (batch) cutReady(batch, cutPhone(batch)); return; }
  if (cut === 'again') { for (const batch of cuts()) if (batch.state === 'ready' && batch.byPhone && !batch.locked) { batch.state = 'reading'; cutBegin(batch); } view.cutOpen = ''; keepCuts(); render(); scrollPage(0); return; }
  if (cut === 'one') { for (const batch of cuts()) if (batch.state === 'ready') batch.parts = [{ from: batch.parts[0].from, to: batch.parts.at(-1).to, place: cutGoes(batch, batch.text, '') }]; view.cutOpen = ''; keepCuts(); render(); scrollPage(0); return; }
  if (cut === 'box') { const waits = cuts().filter((batch) => batch.state === 'ready'); view.draft = [...waits.map((batch) => batch.text), view.draft].filter((words) => words.trim()).join('\n\n'); cutList = cutList.filter((batch) => !waits.includes(batch)); keepDraft(); keepCuts(); view.composer = true; if (typeof view.sheetH !== 'number') view.sheetH = SHEET_SMALL; location.hash = '#/'; return; }
  const found = cutFind(key);
  if (!found) return;
  const { batch, part, at: index } = found;
  if (cut === 'open') { const opens = view.cutOpen !== key; view.cutOpen = opens ? key : ''; view.cutting = false; render(); if (opens) growIn(document.querySelector('.cutRow.open .noteOpened')); return; }
  if (cut === 'place') { delete part.ask; delete part.log; if (place === 'log') part.log = true; else Object.assign(part, { place, yours: true }); }
  else if (cut === 'note') delete part.ask;
  else if (cut === 'split') view.cutting = !view.cutting;
  else if (cut === 'join' && index) { const above = batch.parts[index - 1]; above.to = part.to; if (above.log !== part.log) delete above.log; batch.parts.splice(index, 1); view.cutOpen = cutKey(batch, above); view.cutting = false; }
  else if (cut === 'at') { const from = Number(at); batch.parts.splice(index + 1, 0, { from, to: part.to, place: cutGoes(batch, batch.text.slice(from, part.to).trim(), '') }); part.to = from; view.cutting = false; }
  keepCuts(); render();
}, true);
document.addEventListener('keydown', (event) => { if ((event.key === 'Enter' || event.key === ' ') && event.target.matches?.('.cutSpot')) { event.preventDefault(); event.target.click(); } });
/* closed while the AI read it: it is read again, as soon as Exodia knows whose phone this is; after a while without that, on the phone */
const cutResume = (tries = 0) => {
  if (notesOn() && (noteSyncOn() || !navigator.onLine || tries > 12)) { for (const batch of cuts()) if (batch.state === 'reading') cutBegin(batch); } else if (tries < 40) setTimeout(cutResume, 1000, tries + 1);
};
setTimeout(cutResume, 800);

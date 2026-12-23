'use strict';
// Notes that understand what you say: corrections, dates from and to, one to-do it could lead to, what it asks of your body.

/* ---------- said out loud, written down as you meant it ---------- */
const MONTH_SAID = '(?:jan(?:uary|uari)?|feb(?:ruary|ruari)?|mar(?:ch|s)?|apr(?:il)?|ma[jy]|jun[ei]?|jul[yi]?|aug(?:usti?)?|sep(?:tember)?|o[ck]t(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const DATE_SAID = `(?<![\\p{L}\\p{N}])(?:(?:the|den)\\s+)?(?:\\d{1,2}(?:st|nd|rd|th|:?[ea])?(?:\\s+of)?\\s+${MONTH_SAID}|${MONTH_SAID}\\s+\\d{1,2}(?:st|nd|rd|th)?)(?![\\p{L}\\p{N}])(?!(?<=may)\\s+(?:be|help|have|not|take|need|work|also|want|come|get|go|do|make|cause)\\b)`;
const DAY_SAID = '(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow|today|tonight|måndag|tisdag|onsdag|torsdag|fredag|lördag|söndag|imorgon|ikväll)';
const TIME_SAID = '(?:[01]?\\d|2[0-3])[:.][0-5]\\d';
const SORRY = '(?:oh|no|nej|wait|vänta|eh)?[\\s,.]*(?:sorry|no wait|wait no|wait|i mean|i meant|scratch that|correction|förlåt|jag menar|nej vänta)(?:[\\s,.]+(?:i mean|i meant|it\'s|its|jag menar|det är))?';
// A correction swaps like for like: a date for a date, a time for a time, a number for a number, a name for a name.
// Anything else ("she said sorry") stays exactly as it was.
const asMeant = (text) => {
  let clean = text;
  for (const kind of [DATE_SAID, DAY_SAID, TIME_SAID, '\\d+(?:[.,]\\d+)?\\s?(?:k|kr|kg|km|min|people|kronor)?(?![\\p{L}\\p{N}])']) clean = clean.replace(new RegExp(`(?<![\\p{L}\\p{N}])(?:${kind})[\\s,.…-]+${SORRY}[\\s,.…-]+(?=(?:${kind})(?![\\p{L}\\p{N}]))`, 'giu'), '');
  return clean.replace(new RegExp(`(?<=[\\p{L}\\d,]\\s)(\\p{L}{2,})[\\s,.…-]+${SORRY}[\\s,.…-]+(?=(\\p{L}{2,}))`, 'giu'), (all, one, two) => (/^\p{Lu}\p{Ll}/u.test(one) && /^\p{Lu}\p{Ll}/u.test(two) ? '' : all));
};
const TO_NOTES = /^(?:(?:please|can you|could you)\s+)?(?:add|save|put|write)\s+(?:(?:this|that|it)\s+)?(?:(?:down\s+)?(?:to|in|into))\s+(?:my\s+)?notes?\b[\s:.,-]*(?:that\s+)?|^(?:lägg|skriv|spara)\s+(?:till\s+)?(?:(?:det|detta)\s+)?i\s+(?:mina\s+)?anteckningar\b[\s:.,-]*(?:att\s+)?/i;
const asSaid = (text) => {
  let clean = text.replace(TO_NOTES, '');
  clean = clean.replace(/[\s,]*(?<![\p{L}\p{N}])(?:um+|uh+|erm|uhm|hmm+|öh+|ehm)(?![\p{L}\p{N}])[,…]?/giu, '');
  clean = asMeant(clean);
  clean = clean.replace(/(^|[.!?]\s+)(?:(?:yeah|yep|okay|ok|so|well|alright)(?:\s*[.,!]\s*|$))+/gi, '$1').replace(/\s+([,.!?])/g, '$1').replace(/([.,])\s*\1+(?=\s|$)/g, '$1').trim();
  return clean || text.trim();
};

/* ---------- from when to when ---------- */
const MONTH_KEYS = ['jan', 'feb', 'mar', 'apr', 'ma[jy]', 'jun', 'jul', 'aug', 'sep', 'o[ck]t', 'nov', 'dec'];
const spanIn = (text) => {
  /* "9-24 May" is two dates sharing a month */
  const whole = String(text).replace(new RegExp(`(?<![\\d:.])(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:-|–|to|till|until)\\s*(\\d{1,2}(?:st|nd|rd|th)?(?:\\s+of)?\\s+(${MONTH_SAID}))(?![\\p{L}])`, 'giu'), '$1 $3 to $2');
  const found = [...whole.matchAll(new RegExp(`(${DATE_SAID})(?:[\\s,]+(?:at\\s+|kl\\.?\\s*|from\\s+)?(${TIME_SAID})(\\s*(?:pm\\b|in the (?:evening|afternoon)|på kvällen))?)?`, 'giu'))].map((hit) => {
    const said = hit[1].toLowerCase(), day = new Date(); day.setHours(0, 0, 0, 0);
    day.setDate(1); day.setMonth(MONTH_KEYS.findIndex((key) => new RegExp(`(?<!\\p{L})${key}`, 'u').test(said)), Number(said.match(/\d+/)[0]));
    const [hour, minute] = (hit[2] || '').split(/[:.]/).map(Number);
    return { at: day, key: `${day.getMonth()}-${day.getDate()}`, time: hit[2] ? [hit[3] && hour < 12 ? hour + 12 : hour, minute] : null, from: hit.index, to: hit.index + hit[0].length };
  });
  const [first] = found, last = found.find((one) => one.key !== first.key);
  if (!last) return null;
  const between = whole.slice(first.to, last.from), before = whole.slice(0, first.from);
  if (!/^\s*(?:to|till|until|through|-|–|and ends?)\s*(?:the\s+)?$/i.test(between) && !(/\b(starts?|from|begins?|börjar|från)\b/i.test(before) && /\b(ends?|to|until|till|slutar)\b/i.test(between))) return null;
  const from = new Date(first.at), to = new Date(last.at), timeOf = (key) => found.find((one) => one.key === key && one.time)?.time;
  if (to < from) to.setFullYear(to.getFullYear() + 1);
  if (to < new Date(Date.now() - DAY)) { from.setFullYear(from.getFullYear() + 1); to.setFullYear(to.getFullYear() + 1); }
  if (to - from > 200 * DAY) return null;
  const start = timeOf(first.key), end = timeOf(last.key);
  if (start) from.setHours(...start); if (end) to.setHours(...end);
  return { from: from.getTime(), to: to.getTime(), timed: Boolean(start), timedTo: Boolean(end) };
};
// Puts the days a note is about on it; call after its words change.
const dateNote = (note) => {
  if (note.dueOk !== undefined) { if (note.dueOk === dueSaid(note.text)) return; delete note.dueOk; } /* the day you set stays until the words about it change */
  const span = spanIn(note.text), due = span ? null : dueIn(note.text);
  if (note.under && !span && !due) return; /* a to-do that came from a note keeps that note's days */
  if (!span && !due && note.from && !note.dated) return; /* the days came with the note, not from its words */
  for (const key of ['due', 'timed', 'until', 'timedTo', 'from', 'to', 'dated', 'dayBy']) delete note[key];
  if ((span || due) && tripDates(note.text).some((one) => one.iso < todayIso() && /\d{4}/.test(note.text.slice(one.index, one.end)))) return; /* a day with its year, already gone */
  if (span || due) note.dated = true;
  if (span) Object.assign(note, { due: span.from, until: span.to, timed: span.timed, timedTo: span.timedTo }); else if (due) Object.assign(note, { due: due.at, timed: due.timed });
};
const planText = (note) => { const one = (at, timed) => `${shortDay(at)}${timed ? ` ${clock(at)}` : ''}`; return `${one(note.due, note.timed)} to ${one(note.until, note.timedTo)}`; };
const daysApart = (one, two) => Math.round((new Date(two).setHours(0, 0, 0, 0) - new Date(one).setHours(0, 0, 0, 0)) / DAY);
const awayText = (at) => { const days = daysApart(Date.now(), at); return days < 0 ? 'Started' : days === 0 ? 'Starts today' : days === 1 ? 'Starts tomorrow' : days < 21 ? `Starts in ${days} days` : days < 90 ? `Starts in ${Math.round(days / 7)} weeks` : `Starts in ${Math.round(days / 30.4)} months`; };

// A long note said in a few words: its first sentence without the days and the "I have".
const shortOf = (note) => {
  const first = note.text.split(/[.!?\n]/)[0].replace(new RegExp(`[\\s,]*(?:(?<!\\p{L})(?:on|from|to|till|until|between|and|den|från|-|–)\\s+)*(?:\\d{1,2}\\s*(?:-|–|to|till)\\s*)?(?:${DATE_SAID})(?:\\s+${TIME_SAID})?`, 'giu'), '').replace(/^[^\p{L}\p{N}]+/u, '').replace(/^(?:so\s+)?(?:i have|i've got|i got|there(?:'s| is)|jag har|det är|we have)\s+(?:an?\s+|the\s+|en\s+|ett\s+)?/i, '').trim();
  const words = first.split(/,|\b(?:need to|must|måste)\b/)[0].split(/\s+/).slice(0, 5).join(' ').replace(/(?:[,\s]+(?:with|in|at|on|and|the|a|for|to|med|i|på|och))*[,\s]*$/i, '');
  return words ? words[0].toUpperCase() + words.slice(1) : note.text.slice(0, 30);
};

/* ---------- one to-do it could lead to ---------- */
const NEXT_SAID = /\b(?:need to|have to|has to|got to|gotta|get to|must|should|remember to|don'?t forget to|måste|behöver|ska komma ihåg att)\s+((?:notify|tell|inform|let|email|mail|call|book|ask|buy|pack|order|renew|pay|send|check|sign|cancel|get|meddela|ring|boka|fråga|köp|packa|beställ|betala|skicka)\s+[^.,;!?\n]{2,48})/i;
const workDays = (from, to) => { let days = 0; for (const day = new Date(from); day <= to && days < 9; day.setDate(day.getDate() + 1)) if (day.getDay() % 6) days += 1; return days; };
const nextStep = (note) => {
  if (!note || note.done || note.meeting || note.under || note.nextNo || (note.place === 'todo' && !note.until)) return null;
  const said = fullText(note).match(NEXT_SAID)?.[1].replace(/\s+(?:so|and|because|och|så)\s.*$/i, '').trim();
  let text = said ? said[0].toUpperCase() + said.slice(1) : note.next || '';
  /* away for two working days or more: work wants to know */
  const others = note.tags.some((tag) => tag.kind === 'person' && fold(note.text).startsWith(tag.id)) && !/\b(i|we|my|our|jag|vi)\b/i.test(note.text);
  if (!text && !others && note.until && note.until > Date.now() && note.place !== 'work' && workDays(note.due, note.until) > 1) text = /[åäö]|\b(jag|och|till)\b/i.test(note.text) && /\b(jag|och|är|till|från)\b/i.test(note.text) ? 'Meddela jobbet' : 'Notify work';
  if (!text || notes.some((one) => one.under === note.id && fold(one.text) === fold(text))) return null;
  return text;
};
const addNext = (note) => {
  const text = nextStep(note);
  if (!text) return null;
  const made = { id: newId(), at: Date.now(), text, place: 'todo', topic: '', tags: note.tags.filter((tag) => tag.kind === 'person'), under: note.id, own: true, ...(note.due ? { due: note.due, timed: false } : {}), ...(note.locked ? { locked: true } : {}) };
  notes.unshift(made); note.nextDone = made.id;
  saveNotes();
  return made;
};
// The same row before and after the tap, so nothing jumps.
const nextRow = (note, quiet = false) => {
  const made = notes.find((one) => one.id === note.nextDone), text = made ? made.text : nextStep(note);
  if (!text) return '';
  return `<div class="nextRow"><button class="nextAdd${made ? ' on' : ''}" data-action="${made ? 'note-next-back' : 'note-next'}" data-id="${note.id}" aria-pressed="${Boolean(made)}"><span class="nextDot">${made ? ICONS.check : ICONS.plus}</span><span>${esc(text)}</span><span class="nextSay">${made ? 'In To do' : 'Add to To do'}</span></button>${quiet && !made ? `<button class="nextNo" data-action="note-next-no" data-id="${note.id}" aria-label="Don’t suggest this">${ICONS.close || '×'}</button>` : ''}</div>`;
};

/* ---------- what it asks of your body ---------- */
const NEEDS = {
  run: ['Running', /\b(run|ran|runs|running|sprang|springa|löpning)\b/], pack: ['Walking with a pack', /\b(backpacks?|rucksack|ruck\w*|heavy pack|ryggsäck\w*|packning)\b/],
  sleep: ['Sleep', /\b(sleep|slept|sömn|sova)\b/], endurance: ['Endurance', /\b(endurance|stamina|kondition|uthållighet)\b/], strength: ['Strength', /\b(lift(?:ed|ing|s)?|strength|stronger|strong|styrka|starkare|lyfte)\b/]
};
const HARD = /\b(hard|harder|hardest|challenge\w*|tough\w*|worst|prepare|ready for|train for|weak\w*|svår\w*|jobbig\w*|tuff\w*|förbereda)\b/;
// Only for something coming up: what it takes, and which of it you called hard.
const needsOf = (note) => {
  if (!note.due || (note.place === 'training' && !note.until)) return [];
  const parts = fold([fullText(note), ...seenNotes().filter((one) => one.under === note.id).map((one) => one.text)].join('. ')).split(/[.!?\n]+/), out = [];
  for (const [id, [name, said]] of Object.entries(NEEDS)) {
    const here = parts.filter((part) => said.test(part));
    if (here.length) out.push({ id, name, hard: here.some((part) => HARD.test(part)), mark: id === 'run' ? here.join(' ').match(/(\d+(?:[.,]\d+)?)\s*(?:km|k|kilomet(?:er|re)s?)\b.{0,12}?(?:(under|in|på)\s+)?(\d{2,3})\s*min/) : null });
  }
  return out.length > 1 || out.some((one) => one.hard) ? out.sort((one, two) => two.hard - one.hard) : [];
};

/* ---------- everything on the same topic, folded ---------- */
const topicGroups = (note) => {
  const below = seenNotes().filter((one) => one.under === note.id), kids = below.filter((one) => one.place === 'todo'), source = note.under && seenNotes().find((one) => one.id === note.under);
  const close = [...new Set([...below.filter((one) => one.place !== 'todo'), ...relatedTo(note, 8)])].filter((one) => !kids.includes(one) && one !== source), needs = needsOf(note);
  return [
    source && ['from', 'Comes from', 1, noteMini(source)],
    kids.length && ['todo', 'To do', kids.length, kids.map((one) => noteMini(one)).join('')],
    needs.length && ['body', 'For your body', needs.length, needs.map((one) => `<p class="needRow"><span>${one.name}</span><span class="noteTime num">${one.mark ? `${one.mark[1]} km ${one.mark[2] ? 'under' : 'in'} ${one.mark[3]} min` : one.hard ? '<b class="noteDue">Hardest</b>' : ''}</span></p>`).join('')],
    close.length && ['notes', 'Other notes', close.length, close.map((one) => noteMini(one)).join('')]
  ].filter(Boolean);
};
const topicFolds = (note) => {
  const groups = topicGroups(note);
  return groups.length ? `<p class="section">Same topic</p>${groups.map(([id, name, count, inside]) => { const open = view.topicOpen === `${note.id}|${id}`; return `<div class="topicFold${open ? ' open' : ''}"><button class="topicHead" data-action="note-topic" data-id="${note.id}" data-group="${id}" aria-expanded="${open}"><span>${name}</span><span class="topicCount num">${count}</span>${ICONS.chevRight}</button>${open ? `<div class="topicIn">${inside}</div>` : ''}</div>`; }).join('')}` : '';
};

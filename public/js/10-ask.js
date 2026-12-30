'use strict';
// Questions answered on the phone from the log, and search.

// Simple weight and reps questions about one lift, answered on the phone from the log, no AI: "most reps on 100 kg
// bench", "best 100kg bench", "heaviest bench for 5", "best bench" (estimated 1RM), "first 100 kg bench". Each day
// shows its matching sets, best first. Anything else (null) goes to the AI search.
const searchAnswer = (query) => {
  const text = query.toLowerCase().replace(/\s+/g, ' ').trim().replace(/\bbenched\b/g, 'bench').replace(/\bsquatted\b/g, 'squat').replace(/\bdeadlifted\b/g, 'deadlift');
  const lifts = searchLifts(text);
  if (lifts.length !== 1) return null;
  const [lift] = lifts;
  const { kgs, reps } = searchNumbers(text);
  if (kgs.length > 1 || reps.length > 1) return null;
  const [kg] = kgs;
  const [rep] = reps;
  const best = /\b(best|max|maximum|most|top|pr|prs|record|heaviest|strongest|biggest|highest)\b|personal best/.test(text);
  const first = /\b(first|earliest)\b/.test(text);
  const latest = /\b(last|latest|recent|newest)\b/.test(text);
  const e1rm = /\be1rm\b|\b1\s?rm\b|one rep max|estimated|\best\b/.test(text);
  if (!best && !first && !latest && !e1rm && kg === undefined && rep === undefined) return null;
  // Words this can't answer (dates, people, feelings) go to the AI.
  const known = /\b(best|max|maximum|most|top|set|sets|pr|prs|record|records|heaviest|strongest|biggest|highest|personal|first|earliest|last|latest|recent|newest|e1rm|1rm|rm|one|rep|reps|estimated|est|kg|kgs|kilo|kilos|x|for|on|at|with|my|the|a|of|in|what|whats|is|was|were|did|i|how|many|much|weight|ever|time|when|single|double|triple|all|lift|lifted|done|do)\b/g;
  const left = [lift.toLowerCase(), ...(libraryEntry(lift)?.aliases || [])].sort((one, two) => two.length - one.length).reduce((rest, alias) => rest.replace(new RegExp(`(^|[^a-z])${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z])`, 'g'), ' '), text.replace(/['’]/g, ''))
    .replace(/\be1rm\b|\b1\s?rm\b/g, ' ').replace(/\d+(?:[.,]\d+)?/g, ' ').replace(known, ' ').replace(/[^a-z]+/g, ' ').trim();
  if (left) return null;
  const sets = [];
  for (const session of state.sessions) {
    for (const exercise of session.exercises) {
      if (exercise.name !== lift) continue;
      for (const set of validSets(exercise)) {
        if (set.warmup) continue;
        const [weight, count] = [Number(set.kg) || 0, Number(set.reps)];
        if (first || latest ? (kg !== undefined && weight < kg) || (rep !== undefined && count < rep) : (kg !== undefined && weight !== kg) || (rep !== undefined && kg !== undefined && count !== rep) || (rep !== undefined && kg === undefined && count < rep)) continue;
        sets.push({ date: session.date, name: exercise.name, set, weight, count, est: setValue(exercise.name, set) });
      }
    }
  }
  const kgText = (value) => `${value} kg`;
  // What it ranks by: the date (first, latest), the reps at one weight, the weight for some reps, or the estimate.
  const repsAsked = /\b(most|max|maximum) reps\b|how many reps/.test(text) || (isBodyweightLift(lift) && !e1rm && rep === undefined);
  const mode = first ? 'first' : latest ? 'latest' : (kg !== undefined || repsAsked) && rep === undefined ? 'reps' : rep !== undefined && kg === undefined ? 'weight' : kg !== undefined ? 'latest' : e1rm || !/\b(heaviest|most weight|top set|top)\b/.test(text) ? 'est' : 'weight';
  const rank = {
    first: (one, two) => one.date.localeCompare(two.date) || two.weight - one.weight,
    latest: (one, two) => two.date.localeCompare(one.date) || two.weight - one.weight,
    reps: (one, two) => two.count - one.count || two.est - one.est || two.date.localeCompare(one.date),
    weight: (one, two) => two.weight - one.weight || two.count - one.count || two.date.localeCompare(one.date),
    est: (one, two) => two.est - one.est || two.weight - one.weight || two.date.localeCompare(one.date)
  }[mode];
  sets.sort(rank);
  const label = {
    first: `First ${kg !== undefined ? kgText(kg) : 'sets'}${rep !== undefined ? ` for ${rep}` : ''}`,
    latest: `Latest ${kg !== undefined ? kgText(kg) : 'sets'}${rep !== undefined ? ` × ${rep}` : ''}`,
    reps: kg !== undefined ? `Most reps at ${kgText(kg)}` : 'Most reps',
    weight: rep !== undefined ? `Heaviest for ${rep}+ ${rep === 1 ? 'rep' : 'reps'}` : 'Heaviest sets',
    est: 'Best e1RM'
  }[mode];
  // One row per day, in the order of that day's best set; the day's other matching sets follow it.
  const days = [];
  for (const one of sets) {
    const day = days.find((item) => item.date === one.date);
    if (day) day.sets.push(one);
    else days.push({ date: one.date, sets: [one] });
  }
  const setText = (one) => `${one.weight} × ${one.count}`;
  const rows = days.slice(0, 8).map((day) => ({
    date: day.date,
    line: `${lift} ${day.sets.slice(0, mode === 'est' || mode === 'weight' ? 1 : 3).map(setText).join(', ')}${day.sets.length > 3 && mode !== 'est' && mode !== 'weight' ? ' …' : ''}${mode === 'est' || mode === 'weight' ? ` · est. ${Math.round(day.sets[0].est)} kg` : ''}`
  }));
  return { label: `${label} · ${lift}`, rows };
};

const searchLocal = (query) => {
  const text = query.toLowerCase();
  const wanted = searchLifts(text);
  const { kgs, reps } = searchNumbers(text);
  const wantsPr = /\bprs?\b|record|personal best/.test(text);
  const wantsTop = /\btop\b|heaviest/.test(text);
  const dayMonth = text.match(/(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/) || text.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*(\d{1,2})\b/);
  const month = MONTHS.findIndex((name) => new RegExp(`\\b${name}`).test(text));
  const year = text.match(/\b(19|20)\d{2}\b/)?.[0];
  const weekday = WEEKDAYS.findIndex((name) => new RegExp(`\\b${name}[a-z]*day\\b|\\b${name}\\b`).test(text));
  const results = [];
  const noteWords = text.split(/[^\p{L}\p{N}]+/u).filter((word) => word.length >= 3 && !MONTHS.some((name) => word.startsWith(name)) && !WEEKDAYS.some((name) => word.startsWith(name)));
  for (const session of sortedSessions()) {
    const date = parseIso(session.date);
    if (year && session.date.slice(0, 4) !== year) continue;
    if (month !== -1 && date.getMonth() !== month) continue;
    if (dayMonth && date.getDate() !== Number(dayMonth[1].match(/\d/) ? dayMonth[1] : dayMonth[2])) continue;
    if (weekday !== -1 && date.getDay() !== weekday) continue;
    let best = null;
    const lifting = wanted.length || kgs.length || reps.length || wantsPr;
    for (const exercise of lifting ? session.exercises : []) {
      if (wanted.length && !wanted.includes(exercise.name)) continue;
      const top = bestSet(session, exercise);
      for (const set of validSets(exercise)) {
        let score = (wanted.length ? 3 : 0) + (set === top ? 0.5 : 0);
        if (kgs.length && !kgs.includes(Number(set.kg))) continue;
        if (kgs.length) score += 4;
        if (reps.length && reps.includes(Number(set.reps))) score += 2;
        else if (reps.length && !kgs.length) continue;
        const kind = prKind(exercise.name, session.date, set);
        if (wantsPr && !kind && !kgs.length) continue;
        if (wantsPr && kind) score += 3;
        if (wantsTop && set === top) score += 1;
        if (!best || score > best.score) best = { score, line: `${exercise.name} ${set.kg} × ${set.reps}${kind === 'max' ? ' · 1RM PR' : kind ? ' · PR' : ''}` };
      }
    }
    const dated = year || month !== -1 || dayMonth || weekday !== -1;
    const words = `${session.label || ''} ${dayKind(session)}`.toLowerCase();
    /* "walk", "walking" and "promenad" find the same days, also when you trained too */
    const moved = !best && !lifting && text.trim().length >= 3 ? cardioParts(session).filter((part) => part.name.toLowerCase() === movementName(text).toLowerCase()) : [];
    if (moved.length) best = { score: 1, line: moved.map((part) => `${part.name} ${cardioAmount(part)}`).join(' · ') };
    if (!best && !lifting && (dated || words.includes(text.trim()))) best = { score: 1, line: topSets(session).slice(0, 2).map(({ name, set }) => `${name} ${set.kg} × ${set.reps}`).join(' · ') || dayKind(session) };
    // Notes count too (Marcus, 29 Nov: search anything): every word of the search found in the day's note.
    if (!best && session.note && noteWords.length && noteWords.every((word) => session.note.toLowerCase().includes(word))) best = { score: 1, line: `“${session.note.replace(/\s+/g, ' ').slice(0, 70)}${session.note.length > 70 ? '…' : ''}”` };
    if (best) results.push({ date: session.date, ...best });
  }
  return results.sort((first, second) => second.score - first.score || second.date.localeCompare(first.date)).slice(0, 8);
};

const WEEKDAY_SHORT = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });
const searchIndexLine = (session) => `${session.date} ${WEEKDAY_SHORT.format(parseIso(session.date))}${session.label ? ` "${session.label}"` : ''}: ${session.exercises.map((exercise) => {
    const sets = validSets(exercise);
    const top = sets.filter((set) => !set.warmup).sort((one, two) => Number(two.kg) - Number(one.kg) || Number(two.reps) - Number(one.reps))[0]; /* the heaviest: what the search is told a top set is */
    const prs = sets.filter((set) => prKind(exercise.name, session.date, set));
    return `${exercise.name} ${sets.length} sets, top ${top ? `${top.kg}x${top.reps}` : '-'}${prs.length ? `, PR ${prs.map((set) => `${set.kg}x${set.reps}`).join(' ')}` : ''}`;
  }).join('; ')}${session.cardio ? `; cardio ${session.cardio} min` : ''}${session.note ? `; note "${session.note.replace(/\s+/g, ' ').slice(0, 160)}"` : ''}`;
/* Only as many days as fit: the newest first, and none worked out that would be cut away. */
const searchIndex = () => remember('searchIndex', () => {
  let text = '';
  for (const session of sortedSessions()) {
    if (!session.exercises.length && !session.cardio && !session.note) continue;
    text += `${text ? '\n' : ''}${searchIndexLine(session)}`;
    if (text.length >= 16000) break;
  }
  return text.slice(0, 16000);
});

let searchTimer = 0;
let searchSeq = 0;
document.addEventListener('focusin', (event) => {
  if (event.target.id === 'search') holdSearchRoom(true);
});
document.addEventListener('focusout', (event) => {
  if (event.target.id === 'search' && !view.search.query.trim()) holdSearchRoom(false);
});

// Rows already on screen stay still; only a day that wasn't there a moment ago fades in.
let searchShown = new Set();
const searchRow = (item) => `<button class="searchRow${searchShown.has(item.date) ? '' : ' fresh'}" data-action="jump-session" data-date="${item.date}"><span class="searchTop"><span>${dayLabel(item.date)}</span><span class="searchKind">${esc(dayKind(sessionFor(item.date)))}</span></span><span class="searchLine">${esc(item.line)}</span></button>`;
const searchResults = () => {
  const { local, ai, loading, answer } = view.search;
  if (answer) return answer.rows.filter((item) => sessionFor(item.date)).map(searchRow).join('') || '<p class="searchNote">Nothing found.</p>';
  const seen = new Set();
  // What's found on the phone stays where it is; the AI's extra days join below it, so nothing moves under the finger.
  const rows = [...local, ...ai.map((item) => ({ date: item.date, line: item.why }))].filter((item) => sessionFor(item.date) && !seen.has(item.date) && seen.add(item.date));
  return `${rows.map(searchRow).join('')}${loading ? '<p class="searchNote">Searching with AI…</p>' : rows.length ? '' : '<p class="searchNote">Nothing found.</p>'}`;
};

/* the names are kept until the log changes: a PR is looked up through every day before it, half of what opening the menu took on a long log */
const recentName = (session) => remember(`recentName|${session.date}|${view.kgAsk ? `${view.kgAsk.name}|${view.kgAsk.date}|${view.kgAsk.kg}` : ''}`, () => esc(dayName(session)));
const recentRows = () => sortedSessions().slice(0, 8).map((session) => ({ session, name: recentName(session) })).map(({ session, name }) => `<button class="drawerRow" data-action="jump-session" data-date="${session.date}"><span class="dayName" title="${name}">${name}</span><span class="muted">${['Today', 'Yesterday'].includes(dayLabel(session.date)) ? dayLabel(session.date) : parseIso(session.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(session.date.slice(0, 4) === todayIso().slice(0, 4) ? {} : { year: '2-digit' }) })}</span></button>`).join('') || '<p class="drawerRow muted">None yet</p>';

const drawerList = () => (view.search.query.trim() ? `<p class="drawerLabel">${esc(view.search.answer?.label || 'Results')}</p>${searchResults()}` : `<p class="drawerLabel">Recent sessions</p>${recentRows()}`);

const paintSearch = () => {
  const list = document.getElementById('drawerList');
  if (!list) return;
  list.innerHTML = drawerList();
  searchShown = new Set([...list.querySelectorAll('.searchRow')].map((row) => row.dataset.date));
};
// While you search, the list under the field never gets shorter than it was when you started: a shorter list would
// pull the scrolled menu down, and the field with it, as you type.
const holdSearchRoom = (on) => {
  const list = document.getElementById('drawerList');
  view.search.room = on && list ? Math.max(view.search.room || 0, list.offsetHeight) : 0;
  if (list) list.style.minHeight = view.search.room ? `${view.search.room}px` : '';
};

// /search in the box (Marcus, 29 Nov): the same search as the field over Recent sessions (the phone first, then the AI),
// opened where it shows: the sidebar on a computer, the menu on a phone.
const searchFor = (query) => {
  view.search.query = query;
  view.search.answer = query.trim() ? searchAnswer(query) : null;
  view.search.local = query.trim() && !view.search.answer ? searchLocal(query) : [];
  view.search.ai = [];
  view.search.loading = false;
  searchSeq += 1;
  clearTimeout(searchTimer);
  if (query.trim().length >= 3 && !view.search.answer) searchTimer = setTimeout(runAiSearch, 60);
};
const runAiSearch = () => {
  const query = view.search.query.trim();
  // Answered from the log on the phone: no AI needed.
  if (query.length < 3 || !navigator.onLine || view.search.answer) return;
  const seq = ++searchSeq;
  view.search.loading = true;
  paintSearch();
  fetch('/api/search', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ query, index: searchIndex(), today: todayIso() }) })
    .then((response) => response.json())
    .catch(() => ({}))
    .then((body) => {
      if (seq !== searchSeq) return;
      view.search.ai = Array.isArray(body.results) ? body.results : [];
      view.search.loading = false;
      paintSearch();
    });
};

/* the hand of the logo as a line, like the other icons in the menu */
const MISSION_ICON = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 11V5.5a1.6 1.6 0 0 1 3.2 0V3.8a1.8 1.8 0 0 1 3.6 0v1.7a1.6 1.6 0 0 1 3.2 0V11c1.5.4 3 .1 4.5-.9-1.3 1.5-1.9 3-2.2 4.8-.7 4.2-3.4 7.1-7.3 7.1s-6.6-2.9-7.3-7.1C4.4 13.1 3.8 11.6 2.5 10.1c1.5 1 3 1.3 4.5.9z"/><circle cx="12" cy="15.5" r="1.6"/></svg>';
const drawerContent = () => {
  const history = exodiaHistory();
  return `${[['home', 'Home', ICONS.home], ...(brainOn() ? [['mind', 'Mind', DOORS.brain[1]]] : []), ...(musicOn() ? [['music', 'Music', MUSIC_ICON.replace('width="20" height="20"', 'width="22" height="22"')]] : []), ['trends', 'Trends', ICONS.trends.replace('width="24" height="24"', 'width="22" height="22"')], ['import', 'Add your data', ICONS.clip.replace('width="18" height="18"', 'width="22" height="22"')], ['feedback', 'Help & feedback', '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.1-2.4 3.6"/><path d="M12 17h.01"/></svg>'], ...(view.isAdmin ? [['admin', 'Admin', ICONS.admin]] : []), ['you', 'Settings', ICONS.settings], ['mission', 'Mission', MISSION_ICON]].map(([route, label, icon]) => `<a class="navItem${view.route === route || (route === 'feedback' && view.route === 'help') ? ' on' : ''}" href="#/${route === 'home' || route === 'mind' || route === 'music' ? '' : route}"${route === 'mind' ? ' data-door="brain"' : route === 'music' ? ' data-music="open"' : ''} ${view.route === route ? 'aria-current="page"' : ''}>${icon}${esc(label)}</a>${route === 'mind' ? briefMenu() : ''}`).join('')}
      ${friendsSide()}
      <label class="searchBox">${ICONS.search}<span class="sr">Search your training</span><input id="search" type="search" placeholder="Search your training" enterkeyhint="search" autocomplete="off" value="${esc(view.search.query)}"></label>
      <div id="drawerList"${view.search.room ? ` style="min-height:${view.search.room}px"` : ''}>${drawerList()}</div>
      <div class="drawerTools"><button class="drawerTool" data-action="undo-change" ${undoSteps.length ? '' : 'disabled'}>Undo</button><button class="drawerTool" data-action="redo-change" ${redoSteps.length ? '' : 'disabled'}>Redo</button></div>
      <button class="drawerVersion num" data-action="update-now" aria-label="Update now">${versionText()}</button>`;
};

// How to get data out of other apps; used on onboarding and on the "Add your data" page.
const exportHelp = (open) => `<details class="onboardHow"${open ? ' open' : ''}><summary>How to export from your app</summary>
      <ul>
        <li><b>StrengthLog</b><span>Profile → Settings → Export data → save the CSV file</span></li>
        <li><b>Strong</b><span>Profile → Settings → Export Strong Data</span></li>
        <li><b>Hevy</b><span>Profile → Settings → Export & Import Data → Export Workouts</span></li>
        <li><b>Notes</b><span>Copy your notes and paste them in</span></li>
        <li><b>Spreadsheet</b><span>Excel, CSV or rows copied from a sheet, any length</span></li>
      </ul>
      <p>Using something else? Paste whatever it gives you, or tell Exodia about your last weeks with the mic.</p>
    </details>`;

// Questions about Exodia itself, asked in the box: [the whole question, the answer]. Each pattern must fit the whole
// question, so a workout, an idea or another question ("delete my account") never gets the wrong answer.
const HOW_ANSWERS = [
  [/^(what(s| is| does)|vad är|vad betyder) (an? )?(e1rm|est\.? 1rm|1rm|one rep max)( mean)?$/, '1RM is the heaviest you have really lifted once. e1RM is an estimate of it from a set with more reps: 100 kg for 5 is about 113 kg.'],
  [/^(what(s| is| does| are)|vad är|vad betyder) (the )?(\d+ ?%|percent(age)?s?|procent(en)?|%)( mean)?$/, 'The % by a set is how heavy it was next to your best in that lift. 100% is your best.'],
  [/^(how (do i|can i|to)|hur) (delete|remove|raderar jag|tar jag bort) (a |an |the |one |my |ett |en )?(last )?(set|sets|lift|exercise|övning)$/, 'Tap the pencil beside the day, then the minus by the set or the lift. Undo brings it back.'],
  [/^(how (do i|can i|to)|hur|where is|where do i|var är) (undo|ångrar jag|ångra)( (it|that|something|a set))?$/, 'Tap Undo beside the day right after a change, or open the menu: Undo is at the bottom.'],
  [/^(how (do i|can i|to)|hur) (change|edit|fix|correct|ändrar jag) (a |an |the |my |ett |en )?(last )?(set|sets|weight on a set|reps|day|workout|dag|pass)$/, 'Tap a number and type the new one. For more, tap the pencil beside the day.'],
  [/^(how (do i|can i|to)|hur) (mark|log|add|markerar jag|loggar jag) (a |an )?(warm ?-?ups?|warm ?-?up sets?|uppvärmning)$/, 'Tap the pencil beside the day and type W in the set’s @ box. Warm-ups stay out of your bests.'],
  [/^(how (do i|can i|to)|hur) (add|find|invite|lägger jag till) (a |my |en )?(friends?|vän|vänner)$/, 'Open the menu and tap Add friends, then search for their name.'],
  [/^(how (do i|can i|to)|hur) (import|bring in|importerar jag)( my)?( old)?( training| workouts| data| history)?( from (strong|hevy|strengthlog|excel|another app|notes))?$/, 'Open the menu and tap Add your data: paste your notes or choose a file.'],
  [/^(what(s| is)|vad är|how does) (an? )?exodia( work)?$/, 'Your training log: say or type a workout and it lands. The card on Home is Exodia’s own goal, five things in 10 days: a heavy press twice, a heavy deadlift, legs, arms, and moving twice.']
];
const howAnswer = (said) => {
  const text = String(said || '').toLowerCase().replace(/[’']/g, '').replace(/[?!.\s]+$/, '').replace(/\s+/g, ' ').trim();
  return HOW_ANSWERS.find(([asks]) => asks.test(text))?.[1] || null;
};

// Help: what to type, how to bring data from another app or an AI, and the commands. /help in any box opens it.
const HELP_EXAMPLES = [
  ['bench 100 for 5, 3 sets', 'three sets of 5 at 100 kg, today'],
  ['squat 140x5x3 yesterday', 'sets × reps, on another day'],
  ['ran 30 min', 'movement counts for Move'],
  ['/note felt heavy, their benches are worse', 'a note on your latest session, tap it to read'],
  ['bench was 105, not 100', 'fixes the last set'],
  ['last friday deadlift 200 for 2', 'any day, any language'],
];
// Help's extras fold open (Marcus, 30 Nov: "expand to see stuff like shortcuts and quick commands and other cool stuff").
const HELP_TRICKS = [
  ['Type a lift\'s name', 'the rest shows faded; tap it or press Tab and type the weight'],
  ['/he', 'shows /help the same way: tap it or press Tab'],
  ['bw 93 in any note', 'saves your bodyweight for that day; "12 jun bw 88" for another day'],
  ['W in a set\'s @ box', 'marks it as a warm-up (in Edit)'],
  ['Hold a day', 'opens it to change sets, move it or delete it'],
  ['Swipe a set or a pill', 'deletes the set, or puts the pill away'],
  ['See how you grew', 'the clock by your body: drag the days to watch it change; ← → on a computer'],
  ['Hands together', 'in hand mode the body turns to dust; hands apart brings it back'],
];
const helpMore = () => `
    <details class="helpMore"><summary class="section">Shortcuts${ICONS.chevRight}</summary>
      <section class="card helpShorts"><p class="muted">Type the letters at the start of a line, then a space. B120 5 sends Bench Press 120 × 5 as it is.</p><div class="helpShortGrid">${Object.entries(SHORTCUTS).map(([short, name]) => `<span class="helpShort"><span class="slashCmd num">${esc(short)}</span>${esc(name)}</span>`).join('')}</div></section>
    </details>
    <details class="helpMore"><summary class="section">Commands for the box${ICONS.chevRight}</summary>
      <section class="card helpList">${SLASHES.filter(([, , admin]) => !admin || view.isAdmin).map(([cmd, what]) => `<div class="row"><span class="helpSaid"><span class="slashCmd">${esc(cmd)}</span>${cmd === '/help' ? '' : ' …'}</span><span class="muted">${esc(what)}</span></div>`).join('')}</section>
    </details>
    <details class="helpMore"><summary class="section">Handy tricks${ICONS.chevRight}</summary>
      <section class="card helpList">${HELP_TRICKS.map(([said, means]) => `<div class="row"><span class="helpSaid">${esc(said)}</span><span class="muted">${esc(means)}</span></div>`).join('')}</section>
    </details>`;
// How Exodia works, shown under feedback on Help & feedback (one place in the menu for both).
const helpSections = () => renderHelp().replace(/^<main class="page">\s*<p class="eyebrow">How Exodia works<\/p>\s*<h1 class="title">Help<\/h1>/, '').replace(/<\/main>\s*$/, '');
const renderHelp = () => `<main class="page">
    <p class="eyebrow">How Exodia works</p>
    <h1 class="title">Help</h1>
    <p class="section">Log by typing or talking</p>
    <section class="card helpList">${HELP_EXAMPLES.map(([said, means]) => `<div class="row"><span class="helpSaid">${esc(said)}</span><span class="muted">${esc(means)}</span></div>`).join('')}</section>
    <p class="feedbackLead">Tap the mic and just say it. Or use + for Quick add: tap a lift, fill in kg and reps. Hold a day to edit it; Undo is in the menu.</p>
    <p class="section">Add your data</p>
    <div class="onboardChoices"><button class="onboardChoice" data-action="pick-file"><b>Choose a file</b><span>Excel, CSV, Numbers export, text or notes</span></button></div>
    ${exportHelp(true)}
    <p class="section">Let an AI do it</p>
    <section class="card">
      <div class="row"><span class="muted" style="flex:1;font-size:15px">Copy this, paste it into ChatGPT, Gemini or Claude, and it walks you through adding your training</span><button class="textBtn" data-action="copy-ai">${view.copiedAi ? 'Copied' : 'Copy'}</button></div>
    </section>
    ${helpMore()}
  </main>`;

// Always reachable from the menu: bring in history from another app, a file or notes.
const renderImport = () => `<main class="page">
    <p class="eyebrow">From another app, a file or notes</p>
    <h1 class="title">Add your data</h1>
    <p class="feedbackLead">Paste or drop any training history in the box below, in any format. Exodia turns it into days and sets.</p>
    <div class="onboardChoices"><button class="onboardChoice" data-action="pick-file"><b>Choose a file</b><span>Excel, CSV, Numbers export, text or notes</span></button></div>
    <p class="section">Or let an AI do it</p>
    <section class="card">
      <div class="row"><span class="muted" style="flex:1;font-size:15px">Copy this, paste it into ChatGPT, Gemini or Claude, and it walks you through adding your training</span><button class="textBtn" data-action="copy-ai">${view.copiedAi ? 'Copied' : 'Copy'}</button></div>
    </section>
    ${exportHelp(true)}
  </main>`;

// The menu slides in once. Redraws while it's open (sync, friends, the red pill) keep it still, so it never looks like
// it closes and opens again by itself.
const renderDrawer = () => {
  if (!view.menuShown && !view.menuTimer) view.menuTimer = setTimeout(() => { view.menuShown = true; view.menuTimer = null; }, 260);
  return drawerHtml();
};
const drawerHtml = () => `<div class="overlay${view.menuShown ? ' shown' : ''}">
    <button class="scrim" data-action="close-menu" aria-label="Close menu"></button>
    <nav class="drawer" aria-label="Exodia"><a class="drawerBrand" href="#/"><span class="logo${view.blue ? ' blue' : ''}" aria-hidden="true"></span>Exodia</a>${drawerContent()}</nav>
  </div>`;

const renderPicks = () => {
  const date = view.editContext?.date || view.composerDate || todayIso();
  const picks = pickList();
  const query = !/\d/.test(view.draft) && view.draft.trim();
  const cardio = !query || 'movement'.includes(query.toLowerCase()) || 'cardio'.includes(query.toLowerCase()) ? `<button class="pick" data-action="pick-cardio"><span style="flex:1"><span class="pickName">Movement</span><span class="pickLast">A run, a game or a walk, 30 min · counts for Move</span></span><span class="plusDot" aria-hidden="true">${ICONS.plus}</span></button>` : '';
  const split = picks.filter((name) => BIG_THREE.includes(name)).length;
  const button = nameQuery() ? fillButton : pickButton;
  return `${picks.slice(0, split).map((name) => button(name, date)).join('')}${cardio}${picks.slice(split).map((name) => button(name, date)).join('')}
    ${query && !query.startsWith("/") && !slashOffer().length && picks.length === 0 ? `<button class="pick" data-action="create" data-name="${esc(query)}"><span style="flex:1"><span class="pickName">Create “${esc(titleCase(query))}”</span></span><span class="plusDot" aria-hidden="true">${ICONS.plus}</span></button>` : ''}`;
};
// Yours goes on with everything else you have logged, latest first; the rest stands in its group (quickPicks).
const quickExtras = () => {
  if (/\S/.test(view.draft)) return '';
  const shown = new Set(pickList()), date = view.editContext?.date || view.composerDate || todayIso();
  return [...new Set(sortedSessions().flatMap((session) => session.exercises.map((exercise) => exercise.name)))].filter((name) => !shown.has(name)).map((name) => pickButton(name, date)).join('');
};
/* While you type a lift's name, or rename one: under the ones that fit, a line that opens the panel on every other lift, A to Z. You can
   also just scroll on to them. The panel is still only as tall as the ones that fit: the rest takes no height of its own. */
const restHtml = (above, button) => {
  const rest = restLifts(above);
  return rest.length ? `<button class="allLifts" data-action="all-lifts"><span>All other lifts, A to Z</span><span class="num">${rest.length}</span>${ICONS.chev}</button><div class="restLifts"><div class="picks">${rest.map(button).join('')}</div></div>` : '';
};
const fillButton = (name, date) => {
  const last = lastSetsFor(name, date);
  return `<div class="pick pickFill"><button class="pickMain" data-action="fill-name" data-name="${esc(name)}" aria-label="Write ${esc(name)} in the box"><span class="pickName">${esc(name)}</span><span class="pickLast num">${last ? `Last ${last[0].kg} × ${last[0].reps} · ${setCount(last.length)}` : 'New'}</span></button><button class="plusDot pickAdd" data-action="pick" data-name="${esc(name)}" aria-label="Add ${esc(name)} to ${dayLabel(date)}">${ICONS.plus}</button></div>`;
};

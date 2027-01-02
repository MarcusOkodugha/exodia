'use strict';
// Settings page and the body form (bodyweight, height, sex).
// The big things, on top of What's new and behind the clay pill (Marcus, 29 Nov): newest first. A new id here shows
// the pill once more for everyone (exodia.highlightsSeen holds the ids seen on this device).
const HIGHLIGHTS = [
  ['hands', 'Steer with your hands', 'Jarvis style, through the camera: pinch in the air to turn and zoom the figures on Trends and in Train together.'],
  ['instant', 'Logging 1,000× faster', '"bench 100x5", "squat 140 kg, 4 sets, 1 rep", "ran 5k in 27 minutes" land in 0.01 s on your phone, where the AI took about 10 s. That is about half of all notes logged so far.'],
  ['paste', 'Paste a whole sheet', 'Reps left out count as a single, lifts with no date land as your best lifts, and your height and age are kept.'],
  ['seethrough', 'See-through muscles', 'A muscle you haven’t trained yet is see-through: tap it to see which lift rates it.']
];

// Settings holds every setting, even ones that also sit where they're used: notifications and what friends see
// together, the same switches as on the Friends page.
const settingsToggles = () => {
  const push = pushRow();
  const me = featureOn('friends') ? view.social?.me : null;
  // Ask once per visit: a failed answer (offline, new account) must not redraw Settings over and over.
  if (featureOn('friends') && !view.social && !view.socialAsked) {
    view.socialAsked = true;
    setTimeout(loadSocial, 0);
  }
  if (!push && !me) return '';
  // Two groups, each marked on the right by the same clay hooks as the set rows, so no one reads a friends switch as a notification one.
  return `${push ? `<p class="section">Notifications</p><div class="fxSettings setToggles">${push}</div>` : ''}${me ? `<p class="section">What friends see</p><div class="fxSettings setToggles">` : ''}${me ? SHARE_ROWS.map(([key, title, note]) => `<button class="fxSet" role="switch" aria-checked="${Boolean(me.shares?.[key])}" data-action="friend-share" data-key="${key}"><span class="fxSetText"><b>${title}</b><small>${note}</small></span><i class="fxSwitch" aria-hidden="true"></i></button>`).join('') + areaRow() + '<div class="fxSet still"><span class="fxSetText"><b>What you said</b><small>Voice notes, messages and feedback</small></span><span class="fxNever">Never shared</span></div></div>' : ''}`;
};
// Settings groups: each heading and what's under it sit in one group, marked on the right by one clay bracket
// (the same hairline as the hooks on set rows), all the same width, so it's clear which switches belong together.
const groupSettings = (html) => {
  const end = html.lastIndexOf('</main>');
  const parts = html.slice(0, end).split('<p class="section">');
  return parts[0] + parts.slice(1).map((part) => `<section class="setGroup"><p class="section">${part}</section>`).join('') + html.slice(end);
};
// Light or dark, for everyone (Marcus, 27 Dec: "Give everyone dark mode. Put that in settings also. The button has a moon on it or
// something, and then a sun"): the same switch as every setting, a sun on its knob in the light and a moon in the dark.
const darkRow = () => `<p class="section">Look</p><div class="fxSettings setToggles"><button class="fxSet" role="switch" aria-checked="${Boolean(view.night)}" data-action="dark-toggle"><span class="fxSetText"><b>Dark mode</b><small>On this device</small></span><i class="fxSwitch darkSwitch" aria-hidden="true">${ICONS.sun}${ICONS.moon}</i></button></div>`;
// Exodia on the computer too (Marcus, 30 Dec: "teach users that they can have Exodia on the computer ... here is your link"). Always the plain
// address, never the private one: your name opens your log there, and the start screen asks for a first and a last name. An admin's log never
// opens by a name, so there it points to the private link further down. Not shown on a computer.
const onComputer = () => finePointer.matches;
const computerHow = () => {
  if (view.isAdmin) return 'The first time, open your private link there: it is further down, only for you. After that this address is enough.';
  if (loginDoorOn() && view.logins?.length) return 'Open it in the browser there and log in the same way as here. Your whole log is there.';
  const name = String(state.name || '').trim();
  return /\s/.test(name) ? `Open it in the browser there and type your name, ${esc(name)}. Your whole log is there.` : 'Write your first and last name at the top of this page. Then open this in the browser there and type the same name: your whole log is there.';
};
const computerRow = () => (onComputer() || state.demo || view.sandbox ? '' : `<p class="section">On your computer</p>
    <section class="card">
      <div class="row"><span class="muted" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15px">${esc(location.host)}</span><button class="textBtn" data-action="computer-copy">${view.copiedComputer ? 'Copied' : 'Copy'}</button><button class="textBtn shareBtn" data-action="computer-share" aria-label="Share the address">${SHARE_ICON}Share</button></div>
    </section>
    <p class="note">${computerHow()}</p>`);
const renderYou = () => {
  loadChanges();
  return groupSettings(`<main class="page youPage">
    <p class="eyebrow">Settings</p>
    <h1 class="title nameTitle"><label for="name" class="sr">Your name</label><input id="name" class="titleInput" autocomplete="given-name" value="${esc(state.name || '')}" placeholder="Your name" data-name-input><label for="name" class="nameEdit" aria-hidden="true" aria-label="Change your name"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/></svg></label></h1>
    ${setupNote()}
    <section class="card setLinks">
      ${featureOn('friends') ? `<a class="row setLink" href="#/friends"><span>Friends</span><span class="muted">Add friends, what they see</span>${ICONS.chevRight}</a>` : ''}
      <a class="row setLink" href="#/feedback"><span>Help &amp; feedback</span><span class="muted">How it works, ideas, bugs</span>${ICONS.chevRight}</a>
      <a class="row setLink" href="#/import"><span>Add your data</span><span class="muted">Files from other apps</span>${ICONS.chevRight}</a>
      ${musicOn() ? `<a class="row setLink" href="#/" data-music="open"><span>Music</span><span class="muted">Your songs and the sand</span>${ICONS.chevRight}</a>` : ''}
      ${view.isAdmin ? `<a class="row setLink" href="#/admin"><span>Admin</span><span class="muted">Only you see this</span>${ICONS.chevRight}</a>` : ''}
      <a class="row setLink" href="#/mission"><span>Mission</span><span class="muted">Why Exodia is here</span>${ICONS.chevRight}</a>
    </section>
    ${loginRows()}
    ${computerRow()}
    ${darkRow()}
    ${settingsToggles()}
    ${wakeRow()}
    ${placesRow()}
    ${routesRow()}
    ${view.setupNote ? '' : `<p class="section">Your body</p>
    ${bodyForm(state.body?.kg && state.body?.cm ? 'Bodyweight, height and sex' : 'Add your bodyweight, height and sex')}`}
    <p class="section">Share Exodia</p>
    ${shareCard()}
    <p class="section">Add from any AI</p>
    <section class="card">
      <div class="row"><span class="muted" style="flex:1;font-size:15px">Let ChatGPT, Gemini or Claude add your training</span><button class="textBtn" data-action="copy-ai">${view.copiedAi ? 'Copied' : 'Copy instructions'}</button></div>
    </section>
    <p class="section">${view.isAdmin ? 'Your private link' : 'Sync'}</p>
    <section class="card">
      ${view.isAdmin ? `<div class="row"><span class="muted" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15px">${esc(profileLink())}</span><button class="textBtn" data-action="copy-link">${view.copied ? 'Copied' : 'Copy'}</button></div>
      <div class="row"><label class="sr" for="join-link">Link from another device</label><input id="join-link" class="pill noLine" style="flex:1;width:auto;text-align:left;font-weight:400;font-size:15px" placeholder="Paste a link from another device"><button class="textBtn" data-action="join-link">Use</button></div>` : ''}
      ${view.linkNote ? `<div class="row"><span class="muted" role="status" style="font-size:15px">${esc(view.linkNote)}</span></div>` : ''}
      <div class="row"><span style="flex:1">Synced</span><span class="muted">${view.syncFailed ? 'Offline, will retry' : view.syncedAt ? 'Up to date' : 'Connecting…'}</span></div>
    </section>
    <p class="note">${view.isAdmin ? 'Only for your own phone or computer: open it there once and your lifts are there. Don’t send it to anyone, it opens your log.' : 'Your lifts are saved online as you log them.'}</p>
    <p class="section whatsNewHead">What's new</p>
    <section class="card highlights${view.flashNews === 'big' ? ' flash' : ''}">${HIGHLIGHTS.map(([id, title, text]) => `<div class="highlight"><p class="highlightTitle">${esc(title)}</p><p class="highlightText">${esc(text)}</p>${id === 'hands' ? `<div class="highlightHow">${HAND_HOW()}</div>` : ''}</div>`).join('')}</section>
    <div class="whatsNewGlow${view.flashNews === 'log' ? ' flash' : ''}"><section class="card whatsNew" aria-label="Every version">${view.changes ? Object.keys(view.changes).map(Number).sort((first, second) => second - first).map((version) => `<div class="whatsNewItem"><p class="whatsNewVersion num">v${version}${version === (view.appVersion || installedVersion()) ? '<span class="muted"> · this device</span>' : ''}</p><ul>${view.changes[version].map((line) => `<li>${esc(line)}</li>`).join('')}</ul></div>`).join('') : '<p class="empty">Loading…</p>'}</section></div>
    <p class="section">Backup</p>
    <section class="card">
      <div class="row"><button class="textBtn" data-action="export">Download a backup</button></div>
      <div class="row"><label class="textBtn" style="display:flex;align-items:center;cursor:pointer">Restore a backup<input type="file" accept="application/json" class="sr" data-action="import"></label></div>
    </section>
    <p class="section">Danger zone</p>
    <section class="card">
      <div class="row"><button class="textBtn dangerBtn" data-action="start-fresh">Start fresh on this device</button></div>
    </section>
    <p class="note">Nothing is deleted: your log stays saved online. This device just starts an empty Exodia; open your own link again to get your log back.</p>
  </main>`);
};

const desktopQuery = window.matchMedia('(min-width: 1024px)');

// Desktop: the prompt glow follows the mouse. Variables live on <html> so they survive re-renders.
// iOS ignores user-scalable=no in Safari, so block pinch zoom directly.
document.addEventListener('gesturestart', (event) => event.preventDefault());
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
let glowFrame = 0;
document.addEventListener('pointermove', (event) => {
  if (!finePointer.matches || !desktopQuery.matches || glowFrame) return;
  glowFrame = requestAnimationFrame(() => {
    glowFrame = 0;
    const box = document.querySelector('.dock .prompt')?.getBoundingClientRect();
    if (!box) return;
    const clamp = (value) => Math.max(-1, Math.min(1, value));
    const outside = Math.hypot(Math.max(box.left - event.clientX, 0, event.clientX - box.right), Math.max(box.top - event.clientY, 0, event.clientY - box.bottom));
    const root = document.documentElement.style;
    root.setProperty('--glowX', clamp((event.clientX - (box.left + box.width / 2)) / box.width).toFixed(3));
    root.setProperty('--glowY', clamp((event.clientY - (box.top + box.height / 2)) / box.height).toFixed(3));
    root.setProperty('--glowNear', Math.max(0, 1 - outside / 520).toFixed(3));
  });
}, { passive: true });
document.addEventListener('pointerleave', () => document.documentElement.style.setProperty('--glowNear', '0'));
// On a phone the same warm glow answers your finger: it lights up from where you touched the box, then settles to a
// calm glow while you type, and fades when you leave the box.
let touchGlowTimer = 0;
const setTouchGlow = (value) => document.documentElement.style.setProperty('--touchGlow', value);
document.addEventListener('pointerdown', (event) => {
  if (finePointer.matches && desktopQuery.matches) return;
  const prompt = event.target.closest?.('.dock .prompt');
  if (!prompt) return;
  const box = prompt.getBoundingClientRect();
  const clamp = (value) => Math.max(-1, Math.min(1, value));
  const root = document.documentElement.style;
  root.setProperty('--glowX', clamp((event.clientX - (box.left + box.width / 2)) / box.width).toFixed(3));
  root.setProperty('--glowY', clamp((event.clientY - (box.top + box.height / 2)) / box.height).toFixed(3));
  setTouchGlow('1');
  clearTimeout(touchGlowTimer);
  touchGlowTimer = setTimeout(() => setTouchGlow(document.activeElement?.id === 'draft' ? '0.55' : '0'), 900);
}, { passive: true });
document.addEventListener('focusout', (event) => {
  if (event.target.id !== 'draft') return;
  clearTimeout(touchGlowTimer);
  setTouchGlow('0');
});

// ISO week number (weeks start on Monday), shown under the weekly volume bars.
const isoWeek = (iso) => {
  const date = new Date(`${iso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
  return Math.ceil(((date - Date.UTC(date.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
};

// Every training day, GitHub style: one square per day, a column per week (Monday on top), newest on the right.
// Darker orange is a heavier day (tonnage, in four steps by your own days), Exodia blue a day with a PR.
// It scrolls back to your first session; tap a day to open it.
// all: the days from before the log too, with the tonnes they count for (unloggedDays, 02-history); days: only what you logged.
const calendarDays = () => { const unlogged = unloggedDays(); return remember(`calendar${tonsTurn}`, () => {
  const days = new Map();
  for (const session of [...state.sessions].sort((first, second) => first.date.localeCompare(second.date))) {
    // The one PR rule (prKind, the same as the badges): real lifts only, never an estimate or RPE.
    const pr = session.exercises.some((exercise) => hasPr(session, exercise.name));
    const known = days.get(session.date);
    days.set(session.date, { volume: (known?.volume || 0) + sessionVolume(session), pr: Boolean(known?.pr || pr) });
  }
  // Four shades by your own heavy and light days, so it reads the same for a beginner and for you.
  const all = unlogged.size ? new Map([...days, ...[...unlogged].filter(([date]) => !days.has(date)).map(([date, volume]) => [date, { volume, pr: false }])]) : days, volumes = [...all.values()].map((day) => day.volume).filter(Boolean).sort((first, second) => first - second);
  const cut = (share) => volumes[Math.floor((volumes.length - 1) * share)] || 0;
  return { days, all, steps: [cut(0.25), cut(0.5), cut(0.75)] };
}); };
const stepOf = (volume, steps) => (volume > steps[2] ? 4 : volume > steps[1] ? 3 : volume > steps[0] ? 2 : 1);
// The calendar asks every day ever logged for its PRs, a third of the wait the first time Trends opens on a long log. It's
// worked out on Home in moments when nothing happens, a few milliseconds at a time, and kept until that day or one before
// it changes (22 Dec).
let prWarmAt = -1;
const warmPrs = () => {
  if (document.hidden || !window.requestIdleCallback) return;
  requestIdleCallback((idle) => {
    const list = state.sessions;
    if (prWarmAt < 0 || prWarmAt >= list.length) prWarmAt = list.length - 1;
    while (prWarmAt >= 0 && idle.timeRemaining() > 8) { const session = list[prWarmAt]; for (const exercise of session.exercises) hasPr(session, exercise.name); prWarmAt -= 1; }
    if (prWarmAt >= 0) setTimeout(warmPrs, 30); else timeWarm();
  });
};
setTimeout(warmPrs, 3500);
// Every session, GitHub style: the last 12 months, or (Show every year) one strip per year back to your first session.
// Clay by the day's tonnage, a PR day in Exodia blue, a day you hit Exodia an empty grey square outlined in blue.
// How much stronger a year made you, by your SBD total: squat + bench + deadlift. Each lift counts its best set of the
// year: a real single as it is, otherwise what the weight and reps add up to (240 × 3 ≈ 254). RPE never counts, so
// 240 at RPE 7 is 240. A lift you didn't test that year keeps last year's number (as do sets under 70% of it, like an
// empty bar), so the total only moves on what you actually lifted. This year counts up to today.
const sbdYears = () => remember('sbdYears', () => {
  const tops = new Map();
  for (const session of state.sessions) {
    if (session.date > todayIso()) continue;
    const year = Number(session.date.slice(0, 4));
    for (const exercise of session.exercises) {
      const lift = SBD.find((name) => countsFor(name).includes(exercise.name));
      if (!lift) continue;
      for (const set of validSets(exercise)) {
        const [kg, reps] = [Number(set.kg), Number(set.reps)];
        if (set.warmup || !(kg > 0) || !(reps > 0) || reps > 10) continue;
        const key = `${year}|${lift}`;
        tops.set(key, Math.max(tops.get(key) || 0, estimate(kg, reps)));
      }
    }
  }
  const years = new Map();
  const carried = {};
  const first = Math.min(...[...tops.keys()].map((key) => Number(key.split('|')[0])));
  for (let year = first; year <= Number(todayIso().slice(0, 4)); year += 1) {
    const tested = SBD.filter((lift) => tops.get(`${year}|${lift}`) >= (carried[lift] || 0) * 0.7);
    for (const lift of tested) carried[lift] = tops.get(`${year}|${lift}`);
    if (!tested.length || SBD.some((lift) => !carried[lift])) continue;
    years.set(year, { total: Math.round(SBD.reduce((sum, lift) => sum + carried[lift], 0)), lifts: SBD.map((lift) => Math.round(carried[lift])), tested });
  }
  return years;
});
const yearStrength = (year) => {
  const now = sbdYears().get(year);
  if (!now) return null;
  let before = null;
  for (let earlier = year - 1; !before && earlier >= year - 50; earlier -= 1) before = sbdYears().get(earlier) ? { ...sbdYears().get(earlier), year: earlier } : null;
  return { ...now, change: before ? Math.round((now.total / before.total - 1) * 100) : null, since: before?.year };
};
// Days with a gym visit; a visit taken out stays as { removed: true } so syncing never brings it back.
const visitDates = () => Object.keys(state.visits || {}).filter((date) => !state.visits[date]?.removed);
/* How long you train on average, over every visit with a time: the one number, in the calendar and in the Wrap. */
const visitAverage = () => {
  const timed = Object.values(state.visits || {}).map((visit) => Number(visit?.minutes) || 0).filter((minutes) => minutes > 0), average = timed.length ? Math.round(timed.reduce((sum, minutes) => sum + minutes, 0) / timed.length) : 0;
  return { average, length: `${Math.floor(average / 60) ? `${Math.floor(average / 60)}h ` : ''}${average % 60}m` };
};
const CAL_MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const renderCalendar = (side = false) => {
  const shared = sharedOn(), notes = shared ? dayNotes() : null; /* notes and to-dos on the same squares (24-calendar.js) */
  if (!state.sessions.length && !visitDates().length && !notes?.size) return '';
  const { days, all: lifted, steps } = calendarDays();
  const today = todayIso();
  const monday = (iso) => addDays(iso, -((parseIso(iso).getDay() + 6) % 7));
  const until = shared ? calendarEnd(today) : today;
  const first = [...days.keys(), ...visitDates(), ...(notes ? notes.keys() : [])].sort()[0];
  const exodiaDays = new Set(exodiaHistory().days || []);
  const cell = (date, from = '', to = today) => {
    if (date > to || date < from) return '<i class="calDay future"></i>';
    const day = days.get(date);
    const visit = visitOf(date);
    const noted = notes?.get(date)?.size || 0, extra = `${noted ? ' noted' : ''}${shared && date === today ? ' now' : ''}`;
    const was = !day && visit && lifted.get(date), said = visit ? `${visitLine(visit)}${was ? ` · ${tonnes(was.volume)}` : ''}` : '';
    if (!day && visit) return `<button class="calDay shade${was ? stepOf(was.volume, steps) : visitShade(visit)} visit${extra}${view.visitOpen === date ? ' picked' : ''}" data-action="visit-day" data-date="${date}" title="${dayLabel(date)} · ${esc(said)}" aria-label="${dayLabel(date)}, ${esc(said)}, nothing logged"></button>`;
    if (!day && (noted || (shared && view.visitOpen === date))) return `<button class="calDay${extra}${date > today ? ' ahead' : ''}${view.visitOpen === date ? ' picked' : ''}" data-action="visit-day" data-date="${date}" title="${dayLabel(date)}" aria-label="${dayLabel(date)}, ${notesCount(noted)}, open"></button>`;
    if (!day) return `<i class="calDay${extra}${date > today ? ' ahead' : ''}" title="${dayLabel(date)}"></i>`;
    const shade = day.volume > steps[2] ? 4 : day.volume > steps[1] ? 3 : day.volume > steps[0] ? 2 : 1;
    const hit = exodiaDays.has(date);
    const text = `${dayLabel(date)} · ${tonnes(day.volume)}${day.pr ? ' · PR' : ''}${hit ? ' · Exodia' : ''}${noted ? ` · ${notesCount(noted)}` : ''}`;
    return `<button class="calDay ${hit ? 'exodia' : `shade${shade}${day.pr ? ' pr' : ''}`}${extra}${view.visitOpen === date ? ' picked' : ''}" data-action="visit-day" data-date="${date}" title="${text}" aria-label="${text}, open"></button>`;
  };
  const baseKey = '<p class="calKey"><span>Lighter</span><i class="calDay shade1"></i><i class="calDay shade2"></i><i class="calDay shade3"></i><i class="calDay shade4"></i><span>Heavier</span><i class="calDay pr calKeyPr"></i><span>PR</span><i class="calDay exodia calKeyPr"></i><span>Exodia</span></p>'.replace('</p>', notes?.size ? '<i class="calDay noted calKeyPr"></i><span>Note</span></p>' : '</p>');
  const key = baseKey;
  const all = Boolean(view.calAll);
  const since = addDays(today, -364);
  // Days at the gym: every logged day plus every gym visit read from your gym app, each day once.
  const gymDays = [...new Set([...days.keys(), ...visitDates()])];
  const lastYear = gymDays.filter((date) => date >= since && date <= today).length;
  const ever = gymDays.filter((date) => date <= today).length;
  const count = all ? `${ever} since ${CAL_MONTHS[parseIso(first).getMonth()]} ${first.slice(0, 4)}` : `${lastYear} in the last 12 months`;
  // One strip of weeks, the original look: a month row (the year where January starts), then Monday to Sunday;
  // it scrolls back from its newest week.
  const strip = (from, to, label, fit = 0) => {
    const weeks = [];
    for (let week = monday(from); week <= to; week = addDays(week, 7)) weeks.push(week);
    // "Show every year": the whole stretch fits the width (no sideways scroll), each week a column of equal share.
    if (fit) {
      const columns = weeks.map((week, index) => {
        // A month is named over the week its first day falls in (the first column always names the half's first month).
        const month = parseIso(index === 0 ? from : addDays(week, 6)).getMonth();
        const newMonth = index === 0 || (index > 1 && addDays(week, 6) <= to && parseIso(addDays(weeks[index - 1], 6)).getMonth() !== month);
        return `<span class="calMonth">${newMonth ? CAL_MONTHS[month] : ''}</span>${[0, 1, 2, 3, 4, 5, 6].map((offset) => cell(addDays(week, offset), from, to < until ? to : until)).join('')}`;
      }).join('');
      return `<div class="calFit" style="--weeks:${fit}"><div class="calGrid" role="group" aria-label="${label}">${columns}</div></div>`;
    }
    const columns = weeks.map((week, index) => {
      const date = parseIso(week);
      const newMonth = index === 0 || parseIso(weeks[index - 1]).getMonth() !== date.getMonth();
      const month = newMonth ? (date.getMonth() === 0 ? week.slice(0, 4) : CAL_MONTHS[date.getMonth()]) : '';
      // A narrow empty column where a new year starts, so you feel the year turn as you scroll back.
      const newYear = index > 0 && parseIso(weeks[index - 1]).getFullYear() !== date.getFullYear();
      return `${newYear ? '<span class="calYearGap" aria-hidden="true"></span>' : ''}<span class="calMonth">${month}</span>${[0, 1, 2, 3, 4, 5, 6].map((offset) => cell(addDays(week, offset), from, to < until ? to : until)).join('')}`;
    }).join('');
    return `<div class="calWrap">
        <div class="calWeekdays" aria-hidden="true"><span></span><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span><span></span></div>
        <div class="calScroll"><div class="calGrid" role="group" aria-label="${label}">${columns}</div></div>
      </div>`;
  };
  let body;
  // The 12-month view still scrolls back to your first session; "Show every year" lays the years out one under another.
  // The day you tap opens right under the calendar (under its own year when every year shows), not on another page.
  const picked = view.visitOpen;
  if (!all) body = `${strip(first < since ? first : since, until, 'Training days, newest on the right; scroll back for earlier years')}${picked ? (shared ? dayCard(picked, side) : visitCard(side)) : ''}`;
  else {
    const years = [];
    for (let year = Number(until.slice(0, 4)); year >= Number(first.slice(0, 4)); year -= 1) years.push(year);
    body = `<div class="calYears${view.calEnter ? ' enter' : ''}">${years.map((year) => {
      const [from, to] = [`${year}-01-01`, `${year}-12-31` < today ? `${year}-12-31` : today];
      const sessions = gymDays.filter((date) => date >= from && date <= to).length;
      const lifted = liftedBetween(from, to);
      const stronger = yearStrength(year);
      const sign = (change) => (change > 0 ? '+' : change < 0 ? '−' : '±');
      const versus = stronger ? ` · <span title="${SBD.map((lift, index) => `${lift} ${stronger.lifts[index]}${stronger.tested.includes(lift) ? '' : ' (from before)'}`).join(', ')}${stronger.change === null ? '' : `; against ${stronger.since}`}">SBD ${stronger.total} kg${stronger.change === null ? '' : `, <span class="calChange${stronger.change > 0 ? ' up' : ''}">${sign(stronger.change)}${Math.abs(stronger.change)}%</span>`}</span>` : '';
      // Phone: the year in two rows, newest on top like everything else (July–December, then January–June); computer:
      // one row. Every dot on screen.
      const rows = desktopQuery.matches && !side ? strip(from, `${year}-12-31`, `Training days in ${year}`, 53) : `${strip(`${year}-07-01`, `${year}-12-31`, `Training days in ${year}, July to December`, 27)}${strip(from, `${year}-06-30`, `Training days in ${year}, January to June`, 27)}`;
      return `<div class="calYearBlock"><p class="calYearHead"><span>${year}</span><span class="calCount num">${sessions} ${sessions === 1 ? 'session' : 'sessions'} · ${tonnes(lifted)} lifted${versus}</span></p>${rows}</div>${picked && picked.startsWith(String(year)) ? (shared ? dayCard(picked, side) : visitCard(side)) : ''}`;
    }).join('')}</div>`;
  }
  const yearTons = `${tonnes(liftedBetween(`${today.slice(0, 4)}-01-01`, today))} in ${today.slice(0, 4)}`;
  return `<p class="section calHead">${shared ? `<span class="calName">Every day${earthSpot('Open the Earth')}</span>` : 'Every session'} <span class="calCount num">${count} · ${tonsRule() ? `<button class="tonsSum" data-action="tons-why" aria-expanded="${Boolean(view.tonsWhy)}">${yearTons}</button>` : yearTons}</span></p>
    <section class="card calCard">${tonsWhy()}
      ${(() => {
        const { average, length } = visitAverage();
        return `<div class="calStats"><p><b class="num">${ever}</b> <span>sessions since ${(gymDays.length ? gymDays.reduce((one, two) => (one < two ? one : two)) : first).slice(0, 4)}</span></p>${average ? `<p><b class="num">${length}</b> <span>avg at the gym</span></p>` : ''}</div>`;
      })()}
      ${body}
      ${key}
      ${first < since || all ? `<button class="liftExpand calMore" data-action="cal-all" aria-expanded="${all}">${all ? 'Show the last 12 months' : 'Show every year'}${ICONS.chev}</button>` : ''}
    </section>`;
};

// Six calendar weeks, Monday to Sunday, as bars: each bar matches its week number, the last one is this week so far.
// chart names the picked-week key in view; value sums one session; short is the bar label, full the picked week's line.
const weekChart = ({ chart, title, aria, value, short, full, extra = '' }) => {
  const monday = addDays(todayIso(), -((new Date(`${todayIso()}T12:00:00Z`).getUTCDay() + 6) % 7));
  const weeks = Array.from({ length: 6 }, (unused, index) => {
    const start = addDays(monday, -7 * (5 - index));
    const end = addDays(start, 6);
    const volume = state.sessions.filter((session) => session.date >= start && session.date <= end).reduce((sum, session) => sum + value(session), 0);
    return { end, volume };
  });
  const pick = view.weekPick?.[chart] ?? 5;
  const maxVolume = Math.max(1, ...weeks.map((week) => week.volume));
  // Average of the finished weeks that have training; the current week is still filling up.
  const active = weeks.slice(0, 5).filter((week) => week.volume > 0);
  const average = active.length >= 2 ? active.reduce((sum, week) => sum + week.volume, 0) / active.length : 0;
  // Bars fill up to 78% of the chart height (the rest is room for the value labels), so the average line uses the same scale.
  const averageLine = average ? `<i class="avgLine" style="bottom:${((average / maxVolume) * 78).toFixed(1)}%" aria-hidden="true"><span class="num">avg ${short(average)}</span></i>` : '';
  return `<p class="section">${title}</p>
    <section class="card weekChart" style="padding:14px 16px">
      <div class="weekBars" role="group" aria-label="${aria}">${weeks.map((week, index) => `<button class="weekBar" data-action="pick-week" data-chart="${chart}" data-index="${index}" aria-pressed="${pick === index}" aria-label="Week ${isoWeek(week.end)}, ${full(week.volume)}"><span class="barValue num">${week.volume ? short(week.volume) : ''}</span><div style="height:${Math.round((week.volume / maxVolume) * 78)}%"></div></button>`).join('')}${averageLine}</div>
      <div class="weekLabels num" aria-hidden="true">${weeks.map((week, index) => `<span${pick === index ? ' class="on"' : ''}>W${isoWeek(week.end)}</span>`).join('')}</div>
      <div class="axis num" style="margin-top:6px"><span>${pick === 5 ? `This week · W${isoWeek(weeks[5].end)}` : `Week ${isoWeek(weeks[pick].end)}`}</span><span>${full(weeks[pick].volume)}</span></div>${extra}
    </section>`;
};
const renderVolume = () => `${weekChart({ chart: 'volume', title: 'Volume per week · tonnes', aria: 'Volume for the last 6 weeks', value: sessionVolume, short: (kg) => (kg / 1000).toFixed(1), full: tonnes })}${renderCardio()}`;

// Cardio on Trends. Minutes per week is the cardio version of tonnes (the WHO asks for 150 a week). Under it each
// activity with what shows progress: for anything with a distance its best pace (per km, per 100 m in the pool, km/h on
// a bike) and whether this month beat it; for time sports like football the time in the last 4 weeks and how hard.
const clockMinutes = (minutes) => (minutes >= 60 ? `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}` : `${minutes} min`);
const renderCardio = () => {
  if (!featureOn('cardio') || !state.sessions.some((session) => Number(session.cardio) > 0)) return '';
  const today = todayIso();
  const byName = new Map();
  for (const session of [...state.sessions].filter((one) => one.date <= today).sort((one, two) => one.date.localeCompare(two.date))) {
    /* One row per activity: cardioParts gives each its one name (movementName) */
    for (const part of cardioParts(session)) byName.set(part.name, [...(byName.get(part.name) || []), { date: session.date, ...part }]);
  }
  const names = [...byName.keys()].sort((one, two) => byName.get(two).at(-1).date.localeCompare(byName.get(one).at(-1).date));
  const month = addDays(today, -30);
  const row = (name) => {
    const all = byName.get(name);
    const rides = /cycl|bike|biking|spin|cykel/i.test(name);
    const swim = swims(name);
    // Pace in seconds per km (per 100 m swimming), or km/h on a bike, where higher is better.
    const pace = (part) => (rides ? part.meters / 1000 / (part.minutes / 60) : (part.minutes * 60) / (part.meters / (swim ? 100 : 1000)));
    const faster = (one, two) => (rides ? one > two : one < two);
    const clock = (seconds) => `${Math.floor(Math.round(seconds) / 60)}:${String(Math.round(seconds) % 60).padStart(2, '0')}`;
    const showPace = (value) => (rides ? `${value.toFixed(1)} km/h` : `${clock(value)} /${swim ? '100 m' : 'km'}`);
    const bestOf = (parts) => parts.map(pace).reduce((best, value) => (best === null || faster(value, best) ? value : best), null);
    const timed = all.filter((part) => part.meters && !part.guess && part.minutes);
    const efforts = all.filter((part) => part.effort).slice(-5);
    const usual = efforts.length ? `usually ${Math.round(efforts.reduce((sum, part) => sum + part.effort, 0) / efforts.length / 5) * 5}%` : '';
    const count = `${all.length} ${all.length === 1 ? 'session' : 'sessions'}`;
    if (timed.length) {
      const recent = bestOf(timed.filter((part) => part.date >= month));
      const before = bestOf(timed.filter((part) => part.date < month));
      const gain = recent !== null && before !== null && faster(recent, before) ? (rides ? `${(recent - before).toFixed(1)} km/h faster this month` : `${before - recent < 59.5 ? `${Math.round(before - recent)} s` : clock(before - recent)} faster this month`) : '';
      const longest = Math.max(...all.map((part) => part.meters || 0));
      return { name, meta: `best ${showPace(bestOf(timed))}`, line: (gain ? [count, gain] : [count, `longest ${humanMeters(longest)}`, usual]).filter(Boolean).join(' · ') };
    }
    const weeks = all.filter((part) => part.date > addDays(today, -28)).reduce((sum, part) => sum + part.minutes, 0);
    const longest = Math.max(...all.map((part) => part.minutes));
    return { name, meta: weeks ? `${clockMinutes(weeks)} in 4 weeks` : `last ${dayLabel(all.at(-1).date)}`, line: [count, `longest ${clockMinutes(longest)}`, usual].filter(Boolean).join(' · ') };
  };
  return `${weekChart({ chart: 'cardio', title: 'Movement per week · minutes', aria: 'Movement minutes for the last 6 weeks', value: (session) => Number(session.cardio) || 0, short: (minutes) => String(Math.round(minutes)), full: (minutes) => clockMinutes(Math.round(minutes)), extra: `<div class="cardioStats">${names.map(row).map((item) => `<div class="cardioStat"><p class="cardioTop"><span class="cardioName">${esc(item.name)}</span><span class="meta num">${esc(item.meta)}</span></p><p class="cardioLine num">${esc(item.line)}</p></div>`).join('')}</div>` })}`;
};

// Strength levels (Strength Level standards: one-rep max by bodyweight and sex, Beginner → Elite) as a spider web.
// Each corner is a lift, placed by your best estimated 1RM of the last 12 months. The rings are the levels, the
// outer solid ring is Elite; anyone past Elite reaches into the ring beyond it. STANDARDS holds Strength Level's
// one-rep max tables by bodyweight: [bodyweight, Beginner, Novice, Intermediate, Advanced, Elite] in kg (pull-ups:
// reps; Strength Level lists "under 1" for the lowest levels, here 0.5). Between two rows it is the straight line
// between them. Source: strengthlevel.com/strength-standards (community lifts 2014–2026; women's pull-ups have
// one row for every bodyweight).
const STANDARDS = {
  /* squat, bench and deadlift added up: strengthlevel.com/powerlifting-standards/kg, read 28 Dec 2026 */
  'total': {
    male: [[50, 138, 185, 242, 307, 375], [55, 160, 210, 270, 338, 410], [60, 180, 234, 297, 368, 443], [65, 201, 257, 323, 397, 475], [70, 221, 279, 348, 425, 505], [75, 240, 301, 372, 451, 534], [80, 259, 322, 396, 477, 562], [85, 277, 342, 418, 502, 589], [90, 295, 362, 440, 526, 614], [95, 312, 381, 461, 549, 639], [100, 329, 400, 482, 571, 663], [105, 345, 418, 502, 593, 687], [110, 362, 436, 521, 614, 709], [115, 377, 453, 540, 634, 731], [120, 393, 470, 558, 654, 753], [125, 408, 486, 576, 673, 773], [130, 422, 502, 594, 692, 794], [135, 437, 518, 611, 711, 813], [140, 451, 533, 627, 729, 833]],
    female: [[40, 86, 121, 165, 215, 270], [45, 96, 134, 179, 232, 288], [50, 106, 145, 193, 247, 305], [55, 115, 156, 205, 261, 321], [60, 124, 166, 217, 274, 335], [65, 133, 176, 228, 287, 349], [70, 141, 185, 239, 299, 362], [75, 149, 194, 249, 310, 374], [80, 156, 203, 258, 320, 386], [85, 163, 211, 267, 331, 397], [90, 170, 219, 276, 340, 408], [95, 177, 226, 285, 350, 418], [100, 183, 233, 293, 359, 428], [105, 189, 240, 301, 367, 437], [110, 195, 247, 308, 376, 447], [115, 201, 254, 315, 384, 455], [120, 207, 260, 322, 392, 464]]
  },
  'squat': {
    male: [[60, 49, 71, 98, 129, 162], [80, 75, 101, 132, 168, 206], [90, 87, 115, 148, 186, 226], [100, 98, 128, 163, 203, 244], [110, 109, 140, 177, 218, 261], [120, 120, 152, 191, 233, 278], [140, 140, 175, 215, 261, 307]],
    female: [[50, 26, 42, 63, 88, 116], [60, 32, 49, 72, 99, 129], [70, 37, 56, 80, 109, 140], [80, 42, 62, 88, 117, 149], [90, 47, 68, 94, 125, 158], [100, 52, 74, 101, 132, 166], [120, 60, 83, 112, 145, 181]]
  },
  'bench-press': {
    male: [[60, 37, 53, 72, 95, 119], [80, 56, 75, 98, 124, 151], [90, 65, 85, 109, 137, 165], [100, 73, 95, 120, 149, 179], [110, 81, 104, 131, 160, 191], [120, 89, 113, 140, 171, 203], [140, 104, 129, 158, 191, 225]],
    female: [[50, 14, 25, 40, 58, 79], [60, 19, 31, 47, 66, 88], [70, 22, 36, 53, 74, 96], [80, 26, 40, 59, 80, 104], [90, 30, 45, 64, 86, 111], [100, 33, 49, 69, 92, 117], [120, 39, 56, 77, 102, 128]]
  },
  'deadlift': {
    male: [[60, 61, 86, 117, 153, 191], [80, 89, 119, 155, 196, 239], [90, 102, 134, 172, 215, 260], [100, 114, 148, 188, 232, 279], [110, 126, 161, 203, 249, 298], [120, 137, 174, 217, 265, 315], [140, 159, 198, 243, 294, 346]],
    female: [[50, 34, 52, 76, 105, 136], [60, 40, 60, 86, 116, 149], [70, 46, 68, 95, 126, 160], [80, 52, 74, 102, 135, 170], [90, 57, 80, 109, 143, 180], [100, 61, 86, 116, 151, 188], [120, 70, 96, 128, 164, 203]]
  },
  'shoulder-press': {
    male: [[60, 21, 32, 45, 62, 79], [80, 33, 46, 62, 81, 101], [90, 38, 53, 70, 90, 111], [100, 44, 59, 77, 98, 120], [110, 49, 65, 84, 105, 128], [120, 54, 71, 90, 113, 136], [140, 63, 81, 102, 126, 151]],
    female: [[50, 10, 17, 27, 38, 51], [60, 12, 20, 31, 43, 57], [70, 15, 23, 34, 47, 62], [80, 17, 26, 37, 51, 66], [90, 19, 28, 40, 54, 70], [100, 21, 31, 43, 58, 74], [120, 24, 35, 48, 64, 80]]
  },
  'bent-over-row': {
    male: [[60, 31, 46, 65, 87, 111], [80, 48, 66, 88, 114, 141], [90, 56, 75, 99, 125, 154], [100, 63, 84, 108, 136, 166], [110, 70, 92, 118, 147, 178], [120, 77, 100, 127, 157, 188], [140, 90, 114, 143, 175, 208]],
    female: [[50, 15, 25, 38, 54, 72], [60, 18, 29, 43, 59, 78], [70, 20, 32, 46, 64, 83], [80, 23, 35, 50, 68, 87], [90, 25, 37, 53, 71, 91], [100, 27, 40, 56, 74, 95], [120, 30, 44, 61, 80, 102]]
  },
  // Incline: worked out from the bench table below (INCLINE_RATIO), not Strength Level's own incline table.
  'incline-bench-press': { male: [], female: [] },
  'pull-ups': {
    male: [[60, 0.5, 7, 14, 23, 33], [80, 1, 7, 13, 21, 29], [90, 1, 7, 12, 19, 27], [100, 0.5, 6, 11, 18, 25], [110, 0.5, 6, 10, 17, 23], [120, 0.5, 5, 10, 16, 22], [140, 0.5, 4, 9, 13, 19]],
    female: [[50, 0.5, 0.5, 6, 13, 22], [60, 0.5, 0.5, 6, 12, 20], [70, 0.5, 0.5, 5, 11, 18], [80, 0.5, 0.5, 5, 10, 16], [90, 0.5, 0.5, 4, 9, 14], [100, 0.5, 0.5, 3, 8, 13], [120, 0.5, 0.5, 1, 6, 10]]
  },
  // Weighted pull-ups: the weight added on top of your bodyweight (minus = assisted), Strength Level's "1RM Weight"
  // table on the pull-ups page (read 6 November 2026). A pull-up's level is the better of its reps and its added weight.
  'pull-ups-added': {
    male: [[60, -4, 11, 27, 45, 64], [80, -2, 14, 33, 54, 75], [90, -2, 15, 35, 57, 79], [100, -3, 15, 36, 59, 82], [110, -4, 15, 37, 60, 84], [120, -6, 14, 36, 61, 85], [140, -10, 11, 35, 60, 86]],
    female: [[50, -14, -4, 8, 21, 35], [60, -16, -4, 9, 23, 38], [70, -18, -5, 9, 24, 40], [80, -20, -7, 8, 24, 41], [90, -23, -9, 7, 24, 41], [100, -26, -12, 5, 22, 40], [120, -34, -18, -1, 18, 37]]
  },
  // Other lifts, only to rank "your most impressive lift" (not on the web): the same Strength Level tables, read from
  // strengthlevel.com/strength-standards/<key>/kg on 5 November 2026. Dumbbell lifts are per dumbbell.
  'sumo-deadlift': { male: [[60, 72, 100, 134, 174, 216], [80, 102, 135, 174, 218, 265], [90, 116, 150, 192, 238, 287], [100, 128, 165, 208, 256, 307], [110, 141, 179, 224, 273, 325], [120, 152, 192, 238, 289, 343], [140, 174, 216, 265, 319, 375]], female: [[50, 43, 62, 87, 115, 146], [60, 47, 68, 93, 122, 154], [70, 51, 73, 99, 129, 161], [80, 55, 77, 104, 135, 168], [90, 58, 81, 108, 140, 173], [100, 61, 84, 112, 144, 179], [120, 67, 91, 120, 153, 188]] },
  'front-squat': { male: [[60, 40, 57, 79, 104, 130], [80, 59, 79, 104, 133, 163], [90, 68, 90, 116, 146, 177], [100, 76, 99, 127, 158, 190], [110, 84, 108, 137, 169, 203], [120, 91, 117, 147, 180, 215], [140, 106, 133, 165, 200, 236]], female: [[50, 26, 39, 54, 72, 91], [60, 31, 44, 60, 79, 99], [70, 35, 48, 65, 85, 106], [80, 38, 53, 70, 90, 112], [90, 41, 56, 75, 95, 118], [100, 44, 60, 79, 100, 123], [120, 50, 66, 86, 108, 132]] },
  'romanian-deadlift': { male: [[60, 43, 65, 93, 127, 163], [80, 65, 92, 125, 163, 203], [90, 75, 104, 139, 179, 221], [100, 85, 115, 152, 194, 238], [110, 95, 126, 164, 208, 254], [120, 104, 137, 176, 221, 268], [140, 121, 156, 198, 245, 295]], female: [[50, 27, 42, 61, 84, 109], [60, 31, 47, 67, 90, 116], [70, 34, 51, 71, 96, 122], [80, 37, 54, 75, 100, 128], [90, 40, 57, 79, 105, 132], [100, 42, 60, 83, 109, 137], [120, 46, 65, 89, 116, 145]] },
  'hip-thrust': { male: [[60, 32, 63, 107, 163, 227], [80, 56, 96, 149, 213, 285], [90, 68, 111, 168, 236, 311], [100, 80, 126, 186, 257, 335], [110, 91, 140, 203, 277, 358], [120, 102, 154, 219, 295, 379], [140, 123, 179, 249, 330, 419]], female: [[50, 30, 56, 92, 137, 187], [60, 35, 63, 100, 147, 199], [70, 39, 69, 108, 155, 209], [80, 43, 74, 114, 163, 218], [90, 47, 78, 120, 170, 226], [100, 50, 83, 125, 177, 234], [120, 57, 91, 135, 188, 247]] },
  'hip-abduction': { male: [[60, 28, 50, 79, 115, 156], [80, 38, 63, 95, 135, 179], [90, 43, 69, 103, 143, 188], [100, 47, 74, 109, 151, 197], [110, 51, 79, 115, 158, 205], [120, 55, 84, 121, 165, 213], [140, 62, 92, 131, 177, 227]], female: [[50, 23, 41, 65, 93, 126], [60, 26, 45, 69, 99, 132], [70, 29, 48, 73, 103, 137], [80, 31, 50, 76, 107, 142], [90, 33, 53, 79, 111, 146], [100, 34, 55, 82, 114, 150], [120, 38, 59, 87, 120, 157]] },
  'sled-leg-press': { male: [[60, 71, 115, 173, 242, 319], [80, 109, 162, 230, 309, 395], [90, 127, 184, 255, 338, 429], [100, 144, 205, 280, 366, 460], [110, 160, 224, 302, 392, 489], [120, 176, 243, 324, 417, 516], [140, 206, 278, 364, 462, 567]], female: [[50, 39, 73, 122, 183, 252], [60, 49, 87, 140, 204, 277], [70, 58, 100, 155, 223, 299], [80, 67, 111, 170, 240, 319], [90, 76, 122, 183, 256, 337], [100, 83, 132, 195, 270, 353], [120, 98, 150, 217, 296, 383]] },
  'leg-extension': { male: [[60, 36, 57, 85, 119, 156], [80, 48, 72, 103, 140, 180], [90, 53, 79, 111, 149, 191], [100, 58, 85, 119, 158, 201], [110, 63, 91, 126, 166, 209], [120, 68, 97, 132, 173, 218], [140, 76, 107, 144, 187, 233]], female: [[50, 19, 34, 55, 80, 109], [60, 22, 38, 59, 86, 115], [70, 24, 41, 64, 91, 121], [80, 27, 44, 67, 95, 126], [90, 29, 47, 71, 99, 131], [100, 31, 49, 74, 103, 135], [120, 34, 54, 79, 109, 142]] },
  'seated-leg-curl': { male: [[60, 29, 45, 67, 94, 123], [80, 39, 58, 83, 112, 144], [90, 44, 64, 90, 120, 152], [100, 48, 69, 96, 127, 161], [110, 52, 74, 102, 134, 168], [120, 56, 79, 107, 140, 175], [140, 63, 88, 118, 152, 188]], female: [[50, 17, 28, 43, 62, 83], [60, 19, 31, 47, 67, 88], [70, 21, 34, 51, 70, 93], [80, 23, 36, 53, 74, 97], [90, 25, 39, 56, 77, 100], [100, 26, 41, 59, 80, 103], [120, 29, 44, 63, 85, 109]] },
  'lat-pulldown': { male: [[60, 35, 50, 69, 90, 113], [80, 47, 64, 85, 108, 133], [90, 52, 70, 92, 116, 142], [100, 57, 76, 98, 123, 150], [110, 62, 81, 104, 130, 157], [120, 66, 86, 110, 136, 164], [140, 74, 95, 120, 148, 177]], female: [[50, 20, 30, 42, 56, 72], [60, 23, 33, 46, 60, 76], [70, 25, 36, 49, 64, 81], [80, 27, 38, 52, 68, 85], [90, 29, 41, 55, 71, 88], [100, 31, 43, 57, 74, 91], [120, 34, 47, 62, 79, 97]] },
  'dumbbell-bench-press': { male: [[60, 13, 20, 30, 42, 55], [80, 19, 28, 40, 53, 68], [90, 22, 32, 44, 58, 74], [100, 25, 36, 48, 63, 79], [110, 28, 39, 52, 68, 84], [120, 31, 42, 56, 72, 89], [140, 36, 48, 63, 80, 97]], female: [[50, 5, 10, 16, 25, 34], [60, 7, 12, 19, 28, 38], [70, 8, 14, 21, 30, 41], [80, 9, 15, 23, 33, 44], [90, 10, 17, 25, 35, 46], [100, 12, 18, 27, 37, 48], [120, 14, 21, 30, 41, 53]] },
  'incline-dumbbell-bench-press': { male: [[60, 14, 21, 29, 39, 49], [80, 22, 29, 39, 50, 62], [90, 25, 33, 44, 55, 68], [100, 28, 37, 48, 60, 73], [110, 31, 41, 52, 65, 78], [120, 34, 44, 56, 69, 83], [140, 40, 51, 63, 77, 91]], female: [[50, 6, 10, 16, 23, 31], [60, 7, 12, 19, 26, 35], [70, 9, 14, 21, 29, 38], [80, 10, 16, 23, 31, 41], [90, 12, 18, 25, 34, 43], [100, 13, 19, 27, 36, 46], [120, 15, 22, 30, 40, 50]] },
  'barbell-curl': { male: [[60, 15, 24, 36, 50, 66], [80, 22, 33, 46, 63, 80], [90, 25, 36, 51, 68, 87], [100, 28, 40, 55, 73, 92], [110, 31, 44, 60, 78, 97], [120, 34, 47, 63, 82, 102], [140, 39, 53, 71, 90, 111]], female: [[50, 6, 12, 20, 31, 43], [60, 8, 14, 23, 34, 47], [70, 9, 16, 26, 37, 51], [80, 11, 18, 28, 40, 54], [90, 12, 20, 30, 43, 57], [100, 13, 21, 32, 45, 59], [120, 15, 24, 36, 49, 64]] },
  'ez-curl': { male: [[60, 18, 26, 37, 49, 62], [80, 25, 35, 46, 60, 75], [90, 28, 38, 51, 65, 80], [100, 31, 42, 55, 70, 85], [110, 34, 45, 59, 74, 90], [120, 37, 48, 62, 78, 95], [140, 42, 54, 69, 85, 103]], female: [[50, 9, 14, 22, 31, 40], [60, 11, 17, 25, 35, 45], [70, 13, 20, 28, 38, 49], [80, 15, 22, 31, 41, 53], [90, 17, 24, 33, 44, 56], [100, 19, 26, 36, 47, 59], [120, 22, 30, 40, 52, 64]] },
  'dumbbell-curl': { male: [[60, 6, 11, 18, 26, 36], [80, 8, 14, 22, 32, 42], [90, 9, 16, 24, 34, 45], [100, 11, 17, 26, 36, 48], [110, 12, 19, 28, 38, 50], [120, 13, 20, 29, 40, 52], [140, 15, 22, 32, 44, 56]], female: [[50, 3, 6, 11, 16, 22], [60, 4, 7, 12, 18, 24], [70, 4, 8, 13, 19, 26], [80, 5, 9, 14, 20, 27], [90, 6, 10, 15, 22, 29], [100, 6, 10, 16, 23, 30], [120, 7, 12, 18, 25, 32]] },
  'hammer-curl': { male: [[60, 7, 12, 18, 26, 34], [80, 11, 16, 24, 33, 42], [90, 12, 19, 27, 36, 46], [100, 14, 21, 29, 39, 49], [110, 16, 23, 31, 41, 52], [120, 17, 25, 34, 44, 55], [140, 20, 28, 38, 49, 61]], female: [[50, 4, 7, 11, 15, 20], [60, 5, 8, 12, 17, 22], [70, 6, 9, 13, 18, 24], [80, 6, 10, 14, 19, 25], [90, 7, 10, 15, 20, 26], [100, 7, 11, 16, 22, 28], [120, 9, 12, 17, 23, 30]] },
  'tricep-pushdown': { male: [[60, 14, 26, 43, 64, 89], [80, 22, 36, 56, 80, 107], [90, 25, 41, 62, 87, 115], [100, 29, 46, 67, 93, 122], [110, 32, 50, 72, 99, 129], [120, 35, 54, 77, 105, 135], [140, 41, 61, 86, 115, 147]], female: [[50, 7, 14, 24, 38, 53], [60, 9, 17, 28, 42, 59], [70, 11, 19, 31, 46, 63], [80, 12, 22, 34, 50, 67], [90, 14, 24, 37, 53, 71], [100, 16, 26, 40, 56, 75], [120, 19, 30, 44, 62, 81]] },
  'hack-squat': { male: [[60, 41, 73, 117, 171, 231], [80, 63, 102, 152, 213, 280], [90, 74, 115, 168, 232, 302], [100, 84, 127, 183, 249, 321], [110, 93, 139, 197, 265, 340], [120, 102, 150, 210, 281, 357], [140, 119, 171, 235, 309, 389]], female: [[50, 19, 43, 78, 124, 176], [60, 24, 50, 87, 135, 190], [70, 28, 56, 95, 145, 202], [80, 32, 62, 102, 154, 212], [90, 36, 67, 109, 162, 221], [100, 40, 72, 115, 169, 230], [120, 46, 80, 126, 182, 245]] },
  'close-grip-bench-press': { male: [[60, 35, 49, 66, 86, 107], [80, 55, 72, 93, 116, 140], [90, 64, 83, 105, 129, 155], [100, 73, 93, 116, 142, 169], [110, 82, 103, 127, 154, 182], [120, 90, 112, 137, 165, 194], [140, 106, 129, 156, 186, 217]], female: [[50, 16, 26, 39, 55, 72], [60, 20, 31, 46, 63, 82], [70, 24, 37, 52, 70, 90], [80, 28, 41, 58, 77, 97], [90, 32, 46, 63, 83, 104], [100, 36, 50, 68, 88, 110], [120, 42, 58, 77, 99, 122]] },
  'dumbbell-lateral-raise': { male: [[60, 3, 7, 13, 20, 29], [80, 5, 10, 16, 25, 34], [90, 6, 11, 18, 27, 37], [100, 7, 12, 19, 28, 39], [110, 8, 13, 21, 30, 40], [120, 8, 14, 22, 32, 42], [140, 10, 16, 25, 34, 46]], female: [[50, 3, 5, 8, 12, 16], [60, 3, 6, 9, 13, 17], [70, 3, 6, 9, 14, 18], [80, 4, 6, 10, 14, 19], [90, 4, 7, 10, 15, 20], [100, 4, 7, 11, 15, 20], [120, 5, 8, 12, 16, 21]] },
  'machine-calf-raise': { male: [[60, 31, 63, 110, 168, 236], [80, 49, 88, 141, 207, 282], [90, 57, 99, 155, 224, 302], [100, 65, 110, 169, 240, 320], [110, 73, 120, 181, 255, 337], [120, 81, 129, 193, 269, 353], [140, 95, 147, 214, 294, 382]], female: [[50, 16, 40, 75, 121, 176], [60, 21, 47, 84, 133, 190], [70, 25, 53, 93, 144, 203], [80, 30, 59, 101, 154, 215], [90, 33, 65, 108, 163, 225], [100, 37, 70, 115, 171, 234], [120, 44, 79, 126, 185, 251]] },
  'lying-tricep-extension': { male: [[60, 12, 20, 31, 45, 60], [80, 20, 30, 43, 59, 76], [90, 24, 35, 49, 65, 83], [100, 27, 39, 54, 71, 90], [110, 31, 44, 59, 77, 96], [120, 35, 48, 64, 83, 103], [140, 41, 56, 73, 93, 114]], female: [[50, 6, 11, 18, 27, 37], [60, 7, 12, 20, 29, 40], [70, 8, 14, 22, 32, 43], [80, 9, 15, 24, 34, 45], [90, 10, 17, 25, 36, 48], [100, 11, 18, 27, 38, 50], [120, 13, 20, 30, 41, 53]] },
  // Barbell (the total weight on your back), as people log it; the dumbbell table is per dumbbell.
  'bulgarian-split-squat': { male: [[60, 10, 25, 47, 77, 112], [80, 21, 41, 68, 103, 143], [90, 26, 48, 78, 115, 157], [100, 32, 55, 87, 126, 170], [110, 37, 62, 96, 136, 182], [120, 42, 69, 104, 146, 193], [140, 52, 82, 120, 165, 214]], female: [[50, 8, 18, 32, 50, 72], [60, 10, 20, 36, 55, 77], [70, 12, 23, 39, 59, 82], [80, 13, 25, 42, 63, 87], [90, 15, 27, 45, 66, 90], [100, 16, 29, 47, 69, 94], [120, 19, 33, 52, 74, 100]] },
  'stiff-leg-deadlift': { male: [[60, 45, 68, 99, 135, 175], [80, 66, 94, 130, 170, 215], [90, 76, 106, 143, 186, 232], [100, 85, 117, 156, 201, 248], [110, 94, 128, 168, 214, 264], [120, 103, 138, 180, 227, 278], [140, 119, 156, 201, 251, 304]], female: [[50, 24, 39, 59, 84, 111], [60, 29, 45, 67, 93, 121], [70, 33, 51, 74, 100, 130], [80, 37, 56, 80, 108, 138], [90, 41, 61, 85, 114, 145], [100, 45, 65, 91, 120, 152], [120, 51, 73, 100, 131, 164]] },
  'paused-bench-press': { male: [[60, 47, 62, 79, 99, 120], [80, 69, 87, 108, 131, 155], [90, 79, 98, 120, 145, 170], [100, 89, 109, 132, 158, 184], [110, 99, 120, 144, 170, 198], [120, 108, 129, 155, 182, 210], [140, 124, 148, 175, 204, 234]], female: [[50, 22, 32, 46, 62, 79], [60, 28, 40, 54, 71, 90], [70, 33, 46, 62, 80, 100], [80, 38, 52, 69, 88, 109], [90, 43, 58, 76, 96, 117], [100, 48, 63, 82, 103, 124], [120, 57, 73, 93, 115, 138]] },
  'face-pull': { male: [[60, 10, 21, 37, 57, 80], [80, 15, 29, 47, 69, 95], [90, 18, 32, 51, 75, 101], [100, 21, 35, 55, 80, 107], [110, 23, 39, 59, 84, 112], [120, 25, 42, 63, 89, 117], [140, 30, 47, 70, 97, 127]], female: [[50, 9, 17, 28, 43, 60], [60, 10, 19, 32, 47, 65], [70, 12, 22, 35, 51, 69], [80, 14, 24, 38, 54, 73], [90, 15, 26, 40, 57, 77], [100, 17, 28, 43, 60, 80], [120, 20, 31, 47, 65, 86]] },
  'cable-fly': { male: [[60, 4, 12, 26, 46, 69], [80, 8, 19, 36, 58, 84], [90, 10, 23, 41, 64, 91], [100, 13, 26, 45, 69, 98], [110, 15, 29, 49, 74, 104], [120, 17, 32, 53, 79, 109], [140, 21, 38, 60, 88, 119]], female: [[50, 2, 7, 15, 26, 39], [60, 3, 9, 18, 29, 43], [70, 4, 10, 19, 31, 46], [80, 5, 12, 21, 34, 48], [90, 6, 13, 23, 36, 51], [100, 7, 14, 24, 38, 53], [120, 8, 16, 27, 41, 57]] },
  // Abs: sit-ups in one set (reps, Strength Level's Sit Ups table, bodyweight converted from lb), or with weight on
  // (crunch machine, cable crunch, weighted sit-up) against Strength Level's Cable Crunch one-rep max table.
  'sit-ups': { male: [[60, 6, 29, 63, 104, 150], [80, 5, 24, 52, 84, 121], [90, 4, 22, 47, 77, 110], [100, 4, 20, 44, 71, 102], [110, 3, 19, 41, 66, 95], [120, 2, 17, 37, 61, 87], [140, 0.5, 14, 32, 53, 76]], female: [[50, 0.5, 17, 49, 88, 133], [60, 0.5, 16, 44, 79, 118], [70, 0.5, 14, 40, 71, 106], [80, 0.5, 12, 35, 63, 94], [90, 0.5, 11, 32, 57, 85], [100, 0.5, 10, 29, 52, 79], [120, 0.5, 8, 24, 45, 68]] },
  'cable-crunch': { male: [[60, 19, 34, 56, 83, 113], [80, 26, 44, 68, 97, 130], [90, 29, 48, 73, 103, 136], [100, 32, 51, 77, 108, 143], [110, 34, 55, 82, 113, 149], [120, 37, 58, 86, 118, 154], [140, 42, 64, 93, 127, 164]], female: [[50, 13, 25, 43, 64, 89], [60, 15, 29, 47, 70, 95], [70, 17, 31, 50, 74, 101], [80, 19, 34, 54, 78, 105], [90, 21, 36, 57, 81, 109], [100, 23, 39, 59, 85, 113], [120, 26, 42, 64, 90, 120]] },
  'dumbbell-tricep-extension': { male: [[60, 3, 8, 16, 26, 38], [80, 6, 12, 22, 33, 47], [90, 7, 14, 24, 37, 51], [100, 9, 16, 27, 40, 54], [110, 10, 18, 29, 43, 58], [120, 12, 20, 32, 45, 61], [140, 14, 24, 36, 51, 67]], female: [[50, 3, 6, 10, 16, 22], [60, 3, 7, 11, 17, 24], [70, 4, 7, 12, 18, 25], [80, 4, 8, 13, 20, 27], [90, 5, 9, 14, 21, 28], [100, 5, 10, 15, 22, 29], [120, 6, 11, 16, 23, 31]] }
};
// Exercise names (lower case) for those, from the library (Split Squat also matches its old name).
// Only for the anatomy's Strength view: abs and calves have no web lift, so they take these.
const MUSCLE_ONLY_LIFTS = () => [
  { label: 'Calf raise', key: 'machine-calf-raise', names: ['calf raise', 'calf raises', 'calves', 'machine calf raise', 'standing calf raise', 'seated calf raise'] },
  // Any sit-up or crunch counts (Lying Vertical Sit-Up, GHD Sit-Up…). Hard ones, where you lift your whole body against
  // gravity (vertical, inverted, hanging, GHD), carry your bodyweight as their load, so they score as a weighted set.
  { label: 'Sit-up', key: 'sit-ups', addedKey: 'cable-crunch', reps: true, match: /\bsit ?ups?\b|\bsitups?\b|\bcrunch(es)?\b/, names: ['sit-up', 'sit-ups', 'sit up', 'sit ups', 'situp', 'situps', 'weighted sit-up', 'decline sit-up', 'crunch', 'crunches', 'cable crunch', 'machine crunch', 'ab crunch', 'ab crunch machine', 'crunch machine', 'ab machine'] },
];
const OTHER_LIFTS = Object.entries({ 'Sumo Deadlift': 'sumo-deadlift', 'Front Squat': 'front-squat', 'Romanian Deadlift': 'romanian-deadlift', 'Hip Thrust': 'hip-thrust', 'Hip Abduction Machine': 'hip-abduction', 'Leg Press': 'sled-leg-press', 'Leg Extension': 'leg-extension', 'Seated Leg Curl': 'seated-leg-curl', 'Lat Pulldown': 'lat-pulldown', 'Dumbbell Bench Press': 'dumbbell-bench-press', 'Incline Dumbbell Press': 'incline-dumbbell-bench-press', 'Barbell Curl': 'barbell-curl', 'EZ Curl': 'ez-curl', 'Dumbbell Curl': 'dumbbell-curl', 'Hammer Curl': 'hammer-curl', 'Triceps Pushdown': 'tricep-pushdown', 'Hack Squat': 'hack-squat', 'Close-Grip Bench Press': 'close-grip-bench-press', 'Lateral Raise': 'dumbbell-lateral-raise', 'Calf Raise': 'machine-calf-raise', 'Skull Crusher': 'lying-tricep-extension', 'Split Squat': 'bulgarian-split-squat', 'Stiff-Legged Deadlift': 'stiff-leg-deadlift', 'Pause Bench Press': 'paused-bench-press', 'Face Pull': 'face-pull', 'Cable Fly': 'cable-fly', 'Overhead Triceps Extension': 'dumbbell-tricep-extension' })
  .map(([label, key]) => ({ label, key, names: [label.toLowerCase(), ...(libraryEntry(label)?.aliases || []), ...Object.keys(RENAMED).filter((old) => RENAMED[old] === label).map((old) => old.toLowerCase())] }));
// Incline bench (Marcus, 30 Nov): Strength Level's incline table sat at 90% of its bench at every level, but studies put
// a 25–30° incline at about 78–82% of the flat bench, and the gap grows with strength (a 40 kg bencher inclines about
// 37; a 300 kg bencher nowhere near 270). So incline's marks are the bench marks times a ratio that slides by level:
// Beginner 0.90, Novice 0.87, Intermediate 0.84, Advanced 0.81, Elite 0.78. Bench itself is untouched.
const INCLINE_RATIO = [0.9, 0.87, 0.84, 0.81, 0.78];
for (const sex of ['male', 'female']) STANDARDS['incline-bench-press'][sex] = STANDARDS['bench-press'][sex].map(([bodyweight, ...marks]) => [bodyweight, ...marks.map((mark, level) => Math.round(mark * INCLINE_RATIO[level] * 10) / 10)]);
/* Abs one whole level harder than Strength Level's tables, for everyone (Marcus, 3 Dec: 20 vertical sit-ups read as Elite
   5.6; Advanced 4.6 is more realistic). Each level's mark is the next one's old mark; Elite starts one old step past it. */
for (const key of ['sit-ups', 'cable-crunch']) for (const sex of ['male', 'female']) STANDARDS[key][sex] = STANDARDS[key][sex].map(([bodyweight, ...marks]) => [bodyweight, ...marks.slice(1), Math.round(marks[4] + (marks[4] - marks[3]))]);
const standardAt = (rows, bodyweight) => {
  if (!rows?.length) return null;
  if (bodyweight <= rows[0][0]) return rows[0].slice(1);
  if (bodyweight >= rows.at(-1)[0]) return rows.at(-1).slice(1);
  const upper = rows.findIndex((row) => row[0] >= bodyweight);
  const [low, high] = [rows[upper - 1], rows[upper]];
  const share = (bodyweight - low[0]) / (high[0] - low[0]);
  return low.slice(1).map((value, index) => value + (high[index + 1] - value) * share);
};
const LEVELS = ['Beginner', 'Novice', 'Intermediate', 'Advanced', 'Elite'];
// How much the shape bends between corners: 0 straight, 1 a full smooth curve.
const WEB_CURVE = 0;
// Clockwise from the top: legs at the top, push down the right side, pull down the left.
// The names each web lift counts, in any case and with or without hyphens ("Pull-up" is "pull up"). Barbell versions
// only: dumbbell, Smith and machine presses have their own (lighter) standards, so they don't count here. Harder
// variants (pause, close-grip, deficit…) count for their main lift through HARDER_VARIANTS.
const WEB_LIFTS = [
  { label: 'Squat', key: 'squat', names: ['squat', 'squats', 'back squat', 'barbell squat', 'barbell back squat'] },
  { label: 'Bench', key: 'bench-press', names: ['bench press', 'bench', 'barbell bench press', 'flat bench', 'flat bench press', 'flat barbell bench press'] },
  { label: 'Incline bench', key: 'incline-bench-press', names: ['incline bench press', 'incline bench', 'incline barbell bench press', 'incline barbell bench', 'incline barbell press', 'barbell incline bench press', 'incline press'] },
  { label: 'Overhead', key: 'shoulder-press', names: ['overhead press', 'shoulder press', 'military press', 'ohp', 'standing overhead press', 'barbell overhead press', 'strict press', 'barbell shoulder press'] },
  { label: 'Pull-up', key: 'pull-ups', names: ['pull up', 'pull ups', 'pullup', 'pullups', 'chin up', 'chin ups', 'chinup', 'chinups', 'weighted pull up', 'weighted pull ups', 'weighted chin up', 'weighted chin ups'], reps: true },
  { label: 'Row', key: 'bent-over-row', names: ['barbell row', 'bent over row', 'barbell bent over row', 'bent over barbell row', 'pendlay row'] },
  { label: 'Deadlift', key: 'deadlift', names: ['deadlift', 'deadlifts', 'conventional deadlift', 'barbell deadlift'] }
];
const HARD_SIT_UP = /vertical|inverted|inversion|upside|hanging|\bghd\b|glute ham|roman chair|gravity boot|\b90\b/;
// How much harder a sit-up is by its angle (Marcus, 30 Nov), as normal sit-ups: on a 45° bench gravity works over about
// 1.7 times the range of a flat one (from 45° below level to upright), hanging vertical twice the range plus holding
// yourself with the hip flexors, so 3. "45° sit-up × 10" counts as 17 sit-ups on the sit-up table.
const DECLINE_SIT_UP = /\b45\b|45°|decline|incline bench sit|slant/;
const sitUpFactor = (name) => (HARD_SIT_UP.test(name) ? 3 : DECLINE_SIT_UP.test(name) ? 1.7 : 1);
const liftNames = new Map(); /* asked for every set of every lift: remembered (1 Dec: 160 ms of a Trends redraw) */
const liftName = (name) => { let key = liftNames.get(name); if (key === undefined) { key = String(name || '').toLowerCase().replace(/[-_]/g, ' ').replace(/\s+/g, ' ').trim(); if (liftNames.size > 5000) liftNames.clear(); liftNames.set(name, key); } return key; };
// 0 … 5 where 1 is Beginner and 5 Elite; past Elite it keeps going by the Advanced→Elite step.
const levelScore = (value, marks) => {
  if (!(value > 0) || !marks) return 0;
  if (value < marks[0]) return value / marks[0];
  for (let index = 0; index < 4; index += 1) if (value < marks[index + 1]) return index + 1 + (value - marks[index]) / (marks[index + 1] - marks[index]);
  return 5 + (value - marks[4]) / Math.max(1, marks[4] - marks[3]);
};
let measurer;
const textWidth = (text, font) => {
  measurer ||= document.createElement('canvas').getContext('2d');
  measurer.font = `${font} ${getComputedStyle(document.body).fontFamily}`;
  return measurer.measureText(text).width;
};
// A level's number cut, not rounded, to one decimal, so 4.99 reads 4.9 next to "Advanced", never 5.0.
const levelNumber = (score) => (Math.floor(Math.min(score, 9.99) * 10) / 10).toFixed(1);
const levelWord = (score) => (score >= 5.25 ? 'Elite\u2009+' : score >= 1 ? LEVELS[Math.min(5, Math.floor(score)) - 1] : score > 0 ? 'Below Beginner' : '');
// The same, short (Int. 3.6), where room is tight; the level key underneath spells each one out.
const levelShort = (score) => (score >= 5.25 ? 'Elite\u2009+' : score >= 1 ? ['Beg.', 'Nov.', 'Int.', 'Adv.', 'Elite'][Math.min(5, Math.floor(score)) - 1] : score > 0 ? 'Below Beg.' : '');

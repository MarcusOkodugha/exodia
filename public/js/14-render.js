'use strict';
// render(): draws the whole page.

// Once, for anyone on Home who hasn't given their height, weight and sex yet: the clay pill above the box, pointing
// left to You (Settings sits on the left, behind the menu). It stays until they've opened You or filled it in.
const askBodyOnce = () => {
  if (view.bodyAsked || view.route !== 'home' || state.demo || view.sandbox || onboarding() || !state.sessions.length) return;
  view.bodyAsked = true;
  if (state.body?.kg && state.body?.sex && state.body?.cm) return;
  try {
    if (localStorage.getItem('exodia.bodyAsked')) return;
    localStorage.setItem('exodia.bodyAsked', '1');
    localStorage.setItem('exodia.bodyPill', 'waiting');
  } catch { return; }
};
// Done card (Marcus, 28 Nov): when Marcus has made what someone asked for, a notice with url /#/done carries what they
// said and what's done. It shows once on Home as the banner (over the page, so nothing moves) and stays until tapped;
// Log it opens the box. Sent from a session with the D1 command in CLAUDE.md ("Done card").
const doneSeen = () => { try { return JSON.parse(localStorage.getItem('exodia.doneSeen') || '[]'); } catch { return []; } };
// Tips, each shown once ever on this device, one per open, as the grey hint inside the box for a few seconds
// (Marcus, 29 Nov: never a banner over the page): how to log (new people), how to change a day, the panel's arrow.
const tipsSeen = () => { try { return JSON.parse(localStorage.getItem('exodia.tips') || '[]'); } catch { return []; } };
const tipOnce = (key, ...lines) => {
  if (view.tipShown || tipsSeen().includes(key)) return false;
  try { localStorage.setItem('exodia.tips', JSON.stringify([...tipsSeen(), key])); } catch { return false; }
  view.tipShown = true;
  showBoxTip(lines);
  return true;
};
// Whether you have opened Exodia on a computer, known on all your devices: a mark beside the levels you were shown, which already go
// everywhere. It is 0, so it never counts as a level, and waits until there are levels, so it never looks like the first of them.
const COMPUTER = 'on-computer';
const computerSeen = () => {
  if (!onComputer() || view.computerMarked || !view.syncedAt || state.demo || view.sandbox) return;
  if (!Object.keys(state.levelsSeen || {}).some((key) => key.startsWith('up:'))) return;
  view.computerMarked = true;
  if (COMPUTER in state.levelsSeen) return;
  setTimeout(() => { if (view.sandbox || state.demo) return; state.levelsSeen = { ...state.levelsSeen, [COMPUTER]: 0 }; save(); }, 0);
};
const showTipOnce = () => {
  computerSeen();
  if (view.route !== 'home' || state.demo || view.sandbox || onboarding() || view.composer) return;
  const days = state.sessions.filter((session) => session.exercises.length || session.cardio).length;
  if (days < 3 && tipOnce('log', 'Try "bench 100x5", or tap + for a lift')) return;
  if (days >= 1 && tipOnce('edit', 'Hold a day to change it', 'Swipe a set left to delete it')) return;
  if (days >= 1 && !sayMouse && tipOnce('icons', 'Hold an icon to see what it does')) return;
  /* after a few days, and only once your other devices have been heard (Marcus, 30 Dec) */
  if (days >= 3 && !onComputer() && view.syncedAt && !(COMPUTER in (state.levelsSeen || {}))) tipOnce('computer', 'Use Exodia on your computer too', 'The link is in Settings');
};
const showDoneOnce = () => {
  if (view.toast || view.route !== 'home' || state.demo || view.sandbox || onboarding()) return;
  const notice = (view.social?.notices || []).find((one) => String(one.url || '').startsWith('/#/done') && !doneSeen().includes(one.id));
  if (!notice) return;
  try { localStorage.setItem('exodia.doneSeen', JSON.stringify([...doneSeen(), notice.id].slice(-50))); } catch { /* shown once per open then */ }
  // /#/done?log=Squat%20 starts the box with those words, so they only type the number (Marcus, 29 Nov).
  const params = new URLSearchParams(String(notice.url).split('?')[1] || '');
  const draft = params.get('log') || '';
  // msg=1: a message from Exodia (Marcus, 29 Nov): its title on top, the reply under it, no "You asked".
  view.toast = params.get('msg') ? { kind: 'info', title: notice.title, text: notice.body, pinned: true, draft, act: { label: 'Log it', action: 'done-log' } } : { kind: 'info', title: notice.body, text: `You asked: “${notice.title}”`, pinned: true, draft, act: { label: 'Log it', action: 'done-log' } };
  // Marcus sees in Admin that it reached them.
  noteUse('seen', `done:${notice.id}`);
  sendUse();
};
// Your anatomy is ready (Marcus, 29 Nov): the first time what someone added rates their muscles (bodyweight, sex and
// a lift), a clay pill above the box (the same one as Back to Marcus, arrow the other way) takes them to Trends. It
// stays until they've been to Trends. Never for people who have seen their levels already.
const ANATOMY_KEY = 'exodia.anatomyNudge';
const anatomyNudge = () => { try { return localStorage.getItem(ANATOMY_KEY) || ''; } catch { return 'done'; } };
const showAnatomyOnce = () => {
  if (view.route === 'trends' && ['waiting', 'see'].includes(anatomyNudge())) { try { localStorage.setItem(ANATOMY_KEY, 'done'); } catch {} }
  if (!view.anatomyCheck || view.pending?.length || state.demo || view.sandbox || onboarding()) return;
  view.anatomyCheck = false;
  // A lift logged from a done card ("log your best squat"): the pill shows even for people who know Trends.
  if (anatomyNudge() === 'next') { try { localStorage.setItem(ANATOMY_KEY, 'see'); } catch {} return; }
  if (anatomyNudge() || Object.values(state.levelsSeen || {}).some((rank) => Number(rank) > 0)) return;
  const levels = muscleLevels();
  if (!levels || !Object.values(levels).some((level) => level > 0)) return;
  try { localStorage.setItem(ANATOMY_KEY, 'waiting'); } catch {}
};
// One clay pill at a time above the box (Marcus, 29 Nov: the Back to Marcus button, never a white banner over the
// page). Its arrow points where it takes you: right to Trends, left to You, up or down on Trends to Every session.
const kept = (key) => { try { return localStorage.getItem(key) || ''; } catch { return ''; } };
const keep = (key, value) => { try { if (value) localStorage.setItem(key, value); else localStorage.removeItem(key); } catch {} };
const NEWS_MS = 10000;
// Swiped away (Marcus, 30 Nov: "when someone clearly wants it gone, it goes"): each pill is done for good, the way its
// own end would be. A tap beside the Copy pill only steps it aside until the next time you're on Home.
const pillGone = (key) => {
  if (key.startsWith('copy-') && view.copyAgain) view.copyAgain = view.copyOpen = null; /* brought back from Notifications: it waits there again */
  else if (key === 'log') { if (view.changeLog) logShut(); }
  else if (key === 'news') keep('exodia.highlightsSeen', HIGHLIGHTS.map(([id]) => id).join(','));
  else if (key === 'anatomy') keep(ANATOMY_KEY, 'done');
  else if (key === 'body') keep('exodia.bodyPill', 'done');
  else if (key === 'home') { keep(HOME_KEY, 'done'); view.homeOpen = false; }
  else if (key === 'visits') keep('exodia.visitsPill', '');
  else if (key === 'cut') view.cutHidden = true; /* the text itself still waits */
  else if (key.startsWith('copy-')) keep('exodia.copyHidden', [...kept('exodia.copyHidden').split('|').filter(Boolean), `${key.slice(5).split(':')[0]}:${todayIso()}`].slice(-20).join('|')); /* that friend, for the day */
  else if (key.startsWith('up-')) momentSeen(moments()[0]);
};
// Training together today and a friend in it logged something you don't have (Marcus, 30 Nov): the pill opens into
// their lifts, each with its own +. While it's open it stays over your day as you copy, one lift after another.
const copyPillNow = () => {
  /* one you missed, brought back from Notifications (43-missed.js): the same card, also for a day that has passed */
  if (view.copyAgain && view.copyOpen === view.copyAgain.handle && featureOn('friends')) {
    const { handle, date } = view.copyAgain, friend = withByHandle(handle, date), lifts = copyable(friendDay(friend, date), date);
    if (friend && lifts.length) return { key: `copy-${handle}:again`, label: `${friend.name.split(' ')[0]} logged ${lifts.length === 1 ? lifts[0].name : `${lifts.length} lifts`}${date === todayIso() ? '' : ` ${plainWhen(date)}`}`, action: 'copy-open', handle, date, dir: 'up', friend, lifts };
  }
  view.copyAgain = null;
  if (view.route === 'home' && featureOn('friends')) {
    const plan = togetherPlan(todayIso());
    const mineIn = plan?.members?.some((member) => member.me);
    const shown = kept('exodia.copyHidden').split('|');
    for (const member of mineIn ? plan.members.filter((one) => !one.me && one.handle) : []) {
      const friend = withByHandle(member.handle, todayIso());
      const lifts = copyable(friendDay(friend, todayIso()), todayIso());
      const key = `${member.handle}:${lifts.map((exercise) => exercise.name).join(',')}`;
      if (friend && lifts.length && !shown.includes(key) && !shown.includes(`${member.handle}:${todayIso()}`) && view.copySnoozed !== member.handle) return { key: `copy-${key}`, hideKey: key, label: `${friend.name.split(' ')[0]} logged ${lifts.length === 1 ? lifts[0].name : `${lifts.length} lifts`} · Copy`, action: 'copy-open', handle: member.handle, date: todayIso(), dir: 'up', friend, lifts };
    }
  }
  return null;
};
// Exodia on the Home Screen (Marcus, 28 Dec, picked from three pictures): on an iPhone nothing said how, so someone new stayed in a
// browser tab, where no notification ever comes. Only someone who came in from now on, on an iPhone, in Safari or Chrome (the others
// can't, or do it another way), after their first set. The first day it goes before the anatomy, later after it; closed or swiped, it is done.
const HOME_KEY = 'exodia.homeTip';
const homeSteps = () => {
  const ua = navigator.userAgent;
  if (!/iPhone/.test(ua) || navigator.standalone || window.matchMedia('(display-mode: standalone)').matches) return null;
  const safari = Number(/Version\/(\d+)[\d.]* Mobile\/\w+ Safari/.exec(ua)?.[1]) || 0;
  if (!/CriOS/.test(ua) && !safari) return null;
  return [/CriOS/.test(ua) ? 'Tap Share, in the address bar' : safari >= 26 ? 'Tap ••• beside the address, then Share' : 'Tap Share, under the page', 'Scroll down to Add to Home Screen, then Add'];
};
const homePill = () => {
  const at = kept(HOME_KEY);
  if (!at || at === 'done' || view.route !== 'home' || !state.sessions.some((session) => session.exercises.length)) return null;
  const steps = homeSteps();
  return steps && { key: 'home', label: 'Keep Exodia on your Home Screen', action: 'home-tip', dir: 'down', steps };
};
const pillNow = () => {
  if (view.route !== 'home') view.copySnoozed = null; /* back on Home, the Copy pill has its second chance */
  if (view.copyOpen && !showSheet()) { const open = copyPillNow(); if (open) return open; view.copyOpen = null; }
  if (showSheet() || view.menu || view.editDay || view.composer || (view.justAdded && Date.now() - view.justAdded.at < 15000) || state.demo || view.sandbox) return null; /* never over a day you're logging into */
  /* A friend's lift to copy goes first: it only matters during the workout (8 Dec: a waiting pill could hide it) */
  const copy = copyPillNow();
  if (copy) return copy;
  const text = cutPill(); /* a long text that waits to be saved (17i-ideas.js) */
  if (text) return text;
  const home = homePill();
  if (home && kept(HOME_KEY) === 'waiting') keep(HOME_KEY, todayIso());
  if (home && (view.homeOpen || kept(HOME_KEY) === todayIso())) return home;
  if (['waiting', 'see'].includes(anatomyNudge()) && view.route !== 'trends') return { key: 'anatomy', label: anatomyNudge() === 'see' ? 'See your anatomy' : 'Your anatomy is ready', action: 'anatomy-go', dir: 'right' };
  if (kept('exodia.bodyPill') === 'waiting') {
    if (view.route === 'you' || (state.body?.kg && state.body?.sex && state.body?.cm)) keep('exodia.bodyPill', 'done');
    else if (view.route === 'home' || view.route === 'trends') return { key: 'body', label: state.body?.kg ? 'Add your height' : 'Add your height and weight', action: 'body-go', dir: 'left' };
  }
  // A level-up or PR you haven't seen (Marcus, 30 Nov: a friend never went to Trends and missed it). It opens by itself as soon as you're
  // not in the middle of something (38-moment.js); until then the pill says which, and a tap opens it.
  const up = view.route !== 'trends' && !view.moment && !kgAskNow() /* "is that right?" stands there: nothing to celebrate yet */ ? moments()[0] : null;
  if (up) return { key: `up-${up.id}`, label: momentComing(up), action: 'levelup-go', dir: 'right' };
  // The big things (Settings → What's new): once per new highlight, on Home, for 10 seconds, with an × (Marcus, 30 Nov:
  // it never went away); shown, closed or opened, it's done for good.
  const fresh = HIGHLIGHTS.filter(([id]) => !kept('exodia.highlightsSeen').split(',').includes(id));
  const newsDone = () => keep('exodia.highlightsSeen', HIGHLIGHTS.map(([id]) => id).join(','));
  if (fresh.length && !view.newsOpen && view.pillKey === 'news' && Date.now() - view.pillAt > NEWS_MS) newsDone();
  else if (view.route === 'you' && fresh.length) newsDone();
  else if (fresh.length && view.route === 'home' && state.sessions.length) return { key: 'news', label: `New: ${fresh[0][1].toLowerCase()}`, action: 'news-open', dir: view.newsOpen ? 'up' : 'down', fresh };
  const visits = Number(kept('exodia.visitsPill')) || 0;
  if (visits && view.route !== 'together') return { key: 'visits', label: `See your ${visits} gym ${visits === 1 ? 'visit' : 'visits'}`, action: 'visits-go', dir: view.route === 'trends' ? 'down' : 'right' };
  return home;
};
/* What's new after an update (Marcus, 26 Dec: "when I click update, I should be able to see the change log with that orange glow"; it
   was there from v204 and went with the quiet updates of v515). The card What's new already had, with the versions since you last saw it:
   after a tap on Exodia 2.0, never by itself. It stays until you close it: its head, a tap beside it, or a swipe. Held by tools/update-check.cjs. */
const LOG_KEY = 'exodia.logSeen';
const logSince = () => Object.keys(view.changes || {}).map(Number).filter((version) => version > view.changeLog.from && version <= view.changeLog.to).sort((one, two) => two - one).slice(0, 30);
const logOpen = () => { const to = view.appVersion, from = Number(kept(LOG_KEY)); if (!to || !from || from >= to || view.changeLog) return; view.changeLog = { from, to, at: Date.now() }; loadChanges(); if (view.changes) render(); };
/* The same card from the wide pill, whenever you like: the last ten versions, or everything since you last looked when that is more (Marcus, 28 Dec). */
const logLatest = () => { const to = Number(view.appVersion); if (!to) return; view.changeLog = { from: Math.min(Number(kept(LOG_KEY)) || to, to - 10), to, at: Date.now() }; loadChanges(); render(); };
const logShut = () => { keep(LOG_KEY, String(view.changeLog.to)); view.changeLog = null; };
/* Both What's new cards stand straight over the box and are exactly as wide as it, also over the open panel, the timeline and Mind (Marcus, 28 Dec:
   "It only works on home screen", "could be the same width as the prompt box"). Held by tools/news-check.cjs. */
const overBox = (card) => `<div class="overBox">${card}</div>`;
const logCard = () => {
  if (!view.changeLog || !view.changes || view.listening) return '';
  const since = logSince();
  if (!since.length) return '';
  return overBox(`<div class="newsCard newsLog anatomyGo" data-pill="log" style="--since:-${Math.min(3000, Date.now() - view.changeLog.at)}ms"><button class="newsHead" data-action="log-shut">What's new${ICONS.chevRight.replace('class="exChev"', 'class="exChev down"')}</button><div class="newsList">${since.map((version) => `<p class="newsItem"><b class="num">v${version}</b> ${view.changes[version].map(esc).join('<br>')}</p>`).join('')}</div><button class="newsAll" data-action="news-go">Everything in Settings${ICONS.chevRight.replace('class="exChev"', 'class="exChev back"')}</button></div>`);
};
const anatomyPill = () => {
  const log = logCard();
  if (log) return log;
  const pill = pillNow();
  if (!pill) return '';
  if (view.pillKey !== pill.key) {
    view.pillKey = pill.key; view.pillAt = Date.now();
    if (pill.lifts && !view.copyAgain) copyShown(pill.handle, pill.date);
    if (pill.key === 'news') setTimeout(() => timeStill(() => { const box = document.querySelector('.anatomyGo[data-pill="news"]'); if (view.pillKey !== 'news' || view.newsOpen) return; if (box) missedLeave(box, { id: 'news', kind: 'news', at: Date.now(), news: pill.fresh.map(([id]) => id) }); render(); }), NEWS_MS + 50);
  }
  // What's new opens upwards out of its pill: the big things, each one line, and at the bottom the way to all of it.
  if (pill.key === 'news' && view.newsOpen) return overBox(`<div class="newsCard anatomyGo" data-pill="news" style="--since:0ms"><button class="newsHead" data-action="news-open">What's new${ICONS.chevRight.replace('class="exChev"', 'class="exChev down"')}</button>${pill.fresh.map(([, title, text]) => `<p class="newsItem"><b>${esc(title)}</b> ${esc(text)}</p>`).join('')}<button class="newsAll" data-action="news-go">Everything in Settings${ICONS.chevRight.replace('class="exChev"', 'class="exChev back"')}</button></div>`);
  if (pill.key === 'home' && view.homeOpen) return `<div class="newsCard anatomyGo" data-pill="home" style="--since:0ms"><button class="newsHead" data-action="home-tip">${pill.label}${ICONS.chevRight.replace('class="exChev"', 'class="exChev down"')}</button>${pill.steps.map((step, at) => `<p class="newsItem"><b class="num">${at + 1}</b>&ensp;${step}</p>`).join('')}<p class="newsItem">Then it opens like an app, and can tell you when a friend wants to train</p></div>`;
  // The Copy pill opens upwards into the friend's lifts, each with its own + (as in Train together), and Copy all
  // (Marcus, 30 Nov).
  if (pill.lifts && view.copyOpen === pill.handle) return `<div class="newsCard copyCard anatomyGo" data-pill="${pill.key}" style="--since:0ms"><button class="newsHead" data-action="copy-open">${esc(pill.label.replace(/ · Copy$/, ''))}${ICONS.chevRight.replace('class="exChev"', 'class="exChev down"')}</button>${pill.lifts.map((exercise) => `<button class="copyLift" data-action="together-copy" data-handle="${pill.handle}" data-lift="${esc(exercise.name)}" data-date="${pill.date}" aria-label="Copy ${esc(pill.friend.name)}'s ${esc(exercise.name)}"><span class="copyLiftText"><b>${esc(exercise.name)}</b> ${esc(condenseSets(exercise.sets.map((set) => ({ kg: String(set.kg), reps: String(set.reps), ...(Number(set.sec) > 0 ? { sec: String(set.sec) } : {}), ...(set.warmup ? { warmup: true } : {}) })), exercise.name))}</span><span class="copyPlus" aria-hidden="true">${ICONS.plusThin}</span></button>`).join('')}${pill.lifts.length > 1 ? `<button class="newsAll copyAll" data-action="together-copy" data-handle="${pill.handle}" data-date="${pill.date}">Copy all</button>` : ''}</div>`;
  return `<button class="backHome anatomyGo" data-action="${pill.action}"${pill.handle ? ` data-handle="${pill.handle}" data-date="${pill.date}"` : ''} data-pill="${pill.key}" style="--since:-${Math.min(1500, Date.now() - view.pillAt)}ms">${pill.dir === 'left' ? ICONS.chevRight.replace('class="exChev"', 'class="exChev back"') : ''}${pill.label}${pill.close ? `<span class="pillX" data-action="${pill.close}" data-key="${esc(pill.hideKey)}" role="button" aria-label="Close">×</span>` : ''}${pill.dir === 'left' ? '' : ICONS.chevRight.replace('class="exChev"', `class="exChev${pill.dir === 'down' ? ' down' : pill.dir === 'up' ? ' up' : ''}"`)}</button>`;
};
// The gym visits pill on Trends: gone once Every session is on screen (and done for good), else its arrow says which
// way to scroll. Checked as the page scrolls, without drawing the page again.
const visitsPillCheck = () => {
  const pill = document.querySelector('.anatomyGo[data-pill="visits"]');
  if (!pill || view.route !== 'trends') return;
  const cal = document.querySelector('.trendsPage .calCard');
  if (!cal) return;
  const box = cal.getBoundingClientRect();
  if (box.top < innerHeight * 0.8 && box.bottom > 80) { keep('exodia.visitsPill', ''); pill.remove(); return; }
  pill.querySelector('.exChev')?.classList.toggle('up', box.bottom <= 80);
  pill.querySelector('.exChev')?.classList.toggle('down', box.bottom > 80);
};
let visitsTick = 0;
document.addEventListener('scroll', () => { if (!visitsTick) visitsTick = requestAnimationFrame(() => { visitsTick = 0; visitsPillCheck(); }); }, { capture: true, passive: true });
// A redraw that comes in while you turn a 3D body (a sync, friends refreshing) waits until you let go, so the body
// never stutters under your finger (Marcus, 19 Nov: Train together lagged while turning).
let renderHeld = false;
/* Not in the very moment you let go: the figure is still turning from your throw, and a redraw would make it stutter. */
document.addEventListener('b3ddragend', () => { if (renderHeld) { renderHeld = false; setTimeout(render, 400); } });
/* Hands, tilt and the 3D view work wherever a figure with their buttons is on screen: also the one opened from Home on a
   phone. That one was forgotten when it came (22 Dec): they were switched off in the same moment they were switched on. The computer has a figure on the right of every page, so
   there they work on every page (Marcus, 26 Dec: in Settings a click on the hand did nothing; tools/beside-check.cjs). */
const steerOff = () => {
  if (!(hands || tilt || lookMode) || desktopQuery.matches || ['trends', 'together', 'friend'].includes(view.route) || (view.route === 'home' && view.body3dOpen)) return;
  handsStop(); tiltStop(); lookStop();
};
/* Opening or closing the big figure changes only what lies over it (its tools). The page under it stays as it is, so nothing is
   rebuilt in the middle of the movement: that took a tenth of a second on a phone and the opening stuttered (22 Dec). */
let lastOver = '';
const drawOver = () => {
  steerOff();
  const html = openSwitch(), app = document.getElementById('app');
  if (!['trends', 'home', 'friend'].includes(view.route) || view.growOpen || !lastPageHtml || !lastPageHtml.endsWith(lastOver)) { render(); return; }
  if (html !== lastOver) {
    app.querySelectorAll(':scope > .openTools').forEach((tools) => tools.remove());
    app.insertAdjacentHTML('beforeend', html);
    lastPageHtml = lastPageHtml.slice(0, lastPageHtml.length - lastOver.length) + html;
    lastOver = html;
  }
  syncB3dList();
  if (view.besideOpen && !view.body3dOpen) requestAnimationFrame(besideBack);
  timeSync();
};
// Never stuck: any finger lifted anywhere, or leaving the window, ends the hold.
for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, () => setTimeout(() => { if (document.documentElement.classList.contains('b3dDrag')) { document.documentElement.classList.remove('b3dDrag'); document.dispatchEvent(new Event('b3ddragend')); } }, 0));
// Safari colours its top bar from the page's theme colour: with the menu open it takes the dimmed page's colour, as
// the page under the scrim, instead of staying near-white over it (Marcus, 1 Dec).
let tintShown = null;
const tintUnder = {};
const topTint = () => {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  if (!meta.dataset.base) meta.dataset.base = meta.getAttribute('content') || '';
  const dim = Boolean(document.querySelector('.overlay .scrim'));
  document.documentElement.classList.toggle('menuOpen', dim); /* the page holds still under the open menu */
  if (dim === tintShown) return;
  if (inTheDark()) { tintShown = dim; return; } /* the brain's bar stays dark under the menu */
  tintShown = dim;
  const say = (colour) => { if (brainOn() && !veilBusy) barPaint(colour); else meta.setAttribute('content', colour); };
  if (!dim) { say(meta.dataset.base); return; }
  const page = document.documentElement.classList.contains('night') ? 'night' : 'day'; if (tintUnder[page]) { say(tintUnder[page]); return; } /* asked once for each: asking lays the whole page out in the middle of the tap */
  const probe = document.createElement('i');
  probe.style.cssText = 'position:fixed;width:0;height:0;color:var(--underScrim)';
  document.body.appendChild(probe);
  const said = getComputedStyle(probe).color, scale = /^color\(/.test(said) ? 255 : 1; /* color(srgb 0.8 …) or rgb(204 …) */
  const [r, g, b] = (said.replace(/^color\(srgb/, '').match(/[\d.]+/g) || []).map((v) => Number(v) * scale);
  probe.remove();
  if (Number.isFinite(b)) say(tintUnder[page] = `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`);
};
let lastPageHtml = ''; /* the page as last put on screen; anything that changes the page by hand clears it */
let redrawing = false;
/* Undo and Redo banners are one line, the way iOS and Android do it (Marcus, 5 Dec: "remove the x and the bottom text so
   it looks cleaner, inline"): what happened on the left, the action on the right. Swipe or wait to dismiss; tapping the
   words dismisses too. Banners with more to read or a detail to open keep their two lines. */
const toastInline = (toast) => Boolean((toast.undo || toast.redo) && !toast.detail && !toast.act && !toast.pr);
/* What's typed in the box is kept on the phone, so it's still there after the app was closed (21 Dec: a long note
   was lost when the phone closed the app). Cleared once it's sent. */
const DRAFT_KEY = 'exodia.draft';
let draftKept = null;
const keepDraft = () => {
  if (view.sandbox || view.preview || view.renaming) return;
  const text = view.draft || '';
  if (text === draftKept) return;
  draftKept = text;
  try {
    if (text.trim()) localStorage.setItem(DRAFT_KEY, JSON.stringify({ text, at: Date.now() }));
    else localStorage.removeItem(DRAFT_KEY);
  } catch {
    /* private mode: nothing kept */
  }
};
/* Nothing you read, open or write jumps because the page is drawn again (a sync, a friend, a version read in): the one place for it,
   for every page and list, so a new list has it by itself (Marcus, 28 Dec: "I scroll a little bit and oof, something reloads and it
   snaps up again"). Every box you scrolled is known here; before a redraw its place, the line at the top of what you read, what is
   unfolded and the field you write in are noted, after it they are put back. Held by tools/stay-check.cjs. */
const rolled = new Set();
document.addEventListener('scroll', ({ target }) => { if (target.nodeType === 1 && target.id !== 'app') rolled.add(target); }, { capture: true, passive: true });
const ROLL_OWN = '.sheetBody, .right, .calScroll, .tgWho, .timeline, .timeline *, textarea, input'; /* they keep their own place */
const kindOf = (node) => `${node.tagName.toLowerCase()}${node.classList[0] ? `.${CSS.escape(node.classList[0])}` : ''}`;
const twinOf = ({ kind, words, nth }, app) => { let left = nth; for (const node of app.querySelectorAll(kind)) if ((words === null || node.textContent.slice(0, 160) === words) && left-- === 0) return node; return null; };
const markOf = (node, app, byWords = false) => { const kind = kindOf(node), words = byWords ? node.textContent.slice(0, 160) : null; let nth = 0; for (const one of app.querySelectorAll(kind)) { if (one === node) break; if (words === null || one.textContent.slice(0, 160) === words) nth++; } return { node, kind, words, nth }; };
/* a few lines of what is in sight, from the top: the first one that is still there after the redraw says how far everything moved */
const readingAt = (app) => {
  const page = app.querySelector('.page'), room = page?.getBoundingClientRect(), found = [];
  if (!room || scroller().scrollTop < 5) return found;
  for (let y = 90; y < innerHeight - 120 && found.length < 5; y += 60) for (const across of [0.2, 0.5]) { const node = document.elementFromPoint(room.left + room.width * across, y); if (node && node !== page && page.contains(node) && node.textContent.trim() && node.offsetHeight < innerHeight / 2 && !found.some((one) => one.node === node)) found.push({ ...markOf(node, app, true), top: node.getBoundingClientRect().top }); }
  return found;
};
const BY_HAND = /^(click|pointer|mouse|touch|key|input|change|hashchange|popstate|submit)/;
const rolledNow = (app) => [...rolled].filter((node) => (node.isConnected ? app.contains(node) && (node.scrollTop || node.scrollLeft) && !node.matches(ROLL_OWN) : rolled.delete(node) && false)).map((node) => ({ ...markOf(node, app), top: node.scrollTop, left: node.scrollLeft }));
/* after a new version was loaded a list can still be on its way (what's new is read in): it is put back when it is there, unless you were quicker */
let rolledLate = null;
const lateBack = (app) => { if (!rolledLate) return; if (location.hash !== rolledLate.hash || lastUserAt > rolledLate.at || Date.now() - rolledLate.at > 15000) { rolledLate = null; return; } rolledLate.boxes = rolledLate.boxes.filter((one) => !boxBack(one, app)); if (!rolledLate.boxes.length) rolledLate = null; };
const placesNow = (app) => {
  const boxes = rolledNow(app);
  const field = document.activeElement, typing = field && app.contains(field) && field.matches('input, textarea') ? { ...markOf(field, app), id: field.id, data: JSON.stringify(field.dataset), value: field.value, caret: (() => { try { return [field.selectionStart, field.selectionEnd]; } catch { return null; } })() } : null;
  return { hash: location.hash, boxes, typing, unfolded: [...app.querySelectorAll('details')].filter((node) => node.open).map((node) => markOf(node, app, true)),
    reading: BY_HAND.test(window.event?.type || '') || view.brain || view.scrollTarget || view.scrollTo || view.trendScroll || view.focusSet || typing?.node.dataset.field ? [] : readingAt(app) }; /* what your own tap moves is the tap's */
};
const boxBack = ({ kind, words, nth, top, left }, app) => {
  const box = twinOf({ kind, words, nth }, app); if (!box) return false;
  box.scrollTop = top; box.scrollLeft = left; rolled.add(box);
  return Math.abs(box.scrollTop - top) < 2;
};
const placesBack = (was, app) => {
  if (was.hash !== location.hash) return;
  for (const one of was.unfolded) if (!one.node.isConnected) { const node = twinOf(one, app); if (node) node.open = true; }
  for (const one of was.boxes) if (!one.node.isConnected) {
    const box = twinOf(one, app); if (!box) continue;
    if (box.innerHTML === one.node.innerHTML) box.replaceChildren(...one.node.childNodes); /* the same words: the very lines you were reading stay */
    boxBack(one, app);
  }
  for (const one of was.reading) {
    const node = one.node.isConnected ? one.node : twinOf(one, app); if (!node) continue;
    const moved = node.getBoundingClientRect().top - one.top; if (Math.abs(moved) >= 1) scroller().scrollTop += moved;
    break;
  }
};
/* the field you write in, for every field the page has no own way for */
const typingBack = ({ typing, hash }, app) => {
  if (!typing || typing.node.isConnected || hash !== location.hash || (document.activeElement && document.activeElement !== document.body)) return;
  const field = typing.id ? document.getElementById(typing.id) : [...app.querySelectorAll(typing.kind)].filter((node) => JSON.stringify(node.dataset) === typing.data)[0]; if (!field) return;
  if (field.value !== typing.value && field.type !== 'file' && field.type !== 'checkbox') field.value = typing.value;
  field.focus({ preventScroll: true }); try { if (typing.caret?.[0] != null) field.setSelectionRange(...typing.caret); } catch { /* a number or a time has no caret */ }
};
/* On Home the closed days that look the same stay as they are; everything else is drawn new, as always. Rebuilding thirty days
   to open one, add a set or send a note was most of the wait after a tap (22 Dec). False: the whole page is drawn. */
let shownCards = null; /* the days' cards on screen, as they were written; null when the page isn't Home */
const steadyCards = new Map(); /* an open day a tap on + already brought up to date (patchDay): stays as it is, caret and all */
const cardKey = (html) => (/glow|landing|opening/.test(html.replace(/ style="--landSince[^"]*"/, '')) ? html : html.replace(/ style="--landSince[^"]*"/, '')); /* those times only matter while something lands */
const sameShell = (old, fresh) => {
  for (const name of old.getAttributeNames()) if (!fresh.hasAttribute(name)) old.removeAttribute(name);
  for (const name of fresh.getAttributeNames()) if (old.getAttribute(name) !== fresh.getAttribute(name)) old.setAttribute(name, fresh.getAttribute(name));
};
const quietBlur = (node) => { const hush = (event) => event.stopImmediatePropagation(), kinds = ['blur', 'focusout']; for (const kind of kinds) window.addEventListener(kind, hush, true); node.blur(); for (const kind of kinds) window.removeEventListener(kind, hush, true); };
const drawHome = (app, pageHtml) => {
  const list = app.querySelector('.homePage > .list');
  if (!shownCards || !list) return false;
  let html = pageHtml;
  const stay = new Map();
  for (const card of list.children) {
    const now = dayCards.get(card.id), was = shownCards.get(card.id);
    if (!now || !was || (card.classList.contains('open') && cardKey(steadyCards.get(card.id) || '') !== cardKey(now)) || cardKey(now) !== cardKey(was)) continue;
    if (card.className.replace(/ ?\btucked\b/, '') !== now.match(/class="([^"]*)"/)[1] || /[^-]\b(transform|height|opacity)/.test(card.getAttribute('style') || '')) continue; /* in the middle of a movement */
    stay.set(card.id, card);
    html = html.replace(now, () => `<section id="${card.id}"></section>`);
  }
  if (!stay.size) return false;
  const made = document.createElement('template');
  made.innerHTML = html;
  const freshList = made.content.querySelector('.homePage > .list');
  if (!freshList) return false;
  const path = (node, top) => { const steps = []; for (let at = node; at !== top; at = at.parentNode) steps.push(at); return steps; };
  const old = path(list, app), fresh = path(freshList, made.content);
  if (old.length !== fresh.length || old.some((node, index) => node.tagName !== fresh[index].tagName)) return false;
  /* the button you tapped has the focus: taken out with it, the browser works out every style in the middle of the swap and once more after it.
     It loses it here first, while nothing has changed yet, and unheard, as it was when it went with the button; never a field, whose words and keyboard are kept */
  const held = document.activeElement; if (held?.matches('button, a') && app.contains(held) && ![...stay.values()].some((card) => card.contains(held))) quietBlur(held);
  /* the list: a day that stays keeps its place, the others are swapped around it */
  let at = list.firstChild;
  for (const node of [...freshList.childNodes]) {
    const card = stay.get(node.id);
    if (!card) { list.insertBefore(node, at); continue; }
    while (at && at !== card) { const next = at.nextSibling; at.remove(); at = next; }
    if (!at) { list.append(card); continue; }
    at = card.nextSibling;
  }
  while (at) { const next = at.nextSibling; at.remove(); at = next; }
  /* around the list everything is new: the bar, the Exodia card, the box, banners */
  old.forEach((node, index) => {
    const parent = node.parentNode, twin = fresh[index];
    while (node.previousSibling) node.previousSibling.remove();
    while (node.nextSibling) node.nextSibling.remove();
    while (twin.previousSibling) parent.insertBefore(twin.previousSibling, parent.firstChild);
    while (twin.nextSibling) parent.append(twin.nextSibling);
    sameShell(node, twin);
  });
  return true;
};
const render = () => {
  keepDraft();
  menusNow();
  if (notesOn()) { openNotes(); dayBack(); }
  if (document.documentElement.classList.contains('b3dDrag') || view.reading) { renderHeld = true; return; } /* also with a finger on a graph: a redraw would take it from under it (28 Dec) */
  if (editing() || document.activeElement?.matches?.('.madeSay input, .dayWords')) return; /* writing in a note: its words stay under the caret; leaving it draws the page */
  wakeSync();
  keepPrivateUrl();
  showAnatomyOnce(); /* before the page is drawn, so the pill shows in this same draw */
  if (aura && view.route !== 'together') auraStop(true); // Aura belongs to Train together: leaving stops the music
  // The camera and the sensor stop when you leave the figures' pages: Trends, Train together, a friend's page. On the
  // computer every page has your figure on the right, with the same hand and tilt as Trends (Marcus, 29 Nov and 26 Dec).
  steerOff();
  body3dWant = null;
  const app = document.getElementById('app');
  const hit = exodiaHit();
  // Each Exodia hit plays its animation once on this device, the next time Home is on screen, so a hit that landed
  // while you were on another page, on another device or with the app closed is never missed.
  const lastHit = hit && !view.devHit && !state.demo && !view.sandbox ? exodiaHistory().last : null;
  if (lastHit && view.route === 'home' && !view.celebrating && !document.hidden && seenHit() !== lastHit) {
    seenHit(lastHit);
    tellHit(lastHit);
    celebrate();
  } else if (view.wasHit === false && hit && view.devHit && !view.celebrating) celebrate();
  view.wasHit = hit;
  view.blue = hit && view.celebrating !== 'orange';
  showDoneOnce();
  showAreaOnce();
  showTipOnce();
  askBodyOnce();
  document.documentElement.classList.toggle('demo', Boolean(state.demo && !view.preview));
  if (view.splitAsk) {
    lastPageHtml = '';
    app.innerHTML = renderSplit();
    return;
  }
  if (view.linkOffer) {
    lastPageHtml = '';
    app.innerHTML = renderLinkOffer();
    return;
  }
  if (onboarding()) {
    const focusedId = document.activeElement?.id;
    lastPageHtml = '';
    app.innerHTML = renderOnboard() + devExtras();
    if (focusedId) document.getElementById(focusedId)?.focus();
    const onboardData = document.getElementById('onboardData');
    if (onboardData) fitDraft(onboardData);
    watchDock();
    return;
  }
  const focused = document.activeElement;
  const draftFocused = focused && focused.id === 'draft';
  const caret = draftFocused ? [focused.selectionStart, focused.selectionEnd] : null;
  const searchFocused = focused && focused.id === 'search';
  const friendSearchFocused = focused && focused.id === 'friendSearch';
  const inviteFocused = focused && focused.id === 'planInviteNote';
  const calFocused = focused && (focused.id === 'planTime' || focused.id?.startsWith('calEmail-')) ? focused.id : null; /* Train together's time and guests' emails */
  const failNoteFocused = focused?.id?.startsWith('failNote-') ? [focused.id, focused.selectionStart, focused.selectionEnd] : null; /* context for a fix, typed while friends refresh */
  // A set's kg / reps / @ box has no id, so it is found again by what it edits, and keeps its caret.
  const setFocus = focused && focused.dataset?.field && focused.matches('input') ? { ...focused.dataset, caret: [focused.selectionStart, focused.selectionEnd], top: focused.getBoundingClientRect().top } : null;
  /* A lift's name being typed on the lift (editing a day) keeps what's typed and the caret through a redraw (a sync). */
  const nameFocus = focused?.matches?.('input[data-rename]') ? { from: focused.dataset.rename, date: focused.dataset.renameDate, value: focused.value, caret: [focused.selectionStart, focused.selectionEnd] } : null;
  const oldBody = document.querySelector('.sheetBody');
  const chatScroll = oldBody && (view.showQuick || oldBody.scrollHeight - oldBody.scrollTop - oldBody.clientHeight > 40) ? oldBody.scrollTop : null;
  const page = view.route === 'feedback' ? renderFeedback() : view.route === 'trends' ? renderTrends() : view.route === 'you' ? renderYou() : view.route === 'log' ? renderLog() : view.route === 'admin' && view.isAdmin ? renderAdmin() : view.route === 'import' ? renderImport() : view.route === 'ideas' ? renderIdeas() : view.route === 'help' ? renderHelp() : view.route === 'friends' ? renderFriends() : view.route === 'notifications' ? renderNotifications() : view.route === 'together' ? renderTogether() : view.route === 'friend' ? renderFriend() : renderHome();
  const dock = view.route === 'friend' && featureOn('friends') ? `${backDock()}${renderDock()}` /* out of sight until you bring it up (54-box-up.js) */ : `${showSheet() ? '<div class="chatScrim"></div>' : ''}${renderDock()}`;
  const layout = desktopQuery.matches
    ? `<div class="desk">
        <nav class="side" aria-label="Exodia"><div class="sideTop"><a class="sideBrand" href="#/"><span class="logo${view.blue ? ' blue' : ''}" aria-hidden="true"></span>Exodia</a>${bellButton()}</div>${drawerContent()}</nav>
        <div class="center">${page}${dock}</div>
        <aside class="right${rightRests() ? ' rests' : ''}${asidePeekHtml() ? ' peeks' : ''}" ${rightRests() ? 'aria-hidden="true"' : `aria-label="${view.aside ? 'Details' : 'Trends'}"`}>${rightHtml()}</aside>
      </div>`
    : `<header class="topbar"><div class="topbarInner">
        <button class="iconBtn" data-action="open-menu" aria-label="Open menu">${ICONS.menu}</button>
        <a class="brand" href="#/"><span class="logo${view.blue ? ' blue' : ''}" aria-hidden="true"></span>Exodia</a>
        ${bellButton()}
        ${view.route === 'home' ? `<a class="iconBtn" href="#/trends" aria-label="Trends">${ICONS.trends}</a>` : `<a class="iconBtn" href="#/" aria-label="Home">${ICONS.home}</a>`}
      </div></header>${menuRail()}
      ${page}${dock}${view.menu ? renderDrawer() : ''}`;
    if (!view.menu) { view.menuShown = false; clearTimeout(view.menuTimer); view.menuTimer = null; }
  // The computer's right panel scrolls on its own; a redraw builds it new, so its place is carried over (it used to
  // jump to the top whenever anything redrew, like Strength / Recovery or a sync).
  const rightWas = document.querySelector('.right'), rightTop = view.rightTo ?? (rightWas?.matches('.rests') ? view.rightStood : rightWas?.scrollTop) ?? 0;
  if (rightRests()) view.rightStood = rightTop; /* back from a friend: Trends where it stood */
  view.rightTo = null; view.asideLate = false;
  // The menu, the computer's sidebar and their lists keep their place too: a redraw (a sync, a friend) used to throw the
  // menu to the top, then the search field's focus pulled it back down: the jump up and down while searching (29 Nov).
  const keepScroll = ['.drawer', '.side', '#drawerList', '.fxScroll', '.newsList', '.asidePeek', '.menuFaces'].map((sel) => [sel, document.querySelector(sel)?.scrollTop || 0]);
  // The session calendar scrolls sideways back through the years; a redraw (tapping a day) keeps it where it was.
  const calLeft = [...document.querySelectorAll('.calScroll')].map((strip) => strip.scrollLeft);
  const whoLeft = document.querySelector('.tgWho')?.scrollLeft; /* and the row of friends in Train together: it jumped back to the start when you picked someone */
  const pageHtml = `
    ${layout}
    ${buildBanner()}${view.toast && toastInline(view.toast) ? `<div class="toast ${view.toast.kind} inline${view.toast.shown ? ' still' : ''}" role="status">
      <div class="toastMain"><button class="toastBody" data-action="dismiss-toast" aria-label="Dismiss"><div class="toastWords"><p class="toastTitle">${esc(view.toast.title)}</p></div></button><div class="toastInline">${view.toast.redo ? '<button class="toastAct soft" data-action="redo-change">Redo</button>' : ''}${view.toast.undo ? '<button class="toastAct" data-action="undo-change">Undo</button>' : ''}</div></div>
    </div>` : view.toast ? `<div class="toast ${view.toast.kind}${view.toast.open ? ' open' : ''}${view.toast.shown ? ' still' : ''}" role="status">
      <div class="toastMain"><button class="toastBody" data-action="${view.toast.pr ? 'pr-show' : view.toast.link ? 'toast-link' : view.toast.go ? 'toast-go' : view.toast.detail ? 'toggle-toast' : 'dismiss-toast'}" ${view.toast.detail ? `aria-expanded="${Boolean(view.toast.open)}"` : 'aria-label="Dismiss"'}>${view.toast.kind === 'max' ? `<span class="trophy">${ICONS.trophy}</span>` : ''}<div class="toastWords"><p class="toastTitle">${esc(view.toast.title)}</p>${view.toast.act || view.toast.undo || view.toast.redo ? '' : `<p class="toastText num">${esc(momentBanner(view.toast))}</p>`}</div>${view.toast.detail ? `<span class="toastChev">${ICONS.chev}</span>` : ''}</button>${view.toast.undo || view.toast.redo ? '' : view.toast.edit ? '<button class="toastEdit" data-action="edit-added">Edit</button>' : ''}</div>${view.toast.act || view.toast.undo || view.toast.redo ? `<div class="toastActs"><p class="toastText num">${esc(view.toast.text || '')}</p>${view.toast.no ? `<button class="toastAct soft" data-action="${view.toast.no.action}">${esc(view.toast.no.label)}</button>` : ''}${view.toast.act ? `<button class="toastAct" data-action="${view.toast.act.action}">${esc(view.toast.act.label)}</button>` : ''}${view.toast.redo ? '<button class="toastAct soft" data-action="redo-change">Redo</button>' : ''}${view.toast.undo ? '<button class="toastAct" data-action="undo-change">Undo</button>' : ''}</div>` : ''}
      ${view.toast.pinned && !view.toast.no ? '<button class="bannerClose" data-action="dismiss-toast" aria-label="Close">×</button>' : ''}
      ${view.toast.detail ? `<div class="toastMore"><div><div class="toastDetail">${view.toast.detail}${view.toast.edit && view.toast.undo ? '<button class="textBtn toastEditLink" data-action="edit-added">Change something</button>' : ''}</div></div></div>` : ''}
    </div>` : ''}${renderLeft()}${devExtras()}${demoPill()}${lastOver = openSwitch()}`;
  // A redraw that changes nothing on screen (most syncs and friend refreshes) leaves the page as it is: no rebuild, no
  // re-layout, so a tap at that moment still lands (Marcus, 1 Dec: "anytime you click anything it happens instantly").
  let places = null;
  if (pageHtml !== lastPageHtml) {
    places = lastPageHtml ? placesNow(app) : null;
    redrawing = true;
    if (!(lastPageHtml && view.route === 'home' && drawHome(app, pageHtml))) { const held = document.activeElement; if (held?.matches('button, a') && app.contains(held)) quietBlur(held); app.innerHTML = pageHtml; }
    shownCards = view.route === 'home' ? dayCards : null;
    lastPageHtml = pageHtml;
    redrawing = false;
  }
  const freshRight = document.querySelector('.right');
  if (freshRight && rightTop) freshRight.scrollTop = rightTop;
  for (const [sel, top] of keepScroll) { const box = top && document.querySelector(sel); if (box) box.scrollTop = top; }
  if (whoLeft) { const who = document.querySelector('.tgWho'); if (who) who.scrollLeft = whoLeft; }
  document.querySelectorAll('.calScroll').forEach((strip, index) => {
    if (calLeft[index]) strip.scrollLeft = calLeft[index];
    calendarPlace(strip, calLeft[index] === undefined);
  });
  placeWhen();
  placeBody3d(); muscleStays();
  brainStart();
  if (brainOn()) filmHere();
  growHere(placeGrow);
  /* Strength and Recovery keep the taller of the two once switched on this page (set in muscle-mode), through every redraw */
  if (view.anatomyMin) { const box = document.querySelector('.anatomySwitch')?.parentElement; if (box) box.style.minHeight = `${Math.round(view.anatomyMin)}px`; }
  lateBack(app);
  if (places) placesBack(places, app); /* after the body and the calendar have their height again */
  levelUpNotify();
  momentSoon();
  wrapEyeSoon();
  // From "Your anatomy is ready": Trends opens with the figure in view (it sits under the lift charts).
  if (view.scrollTo && view.route === view.scrollTo.route) { const { sel } = view.scrollTo; view.scrollTo = null; requestAnimationFrame(() => document.querySelector(sel)?.scrollIntoView({ behavior: 'smooth', block: 'start' })); }
  visitsPillCheck();
  if (view.toast) view.toast.shown = true;
  topTint();
  watchDock();
  const draft = document.getElementById('draft');
  if (draft) {
    fitDraft(draft);
    if (draftFocused || view.focusDraft) {
      draft.focus();
      // A pre-filled answer has ___ where a number is missing: the first one is selected, so typing replaces it.
      const blank = view.selectBlank ? draft.value.indexOf('___') : -1;
      const [start, end] = blank >= 0 ? [blank, blank + 3] : view.selectDraft ? [0, draft.value.length] : caret || [draft.value.length, draft.value.length];
      draft.setSelectionRange(start, end);
    }
  }
  // The invite note survives redraws while you type it (a friend's sync can redraw the page mid-word).
  if (failNoteFocused) { const box = document.getElementById(failNoteFocused[0]); if (box) { box.focus({ preventScroll: true }); box.setSelectionRange(failNoteFocused[1], failNoteFocused[2]); } }
  if (inviteFocused) {
    const box = document.getElementById('planInviteNote');
    box?.focus();
    box?.setSelectionRange(box.value.length, box.value.length);
  }
  if (calFocused) {
    const box = document.getElementById(calFocused);
    box?.focus({ preventScroll: true });
    try { if (box?.type === 'text') box.setSelectionRange(box.value.length, box.value.length); } catch { /* time field */ }
  }
  if (friendSearchFocused) {
    const box = document.getElementById('friendSearch');
    box?.focus();
    box?.setSelectionRange(box.value.length, box.value.length);
  }
  if (searchFocused) {
    const search = document.getElementById('search');
    search?.focus({ preventScroll: true });
    search?.setSelectionRange(search.value.length, search.value.length);
  }
  // A lift or set just added: its kg box gets the caret, and keepEditInView (19-inputs) scrolls it above the box and the
  // keyboard (Marcus, 7 Dec: you asked for it with the tap, so seeing it beats keeping the page still).
  if (view.focusSet) {
    const index = (sessionFor(view.focusSet.date)?.exercises || []).findIndex((exercise) => exercise.name === view.focusSet.name);
    const boxes = [...document.querySelectorAll(`input[data-field="kg"][data-date="${view.focusSet.date}"][data-exercise="${index}"]`)];
    const box = view.focusSet.set != null ? boxes.find((input) => Number(input.dataset.set) === view.focusSet.set) : boxes.find((input) => !input.value);
    const spot = box?.getBoundingClientRect();
    const screenH = window.visualViewport?.height || window.innerHeight;
    if (box && spot.top > 60 && spot.bottom < screenH + 400) { box.focus({ preventScroll: true }); box.setSelectionRange?.(box.value.length, box.value.length); }
    view.focusSet = null;
  }
  if (nameFocus) {
    const box = [...document.querySelectorAll('input[data-rename]')].find((input) => input.dataset.rename === nameFocus.from && input.dataset.renameDate === nameFocus.date);
    if (box) {
      box.value = nameFocus.value;
      box.focus({ preventScroll: true });
      box.setSelectionRange(...nameFocus.caret);
    }
  }
  if (setFocus) {
    const box = document.querySelector(`input[data-field="${setFocus.field}"][data-date="${setFocus.date}"][data-exercise="${setFocus.exercise}"][data-set="${setFocus.set}"]`);
    if (box) {
      box.caretKept = true; /* a redraw, not a tap: what you marked stays marked, or the next digits land after the old number */
      box.focus({ preventScroll: true });
      box.caretKept = false;
      box.setSelectionRange(...setFocus.caret);
      /* the set box you're typing in stays where it was, whatever landed or left above it (21 Dec: a note landing moved it 296 px mid-number) */
      const moved = box.getBoundingClientRect().top - setFocus.top;
      if (Math.abs(moved) >= 1) { const holder = scrollerOf(box); if (holder) holder.scrollTop += moved; else window.scrollBy(0, moved); }
    }
  }
  if (places) typingBack(places, app);
  view.focusDraft = false;
  view.selectDraft = false;
  view.selectBlank = false;
  view.opening = null;
  view.menuEnter = false;
  view.rulesEnter = false;
  view.levelInfoEnter = false;
  view.calEnter = false;
  view.reveal = false;
  tuckCards(false);
  fitNames();
  const body = document.querySelector('.sheetBody');
  if (body) body.scrollTop = chatScroll ?? restingScroll(body);
  if (view.trayEnter) animateChat(true);
  view.trayEnter = false;
  if (view.trendScroll && view.route === 'trends') {
    const card = [...document.querySelectorAll('[data-trend]')].find((item) => item.dataset.trend === view.trendScroll);
    view.trendScroll = null;
    const chart = view.trendScrollChart && card ? card.querySelector('.chartHead') : null;
    view.trendScrollChart = false;
    if (card) requestAnimationFrame(() => (chart || card).scrollIntoView({ block: 'start' }));
  }
  if (view.scrollTarget) {
    const date = view.scrollTarget;
    view.scrollTarget = null;
    const landed = view.focusLanded;
    view.focusLanded = false;
    requestAnimationFrame(() => (landed ? focusLanded(date, landed) : centreDay(date)));
  }
  timeSync();
  placeTopRight();
};


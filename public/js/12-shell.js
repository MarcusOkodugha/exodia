'use strict';
// Example data, banners, quiet updates, onboarding, the mic, private links.

// Example data for people who just want to look around: about eight weeks of steady training for "Alex",
// ending at 4 of 5 Exodia pieces so one logged walk or run plays the hit.
const demoSessions = (weeks = 8) => {
  const today = todayIso();
  const sets = (kg, reps, count, rpe) => Array.from({ length: count }, () => ({ kg: String(kg), reps: String(reps), ...(rpe ? { rpe } : {}), edited: true }));
  const round = (kg) => Math.round(kg / 2.5) * 2.5;
  const days = [];
  for (let week = weeks - 1; week >= 0; week -= 1) {
    // Same start and end weights however long the example runs.
    const step = ((weeks - 1 - week) * 7) / (weeks - 1);
    const at = (offset) => addDays(today, -(week * 7 + offset));
    days.push({ date: at(6), label: 'Push day', exercises: [
      { name: 'Bench Press', sets: [...sets(round(80 + step * 2), 5, 3), ...sets(round(85 + step * 2), 3, 1, 8)] },
      { name: 'Overhead Press', sets: sets(round(45 + step), 8, 3) },
      { name: 'Incline Bench Press', sets: sets(round(62.5 + step * 1.5), 8, 3) },
      { name: 'Dumbbell Bench Press', sets: sets(round(26 + step * 0.5), 10, 3) },
    ] });
    days.push({ date: at(4), label: 'Pull day', exercises: [
      { name: 'Deadlift', sets: [...sets(round(140 + step * 3), 5, 2), ...sets(round(150 + step * 3), 3, 1, 8)] },
      { name: 'Barbell Row', sets: sets(round(65 + step * 1.5), 8, 3) },
      { name: 'Pull-Up', sets: sets(0, Math.round(7 + step / 2), 3) },
      { name: 'Lat Pulldown', sets: sets(round(55 + step), 10, 3) },
    ] });
    days.push({ date: at(2), label: 'Leg day', exercises: [
      { name: 'Squat', sets: [...sets(round(105 + step * 3), 5, 3), ...sets(round(112.5 + step * 3), 3, 1, 8)] },
      { name: 'Leg Press', sets: sets(round(160 + step * 5), 10, 3) },
      { name: 'Seated Leg Curl', sets: sets(round(45 + step), 12, 3) },
    ] });
    days.push({ date: at(1), label: 'Arm day', exercises: [
      { name: 'Dumbbell Curl', sets: sets(round(12 + step * 0.5), 10, 3) },
      { name: 'Triceps Pushdown', sets: sets(round(25 + step), 12, 3) },
    ], cardio: week % 2 === 0 ? 30 : 0 });
  }
  days.push({ date: addDays(today, -3), label: 'Push day', exercises: [
    { name: 'Bench Press', sets: [...sets(97.5, 5, 3), ...sets(102.5, 2, 1, 9)] },
    { name: 'Overhead Press', sets: sets(52.5, 8, 3) },
  ] });
  const byDate = new Map();
  for (const day of days.filter((day) => day.date <= today)) byDate.set(day.date, { accessories: 30, cardio: 0, ...day, ...(byDate.get(day.date) || {}) });
  return [...byDate.values()];
};
const startDemo = () => {
  // Example workouts, but never a made-up name: use the one they typed, or none.
  state = { version: 1, deviceId: state.deviceId, sessions: demoSessions(), bests: {}, name: (view.onboard?.name || '').trim(), demo: true };
  view.onboard = null;
  view.open = new Set();
  lastSaved = localJson();
  lastMeta = metaJson();
  writeLocal();
  location.hash = '#/';
  render();
};
const endDemo = () => {
  state = { version: 1, deviceId: state.deviceId, sessions: [], bests: {} };
  view.onboard = null;
  view.open = new Set([todayIso()]);
  lastSaved = localJson();
  lastMeta = metaJson();
  writeLocal();
  location.hash = '#/';
  render();
};
// The version this device runs, for Settings → What's new. Updates themselves show nothing (see updateQuietly).
const VERSION_KEY = 'exodia.version';
const installedVersion = () => {
  try {
    return Number(localStorage.getItem(VERSION_KEY)) || 0;
  } catch {
    return 0;
  }
};
// The version this page runs is the one its own service worker serves. (The newest saved copy can be one still
// installing while this older page starts; counting that one marked its notes as seen before they ever showed.)
const runningVersion = () => new Promise((done) => {
  // On the Mac there's no service worker: the version is read straight from sw.js, so it shows there too.
  if (LOCAL_DEV) return fetch('/sw.js', { cache: 'no-store' }).then((response) => response.text()).then((text) => { runningBuilt = (text.match(/BUILT = '([^']+)'/) || [])[1] || ''; done(Number((text.match(/exodia-v(\d+)/) || [])[1]) || 0); }).catch(() => done(0));
  const worker = navigator.serviceWorker?.controller;
  if (!worker) return done(0);
  const heard = (event) => {
    if (!event.data?.version) return;
    navigator.serviceWorker.removeEventListener('message', heard);
    runningBuilt = String(event.data.built || '');
    done(Number(event.data.version) || 0);
  };
  navigator.serviceWorker.addEventListener('message', heard);
  worker.postMessage('version');
  setTimeout(() => done(0), 3000);
});
let runningBuilt = '';
// Marcus only (28 Nov): the first time the app runs a new version, "v551 · Sat 28 Nov 19:29" shows in small black
// text at the top right for 10 seconds and fades, so he knows he's on the latest. Nothing reloads or moves for it.
// "v552 · Sat 28 Nov 19:52": the version this page runs and when it shipped.
const versionText = () => {
  if (!view.appVersion) return '';
  const at = view.appBuilt ? new Date(view.appBuilt) : null;
  return `v${view.appVersion}${at && !Number.isNaN(at.getTime()) ? ` · ${at.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} ${at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : ''}`;
};
const versionStamp = (version) => {
  const stamp = document.createElement('div');
  stamp.className = 'verStamp num';
  stamp.textContent = versionText() || `v${version}`;
  document.body.appendChild(stamp);
  requestAnimationFrame(() => requestAnimationFrame(() => stamp.classList.add('on')));
  setTimeout(() => { stamp.classList.remove('on'); setTimeout(() => stamp.remove(), 700); }, 10000);
};
/* Every time you come in (opened, or back from another app) the time beside the pill, when your version was put out, lights up and is quiet
   again after a few seconds (Marcus, 26 Dec). On the page's root, so a redraw meanwhile neither ends it nor starts it over. */
const VER_MS = 6000;
let verTimer = 0;
const verShow = () => {
  if (document.hidden || !view.appBuilt || view.reloading) return;
  pillPaint(); /* the time of the version that runs now */
  document.querySelector('.modelVer')?.getBoundingClientRect(); /* it starts from nothing, so it fades in */
  document.documentElement.dataset.cameIn = '';
  clearTimeout(verTimer);
  verTimer = setTimeout(() => { delete document.documentElement.dataset.cameIn; }, VER_MS);
};
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(verTimer); delete document.documentElement.dataset.cameIn; } else verShow(); });
const noteUpdate = async () => {
  if (!window.caches) return;
  const before = installedVersion();
  const version = await runningVersion();
  if (!version || view.reloading) return;
  view.appVersion = version;
  view.appBuilt = runningBuilt;
  verShow();
  if (!kept(LOG_KEY)) keep(LOG_KEY, String(before || version));
  if (view.updateTapped && before && version > before) { updateSay('Updated', 6000); logOpen(); }
  if (document.querySelector('.drawerVersion')) document.querySelectorAll('.drawerVersion').forEach((line) => { line.textContent = versionText(); });
  // On a computer (mouse or trackpad), any window size: the version stays bottom left, always (under Undo and Redo with the sidebar).
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const corner = document.querySelector('.verCorner') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'verCorner num' }));
    corner.textContent = `v${version}`; // just the number: beside the box there's room for no more
  }
  // A new version loads while Exodia is out of sight, so the stamp waits until you're looking at it again (in front,
  // window focused), then shows for its 10 seconds. Shown once per version.
  if (before && version > before && !matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let tries = 0;
    const whenSeen = () => {
      if (document.hidden || !document.hasFocus()) { setTimeout(whenSeen, 500); return; }
      if (!view.isAdmin) { if ((tries += 1) < 20) setTimeout(whenSeen, 1000); return; } // admin is known after the first sync
      setTimeout(() => versionStamp(version), 800);
    };
    whenSeen();
  }
  try { localStorage.setItem(VERSION_KEY, String(version)); } catch { /* private mode */ }
};
// Any banner (Undo, a PR, what was added, Sent to Marcus, Exodia is on it) swipes away: it
// follows the finger sideways or up and fades; let go far or fast enough and it glides off and is gone, otherwise it
// springs back. A tap still does what it did.
let bannerSwipe = null;
let bannerSwipedAt = 0;
document.addEventListener('pointerdown', (event) => {
  const banner = event.target.closest('.toast, .buildBanner');
  bannerSwipe = banner && !event.target.closest('.toastMore') ? { banner, x: event.clientX, y: event.clientY, t: event.timeStamp, dx: 0, dy: 0, moved: false } : null;
});
document.addEventListener('pointermove', (event) => {
  const swipe = bannerSwipe;
  if (!swipe) return;
  swipe.dx = event.clientX - swipe.x;
  swipe.dy = Math.min(0, event.clientY - swipe.y);
  if (!swipe.moved && Math.hypot(swipe.dx, swipe.dy) < 14) return;
  swipe.moved = true;
  swipe.banner.style.transition = 'none';
  swipe.banner.style.transform = `translate(${swipe.dx}px, ${swipe.dy}px)`;
  swipe.banner.style.opacity = String(Math.max(0.2, 1 - Math.max(Math.abs(swipe.dx) / 260, -swipe.dy / 90)));
});
for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, (event) => {
  const swipe = bannerSwipe;
  bannerSwipe = null;
  if (!swipe?.moved) return;
  bannerSwipedAt = Date.now();
  const { banner, dx, dy } = swipe;
  const time = Math.max(1, event.timeStamp - swipe.t);
  const away = Math.abs(dx) > 90 || dy < -40 || Math.abs(dx) / time > 0.5 || -dy / time > 0.4;
  if (!away) {
    banner.style.transition = 'transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.25s ease';
    banner.style.transform = '';
    banner.style.opacity = '';
    return;
  }
  const sideways = Math.abs(dx) > -dy;
  banner.style.transition = 'transform 0.22s ease-out, opacity 0.22s ease-out';
  if (banner.classList.contains('toast') && prFlies(banner)) banner.style.transition = 'none'; else banner.style.transform = sideways ? `translate(${Math.sign(dx) * (innerWidth + 40)}px, ${dy}px)` : `translate(${dx}px, -160px)`;
  banner.style.opacity = '0';
  setTimeout(() => {
    if (banner.classList.contains('toast')) {
      clearTimeout(view.toastTimer);
      view.toast = null;
    } else view.bannerHidden = Number(banner.querySelector('[data-at]')?.dataset.at) || view.bannerHidden;
    render();
  }, 220);
});
document.addEventListener('click', (event) => {
  if (Date.now() - bannerSwipedAt < 350 && event.target.closest('.toast, .buildBanner')) {
    event.preventDefault();
    event.stopPropagation();
  }
}, true);
// A new version is never put in front of you: it loads only while Exodia is out of sight (another app, the phone
// locked, a window that covers it on a computer: Chrome says that by itself) and nothing would be lost (no text typed, nothing being sent, recorded or
// edited). The page, scroll position, open days and the lift on the chart are kept, so you come back where you were,
// already on the new version. While you're looking, the old version keeps running untouched.
const RESUME_KEY = 'exodia.resume';
/* Beside another window Exodia is still in sight: it reloaded there in front of you with every version, a black page in the
   dark (Marcus, 27 Dec: "always reloading"). In Mind or with your body opened it waits too: a reload closed them. */
/* On a computer every window that covers Exodia for a second counts as out of sight. With many versions in a day it had reloaded nearly every
   time you came back, the figure built again before your eyes (Marcus, 28 Dec: "the whole thing reloads"). There a version waits until you
   have been away for ten minutes; a tap on Update takes it at once, closing and opening too. A phone takes it when you leave, as before. */
const AWAY_LONG = 600000;
let goneSince = document.hidden ? Date.now() : 0;
/* On a phone every opening ran the version from last time and then asked for a tap on Update (Marcus, 2 Jan: "why do I have to always tap update
   … Ideally when you don't notice, but it gotta update itself"). Just opened, or back after five minutes, and nothing touched yet: there it
   takes the new one by itself too, once, and the page stands as it stood. Never on a computer (28 Dec), nor once a finger has been on it. */
const CAME_BACK = 300000, CAME_ROOM = 8000;
const resumed = () => { try { return Boolean(sessionStorage.getItem(RESUME_KEY)); } catch { return true; } };
let cameAt = document.hidden || resumed() ? 0 : Date.now();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) cameAt = goneSince && Date.now() - goneSince >= CAME_BACK ? Date.now() : 0;
  goneSince = document.hidden ? goneSince || Date.now() : 0;
  /* iPhone can put the app to sleep before it has loaded the new version: still the old page a moment after coming back, then it is free again */
  if (!document.hidden && view.reloading) setTimeout(() => { view.reloading = false; try { sessionStorage.removeItem(RESUME_KEY); } catch { /* nothing kept */ } }, 3000);
});
const justCame = () => !document.hidden && navigator.maxTouchPoints > 0 && Date.now() - cameAt < CAME_ROOM && momentTouch < cameAt && momentQuiet()
  && !brief && !view.moment && !moments().length && !view.editDay && !view.menu && !view.pending.length && !document.activeElement?.matches?.('input, textarea, select, [contenteditable]');
const outOfSight = () => document.hidden && !brief && !view.brain && !view.body3dOpen && (navigator.maxTouchPoints > 0 || (goneSince > 0 && Date.now() - goneSince >= AWAY_LONG));
// A day's name or cardio numbers still being typed are kept when the app goes out of sight: iPhone can close it there, and
// a new version loads there, and both threw them away (22 Dec).
const keepTyped = () => {
  const box = document.activeElement;
  if (box?.matches?.('input[data-day-label], input[data-cardio-date]')) box.dispatchEvent(new Event('change', { bubbles: true }));
};
const reloadInPlace = (tapped = false) => {
  if (view.reloading) return;
  keepTyped();
  view.reloading = true;
  try {
    sessionStorage.setItem(RESUME_KEY, JSON.stringify({ at: Date.now(), tapped, earth: earthKept(), time: (view.timeHeld && (!view.brain || earth) ? view.time : null) || null, scroll: pageStood ?? (pageCovered() ? pageAt : scroller().scrollTop), rolled: rolledNow(document.getElementById('app')).map(({ node, ...one }) => one), open: [...view.open], plusAt: view.plusAt, trendOpen: view.trendOpen, trendMore: view.trendMore, saidOpen: view.saidOpen || null, draft: view.draft || '', menu: Boolean(view.menu), says: Boolean(typewriter.own), log: view.changeLog || null, aside: view.aside || null, asideFrom: view.asideFrom || 0, menuTops: ['.drawer', '.side', '#drawerList', '.fxScroll', '.right'].map((sel) => document.querySelector(sel)?.scrollTop || 0) }));
  } catch {
    // no session storage: reload anyway
  }
  location.reload();
};
// Tapping Exodia 2.0 takes the newest version at once (Marcus, 8 Dec, again 25 and 26 Dec) and always says what it does, in
// the pill itself: Checking…, Updating…, then Updated once the new one runs, or
// Newest, Offline, Try again. Every tap looks. The word lives in view.updateSays, so a
// redraw never loses it. Held by tools/update-check.cjs.
let updateSaysTimer = 0;
const pillPaint = () => {
  view.pillFit = view.updateSays ? pillFit() : null;
  document.querySelectorAll('.dock .modelTag[data-action="model-info"]').forEach((pill) => {
    const slot = pill.closest('.destSlot'), beside = pill.parentElement.querySelector('.modelVer'), was = pill.offsetWidth, hold = document.createElement('div');
    hold.innerHTML = modelButton(); const [next, time] = hold.children;
    if (beside) { if (time) beside.replaceWith(time); else beside.remove(); } else if (time) pill.after(time); /* the time is the new one's after an update */
    for (const name of ['class', 'style', 'aria-label', 'data-word', 'data-says', 'data-wide', 'data-opens']) { const value = next.getAttribute(name); if (value === null) pill.removeAttribute(name); else pill.setAttribute(name, value); } /* the same button stays under the finger */
    const now = pill.offsetWidth, own = pill.dataset.wide ? view.pillOwn : now;
    if (was !== now && was && !reducedMotion.matches) pill.animate([{ width: `${was}px`, marginRight: `${own - was}px` }, { width: `${now}px`, marginRight: `${own - now}px` }], { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' });
    if (slot) slot.dataset.html = modelButton();
  });
};
const updateSay = (word, ms = 0) => {
  clearTimeout(updateSaysTimer);
  if (view.updateSays !== word) view.updateSaidAt = Date.now();
  view.updateSays = word;
  pillPaint();
  document.querySelectorAll('.drawerVersion').forEach((line) => { line.textContent = word || versionText(); });
  if (ms) updateSaysTimer = setTimeout(() => updateSay(''), ms);
};
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
/* A whole newer version already on this phone that this page wasn't told about (iPhone can let that message go while the app sleeps). */
const newerKept = async () => {
  const running = view.appVersion || installedVersion();
  if (!window.caches || !running) return false;
  for (const name of await caches.keys()) if (Number((/^exodia-v(\d+)$/.exec(name) || [])[1]) > running && await caches.match('/', { cacheName: name })) return true;
  return false;
};
/* Looks for a newer version and waits until it is whole on this phone: 'ready', 'newest' or 'failed'. */
const fetchNewer = async (registration) => {
  if (view.updateReady) return 'ready';
  const looked = registration.installing ? true : await Promise.race([registration.update().then(() => true, () => false), pause(12000)]);
  const coming = registration.installing || registration.waiting;
  if (coming) {
    updateSay('Updating…');
    for (const until = Date.now() + 90000; Date.now() < until && !view.updateReady && coming.state !== 'redundant' && coming.state !== 'activated';) await pause(100);
    if (coming.state === 'activated') return 'ready';
  }
  if (view.updateReady || await newerKept().catch(() => false)) return 'ready';
  return looked && !coming ? 'newest' : 'failed';
};
let updating = false, lookAgain = false;
const updateFromPill = async (fresh = false) => {
  if (updating || view.reloading) { lookAgain = true; return; } /* a tap while it looks: it looks once more before it says Newest */
  if (!navigator.serviceWorker || LOCAL_DEV) { if (fresh) reloadInPlace(); return; }
  updating = true;
  const began = Date.now();
  updateSay(view.updateReady ? 'Updating…' : 'Checking…');
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    let found = 'newest';
    do {
      lookAgain = false;
      if (registration) found = await fetchNewer(registration);
      if (found !== 'ready' && !fresh) await pause(400 - (Date.now() - began)); /* never a flicker */
    } while (lookAgain && found === 'newest');
    if (found === 'ready' || (found === 'newest' && fresh)) {
      updateSay('Updating…');
      /* A note on its way or a file being read goes first; a recording is never cut off: the version then waits like any other. */
      for (const until = Date.now() + 20000; Date.now() < until && wouldLose() && !recording && !view.listening;) await pause(200);
      if (wouldLose()) return updateSay('');
      await pause(60); /* the word is on screen before the page goes */
      return reloadInPlace(true);
    }
    if (found === 'newest') logOpen(); /* the newest came by itself earlier: what is new since you last looked */
    updateSay(found === 'newest' ? 'Newest' : navigator.onLine ? 'Try again' : 'Offline', found === 'newest' ? 6000 : 2500);
  } catch {
    updateSay('Try again', 2500);
  } finally {
    updating = false;
  }
};
// Only what a reload would really lose waits: a recording, a note or change request sent in the last 2 minutes, a
// file being read, the first screen working. Text in the box comes back after the reload. (Before 28 Nov a typed
// draft, an open menu, a focused field or a request stuck on "sending" held the update back for good, so Marcus
// only ever got new versions by closing the app; proven with a real update test.)
const wouldLose = () => {
  const recent = (at) => Date.now() - (Number(at) || 0) < 120000;
  return Boolean(recording || view.listening || (view.pending.length && recent(view.sentAt)) || (state.claudeRuns || []).some((run) => run.status === 'sending' && recent(run.at))
    || view.files?.length || view.noteFiles?.length || view.onboard?.busy || view.onboard?.file);
};
const updateQuietly = () => {
  if (!view.updateReady || wouldLose() || !(outOfSight() || justCame())) return false;
  reloadInPlace();
  return true;
};
setInterval(updateQuietly, 4000);
document.addEventListener('visibilitychange', () => { if (document.hidden) keepTyped(); });
window.addEventListener('pagehide', keepTyped);
document.addEventListener('visibilitychange', updateQuietly);
window.addEventListener('blur', () => setTimeout(updateQuietly, 300));
// The demo link (?demo) says it's example data quietly in the date line instead of a floating pill.
const todayLine = () => (view.preview ? `${view.realDemo ? 'A real training log' : 'Example data'} · <a class="eyebrowLink" href="/join" target="_blank" rel="noopener">Get your own</a>` : new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }));
const demoPill = () => (state.demo && !view.preview ? `<div class="demoPill" role="status">${`${view.endDemoAsk ? 'Clear the example?' : 'Example data'}<button data-action="end-demo">${view.endDemoAsk ? 'Yes, start mine' : 'Start my own'}</button>`}</div>` : '');

// Two people ended up on one log (a shared private link). The server lists those logs in SPLIT_PROFILES; each phone on
// one is asked once who uses it. The first name keeps the log; anyone else gets their own, empty, with their name.
const SPLIT_KEY = 'exodia.splitAnswered';
const renderSplit = () => `<main class="page onboard">
    <span class="logo onboardLogo" aria-hidden="true"></span>
    <h1 class="title">Who's using Exodia on this phone?</h1>
    <p class="onboardLead">Two of you were on the same log by mistake. Pick your name and you get your own.</p>
    <div class="onboardChoices">${view.splitAsk.map((name) => `<button class="onboardChoice" data-action="split-pick" data-name="${esc(name)}"><b>${esc(name)}</b><span>This is me</span></button>`).join('')}</div>
  </main>`;
const pickSplit = (name) => {
  const [owner] = view.splitAsk;
  const shared = syncState.profile;
  view.splitAsk = null;
  try {
    localStorage.setItem(SPLIT_KEY, shared);
  } catch {
    // asked again next time; harmless
  }
  if (name === owner) state.name = name;
  else {
    syncState = freshSync(newProfileKey());
    state = { version: 1, deviceId: state.deviceId, sessions: [], bests: {}, log: [], name, started: true };
    lastSaved = localJson();
    lastMeta = metaJson();
    pointManifest();
  }
  state.started = true;
  save();
  syncNow();
  render();
};

const renderLinkOffer = () => {
  const { name, days } = view.linkOffer;
  const whose = name ? `${esc(name)}’s` : 'someone’s';
  const own = state.sessions.length > 0 || Boolean(state.name);
  return `<main class="page onboard">
    <span class="logo onboardLogo" aria-hidden="true"></span>
    <h1 class="title">This is ${whose} Exodia</h1>
    <p class="onboardLead">${view.linkOffer.byName ? 'There is already a log with this name' : `This private link opens ${whose} own log`}${days ? `, ${days} ${days === 1 ? 'day' : 'days'} of training` : ''}. Open it only if it’s yours.</p>
    <div class="onboardChoices">
      <button class="onboardChoice" data-action="link-own"><b>${own ? 'Keep my own Exodia' : 'Start my own Exodia'}</b><span>${own ? `Stay with ${state.name ? esc(state.name) : 'your'}${state.name ? '’s' : ''} log on this device` : 'A fresh, empty log for you'}</span></button>
      ${view.linkOffer.ask ? `${askChoice()}
    </div><p class="note askElse">No other device? Your own link opens it too: ask whoever invited you.</p>
  </main>` : `<button class="onboardChoice" data-action="link-open"><b>It’s mine, open it</b><span>${name ? `${esc(name)}’s lifts` : 'These lifts'} on this device${own ? ', together with what is here now' : ''}</span></button>
    </div>
  </main>`}`;
};

// Start fresh: a new, empty Exodia on this device. The old log stays on the server; its key is remembered here
// (exodia.previous) so it can still be found if this was a mistake.
const startFresh = () => {
  if (!window.confirm('Start a fresh, empty Exodia on this device?\n\nThe log you see now stays saved online, but this device stops showing it.')) return;
  try {
    const previous = JSON.parse(localStorage.getItem('exodia.previous') || '[]');
    localStorage.setItem('exodia.previous', JSON.stringify([{ profile: syncState.profile, name: state.name || '', at: Date.now() }, ...previous].slice(0, 10)));
  } catch {
    // storage blocked; the old log is still on the server
  }
  syncState = freshSync(newProfileKey());
  state = { version: 1, deviceId: state.deviceId, sessions: [], bests: {}, log: [] };
  lastSaved = localJson();
  lastMeta = metaJson();
  Object.assign(view, { onboard: { name: '', data: '' }, invited: '', menu: false, toast: null, isAdmin: false, composer: false, draft: '', open: new Set([todayIso()]) });
  writeLocal();
  pointManifest();
  history.replaceState(null, '', '/');
  location.hash = '#/';
  render();
};

// What a new person typed on the first screen stays on this phone until they're in: closing the app halfway emptied it all
// (22 Dec). Gone after a day.
const ONBOARD_KEY = 'exodia.onboard';
const ONBOARD_KEEP = ['name', 'first', 'last', 'kg', 'cm', 'age', 'squat', 'bench', 'deadlift', 'data', 'bring'];
const keepOnboard = () => {
  if (!view.onboard || view.sandbox) return;
  try { localStorage.setItem(ONBOARD_KEY, JSON.stringify({ at: Date.now(), sex: view.bodySex || '', ...Object.fromEntries(ONBOARD_KEEP.map((key) => [key, view.onboard[key]])) })); } catch { /* private mode */ }
};
const dropOnboard = () => { try { localStorage.removeItem(ONBOARD_KEY); } catch { /* private mode */ } };
const keptOnboard = () => {
  const fresh = { name: '', data: '' };
  try {
    const { at, sex, ...kept } = JSON.parse(localStorage.getItem(ONBOARD_KEY) || '{}');
    if (!at || Date.now() - at > 24 * 3600000) return fresh;
    if (sex) view.bodySex = sex;
    return { ...fresh, ...kept };
  } catch { return fresh; }
};
document.addEventListener('input', (event) => { if (view.onboard && event.target.closest?.('.onboard')) setTimeout(keepOnboard); });

// The new first screen, for every new person (Marcus, 15 Nov).
const onboardV2 = () => true;
// One screen, one way through (Marcus, 28 Nov): first name, last name and bodyweight glow until they're filled, Male or
// Female, your best squat, bench and deadlift if you know them, and the same clay pill as "Back to …" to finish. It
// lands on Home with you on it. Bringing old training is a quiet row that opens a paste box; Done reads it too.
const ONBOARD_BEST = [['squat', 'Squat'], ['bench', 'Bench Press'], ['deadlift', 'Deadlift']];
// The grey 80 kg, 180 cm and 30 years count when you leave them and tap Done; change them any time in Settings (Marcus, 22 Dec).
const ONBOARD_BODY = { kg: '80', cm: '180', age: '30' };
const onboardBody = (key) => String(view.onboard?.[key] || '').trim() || ONBOARD_BODY[key];
const onboardMissing = () => {
  const o = view.onboard || {};
  const kg = Number(String(o.kg || '').replace(',', '.'));
  return [...(String(o.first || '').trim() ? [] : ['first name']), ...(String(o.last || '').trim() ? [] : ['last name']), ...(!String(o.kg || '').trim() || (kg >= 30 && kg <= 250) ? [] : ['bodyweight'])];
};
const renderOnboardTwo = () => {
  if (loginFirst()) return renderLogin(); /* 53-login.js */
  const o = view.onboard;
  const { busy, status, recording: listening, hearing, file, bring } = o;
  const locked = busy || listening || hearing;
  const sex = view.bodySex || o.sex || 'male';
  const field = (id, key, placeholder, extra = '') => `<input id="${id}" class="onboardField${String(o[key] || '').trim() ? '' : ' needs'}" ${extra} placeholder="${placeholder}" value="${esc(o[key] || '')}" data-onboard="${key}" ${busy ? 'disabled' : ''}>`;
  const box = (key, label, placeholder, unit, mode, needs) => `<label class="fxSearch bodyField${needs && !String(o[key] || '').trim() ? ' needs' : ''}"><input class="num" inputmode="${mode}" placeholder="${placeholder}" aria-label="${label}" value="${esc(o[key] || '')}" data-onboard="${key}" ${busy ? 'disabled' : ''}>${unit ? `<span>${unit}</span>` : ''}</label>`;
  return `<main class="page onboard onboardTwo">
    <span class="logo onboardLogo" aria-hidden="true"></span>${invitedLine()}
    <h1 class="title">Welcome to Exodia</h1>
    <p class="onboardLead">Your training log. Say or type a workout, Exodia does the rest.</p>
    <div class="onboardNames"><label class="sr" for="onboardName">First name</label>${field('onboardName', 'first', 'First name', 'autocomplete="given-name"')}<label class="sr" for="onboardLast">Last name</label>${field('onboardLast', 'last', 'Last name', 'autocomplete="family-name"')}</div>
    <div class="onboardBody">
      <div class="segment full bodySex" role="group" aria-label="Sex">${['male', 'female'].map((one) => `<button class="segmentOption" data-action="body-sex" data-sex="${one}" aria-pressed="${sex === one}">${one === 'male' ? 'Male' : 'Female'}</button>`).join('')}<i class="segmentKnob${sex === 'female' ? ' on' : ''}" aria-hidden="true"></i></div>
      <div class="bodyFields">${box('kg', 'Bodyweight in kg', '80', 'kg', 'decimal', true)}${box('cm', 'Height in cm', '180', 'cm', 'numeric', false)}${box('age', 'Age in years', '30', 'years', 'numeric', false)}</div>
      <p class="onboardBestHead">Your best lifts in kg <span>· optional</span></p>
      <div class="bodyFields onboardBest">${ONBOARD_BEST.map(([key, name]) => box(key, `Best ${name} in kg`, key === 'bench' ? 'Bench' : name, '', 'decimal', false)).join('')}</div>
    </div>
    ${busy ? `<p class="onboardStatus" role="status">${writingLine(status)}</p>` : status ? `<p class="onboardStatus" role="status">${esc(status)}</p>${o.other ? '<button class="textBtn" data-action="login-back">It’s mine, log in with that one</button>' : ''}` : ''}
    <div class="onboardChoices">
      <button class="onboardChoice${bring ? ' on' : ''}" data-action="onboard-bring" aria-expanded="${Boolean(bring)}" ${locked ? 'disabled' : ''}><b>Add your data</b><span>From another app, a spreadsheet or notes</span></button>
    </div>
    ${bring ? `<p class="onboardMove">Paste your past workouts below, in any format, or tap + to add a file. Done reads them in.</p>${exportHelp(false)}
    <div class="prompt onboardPrompt onboardInline${o.data.trim() || file ? ' hasText' : ''}${file ? ' hasChip' : ''}">
      ${file ? `<div class="contextChip"><span class="contextKind">File</span><span class="contextLabel">${esc(file.name)}</span><button class="contextX" data-action="onboard-unfile" aria-label="Remove file">${ICONS.close}</button></div>` : ''}
      <label for="onboardData" class="sr">Your training so far</label>
      <textarea id="onboardData" class="promptInput onboardData" rows="3" placeholder="Paste your past workouts here" ${locked ? 'disabled' : ''}>${esc(o.data)}</textarea>
      <div class="promptBar"><button class="roundBtn soft onboardFile" data-action="pick-file" aria-label="Add a file" ${locked ? 'disabled' : ''}>${ICONS.plus}</button></div>
    </div>` : ''}
  </main>
  <div class="backDock onboardDone"><button class="backHome" data-action="onboard-start" ${locked ? 'disabled' : ''}>Done</button></div>`;
};
// After the name and the first choice: one calm stop in Settings for body and notifications, always skippable.
const setupNote = () => (view.setupNote ? `<section class="setupNote" role="status"><p><b>You're in.</b> Two quick things make Exodia yours: your body and notifications. Or skip for now.</p><button class="fxBtn clay" data-action="setup-done">Done</button></section>${bodyForm('Add your bodyweight, height and sex')}${pushRow() ? `<div class="fxSettings">${pushRow()}</div>` : ''}` : '');
const renderOnboard = () => {
  view.onboard ??= keptOnboard();
  if (onboardV2()) return renderOnboardTwo();
  const { busy, status, recording: listening, hearing, file } = view.onboard;
  const filled = view.onboard.data.trim().length > 0 || Boolean(file);
  const locked = busy || listening || hearing;
  return `<main class="page onboard">
    <span class="logo onboardLogo" aria-hidden="true"></span>
    <h1 class="title">Welcome to Exodia${view.invited ? `, ${esc(view.invited)}` : ''}</h1>
    <p class="onboardLead">Log your training by talking or typing. No account, no setup.${view.invited ? ` Not ${esc(view.invited)}? Change the name below.` : ''}</p>
    <label class="sr" for="onboardName">Your name</label>
    <input id="onboardName" class="onboardField" autocomplete="given-name" placeholder="Your name (optional)" value="${esc(view.onboard.name)}" ${busy ? 'disabled' : ''}>
    <p class="onboardMove"><b>Have a history?</b> Paste or drop it in the box below, in any format. Exodia turns it into days, sets and trends in seconds.</p>
    ${exportHelp(false)}
    ${busy ? `<p class="onboardStatus" role="status">${writingLine(status)}</p>` : status ? `<p class="onboardStatus" role="status">${esc(status)}</p>` : ''}
    <div class="onboardChoices">
      <p class="onboardOr">Nothing to bring?</p>
      <button class="onboardChoice" data-action="onboard-blank" ${locked ? 'disabled' : ''}><b>Start blank</b><span>Log as you go. Add or upload old workouts any time from Settings</span></button>
      <button class="onboardChoice" data-action="onboard-demo" ${locked ? 'disabled' : ''}><b>Try it with example data</b><span>Look around with sample workouts first</span></button>
    </div>
  </main>
  <div class="dock onboardDock">
    <div class="prompt onboardPrompt${filled ? ' hasText' : ''}${listening ? ' listening' : ''}${file ? ' hasChip' : ''}">
      ${file ? `<div class="contextChip"><span class="contextKind">File</span><span class="contextLabel">${esc(file.name)}</span><button class="contextX" data-action="onboard-unfile" aria-label="Remove file">${ICONS.close}</button></div>` : ''}
      <label for="onboardData" class="sr">Your training so far</label>
      <textarea id="onboardData" class="promptInput onboardData" rows="3" ${locked ? 'disabled' : ''}>${esc(view.onboard.data)}</textarea>
      ${listening ? '<span class="hint live" aria-hidden="true"><span class="liveText">Listening… tap stop when you are done</span></span>' : hearing ? '<span class="hint live" aria-hidden="true"><span class="liveText">Writing down what you said…</span></span>' : busy ? '<span class="hint live" aria-hidden="true"><span class="liveText">Reading your training…</span></span>' : `<span class="hint onboardHint${onboardExample.fading ? ' fading' : ''}" aria-hidden="true">${esc(ONBOARD_EXAMPLES[onboardExample.index])}</span>`}
      <div class="promptBar"><button class="roundBtn soft onboardFile" data-action="pick-file" aria-label="Add a file" ${locked ? 'disabled' : ''}>${ICONS.plus}</button><span class="modelTag onboardTag">Exodia <span class="modelVersion">2.0</span></span><div class="promptButtons">${listening ? `<button class="roundBtn stopBtn" data-action="onboard-stop" aria-label="Stop">${ICONS.stop}</button>` : `${filled ? `<button class="roundBtn soft" data-action="onboard-mic" aria-label="Talk" ${locked ? 'disabled' : ''}>${ICONS.mic}</button><button class="roundBtn send" data-action="onboard-start" aria-label="Import and start" ${locked ? 'disabled' : ''}>${ICONS.up}</button>` : `<button class="roundBtn send" data-action="onboard-mic" aria-label="Talk" ${locked ? 'disabled' : ''}>${ICONS.mic}</button>`}`}</div></div>
    </div>
  </div>`;
};

setInterval(() => {
  if (!onboarding() || view.onboard?.data?.trim() || reducedMotion.matches) return;
  const hint = document.querySelector('.onboardHint');
  if (!hint) return;
  hint.classList.add('fading');
  setTimeout(() => {
    onboardExample.index = (onboardExample.index + 1) % ONBOARD_EXAMPLES.length;
    hint.textContent = ONBOARD_EXAMPLES[onboardExample.index];
    hint.classList.remove('fading');
  }, 600);
}, 4200);

let onboardRecorder = null;

// The mic answers the moment it is tapped: the recording look shows at once, while the phone is still asking for
// the microphone; a refusal (or a Stop before it was ready) puts it back.
const startOnboardMic = async () => {
  view.onboard.recording = true;
  view.onboard.status = '';
  render();
  try {
    const stream = await micStream();
    if (!view.onboard?.recording || onboardRecorder) {
      micRelease();
      return;
    }
    const recorder = new MediaRecorder(stream);
    const chunks = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size) chunks.push(event.data);
    };
    onboardRecorder = { recorder, chunks, stream };
    recorder.start();
    view.onboard.recording = true;
    view.onboard.status = '';
  } catch {
    view.onboard.recording = false;
    view.onboard.status = 'Allow the microphone to talk to Exodia.';
  }
  render();
};

const stopOnboardMic = () => {
  if (!onboardRecorder) {
    if (view.onboard?.recording) {
      view.onboard.recording = false;
      render();
    }
    return;
  }
  const { recorder, chunks, stream } = onboardRecorder;
  onboardRecorder = null;
  recorder.onstop = async () => {
    micRelease();
    view.onboard.recording = false;
    view.onboard.hearing = true;
    render();
    try {
      const audio = await wavBase64(new Blob(chunks, { type: recorder.mimeType }));
      const response = await timedFetch('/api/transcribe', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ audio }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Could not hear that. Try again.');
      view.onboard.data = [view.onboard.data.trim(), body.text].filter(Boolean).join('\n');
    } catch (error) {
      view.onboard.status = error.message;
    }
    view.onboard.hearing = false;
    render();
  };
  recorder.stop();
};

// --dock-h follows the box's real height (it grows while you type or paste), so every page can scroll its last line
// up above the box instead of hiding it behind it.
/* the box without the panel over it; a panel that is there but shut has no gap under it either */
const dockBox = (dock) => { const over = dock.querySelector('.sheet')?.offsetHeight || 0; return dock.offsetHeight - (over ? over + 8 : 0); };
let dockObserver = null;
let watchedDock = null;
const watchDock = () => {
  const dock = document.querySelector('.dock');
  if (!dock || !window.ResizeObserver || dock === watchedDock) return;
  dockObserver?.disconnect();
  watchedDock = dock;
  dockObserver = new ResizeObserver(() => {
    setVar('--dock-h', `${dockBox(dock)}px`);
  });
  dockObserver.observe(dock);
};
// Once someone has started, the address is their own private link, so Add to Home Screen (which on iPhone gets
// its own empty storage) opens their log instead of a blank app.
const keepPrivateUrl = () => {
  if (view.sandbox || state.demo || !(state.started || state.name || state.sessions.length)) return;
  const own = `/me/${syncState.profile}`;
  if (location.pathname !== own) history.replaceState(history.state, '', `${own}${location.search}${location.hash}`);
};

// Beta and launch: a feature Marcus hasn't launched yet is only for him (and test profiles named "Test …").
// The launched list comes from /api/features and is kept, so the app opens with the right pages straight away.
try {
  view.launched = JSON.parse(localStorage.getItem('exodia.launched') || '[]');
} catch {
  view.launched = [];
}
const featureOn = (name) => Boolean(view.isAdmin) || (LOCAL_DEV && !navigator.webdriver) || /^test\s/i.test(state.name || '') || (view.launched || []).includes(name);
// Notifications: only when a friend adds you to a workout, changes, moves or leaves it, or asks to be your friend.
// iPhone only allows them for Exodia on the Home Screen, so Safari in a tab gets that one step instead of a switch.
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const pushNeedsHomeScreen = () => !pushSupported() && /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
const pushState = () => {
  if (view.push !== undefined) return view.push;
  view.push = null;
  if (!pushSupported() || !featureOn('notifications')) return null;
  navigator.serviceWorker.ready.then((registration) => registration.pushManager.getSubscription()).then((subscription) => {
    view.push = subscription && Notification.permission === 'granted' ? 'on' : Notification.permission === 'denied' ? 'blocked' : 'off';
    renderSoon();
  }).catch(() => {});
  return null;
};
const pushPost = (body) => fetch('/api/push', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify(body) });
const turnPush = async (on) => {
  if (!on) {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) {
      await pushPost({ action: 'unsubscribe', endpoint: subscription.endpoint }).catch(() => {});
      await subscription.unsubscribe().catch(() => {});
    }
    view.push = 'off';
    render();
    return;
  }
  // Ask first, straight from the tap: Safari only shows the question while the tap is fresh.
  const asking = Notification.requestPermission();
  view.push = 'asking';
  render();
  const permission = await asking;
  if (permission !== 'granted') {
    view.push = permission === 'denied' ? 'blocked' : 'off';
    render();
    return;
  }
  try {
    const registration = await navigator.serviceWorker.ready;
    const { key } = await (await fetch('/api/push', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'key' }) })).json();
    const raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0));
    const subscription = (await registration.pushManager.getSubscription()) || (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw }));
    const response = await pushPost({ action: 'subscribe', endpoint: subscription.endpoint });
    if (!response.ok) throw new Error('subscribe');
    if (pushHits()) pushPost({ action: 'prefs', endpoint: subscription.endpoint, hits: true }).catch(() => {});
    view.push = 'on';
  } catch {
    view.push = 'failed';
  }
  render();
};
// Right after joining, notifications start switched on: tapping Done asks the phone (it needs a tap to ask).
const pushPre = () => Boolean(view.setupNote) && view.pushPre !== false && pushState() === 'off' && typeof Notification !== 'undefined' && Notification.permission === 'default';
// The switch, the same one as What friends see. Nothing is ever sent about not training.
const pushRow = () => {
  if (!featureOn('notifications')) return '';
  if (pushNeedsHomeScreen()) return `<div class="fxSet still"><span class="fxSetText"><b>Notifications</b><small>On iPhone: Share, then Add to Home Screen. Open Exodia from there and turn them on here.</small></span></div>`;
  if (!pushSupported()) return '';
  const state = pushState();
  if (pushPre()) return `<button class="fxSet" role="switch" aria-checked="true" data-action="push-toggle"><span class="fxSetText"><b>Notifications</b><small>When a friend adds you to a workout, changes it or asks to be your friend. Nothing else. Your phone asks when you tap Done.</small></span><i class="fxSwitch" aria-hidden="true"></i></button>`;
  const note = state === 'blocked' ? "Off in your phone's settings. Without them you won't hear when a friend adds you to a workout. Exodia never sends reminders or ads." : state === 'failed' ? "Couldn't turn them on. Try again." : state === 'on' ? 'When a friend adds you to a workout, changes it or asks to be your friend. Nothing else.' : "Off: you won't hear when a friend adds you to a workout or changes it. Exodia never sends reminders or ads.";
  const hits = state === 'on' ? `<button class="fxSet" role="switch" aria-checked="${pushHits()}" data-action="push-hits"><span class="fxSetText"><b>When a friend hits Exodia</b><small>Optional. At most once a day per friend.</small></span><i class="fxSwitch" aria-hidden="true"></i></button>` : '';
  return `<button class="fxSet" role="switch" aria-checked="${state === 'on' || state === 'asking'}" data-action="push-toggle"${state === 'blocked' ? ' disabled' : ''}><span class="fxSetText"><b>Notifications</b><small>${note}</small></span><i class="fxSwitch" aria-hidden="true"></i></button>${hits}`;
};
// The optional one (a friend hit Exodia) is off until you turn it on; kept on this device and on the server.
const pushHits = () => { try { return localStorage.getItem('exodia.pushHits') === '1'; } catch { return false; } };
const setPushHits = async (on) => {
  try { localStorage.setItem('exodia.pushHits', on ? '1' : '0'); } catch { /* private mode */ }
  render();
  const subscription = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
  if (subscription) pushPost({ action: 'prefs', endpoint: subscription.endpoint, hits: on }).catch(() => {});
};
// Your own hit, once per hit: friends who asked get told (the server sends at most one a day).
const tellHit = (date) => {
  if (!featureOn('notifications') || !syncState?.profile || view.sandbox || state.demo) return;
  try {
    if (localStorage.getItem('exodia.hitTold') === date) return;
    localStorage.setItem('exodia.hitTold', date);
  } catch { /* private mode */ }
  pushPost({ action: 'hit' }).catch(() => {});
};
const loadFeatures = () => fetch('/api/features', { headers: syncState?.profile ? { 'x-exodia-key': syncState.profile } : {} })
  .then((response) => (response.ok ? response.json() : null))
  .then((data) => {
    if (!data) return;
    const before = JSON.stringify([view.launched, view.beta, view.loginReady]);
    view.launched = data.launched || [];
    view.calendarAuto = Boolean(data.calendar);
    view.loginReady = data.login || null;
    if (data.beta) view.beta = data.beta;
    try {
      localStorage.setItem('exodia.launched', JSON.stringify(view.launched));
      localStorage.setItem(LOGIN_READY, JSON.stringify(view.loginReady));
    } catch {
      // private mode: asked again next time
    }
    if (JSON.stringify([view.launched, view.beta, view.loginReady]) !== before) {
      if (featureOn('friends')) loadSocial();
      render();
    }
  })
  .catch(() => {});


// Hey Exodia (Marcus, 29 Nov): while Exodia is open on screen, the phone's own speech recogniser listens, and what
// follows "Exodia" goes in the box and logs ("Exodia bench 100 for 5"). Everything else it hears is dropped, never
// kept or sent. Only while the app is on screen: a web app can't listen in the background the way Siri does. The
// mic button pauses it (one recording at a time). On this device, switched in Settings.
const WAKE_KEY = 'exodia.wake';
const Recogniser = window.SpeechRecognition || window.webkitSpeechRecognition;
const wakeOn = () => { try { return localStorage.getItem(WAKE_KEY) === '1'; } catch { return false; } };
// What speech recognisers make of "Hey Exodia" (Marcus, 30 Nov: "Hexodia" never counted).
const WAKE_WORD = /^\s*(?:(?:hey|hej|hi|okay|ok|a)[\s,]+)?(?:h?exodia|h?exodya|exodiah|exodia's|exodias|exotia|exodea|exodus|exhodia|eksodia|exo dia|ex odia|x odia)\b[\s,.:!]*/i;
let wake = null, wakeRefused = 0;
const wakeHeard = (said) => {
  const found = said.match(WAKE_WORD);
  /* "Exodia", a pause, then the lift: the next sentence within 6 s counts */
  const rest = found ? said.slice(found[0].length).trim() : wake?.armed && Date.now() - wake.armed < 6000 ? said.trim() : '';
  if (wake) wake.armed = found && !rest ? Date.now() : 0;
  if (!rest || view.draft.trim()) return;
  view.draft = spokenAsTyped(rest);
  noteUse('tap', 'hey-exodia');
  send();
};
const wakeStop = () => {
  const was = wake;
  wake = null;
  wakeMeterStop();
  try { was?.rec.abort(); } catch {}
};
const wakeSync = () => {
  const want = Recogniser && wakeOn() && !document.hidden && !view.listening && !recording && !onboarding();
  if (!want) { if (wake) wakeStop(); return; }
  if (wake) return;
  if (micKeep && /iPhone|iPad|iPod/.test(navigator.userAgent)) micRelease(0); /* iPhone: one listener at a time */
  const rec = new Recogniser();
  Object.assign(rec, { continuous: true, interimResults: true, lang: 'en-US' });
  const mine = (wake = { rec, armed: 0, started: Date.now() });
  rec.onresult = (event) => { for (let at = event.resultIndex; at < event.results.length; at++) { const said = event.results[at][0].transcript; if (event.results[at].isFinal) { wakeHeard(said); wakeSays(''); } else wakeSays(said); } };
  rec.onerror = (event) => { mine.error = event.error; if (/not-allowed|service-not-allowed|audio-capture|network/.test(event.error)) wakeSays(event.error === 'network' ? 'Hey Exodia needs the internet to hear you' : 'Hey Exodia can\'t use the microphone: allow it for Exodia', true); };
  rec.onsoundstart = () => wakeWave(true);
  rec.onsoundend = () => wakeWave(false);
  /* the phone ends it after a silence: it starts again, a little later each time it ends straight away */
  rec.onend = () => {
    if (wake !== mine) return;
    wake = null;
    if (/not-allowed|service-not-allowed/.test(mine.error || '')) { if (++wakeRefused < 3) document.addEventListener('pointerdown', wakeSync, { once: true }); return; } /* the phone wants a tap first; after 3 no's it waits for the switch */
    setTimeout(wakeSync, Date.now() - mine.started < 2000 ? 3000 : 300);
  };
  try { rec.start(); wakeMeter(); } catch { wake = null; }
};
// What Hey Exodia hears shows at once (Marcus, 30 Nov: "I need to know it's actually hearing me"): the words in the
// box as they come, and the wave beside the Exodia pill moving with your voice, like the mic's.
const wakeSays = (text, problem = false) => {
  const hint = document.querySelector('.dock .prompt .hint:not(.live)');
  if (!hint || view.draft.trim()) return;
  view.wakeLiveAt = text ? Date.now() : 0;
  hint.classList.toggle('wakeLive', Boolean(text));
  hint.classList.toggle('wakeProblem', problem);
  hint.classList.remove('fading');
  if (text) hint.textContent = problem ? text : `“${text.trim()}”`;
};
const wakeWave = (on) => { document.querySelector('.dock .wakeWave')?.classList.toggle('speaking', on); };
// The loudness for the wave: its own small listen to the microphone (not on iPhone and iPad, where only one thing may
// listen at a time and it would stop Hey Exodia).
let wakeLevel = null;
const wakeMeter = () => {
  if (wakeLevel || /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)) || !navigator.mediaDevices?.getUserMedia) return;
  wakeLevel = { stop: false };
  const mine = wakeLevel;
  micStream().then((stream) => {
    if (mine.stop || wakeLevel !== mine) { micRelease(); return; }
    const context = new AudioContext(), analyser = context.createAnalyser();
    analyser.fftSize = 512;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    Object.assign(mine, { stream, context });
    const tick = () => {
      if (mine.stop) return;
      analyser.getFloatTimeDomainData(samples);
      voiceLevel(document.querySelector('.dock .wakeWave'), Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length));
      requestAnimationFrame(tick);
    };
    tick();
  }).catch(() => { if (wakeLevel === mine) wakeLevel = null; });
};
const wakeMeterStop = () => { if (!wakeLevel) return; wakeLevel.stop = true; if (wakeLevel.stream) micRelease(); wakeLevel.context?.close().catch(() => {}); wakeLevel = null; };
document.addEventListener('visibilitychange', wakeSync);
const wakeRow = () => (Recogniser ? `<p class="section">Voice</p><div class="fxSettings setToggles"><button class="fxSet" role="switch" aria-checked="${wakeOn()}" data-action="wake-toggle"><span class="fxSetText"><b>Hey Exodia</b><small>While Exodia is open, say “Exodia bench 100 for 5” and it logs. Only what follows “Exodia” is used.</small></span><i class="fxSwitch" aria-hidden="true"></i></button></div>` : '');

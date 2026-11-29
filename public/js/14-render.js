'use strict';
// render(): draws the whole page.

// Once, on Home, for anyone who hasn't given their height, weight and sex yet: a calm banner that opens Settings.
const askBodyOnce = () => {
  if (view.bodyAsked || view.toast || view.route !== 'home' || state.demo || view.sandbox || onboarding() || !state.sessions.length) return;
  view.bodyAsked = true;
  if (state.body?.kg && state.body?.sex && state.body?.cm) return;
  try {
    if (localStorage.getItem('exodia.bodyAsked')) return;
    localStorage.setItem('exodia.bodyAsked', '1');
  } catch { return; }
  view.toast = { kind: 'info', title: 'Add your height, weight and sex', text: featureOn('friends') ? 'Your body and strength levels then fit you. Friends is new too: train together.' : 'Your body and strength levels then fit you.', link: '#/you' };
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
const showTipOnce = () => {
  if (view.route !== 'home' || state.demo || view.sandbox || onboarding() || view.composer) return;
  const days = state.sessions.filter((session) => session.exercises.length || session.cardio).length;
  if (days < 3 && tipOnce('log', 'Try "bench 100x5", or tap + for a lift')) return;
  if (days >= 1) tipOnce('edit', 'Hold a day to change it', 'Swipe a set left to delete it');
};
const showDoneOnce = () => {
  if (view.toast || view.route !== 'home' || state.demo || view.sandbox || onboarding()) return;
  const notice = (view.social?.notices || []).find((one) => one.url === '/#/done' && !doneSeen().includes(one.id));
  if (!notice) return;
  try { localStorage.setItem('exodia.doneSeen', JSON.stringify([...doneSeen(), notice.id].slice(-50))); } catch { /* shown once per open then */ }
  view.toast = { kind: 'info', title: notice.body, text: `You asked: “${notice.title}”`, pinned: true, act: { label: 'Log it', action: 'done-log' } };
  // Marcus sees in Admin that it reached them.
  noteUse('seen', `done:${notice.id}`);
  sendUse();
};
// Your anatomy is ready (Marcus, 29 Nov): the first time what someone added rates their muscles (bodyweight, sex and
// a lift), one banner names their strongest muscle and its level and takes them to Trends. Once on this device, and
// never for people who have seen their levels already. It waits while another banner is up.
const ANATOMY_KEY = 'exodia.anatomyNudge';
const showAnatomyOnce = () => {
  if (!view.anatomyCheck || view.toast || view.route === 'trends' || view.editDay || view.composer || view.pending?.length || (view.justAdded && Date.now() - view.justAdded.at < 10000) || state.demo || view.sandbox || onboarding()) return; /* never over a day you're changing or a paste still landing */
  view.anatomyCheck = false;
  try { if (localStorage.getItem(ANATOMY_KEY)) return; } catch { return; }
  if (Object.values(state.levelsSeen || {}).some((rank) => Number(rank) > 0)) return;
  const levels = muscleLevels();
  const big = ['chest', 'quads', 'upperBack', 'shoulders', 'hamstrings', 'glutes', 'lowerBack', 'biceps', 'triceps']; /* a tie goes to the muscle people know (Chest before Traps) */
  const rank = (one) => (big.includes(one) ? big.indexOf(one) : big.length);
  const [key, level] = levels ? Object.entries(levels).sort((first, second) => second[1] - first[1] || rank(first[0]) - rank(second[0]))[0] || [] : [];
  const tier = level > 0 && tierOf(level);
  if (!tier) return;
  try { localStorage.setItem(ANATOMY_KEY, '1'); } catch { return; }
  view.toast = { kind: 'info', title: 'Your anatomy is ready', text: `Strongest: ${MUSCLES.find(([one]) => one === key)?.[1] || key}, ${tier[1]}`, pinned: true, link: '#/trends', anatomy: true, act: { label: 'See it', action: 'toast-link' } };
};
// A redraw that comes in while you turn a 3D body (a sync, friends refreshing) waits until you let go, so the body
// never stutters under your finger (Marcus, 19 Nov: Train together lagged while turning).
let renderHeld = false;
document.addEventListener('b3ddragend', () => { if (renderHeld) { renderHeld = false; render(); } });
// Never stuck: any finger lifted anywhere, or leaving the window, ends the hold.
for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, () => setTimeout(() => { if (document.documentElement.classList.contains('b3dDrag')) { document.documentElement.classList.remove('b3dDrag'); document.dispatchEvent(new Event('b3ddragend')); } }, 0));
const render = () => {
  if (document.documentElement.classList.contains('b3dDrag')) { renderHeld = true; return; }
  keepPrivateUrl();
  if (aura && view.route !== 'together') auraStop(true); // Aura belongs to Train together: leaving stops the music
  if ((hands || tilt) && view.route !== 'trends' && view.route !== 'together') { handsStop(); tiltStop(); } // the camera and the sensor stop with the figures' pages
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
  showAnatomyOnce();
  showTipOnce();
  askBodyOnce();
  document.documentElement.classList.toggle('demo', Boolean(state.demo && !view.preview));
  if (view.splitAsk) {
    app.innerHTML = renderSplit();
    return;
  }
  if (view.linkOffer) {
    app.innerHTML = renderLinkOffer();
    return;
  }
  if (onboarding()) {
    const focusedId = document.activeElement?.id;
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
  // A set's kg / reps / @ box has no id, so it is found again by what it edits, and keeps its caret.
  const setFocus = focused && focused.dataset?.field && focused.matches('input') ? { ...focused.dataset, caret: [focused.selectionStart, focused.selectionEnd] } : null;
  const oldBody = document.querySelector('.sheetBody');
  const chatScroll = oldBody && (view.showQuick || oldBody.scrollHeight - oldBody.scrollTop - oldBody.clientHeight > 40) ? oldBody.scrollTop : null;
  const page = view.route === 'feedback' ? renderFeedback() : view.route === 'trends' ? renderTrends() : view.route === 'you' ? renderYou() : view.route === 'log' ? renderLog() : view.route === 'admin' && view.isAdmin ? renderAdmin() : view.route === 'import' ? renderImport() : view.route === 'help' ? renderHelp() : view.route === 'friends' ? renderFriends() : view.route === 'notifications' ? renderNotifications() : view.route === 'together' ? renderTogether() : view.route === 'friend' ? renderFriend() : renderHome();
  const dock = view.route === 'friend' && featureOn('friends') ? backDock() : `${showSheet() ? '<div class="chatScrim"></div>' : ''}${renderDock()}`;
  const layout = desktopQuery.matches
    ? `<div class="desk">
        <nav class="side" aria-label="Exodia"><div class="sideTop"><a class="sideBrand" href="#/"><span class="logo${view.blue ? ' blue' : ''}" aria-hidden="true"></span>Exodia</a>${bellButton()}</div>${drawerContent()}</nav>
        <div class="center">${page}${dock}</div>
        <aside class="right" aria-label="Progress">${rightTotal()}${renderProgress()}</aside>
      </div>`
    : `<header class="topbar"><div class="topbarInner">
        <button class="iconBtn" data-action="open-menu" aria-label="Open menu">${ICONS.menu}</button>
        <a class="brand" href="#/"><span class="logo${view.blue ? ' blue' : ''}" aria-hidden="true"></span>Exodia</a>
        ${bellButton()}
        ${view.route === 'home' ? `<a class="iconBtn" href="#/trends" aria-label="Trends">${ICONS.trends}</a>` : `<a class="iconBtn" href="#/" aria-label="Home">${ICONS.home}</a>`}
      </div></header>
      ${page}${dock}${view.menu ? renderDrawer() : ''}`;
    if (!view.menu) { view.menuShown = false; clearTimeout(view.menuTimer); view.menuTimer = null; }
  // The computer's right panel scrolls on its own; a redraw builds it new, so its place is carried over (it used to
  // jump to the top whenever anything redrew, like Strength / Recovery or a sync).
  const rightTop = document.querySelector('.right')?.scrollTop || 0;
  // The session calendar scrolls sideways back through the years; a redraw (tapping a day) keeps it where it was.
  const calLeft = [...document.querySelectorAll('.calScroll')].map((strip) => strip.scrollLeft);
  app.innerHTML = `
    ${layout}
    ${buildBanner()}${view.toast ? `<div class="toast ${view.toast.kind}${view.toast.open ? ' open' : ''}${view.toast.shown ? ' still' : ''}" role="status">
      <div class="toastMain"><button class="toastBody" data-action="${view.toast.link ? 'toast-link' : view.toast.go ? 'toast-go' : view.toast.detail ? 'toggle-toast' : 'dismiss-toast'}" ${view.toast.detail ? `aria-expanded="${Boolean(view.toast.open)}"` : 'aria-label="Dismiss"'}>${view.toast.kind === 'max' ? `<span class="trophy">${ICONS.trophy}</span>` : ''}<div class="toastWords"><p class="toastTitle">${esc(view.toast.title)}</p><p class="toastText num">${esc(view.toast.text)}</p></div>${view.toast.detail ? `<span class="toastChev">${ICONS.chev}</span>` : ''}</button>${view.toast.undo || view.toast.redo ? `${view.toast.redo ? '<button class="toastEdit" data-action="redo-change">Redo</button>' : ''}${view.toast.undo ? '<button class="toastEdit" data-action="undo-change">Undo</button>' : ''}` : view.toast.edit ? '<button class="toastEdit" data-action="edit-added">Edit</button>' : view.toast.act ? `<button class="toastEdit" data-action="${view.toast.act.action}">${esc(view.toast.act.label)}</button>` : ''}</div>
      <button class="bannerClose" data-action="dismiss-toast" aria-label="Close">×</button>
      ${view.toast.detail ? `<div class="toastMore"><div><div class="toastDetail">${view.toast.detail}${view.toast.edit && view.toast.undo ? '<button class="textBtn toastEditLink" data-action="edit-added">Change something</button>' : ''}</div></div></div>` : ''}
    </div>` : ''}${renderLeft()}${devExtras()}${demoPill()}${openSwitch()}`;
  const freshRight = document.querySelector('.right');
  if (freshRight && rightTop) freshRight.scrollTop = rightTop;
  document.querySelectorAll('.calScroll').forEach((strip, index) => {
    if (calLeft[index]) strip.scrollLeft = calLeft[index];
  });
  placeWhen();
  placeBody3d();
  // From "Your anatomy is ready": Trends opens with the figure in view (it sits under the lift charts).
  if (view.anatomyFocus && view.route === 'trends') { view.anatomyFocus = false; requestAnimationFrame(() => document.querySelector('.trendsPage .anatomySwitch')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); }
  if (view.toast) view.toast.shown = true;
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
  if (inviteFocused) {
    const box = document.getElementById('planInviteNote');
    box?.focus();
    box?.setSelectionRange(box.value.length, box.value.length);
  }
  if (friendSearchFocused) {
    const box = document.getElementById('friendSearch');
    box?.focus();
    box?.setSelectionRange(box.value.length, box.value.length);
  }
  if (searchFocused) {
    const search = document.getElementById('search');
    search?.focus();
    search?.setSelectionRange(search.value.length, search.value.length);
  }
  // A lift just added with an empty set: its first empty kg box gets the caret. On a phone only when the box already
  // sits above where the keyboard will open (about 360 px with its bar), so the page never moves.
  if (view.focusSet) {
    const index = (sessionFor(view.focusSet.date)?.exercises || []).findIndex((exercise) => exercise.name === view.focusSet.name);
    const box = [...document.querySelectorAll(`input[data-field="kg"][data-date="${view.focusSet.date}"][data-exercise="${index}"]`)].find((input) => !input.value);
    const spot = box?.getBoundingClientRect();
    const screenH = window.visualViewport?.height || window.innerHeight;
    if (box && (desktopQuery.matches || (spot.top > 60 && spot.bottom < screenH - 360))) box.focus({ preventScroll: true });
    view.focusSet = null;
  }
  if (setFocus) {
    const box = document.querySelector(`input[data-field="${setFocus.field}"][data-date="${setFocus.date}"][data-exercise="${setFocus.exercise}"][data-set="${setFocus.set}"]`);
    if (box) {
      box.focus({ preventScroll: true });
      box.setSelectionRange(...setFocus.caret);
    }
  }
  view.focusDraft = false;
  view.selectDraft = false;
  view.selectBlank = false;
  view.opening = null;
  view.menuEnter = false;
  view.rulesEnter = false;
  view.levelInfoEnter = false;
  view.calEnter = false;
  view.reveal = false;
  tuckCards();
  fitNames();
  const body = document.querySelector('.sheetBody');
  if (body) body.scrollTop = chatScroll ?? restingScroll(body);
  if (view.trayEnter) animateChat(true);
  view.trayEnter = false;
  document.querySelectorAll('.moveDays').forEach((row) => { row.scrollLeft = row.scrollWidth; });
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
};


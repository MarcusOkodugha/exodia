'use strict';
// Usage events, the Admin page, change requests to Exodia builder.

// Usage for Marcus's admin dashboard: when the app opens, which page, which button (its action name) and what
// didn't go through. Sent in small batches; never training data or anything typed. Not in the demo or sandbox.
const usage = { queue: [], hiddenAt: 0 };
const sendUse = () => {
  if (!usage.queue.length || !syncState?.profile) return;
  const events = usage.queue.splice(0, 60);
  fetch('/api/event', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ events }) }).catch(() => { if (usage.queue.length < 200) usage.queue.unshift(...events); }); /* no internet: with the next ones */
};
const noteUse = (kind, detail = '') => {
  if (view.preview || view.sandbox) return;
  usage.queue.push({ kind, detail: String(detail).slice(0, 60), at: Date.now() });
  if (usage.queue.length >= 40) sendUse();
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    usage.hiddenAt = Date.now();
    sendUse();
  } else if (usage.hiddenAt && Date.now() - usage.hiddenAt > 30 * 60000) noteUse('open', 'back');
});
setInterval(sendUse, 60000);
/* Something broke in the app (Marcus, 1 Jan: "find bugs … have logging"): only the version, the kind of error and the place in the code. Never its
   message, as that can hold words you typed. Each place once per opening. */
const faults = new Set();
const noteFault = (error, file = '', line = 0) => {
  const spot = /([\w-]+)\.js\S*?:(\d+)/.exec(String(error?.stack || '')) || [0, (/([\w-]+)\.js/.exec(file) || [0, '?'])[1], line], detail = `v${installedVersion()} ${String(error?.name || 'Error').replace(/\W/g, '')} ${spot[1]}:${spot[2]}`;
  if (error?.name === 'AbortError' || faults.has(detail) || faults.size >= 5) return;
  faults.add(detail); noteUse('fault', detail);
};
addEventListener('error', (event) => { if (event.error || event.filename) noteFault(event.error, event.filename, event.lineno); });
addEventListener('unhandledrejection', (event) => noteFault(event.reason));
/* Words that stood in the box and were never sent: how many, never which. */
const noteLeft = (text) => { const many = text.trim().split(/\s+/).length; noteUse('left', `Left in the box: ${many < 4 ? '1 to 3' : many < 11 ? '4 to 10' : 'over 10'} words`); };
const loadAdmin = () => fetch('/api/admin?dashboard=1', { headers: { 'x-exodia-key': syncState.profile } })
  .then((response) => (response.ok ? response.json() : Promise.reject(new Error('Not allowed'))))
  .then((data) => {
    view.adminRows = Array.isArray(data?.commands) ? data.commands : [];
    view.adminFeedback = data?.feedback || [];
    if (data?.dashboard) view.adminStats = data.dashboard;
    view.adminBuilders = data?.builders || [];
    view.adminBuilder = data?.builder || 1;
    view.adminError = '';
  })
  .catch((error) => {
    view.adminRows = [];
    view.adminError = navigator.onLine === false ? 'No internet, so the list could not load.' : `The list could not load (${error.message}).`;
  })
  .finally(() => {
    // Chat opens at the latest, just above the box; Dashboard at the top.
    if (view.route === 'admin') {
      render();
      if (view.adminTab === 'chat') scrollPage(scroller().scrollHeight);
    }
  });

const FEEDBACK_EXAMPLES = ['The mic stopped after a minute', 'Add a rest timer between sets', 'Let me log my body weight', 'Trends should show my squat first', 'The app froze when I pasted my notes'];

const renderFeedback = () => `<main class="page">
    <p class="eyebrow">Ideas, bugs and how it works</p>
    <h1 class="title">Help &amp; feedback</h1>
    <p class="feedbackLead">Missing something, or did something break? Say it or type it in the box below, any way you like. Exodia writes it up and sends it to Marcus, who reads every one and decides what gets built.</p>
    <div class="chat">${(state.feedback || []).map((item) => `<div class="chatItem">${saidBubble(item, 'feedback', esc(item.said))}<div class="bubbleOut"><p>Sent to Marcus · ${item.kind === 'bug' ? 'Bug' : 'Idea'}: ${esc(item.title)}</p></div></div>`).join('')}${view.pending.filter((pending) => pending.feedback).map((pending) => `<div class="chatItem"><div class="bubbleIn">${esc(pending.text)}</div><div class="bubbleOut" role="status"><p>${writingLine()}</p></div></div>`).join('')}</div>
    ${helpSections()}
  </main>`;

const sendFeedback = async (text, voice) => {
  const pending = { feedback: true, date: todayIso(), text: text || 'Voice note' };
  view.pending.push(pending);
  view.sentAt = Date.now();
  view.draft = '';
  if (!desktopQuery.matches) document.activeElement?.blur();
  render();
  closeTray();
  try {
    const audio = voice ? await wavBase64(voice) : undefined;
    const response = await timedFetch('/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ text, audio, name: state.name || '', ...(view.sandbox ? { dry: true } : {}) }) });
    const body = await response.json().catch(() => ({ error: `The server answered ${response.status}. Try again.` }));
    if (!response.ok) throw new Error(body.error || 'Could not send that. Try again.');
    state.feedback = [...(state.feedback || []), { at: Date.now(), said: body.said, kind: body.kind, title: body.title }].slice(-50);
    addLog(body.said, [`Sent feedback to Marcus: ${body.title}`], { manual: true });
    view.toast = { kind: 'rep', title: 'Sent to Marcus', text: body.title };
    clearTimeout(view.toastTimer);
    view.toastTimer = setTimeout(clearToast, 5000);
  } catch (error) {
    if (!view.draft.trim()) view.draft = text;
    view.status = error.message;
  } finally {
    view.pending = view.pending.filter((item) => item !== pending);
    render();
  }
};

const CLAUDE_EXAMPLES = ['Make the red lines a bit stronger', 'Show e1RM only once per day', 'Add a rest timer between sets', 'Fix the mic stopping after a minute'];

// Admin only: sends a change request to Claude Code, which edits the app, pushes to main and Cloudflare deploys it.
// Build tracking: remember the live version when a change is sent, then watch /sw.js until a newer version is live.
const liveVersion = () => fetch('/sw.js', { cache: 'no-store' }).then((response) => response.text()).then((text) => Number(text.match(/exodia-v(\d+)/)?.[1]) || 0).catch(() => 0);
const runStatus = (run) => (run.status === 'sending' ? '<span class="ghostText">Sending…</span>' : run.status === 'failed' ? `<span class="runFailed">Didn’t go through: ${esc(run.error || 'unknown error')}</span> <button class="textBtn" data-action="claude-retry" data-at="${run.at}">Try again</button>` : run.status === 'live' ? `Live in v${run.version}${run.built ? ` · ${esc(run.built)}` : ''}` : run.status === 'stalled' ? 'No update came out of this one' : run.from ? '<span class="ghostText">Building…</span>' : 'Sent');
// Asks GitHub (public repo) for the newest commit line, so the admin log can say what was built.
const builtNote = async (run) => {
  try {
    const response = await fetch('https://api.github.com/repos/marcusokodugha/exodia/commits/main');
    const commit = await response.json();
    run.built = String(commit.commit?.message || '').split('\n')[0].slice(0, 120);
    save();
    render();
  } catch {}
};
const BUILD_MAX = 8 * 60000;
const buildingNow = () => (state.claudeRuns || []).find((run) => run.from && !run.status && Date.now() - run.at < BUILD_MAX);
// Words that are still being heard show as a soft writing line instead of "Voice note…".
const VOICE_WAIT = 'Voice note…';
const saidHtml = (said) => (said === VOICE_WAIT ? '<span class="saidGhost" aria-label="Listening to your voice note"><i></i><i></i></span>' : esc(String(said ?? '').replace(/\u{1F4CE} /gu, '')));
let bannerTimer = 0;
let bannerSeen = 0;
const buildBanner = () => {
  const run = buildingNow();
  clearTimeout(bannerTimer);
  if (!run || view.bannerHidden === run.at) return '';
  bannerTimer = setTimeout(render, run.at + BUILD_MAX - Date.now() + 500);
  const seen = bannerSeen === run.at;
  bannerSeen = run.at;
  // The whole request, as you sent it, with its orange /admin; a long one scrolls inside the banner.
  return `<div class="buildBanner${seen ? ' still' : ''}" role="status"><span class="buildDot"></span><div class="toastWords"><p class="toastTitle">Exodia is on it</p><p class="toastText buildSaid">${run.label ? esc(run.label) : `<span class="slashCmd">/admin</span> ${saidHtml(run.said)}`}</p><p class="bannerThink"><span class="ghostText thinkLine">${thinkText()}</span></p></div><button class="bannerClose" data-action="hide-banner" data-at="${run.at}" aria-label="Hide. Admin keeps showing how it goes">×</button></div>`;
};
let buildWatch = 0;
const watchBuilds = () => {
  clearTimeout(buildWatch);
  const building = (state.claudeRuns || []).filter((run) => run.from && !run.status);
  if (!building.length) return;
  buildWatch = setTimeout(async () => {
    if (document.hidden) return watchBuilds();
    const version = await liveVersion();
    let landed = false;
    for (const run of building) {
      if (version > run.from) Object.assign(run, { status: 'live', version, doneAt: Date.now() }), (landed = true), builtNote(run);
      else if (Date.now() - run.at > 45 * 60000) run.status = 'stalled';
    }
    save();
    if (landed) {
      announceBuilds();
      navigator.serviceWorker?.getRegistration().then((registration) => registration?.update());
    }
    render();
    watchBuilds();
  }, 20000);
};
// Says "Exodia update deployed" once per finished change, also after the app reloaded itself for the new version.
const announceBuilds = () => {
  const fresh = (state.claudeRuns || []).filter((run) => run.status === 'live' && !run.announced);
  if (!fresh.length) return;
  fresh.forEach((run) => (run.announced = true));
  addLog(fresh[0].said, [`Exodia update deployed · v${fresh[0].version}`], { manual: true });
  view.toast = { kind: 'rep', title: 'Exodia update deployed', text: fresh[0].said.slice(0, 80) };
  clearTimeout(view.toastTimer);
  view.toastTimer = setTimeout(clearToast, 6000);
};

// Marcus only: the red pill with what is still waiting on him, read from the "Waiting on Marcus" part of public/TODO.md.
// Each item opens to its steps and links; a "Decide:" item gets Yes / No, which start a change session with his answer.
const inlineMd = (text) => esc(text)
  .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (all, label, url) => `<a href="${url}" target="_blank" rel="noopener">${label}</a>`)
  .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
  .replace(/`([^`]+)`/g, '<code>$1</code>');
const parseLeft = (markdown) => {
  const start = markdown.indexOf('## Waiting on Marcus');
  if (start < 0) return [];
  const section = markdown.slice(start).split('\n').slice(1);
  const items = [];
  for (const line of section) {
    if (/^## /.test(line)) break;
    const item = line.match(/^- \[ \] (?:🔴 )?\*\*(.+?)\*\*\s*(.*)$/);
    if (item) items.push({ title: item[1].replace(/[.:]$/, ''), why: item[2], steps: [], decide: /^Decide:/i.test(item[1]) });
    else if (/^- \[x\]/i.test(line)) items.push(null);
    else if (items.at(-1) && /^\s+(\d+\.|-)\s+/.test(line)) items.at(-1).steps.push(line.replace(/^\s+(\d+\.|-)\s+/, ''));
  }
  return items.filter(Boolean);
};
const answeredLeft = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('exodia.answered') || '{}');
    return Object.fromEntries(Object.entries(saved).filter(([, at]) => Date.now() - at < 6 * 3600000));
  } catch {
    return {};
  }
};
let leftLoaded = 0;
// Redraw just the pill (and its list, if open), so it updates even while you're typing in the box.
const refreshLeftPill = () => {
  document.querySelectorAll('.leftPill, .leftScrim, .leftPanel').forEach((node) => node.remove());
  if (!onboarding() && !view.linkOffer && !view.splitAsk) document.getElementById('app')?.insertAdjacentHTML('beforeend', renderLeft());
  placeTopRight();
};
// Back on the window (computer) or the app (phone): check the list straight away.
for (const type of ['focus', 'visibilitychange']) window.addEventListener(type, () => {
  if (document.hidden) return;
  // Coming back after a minute away checks at once; otherwise the list refreshes every 5 minutes (each check reads
  // the database, which has a free daily limit).
  if (Date.now() - leftLoaded > 60000) leftLoaded = 0;
  loadLeft();
});
const loadLeft = () => {
  if (!view.isAdmin || document.hidden || Date.now() - leftLoaded < 300000) return;
  leftLoaded = Date.now();
  // Friends' feedback that's still new sits in the same list, with Build it / Not now.
  fetch('/api/admin', { headers: { 'x-exodia-key': syncState.profile } })
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => {
      if (!data) return;
      view.adminFeedback = data.feedback || [];
      if (!view.adminRows) view.adminRows = data.commands;
      refreshLeftPill();
    })
    .catch(() => null);
  fetch('/TODO.md', { cache: 'no-store' })
    .then((response) => (response.ok ? response.text() : ''))
    .then((markdown) => {
      view.left = parseLeft(markdown);
      refreshLeftPill();
    })
    .catch(() => null);
};
const leftItems = () => {
  const answered = answeredLeft();
  return (view.left || []).filter((item) => !answered[item.title]);
};
const newFeedback = () => (view.adminFeedback || []).filter((item) => item.status === 'new');
// Marcus only: the developer list. What stays switched on top, then what folds out, then what opens something.
const devFold = (key, label, rows) => `<button data-action="dev-fold" data-fold="${key}" aria-expanded="${view.devFold === key}">${label}${ICONS.chev}</button>${view.devFold === key ? `<div class="leftDevTo">${rows}</div>` : ''}`;
const devPanel = () => `<button class="leftScrim" data-action="toggle-left" data-panel="close" aria-label="Close"></button><section class="leftPanel" style="${view.panelAt || ''}" aria-label="Developer">
      <p class="leftHead">Developer</p>
      <div class="leftDev">
        ${brainDev()}
        ${devFold('hit', 'Play an Exodia hit', `<button data-action="dev-exodia" data-style="fist">Fist opens</button><button data-action="dev-exodia" data-style="bars">Bars fly in</button><button data-action="dev-hit" data-hit="fist3d">3D fist opens</button><button data-action="dev-hit" data-hit="relief">3D hand</button><button data-action="dev-hit" data-hit="arcs">Five arcs</button>`)}
        ${wrapOn() ? devFold('wrap', 'Play Wrapped as someone else', '<button data-brief="wrapBare">Nothing in the brain</button><button data-brief="wrapFew">Just started</button>') : ''}
        ${view.devHit ? '<button data-action="dev-normal">Back to normal colours</button>' : ''}
        ${devFold('push', 'Send a test notification', [{ handle: '', name: 'You' }, ...(view.social?.friends || [])].map((person) => `<button data-action="dev-push" data-handle="${esc(person.handle || '')}">${esc(person.name)}</button>`).join(''))}
        <button data-action="dev-colours">Change the body's colours${ICONS.chevRight}</button>
        <button data-action="dev-3d">Playground${ICONS.chevRight}</button>
        ${view.sandbox ? '<button data-action="dev-exit">Leave test mode</button>' : `<button data-action="dev-newuser">Try Exodia as a new user${ICONS.chevRight}</button>`}
      </div>
    </section>`;
// What's waiting on him.
const renderLeft = () => {
  if (!view.isAdmin) return '';
  const items = leftItems();
  const feedback = newFeedback();
  const waiting = items.length + feedback.length;
  // Hidden everywhere: an invisible 44px spot, always in the same place (phone: just left of the Trends/Home icon, top
  // right; computer: right of the name in the sidebar). On Admin it's a visible button under the title instead.
  return `${view.route === 'admin' ? '' : `<button class="leftPill${waiting ? '' : ' calm'}" data-action="toggle-left" data-panel="${waiting ? 'waiting' : 'dev'}" aria-expanded="${Boolean(view.leftOpen)}" aria-label="${waiting ? `${waiting} waiting on you` : 'Developer'}"><span class="leftDot" aria-hidden="true"></span></button>`}
    ${view.leftOpen === 'dev' ? devPanel() : view.leftOpen ? `<button class="leftScrim" data-action="toggle-left" data-panel="close" aria-label="Close"></button><section class="leftPanel" style="${view.panelAt || ''}" aria-label="Waiting on you">
      <p class="leftHead">Waiting on you</p>
      ${feedback.map((item) => `<div class="leftItem${view.leftItem === `f${item.id}` ? ' open' : ''}">
        <button class="leftTitle" data-action="left-item" data-index="f${item.id}" aria-expanded="${view.leftItem === `f${item.id}`}">${esc(item.who)}: ${esc(item.title)}<span class="leftTag">${item.kind === 'bug' ? 'Bug' : 'Feedback'}</span></button>
        ${view.leftItem === `f${item.id}` ? `<div class="leftBody"><p>${esc(item.details)}</p><p class="leftWhen">${new Date(item.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p><div class="leftAnswer"><button class="chip" data-action="feedback-claude" data-id="${item.id}"><span class="chipFace">Build it</span></button><button class="chip" data-action="feedback-status" data-id="${item.id}" data-status="declined"><span class="chipFace">Not now</span></button></div></div>` : ''}
      </div>`).join('')}
      ${items.map((item, index) => `<div class="leftItem${view.leftItem === index ? ' open' : ''}">
        <button class="leftTitle" data-action="left-item" data-index="${index}" aria-expanded="${view.leftItem === index}">${inlineMd(item.title.replace(/^Decide:\s*/i, '').replace(/^\p{Ll}/u, (letter) => letter.toUpperCase()))}${item.decide ? '<span class="leftTag">Decide</span>' : ''}</button>
        ${view.leftItem === index ? `<div class="leftBody">${item.why ? `<p>${inlineMd(item.why)}</p>` : ''}${item.steps.length ? `<ol>${item.steps.map((step) => `<li>${inlineMd(step)}</li>`).join('')}</ol>` : ''}<div class="leftAnswer">${item.decide ? `<button class="chip" data-action="left-answer" data-index="${index}" data-answer="yes"><span class="chipFace">Yes</span></button><button class="chip" data-action="left-answer" data-index="${index}" data-answer="no"><span class="chipFace">No</span></button>` : ''}<button class="chip" data-action="left-reply" data-index="${index}"><span class="chipFace">Add context</span></button></div></div>` : ''}
      </div>`).join('')}
      ${waiting ? '' : '<p class="leftEmpty">Nothing waiting on you.</p>'}
      ${view.route === 'admin' ? '' : `<div class="leftDev"><button data-action="left-panel" data-panel="dev">Developer${ICONS.chevRight}</button></div>`}
    </section>` : ''}`;
};

// Developer list: a test notification to you or a friend. The toast says how many of their devices it went to.
const sendTestPush = (handle) => {
  const name = handle ? (view.social?.friends || []).find((friend) => friend.handle === handle)?.name || 'them' : '';
  Object.assign(view, { leftOpen: false, devFold: null, toast: { kind: 'rep', title: `Sending a test notification${name ? ` to ${name}` : ''}` } });
  render();
  socialPost('/api/friends', { action: 'test-push', ...(handle ? { handle } : {}) })
    .then(({ ok, data }) => {
      const devices = Number(data?.devices) || 0;
      view.toast = !ok ? { kind: 'rep', title: 'Test notification not sent', text: data?.error || 'Try again' }
        : devices ? { kind: 'rep', title: `Test notification sent${name ? ` to ${name}` : ''}`, text: `${devices} device${devices === 1 ? '' : 's'}` }
        : { kind: 'rep', title: `Notifications are off${name ? ` for ${name}` : ' on your devices'}`, text: name ? 'It waits in their Notifications in the app' : 'Turn them on in Settings, then send again' };
      render();
    })
    .catch(() => { view.toast = { kind: 'rep', title: 'Test notification not sent', text: 'Try again' }; render(); });
};

// Every change request shows at once (here, on the Admin page and in the Log) and keeps its state:
// Sending… → Started → Live in vN, or exactly why it didn't go through, with Try again.
const askClaude = async (text, run = null) => {
  if (!run) {
    run = { at: Date.now(), said: text, status: 'sending' };
    state.claudeRuns = [run, ...(state.claudeRuns || [])].slice(0, 20);
    addLog(text, ['Sending to Exodia builder…'], { manual: true, merge: `claude-${run.at}` });
    save();
    render();
  }
  run.said = text;
  run.status = 'sending';
  delete run.error;
  let body = {};
  try {
    const from = await Promise.race([liveVersion(), new Promise((resolve) => setTimeout(() => resolve(0), 5000))]);
    // No answer in 30 s: say so honestly; the request may still have started, so check before sending it again.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    const response = await fetch('/api/admin', { method: 'POST', signal: controller.signal, headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ claude: text }) }).finally(() => clearTimeout(timer));
    body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || `Exodia builder did not start (${response.status}).`);
    Object.assign(run, { url: body.url, from, at: run.at });
    delete run.status;
  } catch (error) {
    run.status = 'failed';
    run.error = navigator.onLine === false ? 'No internet. Try again when you are online.'
      : error.name === 'AbortError' || error instanceof TypeError ? 'No answer from the server. It may still have started: check Admin in a minute before trying again.'
      : error.message || 'Exodia builder did not start.';
  }
  const entry = (state.log || []).find((item) => item.merge === `claude-${run.at}`);
  if (entry) entry.did = [run.status === 'failed' ? `Not sent to Exodia builder: ${run.error}` : 'Sent to Exodia builder. It goes live in a few minutes.'];
  save();
  render();
  if (run.status === 'failed') throw new Error(run.error);
  watchBuilds();
  return run;
};

// voice is the recording, or the promise of it while the mic is still finishing.
const sendToClaude = async (text, voice) => {
  view.draft = '';
  // What you send shows in Chat, so the Admin page switches there.
  if (view.route === 'admin' && view.adminTab !== 'chat') view.adminTab = 'chat';
  // The request is on screen before anything is sent or awaited; a voice note shows as "Voice note" until its words are in.
  const run = { at: Date.now(), said: text || VOICE_WAIT, status: 'sending' };
  state.claudeRuns = [run, ...(state.claudeRuns || [])].slice(0, 20);
  let ask = text;
  try {
    if (!desktopQuery.matches) document.activeElement?.blur();
    closeTray();
    addLog(run.said, ['Sending to Exodia builder…'], { manual: true, merge: `claude-${run.at}` });
    save();
    render();
    if (view.route === 'admin') scrollPage(scroller().scrollHeight);
    const recorded = await voice;
    voice = recorded?.size > 4000 ? recorded : null;
    if (!text && !voice) throw new Error(recorded ? `no sound recorded (${Math.round(recorded.size / 1024)} KB)` : 'nothing to send');
    if (voice) {
      const response = await timedFetch('/api/transcribe', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ audio: await wavBase64(voice) }) });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || !body.text) throw new Error(body.error || 'Could not hear that. Try again.');
      ask = [text, body.text.replace(/^\s*(slash|\/)\s*(admin|feedback)\b[\s,.:]*/i, '')].filter(Boolean).join(' ');
      run.said = ask;
      const entry = (state.log || []).find((item) => item.merge === `claude-${run.at}`);
      if (entry) entry.said = ask;
      render();
    }
    if (view.replyTo) {
      ask = `Marcus replies to "${view.replyTo.title}" (${view.replyTo.why}): ${ask}. Do what he asks, and update public/TODO.md if the item is settled.`;
      view.replyTo = null;
    }
    await askClaude(ask, run);
    run.said = text || run.said;
  } catch (error) {
    if (run.status !== 'failed') {
      run.status = 'failed';
      run.error = error.message;
      const entry = (state.log || []).find((item) => item.merge === `claude-${run.at}`);
      if (entry) entry.did = [`Not sent to Exodia builder: ${run.error}`];
      else view.status = `Not sent to Exodia builder: ${run.error}`;
    }
  } finally {
    save();
    render();
  }
};

// Feedback said in any box goes to the feedback list. Only the Admin page's box starts a build.
const routeFeedback = async (text, said) => {
  if (view.isAdmin && view.route === 'admin') {
    await askClaude(text);
    return;
  }
  const response = await timedFetch('/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ text, name: state.name || '', ...(view.sandbox ? { dry: true } : {}) }) });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || 'Could not send that feedback. Try again.');
  state.feedback = [...(state.feedback || []), { at: Date.now(), said: body.said || text, kind: body.kind, title: body.title }].slice(-50);
  addLog(said, [`Sent feedback to Marcus: ${body.title}`], { manual: true });
  view.toast = { kind: 'rep', title: 'Sent to Marcus', text: body.title };
  clearTimeout(view.toastTimer);
  view.toastTimer = setTimeout(clearToast, 5000);
};

const FEEDBACK_STATUS = [['new', 'New'], ['planned', 'Planned'], ['done', 'Done'], ['declined', 'No']];

// Sharing: the plain invite link, or one with the person's name in it (/Patrik) so it feels made for them.
const inviteLink = (name = '') => {
  const clean = name.trim().replace(/\s+/g, '-').replace(/[^\p{L}-]/gu, '').slice(0, 30);
  return `${location.origin}/${clean ? `${encodeURIComponent(clean.charAt(0).toUpperCase() + clean.slice(1))}` : 'join'}`;
};
// QR code for the invite link, made here (no library): byte mode, medium error correction, versions 1–10.
const qrMatrix = (text) => {
  const data = [...new TextEncoder().encode(text)];
  const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
  const BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  const rawModules = (v) => {
    let modules = (16 * v + 128) * v + 64;
    if (v >= 2) {
      const align = Math.floor(v / 7) + 2;
      modules -= (25 * align - 10) * align - 55;
      if (v >= 7) modules -= 36;
    }
    return modules;
  };
  const dataBytes = (v) => Math.floor(rawModules(v) / 8) - ECC[v] * BLOCKS[v];
  let version = 1;
  while (version <= 10 && 12 + (version < 10 ? 0 : 8) + data.length * 8 > dataBytes(version) * 8) version += 1;
  if (version > 10) return null;
  const bits = [];
  const put = (value, length) => { for (let i = length - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1); };
  put(4, 4);
  put(data.length, version < 10 ? 8 : 16);
  data.forEach((byte) => put(byte, 8));
  const capacity = dataBytes(version) * 8;
  put(0, Math.min(4, capacity - bits.length));
  put(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) put(pad, 8);
  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) codewords.push(bits.slice(i, i + 8).reduce((sum, bit) => (sum << 1) | bit, 0));
  const mul = (x, y) => {
    let z = 0;
    for (let i = 7; i >= 0; i -= 1) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  };
  const eccLength = ECC[version];
  const divisor = Array(eccLength).fill(0);
  divisor[eccLength - 1] = 1;
  for (let i = 0, root = 1; i < eccLength; i += 1, root = mul(root, 2)) {
    for (let j = 0; j < eccLength; j += 1) {
      divisor[j] = mul(divisor[j], root);
      if (j + 1 < eccLength) divisor[j] ^= divisor[j + 1];
    }
  }
  const remainder = (block) => {
    const result = Array(eccLength).fill(0);
    block.forEach((byte) => {
      const factor = byte ^ result.shift();
      result.push(0);
      divisor.forEach((coef, i) => { result[i] ^= mul(coef, factor); });
    });
    return result;
  };
  const blockCount = BLOCKS[version];
  const rawCodewords = Math.floor(rawModules(version) / 8);
  const shortCount = blockCount - (rawCodewords % blockCount);
  const shortLength = Math.floor(rawCodewords / blockCount);
  const blocks = [];
  for (let i = 0, k = 0; i < blockCount; i += 1) {
    const block = codewords.slice(k, k + shortLength - eccLength + (i < shortCount ? 0 : 1));
    k += block.length;
    const ecc = remainder(block);
    if (i < shortCount) block.push(0);
    blocks.push(block.concat(ecc));
  }
  const stream = [];
  for (let i = 0; i < blocks[0].length; i += 1) {
    blocks.forEach((block, j) => { if (i !== shortLength - eccLength || j >= shortCount) stream.push(block[i]); });
  }
  const size = version * 4 + 17;
  const grid = Array.from({ length: size }, () => Array(size).fill(false));
  const fixed = Array.from({ length: size }, () => Array(size).fill(false));
  const set = (x, y, dark) => { grid[y][x] = dark; fixed[y][x] = true; };
  for (let i = 0; i < size; i += 1) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  [[3, 3], [size - 4, 3], [3, size - 4]].forEach(([cx, cy]) => {
    for (let dy = -4; dy <= 4; dy += 1) {
      for (let dx = -4; dx <= 4; dx += 1) {
        const x = cx + dx;
        const y = cy + dy;
        const ring = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, ring !== 2 && ring !== 4);
      }
    }
  });
  if (version >= 2) {
    const count = Math.floor(version / 7) + 2;
    const step = Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
    const spots = [6];
    for (let pos = size - 7; spots.length < count; pos -= step) spots.splice(1, 0, pos);
    spots.forEach((ay, i) => spots.forEach((ax, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === count - 1) || (i === count - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }));
  }
  const drawFormat = (mask) => {
    const value = mask; // medium error correction is 00
    let rem = value;
    for (let i = 0; i < 10; i += 1) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const format = ((value << 10) | rem) ^ 0x5412;
    const bit = (i) => ((format >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i += 1) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i += 1) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i += 1) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i += 1) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  drawFormat(0);
  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i += 1) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const info = (version << 12) | rem;
    for (let i = 0; i < 18; i += 1) {
      const dark = ((info >>> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(a, b, dark);
      set(b, a, dark);
    }
  }
  let index = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert += 1) {
      for (let j = 0; j < 2; j += 1) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
        if (!fixed[y][x] && index < stream.length * 8) {
          grid[y][x] = ((stream[index >>> 3] >>> (7 - (index & 7))) & 1) === 1;
          index += 1;
        }
      }
    }
  }
  const MASKS = [
    (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0
  ];
  const masked = (mask) => {
    drawFormat(mask);
    return grid.map((row, y) => row.map((dark, x) => (fixed[y][x] ? dark : dark !== MASKS[mask](x, y))));
  };
  // Pick the mask with the fewest long runs, 2×2 blocks and dark/light imbalance (enough for any camera).
  const penalty = (matrix) => {
    let score = 0;
    let darkCount = 0;
    for (let y = 0; y < size; y += 1) {
      let rowRun = 1;
      let colRun = 1;
      for (let x = 0; x < size; x += 1) {
        if (matrix[y][x]) darkCount += 1;
        if (x > 0) {
          rowRun = matrix[y][x] === matrix[y][x - 1] ? rowRun + 1 : 1;
          if (rowRun === 5) score += 3; else if (rowRun > 5) score += 1;
          colRun = matrix[x][y] === matrix[x - 1][y] ? colRun + 1 : 1;
          if (colRun === 5) score += 3; else if (colRun > 5) score += 1;
        }
        if (x > 0 && y > 0 && matrix[y][x] === matrix[y][x - 1] && matrix[y][x] === matrix[y - 1][x] && matrix[y][x] === matrix[y - 1][x - 1]) score += 3;
      }
    }
    return score + Math.floor(Math.abs(darkCount * 20 - size * size * 10) / (size * size)) * 10;
  };
  let best = null;
  for (let mask = 0; mask < 8; mask += 1) {
    const matrix = masked(mask);
    const score = penalty(matrix);
    if (!best || score < best.score) best = { matrix, score, mask };
  }
  drawFormat(best.mask);
  return best.matrix;
};
// Drawn as soft rounded dots with clay corner eyes, on the white card so every camera reads it.
const qrSvg = (text) => {
  const matrix = qrMatrix(text);
  if (!matrix) return '';
  const size = matrix.length;
  const inEye = (x, y) => (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);
  const dots = matrix.flatMap((row, y) => row.map((dark, x) => (dark && !inEye(x, y) ? `<rect x="${x + 0.06}" y="${y + 0.06}" width="0.88" height="0.88" rx="0.32"/>` : ''))).join('');
  const eyes = [[0, 0], [size - 7, 0], [0, size - 7]].map(([x, y]) => `<rect class="qrEyeRing" x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="1.9"/><rect class="qrEye" x="${x + 2}" y="${y + 2}" width="3" height="3" rx="0.9"/>`).join('');
  return `<svg class="qrCode" viewBox="-2 -2 ${size + 4} ${size + 4}" role="img" aria-label="QR code for ${esc(text)}"><g class="qrDots">${dots}</g>${eyes}</svg>`;
};
const SHARE_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M5 12v7h14v-7"/></svg>';
// Everyone shares the plain /join link (a fresh, empty Exodia). Only Marcus can put a name in it.
const shareCard = () => {
  const link = inviteLink(view.isAdmin ? view.shareName || '' : '');
  const named = view.isAdmin && Boolean((view.shareName || '').trim());
  return `<section class="card">
    ${view.isAdmin ? `<div class="row"><label class="sr" for="shareName">Their name</label><input id="shareName" class="pill noLine" style="flex:1;width:auto;text-align:left;font-weight:400;font-size:15px" autocomplete="off" placeholder="Their name" value="${esc(view.shareName || '')}" data-share-name></div>` : ''}
    <div class="row"><span class="muted" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15px">${esc(link)}</span><button class="textBtn" data-action="copy-invite">${view.copiedInvite ? 'Copied' : 'Copy'}</button><button class="textBtn shareBtn" data-action="share-invite" aria-label="Share">${SHARE_ICON}Share</button></div>
    ${view.isAdmin ? `<p class="shareNote">${named ? 'Opens Exodia with their name already in, so you know who it is in the dashboard.' : 'Add their name so the link opens with it and you know who it is. Without it, anyone who opens it gets an empty Exodia with no name.'}</p>` : ''}
    <div class="qrRow">${qrSvg(link)}<p class="qrNote">Point your phone camera here to open Exodia</p></div>
  </section>`;
};

// Every command, oldest at the top: what people sent (theirs on the left under their name), and your own change
// requests on the right with their orange /admin, the moment you send them, with how each is going.
const adminChat = () => {
  const runs = (state.claudeRuns || []).map((run) => ({ at: run.at, run }));
  const rows = (view.adminRows || []).map((row) => ({ at: row.at, row }));
  const items = [...rows, ...runs].sort((first, second) => first.at - second.at);
  if (!items.length) return view.adminRows ? '<p class="empty">No commands yet.</p>' : '<p class="empty">Loading every command…</p>';
  return items.map((item, index) => {
    const stamp = chatStamp(item.at, items[index - 1]?.at);
    if (item.row) return chatEntry({ ...item.row, stamp, theirs: !item.row.mine });
    return `<div class="chatItem">${stamp ? `<p class="chatTime">${stamp}</p>` : ''}${saidBubble(item.run, 'run', `<span class="slashCmd">/admin</span> ${saidHtml(item.run.said)}`)}<div class="bubbleOut"><p>${runStatus(item.run)}${item.run.url ? ` · <a href="${esc(item.run.url)}" target="_blank" rel="noopener">Watch Exodia</a>` : ''}</p></div></div>`;
  }).join('');
};
// Admin overview (always open) and the dashboard behind "Show dashboard": who uses Exodia, how much, what they tap
// and where it goes wrong. Your own profile is left out of the numbers.
const shortDay = (at) => (at ? new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '');
const ago = (at) => {
  if (!at) return 'never';
  const days = Math.floor((Date.now() - at) / 86400000);
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : days < 30 ? `${days} days ago` : shortDay(at);
};
// "Today 14:32", "Yesterday 09:10", "3 Nov 18:20": when someone last used Exodia, to the minute.
const stamp = (at) => {
  if (!at) return 'never';
  const when = new Date(at);
  const time = when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const days = Math.round((new Date(todayIso()) - new Date(when.toISOString().slice(0, 10))) / 86400000);
  return `${days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : shortDay(at)} ${time}`;
};
// Real people: not you, and they did something (have a name, logged a day, or came back after the first open).
const DASH_FILTERS = [['real', 'Real people'], ['all', 'Everyone'], ['me', 'You']];
const isReal = (person) => !person.mine && Boolean(person.name || person.days > 0 || person.opens > 1 || person.sent > 0);
const ACTION_NAMES = { 'open-composer': 'Open the box', 'send': 'Send', 'mic': 'Mic', 'pick-trend': 'Pick a lift in Trends', 'range': 'Chart range', 'toggle-day': 'Open a day', 'edit-day': 'Edit a day', 'menu': 'Menu', 'slash-admin': 'Pick a / command', 'jump-session': 'Jump to a day' };
const actionName = (action) => ACTION_NAMES[action] || String(action || '').replace(/-/g, ' ').replace(/^./, (first) => first.toUpperCase());
const renderAdminStats = () => {
  const data = view.adminStats;
  if (!data) return view.adminLoading ? '<p class="empty">Loading the overview…</p>' : '';
  if (data.error) return `<p class="feedbackMeta"><span class="runFailed">Overview could not load: ${esc(data.error)}</span></p>`;
  const week = Date.now() - 7 * 86400000;
  const people = data.people.filter(isReal);
  const lastSeen = (person) => Math.max(person.lastOpen, person.lastSent, person.last ? new Date(`${person.last}T12:00`).getTime() : 0, person.joined);
  const active = people.filter((person) => person.lastOpen > week || person.lastSent > week || person.changedWeek > 0);
  const logging = people.filter((person) => person.days > 0);
  const sum = (key) => people.reduce((total, person) => total + (person[key] || 0), 0);
  const [sent, missed] = [sum('sent'), sum('missed')];
  const tile = (value, label, sub) => `<div class="tile"><p class="tileValue num">${value}</p><p class="tileLabel">${label}</p><p class="tileSub">${sub}</p></div>`;
  const overview = `<div class="tiles adminTiles">
      ${tile(people.length, 'Real people', `${data.people.filter((person) => !person.mine).length - people.length} empty, never used`)}
      ${tile(active.length, 'Active', 'Last 7 days')}
      ${tile(logging.length, 'Logging', `${people.length - logging.length} never logged`)}
      ${tile(sum('opensWeek'), 'Opens', 'Last 7 days')}
      ${tile(sum('changedWeek'), 'Days logged', 'Last 7 days')}
      ${tile(sent ? `${Math.round(((sent - missed) / sent) * 100)}%` : '–', 'AI understood', `${missed} of ${sent} missed`)}
    </div>`;
  if (!view.adminDashOpen) return `${overview}<button class="liftExpand" data-action="admin-dash" aria-expanded="false">Show dashboard${ICONS.chev}</button>`;
  const filter = view.dashFilter || 'real';
  const shown = data.people.filter((person) => (filter === 'me' ? person.mine : filter === 'real' ? isReal(person) : true));
  const sorted = [...shown].sort((first, second) => lastSeen(second) - lastSeen(first));
  const you = data.people.find((person) => person.mine);
  const list = (rows, label) => rows.length ? rows.map((row) => `<p class="dashRow"><span>${esc(label(row))}</span><span class="muted num">${row.n} · ${row.people} ${row.people === 1 ? 'person' : 'people'}</span></p>`).join('') : '<p class="empty">Nothing yet.</p>';
  return `${overview}<button class="liftExpand" data-action="admin-dash" aria-expanded="true">Hide dashboard${ICONS.chev}</button>
    <p class="section">People · last used first</p>
    <div class="segment full dashFilter" role="group" aria-label="Show">${DASH_FILTERS.map(([value, label]) => `<button class="segmentOption" data-action="dash-filter" data-filter="${value}" aria-pressed="${filter === value}">${label}</button>`).join('')}</div>
    ${you ? `<p class="note">You last used it ${stamp(lastSeen(you))}. Your row says You; it never counts in the numbers above.</p>` : ''}
    <div class="card dashCard">${sorted.map((person) => `<div class="dashPerson">
      <p class="dashRow"><b>${person.mine ? 'You' : esc(person.name || `No name · ${person.id}`)}</b><span class="muted num">${stamp(lastSeen(person))}</span></p>
      <p class="dashSub num">${person.days ? `${person.days} days logged${person.last ? `, last ${shortDay(new Date(`${person.last}T12:00`).getTime())}` : ''}` : 'Never logged'} · opened ${person.opensWeek} this week, ${person.opens} in all${person.sent ? ` · ${person.sent} ${person.sent === 1 ? 'note' : 'notes'}${person.missed ? `, ${person.missed} not understood` : ''}` : ''}${person.joined ? ` · joined ${shortDay(person.joined)}` : ''}</p>
    </div>`).join('')}</div>
    <p class="section">Errors · 30 days</p>
    <div class="card dashCard">${(data.errors || []).length ? data.errors.map((row) => `<p class="dashRow"><span>${esc(row.detail)}</span><span class="muted num">${row.n}× · ${row.people} ${row.people === 1 ? 'person' : 'people'} · ${stamp(row.last)}</span></p>`).join('') : '<p class="empty">No errors.</p>'}</div>
    <p class="section">Most tapped · 30 days</p>
    <div class="card dashCard">${list(data.taps, (row) => actionName(row.detail))}</div>
    <p class="section">Pages · 30 days</p>
    <div class="card dashCard">${list(data.views, (row) => (row.detail || 'home').replace(/^./, (first) => first.toUpperCase()))}</div>
    <p class="section">Done cards</p>
    <div class="card dashCard">${(data.done || []).length ? data.done.map((row) => `<div class="dashPerson"><p class="dashRow"><b>${esc(row.who)}</b><span class="muted num">${row.seen ? `Seen ${stamp(row.seen)}` : 'Not seen yet'}</span></p><p class="dashSub">“${esc(row.asked)}”</p><p class="dashSub">${esc(row.done)} · sent ${stamp(row.at)}</p></div>`).join('') : '<p class="empty">None yet. Fix it on a friend\'s message sends one when it\'s done.</p>'}</div>
    <p class="section">Where people got stuck</p>
    <div class="card dashCard">${data.stuck.length ? data.stuck.map((row) => (view.stuckOpen === row.at ? `<button class="dashRow dashOpen" data-action="stuck-open" data-at="${row.at}" aria-expanded="true"><span>${esc(row.detail)}</span><span class="muted">${esc(row.who)} · ${ago(row.at)}</span></button>${failRow({ at: row.at, said: row.said, did: row.detail }, row.who)}` : `<button class="dashRow dashOpen" data-action="stuck-open" data-at="${row.at}" aria-expanded="false"><span>${esc(row.detail)}</span><span class="muted">${esc(row.who)} · ${ago(row.at)}</span></button>`)).join('') : '<p class="empty">Nothing yet. Notes the AI didn\'t understand are also in Every command below.</p>'}</div>
    <p class="note">Opens, taps, pages and too-many-requests errors are counted from 6 November 2026. Real people leaves out you and links that were opened once and never used.</p>`;
};
// Health (Marcus, 1 Dec): the live version and the checks it passed before it shipped (public/health.json, written at
// ship time), and how the last day's notes went: logged, or didn't go through.
const adminHealth = () => {
  if (view.health === undefined) { view.health = null; fetch('/health.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((data) => { view.health = data || false; render(); }).catch(() => { view.health = false; }); }
  const day = (view.adminRows || []).filter((row) => Date.now() - row.at < 86400000 && row.who !== 'Builder');
  const failed = day.filter((row) => /^(Not logged|Didn't understand)/.test([].concat(row.did)[0] || '')).length;
  const checks = view.health?.checks || [];
  const ok = checks.length && checks.every((check) => check.ok);
  return `<section class="card helpList adminHealth">
    <div class="row"><span class="helpSaid">${view.health ? `v${esc(view.health.version)} checked ${esc(dayLabel(view.health.at.slice(0, 10)))}` : 'Checks'}</span><span class="${ok ? 'healthOk' : 'runFailed'}">${view.health === null ? 'Loading…' : !checks.length ? 'No check record' : ok ? `All ${checks.length} checks passed` : `${checks.filter((check) => !check.ok).length} failed`}</span></div>
    ${checks.map((check) => `<div class="row"><span class="muted">${esc(check.name)}</span><span class="${check.ok ? 'healthOk' : 'runFailed'}">${check.ok ? ICONS.check : '✕'}</span></div>`).join('')}
    <div class="row"><span class="helpSaid">Notes, last 24 h</span><span class="${failed ? 'runFailed' : 'healthOk'}">${day.length - failed} logged${failed ? ` · ${failed} didn't go through` : ''}</span></div>
  </section>`;
};
// The big release (Marcus, 28 Dec: "the mind and the wrapped and everything for everyone"): Mind, notes, the map and Wrapped open for everyone in
// one go, and close again the same way; nobody's notes are deleted by that. Opening asks once more on the same button, so a slip opens nothing.
// The names come from the server (RELEASE in src/worker.js); without `wrap` in its list it doesn't know the switch yet.
const releaseRow = () => {
  const parts = ['brain', 'notes', 'earth', 'wrap'].map((name) => view.beta.find((feature) => feature.name === name));
  if (parts.some((part) => !part)) return '';
  const open = parts.every((part) => part.launched);
  return `<div class="betaRow"><span class="betaText"><b>The big release</b><small>${open ? 'Everyone has Mind, notes, the map and Wrapped' : view.beta.find((feature) => feature.name === 'logindoor')?.launched ? 'Mind, notes, the map and Wrapped, all at once' : 'Mind, notes, the map and Wrapped, all at once. Notes stay on the device they were written on'}</small></span><button class="fxBtn${open ? ' quiet' : ' clay'}" data-action="feature-launch" data-name="release" data-launch="${open ? '0' : '1'}">${open ? 'Pull back' : view.releaseSure ? 'Tap again to open' : 'Launch for everyone'}</button></div>`;
};
const renderAdmin = () => {
  // Your change requests show straight away; only the server lists below wait for loading.
  if (!view.adminRows && !view.adminLoading) {
    view.adminLoading = true;
    loadAdmin().finally(() => {
      view.adminLoading = false;
    });
  }
  // Two tabs so nothing needs a long scroll: Chat (your requests and how each build goes, newest just above the box)
  // and Dashboard (who uses Exodia, invites, feedback). The box below always builds; sending switches to Chat.
  const tab = view.adminTab || 'chat';
  const tabs = `<div class="segment full adminTabs" role="tablist" aria-label="Admin">${[['chat', 'Chat'], ['dash', 'Dashboard']].map(([value, label]) => `<button class="segmentOption" role="tab" data-action="admin-tab" data-tab="${value}" aria-selected="${tab === value}" aria-pressed="${tab === value}">${label}</button>`).join('')}</div>`;
  return `<main class="page adminPage">
    <p class="eyebrow">Only visible to you</p>
    <div class="titleRow"><h1 class="title">Admin</h1>${(() => { const waiting = leftItems().length + newFeedback().length; return `<span class="adminBtns"><button class="adminLeftBtn" data-action="toggle-left" data-panel="waiting" aria-expanded="${view.leftOpen === 'waiting'}"><span class="leftDot${waiting ? '' : ' calm'}" aria-hidden="true"></span><span>${waiting ? `${waiting} waiting` : 'Nothing waiting'}</span></button><button class="adminLeftBtn" data-action="toggle-left" data-panel="dev" aria-expanded="${view.leftOpen === 'dev'}"><span>Dev</span></button></span>`; })()}</div>
    ${tabs}
    ${tab === 'chat' ? `
    ${buildingNow() || (state.claudeRuns || [])[0]?.status === 'sending' ? `<p class="adminWorking" role="status">${exoSpin}<span class="ghostText thinkLine">Exodia is on it…</span></p>` : ''}
    ${(state.claudeRuns || []).length || (view.adminRows || []).length ? '' : `<p class="feedbackLead">Say or type a change in the box below. It shows here at once, with how it's going.</p>`}
    ${(view.adminBuilders || []).length > 1 ? `<div class="builderRow"><span class="builderLabel">Built with</span><div class="segment full builderSwitch" role="group" aria-label="Claude account that builds">${view.adminBuilders.map((builder) => `<button class="segmentOption" data-action="pick-builder" data-slot="${builder.slot}" aria-pressed="${view.adminBuilder === builder.slot}"${builder.ready ? '' : ' disabled'}>Account ${builder.slot}${builder.ready ? '' : ' · not set up'}</button>`).join('')}</div></div><p class="feedbackMeta">If that account can't start, the other one is tried.</p>` : ''}
    ${view.adminError ? `<p class="feedbackMeta"><span class="runFailed">${esc(view.adminError)}</span> <button class="textBtn" data-action="admin-reload">Try again</button></p>` : ''}
    <div class="chat">${adminChat()}</div>` : `
    <p class="section">Health</p>
    ${adminHealth()}
    ${(view.beta || []).length ? `<p class="section">Beta</p><div class="betaList">${releaseRow()}${view.beta.map((feature) => `<div class="betaRow"><span class="betaText"><b>${esc(feature.title)}</b><small>${feature.launched ? 'Everyone has it' : 'Only you (and test profiles) see it'}</small></span><button class="fxBtn${feature.launched ? ' quiet' : ' clay'}" data-action="feature-launch" data-name="${esc(feature.name)}" data-launch="${feature.launched ? '0' : '1'}">${feature.launched ? 'Pull back' : 'Launch for everyone'}</button></div>`).join('')}</div>` : ''}
    <p class="section">Overview</p>
    ${renderAdminStats()}
    <p class="section">Invite someone</p>
    ${shareCard()}
    <p class="section">Feedback</p>
    ${(view.adminFeedback || []).map((item) => `<div class="feedbackRow">
      <p class="feedbackHead"><span class="${item.kind === 'bug' ? 'prPill' : 'prPill est'}">${item.kind === 'bug' ? 'Bug' : 'Idea'}</span><b>${esc(item.title)}</b></p>
      <p class="feedbackDetails">${esc(item.details)}</p>
      <p class="feedbackMeta">${esc(item.who)} · ${new Date(item.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</p>
      <div class="feedbackStatus">${FEEDBACK_STATUS.map(([value, label]) => `<button class="chip" data-action="feedback-status" data-id="${item.id}" data-status="${value}" aria-pressed="${item.status === value}"><span class="chipFace">${label}</span></button>`).join('')}<button class="chip" data-action="feedback-claude" data-id="${item.id}"><span class="chipFace">Build it</span></button></div>
    </div>`).join('') || '<p class="empty">No feedback yet.</p>'}
    `}
  </main>`;
};

const aiInstructions = () => `You are helping me log my gym training in my Exodia app.

First, in one or two friendly sentences, tell me what you are going to do and what I need to give you. Then:

STEP 1. Get my training. It is the workouts I want logged, with dates if I know them (what I did, weights, sets, reps). It can be in any format: a message, a photo of a notebook, a spreadsheet, old notes. If my message below does not contain my training yet, do NOT stop: ask me "What training should I add? Paste it or describe it, any format works, and add the dates if you know them." Then wait for my answer.

STEP 2. Send it to Exodia.
- If you can send web requests: POST ${location.origin}/api/add with the header "x-exodia-key: ${syncState.profile}" and the JSON body {"text": "<my training in plain words, with dates>"}. Exodia reads any format and puts each workout on the right day. Tell me what it answers.
- If you cannot send web requests: rewrite my training as plain lines with a date on each, one workout per line, like these two:
2026-10-31: Bench Press 120x5, 120x5, 120x4
2026-11-02: Squat 160x5x3, Deadlift 200x3
Then tell me: "Copy these lines, open Exodia, paste them in the box at the bottom and send." Exodia adds them.

Keep the key above private; it gives full access to my log.

My training:
`;

const loadChanges = () => {
  if (view.changes || view.changesLoading) return;
  view.changesLoading = true;
  fetch('/changes.json').then((response) => response.json()).then((all) => {
    view.changes = all;
    if (view.changeLog && !document.activeElement?.matches('.page input')) render(); /* on the computer the box always has the cursor: the card waited until you clicked somewhere else */
    else if (view.route === 'you' || view.changeLog) renderSoon();
  }).catch(() => {
    view.changes = {};
  }).finally(() => {
    view.changesLoading = false;
  });
};

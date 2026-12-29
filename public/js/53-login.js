// Logging in: one tap with Google, or your email and a 6-digit code (Marcus, 28 Dec: "as easy as possible", "super clean"). No passwords.
// Feature `login`. Someone new meets it first, then goes on to their name and body. Who has an account from before needn't do anything
// (Marcus, 29 Dec): they may add theirs in Settings, and until then their name opens their log on a new phone, as it did.
// The server side is `login` in src/worker.js. Held by tools/login-check.cjs.
const LOGIN_KEY = 'exodia.login', LOGIN_READY = 'exodia.loginReady';
try { view.loginReady = JSON.parse(localStorage.getItem(LOGIN_READY) || 'null'); } catch { view.loginReady = null; }
/* What is under way survives the trip to Google's page and a closed app: { ticket, kind, email, link, fresh, at }. */
const loginNow = () => {
  if (view.login !== undefined) return view.login;
  try { view.login = JSON.parse(localStorage.getItem(LOGIN_KEY) || 'null'); } catch { view.login = null; }
  if (view.login && Date.now() - view.login.at > 20 * 3600000) view.login = null;
  return view.login;
};
const loginKeep = (next) => {
  view.login = next && { ...next, at: next.at || Date.now() };
  try { if (view.login) localStorage.setItem(LOGIN_KEY, JSON.stringify(view.login)); else localStorage.removeItem(LOGIN_KEY); } catch { /* private mode: kept until the app closes */ }
};
const loginPost = (body, ms = 20000) => timedFetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify(body) }, ms)
  .then(async (response) => ({ ok: response.ok, ...(await response.json().catch(() => ({ error: 'Exodia didn\'t answer. Try again.' }))) }))
  .catch(() => ({ ok: false, error: 'No connection. Try again.' }));
/* The code is asked for: sent by email, or shown by Google's page when it opened outside the app. */
const loginCodeOn = () => { const now = loginNow(); return Boolean(now?.ticket) && now.kind !== 'done'; };
const loginDoorOn = () => document.documentElement.hasAttribute('data-login') || ((view.launched || []).includes('login') && Boolean(view.loginReady?.email));
/* The first screen asks for a login until it is proved; someone new then goes on to the page with their name. */
const loginFirst = () => loginDoorOn() && !view.sandbox && !loginNow()?.fresh;

const LOGIN_WHY = 'Opens your log on any new phone or computer.';
const GOOGLE_BUTTON = (link) => `<button class="loginGoogle" type="button" data-action="login-google" ${view.loginBusy ? 'disabled' : ''}><img src="/google.svg" alt="" width="20" height="20"><span>${link ? 'Add Google' : 'Continue with Google'}</span></button>`;
/* The email, and in the same place the code: one field, one button, so nothing on the page moves between the two. */
const loginField = (link) => {
  const now = loginNow(), busy = view.loginBusy ? 'disabled' : '', code = loginCodeOn(), opening = view.onboard?.busy ? 'Opening your log…' : '';
  return `<form class="loginForm" data-login-form="${link ? 'link' : 'in'}" novalidate>
      <div class="loginLine"><label class="sr" for="login${code ? 'Code' : 'Email'}">${code ? 'The 6-digit code' : 'Your email'}</label>${code
    ? `<input id="loginCode" class="onboardField loginCode num" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="6-digit code" value="${esc(view.loginCode || '')}" ${busy}>`
    : `<input id="loginEmail" class="onboardField" type="email" name="email" inputmode="email" autocomplete="email" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="Email" value="${esc(view.loginEmail || '')}" ${busy}>`}<button class="textBtn clay loginGo" type="submit" ${busy}>${code ? 'Done' : 'Send code'}</button></div>
      <p class="loginSaid${view.loginSaid && !opening ? ' wrong' : ''}" role="status">${opening ? opening : view.loginSaid ? esc(view.loginSaid) : code ? now.kind === 'google' ? 'Type the code from Google\'s page' : `Sent to ${esc(now.email)}` : link ? LOGIN_WHY : ''}${code && !opening ? '<button class="textBtn" type="button" data-action="login-back">Start again</button>' : ''}</p>
    </form>`;
};
const renderLogin = () => {
  const code = loginCodeOn(), email = view.loginReady?.email !== false || code;
  return `<main class="page onboard loginPage">
    <span class="logo onboardLogo" aria-hidden="true"></span>${invitedLine()}
    <h1 class="title">Welcome to Exodia</h1>
    <p class="onboardLead">Your training log. Say or type a workout, Exodia does the rest.</p>
    ${GOOGLE_BUTTON(false)}
    ${email ? `<p class="loginOr">or with your email</p>${loginField(false)}` : `<p class="loginSaid${view.loginSaid ? ' wrong' : ''}" role="status">${esc(view.loginSaid || '')}</p>`}
  </main>`;
};
/* Settings: what opens your log on a new phone. Both rows are there from the first frame, so nothing moves when the answer comes. */
const loginRows = () => {
  if (!featureOn('login') || !view.loginReady?.google || state.demo || view.sandbox) return '';
  if (!view.loginsAsked) { view.loginsAsked = true; setTimeout(() => loginPost({ action: 'mine' }).then((data) => { if (data.logins) { view.logins = data.logins; render(); } else view.loginsAsked = Boolean(data.error); }), 0); }
  const google = view.logins?.find((one) => one.kind === 'google'), email = view.logins?.find((one) => one.kind === 'email'), code = loginCodeOn();
  const has = (one) => `<div class="row"><span class="loginName">${one.kind === 'google' ? 'Google' : 'Email'}</span><span class="muted loginWho">${esc(one.email)}</span></div>`;
  const ready = view.loginReady || {};
  return `<p class="section">Log in</p>
    <section class="card loginCard">
      ${google ? has(google) : ready.google ? `<div class="row">${GOOGLE_BUTTON(true)}</div>` : ''}
      ${email && !code ? has(email) : ready.email || code ? `<div class="row loginRow">${loginField(true)}</div>` : ''}
      ${view.isAdmin && ready.google && !ready.email ? '<div class="row"><button class="textBtn clay" data-action="login-mail">Connect the Gmail that sends the codes</button></div>' : ''}
    </section>
    ${(email && !code) || !(ready.email || code) ? `<p class="note loginWhy">${LOGIN_WHY}</p>` : ''}`;
};

const loginSay = (words) => { view.loginBusy = false; view.loginSaid = words || ''; render(); };
const loginFocus = (id) => document.getElementById(id)?.focus({ preventScroll: true });
/* Asks the server what the ticket opens. code: what you typed; nothing when you come back from Google. */
const loginFinish = async (code = '') => {
  const now = loginNow();
  if (!now?.ticket || view.loginBusy) return;
  view.loginBusy = true;
  if (code) { view.loginSaid = ''; render(); }
  const data = await loginPost({ action: 'finish', ticket: now.ticket, ...(code ? { code } : {}), ...(now.link ? { link: true } : {}) });
  if (loginNow()?.ticket !== now.ticket) { view.loginBusy = false; return; } /* started again meanwhile */
  if (data.waiting) { if (!standalone) loginKeep(null); return loginSay(''); } /* cancelled at Google; only the app on a Home Screen may get a code there */
  if (!data.ok) {
    view.loginCode = '';
    if (data.over) loginKeep(null);
    loginSay(data.error);
    return loginFocus(data.over ? 'loginEmail' : 'loginCode');
  }
  view.loginBusy = false; view.loginCode = ''; view.loginSaid = '';
  if (data.logins) {
    view.logins = data.logins; loginKeep(null);
    if (!now.quiet) view.toast = { kind: 'rep', title: 'Added', text: 'Your log now opens on any new phone or computer.' };
    return render();
  }
  if (data.key) {
    view.onboard ??= keptOnboard();
    loginKeep({ ...now, proved: true });
    view.loginBusy = true;
    await welcomeBack(data.key, '');
    if (syncState.profile !== data.key) return loginSay('Couldn\'t open your log. Check your internet and tap Done.');
    view.loginBusy = false;
    loginKeep(null);
    return render();
  }
  /* Someone new: their name and body next. The login is tied to the log when they tap Done (loginTie). */
  loginKeep({ ...now, kind: 'done', fresh: true, email: data.email });
  view.onboard ??= keptOnboard();
  const o = view.onboard;
  if (!o.first && !o.last) Object.assign(o, { first: data.first || '', last: data.last || '', name: `${data.first || ''} ${data.last || ''}`.trim(), nameChecked: false });
  keepOnboard();
  window.scrollTo(0, 0);
  render();
};
/* Tied once they are in; tried again at every opening until it stands, so a lost connection loses nothing. */
const loginTie = () => {
  const now = loginNow();
  if (!now?.fresh || !state.started || view.sandbox || state.demo) return;
  loginKeep({ ...now, link: true, quiet: true });
  loginFinish();
};
/* Their name is one of a log from before, without a login: the page of a private link asks whose it is, since new people may share a
   name. Opened, the login they came with is not tied to it: they add one in Settings if they like. */
const loginByName = async (key, name) => {
  const said = await fetch('/api/sync', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': key }, body: JSON.stringify({ peek: true }) }).then((response) => (response.ok ? response.json() : null)).catch(() => null);
  view.linkOffer = { byName: true, key, name: said?.name || name, days: said?.days || 0 };
  window.scrollTo(0, 0);
  render();
};
const loginByNamePick = async (open) => {
  const { key, name } = view.linkOffer;
  view.linkOffer = null;
  view.onboard ??= keptOnboard();
  if (!open) { view.onboard.nameChecked = true; render(); document.querySelector('[data-action="onboard-start"]')?.click(); return; }
  await welcomeBack(key, name);
  if (syncState.profile === key) { loginKeep(null); dropOnboard(); }
};
const loginStart = async (kind, link) => {
  if (view.loginBusy) return;
  const email = String(view.loginEmail || '').trim();
  if (kind === 'email' && !/^\S+@\S+\.\S{2,}$/.test(email)) { loginSay(email ? 'That email looks incomplete.' : 'Type your email first.'); return loginFocus('loginEmail'); }
  view.loginBusy = true; view.loginSaid = '';
  render();
  const data = await loginPost({ action: kind, link, ...(kind === 'email' ? { email } : {}) });
  if (!data.ok || !data.ticket) return loginSay(data.error || 'Try again.');
  view.loginCode = '';
  loginKeep({ ticket: data.ticket, kind, email, link });
  if (kind === 'google') { location.href = data.url; setTimeout(() => loginSay(''), 1500); return; } /* still here after that: Google opened in a sheet over the app */
  loginSay('');
  loginFocus('loginCode');
};
/* "Is this you?" (Marcus, 29 Dec: "so no one can steal your account", without annoying steps; feature `nameask`): a name on a new device
   opens nothing by itself, the devices that are in that log ask, and Yes there opens it here. Both show the same number.
   The new device: the page of a private link, with the question in the place of "It's mine, open it". */
const ASK_KEY = 'exodia.nameAsk';
const askKeep = (ask) => { try { if (ask) localStorage.setItem(ASK_KEY, JSON.stringify(ask)); else localStorage.removeItem(ASK_KEY); } catch { /* private mode: it waits until the app closes */ } };
const askChoice = () => {
  const { ticket, number, said, busy } = view.linkOffer;
  return ticket ? `<div class="onboardChoice askWait" role="status"><b>Tap Yes on your other device</b><span>Open Exodia there. It shows <b class="num">${number}</b> too.</span></div>`
    : `<button class="onboardChoice" data-action="link-open" ${busy ? 'disabled' : ''}><b>${said ? 'Ask again' : 'It’s mine, open it'}</b><span>${said || 'Your other phone or computer asks if it’s you'}</span></button>`;
};
const askOffer = (name) => { view.linkOffer = { ask: true, byName: true, name, days: 0 }; window.scrollTo(0, 0); render(); };
const askPick = async (open) => {
  const offer = view.linkOffer;
  if (!open) { if (offer.ticket) loginPost({ action: 'unask', ticket: offer.ticket }); askKeep(null); return loginByNamePick(false); }
  if (offer.busy) return;
  offer.busy = true; render();
  const data = await nameOwner(offer.name, 0, true);
  if (view.linkOffer !== offer) { if (data.ticket) loginPost({ action: 'unask', ticket: data.ticket }); return; } /* started their own meanwhile */
  Object.assign(offer, { busy: false }, data.ticket ? { ticket: data.ticket, number: data.number, at: Date.now(), said: '' } : { said: data.shut ? 'Not possible today. Use your own link.' : 'No connection. Try again.' });
  if (data.ticket) askKeep({ ticket: data.ticket, number: data.number, name: offer.name, at: offer.at });
  render();
};
let askLooking = false;
const askLook = async () => {
  const offer = view.linkOffer;
  if (!offer?.ask || !offer.ticket || askLooking || document.hidden) return;
  askLooking = true;
  const data = await loginPost({ action: 'asked', ticket: offer.ticket }, 10000);
  askLooking = false;
  if (view.linkOffer !== offer) return;
  if (data.key) {
    view.linkOffer = null;
    view.onboard ??= keptOnboard();
    await welcomeBack(data.key, offer.name);
    if (syncState.profile === data.key) { askKeep(null); loginKeep(null); dropOnboard(); }
    else { view.linkOffer = offer; render(); } /* the connection went: the next look opens it */
    return;
  }
  if (data.no || data.over) { askKeep(null); offer.ticket = ''; offer.said = data.no ? 'Someone tapped No there' : 'Nobody answered'; render(); }
};
setInterval(askLook, 3000);
try {
  const kept = JSON.parse(localStorage.getItem(ASK_KEY) || 'null');
  if (kept && !state.started && Date.now() - kept.at < 3600000) view.linkOffer ??= { ask: true, byName: true, days: 0, ...kept };
} catch { /* asked again then */ }
/* The device that is in: the question comes over the page with a sync, when no finger is busy, and stays until it is answered. */
const askDone = new Set();
let askNow = null;
const askCame = (ask) => { askNow = ask && !askDone.has(ask.id) ? ask : null; };
const askShow = () => {
  if (view.toast?.askId ? view.toast.askId === askNow?.id : !askNow) return;
  if (document.hidden || asFriend || Date.now() - momentTouch < 1400 || (view.toast && !view.toast.askId)) return;
  view.toast = askNow ? { kind: 'ask', askId: askNow.id, pinned: true, title: 'Is this you?', text: `${/^[AEIOU]/i.test(askNow.device) ? 'An' : 'A'} ${askNow.device} wants to open your log. It shows ${askNow.number}.`, no: { label: 'No', action: 'login-no' }, act: { label: 'Yes', action: 'login-yes' } } : null;
  clearTimeout(view.toastTimer);
  render();
};
setInterval(askShow, 500);
/* Put away without an answer: it stays closed on the other side, and comes back here at the next opening. */
const askLeave = () => { if (view.toast?.askId) { askDone.add(view.toast.askId); askNow = null; } };
const askAnswer = async (yes) => {
  const { askId } = view.toast || {};
  if (!askId) return;
  askLeave();
  view.toast = null;
  render();
  const data = await loginPost({ action: 'answer', id: askId, yes });
  if (data.ok) return;
  askDone.delete(askId); /* the next sync asks once more */
  view.toast = { kind: 'rep', title: 'No connection', text: 'Nothing was opened. Exodia asks again.' };
  clearTimeout(view.toastTimer); view.toastTimer = setTimeout(clearToast, 6000);
  render();
};
const loginAction = (action) => {
  if (action === 'login-yes' || action === 'login-no') return askAnswer(action === 'login-yes');
  const link = !onboarding();
  if (action === 'login-google') return loginStart('google', link);
  if (action === 'login-back') { loginKeep(null); view.loginCode = ''; if (view.onboard) Object.assign(view.onboard, { status: '', other: false }); loginSay(''); return loginFocus('loginEmail'); }
  if (action === 'login-mail') return loginPost({ action: 'mail' }).then((data) => { if (data.url) location.href = data.url; else loginSay(data.error); });
};
document.addEventListener('submit', (event) => {
  const form = event.target.closest?.('[data-login-form]');
  if (!form) return;
  event.preventDefault();
  /* What the browser filled in counts, also when it told no one. */
  const code = form.querySelector('#loginCode'), email = form.querySelector('#loginEmail');
  if (email) view.loginEmail = email.value;
  if (loginNow()?.proved) return loginFinish();
  if (!code) return loginStart('email', form.dataset.loginForm === 'link');
  const digits = code.value.replace(/\D/g, '');
  if (digits.length !== 6) { loginSay('The code has 6 digits.'); return loginFocus('loginCode'); }
  loginFinish(digits);
});
document.addEventListener('input', (event) => {
  if (event.target.id === 'loginEmail') view.loginEmail = event.target.value;
  if (event.target.id !== 'loginCode') return;
  view.loginCode = event.target.value;
  const digits = event.target.value.replace(/\D/g, '');
  if (digits.length === 6) loginFinish(digits); /* the sixth digit is the tap on Done */
});
/* Back from Google, in this window or over it. */
const loginLook = () => { const now = loginNow(); if (now?.fresh) loginTie(); else if (now?.kind === 'google') loginFinish(); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) loginLook(); });
window.addEventListener('pageshow', (event) => { if (event.persisted) { view.loginBusy = false; loginLook(); } });

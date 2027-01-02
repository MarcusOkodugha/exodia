'use strict';
// A level-up or a PR, shown until you tap Done: your anatomy opens, the muscle builds up, and beside it the lift, the set, the level and the next one.

// Marcus, 27 Dec: he hit incline bench 100 × 11, moved to Advanced and missed the animation. "You can't miss it. I need to click that
// button. You're going to show it to me until it's done", with "what lift did it, with how much, what I got to, and what it takes to the
// next level". Nothing counts as seen before Done: closing the app, going to another page or a sync leaves it waiting. The parts are the
// opened figure, its level-up (body3d.js), the panel of Pick muscles and the words of the (i) under a muscle. Held by tools/moment-check.cjs.
// Marcus, 1 Jan: "show the bar going to the next level ... that one took me to advanced, which was enough to take the whole shoulder ... We just
// want to see that sliding and then, again, show our muscle transition thing", "when their eyes are actually looking": the lift's own bar
// slides from where it stood over the line (momentWas, momentSlide), then the muscle's, while the muscle builds. Away before Done: it plays again.
// Marcus, 2 Jan: "it's a phone, so you have to make the anatomy bigger ... the bars ... have to go down away. You can scroll them up again though.
// Ideally zoom into a height where you see the shoulders clearly, and then when animation is done, make the anatomy pretty much full size and only
// have a bit of the bottom text": on the phone the bars go down behind the button (momentFold), the body comes close to each muscle that goes up
// (focus in body3d.js) and then stands whole over two lines (momentPeek). The line over them, or a finger on the words, drags all of it up again.
const PR_WAIT = 'exodia.prWait';
const prWaiting = () => { try { return JSON.parse(kept(PR_WAIT) || '[]'); } catch { return []; } };
/* a PR is known when it's logged, and kept on this phone until you've seen it; a better one of the same lift takes its place */
const prWaits = (name, date, set) => { keep(PR_WAIT, JSON.stringify([...prWaiting().filter((one) => one.name !== name), { name, date, kg: set.kg, reps: set.reps, kind: set.kind }].slice(-10))); momentSoon(); };
const prStands = (pr) => (sessionFor(pr.date)?.exercises || []).some((exercise) => exercise.name === pr.name && validSets(exercise).some((set) => Number(set.kg) === pr.kg && Number(set.reps) === pr.reps));
const liftByKey = (key) => remember(`momentLift|${key}|${state.body.kg}|${state.body.sex}|${state.body.age}`, () => ratedLifts().filter((lift) => lift.key === key || SAME_PLACE[key]?.includes(lift.key)).map((lift) => ({ lift, result: liftStrength(lift, state.body) })).sort((one, two) => two.result.everScore - one.result.everScore)[0]);
const liftOfName = (name) => {
  const plain = liftName(name);
  return [...WEB_LIFTS, ...MUSCLE_ONLY_LIFTS(), ...OTHER_LIFTS].find((one) => (one.names || []).map(liftName).includes(plain) || one.match?.test(plain));
};
// What waits, newest first, one for each lift: the muscles it took up a level stand with it. A muscle's lift is the one done last.
const moments = () => {
  if (asFriend || state.demo || view.sandbox || !featureOn('body3d') || !state.body?.kg || !state.body?.sex) return [];
  const ups = levelUps(), prs = prWaiting();
  if (!ups.length && !prs.length) return [];
  const byLift = new Map();
  const at = (key) => { if (!byLift.has(key)) byLift.set(key, { id: key, part: liftByKey(key), ups: [], muscles: [] }); return byLift.get(key); };
  for (const up of ups.filter((one) => !one.muscle)) { const one = at(up.key); one.ups.push(up); one.from = up.from; }
  for (const up of ups.filter((one) => one.muscle)) {
    const [did] = Object.entries(MUSCLE_LIFTS[up.key]).map(([key, share]) => ({ key, share, date: liftByKey(key)?.result.best?.date || '' })).filter((one) => one.date).sort((one, two) => two.date.localeCompare(one.date) || two.share - one.share);
    if (did) { const one = at(liftByKey(did.key).lift.key); one.ups.push(up); one.muscles.push(up); }
  }
  for (const pr of prs) {
    if (!prStands(pr)) continue;
    const lift = liftOfName(pr.name), key = lift && ratedLifts().some((one) => one.key === lift.key) ? lift.key : null;
    const one = key ? at(key) : { id: pr.name, part: lift && { lift, result: liftStrength(lift, state.body) }, ups: [], muscles: [] };
    if (!key) byLift.set(pr.name, one);
    one.pr = pr;
  }
  const all = [...byLift.values()].map((one) => ({ ...one, date: one.ups.length ? one.part.result.best.date : one.pr.date })).sort((one, two) => two.date.localeCompare(one.date) || two.ups.length - one.ups.length);
  /* levels from sets of long ago (an old log brought in, a new bodyweight) come as one, never as a row of ten */
  const old = all.filter((one) => !one.pr && daysBetween(one.date, todayIso()) > 7);
  if (old.length > 1) { old[0].also = old.slice(1); return all.filter((one) => !old.includes(one) || one === old[0]); }
  return all;
};
const momentLevel = (one) => (one.ups.some((up) => !up.muscle) || !one.muscles.length ? one.part?.result.everScore || 0 : muscleLevels()?.[one.muscles[0].key] || 0);
const momentName = (one) => (one.pr && !one.ups.length ? one.pr.name : liftNamed(one.part));
const muscleTitle = (key) => MUSCLES.find(([one]) => one === key)?.[1] || key;
const momentPill = (one) => (one.ups.length ? `${one.ups.some((up) => !up.muscle) ? momentName(one) : muscleTitle(one.muscles[0].key)}: ${tierOf(momentLevel(one))?.[1]}` : `New PR: ${one.pr.name}`);
const momentSeen = (one) => {
  if (!one) return;
  const now = ranksNow(), seen = { ...(state.levelsSeen || {}) };
  for (const each of [one, ...(one.also || [])]) for (const up of each.ups) seen[upKey(up.key)] = Math.max(Number(seen[upKey(up.key)]) || 0, now[up.key] || 0);
  state.levelsSeen = seen;
  if (one.pr) { const left = prWaiting().filter((pr) => pr.name !== one.pr.name); keep(PR_WAIT, left.length ? JSON.stringify(left) : ''); }
  save();
};
const momentComing = (one) => (one.ups.length ? `Level up coming: ${one.ups.some((up) => !up.muscle) ? momentName(one) : muscleTitle(one.muscles[0].key)}` : momentPill(one));
/* the banner of the PR that took it up says it too, in the seconds before it opens */
const momentBanner = (toast) => (toast.pr && moments().some((one) => one.ups.length && one.pr?.name === toast.name) ? toast.text.replace('tap to see it', 'level up coming') : toast.text);
// Where each bar stood before the set that did it, out of the log: the lift's, the other lifts of its muscle and the muscle's own. The
// lift may have got better twice since you looked: back from best to best until nothing had gone up yet.
const momentRank = (score) => TIER_RANK[tierOf(score)?.[2]] || 0;
const momentWas = (one) => {
  const own = one.part.lift.key, body = state.body, now = liftScores(), rated = ratedLifts();
  const keys = [...new Set([own, ...one.muscles.flatMap((up) => Object.keys(MUSCLE_LIFTS[up.key]).flatMap((key) => SAME_PLACE[key] || [key]))])];
  const from = Object.fromEntries(one.ups.map((up) => [up.key, up.from])), high = (scores) => one.ups.some((up) => momentRank(scores[up.key]) > up.from);
  const before = (date) => {
    const keep = state, scores = { ...now }; let last = '';
    try {
      state = { ...keep, sessions: keep.sessions.filter((session) => session.date < date) };
      for (const key of keys) {
        const all = rated.filter((lift) => lift.key === key).map((lift) => liftStrength(lift, body));
        scores[key] = Math.max(0, ...all.map((result) => result.everScore || 0));
        if (key === own) last = all.map((result) => result.best?.date || '').sort().at(-1) || '';
      }
      return { last, scores: { ...scores, ...Object.fromEntries(one.muscles.map((up) => [up.key, muscleLevelsFresh(scores)[up.key]])) } };
    } finally { state = keep; }
  };
  let was = before(one.part.result.best.date);
  for (let back = 0; back < 6 && was.last && high(was.scores); back += 1) was = before(was.last);
  /* another bodyweight took it up, not a set: it starts right under the line it went over */
  return Object.fromEntries([...keys, ...one.muscles.map((up) => up.key)].map((key) => [key, from[key] && momentRank(was.scores[key]) > from[key] ? from[key] + 0.99 : was.scores[key]]));
};
const momentTo = (key) => (key in MUSCLE_LIFTS ? muscleLevels()?.[key] : liftScores()[key]) || 0;
const momentAt = (key) => view.moment.at[key] ?? momentTo(key);
/* the bar of every lift (levelBar), its light end up to the line it goes over */
const momentBar = (key) => {
  const to = momentTo(key), was = view.moment.was[key] ?? to, top = Math.max(5, to), line = momentRank(to) > momentRank(was) ? momentRank(to) : 0, at = momentAt(key);
  return `<span class="nowBar lvBar momentBar" aria-hidden="true">${line ? `<i class="lvNeed ${tierOf(line)[2]}" style="width:${(line / top * 100).toFixed(2)}%"></i>` : ''}<i class="${tierOf(at)?.[2] || 'tierBeg'}" data-bar="${key}" data-top="${top}" style="width:100%;transform:translateX(${(Math.min(1, at / top) * 100 - 100).toFixed(2)}%)"></i></span>`;
};
const momentWord = (key, short = false) => `<span class="momentWord" data-word="${key}"${short ? ' data-short' : ''}>${levelBox(momentAt(key), short)}</span>`;
const momentRow = (key, name, short = false) => `<div class="b3iLift"><p class="b3iTop"><span class="b3iName">${esc(name)}</span>${momentWord(key, short)}</p>${momentBar(key)}</div>`;
// The two lines under the body on the phone once the bars are down: the muscle going up with its own bar, and the lift that did it.
const momentPeek = () => {
  const { one, near } = view.moment, key = near || (one.muscles.length === 1 ? one.muscles[0].key : one.ups.length ? one.part.lift.key : null);
  const set = one.ups.length ? liftSetSays(one.part) : `${one.pr.kg} × ${one.pr.reps}`, lift = esc(momentName(one));
  if (!one.ups.length) return `<p class="b3iHead">New PR</p><p class="b3iTop"><span class="b3iName">${lift}</span><span class="num">${set}</span></p>`;
  return `${momentRow(key, key in MUSCLE_LIFTS ? muscleTitle(key) : momentName(one))}<p class="b3iSet num">${key in MUSCLE_LIFTS ? `${lift} ` : ''}${set} · ${plainWhen(one.date)}</p>`;
};
const momentNear = (now, key) => { now.near = key; const peek = document.querySelector('.momentPeek'); if (peek) peek.innerHTML = momentPeek(); };
// The words. All of them have their place from the first frame, and come in one after another while the bars slide and the muscle builds.
const momentPanel = () => {
  const { one, step, more } = view.moment, level = momentLevel(one), tier = tierOf(level), up = one.ups.length > 0;
  const own = one.ups.some((each) => !each.muscle) || !one.muscles.length; /* the lift's own level, else its first muscle's */
  const says = up ? liftSetSays(one.part) : `${one.pr.kg} × ${one.pr.reps}`;
  const main = own ? one.part : (() => { const [key] = Object.entries(MUSCLE_LIFTS[one.muscles[0].key]).sort((first, second) => second[1] - first[1])[0]; return liftByKey(key); })();
  /* one muscle went up: all the lifts that set it, so you see which one was enough; more than one: only the muscles */
  const big = (key) => `<p class="momentLevel">${momentWord(key)}</p>${momentBar(key)}`;
  const others = up && one.muscles.length === 1 ? muscleParts(one.muscles[0].key).parts.filter((part) => part.lift.key !== one.part.lift.key) : [];
  const lifts = !up ? '' : `${own ? big(one.part.lift.key) : ''}${[...(own ? [] : [one.part]), ...others].map((part) => momentRow(part.lift.key, liftNamed(part))).join('')}`;
  const named = one.muscles.length === 1 ? `${own ? 'Enough to take' : 'Together they take'} the ${muscleTitle(one.muscles[0].key).toLowerCase()} to ${tierOf(momentTo(one.muscles[0].key))?.[1]}` : 'Enough to take these up too';
  const muscles = !one.muscles.length ? '' : `<div class="momentWhole"><p class="b3iHead">${named}</p>${one.muscles.length === 1 ? big(one.muscles[0].key) : `<div class="momentAll${one.muscles.length > 3 ? ' two' : ''}">${one.muscles.map((each) => momentRow(each.key, muscleTitle(each.key), one.muscles.length > 3)).join('')}</div>`}</div>`;
  return `<div class="body3dModes pickPanel momentPanel" role="dialog" aria-label="${up ? 'Level up' : 'New PR'}" data-step="${step}">${grabLine('moment')}<div class="momentRoom"><div class="momentSays">
      <p class="b3iHead">${up ? (one.pr ? 'New PR and level up' : 'Level up') : 'New PR'}</p>
      <p class="momentLift">${esc(momentName(one))}</p><p class="b3iNext num">${says} · ${plainWhen(one.date)}</p>
      ${up ? `<div class="momentLifts">${lifts}</div>${muscles}` : tier ? `<div class="momentGot"><p class="momentLevel">${levelBox(level)}</p></div>` : ''}
      ${tier && main ? `<div class="momentNext">${nextSays(main, level, own ? 0 : muscleParts(one.muscles[0].key).parts.find((part) => part.lift.key === main.lift.key)?.need || 0)}</div>` : ''}
    </div><div class="momentPeek">${momentPeek()}</div></div><button class="fxBtn clay pickDone" data-action="moment-done">${more ? 'Next' : 'Done'}</button></div>`;
};
// One clock for the bar, its number and its colour. Only a transform moves, so the figure beside it stays smooth; a redraw in between
// draws the bars where they are. The tick in your hand is the moment it goes over the line.
const momentDraw = (key) => {
  const at = momentAt(key);
  for (const bar of document.querySelectorAll(`.momentPanel [data-bar="${key}"]`)) { bar.style.transform = `translateX(${(Math.min(1, at / Number(bar.dataset.top)) * 100 - 100).toFixed(2)}%)`; bar.className = tierOf(at)?.[2] || 'tierBeg'; }
  for (const word of document.querySelectorAll(`.momentPanel [data-word="${key}"]`)) { const html = levelBox(at, word.dataset.short !== undefined); if (word.says !== html) word.innerHTML = word.says = html; }
};
const momentSlide = (now, keys, ms, wait = 0) => new Promise((done) => {
  const going = keys.filter((key) => now.was[key] !== undefined && momentTo(key) > now.was[key]); let start = 0;
  if (!going.length) { done(); return; }
  const step = (time) => {
    if (view.moment !== now || now.unseen) { done(); return; }
    start ||= time + wait;
    const part = reducedMotion.matches ? 1 : Math.max(0, Math.min(1, (time - start) / ms)), gone = part < 0.5 ? 4 * part ** 3 : 1 - (2 - 2 * part) ** 3 / 2;
    for (const key of going) {
      const was = now.was[key], to = momentTo(key), before = momentRank(momentAt(key));
      now.at[key] = part === 1 ? to : was + (to - was) * gone;
      if (momentRank(now.at[key]) > before) buzz(12);
      momentDraw(key);
    }
    if (part < 1) requestAnimationFrame(step); else done();
  };
  requestAnimationFrame(step);
});
const momentStep = (step) => { if (!view.moment) return; view.moment.step = step; const panel = document.querySelector('.momentPanel'); if (panel) panel.dataset.step = step; };
// Not in the middle of something: a finger or a key in the last second and a half, a day being edited, words in the box, a menu, the
// mind, the map, an opened figure, Aura. Then it waits, and looks again.
let momentTouch = 0, momentTimer = null;
for (const kind of ['pointerdown', 'pointerup', 'keydown', 'wheel']) document.addEventListener(kind, () => { momentTouch = Date.now(); }, { passive: true, capture: true });
const momentQuiet = () => !document.hidden && !mission && Date.now() - momentTouch > 1400 && ['home', 'trends', 'log'].includes(view.route) && !prBusy() && !(showSheet() && (view.showQuick || view.pending.length)) && !onboarding()
  && !(view.brain || view.body3dOpen || view.besideOpen || view.time || view.growOpen || view.confirm || view.kgAsk || view.changeLog || view.newsOpen || view.homeOpen || view.copyOpen || view.splitAsk || view.linkOffer || view.celebrating || view.briefDark || view.draft?.trim() || aura || earth || veilBusy);
// Someone is looking: the app is in sight and has been for a moment; on the computer its window is the one in use.
let momentSince = Date.now();
for (const [on, kind] of [[document, 'visibilitychange'], [window, 'focus'], [window, 'pageshow']]) on.addEventListener(kind, () => { momentSince = Date.now(); });
const momentEyes = () => !document.hidden && (!desktopQuery.matches || document.hasFocus()) && Date.now() - momentSince > 700;
const momentSoon = (ms = 1500) => {
  if (momentTimer || view.moment || asFriend || !moments().length) return;
  momentTimer = setTimeout(() => { momentTimer = null; if (momentQuiet() && momentEyes()) momentOpen(); else momentSoon(500); }, ms);
};
const momentTake = (one, more) => {
  const was = one.ups.length ? momentWas(one) : {}, held = Object.fromEntries(one.muscles.map((up) => [up.key, was[up.key] || up.from + 0.5]));
  return { one, more, was, at: { ...was }, held, step: 0, folded: false, high: null, near: null, on: false, back: view.moment?.back || null };
};
// How high the words stand (now.high, by his finger; else all of them, or the two lines). The figure is made once, for the room over the two lines, and
// made smaller by the graphics alone while more stands under it (as timeStage and boxFigure do), so nothing is drawn anew on the way.
const MOMENT_GLIDE = ' cubic-bezier(0.3, 0.1, 0.2, 1)';
const momentRoom = (ms = 0, figure = true) => {
  const now = view.moment, panel = document.querySelector('.momentPanel'), { style } = document.body;
  if (!now || !panel) return;
  if (desktopQuery.matches) { style.setProperty('--pickH', `${panel.offsetHeight}px`); return; }
  const room = panel.querySelector('.momentRoom'), full = room.querySelector('.momentSays').offsetHeight, low = Math.min(full, room.querySelector('.momentPeek').offsetHeight), foot = panel.offsetHeight - room.offsetHeight + low;
  const high = now.high ?? (now.folded ? low : full), over = document.querySelector('.body3dOver.on'), glide = ms && !reducedMotion.matches ? `${ms}ms${MOMENT_GLIDE}` : '0s';
  style.setProperty('--pickH', `${foot}px`); style.setProperty('--momentMove', glide); style.setProperty('--momentH', `${high}px`);
  /* one goes before the other comes, never two texts over each other */
  const first = glide === '0s' ? '0s' : `${Math.round(ms * 0.4)}ms`, then = glide === '0s' ? '0s' : `${first} linear ${Math.round(ms * 0.5)}ms`, down = high === low;
  style.setProperty('--saysMove', down ? first : then); style.setProperty('--peekMove', down ? then : first);
  style.setProperty('--momentUp', full > low ? ((high - low) / (full - low)).toFixed(3) : '1');
  if (!over || !figure) return;
  const whole = over.clientHeight;
  over.style.setProperty('--figMove', ms ? `scale ${glide}` : 'none'); over.style.setProperty('--figScale', Math.max(0.2, (whole - high + low) / whole).toFixed(4));
};
const momentFold = (now, folded) => { if (now.folded === folded) return; now.folded = folded; if (now.high === null) momentRoom(700); };
const momentGrab = () => {
  const room = document.querySelector('.momentRoom'), low = room.querySelector('.momentPeek').offsetHeight;
  return { size: () => room.offsetHeight, usual: low, least: low, most: room.querySelector('.momentSays').offsetHeight, set: (height, animate) => { if (view.moment) { view.moment.high = height; momentRoom(animate ? 280 : 0); } } };
};
/* gone from the screen: the figure is its own size again, and not close to anything */
const momentOff = () => {
  const over = document.querySelector('.body3dOver'); document.body.style.removeProperty('--momentH');
  if (desktopQuery.matches) return;
  over?.style.setProperty('--figMove', 'scale 0.28s cubic-bezier(0.2, 0.8, 0.2, 1)'); over?.style.setProperty('--figScale', '1');
  body3d?.calm(); body3d?.zoomBack(400);
};
const momentOpen = async (again = null) => { /* again: one you missed, from Notifications (43-missed.js) */
  const waiting = [...(again ? [again] : []), ...moments()];
  if (view.moment || !waiting.length) return;
  if (view.toast?.pr) clearToast(); /* showing it: the banner goes */
  const now = view.moment = momentTake(waiting[0], waiting.length > 1);
  now.back = { away: view.route !== 'trends', mode: view.muscleMode, top: scroller().scrollTop };
  view.muscleMode = 'strength';
  view.musclePick = null;
  view.composer = false; document.activeElement?.blur?.();
  if (now.back.away) location.hash = '#/trends'; else render();
  const start = Date.now(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
  while (view.moment === now && body3dState !== 'failed' && Date.now() - start < 8000 && !(body3d && body3dState === 'ready' && view.route === 'trends' && document.querySelector('.trendsPage [data-body3d="one"] canvas'))) await wait(60);
  if (view.moment !== now) return;
  now.on = true;
  view.body3dOpen = Boolean(body3d && body3dState === 'ready');
  drawOver(); /* only the panel is laid over it: a whole redraw now would hold up the figure on its way */
  momentRoom(0, false); /* before it opens, so the figure is made for the room it ends in */
  if (view.body3dOpen && !body3d.expand(0)) view.body3dOpen = false;
  requestAnimationFrame(() => momentRoom(480)); /* and gets smaller for the bars on its way there */
  momentPlay(now);
};
const MOMENT_CLOSE = 1.9; /* how close the body comes: the shoulders fill the width of a phone */
// The lift's bar slides over its line, then the muscle's while the muscle builds up, then what the next level takes.
const momentShow = async (now) => {
  const wait = (ms) => new Promise((done) => setTimeout(done, ms)), here = () => view.moment === now && !now.unseen;
  const { one } = now, up = one.ups.length > 0, keys = one.muscles.length ? one.muscles.map((each) => each.key) : prMuscles(momentName(one));
  if (up) {
    await wait(700); /* the bar is seen where it stood first */
    await momentSlide(now, Object.keys(now.was).filter((key) => !(key in MUSCLE_LIFTS)), 1700);
    if (here()) await wait(450);
    if (here()) momentStep(1);
  }
  const close = () => !desktopQuery.matches && view.body3dOpen && body3d;
  if (!up) await wait(900);
  for (const key of keys) {
    const level = muscleLevels()?.[key] || 0, tier = tierOf(level);
    if (!here()) return;
    if (!tier || !body3d || !view.body3dOpen) { await momentSlide(now, [key], 1500); continue; }
    if (close()) { if (up) momentNear(now, key); momentFold(now, true); body3d.focus(key, MOMENT_CLOSE, 800); await wait(now.near === keys[0] || !up && key === keys[0] ? 750 : 500); if (!here()) return; }
    if (!up && key === keys[0]) setTimeout(() => { if (here() && now.step < 1) momentStep(1); }, 1500);
    await Promise.all([Promise.race([body3d.levelUp(0, key, TIER_COLOURS[tier[2]], level, levelFinish(level)), wait(4500)]), momentSlide(now, [key], 1800, 560)]); /* 560: it drains first */
  }
  if (here() && close() && keys.length) { await wait(350); if (!here()) return; momentNear(now, null); momentFold(now, true); body3d.calm(); body3d.zoomBack(900); }
  if (here()) { momentStep(1); await wait(250); if (here()) momentStep(2); }
};
// It counts only with someone looking: gone from sight before Done, it plays from its start when you are back.
const momentPlay = async (now) => {
  const wait = (ms) => new Promise((done) => setTimeout(done, ms)), here = () => view.moment === now, start = { ...now.held };
  const away = () => { if (document.hidden) now.unseen = true; };
  document.addEventListener('visibilitychange', away);
  await wait(650);
  for (let again = false; here(); again = true) {
    while (here() && !momentEyes()) await wait(150);
    if (!here()) break;
    now.unseen = false;
    if (again) { Object.assign(now, { at: { ...now.was }, held: { ...start }, step: 0, folded: false, high: null, near: null }); body3dSig = ''; if (!desktopQuery.matches) { body3d?.calm(); body3d?.zoomBack(400); } render(); momentRoom(480); await wait(300); }
    await momentShow(now);
    if (here() && !now.unseen) now.held = {};
    while (here() && !now.unseen) await wait(300);
  }
  document.removeEventListener('visibilitychange', away);
};
const momentDone = () => {
  const now = view.moment;
  if (!now) return;
  momentSeen(now.one);
  if (now.one.missed) missedGone(now.one.missed);
  const [next, ...rest] = moments();
  if (next) { view.moment = { ...momentTake(next, rest.length > 0), on: true }; if (!desktopQuery.matches) { body3d?.calm(); body3d?.zoomBack(500); } render(); momentRoom(480); body3d?.attach(document.querySelector('.trendsPage [data-body3d="one"]'), view.route); momentPlay(view.moment); return; }
  view.moment = null; momentOff();
  view.muscleMode = now.back.mode;
  body3d?.collapse();
  view.body3dOpen = false;
  if (now.back.away) { history.back(); return; } /* where you were; Home stands where you left it */
  render();
  scrollPage(now.back.top);
};

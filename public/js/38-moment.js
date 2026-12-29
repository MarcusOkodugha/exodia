'use strict';
// A level-up or a PR, shown until you tap Done: your anatomy opens, the muscle builds up, and beside it the lift, the set, the level and the next one.

// Marcus, 27 Dec: he hit incline bench 100 × 11, moved to Advanced and missed the animation. "You can't miss it. I need to click that
// button. You're going to show it to me until it's done", with "what lift did it, with how much, what I got to, and what it takes to the
// next level". Nothing counts as seen before Done: closing the app, going to another page or a sync leaves it waiting. The parts are the
// opened figure, its level-up (body3d.js), the panel of Pick muscles and the words of the (i) under a muscle. Held by tools/moment-check.cjs.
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
// The words. All of them have their place from the first frame, and come in one after another while the muscle builds.
const momentPanel = () => {
  const { one, step, more } = view.moment, level = momentLevel(one), tier = tierOf(level), up = one.ups.length > 0;
  const own = one.ups.some((each) => !each.muscle) || !one.muscles.length; /* the lift's own level, else its first muscle's */
  const says = up ? liftSetSays(one.part) : `${one.pr.kg} × ${one.pr.reps}`;
  const rows = one.muscles.slice(own ? 0 : 1).map((each) => `<div class="b3iLift"><p class="b3iTop"><span class="b3iName">${esc(muscleTitle(each.key))}</span>${levelBox(muscleLevels()[each.key])}</p></div>`).join('');
  const main = own ? one.part : (() => { const [key] = Object.entries(MUSCLE_LIFTS[one.muscles[0].key]).sort((first, second) => second[1] - first[1])[0]; return liftByKey(key); })();
  return `<div class="body3dModes pickPanel momentPanel" role="dialog" aria-label="${up ? 'Level up' : 'New PR'}" data-step="${step}"><div class="momentSays">
      <p class="b3iHead">${up ? (one.pr ? 'New PR and level up' : 'Level up') : 'New PR'}</p>
      <p class="momentLift">${esc(momentName(one))}</p><p class="b3iNext num">${says} · ${plainWhen(one.date)}</p>
      ${tier ? `<div class="momentGot"><p class="momentLevel">${levelBox(level)}${own ? '' : `<span>${esc(muscleTitle(one.muscles[0].key))}</span>`}</p>${rows}</div>` : ''}
      ${tier && main ? `<div class="momentNext">${nextSays(main, level, own ? 0 : muscleParts(one.muscles[0].key).parts.find((part) => part.lift.key === main.lift.key)?.need || 0)}</div>` : ''}
    </div><button class="fxBtn clay pickDone" data-action="moment-done">${more ? 'Next' : 'Done'}</button></div>`;
};
const momentStep = (step) => { if (!view.moment) return; view.moment.step = step; const panel = document.querySelector('.momentPanel'); if (panel) panel.dataset.step = step; };
// Not in the middle of something: a finger or a key in the last second and a half, a day being edited, words in the box, a menu, the
// mind, the map, an opened figure, Aura. Then it waits, and looks again.
let momentTouch = 0, momentTimer = null;
for (const kind of ['pointerdown', 'pointerup', 'keydown', 'wheel']) document.addEventListener(kind, () => { momentTouch = Date.now(); }, { passive: true, capture: true });
const momentQuiet = () => !document.hidden && !mission && Date.now() - momentTouch > 1400 && ['home', 'trends', 'log'].includes(view.route) && !prBusy() && !(showSheet() && (view.showQuick || view.pending.length)) && !onboarding()
  && !(view.brain || view.body3dOpen || view.besideOpen || view.time || view.growOpen || view.confirm || view.kgAsk || view.changeLog || view.newsOpen || view.homeOpen || view.copyOpen || view.splitAsk || view.linkOffer || view.celebrating || view.briefDark || view.draft?.trim() || aura || earth || veilBusy);
const momentSoon = () => {
  if (momentTimer || view.moment || asFriend || !moments().length) return;
  momentTimer = setTimeout(() => { momentTimer = null; if (momentQuiet()) momentOpen(); else momentSoon(); }, 1500);
};
const momentTake = (one, more) => {
  const held = Object.fromEntries(one.muscles.map((up) => [up.key, up.from + 0.5]));
  return { one, more, held, step: 0, on: false, back: view.moment?.back || null };
};
const momentRoom = () => { const panel = document.querySelector('.momentPanel'); if (panel) document.body.style.setProperty('--pickH', `${panel.offsetHeight}px`); };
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
  momentRoom(); /* before it opens, so the figure is made for the room above the panel */
  if (view.body3dOpen && !body3d.expand(0)) view.body3dOpen = false;
  momentPlay(now);
};
// The muscle builds up. Out of sight nothing is drawn, so what you didn't see plays again when you're back.
const momentPlay = async (now) => {
  const wait = (ms) => new Promise((done) => setTimeout(done, ms)), here = () => view.moment === now;
  const { one } = now, keys = one.muscles.length ? one.muscles.map((up) => up.key) : prMuscles(momentName(one));
  let missed = false;
  const away = () => { if (document.hidden) missed = true; };
  document.addEventListener('visibilitychange', away);
  await wait(650);
  do {
    while (document.hidden && here()) await wait(300);
    missed = false;
    for (const key of keys) {
      const level = muscleLevels()?.[key] || 0, tier = tierOf(level);
      if (!here() || !tier || !body3d || !view.body3dOpen) break;
      if (key === keys[0]) setTimeout(() => { if (here() && now.step < 1) momentStep(1); }, 1500);
      await Promise.race([body3d.levelUp(0, key, TIER_COLOURS[tier[2]], level, levelFinish(level)), wait(4500)]);
    }
    if (here()) { momentStep(Math.max(1, now.step)); await wait(250); momentStep(2); }
  } while (missed && here());
  document.removeEventListener('visibilitychange', away);
  if (here()) now.held = {};
};
const momentDone = () => {
  const now = view.moment;
  if (!now) return;
  momentSeen(now.one);
  if (now.one.missed) missedGone(now.one.missed);
  const [next, ...rest] = moments();
  if (next) { view.moment = { ...momentTake(next, rest.length > 0), on: true }; render(); momentRoom(); body3d?.attach(document.querySelector('.trendsPage [data-body3d="one"]'), view.route); momentPlay(view.moment); return; }
  view.moment = null;
  view.muscleMode = now.back.mode;
  body3d?.collapse();
  view.body3dOpen = false;
  if (now.back.away) { history.back(); return; } /* where you were; Home stands where you left it */
  render();
  scrollPage(now.back.top);
};

'use strict';
// Strength view of the muscles, the 3D body, the Trends and Log pages.

// Strength view (like Symmetric Strength): each muscle takes the level of the lifts that train it, weighted, from
// the same Strength Level scores as the spider web (now, or all time when a lift isn't done lately).
try {
  view.muscleMode = localStorage.getItem('exodia.muscleMode') || 'strength';
} catch {
  // private mode: recovery
}
const MUSCLE_LIFTS = {
  chest: { 'bench-press': 0.6, 'incline-bench-press': 0.4 },
  shoulders: { 'shoulder-press': 0.55, 'incline-bench-press': 0.25, 'bench-press': 0.2 },
  triceps: { 'bench-press': 0.5, 'shoulder-press': 0.3, 'incline-bench-press': 0.2 },
  upperBack: { 'bent-over-row': 0.5, 'pull-ups': 0.5 },
  rearDelts: { 'bent-over-row': 0.6, 'face-pull': 0.25, 'pull-ups': 0.15 },
  traps: { deadlift: 0.75, 'bent-over-row': 0.25 },
  /* pull-up first, your best curl second, the row third (Marcus, 28 Dec: "rows maybe could be after curls") */
  biceps: { 'pull-ups': 0.5, curls: 0.3, 'bent-over-row': 0.2 },
  lowerBack: { deadlift: 0.7, squat: 0.2, 'bent-over-row': 0.1 },
  // Squat leads; front squat, hack squat and barbell split squat count too, each on its own Strength Level table.
  quads: { squat: 0.6, 'hack-squat': 0.15, 'bulgarian-split-squat': 0.15, 'front-squat': 0.1 },
  glutes: { squat: 0.5, deadlift: 0.5 },
  hamstrings: { deadlift: 0.7, squat: 0.3 },
  forearms: { deadlift: 0.5, 'bent-over-row': 0.3, 'pull-ups': 0.2 },
  adductors: { squat: 0.6, deadlift: 0.4 },
  calves: { 'machine-calf-raise': 1 },
  abs: { 'sit-ups': 1 }
};
// Lifts that share one place in the mix: only the best of them counts, so doing several curls neither helps nor hurts. A dumbbell's kg is
// for one dumbbell, in the log as in Strength Level's tables.
const SAME_PLACE = { curls: ['barbell-curl', 'ez-curl', 'dumbbell-curl', 'hammer-curl'] };
const groupOf = (key) => Object.keys(SAME_PLACE).find((group) => SAME_PLACE[group].includes(key)) || key;
// The five level colours from theme.css (SVG gradients and the 3D body need the values themselves).
const TIER_VARS = { tierBeg: '--levelBeginner', tierNov: '--levelNovice', tierInt: '--levelIntermediate', tierAdv: '--levelAdvanced', tierElite: '--levelElite' };
const TIER_COLOURS = {};
const readTierColours = () => Object.assign(TIER_COLOURS, { tierBeg: themeColour('--levelBeginner', '#BDB7AA'), tierNov: themeColour('--levelNovice', '#A9C4A6'), tierInt: themeColour('--levelIntermediate', '#A88FB5'), tierAdv: themeColour('--levelAdvanced', CLAY_HEX), tierElite: themeColour('--levelElite', '#E6D1A3') });
readTierColours();
/* a strength level's finish on the 3D body: 1 titanium, 2 chrome (Elite) */
const levelFinish = (level) => finishOf(TIER_VARS[tierOf(level)?.[2]]);
// The level key, the same under the anatomy and under the strength web: the level's number in its colour, then its name.
// Tap a level (or the i) for what each level means; it opens under the key that was tapped.
const levelKey = (where) => {
  const open = view.levelInfo?.where === where ? view.levelInfo.level : null;
  const keys = [['tierBeg', 'Beginner'], ['tierNov', 'Novice'], ['tierInt', 'Intermediate'], ['tierAdv', 'Advanced'], ['tierElite', 'Elite']];
  return `<div class="levelKeyBox"><p class="levelKey">${keys.map(([tier, name], index) => `<button class="levelKeyItem" data-action="level-info" data-where="${where}" data-level="${index + 1}" aria-pressed="${open === index + 1}"><b class="${tier}">${inMiddle(index + 1)}</b>${name}</button>`).join('')}<button class="infoBtn" data-action="level-info" data-where="${where}" data-level="0" aria-expanded="${open !== null}" aria-label="What the levels mean">${inMiddle('i')}</button></p></div>
    ${open === null ? '' : `<div class="levelInfo${view.levelInfoEnter ? ' enter' : ''}" role="note"><p class="levelInfoIntro">The share of people who log this lift on Strength Level that each level beats, at your bodyweight and sex. They train and track their lifts; it is not everyone at a gym.</p>
      <div class="levelRows">${keys.map(([tier, name], index) => `<p class="levelRow${open === index + 1 ? ' on' : ''}"><b class="${tier}">${inMiddle(index + 1)}</b><span class="levelName">${name}</span><span class="levelBeats num">Beats ${Math.round(LEVEL_BEATS[index] * 100)}%</span></p>`).join('')}</div>
      <p class="levelInfoNote">6.4 million checked lifts, 2015–2026. Past Elite, Exodia counts raw meet results instead (OpenPowerlifting).</p>${where === 'body' ? `
      <p class="levelInfoNote">Myology after Anatomy of Strength Training by Pat Manocchia. 3D atlas: Z-Anatomy and BodyParts3D, CC BY-SA 4.0.${brainOn() ? ' Brain: BodyParts3D, © The Database Center for Life Science, CC BY-SA 2.1 Japan, thinned out and coloured here.' : ''}${wrapOn() ? ' Exodia Wrapped: 3D models by zh.200.c, agungkuncoro13021986 and yanix (Sketchfab, CC BY 4.0, names and logos taken off here).' : ''}</p>` : ''}</div>`}`;
};
const STRENGTH_TIERS = [[5, 'Elite', 'tierElite', 'Elite'], [4, 'Advanced', 'tierAdv', 'Adv.'], [3, 'Intermediate', 'tierInt', 'Int.'], [2, 'Novice', 'tierNov', 'Nov.'], [0.01, 'Beginner', 'tierBeg', 'Beg.']];
// Worked out once per change of the log or the body, then remembered: a redraw asked for it five times (figure, list,
// level-ups, head mark), about 100 ms each with a long log on a phone.
const muscleLevels = () => remember(`muscleLevels|${state.body?.kg}|${state.body?.sex}|${state.body?.age}`, () => muscleLevelsFresh(liftScores()));
// Every lift that rates a muscle. A table can come from two lists (Calf Raise is in both, with different names): the better score
// counts, so "Machine Calf Raise" isn't wiped out by a list that only knows "Calf Raise" (30 Nov).
const ratedLifts = () => [...WEB_LIFTS, ...MUSCLE_ONLY_LIFTS(), ...OTHER_LIFTS.filter((lift) => Object.values(MUSCLE_LIFTS).some((lifts) => groupOf(lift.key) in lifts))];
const liftScoresFresh = () => {
  const body = state.body, scores = {};
  if (body?.kg && body?.sex) for (const lift of ratedLifts()) scores[lift.key] = Math.max(scores[lift.key] || 0, liftStrength(lift, body).everScore || 0);
  return scores;
};
const liftScores = () => remember(`liftScores|${state.body?.kg}|${state.body?.sex}|${state.body?.age}`, liftScoresFresh);
const muscleLevelsFresh = (scores = liftScoresFresh()) => {
  const body = state.body;
  if (!body?.kg || !body?.sex) return null;
  const scoreOf = (key) => Math.max(0, ...(SAME_PLACE[key] || [key]).map((one) => scores[one] || 0));
  // A muscle's main lift (the biggest share: deadlift for the lower back) proves its level, and a weaker lift that
  // also trains it never pulls it below that (Marcus, 15 Nov: rows must not take a 300 kg deadlift's lower back
  // from Elite). Other lifts can still lift it higher through the weighted mix.
  return Object.fromEntries(MUSCLES.map(([key]) => {
    const all = Object.entries(MUSCLE_LIFTS[key] || {});
    const parts = all.filter(([lift]) => scoreOf(lift) > 0);
    const weight = parts.reduce((sum, [, share]) => sum + share, 0);
    const mix = weight ? parts.reduce((sum, [lift, share]) => sum + scoreOf(lift) * share, 0) / weight : 0;
    const top = Math.max(0, ...all.map(([, share]) => share));
    const main = Math.max(0, ...all.filter(([, share]) => share === top).map(([lift]) => scoreOf(lift)));
    return [key, Math.max(mix, main)];
  }));
};
const tierOf = (level) => STRENGTH_TIERS.find(([from]) => level >= from) || null;
// The 3D body (beta "body3d"): Exodia's own figure, every muscle sized by its strength level, lined up by height in
// Train together. It loads only when a page shows it (nothing at app start); until it's ready, or on a phone without
// WebGL, the flat figures stay where it will be. One canvas is moved into the page after each redraw, so it never
// reloads or flashes. Tap a muscle to pick it; tap the person (head, hands) or double tap to open them full screen.
let body3d = null;
let body3dState = 'idle';
let body3dWant = null;
let body3dSig = '';
let body3dModeSig = '';
let body3dLookSig = '';
/* something plays on your body to the beat or the clock (the Wrapped, the brief, Aura, a level-up): it is drawn as sharp as the screen, never sharper */
const bodyStory = () => Boolean(brief || aura || view.moment);
// The muscles on the back of the figure (as body3d.js has them), to turn it round for one picked from the list.
const BACK_MUSCLES = new Set(['rearDelts', 'traps', 'upperBack', 'lowerBack', 'triceps', 'glutes', 'hamstrings', 'calves']);
let body3dWaited = false;
const RECOVERY_HEX = { recov4: themeColour('--recoveryJustTrained', '#B9636A'), recov3: themeColour('--recoveryRecovering', '#E0B0B2'), recov2: themeColour('--recoveryNearlyThere', '#D2DFCE'), recov1: themeColour('--recoveryRecovered', '#6F9B6A'), recovStone: themeColour('--recoveryStone', '#8E8B84') /* PRANK, delete after 12 Dec 2026 */ };
// Low Data Mode no longer swaps the 3D body for the old flat one (Marcus, 15 Nov: never show the flat figure); the model
// downloads once and is kept on the phone.
const body3dOn = () => featureOn('body3d') && body3dState !== 'failed';
const reducedData = () => Boolean(navigator.connection?.saveData);
const body3dPick = (key, index = 0) => {
  if (view.moment) return; /* a level-up on screen: only its button does something */
  if (key && key !== 'brain') key = muscleSame(window.event) || key;
  if (key === 'brain') { if (ownHead() && (view.route !== 'together' || index === Math.max(0, view.squadMe ?? 0))) nervesTap(); return; } /* only your own anatomy has the brain */
  if (view.brain && !view.brain.body) brainGo({ sel: null, note: null, body: true, stay: true }); /* tapped with the cord showing: the whole body, still in the dark, with that muscle and its info */
  if (view.route === 'together' && view.together?.picking && key) {
    const plan = togetherPlan();
    if (plan) {
      togetherMuscle(plan, key, index === Math.max(0, view.squadMe ?? 0));
      return;
    }
  }
  pickMuscle(key && view.musclePick !== key ? key : null);
};
// The GPU dropped the figure and never gave it back: start over (the flat figures show while it loads again). Out of sight
// nothing new can be drawn, so that waits until Exodia is back. In the brain it is dark while it happens, and then you are where you were.
const body3dLost = () => {
  if (document.hidden) { document.addEventListener('visibilitychange', () => setTimeout(() => { if (body3d?.debug.state().lost) body3dLost(); }, 300), { once: true }); return; }
  if (typeof brief !== 'undefined' && brief) { briefStop(); body3dRestart(); return; } /* what plays on it stops with it, it never goes on over the page */
  const back = view.brain && !earth && !veilBusy ? { ...view.brain } : null;
  if (!back) { body3dRestart(); return; }
  throughDark('in', () => { if (brainReady()) brainEnter(back); }, new Promise((done) => setTimeout(done, 600)).then(() => { body3dRestart(); return brainComing(); }));
};
const body3dRestart = () => {
  if (view.brain) brainGo(null);
  view.body3dOpen = false;
  try { body3d?.destroy(); } catch { /* nothing of the old one may stop the new one */ }
  document.querySelectorAll('.body3dOver').forEach((over) => over.remove());
  body3d = null;
  body3dState = 'idle';
  body3dSig = '';
  body3dModeSig = '';
  body3dLookSig = '';
  render();
  loadBody3d();
};
// A body that could not be made stayed gone until the app was reloaded. The graphics are mostly back once you come back to
// Exodia, so then it is tried again (Marcus, 27 Dec: "make sure this never fails").
const bodyAgain = () => {
  if (document.hidden) return;
  if (body3dState === 'failed') { body3dState = 'idle'; loadBody3d(); } else if (besideState === 'failed') { besideState = 'idle'; besideBuild(); }
};
document.addEventListener('visibilitychange', bodyAgain);
window.addEventListener('online', bodyAgain);
// Picking muscles for a plan. On yourself: a muscle nobody has yet is added for everyone; one you have is left out
// just for you while others still train it (an injury), or taken off when you were the only one; tapping a muscle
// you left out brings it back. On a friend's figure: added or taken off for everyone. A muscle you added here yourself goes
// off for everyone with a second tap, on the same spot (Marcus, 27 Dec: "accidentally tapped on traps", and he had to take
// it off for everyone at the bottom of the page). What a tap did stands above the list, with Undo (pickSays in 13).
const togetherMuscle = (plan, key, mine) => {
  const together = view.together;
  // Nothing picked yet: start from the day's usual muscles (pull: back, rear delts, biceps…), not from nothing.
  const all = plan.muscles?.length ? plan.muscles : [...(KIND_MUSCLES[plan.kind] || [])];
  const me = plan.members.find((member) => member.me) || {};
  const skip = me.skip || [];
  const othersHave = plan.members.some((member) => !member.me && !(member.skip || []).includes(key));
  const fresh = together.fresh?.plan === plan.id ? together.fresh.keys : [];
  const said = together.muscleSaid = { plan: plan.id, key, added: !all.includes(key) || (mine && skip.includes(key)), own: mine && othersHave && all.includes(key) && !fresh.includes(key), was: { all, skip, fresh } };
  if (mine && skip.includes(key)) {
    me.skip = skip.filter((muscle) => muscle !== key);
    togetherSend({ action: 'skip', muscles: me.skip });
  } else if (said.own) {
    me.skip = [...skip, key];
    togetherSend({ action: 'skip', muscles: me.skip });
  } else {
    plan.muscles = all.includes(key) ? all.filter((muscle) => muscle !== key) : [...all, key];
    together.fresh = { plan: plan.id, keys: all.includes(key) ? fresh.filter((muscle) => muscle !== key) : [...fresh, key] };
    togetherSend({ action: 'muscles', muscles: plan.muscles });
  }
  render();
};
const togetherMuscleUndo = (plan) => {
  const said = view.together.muscleSaid, me = plan.members.find((member) => member.me);
  if (!said || said.plan !== plan.id) return;
  view.together.muscleSaid = null;
  view.together.fresh = { plan: plan.id, keys: said.was.fresh };
  if (said.own && me) { me.skip = said.was.skip; togetherSend({ action: 'skip', muscles: me.skip }); }
  else { plan.muscles = said.was.all; togetherSend({ action: 'muscles', muscles: plan.muscles }); }
  render();
};
// Friends' bodies are built in the background as soon as both the 3D body and the friends list are here, so Train
// together draws everyone at once instead of building shapes while you scroll.
const prepareBodies = () => {
  if (!body3d?.prepare || !featureOn('friends')) return;
  const people = [body3dPerson('me', state.name || '', state.body?.cm, strengthColour), ...friendsList().map((friend) => asPerson(friendState(friend), () => body3dPerson(friend.name, friend.name, friendState(friend).body?.cm, strengthColour)))];
  body3d.prepare(people);
};
let body3dTries = 0;
// Aura: the names under the squad stand under their own person while people fly in and slide aside (Marcus, 28 Nov:
// Marcus moved to the middle and Romi's name was under him). In two rows (full screen on a phone) the top row's names
// move up under their own row.
const squadNamesFollow = (cells) => {
  const row = document.querySelector('.tgSquad + .tgNames');
  if (!row) return;
  row.classList.add('flying');
  row.querySelectorAll('.tgNameCell').forEach((cell, index) => {
    const at = cells[index];
    if (!at) return;
    cell.style.left = `${Math.round(at.x)}px`;
    cell.style.top = `${at.top || 0}px`;
    cell.style.width = `${Math.round(at.w)}px`;
    cell.style.opacity = String(Math.max(0, Math.min(1, (at.o - 0.4) / 0.6)));
  });
};
const loadBody3d = () => {
  if (body3dState !== 'idle') return;
  body3dState = 'loading'; if (typeof coldAt === 'function') coldAt('list');
  // A retry asks for a fresh copy: a browser can keep a module that failed to load as failed.
  import(body3dTries ? `/body3d.js?try=${body3dTries}` : '/body3d.js')
    .then(({ createBodyView }) => createBodyView({ sizing: 'strong', info: body3dInfo, onRow: squadNamesFollow, onPick: body3dPick, onRest: (...rested) => muscleRests(...rested), onBrain: (hit) => brainTap(hit), onLost: body3dLost, stay: () => Boolean(view.moment), story: bodyStory, onWho: (link) => { location.hash = link; }, onExpand: () => { view.body3dOpen = true; drawOver(); }, onMiss: () => { if (view.musclePick === 'brain' && !view.body3dOpen) pickMuscle(null); viewBack(); }, onCollapse: () => { view.body3dOpen = false; if (view.brain) brainGo(null); else viewBack(); if (aura) aura.look = null; if (view.together) view.together.openShow = null; if (view.route === 'together' && view.musclePick) pickMuscle(null); if (view.together?.picking) view.together.picking = false; if (view.asideLate && asideFits()) asideDraw(view.aside ? 0 : view.asideFrom || 0); else drawOver(); }, names: Object.fromEntries(MUSCLES) }))
    .then((made) => {
      body3d = made;
      body3dState = 'ready'; if (typeof coldAt === 'function') coldAt('figure');
      brainStart();
      prepareBodies();
      // Built in the background while no page shows a figure (Home on the phone): nothing to redraw yet.
      if (document.querySelector('[data-body3d], .brainCard') || view.body3dOpen) timeStill(render);
    })
    .catch(() => {
      // A download that dropped on open (bad signal, the phone waking up) tries again a few times before the page
      // settles without the body; a phone without WebGL ends up here too, after the last try.
      body3dTries += 1;
      body3dState = body3dTries < 4 ? 'idle' : 'failed';
      if (body3dState === 'idle') setTimeout(() => timeStill(() => { if (body3dState === 'idle' && document.querySelector('[data-body3d], .brainCard')) loadBody3d(); }), 3000 * body3dTries);
      else timeStill(render);
    });
};
// A person as the 3D body wants them: each muscle's colour (strength level or recovery) and level (for its size).
// The Exodia mark on your own 3D head (Marcus, 15 Nov): only for strength, never for an Exodia hit. Clay when every
// muscle is Advanced or better, Elite's own colour when every muscle is Elite.
const headMark = (levels) => {
  const known = Object.values(levels).filter(Boolean);
  if (known.length < 8) return null;
  return known.every((level) => level >= 5) ? 'blue' : known.every((level) => level >= 4) ? 'clay' : null;
};
// Level-up (Marcus, 15 Nov). When a muscle or a lift reaches a higher level than you have been shown, it waits for you: it opens your
// anatomy, builds the muscle up in its new colour and stays until you tap Done (Marcus, 27 Dec: "you can't miss it. I need to click
// that button. You're going to show it to me until it's done"; it was seen the moment it started, wherever that was). 38-moment.js shows it.
// Only while it's on screen do its muscles start from the old colour; before and after, the body always has the colour the list says
// (Marcus, 27 Dec: "colors never should fail", held by tools/colours-check.cjs).
// What you've been shown is saved on your account (state.levelsSeen, "up:" and the muscle or lift, its highest level), so a phone and the
// computer never show the same one again, and a level that drops and comes back is not news. The first look only
// remembers the levels, so nobody opens to fifteen notices; a first level is not a level-up either.
const TIER_RANK = { tierBeg: 1, tierNov: 2, tierInt: 3, tierAdv: 4, tierElite: 5 };
const LEVELS_AGAIN = '2026-12-26'; /* what went up from this day on is shown once more: the old way let Marcus miss his (27 Dec) */
const upKey = (key) => `up:${key}`;
const ranksOf = (scores) => Object.fromEntries(Object.entries({ ...(muscleLevelsFresh(scores) || {}), ...scores }).map(([key, level]) => [key, TIER_RANK[tierOf(level)?.[2]] || 0]));
const ranksNow = () => remember(`ranks|${state.body?.kg}|${state.body?.sex}|${state.body?.age}`, () => ranksOf(liftScores()));
const ranksBefore = (date) => {
  const keep = state;
  try { state = { ...keep, sessions: keep.sessions.filter((session) => session.date < date) }; return ranksOf(liftScoresFresh()); } finally { state = keep; }
};
const levelUps = () => {
  // A friend's figure (asPerson) is never news for you.
  if (asFriend || view.sandbox || state.demo || !state.body?.kg || !state.body?.sex) return [];
  const now = ranksNow(), seen = state.levelsSeen || {}, known = Object.keys(now).filter((key) => now[key] > 0);
  const fresh = known.filter((key) => !(seen[upKey(key)] > 0));
  if (fresh.length) {
    // The first time with this way of keeping them: what the account (or, older still, this phone) had been shown.
    let old = Object.keys(seen).length ? seen : null;
    if (!old) try { old = JSON.parse(localStorage.getItem('exodia.tiers') || 'null'); } catch {}
    const before = old && !Object.keys(seen).some((key) => key.startsWith('up:')) ? ranksBefore(LEVELS_AGAIN) : {};
    state.levelsSeen = { ...seen, ...Object.fromEntries(fresh.map((key) => [upKey(key), Math.min(now[key], before[key] || 5, before[key] && Number(old?.[key]) || 5)])) };
    queueMicrotask(save);
  }
  /* curls came into the biceps level on 28 Dec 2026: what that alone changed is no level-up of yours */
  if (known.includes('biceps') && !(state.levelsSeen['rule:curls'] > 0)) {
    state.levelsSeen = { ...state.levelsSeen, [upKey('biceps')]: Math.max(state.levelsSeen[upKey('biceps')] || 0, now.biceps), 'rule:curls': 1 };
    queueMicrotask(save);
  }
  return known.filter((key) => now[key] > state.levelsSeen[upKey(key)]).map((key) => ({ key, from: state.levelsSeen[upKey(key)], muscle: key in MUSCLE_LIFTS }));
};
// A level-up also comes as a notification on the phone (Marcus, 30 Nov), once per muscle and level; tapping it opens
// Trends, where it plays. Only where notifications are already allowed: Exodia never asks just for this.
const levelUpNotify = () => {
  if (!('Notification' in window) || Notification.permission !== 'granted' || !navigator.serviceWorker) return;
  const ups = levelUps().filter((up) => up.muscle);
  if (!ups.length) return;
  let told = [];
  try { told = JSON.parse(localStorage.getItem('exodia.levelTold') || '[]'); } catch {}
  const levels = muscleLevels() || {};
  const fresh = ups.map((up) => ({ ...up, tier: tierOf(levels[up.key] || 0)?.[1] })).filter((up) => up.tier && !told.includes(`${up.key}:${up.tier}`));
  if (!fresh.length) return;
  try { localStorage.setItem('exodia.levelTold', JSON.stringify([...told, ...fresh.map((up) => `${up.key}:${up.tier}`)].slice(-60))); } catch {}
  const names = fresh.map((up) => `${MUSCLES.find(([one]) => one === up.key)?.[1]} ${up.tier}`);
  navigator.serviceWorker.getRegistration().then((registration) => registration?.showNotification(`Level up: ${names.join(', ')}`, { body: 'Tap to see it grow on your anatomy', tag: `exodia-levelup-${fresh.map((up) => up.key).join('-')}`, icon: '/icon-192.png', badge: '/favicon-64.png', data: { url: '/#/trends' } })).catch(() => {});
};
// The muscles a lift trains, the most trained first.
const prMuscles = (name) => {
  const plain = liftName(name);
  const lift = [...WEB_LIFTS, ...MUSCLE_ONLY_LIFTS(), ...OTHER_LIFTS].find((one) => (one.names || []).map(liftName).includes(plain) || one.match?.test(plain));
  if (!lift) return [];
  return Object.entries(MUSCLE_LIFTS).map(([key, lifts]) => [key, lifts[groupOf(lift.key)] || 0]).filter(([, share]) => share >= 0.3).sort((one, two) => two[1] - one[1]).map(([key]) => key);
};
const prBusy = () => Boolean(view.editDay || view.listening || view.menu || (document.activeElement?.matches?.('input, textarea') && !(document.activeElement.id === 'draft' && !view.draft.trim())));
const TIER_BY_RANK = Object.fromEntries(Object.entries(TIER_RANK).map(([name, rank]) => [rank, name]));
// In the Wrap your body stands as it was in January, and a muscle that went up a level shows that once, in its own scene (wrapHold in 46-wrap.js).
const bodyHeld = (id) => (brief?.held && (brief.part ? asFriend && [brief.part.name, 'me'].includes(id) : !asFriend && id === 'me') ? brief.held : null);
const bodyShown = (id, levels) => { const held = bodyHeld(id); return held ? held.shown(levels) : levels; };
const body3dPerson = (id, name, cm, colours, labels = null, extra = {}) => {
  const levels = bodyShown(id, state.body?.kg && state.body?.sex ? muscleLevels() : {});
  // While a level-up is on screen its muscles start from the old colour and size; everywhere else the body is what the list says.
  const held = id === 'me' && colours === strengthColour && !asFriend ? view.moment?.held || {} : {};
  // The head mark is about strength, so it shows only on the Strength figure, never on Recovery or Train together.
  return { ...(extra.picks ? {} : { pickHas: true }), ...extra, ...(id === 'me' && colours === strengthColour ? { head: headMark(levels), headMark: 'crest' } : {}), id, name, heightCm: Number(cm) || null, kg: Number(state.body?.kg) || null, sex: state.body?.sex || null, muscles: Object.fromEntries(MUSCLES.map(([key, title]) => [key, { color: colours(key, held[key] || levels[key]) || null, level: held[key] || levels[key] || null, label: labels ? labels(key, title, levels[key]) : title, ...(colours === strengthColour && levelFinish(held[key] || levels[key]) ? { fin: levelFinish(held[key] || levels[key]) } : {}) }])) };
};
// The line under an opened figure: "Traps · Elite 5.4" in Strength, "Quads · 2 days ago" in Recovery.
const strengthLabel = (key, title, level) => (level ? `${title} · ${tierOf(level)?.[1] || ''} ${levelNumber(level)}` : title);
// The words about a lift and its level, the same under a muscle and when you level up: its name, its best set, its level, what the next takes.
const liftNamed = (part) => part.result.best?.name || libraryEntry(part.lift.label)?.name || part.lift.label;
const liftWhen = (date) => parseIso(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(date.slice(0, 4) === todayIso().slice(0, 4) ? {} : { year: 'numeric' }) });
const levelBox = (score, short = false) => `<span class="b3iLevel${score >= 5 ? ' eliteWords' : ''}"><i class="muscleSwatch ${tierOf(score)?.[2] || 'tierNone'}"></i>${(short ? levelShort : levelWord)(score)} ${levelNumber(score)}</span>`;
// The whole muscle's own level, beside its name wherever its lifts are listed (Marcus, 28 Dec: "Show clearly in the views
// where it's relevant what actually the level of the whole chest is"): the same words and number as in the list of muscles.
const muscleOwn = (key) => { const level = muscleLevels()?.[key]; return level ? levelBox(level, true) : ''; };
const liftSetSays = (part) => {
  const { best } = part.result;
  const [kg, reps] = [Number(best.set.kg) || 0, Number(best.set.reps)];
  if (part.lift.key === 'sit-ups' && best.weighted) return `${best.set.bodyweight ? 'Bodyweight' : `${kg} kg`} × ${reps}${reps > 1 ? ` → est. ${Math.round(estimate(kg, reps))} kg` : ''}`;
  if (part.lift.reps) return best.weighted ? `+${kg} kg × ${reps}` : `${reps} reps in one set`;
  return `${kg} × ${reps}${reps > 1 ? ` → est. ${Math.round(estimate(kg, reps))} kg` : ''}`;
};
const bodySays = () => `At ${round(Number(state.body.kg))} kg bodyweight, ${state.body.sex}${Number(state.body.age) ? `, ${Math.round(Number(state.body.age))}` : ''}.`;
const nextSays = (main, level, need = 0) => { /* need: less than the level itself, when the muscle's other lifts carry the rest (muscleParts) */
  const body = state.body;
  const next = level < 1 ? 1 : Math.floor(level) + 1;
  const marks = main.result.marks || standardAt(STANDARDS[main.lift.key]?.[body.sex], body.kg);
  const age = ageFactor(body.age);
  const mark = need && marks ? kgAtScore(marks, need) : marks?.[Math.min(5, next) - 1];
  const lower = liftNamed(main).toLowerCase();
  const atBody = (target) => { const kg = Number(body.kg) || 0; for (let reps = 1; reps <= 60; reps += 1) if (estimate(kg, reps) >= target) return reps; return 0; };
  const needs = !mark ? '' : main.lift.key === 'sit-ups' && main.result.weighted
    ? `${lower} ${Math.ceil(mark)} kg e1RM${main.result.best?.set?.bodyweight && atBody(mark) ? `, about ${atBody(mark)} in one set at your bodyweight` : ''}`
    : main.lift.reps
    ? (main.result.weighted ? `${lower} with +${Math.ceil(mark)} kg` : `${Math.ceil(mark)} ${lower.endsWith('s') ? lower : `${lower}s`} in one set`)
    : `${lower} ${Math.round(mark / age)} kg 1RM, about ${Math.ceil(weightFor(mark / age, 5) / 2.5) * 2.5} × 5`;
  const who = bodySays();
  return !needs ? '' : next > 5
    ? `<p class="b3iHead">Past Elite</p><p class="b3iNext">Elite is ${esc(needs)}.</p><p class="b3iSet">${who}</p>`
    : `<p class="b3iHead">Next: ${LEVELS[next - 1]} ${next}.0</p><p class="b3iNext">${esc(needs.charAt(0).toUpperCase() + needs.slice(1))}.</p><p class="b3iSet">${who}</p>`;
};
// What a lift takes to a next level, seen as a bar (Marcus, 28 Dec: "some kind of diagram ... if I improve my incline this much, then it
// will go to the next level, like visually"). One bar everywhere: under a muscle for each lift that sets it, and in Trends for the lift
// itself. It is the bar of "% of your best" (.nowBar; Marcus, 28 Dec: "We already have bars that are that kind of size", "minimal"): its
// length is the level, the light end what is missing.
const levelBar = (score, need = 0, top = Math.max(5, score, need)) => {
  const part = (value, kind) => `<i class="${kind}${tierOf(value)?.[2] || 'tierBeg'}" style="width:${(Math.min(1, value / top) * 100).toFixed(2)}%"></i>`;
  return `<span class="nowBar lvBar" aria-hidden="true">${need > score ? part(need, 'lvNeed ') : ''}${part(score, '')}</span>`;
};
// How far that is, in what you lift: a one-rep max in kg (the tables' age factor taken out again), kg on the belt, or reps in one set.
const liftTarget = (part, need) => {
  const { result, lift } = part, marks = result.marks;
  if (!marks || !(need > 0)) return null;
  const mark = kgAtScore(marks, need), now = Number(result.best?.value) || 0;
  if (lift.reps && !result.weighted) return { value: Math.ceil(mark - 1e-6), plus: Math.max(1, Math.ceil(mark - 1e-6) - Math.floor(now)), unit: 'reps' };
  if (lift.reps) return { value: Math.ceil(mark - 1e-6), plus: Math.max(1, Math.ceil(mark - now - 1e-6)), unit: lift.key === 'sit-ups' ? 'e1RM' : 'belt' };
  const age = ageFactor(state.body.age), value = Math.ceil(mark / age - 1e-6);
  if (lift.key === 'total') return { value, plus: Math.max(1, value - Math.round(now / age)), unit: 'total' };
  return { value, plus: Math.max(1, value - Math.round(now / age)), unit: 'max', five: Math.ceil(weightFor(mark / age, 5) / 2.5) * 2.5 };
};
const targetSays = (target) => (target.unit === 'total' ? `<b>+${target.plus} kg</b>, from ${target.value - target.plus} to ${target.value} kg e1RM${totalNow().expected > target.value - target.plus ? ', RPE not counted' : ''}` : target.unit === 'reps' ? `<b>+${target.plus} ${target.plus === 1 ? 'rep' : 'reps'}</b>, ${target.value} in one set` : target.unit === 'belt' ? `<b>+${target.plus} kg</b>, to +${target.value} kg` : target.unit === 'e1RM' ? `<b>+${target.plus} kg</b>, to ${target.value} kg e1RM` : `<b>+${target.plus} kg</b>, to ${target.value} kg 1RM, about ${target.five} × 5`);
const targetShort = (target) => (target.unit === 'reps' ? `<b>+${target.plus} ${target.plus === 1 ? 'rep' : 'reps'}</b>` : `<b>+${target.plus} kg</b>`);
// The lifts you've done for a muscle, the biggest share first, each with the level it alone would need to take the muscle to its next one
// while the others stay as they are: the same sum as muscleLevelsFresh.
const LIFT_REACH = 5.99; /* more than that from one lift is no goal: it takes the others too */
const muscleParts = (key) => {
  const level = muscleLevels()?.[key] || 0, next = level < 1 ? 1 : Math.floor(level) + 1, all = Object.entries(MUSCLE_LIFTS[key] || {}).sort((one, two) => two[1] - one[1]);
  const parts = all.map(([liftKey, share]) => { const part = liftByKey(liftKey); return part && { ...part, share }; }).filter((part) => part?.result.everScore > 0);
  const whole = parts.reduce((total, part) => total + part.share, 0), sum = parts.reduce((total, part) => total + part.result.everScore * part.share, 0), top = all[0]?.[1] || 0;
  for (const part of parts) {
    part.of = part.share / whole;
    const mixed = (next * whole - (sum - part.result.everScore * part.share)) / part.share;
    part.need = next > 5 ? 0 : part.share === top ? Math.min(next, mixed) : mixed;
  }
  return { level, next, parts };
};
// The lift's own next level, under its chart in Trends (Marcus, 28 Dec: "every lift, you should be able to just see the next level").
// Always the same height, also for a lift without levels, so the list under it stays where it is when you pick another.
const liftNextOf = (name) => {
  if (!state.body?.kg || !state.body?.sex) return null;
  if (name === TOTAL) return totalLevel();
  const lift = liftOfName(name), part = lift && { lift, result: liftStrength(lift, state.body) };
  return part?.result.marks && part.result.everScore > 0 ? { ...part, next: Math.floor(part.result.everScore) + 1 } : null;
};
const liftNext = (name) => {
  const part = liftNextOf(name), score = part?.result.everScore || 0;
  if (!part) return `<div class="liftNext none"><p class="b3iTop"><span class="b3iName">Next level</span></p>${levelBar(0)}<p class="b3iSet">${state.body?.kg && state.body?.sex ? 'There are no strength levels for this lift.' : 'Add your bodyweight under Strength to see it.'}</p></div>`;
  const target = part.next > 5 ? null : liftTarget(part, part.next);
  return `<div class="liftNext"><p class="b3iTop"><span class="b3iName">${target ? `Next level: ${LEVELS[part.next - 1]}` : 'Past Elite'}</span>${levelBox(score)}</p>${levelBar(score, target ? part.next : 0)}<p class="b3iSet num">${target ? targetSays(target) : name === TOTAL ? `e1RM total ${Math.round(part.result.best.value / ageFactor(state.body.age))} kg` : `Best: ${liftSetSays(part)}`}</p></div>`;
};
// The (i) next to a picked muscle in the opened Strength figure: which lifts set its level (each one's best set and
// level, the main lift first) and what the main lift needs for the next level at your bodyweight, sex and age.
const muscleWhy = (key) => {
  const body = state.body;
  const level = body?.kg && body?.sex ? muscleLevels()?.[key] || 0 : null;
  if (level === null || !MUSCLE_LIFTS[key]) return '';
  const all = [...WEB_LIFTS, ...MUSCLE_ONLY_LIFTS(), ...OTHER_LIFTS];
  const parts = Object.entries(MUSCLE_LIFTS[key]).sort((one, two) => two[1] - one[1]).map(([liftKey, share]) => {
    const lift = SAME_PLACE[liftKey] ? liftByKey(liftKey)?.lift : all.find((one) => one.key === liftKey);
    return lift && { lift, share, result: liftStrength(lift, body) };
  }).filter(Boolean);
  if (!parts.length) return '';
  const done = parts.filter((part) => part.result.everScore > 0);
  // Never trained (the see-through muscle): just which lifts rate it (Marcus, 29 Nov).
  if (!done.length) {
    const names = [...new Set(parts.map(liftNamed))].slice(0, 3);
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names.at(-1)}` : names[0];
    return `<p class="b3iHead">Not rated yet</p><p class="b3iNext">${asFriend ? `Rated from ${esc(list)}.` : `Log a set of ${esc(list)} to get your rating.`}</p>`;
  }
  const { next, parts: shares } = muscleParts(key), top = Math.max(5, ...shares.flatMap((part) => [part.result.everScore, part.need <= LIFT_REACH ? part.need : 0]));
  const plainName = MUSCLES.find(([one]) => one === key)[1].toLowerCase(); /* the muscle by name: a hammer curl that is Advanced itself still says what the biceps need */
  /* a tap on a lift of your own opens its trend, with its own next level under the chart (Marcus, 28 Dec) */
  const row = (part) => {
    const target = shares.length > 1 && part.need > part.result.everScore && part.need <= LIFT_REACH ? liftTarget(part, part.need) : null, name = liftNamed(part);
    const inside = `<span class="b3iTop"><span class="b3iName">${esc(name)}${shares.length > 1 ? ` <small class="num">${Math.round(part.of * 100)}%</small>` : ''}</span>${levelBox(part.result.everScore, true)}${asFriend ? '' : ICONS.chevRight}</span>${levelBar(part.result.everScore, part.need <= LIFT_REACH ? part.need : 0, top)}<span class="b3iSet num"><span class="b3iDid"><span>${liftSetSays(part)}</span><span>&nbsp;· ${liftWhen(part.result.best.date)}</span></span>${target ? `<span class="b3iPlus">${targetShort(target)} to ${levelShort(next)} ${plainName}</span>` : ''}</span>`;
    return asFriend ? `<div class="b3iLift">${inside}</div>` : `<button class="b3iLift" data-action="open-trend" data-chart="1" data-name="${esc(name)}">${inside}</button>`;
  };
  const rows = shares.map(row).join('');
  // The main lift (the biggest share) alone is enough for the next level: a muscle never sits below its main lift.
  // Not done yet while one other lift is: that one carries the level on its own, so it's the one to name.
  const main = parts[0].result.everScore > 0 || done.length !== 1 ? parts[0] : done[0];
  /* the kg beside a lift is what it takes to bring the whole muscle there, not the lift itself (Marcus, 28 Dec: "it's not so clear what the +2 kg means") */
  const goal = `${LEVELS[next - 1]} ${next}.0`, ways = shares.filter((part) => part.need > part.result.everScore && part.need <= LIFT_REACH).length;
  const foot = shares.length > 1 && next <= 5 ? `<p class="b3iHead">${ways > 1 ? `Any one takes the ${plainName} to ${goal}` : `Next: ${goal}`}</p><p class="b3iSet">${bodySays().replace('At', 'On your 1RM, at')}</p>` : nextSays(main, level);
  return `<p class="b3iHead">${done.length > 1 ? 'Set by these lifts' : 'Set by'}</p>${rows}${foot}`;
};
// Your own figure on Trends and Home, or a friend's on their page, read from their log, bodyweight, sex and age.
const body3dInfo = (key, index) => {
  if (key === 'brain') return brainWhy();
  // Train together, a figure opened on Strength: that person's explanation, as on Trends (Marcus, 29 Nov).
  if (view.route === 'together') {
    if (!view.body3dOpen || view.together?.openShow !== 'strength' || aura) return '';
    const who = view.squadHandles?.[index];
    if (who === 'me') return muscleWhy(key);
    const friend = who && friendByHandle(who);
    return friend?.shares?.strength ? asPerson(friendState(friend), () => muscleWhy(key)) : '';
  }
  if (index !== 0 || view.muscleMode !== 'strength' || !document.querySelector('[data-body3d="one"]')) return '';
  if (view.route === 'trends' || view.route === 'home') return muscleWhy(key);
  const friend = view.route === 'friend' && featureOn('friends') ? friendByHandle(view.friendHandle) : null;
  return friend?.shares?.strength ? asPerson(friendState(friend), () => muscleWhy(key)) : '';
};
// The anatomical names, shown greyed after the muscle's name in an opened row.
const MUSCLE_LATIN = { brain: 'Central nervous system', traps: 'Trapezius', shoulders: 'Front and side deltoid', rearDelts: 'Posterior deltoid', chest: 'Pectoralis major', upperBack: 'Latissimus, rhomboids', biceps: 'Biceps brachii', triceps: 'Triceps brachii', forearms: 'Brachioradialis', abs: 'Rectus abdominis', lowerBack: 'Erector spinae', glutes: 'Gluteus maximus', quads: 'Quadriceps femoris', adductors: 'Adductor magnus', hamstrings: 'Biceps femoris', calves: 'Gastrocnemius' };
// Computer, figure opened: the picked row in the list beside it opens downwards with the same explanation as the (i)
// on the phone, pushing the rows below down; picking another row or tapping away closes it again.
let b3dWhyKey = null;
const syncB3dWhy = () => {
  // The opened figure's list on the computer, or (Marcus, 29 Nov) the muscle list beside the figure on Trends and Home
  // before it's opened: a picked muscle always shows how its level is set and what the next level takes.
  const side = document.querySelector('.b3dList') || (['trends', 'home'].includes(view.route) && view.muscleMode === 'strength' ? document.querySelector('.muscles .muscleList') : null);
  if (!side) { b3dWhyKey = null; return; }
  const key = view.aside && asideRoute() && !view.body3dOpen ? null : view.musclePick; /* the computer's right side tells it (asideMuscle) */
  const html = key ? body3dInfo(key, 0) : '';
  const old = side.querySelector('.b3dWhy') || side.closest('.muscles')?.parentNode?.querySelector(':scope > .b3dWhy.wide');
  if (old && old.dataset.key === key && html) return;
  const fresh = !old && b3dWhyKey === key && html; // the list was just drawn again: open at once, no animation
  if (old) {
    old.classList.remove('on');
    side.querySelector('.muscleRow.open')?.classList.remove('open');
    side.querySelectorAll('.muscleLatin').forEach((item) => item.remove());
    setTimeout(() => old.remove(), 260);
  }
  b3dWhyKey = html ? key : null;
  const row = html && side.querySelector(`.muscleRow[data-muscle="${key}"]`);
  if (!row) return;
  // Phone, the list beside the figure: too narrow for the explanation (Marcus, 29 Nov), so it opens under the figure
  // and the list at the full width, with the muscle's name on top; the row stays lit.
  const wide = !desktopQuery.matches && !side.closest('.b3dList') && side.closest('.muscles');
  if (!wide) row.classList.add('open');
  if (MUSCLE_LATIN[key] && !wide) row.querySelector('span')?.insertAdjacentHTML('beforeend', ` <span class="muscleLatin">${MUSCLE_LATIN[key]}</span>`);
  const why = document.createElement('div');
  why.className = `b3dWhy${wide ? ' wide' : ''}${fresh ? ' on' : ''}`;
  why.dataset.key = key;
  const title = key === 'brain' ? 'CNS' : MUSCLES.find(([one]) => one === key)?.[1] || key;
  why.innerHTML = `<div class="b3dWhyIn">${wide ? `<p class="b3iTitle">${esc(title)}${MUSCLE_LATIN[key] ? ` <span class="muscleLatin">${MUSCLE_LATIN[key]}</span>` : ''}${muscleOwn(key)}</p>` : ''}${html}</div>`;
  if (wide) wide.after(why); else row.after(why);
  if (!fresh) requestAnimationFrame(() => requestAnimationFrame(() => why.classList.add('on')));
};
const plainWhen = (date) => { const ago = daysBetween(date, todayIso()); return ago === 0 ? 'today' : ago === 1 ? 'yesterday' : `${ago} days ago`; };
const recoveryLabel = (key, title) => (lastTrained()[key] ? `${title} · ${plainWhen(lastTrained()[key])}` : title);
const strengthColour = (key, level) => (level ? TIER_COLOURS[tierOf(level)?.[2]] : null);
const recoveryColour = (load) => (key) => RECOVERY_HEX[recoveryStep(load, key)] || null;
// The place in the page: the flat figures stay inside until the 3D body is ready, at the same size, so nothing moves.
const body3dSlot = (kind, people, flat, mode = null) => {
  if (!body3dOn()) return null;
  if (body3dWant) return besideSlot(kind, people);
  loadBody3d();
  body3dWant = { people, mode, selected: view.route === 'together' && view.together?.picking ? null : view.musclePick || null };
  // Train together: fewer people stand taller; seven still fit side by side on a phone. The height never changes with a
  // switch (picking, what you train, strength): nothing on the page moves when you flick one (Marcus, 15 Nov). On the
  // computer there's room, so the figures are always as big as when picking.
  const tall = kind === 'squad' ? (desktopQuery.matches ? (people.length <= 4 ? 420 : 360) : people.length <= 2 ? 300 : people.length <= 4 ? 260 : 210) : 0;
  // Still loading: the slot stays empty at its full size (no flat figure that then swaps), and the body fades in.
  if (body3dState !== 'ready') body3dWaited = true;
  return `<div class="body3dSlot ${kind}" data-body3d="${kind}"${tall ? ` style="height:${tall}px"` : ''}>${kind === 'one' ? `<button class="iconBtn body3dExpand" data-action="body3d-expand" data-index="0" aria-label="Full screen">${ICONS.expand}</button><div class="b3dTools">${growTool()}${steerTools()}</div>` : ''}</div>`;
};
// The computer: your head stands on Home's Mind card and your whole body beside it, under Trends (Marcus, 26 Dec: "I like to
// be able to look at that without going somewhere else"; v832 left it out, as one figure can stand in one place only). So the
// right side has a figure of its own, from the same body3d.js. Its tools work there (steered in 13-friends.js); opened full screen, the one
// figure that can do everything takes over in its place, and goes back to the card after.
let bodyBeside = null, besideState = 'idle', besideWant = null, besideSig = ['', '', ''], besideHead = null;
const besideSlot = (kind, people) => {
  if (kind !== 'one' || !asideRoute()) return null;
  besideWant = { people, selected: view.musclePick || null };
  return `<div class="body3dSlot one" data-beside><button class="iconBtn body3dExpand" data-action="beside-open" aria-label="Full screen">${ICONS.expand}</button><div class="b3dTools">${growTool()}${steerTools()}</div></div>`;
};
/* built at a quiet moment after the head stands there, never while you are in Mind */
const besideBuild = () => {
  if (besideState !== 'idle' || body3dState !== 'ready') return;
  besideState = 'waiting';
  const later = (ms) => setTimeout(() => (window.requestIdleCallback || ((run) => setTimeout(run, 200)))(make, { timeout: 2000 }), ms);
  const make = () => {
    if (view.brain || view.body3dOpen || document.hidden || (!headLive && !view.cardOff)) { later(700); return; }
    import('/body3d.js').then(({ createBodyView }) => createBodyView({ sizing: 'strong', names: Object.fromEntries(MUSCLES), onPick: body3dPick, onRest: (...rested) => muscleRests(...rested), onOpen: besideOpen, covered: () => Boolean(view.brain || view.body3dOpen || earth), story: bodyStory, onLost: () => { try { bodyBeside?.destroy(); } catch { /* it was gone already */ } bodyBeside = null; besideState = 'idle'; besideSig = ['', '', '']; render(); } }))
      .then((made) => { bodyBeside = made; besideState = 'ready'; document.querySelector('[data-beside]')?.classList.add('b3dFade'); render(); })
      .catch(() => { besideState = 'failed'; }); /* the list beside it says the same; tried again when you come back (bodyAgain) */
  };
  later(600);
};
const placeBeside = (want, glide) => {
  const slot = document.querySelector('[data-beside]');
  if (!slot || !want) return;
  if (!bodyBeside) { besideBuild(); return; }
  bodyBeside.setLift?.(view.lift); bodyBeside.attach(slot, view.route);
  const signs = [lookSigNow(), JSON.stringify(want.people), String(document.documentElement.classList.contains('night'))], was = besideSig;
  besideSig = signs;
  if (signs[0] !== was[0]) bodyBeside.setLook(lookNow());
  if (signs[1] !== was[1]) bodyBeside.setPeople(want.people, glide ? { fade: 420 } : undefined);
  if (signs[2] !== was[2]) bodyBeside.brainNight(false, signs[2] === 'true', false);
  bodyBeside.setMode({ pick: true, spin: true });
  bodyBeside.setSelected(muscleLit(want.selected));
};
const besideOpen = () => {
  const slot = document.querySelector('[data-beside]');
  if (!body3d || !bodyBeside || !slot || view.body3dOpen || view.besideOpen) return;
  view.besideOpen = view.body3dOpen = true; besideHead = body3d.stance();
  document.documentElement.classList.add('besideOpen');
  nightNow(); lastPageHtml = ''; render(); /* the figure that opens now stands where the other one stood */
  body3d.stance(bodyBeside.stance());
  view.body3dOpen = body3d.expand(0);
  syncB3dList();
};
/* closed: once it has shrunk back into the right side, the figure there takes over as you left it, and your head is on the card again */
const besideBack = () => {
  if (!view.besideOpen) return;
  if (view.body3dOpen || body3d?.debug.state().inOver) { requestAnimationFrame(besideBack); return; }
  view.besideOpen = false;
  if (body3d) bodyBeside?.stance(body3d.stance());
  document.documentElement.classList.remove('besideOpen');
  nightNow(); lastPageHtml = ''; render();
  if (besideHead) body3d?.stance(besideHead);
};
/* the plain muscles' colour is another one on the dark page: switching it colours them anew (27 Dec: they kept the other page's) */
const lookSigNow = () => JSON.stringify([look, document.documentElement.classList.contains('night')]);
const lookNow = () => ({ plain: themeColour('--bodyPlain'), skin: themeColour('--bodySkin'), plainFin: finishOf('--bodyPlain'), skinFin: finishOf('--bodySkin') });
const placeBody3d = () => {
  if (view.besideOpen && !document.querySelector('[data-beside]')) { view.besideOpen = false; document.documentElement.classList.remove('besideOpen'); nightNow(); } /* another page */
  if (view.besideOpen && !view.body3dOpen) requestAnimationFrame(besideBack);
  const want = view.besideOpen ? besideWant : body3dWant, beside = besideWant;
  body3dWant = besideWant = null;
  if (!view.besideOpen) placeBeside(beside, view.body3dGlide);
  const slot = document.querySelector(view.besideOpen ? '[data-beside]' : '[data-body3d]');
  if (!body3d || !want || !slot) return;
  slot.querySelectorAll('.bodyFig').forEach((figure) => figure.remove());
  if (body3dWaited) {
    body3dWaited = false;
    slot.classList.add('b3dFade');
  }
  body3d.setLift?.(view.lift); body3d.attach(slot, view.route);
  const lookSig = lookSigNow();
  if (lookSig !== body3dLookSig) {
    body3dLookSig = lookSig;
    body3d.setLook(lookNow());
  }
  const sig = JSON.stringify(want.people);
  if (sig !== body3dSig) {
    body3dSig = sig;
    body3d.setPeople(want.people, aura || view.body3dGlide ? { fade: aura ? 600 : 420 } : undefined);
    view.body3dGlide = false;
  }
  // The mode only when it changes: re-applied on every redraw it turned a figure you had turned (picking a muscle
  // on the back) back to the front.
  // Every figure is the see-through view by default: a muscle with a colour stands solid, one never trained stays
  // see-through instead of plain white (Marcus, 29 Nov), still turning.
  const mode = want.mode || { pick: true, spin: true };
  const modeSig = JSON.stringify(mode);
  if (modeSig !== body3dModeSig) {
    body3dModeSig = modeSig;
    body3d.setMode(mode);
  }
  if (beside) view.body3dGlide = false;
  fleshShown(); body3d.setSelected(muscleLit(want.selected));
  syncB3dList();
  // Picking muscles: the opened figure ends right above the muscle list, so the list never covers it.
  const pickPanel = document.querySelector('.pickPanel');
  if (view.moment) momentRoom();
  else if (pickPanel) document.body.style.setProperty('--pickH', `${pickPanel.offsetHeight}px`);
};
// Computer: with a figure opened full screen there's room beside it, so the same muscle list as before opening sits
// to its right (tap a row to pick that muscle, as on the page). Phone: the figure has the screen to itself.
const syncB3dList = () => {
  if (view.brain && syncBrainList()) return;
  /* the same list stays standing and only what changed is written in it: made new at every redraw (a sync, a friend) it faded in
     from nothing each time, so it flickered (Marcus, 27 Dec) */
  let side = document.querySelector('.b3dList');
  if (side?.classList.contains('brainList')) { side.remove(); side = null; }
  /* Phone (Marcus, 2 Dec: "I stare at it trying to read and then it closes"): the muscle's info under the list went
     with every redraw (a sync, the clock) and nothing put it back. Every redraw now opens it again, at once, unmoved. */
  if (view.moment) { side?.remove(); return; } /* its own words stand there */
  if (!desktopQuery.matches || !view.body3dOpen) { side?.remove(); syncB3dWhy(); return; }
  const list = document.querySelector('.body3dHost')?.closest('.muscles')?.querySelector('.muscleList');
  const next = document.createElement('div');
  if (list) next.appendChild(list.cloneNode(true));
  else if (brainOn() && view.route === 'home' && state.body?.kg && state.body?.sex) next.innerHTML = `<div class="muscleList">${strengthRows(muscleLevels())}${strengthCells(todayNow())}</div>`; // opened from Home's own figure
  else { side?.remove(); return; }
  if (brainOn() && ['home', 'trends', 'log'].includes(view.route) && !next.querySelector('.brainEntry')) next.firstElementChild.insertAdjacentHTML('afterbegin', cnsRows());
  const html = next.innerHTML;
  if (!side) { side = document.createElement('div'); side.className = 'b3dList'; document.body.appendChild(side); }
  if (side.page !== html) { const top = side.scrollTop; side.innerHTML = side.page = html; side.scrollTop = top; }
  else side.querySelectorAll('[data-muscle]').forEach((row) => row.classList.toggle('picked', row.dataset.muscle === view.musclePick));
  syncB3dWhy();
};
// The strength list under the figure: a row per muscle, its level in its colour.
const strengthRows = (levels) => MUSCLES.map(([key, label]) => {
  const tier = tierOf(levels[key] || 0);
  return `<div class="muscleRow${tier ? '' : ' muted'}${view.musclePick === key ? ' picked' : ''}"${tier ? ` style="--rowc:${TIER_COLOURS[tier[2]]}"` : ''} data-action="pick-muscle" data-muscle="${key}" role="button" tabindex="0"><i class="muscleSwatch ${tier ? tier[2] : 'tierNone'}"></i><span>${label}</span><span class="num tierWord" title="${tier ? tier[1] : ''}">${tier ? `<span class="tierLong">${tier[1]}</span><span class="tierShort">${tier[3]}</span> <span class="tierNum">${levelNumber(levels[key])}</span>` : '–'}</span></div>`;
}).join('');
// Where the one timeline is on (35-timeline.js, a beta), the clock opens that instead of this strip.
// How you grew (Marcus, 29 Nov). Under the anatomy, "See how you grew" opens every training day GitHub style. Scroll
// or drag it under the clay line and the figure glides to how strong you were that day: each muscle's level colour
// and size, the list, and Squat, Bench and Deadlift then. Your first day is pure Beginner everywhere, and a muscle not
// trained yet stays Beginner on the way (never see-through), so you watch the body fill out from the first session.
// Whose days: yours, or the friend whose page is open (Marcus, 2 Dec: Enes's page showed your figure's chest, because the
// clock's cache, timers and open state were yours alone and ran on after you left Trends). Each person has their own cache,
// the clock is open for one person at a time, and anything that runs later (scroll, timers, the background build) runs
// as the person whose page it belongs to, or not at all.
const growCaches = new WeakMap();
let growCache = { sig: '', days: null, all: null, base: null, people: new Map(), lifts: new Map() };
const growKey = () => (asFriend ? `friend:${view.friendHandle || ''}` : 'me');
const growHere = (fn) => {
  const friend = view.route === 'friend' && featureOn('friends') ? friendByHandle(view.friendHandle) : null;
  return friend ? asPerson(friendState(friend), fn) : fn();
};
const growRunner = () => {
  if (!asFriend) return (fn) => fn();
  const who = state;
  return (fn) => asPerson(who, fn);
};
/* Counts the saves: the saved log itself written into the signature was always "[object Object]", so a changed set never
   reached See how you grew until the app was opened again (22 Dec). */
let savedSeen = null, savedTimes = 0;
const savedCount = () => { if (savedSeen !== lastSaved) { savedSeen = lastSaved; savedTimes += 1; } return savedTimes; };
const growFresh = () => {
  if (!growCaches.has(state)) growCaches.set(state, { sig: '', days: null, all: null, base: null, people: new Map(), lifts: new Map() });
  growCache = growCaches.get(state);
  const sig = `${savedCount()}|${state.sessions.length}|${state.body?.kg}|${JSON.stringify(state.body?.log || {})}|${state.body?.sex}|${state.body?.cm}|${JSON.stringify(look.finish || {})}`;
  if (growCache.sig !== sig) Object.assign(growCache, { sig, days: null, all: null, one: null, building: false, base: null, people: new Map(), lifts: new Map(), changes: null });
};
const growDays = () => {
  growFresh();
  /* every day the calendar shows: lifting, cardio and gym visits (Marcus, 1 Dec: "same amount as the calendar") */
  if (!growCache.days) growCache.days = [...new Set([...calendarDays().days.keys(), ...visitDates()])].filter((day) => day <= todayIso()).sort();
  return growCache.days;
};
const growOn = () => !doorsOn() && ['trends', 'home', 'friend'].includes(view.route) && view.growOpen === growKey() && growDays().length > 1 && Boolean(state.body?.kg && state.body?.sex);
const growDate = () => (growDays().includes(view.growDate) ? view.growDate : growDays().at(-1));
// The levels as they stood at the end of each day, in one pass from the first day: a level only ever counts your
// best sets (the heaviest estimate, the most reps, the most weight of each lift), so only those are carried forward and
// each day is read with the same muscleLevels as now, over a handful of sets instead of every session before it.
// How strong each muscle was on a day. Never all days at once on the main thread (Marcus, 1 Dec: on a 3-year log the
// clock took 2.3 s and froze the phone for 4 s): the day on screen is worked out on its own straight away, and every day
// is filled in the background in slices of a few milliseconds, so taps and swipes always get through.
const growAddTops = (tops, session) => {
  for (const exercise of session.exercises || []) for (const set of validSets(exercise)) {
    if (set.warmup) continue;
    const [kg, reps] = [Number(set.kg) || 0, Number(set.reps)];
    const top = tops.get(exercise.name) || {};
    const one = estimate(kg, reps > 0 ? reps : 1);
    if (!top.est || one > top.one || (one === top.one && kg > Number(top.est.kg))) Object.assign(top, { est: set, one });
    if (!top.reps || reps > Number(top.reps.reps) || (reps === Number(top.reps.reps) && kg > (Number(top.reps.kg) || 0))) top.reps = set;
    if (!top.kg || kg > (Number(top.kg.kg) || 0) || (kg === (Number(top.kg.kg) || 0) && reps > Number(top.kg.reps))) top.kg = set;
    tops.set(exercise.name, top);
  }
};
/* scored at the bodyweight you had that day (what you said in a note), today at the one in Settings */
const growScore = (day, tops) => {
  if (day === growDays()[0]) return {}; /* before your first session: nothing rated yet */
  const keep = state, weighed = bodyweightOn(day);
  try {
    state = { ...keep, ...(weighed > 0 ? { body: { ...keep.body, kg: weighed } } : {}), sessions: [{ date: day, exercises: [...tops].map(([name, top]) => ({ name, sets: [...new Set([top.est, top.reps, top.kg])] })) }] };
    /* a muscle not logged yet stays "–" on every day, as it does today (Marcus, 2 Dec: Enes's abs and calves turned Beginner 1.0 with the clock open) */
    return { ...(muscleLevelsFresh() || {}) };
  } finally {
    state = keep;
  }
};
const growSig = (tops, day) => `${tops.size}|${[...tops.values()].reduce((sum, top) => sum + top.one, 0)}|${bodyweightOn(day)}`;
const growLevels = (date) => {
  growFresh();
  const day = growDays().includes(date) ? date : growDays().at(-1);
  if (growCache.all?.has(day)) return growCache.all.get(day);
  growCache.one ||= new Map();
  if (!growCache.one.has(day)) {
    const tops = new Map();
    for (const session of state.sessions) if (session.date <= day) growAddTops(tops, session);
    growCache.one.set(day, growScore(day, tops));
  }
  growBuildSoon();
  return growCache.one.get(day);
};
// Every day, a few milliseconds at a time; a day that added no best keeps the last day's levels.
const growBuildSoon = () => {
  growFresh();
  if (growCache.all || growCache.building) return;
  const cache = growCache, run = growRunner(), sig = cache.sig, days = growDays(), byDay = new Map();
  for (const session of state.sessions) if (session.date <= todayIso()) byDay.set(session.date, [...(byDay.get(session.date) || []), session]);
  const build = { i: 0, tops: new Map(), all: new Map(), lastSig: '', last: null };
  cache.building = true;
  const step = () => run(() => {
    growFresh();
    if (growCache !== cache || cache.sig !== sig) { cache.building = false; return; } /* the log changed: a fresh build starts when it's next needed */
    const end = performance.now() + 6;
    while (build.i < days.length && performance.now() < end) {
      const day = days[build.i];
      for (const session of byDay.get(day) || []) growAddTops(build.tops, session);
      const now = growSig(build.tops, day);
      if (build.i && now === build.lastSig && build.last) build.all.set(day, build.last);
      else { build.last = growScore(day, build.tops); build.lastSig = now; build.all.set(day, build.last); }
      build.i += 1;
    }
    if (build.i < days.length) { setTimeout(step, 16); return; }
    cache.all = build.all;
    cache.building = false;
    cache.changes = null;
    growBuilt();
  });
  setTimeout(step, 60);
};
// Once every day is known: the days your anatomy changed start to shimmer, and the shapes the figure passes through
// are built ahead, all without redrawing the strip under your finger.
const growBuilt = () => {
  if (!growOn()) return;
  for (const day of growChanges()) document.querySelector(`.growGrid [data-date="${day}"]`)?.classList.add('grew');
  const days = growDays(), count = Math.min(days.length, 16), run = growRunner();
  (window.requestIdleCallback || setTimeout)(() => run(() => body3d?.prepare?.(Array.from({ length: count }, (unused, index) => growPerson(days[Math.round((index * (days.length - 1)) / Math.max(1, count - 1))])))));
};
// Days your anatomy changed: a muscle moved to another level (another colour) since the training day before.
const growChanges = () => {
  growFresh();
  if (!growCache.all) { growBuildSoon(); return new Set(); }
  if (!growCache.changes) {
    const changes = new Set();
    let before = null;
    for (const day of growDays()) {
      const levels = growLevels(day);
      const tiers = MUSCLES.map(([key]) => tierOf(levels[key] || 0)?.[2] || '');
      if (before && tiers.some((tier, index) => tier !== before[index])) changes.add(day);
      before = tiers;
    }
    growCache.changes = changes;
  }
  return growCache.changes;
};
const growPerson = (date) => {
  growFresh(); const held = bodyHeld('me'), kept = held ? held.people : growCache.people, key = held ? `${date}|${held.sig()}` : date;
  if (!kept.has(key)) {
    const levels = held ? bodyShown('me', growLevels(date)) : growLevels(date);
    if (!growCache.base) growCache.base = body3dPerson('me', state.name || '', state.body?.cm, strengthColour, strengthLabel);
    kept.set(key, { ...growCache.base, head: headMark(levels), muscles: Object.fromEntries(MUSCLES.map(([key, title]) => [key, { color: strengthColour(key, levels[key]), level: levels[key], label: strengthLabel(key, title, levels[key]), ...(levelFinish(levels[key]) ? { fin: levelFinish(levels[key]) } : {}) }])) });
  }
  return kept.get(key);
};
// Squat, Bench and Deadlift as they stood that day: the best estimated one-rep max logged up to it.
const growLifts = (date) => {
  growFresh();
  if (!growCache.lifts.has(date)) growCache.lifts.set(date, SBD.map((name) => Math.round(bestBeforeFresh(name, addDays(date, 1), true))));
  return growCache.lifts.get(date);
};
const GROW_AHEAD = 12; /* weeks shown after today */
const GROW_COL = 15; /* one week's column: 12 px square + 3 px gap, as in Every session */
const growMonday = (iso) => addDays(iso, -((parseIso(iso).getDay() + 6) % 7));
// Strength and symmetry over your whole anatomy, on any day (Marcus, 2 Dec: "the total like in clock mode, in both
// Strength views", plus a symmetry score). Strength is the average level of all 15 muscles, an untrained one counting
// as Beginner 1.0. Symmetry is how even the rated muscles are: 100 when every one sits at the same level, lower the further
// they spread (the average distance from the mean, as a share of the mean). It needs three rated muscles.
const symmetryOf = (levels) => {
  const rated = Object.values(levels).filter((level) => level > 0);
  if (rated.length < 3) return null;
  const mean = rated.reduce((sum, level) => sum + level, 0) / rated.length;
  const spread = rated.reduce((sum, level) => sum + Math.abs(level - mean), 0) / rated.length;
  return Math.max(0, Math.min(100, Math.round(100 * (1 - spread / mean))));
};
// DOTS (the score powerlifting meets use to compare totals across bodyweights), 2019 coefficients.
const DOTS = { male: [-0.000001093, 0.0007391293, -0.1918759221, 24.0900756, -307.75076], female: [-0.0000010706, 0.0005158568, -0.1126655495, 13.6175032, -57.96288] };
const dotsOf = (total, kg, sex) => {
  const [a, b, c, d, e] = DOTS[sex === 'female' ? 'female' : 'male'], w = Math.min(Math.max(kg, 40), 210);
  const below = a * w ** 4 + b * w ** 3 + c * w ** 2 + d * w + e;
  return total > 0 && below > 0 ? Math.round((total * 500) / below) : 0;
};
const strengthNow = (levels, lifts, weighed, date, count) => {
  const all = MUSCLES.map(([key]) => Math.max(1, levels[key] || 0)); /* a muscle not logged yet counts as Beginner 1.0 in the total */
  const average = all.reduce((sum, level) => sum + level, 0) / all.length;
  const rated = Object.entries(levels).filter(([, level]) => level > 0);
  const mean = rated.length ? rated.reduce((sum, [, level]) => sum + level, 0) / rated.length : 0;
  const low = rated.filter(([, level]) => level < mean - 0.3).sort((one, two) => one[1] - two[1]).slice(0, 3).map(([key, level]) => `${MUSCLES.find(([one]) => one === key)?.[1]} ${levelNumber(level)}`);
  const kg = weighed || Number(state.body?.kg) || 0, total = lifts.every((one) => one > 0) ? lifts.reduce((sum, one) => sum + one, 0) : 0;
  return { date, count, tier: tierOf(average), number: levelNumber(average), sym: symmetryOf(levels), rated: rated.length, untrained: all.length - rated.length, low, lifts, total, kg, shownKg: weighed, times: total && kg ? (total / kg).toFixed(1) : '', dots: total && kg ? dotsOf(total, kg, state.body?.sex) : 0 };
};
const growNow = (date) => {
  const weighed = Object.keys(state.body?.log || {}).length ? bodyweightOn(date) : 0; /* once you've said one, each day shows the bodyweight it was scored at */
  /* a friend's days are only the ones that set a best, so their count would mislead */
  const count = asFriend ? '' : `Day ${growDays().indexOf(date) + 1}`;
  return strengthNow(growLevels(date), growLifts(date), weighed, DAY_FORMAT_YEAR.format(parseIso(date)).replace(',', ''), count);
};
/* Today, from what the page already worked out (no per-day pass): the same numbers as the clock's last day. */
const todayNow = () => {
  const day = todayIso(), weighed = Object.keys(state.body?.log || {}).length ? bodyweightOn(day) : 0;
  const lifts = SBD.map((name) => Math.round(bestBefore(name, addDays(day, 1), true)));
  return strengthNow({ ...(muscleLevels() || {}) }, lifts, weighed, 'Today', asFriend || !growDays().length ? '' : `Day ${growDays().length}`);
};
// One line under the level key (Marcus, 2 Dec): "Total Advanced 4.6 · Symmetry 85 · 99 kg · 194 cm (i)", all one size;
// with the clock open, that day's date above it. The (i) opens what they mean in place, like a muscle row: the big
// three and their total, bodyweight, × bodyweight and DOTS.
/* a phone too narrow for the whole line writes the level short ("Adv. 4.6"), as the muscle list does; checked before paint */
const fitSum = () => { for (const line of document.querySelectorAll('.sumLine')) { line.classList.remove('tight', 'tighter'); if (line.scrollWidth > line.clientWidth + 1) line.classList.add('tight'); if (line.scrollWidth > line.clientWidth + 1) line.classList.add('tighter'); } };
/* a narrower phone (375, 360, 320) then drops the last item (cm, or Recovery's sets) */
window.addEventListener('resize', () => requestAnimationFrame(fitSum));
/* Total and Symmetry as two cells under the muscle list, the body under them (Marcus, 2 Dec: "split those two, under
   Calves, 99 kg under that"; the line with its own (i) under the level key looked crooked). A tap on a cell opens what
   they mean, like a tap on a muscle; the level key keeps the only (i). Recovery has the same two cells. */
const sumCellsHtml = (cells, under) => `<div class="sumCells">${cells.map(([long, short, value, tier]) => `<p class="sumCell" data-action="sum-why" role="button" tabindex="0" aria-expanded="${Boolean(view.sumWhy)}"><span><span class="sumLabelLong">${long}</span><span class="sumLabelShort">${short}</span></span><b class="num"${tier ? ` data-tier="${tier}"` : ''}>${value}</b></p>`).join('')}</div><p class="sumUnder num">${under || '&nbsp;'}</p>`;
const strengthCells = (now) => {
  const cm = Number(state.body?.cm) || 0;
  const body = [now.kg ? `${Math.round(now.kg * 10) / 10} kg` : '', cm ? `${cm} cm` : ''].filter(Boolean).join(' · ');
  return sumCellsHtml([['Total', 'Total', `<span class="sumTier">${now.tier?.[3] || 'Beg.'} </span>${now.number}`, now.tier?.[2] || 'tierBeg'], ['Symmetry', 'Sym.', now.sym === null ? '–' : now.sym]], body);
};
const growNowHtml = (now, clock = false) => {
  const whose = asFriend ? `${(state.name || 'their').split(' ')[0]}'s` : 'your';
  const [squat, bench, dead] = now.lifts, cm = Number(state.body?.cm) || 0;
  const body = [now.kg ? `${Math.round(now.kg * 10) / 10} kg` : '', cm ? `${cm} cm` : ''].filter(Boolean);
  return `${clock ? `<p class="growNow"><span class="growDate">${now.date}</span></p>` : ''}
    <div class="sumWhy${view.sumWhy ? ' on' : ''}"><div class="sumWhyIn">
      <p class="sumRow"><span>Total</span><b class="num">${now.tier?.[1] || 'Beginner'} ${now.number}</b></p>
      <p class="sumNote">The average level of all 15 muscles. One not logged yet counts as Beginner 1.0${now.untrained ? ` (${now.untrained} here)` : ''}.</p>
      ${`<p class="sumRow"><span>Symmetry</span><b class="num">${now.sym === null ? '–' : `${now.sym} of 100`}</b></p>
      <p class="sumNote">How even ${whose} logged muscles are. 100 means every one at the same level; each muscle's distance from the average takes points off, as a share of that average. Muscles not logged yet (–) are left out, so they never lower it; it needs three.${now.low.length ? ` Furthest below: ${now.low.join(', ')}.` : ''}</p>`}
      <p class="sumRow"><span>Squat · Bench · Deadlift</span><b class="num">${squat || '–'} · ${bench || '–'} · ${dead || '–'}${now.total ? ` = ${now.total} kg` : ''}</b></p>
      <p class="sumNote">The best e1RM of each${clock ? ', up to this day' : ''}.</p>
      <p class="sumRow"><span>Over bodyweight</span><b class="num">${now.kg && now.times ? `${now.times}× · DOTS ${now.dots}` : '–'}</b></p>
      <p class="sumNote">The total over bodyweight, and DOTS: the score powerlifting meets use to compare totals across bodyweights.</p>
    </div></div>`;
};
// The clock in the figure's own buttons (Marcus, 30 Nov: "closer to the anatomy, and in it"): on Trends and Home it opens
// the days under the figure, and in full screen it opens them along the bottom, over the big figure.
const GROW_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3.5 4.5v4h4"/><path d="M12 7.5V12l3 2"/></svg>';
const growTool = () => (['trends', 'home', 'friend'].includes(view.route) && view.muscleMode === 'strength' && state.body?.kg && state.body?.sex && growDays().length > 1 ? `<button class="iconBtn b3dTool${growOn() || time ? ' on' : ''}" data-action="grow-open" aria-pressed="${growOn() || Boolean(time)}" aria-label="${growOn() || time ? 'Back to today' : 'See how you grew'}">${GROW_ICON}</button>` : '');
const growPanel = () => {
  const open = growOn();
  /* the clock in the figure's buttons opens and closes it; no text button (Marcus, 1 Dec: "the clock is enough") */
  const button = '';
  if (!open) return `<div class="grow growToday"><div class="growStats">${growNowHtml(todayNow())}</div></div>`;
  const days = growDays();
  const date = growDate();
  const { days: volumes, all: lifted, steps } = calendarDays();
  const exodiaDays = new Set(asFriend ? [] : exodiaHistory().days || []) /* a friend's old days hold only their bests */, changes = growChanges();
  const weeks = [];
  for (let week = growMonday(days[0]); week <= days.at(-1); week = addDays(week, 7)) weeks.push(week);
  /* weeks still to come fill the space right of the line, faint (Marcus, 1 Dec: "don't waste space") */
  for (let more = 0; more < GROW_AHEAD; more += 1) weeks.push(addDays(weeks.at(-1), 7));
  const columns = weeks.map((week, index) => {
    const start = parseIso(week);
    /* the first week's label gives way when the next week already starts a month ("Oct 25" ran into "Nov") */
    const newMonth = index === 0 ? !(weeks[1] && parseIso(weeks[1]).getMonth() !== start.getMonth()) : parseIso(weeks[index - 1]).getMonth() !== start.getMonth();
    const month = newMonth ? (start.getMonth() === 0 || index === 0 ? `${CAL_MONTHS[start.getMonth()]} ${week.slice(2, 4)}` : CAL_MONTHS[start.getMonth()]) : '';
    return `<span class="calMonth">${month}</span>${[0, 1, 2, 3, 4, 5, 6].map((offset) => {
      const day = addDays(week, offset);
      const logged = volumes.get(day);
      if (day > todayIso()) return '<i class="calDay ahead"></i>';
      const visit = !logged && day >= days[0] ? visitOf(day) : null;
      if (visit) return `<button class="calDay shade${lifted.has(day) ? stepOf(lifted.get(day).volume, steps) : visitShade(visit)} visit${changes.has(day) ? ' grew' : ''}" data-action="grow-day" data-date="${day}" aria-label="${dayLabel(day)}, gym visit"></button>`;
      if (!logged || day < days[0] || day > days.at(-1)) return '<i class="calDay"></i>';
      const shade = logged.volume > steps[2] ? 4 : logged.volume > steps[1] ? 3 : logged.volume > steps[0] ? 2 : 1;
      // As Every session draws them (PR blue, Exodia outlined), and a dot on the days your anatomy changed.
      const hit = exodiaDays.has(day), grew = changes.has(day);
      return `<button class="calDay ${hit ? 'exodia' : `shade${shade}${logged.pr ? ' pr' : ''}`}${grew ? ' grew' : ''}" data-action="grow-day" data-date="${day}" aria-label="${dayLabel(day)}${logged.pr ? ', PR' : ''}${grew ? ', your anatomy changed' : ''}"></button>`;
    }).join('')}`;
  }).join('');
  return `${button}<div class="grow${view.growEnter ? ' enter' : ''}${view.body3dOpen ? ' overFull' : ''}">
    <div class="growStats">${growNowHtml(growNow(date), true)}</div>
    <div class="growStrip"><div class="growScroll"><div class="calGrid growGrid" role="group" aria-label="Training days, first on the left; scroll to see your anatomy on each day">${columns}<i class="growPick" aria-hidden="true"></i></div></div><i class="growHead" aria-hidden="true"></i></div>
    <p class="calKey growKey"><i class="calDay pr calKeyPr"></i><span>PR</span><i class="calDay exodia calKeyPr"></i><span>Exodia</span><i class="calDay shade2 grew calKeyPr"></i><span>Anatomy changed</span></p>
  </div>`;
};
// The day under the clay line: the last training day up to the end of the week the line sits on. The strip has half
// its width of space at each end, so the first and the last week can both come under the line.
let growAim = null; /* a day tapped or stepped to: kept while its week is under the line */
const growAt = (scroll) => {
  const days = growDays();
  /* the week under the line, to its Sunday: the strip snaps to week centres, so a day inside the week never picks (2 Dec: Fri-Sun couldn't be chosen) */
  const until = addDays(growMonday(days[0]), Math.floor(Math.max(0, scroll.scrollLeft) / GROW_COL) * 7 + 6);
  if (growAim && growAim <= until && growAim > addDays(until, -7) && days.includes(growAim)) return growAim;
  return days.filter((day) => day <= until).at(-1) || days[0];
};
const growScrollTo = (scroll, date, smooth = false) => {
  growAim = date;
  /* a tap or arrow shows its day at once: when the strip is already on that week, no scroll comes to show it */
  if (smooth) growShow(date);
  const offset = daysBetween(growMonday(growDays()[0]), date);
  scroll.scrollTo({ left: Math.floor(offset / 7) * GROW_COL + GROW_COL / 2, behavior: smooth ? 'smooth' : 'instant' });
};
// The picked day's clay ring is one element that slides (a transform only), so moving it never restyles the grid.
const growPickMove = (panel, date) => {
  const ring = panel.querySelector('.growPick');
  const grid = panel.querySelector('.growGrid');
  if (!ring || !grid) return;
  const offset = daysBetween(growMonday(growDays()[0]), date);
  ring.style.transform = `translate(${(parseFloat(grid.style.paddingLeft) || 0) + Math.floor(offset / 7) * GROW_COL}px, ${17 + (offset % 7) * GROW_COL}px)`;
};
// A new day: the figure glides there, the list and the numbers follow; nothing else on the page redraws.
let growPrevMuscles = null, growShownAt = 0;
const growShow = (date) => {
  if (!growOn() || (date === growDate() && view.growShown === date)) return;
  view.growDate = date;
  view.growShown = date;
  const panel = document.querySelector('.grow');
  if (!panel) return;
  /* in place, text and colours only: rebuilding the rows on every frame of a scroll cost frames on a slow phone */
  const now = growNow(date);
  panel.querySelector('.growStats').innerHTML = growNowHtml(now, true);
  const cells = document.querySelector('.muscles .sumCells');
  if (cells) { cells.nextElementSibling?.remove(); cells.outerHTML = strengthCells(now); }
  growPickMove(panel, date);
  growRowsSoon();
  growBodySoon(date);
};
// The 3D body follows at most every 110 ms while the days move, and always lands on the day you stop at; the date,
// numbers and ring follow every frame (Marcus, 1 Dec: still laggy on the phone, should feel like the iOS alarm wheel).
let growBodyAt = 0, growBodyTimer = 0;
const growBodySoon = (date) => {
  clearTimeout(growBodyTimer);
  const wait = 110 - (performance.now() - growBodyAt);
  if (wait > 0) { growBodyTimer = setTimeout(() => growHere(() => growBody(view.growDate || date)), wait); return; }
  growBody(date);
};
// On the figure of the page: beside Home that is the one on the right. True when it is someone else than it showed.
const growShown = (person, fade) => {
  const sig = JSON.stringify([person]), beside = !view.body3dOpen && bodyBeside && document.querySelector('[data-beside]');
  if (!body3d || sig === (beside ? besideSig[1] : body3dSig)) return false;
  if (beside) besideSig[1] = sig; else body3dSig = sig;
  (beside ? bodyBeside : body3d).setPeople([person], { fade });
  return true;
};
const growBody = (date) => {
  if (!growOn() || !document.querySelector('.grow .growStrip')) return; /* left the page or closed the clock meanwhile */
  growBodyAt = performance.now();
  const person = growPerson(date);
  if (body3d) {
    // Only the muscles morph to their new size and colour (no recolour sweep), so a fast swipe stays smooth.
    if (growShown(person, 300)) growPrevMuscles = person.muscles;
  }
};
// The list catches up where you stop (150 ms after the last change): the figure, the numbers and the calendar follow
// every frame, and rewriting 15 rows while the strip moves cost frames on a slow phone (4x CPU test).
let growRowsTimer = 0;
const growRowsSoon = () => {
  clearTimeout(growRowsTimer);
  growRowsTimer = setTimeout(() => growHere(() => { if (growOn()) growRows(growDate()); }), 150);
};
const growRows = (date) => {
  const levels = growLevels(date);
  document.querySelectorAll('.muscles.growing .muscleRow').forEach((row) => {
    const level = levels[row.dataset.muscle] || 0;
    const tier = tierOf(level);
    const tierWord = row.querySelector('.tierWord');
    /* not logged yet on that day: muted with a dash, as today shows it */
    row.classList.toggle('muted', !tier);
    if (!tier) { row.style.removeProperty('--rowc'); row.querySelector('.muscleSwatch').className = 'muscleSwatch tierNone'; tierWord.title = ''; tierWord.textContent = '–'; return; }
    row.style.setProperty('--rowc', TIER_COLOURS[tier[2]]);
    row.querySelector('.muscleSwatch').className = `muscleSwatch ${tier[2]}`;
    if (!tierWord.querySelector('.tierNum')) tierWord.innerHTML = '<span class="tierLong"></span><span class="tierShort"></span> <span class="tierNum"></span>';
    tierWord.title = tier[1];
    tierWord.querySelector('.tierLong').textContent = tier[1];
    tierWord.querySelector('.tierShort').textContent = tier[3];
    tierWord.querySelector('.tierNum').textContent = levelNumber(level);
  });
};
let growTick = 0;
let growBound = null;
let growDrag = null;
window.addEventListener('pointermove', (event) => {
  if (!growDrag || !growDrag.scroll.isConnected) return;
  const dx = event.clientX - growDrag.x;
  if (Math.abs(dx) > 3) growDrag.moved = true;
  if (growDrag.moved) growDrag.scroll.classList.add('dragged'); /* follows the mouse; it settles on a day when let go */
  if (growDrag.moved) growDrag.scroll.scrollLeft = growDrag.left - dx;
});
window.addEventListener('pointerup', () => {
  /* a drag that moved is not a tap on the day it ends on */
  if (growDrag?.moved) { const { scroll } = growDrag, eat = (event) => { event.preventDefault(); event.stopPropagation(); }; scroll.addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => scroll.removeEventListener('click', eat, true), 0); }
  growDrag?.scroll.classList.remove('dragged');
  growDrag = null;
});
// The row of friends in Train together is dragged with the mouse the same way (Marcus, 25 Dec: scrolling friends on the computer).
document.addEventListener('pointerdown', (event) => {
  const scroll = event.pointerType === 'mouse' && event.button === 0 && event.target.closest('.tgWho, .wnScroll');
  if (scroll) growDrag = { scroll, x: event.clientX, left: scroll.scrollLeft, moved: false };
});
document.addEventListener('dragstart', (event) => { if (event.target.closest?.('.tgWho, .wnScroll')) event.preventDefault(); });
// On a Mac (Marcus, 30 Nov: "quite hard to scroll"): a trackpad swipe is never quite level, so over a strip of days any
// swipe moves the days, up/down as much as sideways, and a mouse wheel does too. At either end it lets the page scroll on.
const sideways = (strip, scroll) => strip?.addEventListener('wheel', (event) => {
  if (event.ctrlKey) return; /* pinch to zoom */
  const delta = (Math.abs(event.deltaX) >= Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * (event.deltaMode === 1 ? 16 : 1);
  const end = scroll.scrollWidth - scroll.clientWidth;
  if (!delta || (delta < 0 && scroll.scrollLeft <= 0) || (delta > 0 && scroll.scrollLeft >= end - 1)) return;
  event.preventDefault();
  scroll.scrollLeft += delta;
}, { passive: false });
// After each redraw: the strip opens on the picked day under the line, and scrolling or dragging it picks the day.
const placeGrow = () => {
  fitSum();
  document.documentElement.classList.toggle('growFull', Boolean(document.querySelector('.grow.overFull')));
  const scroll = document.querySelector('.growScroll');
  if (!scroll || scroll === growBound) return;
  growBound = scroll;
  view.growEnter = false;
  const grid = scroll.querySelector('.growGrid');
  grid.style.paddingLeft = `${Math.round(scroll.clientWidth / 2)}px`;
  /* one week more on the right, so even a Sunday at the very end can come under the line */
  grid.style.paddingRight = `${Math.max(0, Math.round(scroll.clientWidth / 2) + GROW_COL - GROW_AHEAD * GROW_COL)}px`;
  view.growShown = growDate();
  growScrollTo(scroll, growDate());
  growPickMove(scroll.closest('.grow'), growDate());
  scroll.addEventListener('scroll', () => {
    if (growTick) return;
    growTick = requestAnimationFrame(() => {
      growTick = 0;
      if (scroll.isConnected) growHere(() => growShow(growAt(scroll)));
    });
  }, { passive: true });
  sideways(scroll.closest('.growStrip'), scroll);
  // The finger's own move ticks each new day (a scroll alone may not be allowed to tick on an iPhone).
  let touchDay = null;
  scroll.addEventListener('touchmove', () => { const day = growHere(() => growAt(scroll)); if (day !== touchDay) { if (touchDay) buzz(4); touchDay = day; } }, { passive: true });
  scroll.addEventListener('touchend', () => { touchDay = null; }, { passive: true });
  // A mouse drags the strip like a finger (a phone and a trackpad scroll it themselves).
  scroll.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button === 0) growDrag = { scroll, x: event.clientX, left: scroll.scrollLeft, moved: false };
  });
  growHere(growBuildSoon); /* every day, in the background, a few milliseconds at a time */
};
// The clock opens and closes the strip in place: the rows, the strip and the figure change, and nothing else on the
// page is drawn again (Marcus, 1 Dec: the clock couldn't be tapped for lag; redrawing all of Trends took most of it).
const growToggleInPlace = () => {
  lastPageHtml = ''; /* the page changes by hand here: the next redraw puts it on screen again */
  const muscles = document.querySelector('.muscles'), list = muscles?.querySelector('.muscleList');
  if (!muscles || !list || view.muscleMode !== 'strength' || !state.body?.kg) return false;
  view.growOpen = growOn() ? null : growKey();
  view.growEnter = Boolean(view.growOpen);
  view.growDate = null;
  growPrevMuscles = null;
  view.body3dGlide = true;
  const open = growOn();
  muscles.classList.toggle('growing', open);
  document.querySelector('.grow')?.remove();
  (muscles.parentElement.querySelector(':scope > .anatomyFoot') || muscles).insertAdjacentHTML('afterend', growPanel());
  for (const button of document.querySelectorAll('[data-action="grow-open"]')) { button.classList.toggle('on', open); button.setAttribute('aria-pressed', String(open)); button.setAttribute('aria-label', open ? 'Back to today' : 'See how you grew'); }
  list.innerHTML = nervesRow() + strengthRows(open ? growLevels(growDate()) : muscleLevels());
  const person = open ? growPerson(growDate()) : body3dPerson('me', state.name || '', state.body?.cm, strengthColour, strengthLabel);
  growShown(person, 500);
  placeGrow();
  return true;
};
// Recovery's two lines in the same place and size as Strength's, so switching never moves the page: how many muscles are
// recovered and recovering, and the working sets of the last 7 days.
const recoveryNowHtml = (load) => {
  const steps = MUSCLES.map(([key]) => recoveryStep(load, key)).filter(Boolean);
  const recovered = steps.filter((step) => step === 'recov1').length, recovering = steps.length - recovered;
  const sets = Math.round(Object.values(load.sets || {}).reduce((sum, count) => sum + count, 0));
  return sumCellsHtml([['Recovered', 'Fresh', recovered, 'tierNov'], ['Recovering', 'Recov.', recovering, 'tierAdv']], `${sets} sets in 7 days`);
};
const recoverySays = (load, key) => { const left = daysLeft(load, key); return left ? `About ${left} ${left === 1 ? 'day' : 'days'} until recovered` : lastTrained()[key] ? 'Recovered' : 'Not trained yet'; };
const setsSays = (load, key) => `${Math.round(load.sets[key])} sets in the last 7 days`;
const renderMuscles = () => {
  const load = muscleLoad();
  const levels = view.muscleMode === 'strength' ? muscleLevels() : null;
  const toggle = `<div class="segment full anatomySwitch" role="group" aria-label="Anatomy">${[['strength', 'Strength'], ['recovery', 'Recovery']].map(([mode, label]) => `<button class="segmentOption" data-action="muscle-mode" data-mode="${mode}" aria-pressed="${(view.muscleMode || 'strength') === mode}">${label}</button>`).join('')}<i class="segmentKnob${view.muscleMode === 'recovery' ? ' on' : ''}" aria-hidden="true"></i></div>`;
  if (view.muscleMode === 'strength') {
    const growing = levels && growOn();
    const shown = growing ? growLevels(growDate()) : levels;
    const me = timePerson() || (growing ? growPerson(growDate()) : body3dPerson('me', state.name || '', state.body?.cm, strengthColour, strengthLabel));
    return `${toggle}
    ${levels ? `<div class="muscles${view.musclePick ? ' picking' : ''}${body3dOn() ? ' has3d' : ''}${growing ? ' growing' : ''}">${body3dSlot('one', [me], '') || ''}
      <div class="muscleList">${nervesRow()}${strengthRows(shown)}${strengthCells(growing ? growNow(growDate()) : todayNow())}</div>
    </div>
    <div class="anatomyFoot">${levelKey('body')}</div>
    ${growPanel()}`
    : `${asFriend ? '' : bodyForm('Add your bodyweight to see your strength across your anatomy')}<div class="muscles emptyLevels">
      <div class="muscleList">${MUSCLES.map(([, label]) => `<div class="muscleRow muted"><i class="muscleSwatch tierNone"></i><span>${label}</span><span class="num tierWord">–</span></div>`).join('')}</div>
    </div>`}`;
  }
  return `${toggle}
    <div class="muscles${view.musclePick ? ' picking' : ''}${body3dOn() ? ' has3d' : ''}">${body3dSlot('one', [timePerson() || body3dPerson('me', state.name || '', state.body?.cm, recoveryColour(load), recoveryLabel)], '') || ''}
      <div class="muscleList">${nervesRow()}${MUSCLES.map(([key, label]) => {
        const last = lastTrained()[key];
        const step = recoveryStep(load, key);
        return `<div class="muscleRow${last ? '' : ' muted'}${view.musclePick === key ? ' picked' : ''}"${RECOVERY_HEX[step] ? ` style="--rowc:${RECOVERY_HEX[step]}"` : ''} data-action="pick-muscle" data-muscle="${key}" role="button" tabindex="0" title="${recoverySays(load, key)} · ${setsSays(load, key)}"><i class="muscleSwatch ${step || 'tierNone'}"></i><span>${label}</span><span class="num">${trainedWhen(last)}</span></div>`;
      }).join('')}${recoveryNowHtml(load)}</div>
    </div>
    <div class="anatomyFoot"><div class="levelKeyBox"><p class="levelKey recovKey"><span>Just trained</span><i class="muscleSwatch recov4"></i><i class="muscleSwatch recov3"></i><i class="muscleSwatch recov2"></i><i class="muscleSwatch recov1"></i><span>Recovered</span></p></div></div>`;
};

// Days in the range where this lift set a PR (a heavier single or a new estimated max).
const prCount = (name, since) => remember(`prCount|${name}|${since}`, () => prCountFresh(name, since)); /* the same until your log changes */
const prCountFresh = (name, since) => state.sessions.filter((session) => session.date >= since && session.exercises.some((exercise) => countsFor(name).includes(exercise.name) && validSets(exercise).some((set) => prKind(name, session.date, set)))).length;

// A blank start still shows the real charts and lifts, just with nothing in them yet.
const emptyLift = (name) => `<section class="card"><div class="head"><span class="headName">${esc(name)}</span><span class="meta num">–</span></div><p class="summary">No sessions yet</p></section>`;

// Inside the trend card, right under the chart: one list of your lifts. Squat, Bench and Deadlift first, then the rest
// by when you last did them. Tap one and the chart above shows it; that one is marked in clay ("On chart").
// Six show at first, "Show all" opens the rest. Weights are the heaviest you lifted, in kg, with the reps.
const LIFT_ORDER = ['Squat', 'Bench Press', 'Deadlift'];
// Three fixed columns, so weights, "kg" and "× reps" line up from row to row.
const liftKg = (name) => remember(`liftKg|${name}`, () => liftKgFresh(name)); /* kept until the log changes: every set there is was read again at each tap in Trends */
const liftKgFresh = (name) => {
  const held = longestHold(name), lifted = heaviestLifted(name);
  if (held) return `<span class="liftNum num">${holdTime(held.sec)}</span><span class="liftUnit"></span><span class="liftReps num"></span>`;
  return `<span class="liftNum num">${lifted ? lifted.kg : '–'}</span><span class="liftUnit">${lifted ? 'kg' : ''}</span><span class="liftReps num">${lifted ? `× ${lifted.reps}` : ''}</span>`;
};
const liftPicker = (big, rest) => {
  const current = view.trendOpen;
  const all = [...LIFT_ORDER.filter((name) => big.includes(name)), ...rest];
  const first = 6;
  const visible = view.trendMore || all.length <= first ? all : [...all.slice(0, first), ...(all.indexOf(current) >= first ? [current] : [])];
  const sum = totalNow(); /* above squat (Marcus, 28 Dec): what you really lifted, and apart from it what your sets add up to */
  const total = sum.expected ? `<button class="liftItem" data-action="pick-trend" data-name="${TOTAL}" aria-pressed="${current === TOTAL}"><span class="liftDot" aria-hidden="true"></span><span class="liftItemName"><span class="liftItemText">${TOTAL}</span><small class="liftCount num">est. ${sum.expected} kg</small></span>${current === TOTAL ? '<span class="onChart">On chart</span>' : ''}<span class="liftItemBest"><span class="liftNum num">${sum.actual || '–'}</span><span class="liftUnit">${sum.actual ? 'kg' : ''}</span><span class="liftReps"></span></span></button>` : '';
  return `<p class="liftHead"${shown?.room ? ` style="margin-top: ${shown.room}px"` : ''}><span>Your lifts · best set</span><span class="liftHint">Tap one to see its trend</span></p><div class="liftList">${total}${visible.map((name, index) => `<button class="liftItem" data-action="pick-trend" data-name="${esc(name)}"${index >= 3 ? ' data-scroll="1"' : ''} aria-pressed="${current === name}"><span class="liftDot" aria-hidden="true"></span><span class="liftItemName"><span class="liftItemText">${esc(name)}</span><small class="liftCount num">${liftDays(name)} ${liftDays(name) === 1 ? "session" : "sessions"}</small></span>${current === name ? '<span class="onChart">On chart</span>' : ''}<span class="liftItemBest">${liftKg(name)}</span></button>`).join('')}</div>
    ${all.length > first ? `<button class="liftExpand" data-action="trend-more" aria-expanded="${Boolean(view.trendMore)}">${view.trendMore ? 'Show fewer' : `Show all ${all.length} lifts`}${ICONS.chev}</button>` : ''}`;
};

// Your SBD total in the empty corner beside the title: heaviest real singles of squat, bench and deadlift added up,
// and the total your best estimated maxes add up to. Shown once all three lifts have numbers.
const SBD = ['Squat', 'Bench Press', 'Deadlift'];
const TOTAL = 'Total';
const rangeChips = () => [[90, '3M'], [180, '6M'], [365, '1Y'], [0, 'All']].map(([days, label]) => `<button class="chip" data-action="range" data-days="${days}" aria-pressed="${view.range === days}"><span class="chipFace">${label}</span></button>`).join('');
const totalNow = () => {
  const singles = SBD.map((name) => singleBefore(name, '9999-12-31')), estimates = SBD.map((name) => bestOverall(name)), whole = estimates.every((value) => value > 0);
  return { singles, estimates, actual: whole && singles.every((value) => value > 0) ? Math.round(singles.reduce((sum, value) => sum + value, 0)) : 0, expected: whole ? Math.round(estimates.reduce((sum, value) => sum + value, 0)) : 0 };
};
// The days your total went up, from the first day all three had been done: the heaviest real singles added up, and the best e1RMs.
const totalRows = () => remember('totalRows', () => {
  const real = [0, 0, 0], est = [0, 0, 0], rows = [], sum = (list) => list.reduce((all, value) => all + value, 0);
  for (const session of [...state.sessions].sort((first, second) => first.date.localeCompare(second.date))) {
    for (const exercise of session.exercises) {
      const at = SBD.findIndex((name) => countsFor(name).includes(exercise.name));
      if (at < 0) continue;
      est[at] = Math.max(est[at], topEstimate(exercise));
      real[at] = Math.max(real[at], ...validSets(exercise).filter((set) => !set.warmup && Number(set.reps) === 1).map((set) => Number(set.kg)));
    }
    if (est.some((value) => !(value > 0))) continue;
    const lifted = real.every((value) => value > 0) ? sum(real) : 0, estimate = sum(est), last = rows.at(-1);
    if (last && lifted <= last.lifted && Math.round(estimate * 10) <= Math.round(last.estimate * 10)) continue;
    rows.push({ date: session.date, lifted, estimate, real: [...real], rose: !last || Math.round(estimate * 10) > Math.round(last.estimate * 10) });
  }
  if (rows.length <= 36) return rows;
  const months = new Map(); /* too many dots to tap: how each month ended, as for a lift */
  for (const row of rows) { const month = row.date.slice(0, 7), was = months.get(month); months.set(month, { ...row, rose: row.rose || Boolean(was?.rose) }); }
  return [...months.values()];
});
// Its level, from Strength Level's own table for the three added up, by e1RM as every lift's.
const totalLevel = () => {
  const body = state.body, marks = standardAt(STANDARDS.total[body.sex], body.kg), parts = ['squat', 'bench-press', 'deadlift'].map((key) => liftByKey(key)?.result.ever || 0);
  const value = parts.every((kg) => kg > 0) ? parts.reduce((sum, kg) => sum + kg, 0) : 0, score = levelScore(value, marks);
  return value ? { lift: { key: 'total', label: TOTAL }, result: { marks, ever: value, everScore: score, best: { value } }, next: Math.floor(score) + 1 } : null;
};
/* Total, a plank: nothing to say about how near your best you are. On the computer the line keeps its room, or the whole chart jumps 40 points
   up and down as the mouse goes over the lifts (Marcus, 28 Dec: "makes stuff jump around randomly") */
const nowNone = () => (desktopQuery.matches ? '<div class="nowBest" aria-hidden="true"><p>&nbsp;</p><div class="nowBar none"></div></div>' : '');
const totalCard = () => {
  const { singles, actual, expected } = totalNow(), all = totalRows(), since = addDays(todayIso(), -view.range), rows = all.filter((row) => view.range === 0 || row.date >= since), last = all.at(-1);
  const says = (row) => `${row.lifted ? `<span class="nw">${round(row.lifted)} kg</span> · ` : ''}e1RM ${Math.round(row.estimate)} kg${row.lifted ? ` · S ${round(row.real[0])}, B ${round(row.real[1])}, D ${round(row.real[2])}` : ''}`;
  return `<section class="card open" data-trend="${TOTAL}">
      <p class="head trendHead"><span class="headName">${TOTAL}</span></p>
        <div class="tiles">
          <div class="tile"><p class="tileValue num">${actual || '–'}<small>${actual ? ' kg' : ''}</small></p><p class="tileLabel">Really lifted</p><p class="tileSub">1RMs added up</p></div>
          <div class="tile"><p class="tileValue num">${expected}<small> kg</small></p><p class="tileLabel">e1RM ${infoButton()}</p><p class="tileSub">Estimates added up</p></div>
          <div class="tile totalOf num">${SBD.map((name, index) => `<p><span>${name === 'Bench Press' ? 'Bench' : name}</span><b>${singles[index] ? round(singles[index]) : '–'}</b></p>`).join('')}</div>
        </div>
        ${nowNone()}
        ${view.info ? ESTIMATE_INFO : ''}
        <div class="chartHead">
          <p class="chartTitle">Trend</p>
          ${rangeChips()}
        </div>
        ${rows.length ? kgChart(rows, liftNextOf(TOTAL), ['Really lifted', 'e1RM'], says, (row) => `${round(row.lifted)} kg`) : last ? emptyChart('new total', all.map((row) => ({ date: row.date, value: row.estimate }))) : ''}
        ${liftNext(TOTAL)}
    </section>`;
};
const sbdTotal = () => {
  const { singles, estimates, actual, expected } = totalNow();
  if (!expected) return '';
  const detail = SBD.map((name, index) => `${name} ${singles[index] ? round(singles[index]) : '–'} (est. ${Math.round(estimates[index])})`).join(', ');
  return `<p class="sbdTotal num" title="${esc(detail)}"><span class="sbdLabel">SBD total</span><b>${actual ? `${actual} kg` : '–'}</b><span class="sbdEst">est. ${expected} kg</span></p>`;
};
// side: the same Trends on the computer's right side, beside Home (09-strength.js). There everything stands under each
// other as on the phone; the page itself has the last parts on its right.
/* the lift you look at, with the list to pick another; the mouse on one shows it (43-shows.js) */
const trendList = () => {
  const history = new Map();
  for (const session of [...state.sessions].sort((first, second) => first.date.localeCompare(second.date))) {
    for (const exercise of session.exercises) {
      if (validSets(exercise).length === 0) continue;
      if (!history.has(exercise.name)) history.set(exercise.name, []);
      history.get(exercise.name).push({ date: session.date, value: topEstimate(exercise), sets: validSets(exercise) });
    }
  }
  // Harder variants also draw on their main lift's chart (a paused 130 × 2 is a bench point); one point per day.
  for (const [main, variants] of Object.entries(HARDER_VARIANTS)) {
    const points = [main, ...variants].flatMap((name) => history.get(name) || []);
    if (!variants.some((name) => history.has(name))) continue;
    const byDate = new Map();
    for (const point of points) {
      const day = byDate.get(point.date);
      byDate.set(point.date, day ? { date: point.date, value: Math.max(day.value, point.value), sets: [...day.sets, ...point.sets] } : point);
    }
    history.set(main, [...byDate.values()].sort((first, second) => first.date.localeCompare(second.date)));
  }
  const names = [...history.keys()].sort((first, second) => history.get(second).at(-1).date.localeCompare(history.get(first).at(-1).date));
  const big = BIG_THREE.filter((name) => history.has(name));
  const rest = names.filter((name) => !big.includes(name));
  /* nothing picked yet: Total, the first row (Marcus, 1 Jan: "obviously change it to total"); without all three lifts, the first of them you have */
  const hasTotal = totalNow().expected > 0;
  if (!(hasTotal && view.trendOpen === TOTAL) && !history.has(view.trendOpen) && names.length) view.trendOpen = hasTotal ? TOTAL : ['Squat', 'Bench Press', 'Deadlift'].find((name) => big.includes(name)) || names[0];
  const total = view.trendOpen === TOTAL;
  const card = (name) => {
    const all = history.get(name);
    const open = view.trendOpen === name;
    const best = bestOverall(name);
    const since = addDays(todayIso(), -view.range);
    const points = all.filter((point) => view.range === 0 || point.date >= since);
    const lifted = heaviestLifted(name);
    const last = all.at(-1);
    const lastPr = bestPr(name, last.date, last.sets), lastTop = lastPr?.kind === 'max' ? lastPr.set : bestSet({}, { name, sets: last.sets });
    const held = longestHold(name), heldLast = held && longestHold(name, state.sessions.filter((session) => session.date === last.date)); /* a hold has a time, never kg, reps or an e1RM */
    return `<section class="card${open ? ' open' : ''}" data-trend="${esc(name)}">
      <p class="head trendHead"><span class="headName">${esc(name)}</span></p>
      ${open ? `
        ${held ? `<div class="tiles">
          <div class="tile"><p class="tileValue num">${holdTime(held.sec)}</p><p class="tileLabel">Longest hold</p><p class="tileSub">All time</p></div>
          ${heldLast ? `<button class="tile" data-action="jump-session" data-date="${last.date}" aria-label="Latest, ${holdTime(heldLast.sec)}, open ${dayLabel(last.date)}"><p class="tileValue num">${holdTime(heldLast.sec)}</p><p class="tileLabel">Latest</p><p class="tileSub">${dayLabel(last.date)}</p></button>` : ''}
        </div>` : `<div class="tiles">
          <div class="tile"><p class="tileValue num">${lifted ? lifted.kg : '–'}<small>${lifted ? ` × ${lifted.reps}` : ''}</small></p><p class="tileLabel">Best lifted</p><p class="tileSub">All time</p></div>
          <div class="tile"><p class="tileValue num">${Math.round(best)}<small> kg</small></p><p class="tileLabel">e1RM ${infoButton()}</p><p class="tileSub">All time</p></div>
          <button class="tile" data-action="jump-session" data-date="${last.date}" aria-label="Latest top set ${lastTop.kg} × ${lastTop.reps}, open ${dayLabel(last.date)}"><p class="tileValue num">${lastTop.kg}<small> × ${lastTop.reps}</small></p><p class="tileLabel">Latest top set</p><p class="tileSub">${dayLabel(last.date)}</p></button>
        </div>`}
        ${nowLine(name) || nowNone()}
        ${view.info ? ESTIMATE_INFO : ''}
        <div class="chartHead">
          <p class="chartTitle">Trend <span class="chartPrs">${prCount(name, view.range ? since : '') || 'No'} ${prCount(name, view.range ? since : '') === 1 ? 'PR' : 'PRs'}</span></p>
          ${rangeChips()}
        </div>
        ${points.length ? chartFor(points, liftNextOf(name)) : emptyChart(name, all)}
        ${liftNext(name)}
` : `<p class="summary num">${all.length} ${all.length === 1 ? 'session' : 'sessions'} · last ${dayLabel(last.date)}</p>`}
    </section>`;
  };
  return names.length ? `<div class="list">${(total ? totalCard() : card(view.trendOpen)).replace(/<\/section>\s*$/, `${liftPicker(big, rest)}</section>`)}</div>` : `<p class="section">Big 3</p><div class="list">${BIG_THREE.map(emptyLift).join('')}</div>`;
};
const renderTrends = (side = false) => {
  const phoneWay = side || !desktopQuery.matches;
  return `${side ? '<div class="trendsPage trendsSide">' : '<main class="page trendsPage">'}
    ${side ? '<h2 class="title">Trends</h2>' : `<p class="eyebrow">${todayLine()}</p>
    <div class="titleRow"><h1 class="title">Trends</h1>${sbdTotal()}</div>`}
    ${trendList()}
    ${side && view.route === 'friend' ? '' : renderMuscles()/* a friend's page has one anatomy: theirs */}
    ${phoneWay ? `${renderStrength()}${renderVolume()}` : ''}
    ${side && ['friend', 'together'].includes(view.route) ? '' : renderCalendar(side)/* these pages have their own days to pick */}
    ${phoneWay ? renderImpressive() : ''}
  ${side ? '</div>' : '</main>'}`;
};

const rawDetails = (raw) => {
  if (!raw) return '';
  let pretty = raw;
  try {
    pretty = JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    // keep the raw text as it is
  }
  return `<details class="rawBox"><summary>Raw command</summary><pre class="raw">${esc(pretty)}</pre></details>`;
};

const OFF_LINE = /^(Not logged|Didn't understand)/;
const CHAT_TIME = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }); /* kept: making one per line was a quarter of opening the box */
const chatStamp = (at, before) => {
  const time = CHAT_TIME.format(new Date(at));
  const day = isoDate(new Date(at));
  if (!before || isoDate(new Date(before)) !== day) return `${dayLabel(day)} · ${time}`;
  return at - before > 1800000 ? time : '';
};

// Who read a message (see the note inside).
const engineName = (engine) => {
  if (!engine) return '';
  // Marcus sees the real model ("Gemini 3.5 Flash-Lite"); friends see the same model under Exodia's name ("Exodia 3.5
  // Flash-Lite"), so a friend's screenshot still says which one handled it.
  const brand = (name) => (view.isAdmin ? name : 'Exodia');
  if (engine === 'phone') return view.isAdmin ? 'the phone, no AI' : 'Exodia';
  if (engine === 'claude') return view.isAdmin ? 'Claude' : 'Exodia Sonnet';
  if (engine === 'add') return 'Exodia import';
  const gemini = engine.match(/^gemini-(.+?)(-lite)?$/);
  return gemini ? `${brand('Gemini')} ${gemini[1].split('-').map((part) => (/^\d/.test(part) ? part : part[0].toUpperCase() + part.slice(1))).join(' ')}${gemini[2] ? '-Lite' : ''}` : view.isAdmin ? engine : 'Exodia';
};
// What you once said, tapped (Marcus, 27 Dec: "clicking on an old prompt, you should get options"): one place for the Log,
// the panel over the box, Feedback and your /admin requests, so it works the same wherever your words stand.
/* The words to use again: what was typed, without the "Fix: " a correction gets; a bodyweight stands in the log as "93 kg". */
const saidWords = (entry) => {
  const said = String(entry.said || '').replace(/^(Fix: )+/, '').replace(/\u{1F4CE} /gu, '');
  return said === 'Voice note' || said === VOICE_WAIT ? '' : /^[\d.,]+ kg$/.test(said) && /^Bodyweight /.test([].concat(entry.did || '')[0] || '') ? `bw ${said.replace(/ kg$/, '')}` : said;
};
/* Only your words themselves can be done again: an import's line is a file's name or the start of a long text. */
const saidAgain = (entry) => Boolean(!entry.manual && !OFF_LINE.test(entry.did?.[0] || '') && (entry.by || entry.raw || howAnswer(saidWords(entry))));
const SAID_FROM = { log: () => state.log, run: () => state.claudeRuns, feedback: () => state.feedback };
const saidEntry = (target) => (SAID_FROM[target.dataset.from]?.() || []).find((entry) => entry.at === Number(target.dataset.at));
const saidBubble = (entry, from, html) => {
  if (!entry.at || (!saidWords(entry) && !entry.voiceId)) return `<div class="bubbleIn">${html}</div>`;
  const key = `${from}${entry.at}`, open = view.saidOpen === key, act = (name, words) => `<button class="textBtn" data-action="said-${name}" data-from="${from}" data-at="${entry.at}">${words}</button>`;
  return `<button class="bubbleIn" data-action="said-open" data-from="${from}" data-at="${entry.at}" aria-expanded="${open}">${html}</button>${open ? `<div class="noteActs saidActs">${act('copy', 'Copy')}${from === 'log' && !entry.manual ? act('edit', 'Edit') : ''}${act('box', 'Put in box')}${from === 'log' && saidAgain(entry) ? act('again', 'Do it again') : ''}</div>` : ''}`;
};
const chatEntry = ({ at, stamp, who, said, heard, voice, did, raw, by, fixIndex: index, voiceId, compact, manual, theirs, laterId, fresh }) => {
  const fixIndex = manual ? undefined : index;
  const handled = engineName(by || (raw && /"engine":"([^"]+)"/.exec(raw)?.[1]) || '');
  const lines = [].concat(did);
  const failed = OFF_LINE.test(lines[0] || '');
  const off = lines.some((line) => OFF_LINE.test(line));
  // A voice note says so on top, with what was heard under it, so a failed one still shows the words.
  const spoken = voice || (heard && heard === said) || (voiceId && said !== 'Voice note');
  const youSaid = `${spoken ? '<span class="bubbleKind">Voice note</span>' : ''}${saidHtml(said)}${heard && heard !== said ? `<span class="bubbleHeard">Heard: ${esc(heard)}</span>` : ''}${off && fixIndex !== undefined ? `<span class="bubbleHint">${failed ? 'Didn’t go through' : 'Partly logged'} · tap to edit</span>` : ''}`;
  // In Admin, other people's messages sit on the left under their own name, so they never look like Marcus's.
  return `<div class="chatItem${off ? ' off' : ''}${theirs ? ' theirs' : ''}${fresh ? ' fresh' : ''}">
  ${theirs ? `${stamp ? `<p class="chatTime">${stamp}</p>` : ''}<p class="chatWho">${esc(who || 'Someone')}</p>` : stamp || who ? `<p class="chatTime">${[stamp, who && esc(who)].filter(Boolean).join(' · ')}</p>` : ''}
  ${index === undefined ? `<div class="bubbleIn">${youSaid}</div>` : saidBubble({ at, said, did: lines, raw, by, manual, voiceId }, 'log', youSaid)}
  <div class="bubbleOut"><p>${laterId && laterJobs().some((job) => job.id === laterId) ? `<span class="ghostText">${esc(lines.join(' · '))}</span>` : esc(lines.join(' · '))}</p>${handled ? `<p class="handledBy">${failed ? `Tried by ${esc(handled)}${/Didn.t understand|Nothing to log/.test(lines.join(' ')) && !/phone|import/.test(handled) ? ` · ${view.isAdmin ? 'needs a stronger model' : 'needs a stronger Exodia, Marcus can turn one on'}` : ''}` : `Handled by ${esc(handled)}`}</p>` : ''}${compact ? '' : rawDetails(raw)}${voiceId ? `<button class="textBtn" data-action="retry-voice" data-voice="${voiceId}">Try again</button>` : failed && fixIndex !== undefined && said !== 'Voice note' ? `<button class="textBtn" data-action="retry-said" data-index="${fixIndex}">Try again</button>` : ''}${failed && fixIndex !== undefined && /Didn't understand/.test(lines[0]) && said.split(/\s+/).length >= 8 ? `<button class="textBtn" data-action="said-feedback" data-index="${fixIndex}">Send as feedback</button>` : ''}${failed && fixIndex !== undefined && view.isAdmin && said !== 'Voice note' ? `<button class="textBtn" data-action="said-builder" data-index="${fixIndex}">Ask Exodia builder</button>` : ''}${theirs && view.isAdmin && at && said && said !== 'Voice note' && (failed || !lines.some(Boolean) || /"(error|unclear)"/.test(raw || '')) ? ((state.claudeRuns || []).some((run) => run.fixFor === `${who}|${at}`) ? '<p class="handledBy">Sent to Exodia builder</p>' : `<button class="textBtn" data-action="fix-for" data-who="${esc(who)}" data-said="${esc(said)}" data-did="${esc(lines.join(' · ') || 'nothing logged')}" data-at="${at}">Fix it</button>`) : ''}</div>
</div>`;
};

const chatList = (entries, compact) => entries.map(({ entry, index }, position) => chatEntry({ ...entry, stamp: chatStamp(entry.at, entries[position - 1]?.entry.at), fixIndex: index, compact, fresh: !freshShown.has(entry.at) && Date.now() - entry.at < 4000 && freshShown.add(entry.at) })).join('');
// A reply slides in once, the first time it is drawn; redraws after that leave it still.
const freshShown = new Set();

// Messages that added or changed a lift: its name is in what was logged (raw) or in the reply.
const logMatchesLift = (entry, name) => [entry.raw || '', ...entry.did].some((text) => text.toLowerCase().includes(name.toLowerCase()));
const logMatchesDay = (entry, date) => (entry.raw || '').includes(date) || entry.did.some((line) => line.includes(dayLabel(date)));

const renderDayNow = (date) => {
  const session = sessionFor(date);
  return `<section class="card dayNow">
    <p class="dayNowTitle">${dayLabel(date)} right now</p>
    ${session ? `${session.exercises.map((exercise) => `<div class="dayNowRow"><span class="dayNowName">${esc(exercise.name)}</span><span class="dayNowSets num">${exercise.sets.map((set) => `${set.kg}×${set.reps}${set.rpe ? ` @${set.rpe}` : ''}${set.warmup ? ' w' : ''}`).join(' · ')}</span></div>`).join('')}${cardioParts(session).map((part) => `<div class="dayNowRow"><span class="dayNowName">${esc(part.name)}</span><span class="dayNowSets num">${cardioAmount(part)}</span></div>`).join('')}${accessoriesOf(session) ? `<div class="dayNowRow"><span class="dayNowName">Accessories</span><span class="dayNowSets num">${humanMinutes(accessoriesOf(session))}</span></div>` : ''}${session.label ? `<div class="dayNowRow"><span class="dayNowName">Name</span><span class="dayNowSets">${esc(session.label)}</span></div>` : ''}` : '<p class="empty" style="margin:6px 0">Nothing logged on this day.</p>'}
    <p class="dayNowHint">Say or type what's wrong. Changes go to this day.</p>
  </section>`;
};

const renderLog = () => `<main class="page">
    <p class="eyebrow">What you said, and what Exodia did</p>
    <h1 class="title">Log</h1>
    ${view.logDate || view.logLift ? `<p class="logFilter">Showing ${view.logLift ? `messages about ${esc(view.logLift)}` : dayLabel(view.logDate)}<button class="textBtn" data-action="log-all">Show all</button></p>` : ''}
    <div class="chat">${chatList((state.log || []).map((entry, index) => ({ entry, index })).filter(({ entry }) => (!view.logDate || logMatchesDay(entry, view.logDate)) && (!view.logLift || logMatchesLift(entry, view.logLift))).reverse(), false) || '<p class="empty">Say or type something in the box below and it shows up here.</p>'}</div>
  ${view.logDate ? renderDayNow(view.logDate) : ''}
  </main>`;


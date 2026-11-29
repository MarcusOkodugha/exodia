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
  biceps: { 'pull-ups': 0.6, 'bent-over-row': 0.4 },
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
// The five level colours from theme.css (SVG gradients and the 3D body need the values themselves).
const TIER_VARS = { tierBeg: '--levelBeginner', tierNov: '--levelNovice', tierInt: '--levelIntermediate', tierAdv: '--levelAdvanced', tierElite: '--levelElite' };
const TIER_COLOURS = {};
const readTierColours = () => Object.assign(TIER_COLOURS, { tierBeg: themeColour('--levelBeginner', '#BDB7AA'), tierNov: themeColour('--levelNovice', '#A9C4A6'), tierInt: themeColour('--levelIntermediate', '#A88FB5'), tierAdv: themeColour('--levelAdvanced', CLAY_HEX), tierElite: themeColour('--levelElite', '#7CA3DD') });
readTierColours();
/* a strength level's finish on the 3D body (dev colours): 1 titanium, 2 chrome */
const levelFinish = (level) => look.finish?.[TIER_VARS[tierOf(level)?.[2]]] || 0;
// The level key, the same under the anatomy and under the strength web: the level's number in its colour, then its name.
// Tap a level (or the i) for what each level means; it opens under the key that was tapped.
const levelKey = (where) => {
  const open = view.levelInfo?.where === where ? view.levelInfo.level : null;
  const keys = [['tierBeg', 'Beginner'], ['tierNov', 'Novice'], ['tierInt', 'Intermediate'], ['tierAdv', 'Advanced'], ['tierElite', 'Elite']];
  return `<div class="levelKeyBox"><p class="levelKey">${keys.map(([tier, name], index) => `<button class="levelKeyItem" data-action="level-info" data-where="${where}" data-level="${index + 1}" aria-pressed="${open === index + 1}"><b class="${tier}">${index + 1}</b>${name}</button>`).join('')}<button class="infoBtn" data-action="level-info" data-where="${where}" data-level="0" aria-expanded="${open !== null}" aria-label="What the levels mean">i</button></p></div>
    ${open === null ? '' : `<div class="levelInfo${view.levelInfoEnter ? ' enter' : ''}" role="note"><p class="levelInfoIntro">The share of people who log this lift on Strength Level that each level beats, at your bodyweight and sex. They train and track their lifts; it is not everyone at a gym.</p>
      <div class="levelRows">${keys.map(([tier, name], index) => `<p class="levelRow${open === index + 1 ? ' on' : ''}"><b class="${tier}">${index + 1}</b><span class="levelName">${name}</span><span class="levelBeats num">Beats ${Math.round(LEVEL_BEATS[index] * 100)}%</span></p>`).join('')}</div>
      <p class="levelInfoNote">6.4 million checked lifts, 2015–2026. Past Elite, Exodia counts raw meet results instead (OpenPowerlifting).</p>${where === 'body' ? `
      <p class="levelInfoNote">Myology after Anatomy of Strength Training by Pat Manocchia. 3D atlas: Z-Anatomy and BodyParts3D, CC BY-SA 4.0.</p>` : ''}</div>`}`;
};
const STRENGTH_TIERS = [[5, 'Elite', 'tierElite', 'Elite'], [4, 'Advanced', 'tierAdv', 'Adv.'], [3, 'Intermediate', 'tierInt', 'Int.'], [2, 'Novice', 'tierNov', 'Nov.'], [0.01, 'Beginner', 'tierBeg', 'Beg.']];
const muscleLevels = () => {
  const body = state.body;
  if (!body?.kg || !body?.sex) return null;
  const scores = Object.fromEntries([...WEB_LIFTS, ...MUSCLE_ONLY_LIFTS(), ...OTHER_LIFTS.filter((lift) => Object.values(MUSCLE_LIFTS).some((lifts) => lift.key in lifts))].map((lift) => {
    const result = liftStrength(lift, body);
    return [lift.key, result.everScore || 0];
  }));
  // A muscle's main lift (the biggest share: deadlift for the lower back) proves its level, and a weaker lift that
  // also trains it never pulls it below that (Marcus, 15 Nov: rows must not take a 300 kg deadlift's lower back
  // from Elite). Other lifts can still lift it higher through the weighted mix.
  return Object.fromEntries(MUSCLES.map(([key]) => {
    const all = Object.entries(MUSCLE_LIFTS[key] || {});
    const parts = all.filter(([lift]) => scores[lift] > 0);
    const weight = parts.reduce((sum, [, share]) => sum + share, 0);
    const mix = weight ? parts.reduce((sum, [lift, share]) => sum + scores[lift] * share, 0) / weight : 0;
    const top = Math.max(0, ...all.map(([, share]) => share));
    const main = Math.max(0, ...all.filter(([, share]) => share === top).map(([lift]) => scores[lift] || 0));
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
// The muscles on the back of the figure (as body3d.js has them), to turn it round for one picked from the list.
const BACK_MUSCLES = new Set(['rearDelts', 'traps', 'upperBack', 'lowerBack', 'triceps', 'glutes', 'hamstrings', 'calves']);
let body3dWaited = false;
const RECOVERY_HEX = { recov4: themeColour('--recoveryJustTrained', CLAY_HEX), recov3: themeColour('--recoveryRecovering', '#E2AF9C'), recov2: themeColour('--recoveryNearlyThere', '#D2DFCE'), recov1: themeColour('--recoveryRecovered', '#6F9B6A') };
// Low Data Mode no longer swaps the 3D body for the old flat one (Marcus, 15 Nov: never show the flat figure); the model
// downloads once and is kept on the phone.
const body3dOn = () => featureOn('body3d') && body3dState !== 'failed';
const reducedData = () => Boolean(navigator.connection?.saveData);
const body3dPick = (key, index = 0) => {
  if (view.route === 'together' && view.together?.picking && key) {
    const plan = togetherPlan();
    if (plan) {
      togetherMuscle(plan, key, index === Math.max(0, view.squadMe ?? 0));
      return;
    }
  }
  pickMuscle(key && view.musclePick !== key ? key : null);
};
// The GPU dropped the figure and never gave it back: start over (the flat figures show while it loads again).
const body3dLost = () => {
  body3d?.destroy();
  body3d = null;
  body3dState = 'idle';
  body3dSig = '';
  body3dModeSig = '';
  body3dLookSig = '';
  render();
};
// Picking muscles for a plan. On yourself: a muscle nobody has yet is added for everyone; one you have is left out
// just for you while others still train it (an injury), or taken off when you were the only one; tapping a muscle
// you left out brings it back. On a friend's figure: added or taken off for everyone.
const togetherMuscle = (plan, key, mine) => {
  // Nothing picked yet: start from the day's usual muscles (pull: back, rear delts, biceps…), not from nothing.
  const all = plan.muscles?.length ? plan.muscles : [...(KIND_MUSCLES[plan.kind] || [])];
  const me = plan.members.find((member) => member.me) || {};
  const skip = me.skip || [];
  const othersHave = plan.members.some((member) => !member.me && !(member.skip || []).includes(key));
  if (mine && skip.includes(key)) {
    me.skip = skip.filter((muscle) => muscle !== key);
    togetherSend({ action: 'skip', muscles: me.skip });
  } else if (mine && all.includes(key) && othersHave) {
    me.skip = [...skip, key];
    togetherSend({ action: 'skip', muscles: me.skip });
  } else {
    plan.muscles = all.includes(key) ? all.filter((muscle) => muscle !== key) : [...all, key];
    togetherSend({ action: 'muscles', muscles: plan.muscles });
  }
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
  body3dState = 'loading';
  // A retry asks for a fresh copy: a browser can keep a module that failed to load as failed.
  import(body3dTries ? `/body3d.js?try=${body3dTries}` : '/body3d.js')
    .then(({ createBodyView }) => createBodyView({ sizing: 'strong', info: body3dInfo, onRow: squadNamesFollow, onPick: body3dPick, onLost: body3dLost, onWho: (link) => { location.hash = link; }, onExpand: () => { view.body3dOpen = true; render(); }, onMiss: () => viewBack(), onCollapse: () => { view.body3dOpen = false; viewBack(); if (aura) aura.look = null; if (view.route === 'together' && view.musclePick) pickMuscle(null); if (view.together?.picking) view.together.picking = false; render(); }, names: Object.fromEntries(MUSCLES) }))
    .then((made) => {
      body3d = made;
      body3dState = 'ready';
      prepareBodies();
      // Built in the background while no page shows a figure (Home on the phone): nothing to redraw yet.
      if (document.querySelector('[data-body3d]') || view.body3dOpen) render();
    })
    .catch(() => {
      // A download that dropped on open (bad signal, the phone waking up) tries again a few times before the page
      // settles without the body; a phone without WebGL ends up here too, after the last try.
      body3dTries += 1;
      body3dState = body3dTries < 4 ? 'idle' : 'failed';
      if (body3dState === 'idle') setTimeout(() => { if (body3dState === 'idle' && document.querySelector('[data-body3d]')) loadBody3d(); }, 3000 * body3dTries);
      else render();
    });
};
// A person as the 3D body wants them: each muscle's colour (strength level or recovery) and level (for its size).
// The Exodia mark on your own 3D head (Marcus, 15 Nov): only for strength, never for an Exodia hit. Clay when every
// muscle is Advanced or better, Exodia blue when every muscle is Elite.
const headMark = (levels) => {
  const known = Object.values(levels).filter(Boolean);
  if (known.length < 8) return null;
  return known.every((level) => level >= 5) ? 'blue' : known.every((level) => level >= 4) ? 'clay' : null;
};
// Level-up (Marcus, 15 Nov). When a muscle reaches a higher level colour than you have ever been shown, it plays once
// by itself on your Strength figure: the muscle builds up in its new colour, with a small "Lower back · Elite" in the
// corner of the figure while it plays, gone with the animation (Marcus, 19 Nov: shown once, never over and over, and
// nothing on the page moves). Until then the body keeps the old colour, so the change is seen as it happens.
// What you've been shown is saved on your account (state.levelsSeen, the highest level per muscle), so a phone and the
// computer never show the same one again, and a level that drops and comes back is not news. The first look only
// remembers the levels, so nobody opens to fifteen notices; a first level for a muscle is not a level-up either.
const TIER_RANK = { tierBeg: 1, tierNov: 2, tierInt: 3, tierAdv: 4, tierElite: 5 };
let levelUpBusy = false;
let levelUpPlaying = null; // the one on screen while its animation plays
const levelUps = () => {
  // A friend's figure (asPerson) is never news for you.
  if (typeof memoSaved === 'symbol' || view.sandbox || state.demo) return [];
  const levels = state.body?.kg && state.body?.sex ? muscleLevels() : null;
  if (!levels) return [];
  const now = Object.fromEntries(MUSCLES.map(([key]) => [key, TIER_RANK[tierOf(levels[key] || 0)?.[2]] || 0]));
  let seen = state.levelsSeen && Object.keys(state.levelsSeen).length ? state.levelsSeen : null;
  if (!seen) {
    // From before it was on the account: what this phone had seen, else today's levels with nothing to show.
    let local = null;
    try { local = JSON.parse(localStorage.getItem('exodia.tiers') || 'null'); } catch {}
    seen = Object.fromEntries(MUSCLES.map(([key]) => [key, Math.max(Number(local?.[key]) || 0, local ? 0 : now[key])]));
    state.levelsSeen = seen;
    queueMicrotask(save);
  }
  // A muscle getting its first level is not a level-up: it is simply remembered.
  const fresh = MUSCLES.filter(([key]) => !(seen[key] > 0) && now[key] > 0);
  if (fresh.length) {
    state.levelsSeen = { ...seen, ...Object.fromEntries(fresh.map(([key]) => [key, now[key]])) };
    seen = state.levelsSeen;
    queueMicrotask(save);
  }
  return MUSCLES.filter(([key]) => now[key] > seen[key]).map(([key]) => ({ key, from: seen[key] }));
};
const levelUpNotice = () => {
  const key = levelUpPlaying?.key;
  const tier = key && tierOf(muscleLevels()?.[key] || 0);
  const title = MUSCLES.find(([one]) => one === key)?.[1];
  if (!tier || !title) return '';
  // Fades in once; redraws while it plays leave it still.
  const enter = !levelUpPlaying.drawn;
  levelUpPlaying.drawn = true;
  return `<div class="lvlUp${enter ? ' enter' : ''}" role="status"><i class="muscleSwatch ${tier[2]}"></i><span>${title} · ${tier[1]}</span></div>`;
};
const playLevelUp = (key) => {
  if (levelUpBusy) return;
  const tier = tierOf(muscleLevels()?.[key] || 0);
  // Seen the moment it starts, on the account, so no device asks again.
  const seenNow = () => {
    state.levelsSeen = { ...(state.levelsSeen || {}), [key]: Math.max(Number(state.levelsSeen?.[key]) || 0, TIER_RANK[tier?.[2]] || 0) };
    save();
  };
  if (!tier || body3dState === 'failed') { seenNow(); render(); return; }
  if (body3dState !== 'ready' || !body3d) return; // still loading: it plays when the body is ready
  levelUpBusy = true;
  levelUpPlaying = levelUps().find((one) => one.key === key) || { key, from: (TIER_RANK[tier[2]] || 1) - 1 };
  seenNow();
  if (view.muscleMode !== 'strength' || view.musclePick) {
    view.muscleMode = 'strength';
    view.musclePick = null;
    try { localStorage.setItem('exodia.muscleMode', 'strength'); } catch {}
  }
  render();
  // Once, and at the latest after 6 s: a figure moved off screen mid-animation never held the colour back for good.
  let ended = false;
  const done = () => {
    if (ended) return;
    ended = true;
    const notice = document.querySelector('.lvlUp');
    const finish = () => { levelUpBusy = false; levelUpPlaying = null; render(); };
    if (notice) { notice.classList.add('out'); setTimeout(finish, 320); } else finish();
  };
  requestAnimationFrame(() => {
    document.querySelector('[data-body3d="one"]')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    body3d.levelUp(0, key, TIER_COLOURS[tier[2]], muscleLevels()[key]).then(done, done);
    setTimeout(done, 6000);
  });
};
const TIER_BY_RANK = Object.fromEntries(Object.entries(TIER_RANK).map(([name, rank]) => [rank, name]));
const body3dPerson = (id, name, cm, colours, labels = null, extra = {}) => {
  const levels = state.body?.kg && state.body?.sex ? muscleLevels() : {};
  // Your own Strength figure keeps a muscle in its old colour and size until its level-up has been played.
  const held = id === 'me' && colours === strengthColour && typeof memoSaved !== 'symbol' ? Object.fromEntries([...levelUps(), ...(levelUpPlaying ? [levelUpPlaying] : [])].map((one) => [one.key, one.from + 0.5])) : {};
  // The head mark is about strength, so it shows only on the Strength figure, never on Recovery or Train together.
  return { ...(extra.picks ? {} : { pickHas: true }), ...extra, ...(id === 'me' && colours === strengthColour ? { head: headMark(levels), headMark: 'crest' } : {}), id, name, heightCm: Number(cm) || null, kg: Number(state.body?.kg) || null, sex: state.body?.sex || null, muscles: Object.fromEntries(MUSCLES.map(([key, title]) => [key, { color: colours(key, held[key] || levels[key]) || null, level: held[key] || levels[key] || null, label: labels ? labels(key, title, levels[key]) : title, ...(colours === strengthColour && levelFinish(held[key] || levels[key]) ? { fin: levelFinish(held[key] || levels[key]) } : {}) }])) };
};
// The line under an opened figure: "Traps · Elite 5.4" in Strength, "Quads · 2 days ago" in Recovery.
const strengthLabel = (key, title, level) => (level ? `${title} · ${tierOf(level)?.[1] || ''} ${levelNumber(level)}` : title);
// The (i) next to a picked muscle in the opened Strength figure: which lifts set its level (each one's best set and
// level, the main lift first) and what the main lift needs for the next level at your bodyweight, sex and age.
const muscleWhy = (key) => {
  const body = state.body;
  const level = body?.kg && body?.sex ? muscleLevels()?.[key] || 0 : null;
  if (level === null || !MUSCLE_LIFTS[key]) return '';
  const all = [...WEB_LIFTS, ...MUSCLE_ONLY_LIFTS(), ...OTHER_LIFTS];
  const parts = Object.entries(MUSCLE_LIFTS[key]).sort((one, two) => two[1] - one[1]).map(([liftKey, share]) => {
    const lift = all.find((one) => one.key === liftKey);
    return lift && { lift, share, result: liftStrength(lift, body) };
  }).filter(Boolean);
  if (!parts.length) return '';
  const nameOf = (part) => part.result.best?.name || libraryEntry(part.lift.label)?.name || part.lift.label;
  const when = (date) => parseIso(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(date.slice(0, 4) === todayIso().slice(0, 4) ? {} : { year: 'numeric' }) });
  const tierBox = (score) => `<span class="b3iLevel"><i class="muscleSwatch ${tierOf(score)?.[2] || 'tierNone'}"></i>${levelWord(score)} ${levelNumber(score)}</span>`;
  const setLine = (part) => {
    const { best } = part.result;
    const [kg, reps] = [Number(best.set.kg) || 0, Number(best.set.reps)];
    if (part.lift.key === 'sit-ups' && best.weighted) return `${best.set.bodyweight ? 'Bodyweight' : `${kg} kg`} × ${reps}${reps > 1 ? ` → est. ${Math.round(estimate(kg, reps))} kg` : ''}`;
    if (part.lift.reps) return best.weighted ? `+${kg} kg × ${reps}` : `${reps} reps in one set`;
    return `${kg} × ${reps}${reps > 1 ? ` → est. ${Math.round(estimate(kg, reps))} kg` : ''}`;
  };
  const done = parts.filter((part) => part.result.everScore > 0);
  // Never trained (the see-through muscle): just which lifts rate it (Marcus, 29 Nov).
  if (!done.length) {
    const names = [...new Set(parts.map(nameOf))].slice(0, 3);
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names.at(-1)}` : names[0];
    return `<p class="b3iHead">Not rated yet</p><p class="b3iNext">${view.route === 'friend' ? `Rated from ${esc(list)}.` : `Log a set of ${esc(list)} to get your rating.`}</p>`;
  }
  const rows = done.map((part) => `<div class="b3iLift"><p class="b3iTop"><span class="b3iName">${esc(nameOf(part))}</span>${tierBox(part.result.everScore)}</p><p class="b3iSet num">${setLine(part)} · ${when(part.result.best.date)}</p></div>`).join('');
  // The main lift (the biggest share) alone is enough for the next level: a muscle never sits below its main lift.
  // Not done yet while one other lift is: that one carries the level on its own, so it's the one to name.
  const main = parts[0].result.everScore > 0 || done.length !== 1 ? parts[0] : done[0];
  const next = level < 1 ? 1 : Math.floor(level) + 1;
  const marks = main.result.marks || standardAt(STANDARDS[main.lift.key]?.[body.sex], body.kg);
  const age = ageFactor(body.age);
  const mark = marks?.[Math.min(5, next) - 1];
  const lower = nameOf(main).toLowerCase();
  const atBody = (target) => { const kg = Number(body.kg) || 0; for (let reps = 1; reps <= 60; reps += 1) if (estimate(kg, reps) >= target) return reps; return 0; };
  const needs = !mark ? '' : main.lift.key === 'sit-ups' && main.result.weighted
    ? `${lower} ${Math.ceil(mark)} kg est. 1RM${main.result.best?.set?.bodyweight && atBody(mark) ? `, about ${atBody(mark)} in one set at your bodyweight` : ''}`
    : main.lift.reps
    ? (main.result.weighted ? `${lower} with +${Math.ceil(mark)} kg` : `${Math.ceil(mark)} ${lower.endsWith('s') ? lower : `${lower}s`} in one set`)
    : `${lower} ${Math.round(mark / age)} kg 1RM, about ${Math.ceil(weightFor(mark / age, 5) / 2.5) * 2.5} × 5`;
  const who = `At ${round(Number(body.kg))} kg bodyweight, ${body.sex}${Number(body.age) ? `, ${Math.round(Number(body.age))}` : ''}.`;
  const nextLine = !needs ? '' : next > 5
    ? `<p class="b3iHead">Past Elite</p><p class="b3iNext">Elite is ${esc(needs)}.</p><p class="b3iSet">${who}</p>`
    : `<p class="b3iHead">Next: ${LEVELS[next - 1]} ${next}.0</p><p class="b3iNext">${esc(needs.charAt(0).toUpperCase() + needs.slice(1))}.</p><p class="b3iSet">${who}</p>`;
  return `<p class="b3iHead">${done.length > 1 ? 'Set by these lifts' : 'Set by'}</p>${rows || `<p class="b3iNext">No ${esc(lower)} logged yet.</p>`}${nextLine}`;
};
// Your own figure on Trends and Home, or a friend's on their page, read from their log, bodyweight, sex and age.
const body3dInfo = (key, index) => {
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
const MUSCLE_LATIN = { traps: 'Trapezius', shoulders: 'Front and side deltoid', rearDelts: 'Posterior deltoid', chest: 'Pectoralis major', upperBack: 'Latissimus, rhomboids', biceps: 'Biceps brachii', triceps: 'Triceps brachii', forearms: 'Brachioradialis', abs: 'Rectus abdominis', lowerBack: 'Erector spinae', glutes: 'Gluteus maximus', quads: 'Quadriceps femoris', adductors: 'Adductor magnus', hamstrings: 'Biceps femoris', calves: 'Gastrocnemius' };
// Computer, figure opened: the picked row in the list beside it opens downwards with the same explanation as the (i)
// on the phone, pushing the rows below down; picking another row or tapping away closes it again.
let b3dWhyKey = null;
const syncB3dWhy = () => {
  // The opened figure's list on the computer, or (Marcus, 29 Nov) the muscle list beside the figure on Trends and Home
  // before it's opened: a picked muscle always shows how its level is set and what the next level takes.
  const side = document.querySelector('.b3dList') || (['trends', 'home'].includes(view.route) && view.muscleMode === 'strength' ? document.querySelector('.muscles .muscleList') : null);
  if (!side) { b3dWhyKey = null; return; }
  const key = view.musclePick;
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
  const title = MUSCLES.find(([one]) => one === key)?.[1] || key;
  why.innerHTML = `<div class="b3dWhyIn">${wide ? `<p class="b3iTitle">${esc(title)}${MUSCLE_LATIN[key] ? ` <span>${MUSCLE_LATIN[key]}</span>` : ''}</p>` : ''}${html}</div>`;
  if (wide) wide.after(why); else row.after(why);
  if (!fresh) requestAnimationFrame(() => requestAnimationFrame(() => why.classList.add('on')));
};
const plainWhen = (date) => { const ago = daysBetween(date, todayIso()); return ago === 0 ? 'today' : ago === 1 ? 'yesterday' : `${ago} days ago`; };
const recoveryLabel = (key, title) => (lastTrained()[key] ? `${title} · ${plainWhen(lastTrained()[key])}` : title);
const strengthColour = (key, level) => (level ? TIER_COLOURS[tierOf(level)?.[2]] : null);
const recoveryColour = (load) => (key) => RECOVERY_HEX[recoveryStep(load, key)] || null;
// The place in the page: the flat figures stay inside until the 3D body is ready, at the same size, so nothing moves.
const body3dSlot = (kind, people, flat, mode = null) => {
  if (!body3dOn() || body3dWant) return null;
  loadBody3d();
  body3dWant = { people, mode, selected: view.route === 'together' && view.together?.picking ? null : view.musclePick || null };
  // Train together: fewer people stand taller; seven still fit side by side on a phone. The height never changes with a
  // switch (picking, what you train, strength): nothing on the page moves when you flick one (Marcus, 15 Nov). On the
  // computer there's room, so the figures are always as big as when picking.
  const tall = kind === 'squad' ? (desktopQuery.matches ? (people.length <= 4 ? 420 : 360) : people.length <= 2 ? 300 : people.length <= 4 ? 260 : 210) : 0;
  // Still loading: the slot stays empty at its full size (no flat figure that then swaps), and the body fades in.
  if (body3dState !== 'ready') body3dWaited = true;
  return `<div class="body3dSlot ${kind}" data-body3d="${kind}"${tall ? ` style="height:${tall}px"` : ''}>${kind === 'one' ? `<button class="iconBtn body3dExpand" data-action="body3d-expand" data-index="0" aria-label="Full screen">${ICONS.expand}</button>${['trends', 'friend'].includes(view.route) ? `<div class="b3dTools">${steerTools()}</div>` : ''}` : ''}</div>`;
};
const placeBody3d = () => {
  const want = body3dWant;
  body3dWant = null;
  const slot = document.querySelector('[data-body3d]');
  if (!body3d || !want || !slot) return;
  slot.querySelectorAll('.bodyFig').forEach((figure) => figure.remove());
  if (body3dWaited) {
    body3dWaited = false;
    slot.classList.add('b3dFade');
  }
  body3d.attach(slot);
  const lookSig = JSON.stringify(look);
  if (lookSig !== body3dLookSig) {
    body3dLookSig = lookSig;
    body3d.setLook({ plain: themeColour('--bodyPlain'), skin: themeColour('--bodySkin'), plainFin: look.finish?.['--bodyPlain'] || 0, skinFin: look.finish?.['--bodySkin'] || 0 });
  }
  const sig = JSON.stringify(want.people);
  if (sig !== body3dSig) {
    body3dSig = sig;
    body3d.setPeople(want.people, aura ? { fade: 600 } : undefined);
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
  body3d.setSelected(want.selected);
  // A level-up waiting: it plays by itself on your Strength figure, once.
  const next = view.route === 'trends' && slot.dataset.body3d === 'one' ? levelUps().at(-1) : null;
  if (next && !levelUpBusy) setTimeout(() => playLevelUp(next.key), 600);
  syncB3dList();
  // Picking muscles: the opened figure ends right above the muscle list, so the list never covers it.
  const pickPanel = document.querySelector('.pickPanel');
  if (pickPanel) document.body.style.setProperty('--pickH', `${pickPanel.offsetHeight}px`);
};
// Computer: with a figure opened full screen there's room beside it, so the same muscle list as before opening sits
// to its right (tap a row to pick that muscle, as on the page). Phone: the figure has the screen to itself.
const syncB3dList = () => {
  document.querySelector('.b3dList')?.remove();
  if (!desktopQuery.matches || !view.body3dOpen) return;
  const list = document.querySelector('.body3dHost')?.closest('.muscles')?.querySelector('.muscleList');
  if (!list) return;
  const side = document.createElement('div');
  side.className = 'b3dList';
  side.appendChild(list.cloneNode(true));
  document.body.appendChild(side);
  syncB3dWhy();
};
const renderMuscles = () => {
  const load = muscleLoad();
  const { sets } = load;
  const levels = view.muscleMode === 'strength' ? muscleLevels() : null;
  const toggle = `<div class="segment full anatomySwitch" role="group" aria-label="Anatomy">${[['strength', 'Strength'], ['recovery', 'Recovery']].map(([mode, label]) => `<button class="segmentOption" data-action="muscle-mode" data-mode="${mode}" aria-pressed="${(view.muscleMode || 'strength') === mode}">${label}</button>`).join('')}<i class="segmentKnob${view.muscleMode === 'recovery' ? ' on' : ''}" aria-hidden="true"></i></div>`;
  if (view.muscleMode === 'strength') {
    return `${toggle}
    ${levels ? `<div class="muscles${view.musclePick ? ' picking' : ''}${body3dOn() ? ' has3d' : ''}">${body3dSlot('one', [body3dPerson('me', state.name || '', state.body?.cm, strengthColour, strengthLabel)], '') || ''}${levelUpNotice()}
      <div class="muscleList">${MUSCLES.map(([key, label]) => {
        const tier = tierOf(levels[key] || 0);
        return `<div class="muscleRow${tier ? '' : ' muted'}${view.musclePick === key ? ' picked' : ''}"${tier ? ` style="--rowc:${TIER_COLOURS[tier[2]]}"` : ''} data-action="pick-muscle" data-muscle="${key}" role="button" tabindex="0"><i class="muscleSwatch ${tier ? tier[2] : 'tierNone'}"></i><span>${label}</span><span class="num tierWord" title="${tier ? tier[1] : ''}">${tier ? `<span class="tierLong">${tier[1]}</span><span class="tierShort">${tier[3]}</span> <span class="tierNum">${levelNumber(levels[key])}</span>` : '–'}</span></div>`;
      }).join('')}</div>
    </div>
    <div class="anatomyFoot">${levelKey('body')}</div>`
    : `${bodyForm('Add your bodyweight to see your strength across your anatomy')}<div class="muscles emptyLevels">
      <div class="muscleList">${MUSCLES.map(([, label]) => `<div class="muscleRow muted"><i class="muscleSwatch tierNone"></i><span>${label}</span><span class="num tierWord">–</span></div>`).join('')}</div>
    </div>`}`;
  }
  return `${toggle}
    <div class="muscles${view.musclePick ? ' picking' : ''}${body3dOn() ? ' has3d' : ''}">${body3dSlot('one', [body3dPerson('me', state.name || '', state.body?.cm, recoveryColour(load), recoveryLabel)], '') || ''}
      <div class="muscleList">${MUSCLES.map(([key, label]) => {
        const left = daysLeft(load, key);
        const last = lastTrained()[key];
        const step = recoveryStep(load, key);
        return `<div class="muscleRow${last ? '' : ' muted'}${view.musclePick === key ? ' picked' : ''}"${RECOVERY_HEX[step] ? ` style="--rowc:${RECOVERY_HEX[step]}"` : ''} data-action="pick-muscle" data-muscle="${key}" role="button" tabindex="0" title="${left ? `About ${left} ${left === 1 ? 'day' : 'days'} until recovered` : last ? 'Recovered' : 'Not trained yet'} · ${Math.round(sets[key])} sets in the last 7 days"><i class="muscleSwatch ${step || 'tierNone'}"></i><span>${label}</span><span class="num">${trainedWhen(last)}</span></div>`;
      }).join('')}</div>
    </div>
    <div class="anatomyFoot"><div class="levelKeyBox"><p class="levelKey recovKey"><span>Just trained</span><i class="muscleSwatch recov4"></i><i class="muscleSwatch recov3"></i><i class="muscleSwatch recov2"></i><i class="muscleSwatch recov1"></i><span>Recovered</span></p></div></div>`;
};

// Days in the range where this lift set a PR (a heavier single or a new estimated max).
const prCount = (name, since) => state.sessions.filter((session) => session.date >= since && session.exercises.some((exercise) => countsFor(name).includes(exercise.name) && validSets(exercise).some((set) => prKind(name, session.date, set)))).length;

// A blank start still shows the real charts and lifts, just with nothing in them yet.
const emptyLift = (name) => `<section class="card"><div class="head"><span class="headName">${esc(name)}</span><span class="meta num">–</span></div><p class="summary">No sessions yet</p></section>`;

// Inside the trend card, right under the chart: one list of your lifts. Squat, Bench and Deadlift first, then the rest
// by when you last did them. Tap one and the chart above shows it; that one is marked in clay ("On chart").
// Six show at first, "Show all" opens the rest. Weights are the heaviest you lifted, in kg, with the reps.
const LIFT_ORDER = ['Squat', 'Bench Press', 'Deadlift'];
// Three fixed columns, so weights, "kg" and "× reps" line up from row to row.
const liftKg = (name) => {
  const lifted = heaviestLifted(name);
  return `<span class="liftNum num">${lifted ? lifted.kg : '–'}</span><span class="liftUnit">${lifted ? 'kg' : ''}</span><span class="liftReps num">${lifted ? `× ${lifted.reps}` : ''}</span>`;
};
const liftPicker = (big, rest, history, action = 'pick-trend', current = view.trendOpen) => {
  const all = [...LIFT_ORDER.filter((name) => big.includes(name)), ...rest];
  const first = 6;
  const visible = view.trendMore || all.length <= first ? all : [...all.slice(0, first), ...(all.indexOf(current) >= first ? [current] : [])];
  return `${action === 'pick-trend' ? '<p class="liftHead"><span>Your lifts · best set</span><span class="liftHint">Tap one to see its trend</span></p>' : ''}<div class="liftList">${visible.map((name, index) => `<button class="liftItem" data-action="${action}" data-name="${esc(name)}"${index >= 3 ? ' data-scroll="1"' : ''} aria-pressed="${current === name}"><span class="liftDot" aria-hidden="true"></span><span class="liftItemName"><span class="liftItemText">${esc(name)}</span><small class="liftCount num">${liftDays(name)} ${liftDays(name) === 1 ? "session" : "sessions"}</small></span>${current === name ? '<span class="onChart">On chart</span>' : ''}<span class="liftItemBest">${liftKg(name)}</span></button>`).join('')}</div>
    ${all.length > first ? `<button class="liftExpand" data-action="trend-more" aria-expanded="${Boolean(view.trendMore)}">${view.trendMore ? 'Show fewer' : `Show all ${all.length} lifts`}${ICONS.chev}</button>` : ''}`;
};

// Your SBD total in the empty corner beside the title: heaviest real singles of squat, bench and deadlift added up,
// and the total your best estimated maxes add up to. Shown once all three lifts have numbers.
const SBD = ['Squat', 'Bench Press', 'Deadlift'];
const sbdTotal = () => {
  const singles = SBD.map((name) => singleBefore(name, '9999-12-31'));
  const estimates = SBD.map((name) => bestOverall(name));
  if (estimates.some((value) => !(value > 0))) return '';
  const actual = singles.every((value) => value > 0) ? Math.round(singles.reduce((sum, value) => sum + value, 0)) : 0;
  const expected = Math.round(estimates.reduce((sum, value) => sum + value, 0));
  const detail = SBD.map((name, index) => `${name} ${singles[index] ? round(singles[index]) : '–'} (est. ${Math.round(estimates[index])})`).join(', ');
  return `<p class="sbdTotal num" title="${esc(detail)}"><span class="sbdLabel">SBD total</span><b>${actual ? `${actual} kg` : '–'}</b><span class="sbdEst">est. ${expected} kg</span></p>`;
};
const renderTrends = () => {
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
  if (!history.has(view.trendOpen) && names.length) view.trendOpen = ['Squat', 'Bench Press', 'Deadlift'].find((name) => big.includes(name)) || names[0];
  const card = (name) => {
    const all = history.get(name);
    const open = view.trendOpen === name;
    const best = bestOverall(name);
    const since = addDays(todayIso(), -view.range);
    const points = all.filter((point) => view.range === 0 || point.date >= since);
    const lifted = heaviestLifted(name);
    const last = all.at(-1);
    const lastTop = last.sets.reduce((winner, set) => (!winner || Number(set.kg) > Number(winner.kg) || (Number(set.kg) === Number(winner.kg) && Number(set.reps) > Number(winner.reps)) || (Number(set.kg) === Number(winner.kg) && Number(set.reps) === Number(winner.reps) && Number(set.sec || 0) > Number(winner.sec || 0)) ? set : winner), null);
    return `<section class="card${open ? ' open' : ''}" data-trend="${esc(name)}">
      <p class="head trendHead"><span class="headName">${esc(name)}</span></p>
      ${open ? `
        <div class="tiles">
          <div class="tile"><p class="tileValue num">${lifted ? lifted.kg : '–'}<small>${lifted ? ` × ${lifted.reps}` : ''}</small></p><p class="tileLabel">Best lifted</p><p class="tileSub">All time</p></div>
          <div class="tile"><p class="tileValue num">${Math.round(best)}<small> kg</small></p><p class="tileLabel">Est. 1RM ${infoButton()}</p><p class="tileSub">All time</p></div>
          <button class="tile" data-action="jump-session" data-date="${last.date}" aria-label="Latest top set ${lastTop.kg} × ${lastTop.reps}, open ${dayLabel(last.date)}"><p class="tileValue num">${lastTop.kg}<small> × ${lastTop.reps}</small></p><p class="tileLabel">Latest top set</p><p class="tileSub">${dayLabel(last.date)}</p></button>
        </div>
        ${nowLine(name)}
        ${view.info ? ESTIMATE_INFO : ''}
        <div class="chartHead">
          <p class="chartTitle">Trend <span class="chartPrs">${prCount(name, view.range ? since : '') || 'No'} ${prCount(name, view.range ? since : '') === 1 ? 'PR' : 'PRs'}</span></p>
          ${[[90, '3M'], [180, '6M'], [365, '1Y'], [0, 'All']].map(([days, label]) => `<button class="chip" data-action="range" data-days="${days}" aria-pressed="${view.range === days}"><span class="chipFace">${label}</span></button>`).join('')}
        </div>
        ${points.length ? chartFor(points) : emptyChart(name, all)}
` : `<p class="summary num">${all.length} ${all.length === 1 ? 'session' : 'sessions'} · last ${dayLabel(last.date)}</p>`}
    </section>`;
  };
  return `<main class="page trendsPage">
    <p class="eyebrow">${todayLine()}</p>
    <div class="titleRow"><h1 class="title">Trends</h1>${sbdTotal()}</div>
    ${names.length ? `<div class="list">${card(view.trendOpen).replace(/<\/section>\s*$/, `${liftPicker(big, rest, history)}</section>`)}</div>` : `<p class="section">Big 3</p><div class="list">${BIG_THREE.map(emptyLift).join('')}</div>`}
    ${renderMuscles()}
    ${desktopQuery.matches ? '' : `${renderStrength()}${renderVolume()}`}
    ${renderCalendar()}
    ${desktopQuery.matches ? '' : renderImpressive()}
  </main>`;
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
const chatStamp = (at, before) => {
  const time = new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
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
  ${fixIndex === undefined ? `<div class="bubbleIn">${youSaid}</div>` : `<button class="bubbleIn" data-action="edit-said" data-index="${fixIndex}">${youSaid}</button>`}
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


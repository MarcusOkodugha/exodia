'use strict';
// Your training history: sets, bodyweight lifts, holds, PRs, Exodia pieces and hits, notes sent to the AI.

// The install file is only handed out once it can say whose log this is (start at /me/<key>): a home-screen app on
// iPhone gets its own empty storage, so one that started at / or /join opened a fresh, empty Exodia.
const pointManifest = () => {
  if (!syncState.profile) return;
  let manifest = document.querySelector('link[rel="manifest"]');
  if (!manifest) {
    manifest = document.createElement('link');
    manifest.rel = 'manifest';
    document.head.append(manifest);
  }
  manifest.href = `/manifest.webmanifest?k=${syncState.profile}`;
};
// Everyone gets the same orange app; drop the old blue look some browsers remembered.
const applyFlavor = () => {
  if (!state.flavor) return;
  delete state.flavor;
  writeLocal();
};

const joinProfile = async (key) => {
  if (key === syncState.profile) return true;
  // Example data never joins a real log: drop it first, or the join can't sync and Alex's days would merge in.
  if (state.demo) Object.assign(state, { sessions: [], name: '', bests: {}, demo: false });
  // One lifter's log never pours into another's. A log this phone already synced stays with its own profile (its last
  // edits are sent there first); only days that were never synced anywhere come along to the joined log.
  const ownLog = Boolean(syncState.profile && (syncState.cursor > 0 || Object.keys(syncState.synced || {}).length));
  if (ownLog) await syncNow().catch(() => false);
  const previous = { sessions: state.sessions, name: state.name, bests: state.bests, sync: syncState };
  // What comes along into the joined log: nothing when the old log lives on its own profile.
  const carried = ownLog ? { sessions: [], name: '', bests: {} } : previous;
  syncState = freshSync(key);
  state.sessions = [];
  state.name = '';
  state.bests = {};
  lastSaved = localJson();
  lastMeta = metaJson();
  if (!(await syncNow())) {
    syncState = previous.sync;
    state.sessions = previous.sessions;
    state.name = previous.name;
    state.bests = previous.bests;
    lastSaved = localJson();
    lastMeta = metaJson();
    return false;
  }
  for (const old of carried.sessions) {
    const session = sessionFor(old.date);
    if (!session) {
      state.sessions.push(old);
      continue;
    }
    for (const exercise of old.exercises) {
      if (!session.exercises.some((item) => item.name === exercise.name)) session.exercises.push(exercise);
    }
    session.cardio = Math.max(session.cardio || 0, old.cardio || 0);
  }
  if (!state.name && carried.name) state.name = carried.name;
  state.bests = { ...carried.bests, ...state.bests };
  save();
  pointManifest();
  return true;
};

/* Newest first. The order is kept and only worked out again when a day was added, removed, swapped or moved. */
let sortedFrom = [], sortedDates = [], sortedKept = [];
const sortedSessions = () => {
  const all = state.sessions;
  if (all.length !== sortedFrom.length || all.some((session, index) => session !== sortedFrom[index] || session.date !== sortedDates[index])) {
    sortedFrom = [...all];
    sortedDates = all.map((session) => session.date);
    sortedKept = [...all].sort((first, second) => second.date.localeCompare(first.date));
  }
  return [...sortedKept];
};
const sessionFor = (date) => state.sessions.find((session) => session.date === date);
const ensureSession = (date) => {
  let session = sessionFor(date);
  if (!session) {
    session = { date, exercises: [], cardio: 0 };
    state.sessions.push(session);
  }
  return session;
};
const validSets = (exercise) => exercise.sets.filter((set) => Number(set.kg) >= 0 && Number(set.reps) > 0 && set.kg !== '' && set.reps !== '');
// Volume counts bodyweight work at your bodyweight (+ what you added), and a hold as one rep for every 3 seconds.
const setTonnes = (name, set) => (shownBodyweight(name) || isHold(set) ? Number(set.kg || 0) + (Number(state.body?.kg) || 0) : Number(set.kg)) * (isHold(set) ? Math.round(Number(set.sec) / 3) : Number(set.reps));
const sessionVolume = (session) => session.exercises.reduce((sum, exercise) => sum + validSets(exercise).reduce((total, set) => total + setTonnes(exercise.name, set), 0), 0) + accessoryKg(session);
// What you lifted but never logged (Marcus, 29 Dec: "these are normal accessories when you put like 30 minutes accessories … add these to the
// tonnage of me", "I didn't have a log app then, but I did obviously lift a lot … Spread that over the other months so that my wrapped looks
// is proportionate for what I actually did"). Two parts, both only kg: the minutes of accessories on a day, and training days in the calendar
// from before the log. The numbers are nobody's but his, so they are not here: they come in a letter to his own user (25-travels.js); until then
// TONS_OWN takes them from his own sets. On any other user nothing of this counts. Only tonnes and the calendar's shades read it. It is never a set, so no PR, e1RM, level, recovery or
// Exodia knows of it, nothing in the log is changed, friends don't get it, and without TONS_OWN and the letter it is gone.
//   { from, before, like: [from, to], parts: { triceps, biceps, side, back } (kg in 30 minutes), share: [least, average, most] }
const TONS_KEY = () => `exodia.tons.${syncState?.profile || 'new'}`;
let tonsRead = null, tonsTurn = 0, tonsDays = null;
// Until the letter is there (Marcus, 29 Dec: "I didn't get my extra tons"), on his user: what he lifts himself says how heavy an accessory is.
const TONS_OWN = { from: '2026-01-01', before: '2026-10-01', like: ['2026-11-01', '2026-12-31'], share: [0.5, 0.7, 0.8] };
/* three sets of ten with the weight he usually works up to, from his own sets since October; one he never logged counts nothing */
const ownParts = () => Object.fromEntries(Object.keys(ACCESSORY).map((part) => {
  const tops = state.sessions.filter(({ date }) => date >= TONS_OWN.before).flatMap(({ exercises }) => exercises.filter(({ name }) => ACCESSORY[part](name) && !shownBodyweight(name) && !(part === 'side' && /machine/i.test(name))).map((exercise) => Math.max(0, ...validSets(exercise).map((set) => Number(set.kg))))).filter(Boolean).sort((one, two) => one - two);
  return [part, (tops[Math.floor(tops.length / 2)] || 0) * 30];
}));
const tonsRule = () => {
  if (asFriend || view.sandbox || view.preview || state.demo) return null;
  const key = `${TONS_KEY()}|${Boolean(view.isAdmin)}`;
  if (tonsRead?.key === key && (!tonsRead.own || (tonsRead.saved === lastSaved && tonsRead.count === state.sessions.length))) return tonsRead.rule;
  let rule = null; try { rule = JSON.parse(localStorage.getItem(TONS_KEY()) || 'null'); } catch { rule = null; }
  const own = !rule && Boolean(view.isAdmin);
  tonsRead = { key, own, saved: lastSaved, count: state.sessions.length, rule: own ? { ...TONS_OWN, parts: ownParts() } : rule }; tonsTurn += 1;
  return tonsRead.rule;
};
const tonsKeep = (rule) => {
  const key = TONS_KEY(), text = rule ? JSON.stringify(rule) : null;
  if (text === localStorage.getItem(key)) return false;
  if (text) localStorage.setItem(key, text); else localStorage.removeItem(key);
  tonsRead = null; return true;
};
/* an accessory you logged as sets that day is in the day already */
const ACCESSORY = {
  triceps: (name) => /tricep|push-?\s?down|skull|french press|kick-?back/i.test(name),
  biceps: (name) => /\bcurls?\b/i.test(name) && !/\b(leg|hamstring|nordic|wrist)\b/i.test(name),
  side: (name) => /(lateral|side) raises?/i.test(name),
  back: (name) => /\brows?\b|pull-?\s?downs?|(pull|chin)-?\s?ups?|pull-?\s?over/i.test(name) && !/upright/i.test(name),
};
const accessoryKg = (session) => {
  const rule = tonsRule(), minutes = rule && session.date >= rule.from ? Number(accessoriesOf(session)) || 0 : 0;
  if (!minutes) return 0;
  const done = session.exercises.filter((exercise) => validSets(exercise).length).map(({ name }) => name);
  return Object.entries(rule.parts).reduce((sum, [part, kg]) => sum + (done.some((name) => ACCESSORY[part]?.(name)) ? 0 : kg), 0) * minutes / 30;
};
// The training days from before the log: a share of your average day in the months you did log, more on a day marked harder, less on a
// light one, as the calendar shades it; a day that says nothing about it stands in the middle. All of them together come to the average share.
const NOT_LIFTED = /\b(run|ran|running|jog\w*|bik\w*|cycl\w*|ride|rode|spinning|walk\w*|hik\w*|swim\w*|cardio|football|soccer|padel|tennis|badminton|hockey|ski\w*|skat\w*|yoga|climb\w*|bouldering|golf|danc\w*|löp\w*|cykl\w*|cykel\w*|promenad\w*|fotboll\w*|sim\w*|vandr\w*)\b/i;
const LIFTED_TOO = /\b(bench|squats?|deadlifts?|press|lift\w*|strength|weights?|gym|chest|legs?|back|arms?|shoulders?|push|pull|upper|lower|full body|styrka|ben|bröst|rygg|armar|axlar)\b/i;
// A day that says what it was ("deadlift", 11 Feb) counts as that kind of day does now (Marcus, 29 Dec: "Then you can really extrapolate to
// what I did"); a kind with fewer than two days to go by, or a day that doesn't say, as the average day.
const DAY_KINDS = [/deadlift/i, /squat|\blegs?\b|leg press|\bben\b/i, /bench|chest|bröst/i, /overhead|shoulder|military|axlar/i, /\brows?\b|pull-?\s?(up|down)|\bback\b|rygg/i, /\barms?\b|curls?|tricep|bicep|armar/i];
const unloggedDays = () => {
  const rule = tonsRule();
  if (!rule?.like || !rule.share) return new Map();
  if (tonsDays?.rule === rule && tonsDays.visits === state.visits && tonsDays.saved === lastSaved && tonsDays.count === state.sessions.length) return tonsDays.days;
  const days = new Map(), plain = (session) => session.exercises.reduce((sum, exercise) => sum + validSets(exercise).filter((set) => !set.warmup).reduce((total, set) => total + Number(set.kg) * Number(set.reps), 0), 0);
  const model = state.sessions.filter((session) => session.date >= rule.like[0] && session.date <= rule.like[1] && gymDay(session)), average = model.length ? model.reduce((sum, session) => sum + plain(session) + accessoryKg(session), 0) / model.length : 0;
  const logged = new Set(state.sessions.filter((session) => session.cardio || session.exercises.some((exercise) => validSets(exercise).length)).map(({ date }) => date)), [least, middle, most] = rule.share;
  const named = new Map(state.sessions.filter(({ exercises }) => exercises.length).map(({ date, exercises }) => [date, exercises.map(({ name }) => name).join(' ')])); /* a day with a lift but no numbers */
  const list = [...new Set([...visitDates(), ...named.keys()])].filter((date) => date >= rule.from && date < rule.before && !logged.has(date)).map((date) => ({ date, visit: named.has(date) ? { ...visitOf(date), title: named.get(date) } : visitOf(date) })).filter(({ visit }) => visit && (!NOT_LIFTED.test(visit.title || '') || LIFTED_TOO.test(visit.title))).sort((one, two) => (one.date < two.date ? -1 : 1));
  const whole = (session) => plain(session) + accessoryKg(session), likes = DAY_KINDS.map((kind) => { const same = model.filter(({ exercises }) => exercises.some(({ name }) => kind.test(name))); return same.length > 1 ? same.reduce((sum, session) => sum + whole(session), 0) / same.length : 0; });
  const usual = ({ visit }) => likes[DAY_KINDS.findIndex((kind) => kind.test(visit.title || ''))] || average;
  const wish = ({ visit }) => (visit.level || visit.minutes ? least + (most - least) * (visitShade(visit) - 1) / 3 : (least + most) / 2), held = (one, more) => Math.min(most, Math.max(least, wish(one) + more));
  let low = least - most, high = most - least;
  for (let round = 0; round < 40 && list.length; round += 1) { const more = (low + high) / 2; if (list.reduce((sum, one) => sum + held(one, more), 0) / list.length < middle) low = more; else high = more; }
  if (average) for (const one of list) days.set(one.date, Math.round(usual(one) * held(one, high)));
  tonsTurn += 1; tonsDays = { rule, visits: state.visits, saved: lastSaved, count: state.sessions.length, days };
  return days;
};
const unloggedBetween = (from, to) => {
  if (!tonsRule()) return 0;
  let sum = 0;
  for (const session of state.sessions) if (session.date >= from && session.date <= to) sum += accessoryKg(session);
  for (const [date, kg] of unloggedDays()) if (date >= from && date <= to) sum += kg;
  return sum;
};
// Where the year's tonnes come from, under the total itself (Marcus, 29 Dec: "I've not seen your address and done the calculation"): only for him.
const tonsWhy = () => {
  const rule = tonsRule(); if (!rule) return '';
  const year = todayIso().slice(0, 4), of = state.sessions.filter(({ date }) => date.startsWith(year)), extra = of.map(accessoryKg).filter(Boolean), before = [...unloggedDays()].filter(([date]) => date.startsWith(year)).map(([, kg]) => kg);
  const sum = (list) => list.reduce((one, two) => one + two, 0), total = liftedBetween(`${year}-01-01`, todayIso()), added = sum(extra) + sum(before), many = (count) => `${count} ${count === 1 ? 'day' : 'days'}`;
  const each = (list) => (list.length ? `, ${tonnes(sum(list) / list.length)} each` : ''), row = (name, said, kg) => `<p class="sumRow"><span>${name}<small>${said}</small></span><b class="num">${tonnes(kg)}</b></p>`;
  return `<div class="sumWhy tonsWhy${view.tonsWhy ? ' on' : ''}"><div class="sumWhyIn">${row('Logged', many(of.filter(({ exercises }) => exercises.some((exercise) => validSets(exercise).length)).length), total - added)}${row('Accessories', `${many(extra.length)}${each(extra)}`, sum(extra))}${before.length ? row(`Before ${new Date(`${rule.before}T12:00`).toLocaleDateString('en-GB', { month: 'long' })}`, `${many(before.length)}${each(before)}`, sum(before)) : ''}${row(`All of ${year}`, '', total)}</div></div>`;
};
/* a day's tonnes as they are shown, accessories you never logged in kg counted in; never a ~ in front (Marcus, 30 Dec: "I never said to have that on each log") */
const dayTonnes = (session) => tonnes(sessionVolume(session));
const sessionSets = (session) => session.exercises.reduce((sum, exercise) => sum + validSets(exercise).length, 0);
// Bodyweight lifts (pull-ups, chin-ups, dips, push-ups, muscle-ups): the kg logged is what was added on top of you,
// so with a bodyweight saved, estimates use bodyweight + added, like other apps do.
const BODYWEIGHT_LIFT = /pull-?\s?ups?|chin-?\s?ups?|\bdips?\b|push-?\s?ups?|muscle-?\s?ups?/i;
const isBodyweightLift = (name) => BODYWEIGHT_LIFT.test(String(name || ''));
// Holds (Romi, 26 Nov: plank, L-sit) are measured in time: a set has its seconds in sec and reps 1, so it counts as a
// set everywhere (recovery, volume, Exodia) without a reps number of its own.
const TIMED_LIFT = /plank|\bl-?\s?sits?\b|planche|\blevers?\b|hollow|dead ?hang|wall ?sit|handstand(?!.*push)|\bholds?\b|isometric/i;
const isTimedLift = (name) => TIMED_LIFT.test(String(name || ''));
const isHold = (set) => Number(set?.sec) > 0;
const holdTime = (sec) => { const all = Math.round(Number(sec) || 0); return all >= 60 ? `${Math.floor(all / 60)}:${String(all % 60).padStart(2, '0')}` : `${all} s`; };
const holdSeconds = (text) => { const value = String(text || '').trim().replace(',', '.'); const parts = value.split(':'); if (parts.length === 2) return (Number(parts[0]) || 0) * 60 + (Number(parts[1]) || 0); return Math.max(0, Math.round(parseFloat(value) || 0)); };
// Bodyweight work shows BW instead of 0 kg, and +10 once weight is added (pull-ups, dips, sit-ups, leg raises, holds…).
const SHOWN_BODYWEIGHT = /sit-?\s?ups?|leg raises?|knee raises?|pistol|inverted row|nordic|burpees?|bodyweight|\bbw\b|back extensions?|hyperextensions?/i;
const shownBodyweight = (name) => isBodyweightLift(name) || isTimedLift(name) || (SHOWN_BODYWEIGHT.test(String(name || '')) && !/machine|cable|weighted/i.test(String(name || '')));
// One set in words, the same everywhere: 100 × 5, BW × 9, +10 × 9, BW · 45 s, +10 · 1:30.
const setKgText = (name, set) => (shownBodyweight(name) || isHold(set) ? (Number(set.kg) > 0 ? `+${Number(set.kg)}` : 'BW') : set.kg);
const setWords = (name, set) => (isHold(set) ? `${setKgText(name, set)} · ${holdTime(set.sec)}` : `${setKgText(name, set)} × ${set.reps}`);
const bodyLoad = (name, kg) => (isBodyweightLift(name) && Number(state.body?.kg) > 0 ? Number(kg || 0) + Number(state.body.kg) : Number(kg));
const repsInTank = (set) => (Number(set.rpe) >= 1 ? Math.min(5, Math.max(0, 10 - Number(set.rpe))) : 0);
const setEstimate = (set) => (set.warmup ? 0 : estimate(Number(set.kg), Number(set.reps) + repsInTank(set)));
// The day's estimate comes from its set with the highest e1RM, whatever its reps (Marcus, 28 Dec: "it's confusing the way we handle PRs
// after 10 reps to 11. Just make it consistent"). Until then sets over 10 reps were left out as soon as there was a heavier one.
const estimateSets = (exercise) => validSets(exercise).filter((set) => !set.warmup);
const estimateSet = (exercise) => estimateSets(exercise).reduce((winner, set) => (!winner || setEstimate(set) > setEstimate(winner) ? set : winner), null);
const setValue = (name, set) => estimate(bodyLoad(name, set.kg), Number(set.reps) + repsInTank(set));
const topEstimate = (exercise) => Math.max(0, ...estimateSets(exercise).map((set) => setValue(exercise.name, set)));
// What Exodia and recovery measure a day against still leaves sets over 10 reps out once there is a heavier one: he asked for PRs and the
// best set, not for another Exodia or recovery (28 Dec). heavySet and bestHeavy below are theirs too.
const topHeavy = (exercise) => { const sets = estimateSets(exercise), heavy = sets.filter(heavySet); return Math.max(0, ...(heavy.length ? heavy : sets).map((set) => setValue(exercise.name, set))); };

// Harder variants count for their main lift (a 140 kg paused bench means you bench at least 140), never the other way.
const HARDER_VARIANTS = {
  'Bench Press': ['Close-Grip Bench Press', 'Pause Bench Press', 'Paused Bench Press', 'Bench Press With Pause', 'Spoto Press', 'Larsen Press', 'Pin Press'],
  Squat: ['Pause Squat', 'Paused Squat', 'Pin Squat', 'Tempo Squat', 'High Bar Squat', 'High-Bar Squat', 'Front Squat', 'Safety Bar Squat', 'SSB Squat'],
  Deadlift: ['Deficit Deadlift', 'Pause Deadlift', 'Paused Deadlift'],
};
const MAIN_LIFT = Object.fromEntries(Object.entries(HARDER_VARIANTS).flatMap(([main, variants]) => variants.map((variant) => [variant.toLowerCase(), main.toLowerCase()])));
const countsFor = (name) => [name, ...(HARDER_VARIANTS[name] || [])];

// Answers about your history ("best before this day", "days before this one") are remembered until your log changes,
// so the screen doesn't re-read every workout for every set it shows.
let memoSaved = null;
let memoBests = null;
let memoCount = -1;
let memoBody; /* the body the numbers were worked out with: a new bodyweight changes Dips and Pull-Up loads on every day */
let memo = new Map();
// A change keeps what it can't have touched (Marcus, 1 Dec: logging a set took 0.3 s on a 3-year log): numbers that
// belong to a day before the earliest changed day (its PRs, the best before it) stay; only that day and later are
// worked out again. Which days changed is found by comparing each day as written down.
let memoDays = new Map(); /* day → that day as written, at the last reset */
let memoDated = new Map(); /* key → the day its number belongs to */
const earliestChange = () => {
  const now = new Map();
  for (const session of state.sessions) now.set(session.date, (now.get(session.date) || '') + JSON.stringify(session));
  let first = null;
  for (const [date, text] of now) if (memoDays.get(date) !== text && (!first || date < first)) first = date;
  for (const date of memoDays.keys()) if (!now.has(date) && (!first || date < first)) first = date;
  memoDays = now;
  return first;
};
const remember = (key, compute, day = null) => {
  if (memoSaved !== lastSaved || memoBests !== state.bests || memoCount !== state.sessions.length || memoBody !== state.body) {
    const keepBefore = memoBests === state.bests && memoBody === state.body && memoSaved !== null ? earliestChange() : (earliestChange(), '');
    const kept = new Map();
    if (keepBefore !== '') for (const [k, date] of memoDated) if (memo.has(k) && (keepBefore === null || date < keepBefore)) kept.set(k, memo.get(k));
    for (const k of [...memoDated.keys()]) if (!kept.has(k)) memoDated.delete(k);
    memo = kept;
    memoSaved = lastSaved;
    memoBests = state.bests;
    memoCount = state.sessions.length;
    memoBody = state.body;
  }
  if (!memo.has(key)) { memo.set(key, compute()); if (day) memoDated.set(key, day); }
  return memo.get(key);
};
const bestBefore = (name, date, logged = false) => remember(`best|${name}|${date}|${logged}`, () => bestBeforeFresh(name, date, logged), date);
const heavySet = (set) => !set.warmup && Number(set.reps) + repsInTank(set) <= 10;
const liftHasHeavy = (name) => remember(`heavy|${name}`, () => state.sessions.some((session) => session.exercises.some((exercise) => countsFor(name).includes(exercise.name) && validSets(exercise).some(heavySet))));
const bestHeavyDay = (name, exercise) => (liftHasHeavy(name) ? Math.max(0, ...validSets(exercise).filter(heavySet).map((set) => setValue(exercise.name, set))) : topEstimate(exercise));
const bestHeavy = (name) => remember(`bestHeavy|${name}`, () => bestBeforeFresh(name, '9999-12-31', false, bestHeavyDay)); /* recovery's */
const bestBeforeFresh = (name, date, logged = false, ofDay = (unused, exercise) => topEstimate(exercise)) => {
  let best = logged ? 0 : Number(state.bests?.[name]) || 0;
  for (const session of state.sessions) {
    if (session.date >= date) continue;
    for (const exercise of session.exercises) if (countsFor(name).includes(exercise.name)) best = Math.max(best, ofDay(name, exercise));
  }
  return best;
};
const bestOverall = (name) => bestBefore(name, '9999-12-31');
// Form vs best: your best estimated one-rep max from the last 10 weeks against your best ever (the Est. 1RM tile),
// both from any number of reps. The best ever includes these 10 weeks, so it tops out at 100%: "At your best".
const FORM_DAYS = 70;
const nowVsBest = (name) => {
  const best = bestOverall(name);
  if (!best) return null;
  const since = addDays(todayIso(), -FORM_DAYS);
  let now = 0;
  for (const session of state.sessions) {
    if (session.date < since) continue;
    for (const exercise of session.exercises) if (countsFor(name).includes(exercise.name)) now = Math.max(now, topEstimate(exercise));
  }
  const pct = Math.min(100, Math.round((now / best) * 100));
  return { pct, now: Math.round(now), best: Math.round(best) };
};
const nowLine = (name) => {
  const form = nowVsBest(name);
  if (!form) return '';
  const head = !form.now ? 'Not lifted in 10 weeks' : form.pct >= 100 ? 'At your best' : `${form.pct}% of your best`;
  const numbers = !form.now ? `best ${form.best} kg` : form.pct >= 100 ? `${form.best} kg est.` : `${form.now} vs ${form.best} kg`;
  return `<div class="nowBest"><p><b>${head}</b><span class="muted num"> · <span class="nw">${numbers}</span></span>${form.now ? '<span class="muted"> · <span class="nw">last 10 weeks</span></span>' : ''}</p><div class="nowBar" aria-hidden="true"><i style="width:${form.pct}%"></i></div></div>`;
};
// How many days a lift (with its harder variants) was logged, shown under its name in the lift list.
const liftDays = (name) => remember(`days|${name}`, () => state.sessions.filter((session) => session.exercises.some((exercise) => countsFor(name).includes(exercise.name) && validSets(exercise).length > 0)).length);
const setsOf = (name) => state.sessions.flatMap((session) => session.exercises.filter((exercise) => countsFor(name).includes(exercise.name)).flatMap(validSets)).map((set) => ({ kg: Number(set.kg), reps: Number(set.reps), rpe: set.rpe }));
const bestSingle = (name) => Math.max(Number(state.bests?.[name]) || 0, ...setsOf(name).filter((set) => set.reps === 1).map((set) => set.kg));
const heaviestLifted = (name) => {
  const record = Number(state.bests?.[name]) > 0 ? [{ kg: Number(state.bests[name]), reps: 1 }] : [];
  return [...record, ...setsOf(name)].reduce((winner, set) => (!winner || set.kg > winner.kg || (set.kg === winner.kg && set.reps > winner.reps) ? set : winner), null);
};
// A lift that is held (plank, L-sit): its longest hold, with the kilos added if any. Null for a lift with any set of kg and reps.
const longestHold = (name, sessions = state.sessions) => {
  const sets = sessions.flatMap((session) => session.exercises.filter((exercise) => countsFor(name).includes(exercise.name)).flatMap(validSets));
  return sets.length && sets.every(isHold) ? sets.reduce((best, set) => (Number(set.sec) > Number(best.sec) ? set : best)) : null;
};
const bestEstimate = (name) => setsOf(name)
  .filter((set) => set.reps > 1 || repsInTank(set) > 0)
  .reduce((winner, set) => {
    const value = setEstimate(set);
    return !winner || value > winner.value ? { ...set, value } : winner;
  }, null);
const loggedLifts = () => [...new Set(state.sessions.flatMap((session) => session.exercises.filter((exercise) => validSets(exercise).length > 0).map((exercise) => exercise.name)))];

const lastSetsFor = (name, skipDate = todayIso(), holds = false) => {
  for (const session of sortedSessions()) {
    if (session.date === skipDate) continue;
    const exercise = session.exercises.find((item) => item.name === name);
    if (exercise && validSets(exercise).length > 0) {
      // Sets saved without a weight (0 kg on a lift that isn't bodyweight) aren't worth copying: start empty instead.
      if (!isBodyweightLift(name) && validSets(exercise).every((set) => !(Number(set.kg) > 0) && !(holds && isHold(set)))) return null;
      return validSets(exercise);
    }
  }
  return null;
};

// What + adds for a lift: your usual way up, the warm-up ladder of last time (one set per weight, in order) up to the
// first heavy set (90% of last time's top), not the heavy sets themselves, so a day you stop at 130 never shows a
// 140 you didn't lift. Bodyweight lifts and days without a ladder copy last time as before.
// Warm-up sets (Marcus, 30 Nov): only on the big lifts (heavy in LIBRARY: bench, squat, deadlift, presses), and only a
// set that isn't hard for you: its e1RM under 80% of your working strength (the best set in the list, or last time's),
// at the start, before the work begins. 100 × 1 with a 130 kg bench is a warm-up; 90 × 15 is not. Curls, machines and
// the rest never get one by themselves; you mark one by typing W in its @ box.
const WARMUP_SHARE = 0.8;
const heavyLift = (name) => Boolean(LIBRARY.find((entry) => entry.name === name)?.heavy);
const markWarmups = (name, sets, day) => {
  const plain = sets.map(({ warmup, ...set }) => set);
  if (!heavyLift(name) || isBodyweightLift(name)) return plain;
  const e1 = (set) => estimate(Number(set.kg) || 0, Number(set.reps) || 0);
  const ref = Math.max(0, ...plain.map(e1), ...(lastSetsFor(name, day) || []).filter((set) => !set.warmup).map(e1));
  let working = false;
  return plain.map((set) => {
    if (!working && ref > 0 && Number(set.kg) > 0 && e1(set) < ref * WARMUP_SHARE) return { ...set, warmup: true };
    working = true;
    return set;
  });
};
// One day's sets that are the same weight and reps are the same kind of set: a copy of a working set never sits
// there as a warm-up (Marcus, 30 Nov: Hammer Curl 18 × 10 W, then 18 × 10). Days in the last two weeks; true if any changed.
const tidyWarmups = () => {
  if (view.sandbox) return false;
  let changed = false;
  const from = addDays(todayIso(), -14);
  for (const session of state.sessions) {
    if (session.date < from) continue;
    for (const exercise of session.exercises || []) {
      const working = new Set(exercise.sets.filter((set) => !set.warmup).map((set) => `${set.kg}x${set.reps}`));
      for (const set of exercise.sets) if (set.warmup && working.has(`${set.kg}x${set.reps}`)) { delete set.warmup; changed = true; }
    }
  }
  return changed;
};
/* Copied from a friend and never tapped: once the day is over it goes, as nobody lifted it. True if any changed. */
const tidyTheirs = () => {
  if (view.sandbox) return false;
  const today = todayIso(), old = state.sessions.filter((session) => session.date < today && session.exercises.some((exercise) => exercise.theirs));
  for (const session of old) session.exercises = session.exercises.filter((exercise) => !exercise.theirs || theirsGone(exercise));
  if (old.length) state.sessions = state.sessions.filter((session) => !old.includes(session) || session.exercises.length || session.cardio || session.note);
  return old.length > 0;
};
const usualStart = (name, day) => {
  const last = lastSetsFor(name, day);
  if (!last) return null;
  const top = Math.max(...last.map((set) => Number(set.kg) || 0));
  if (isBodyweightLift(name) || !(top > 0)) return last;
  // A set under 40% of the top is no step on the way up (Marcus, 30 Nov: Hammer Curl started with a 1 kg set copied from a
  // misread note): it's left out, and with no way up the lift starts at its first working set.
  const real = last.filter((set) => (Number(set.kg) || 0) >= top * 0.4);
  const ladder = [];
  for (const set of real) {
    const kg = Number(set.kg) || 0;
    if (kg >= top * 0.9) break;
    if (!ladder.length || Number(ladder.at(-1).kg) !== kg) ladder.push(set);
  }
  return ladder.length ? ladder : [real.find((set) => Number(set.kg) >= top * 0.9) || real[0] || last[0]];
};

// Which Exodia pieces each day hit, worked out once in one pass through your history (a heavy press or deadlift is
// judged against your best before that day). Opening the app used to redo this for every day of your history, which
// took seconds with a few years of training. Kept until your log changes.
let hitsCache = null;
// After a change only the changed day and later are gone through again: each day keeps the bests as they stood
// before it, so the walk picks up there (Marcus, 1 Dec: logging a set redid all 3 years).
let hitsDays = new Map();
const hitsChangedFrom = () => {
  const now = new Map();
  for (const session of state.sessions) now.set(session.date, (now.get(session.date) || '') + JSON.stringify(session));
  let first = null;
  for (const [date, text] of now) if (hitsDays.get(date) !== text && (!first || date < first)) first = date;
  for (const date of hitsDays.keys()) if (!now.has(date) && (!first || date < first)) first = date;
  hitsDays = now;
  return first;
};
const dayHits = () => {
  if (hitsCache && hitsCache.saved === lastSaved && hitsCache.bests === state.bests && hitsCache.sessions === state.sessions.length) return hitsCache.map;
  const from = hitsCache && hitsCache.bests === state.bests && hitsCache.before ? hitsChangedFrom() : (hitsChangedFrom(), '');
  const map = new Map(), before = new Map();
  let bestBy = {};
  const sorted = [...state.sessions].sort((first, second) => first.date.localeCompare(second.date));
  let start = 0;
  if (from !== '' && hitsCache?.map) {
    if (from === null) { hitsCache = { ...hitsCache, saved: lastSaved, sessions: state.sessions.length }; return hitsCache.map; }
    while (start < sorted.length && sorted[start].date < from) { const date = sorted[start].date; map.set(date, hitsCache.map.get(date)); before.set(date, hitsCache.before.get(date)); start += 1; }
    if (start > 0) bestBy = { ...(hitsCache.after?.get(sorted[start - 1].date) || {}) };
    if (start > 0 && !hitsCache.after?.has(sorted[start - 1].date)) { start = 0; map.clear(); before.clear(); bestBy = {}; }
  }
  const after = new Map(hitsCache?.after || []);
  const bestOf = (name) => Math.max(Number(state.bests?.[name]) || 0, ...countsFor(name).map((item) => bestBy[item] || 0));
  for (const session of sorted.slice(start)) {
    before.set(session.date, true);
    const hit = { push: false, pull: false, legs: false, arms: false, move: (session.cardio || 0) >= 20 };
    for (const exercise of session.exercises) {
      const entry = libraryEntry(exercise.name);
      if (!entry || !entry.piece || validSets(exercise).length === 0) continue;
      // Legs and arms need real work, not a warm-up: at least 2 working sets, and when you have a best on that lift,
      // a top set of at least half of it (an empty-bar 20 × 10 squat with a 190 best doesn't count as legs).
      if (entry.piece === 'arms' || entry.piece === 'legs') {
        if (entry.piece === 'legs' && !EXODIA_LEGS.has(entry.name)) continue;
        const working = validSets(exercise).filter((set) => !set.warmup);
        const best = bestOf(exercise.name);
        const share = entry.piece === 'legs' ? HEAVY_SHARE : WORK_SHARE;
        /* legs: one working set at 80% is enough, like a heavy press (Marcus, 5 Dec); arms keep 2 working sets */
        if (working.length >= (entry.piece === 'legs' ? 1 : 2) && (!best || isBodyweightLift(exercise.name) || topHeavy(exercise) >= best * share)) hit[entry.piece] = true;
        continue;
      }
      if (!entry.heavy || (entry.piece !== 'pull' && entry.piece !== 'push')) continue;
      if (topHeavy(exercise) >= bestOf(exercise.name) * HEAVY_SHARE) hit[entry.piece] = true;
    }
    for (const exercise of session.exercises) bestBy[exercise.name] = Math.max(bestBy[exercise.name] || 0, topHeavy(exercise));
    map.set(session.date, hit);
    after.set(session.date, { ...bestBy }); /* the bests as they stand after this day, for the next walk to start from */
  }
  hitsCache = { saved: lastSaved, bests: state.bests, sessions: state.sessions.length, map, before, after, history: null };
  return map;
};

// Exodia is a rolling 10 days: it's hit (blue) while everything it needs (2 heavy presses, a heavy deadlift, legs,
// arms, 2 moves of 20 min) all sit inside the last 10 days, and it goes back to orange the day the first of them
// drops out, unless something newer replaced it. So you can hit it with 2 days of the window left and be blue for
// those 2 days. Each time it turns blue counts as one hit. One walk through the days, kept until your log changes.
const exodiaHistory = () => {
  const today = todayIso();
  const empty = { push: 0, pull: 0, legs: 0, arms: 0, move: 0 };
  if (state.sessions.length === 0) return { hits: 0, last: null, counts: { ...empty }, days: [], active: false, left: 0, since: null, pieceDays: {} };
  const hits = dayHits();
  if (hitsCache.history?.today === today) return hitsCache.history.value;
  const first = [...hits.keys()].sort()[0];
  // What the days from..to hold (both ends included), and on which days each piece was done.
  const range = (from, to) => {
    const counts = { ...empty };
    const on = { push: [], pull: [], legs: [], arms: [], move: [] };
    for (let iso = from; iso <= to; iso = addDays(iso, 1)) {
      const hit = hits.get(iso);
      if (hit) for (const key of Object.keys(counts)) if (hit[key]) { counts[key] += hit[key] === true ? 1 : Number(hit[key]) || 1; on[key].push(iso); }
    }
    return { counts, on };
  };
  const complete = (counts) => PIECES.every((piece) => counts[piece.id] >= piece.target);
  const later = (one, two) => (one > two ? one : two);
  // A round: all five pieces inside the last 10 days, every one of them done after the last hit. That's a hit, and
  // the next round starts the day after. Blue lasts while the pieces of the latest hit's round (and anything newer)
  // still fill the last 10 days; losing a piece and doing it again is not a new hit.
  let roundStart = first;
  let blueStart = null;
  let total = 0;
  let last = null;
  const days = [];
  let blue = false;
  for (let iso = first; iso <= today; iso = addDays(iso, 1)) {
    const windowStart = addDays(iso, -(EXODIA_DAYS - 1));
    if (complete(range(later(windowStart, roundStart), iso).counts)) {
      total += 1;
      last = iso;
      days.push(iso);
      blueStart = roundStart;
      roundStart = addDays(iso, 1);
    }
    blue = blueStart !== null && complete(range(later(windowStart, blueStart), iso).counts);
  }
  const active = blue;
  const windowStart = addDays(today, -(EXODIA_DAYS - 1));
  // The bars: while blue, what keeps it blue; otherwise this round, what counts towards the next hit.
  const shown = active ? range(later(windowStart, blueStart), today) : range(later(windowStart, roundStart), today);
  // While blue: how many days until the first piece leaves the 10 days, if nothing new is logged, and which one.
  let left = 0;
  let firstOut = '';
  if (active) {
    for (let ahead = 1; ahead <= EXODIA_DAYS; ahead += 1) {
      const counts = range(later(addDays(today, ahead - (EXODIA_DAYS - 1)), blueStart), today).counts;
      if (!complete(counts)) {
        left = ahead;
        firstOut = PIECES.find((piece) => counts[piece.id] < piece.target)?.name || '';
        break;
      }
    }
  }
  const value = { hits: total, last, counts: shown.counts, pieceDays: shown.on, days, active, left, runsOut: firstOut, since: active ? blueStart : roundStart };
  hitsCache.history = { today, value };
  return value;
};
const exodiaActive = () => exodiaHistory().active;
// The bars: what the last 10 days hold, full while Exodia is hit.
// When each piece was done this round, newest last: "8 & 10 Nov", or "1 of 2 · 7 Nov" while it isn't full yet.
const pieceWhen = (piece) => {
  const on = (exodiaHistory().pieceDays?.[piece.id] || []).slice(-piece.target);
  const month = (iso) => parseIso(iso).toLocaleDateString('en-GB', { month: 'short' });
  const dates = on.map((iso, index) => (index < on.length - 1 && month(iso) === month(on[index + 1]) ? String(parseIso(iso).getDate()) : `${parseIso(iso).getDate()} ${month(iso)}`)).join(' & ');
  if (piece.complete) return dates || 'Done';
  return `${Math.min(piece.done, piece.target)} of ${piece.target}${dates ? ` · ${dates}` : ''}`;
};
const pieceProgress = () => {
  const { counts } = exodiaHistory();
  return PIECES.map((piece) => ({ ...piece, done: counts[piece.id], complete: counts[piece.id] >= piece.target }));
};

// One typo per word is fine ("smith mahine", "benhc"): a word of 4+ letters the library doesn't know is swapped for the one
// library word a letter away (added, missing, changed or two swapped), then the name is looked up again (Marcus, 7 Dec).
const nameWords = () => remember('nameWords', () => new Set([...LIBRARY.flatMap((entry) => [entry.name, ...entry.aliases]), ...state.sessions.flatMap((session) => session.exercises.map((exercise) => exercise.name))].flatMap((name) => name.toLowerCase().split(/[\s-]+/)).filter((word) => word.length >= 3)));
const oneTypo = (word, other) => {
  if (Math.abs(word.length - other.length) > 1 || word[0] !== other[0]) return false;
  let from = 0;
  while (from < word.length && word[from] === other[from]) from++;
  const a = word.slice(from), b = other.slice(from);
  return a.slice(1) === b.slice(1) || a === b.slice(1) || a.slice(1) === b || (a[0] === b[1] && a[1] === b[0] && a.slice(2) === b.slice(2));
};
const fixTypos = (clean) => {
  const words = nameWords();
  return clean.split(/\s+/).map((word) => {
    if (word.length < 4 || words.has(word)) return word;
    const near = [...words].filter((other) => oneTypo(word, other));
    return near.length === 1 ? near[0] : word;
  }).join(' ');
};
const singular = (word) => word.replace(/ups$/, 'up').replace(/([^s])s$/, '$1');
const squash = (name) => name.toLowerCase().replace(/[\s-]/g, '');
/* Every way the library writes a lift, worked out once: as written, without spaces, and one of it. The first lift wins. */
const libraryWays = (() => {
  const ways = { exact: new Map(), squashed: new Map(), single: new Map() };
  const put = (map, key, name) => { if (!map.has(key)) map.set(key, name); };
  for (const entry of LIBRARY) {
    put(ways.exact, entry.name.toLowerCase(), entry.name);
    for (const alias of entry.aliases) put(ways.exact, alias, entry.name);
    for (const one of [entry.name, ...entry.aliases]) { put(ways.squashed, squash(one), entry.name); put(ways.single, singular(squash(one)), entry.name); }
  }
  return ways;
})();
const findExerciseName = (rawName, fixed = false) => {
  const clean = rawName.toLowerCase().replace(/[^\p{L}\s-]/gu, '').trim();
  if (!clean) return null;
  if (libraryWays.exact.has(clean)) return libraryWays.exact.get(clean);
  const known = new Set(state.sessions.flatMap((session) => session.exercises.map((exercise) => exercise.name)));
  for (const name of known) if (name.toLowerCase() === clean) return name;
  // Written together or apart ("benchpress", "dead lift", "pullups"): compared without spaces and dashes.
  const squashed = squash(clean);
  if (libraryWays.squashed.has(squashed)) return libraryWays.squashed.get(squashed);
  for (const name of known) if (name.toLowerCase().replace(/[\s-]/g, '') === squashed) return name;
  // One or many ("decline sit ups" is your Decline Sit Up, "lat pulldowns" is Lat Pulldown).
  const one = singular(squashed);
  if (libraryWays.single.has(one)) return libraryWays.single.get(one);
  for (const name of known) if (singular(name.toLowerCase().replace(/[\s-]/g, '')) === one) return name;
  // Holds by their usual names ("planky", "planka" in Swedish, "l sit").
  if (/^plank[a-z]*$/.test(squashed)) return 'Plank';
  if (/^sideplank/.test(squashed)) return 'Side Plank';
  if (/^lsits?$/.test(squashed)) return 'L-Sit';
  if (/^planche/.test(squashed)) return 'Planche';
  if (/^deadhang/.test(squashed)) return 'Dead Hang';
  if (/^wallsit/.test(squashed)) return 'Wall Sit';
  if (/^hollow(body)?(hold)?$/.test(squashed)) return 'Hollow Hold';
  const typed = fixed ? clean : fixTypos(clean);
  return typed !== clean ? findExerciseName(typed, true) : null;
};
// A lift's own version ("Banded Bench Press", "Paused Squat", "Deficit Deadlift"): the word stays in the name and the line
// lands on the phone. 13-14 Dec: "Banded Bench press 25kg" went to the AI (49-61 s), which then dropped "Banded".
const LIFT_MODIFIER = /^(banded|band|bands|paused|pause|tempo|deficit|chains?|pin|spoto|larsen|slow|explosive|beltless|strict|partial|half|deep|wide|close|narrow)$/;
const typedLift = (raw) => {
  const found = findExerciseName(raw);
  if (found) return found;
  const words = String(raw || '').toLowerCase().replace(/[^\p{L}\s-]/gu, ' ').replace(/\bsit-?ups?\b/g, 'sit up').trim().split(/\s+/).filter(Boolean);
  for (let cut = 1; cut <= 2 && cut < words.length; cut += 1) {
    if (!words.slice(0, cut).every((word) => LIFT_MODIFIER.test(word))) break;
    const base = findExerciseName(words.slice(cut).join(' '));
    if (base) return `${titleCase(words.slice(0, cut).join(' '))} ${base}`;
  }
  // A lift the library doesn't have but whose muscles are clear from its name ("Decline Sit Up", "Machine Crunch"):
  // logged by that name, one of it ("sit ups" is Sit Up), never sent to the AI just for a name.
  /* Every word must be a lift word (from the library, your log, or a few ab words): "after that lateral raises" or
     "bench warmup to" go to the AI instead of becoming a lift with a made-up name. */
  const liftWord = (word) => !LIFT_MODIFIER.test(word) && (nameWords().has(word) || /^(sit|up|crunch|decline|incline|hanging|ab|abs|knee|toes|weighted|machine|cable|reverse|oblique|russian|twist)$/.test(word));
  if (words.length && words.length <= 4 && words.every(liftWord) && MUSCLE_RULES.some(([pattern]) => pattern.test(muscleName(words.join(' '))))) {
    words[words.length - 1] = words.at(-1).replace(/ups$/, 'up').replace(/([^s])s$/, '$1');
    return strengthLogName(titleCase(words.join(' ')));
  }
  return null;
};
// A hold's time: "45s", "45 sec", "1 min", "1:30", "1.5 min".
const HOLD_TIME = /^(\d+(?:[.,]\d+)?|\d+:\d{2})\s*(s|sec|secs|seconds?|min|mins|minutes?|m)?$/;
const holdFrom = (value) => {
  const found = String(value).trim().match(HOLD_TIME);
  if (!found) return 0;
  if (found[1].includes(':')) return holdSeconds(found[1]);
  const amount = Number(found[1].replace(',', '.'));
  return Math.round(/^m/.test(found[2] || '') ? amount * 60 : amount);
};

// Cardio words in English and Swedish, each with its name and a usual pace (minutes per km) for a distance with no time.
// A ride (Marcus, 1 Jan: 1.5 km "took longer than 4 minutes … That's probably the intense speed. So show both"): 18 km/h, and the
// 25 km/h it used to be only when it was intense (70%+, as recovery counts it).
const RIDE_PACE = 60 / 18, RIDE_HARD = 2.4;
const ridePace = (effort) => (Number(effort) >= 70 ? RIDE_HARD : RIDE_PACE);
const CARDIO_WORDS = [
  [/^(run|ran|running|jog|jogged|jogging|löpning|sprang|sprungit|joggade)$/, 'Running', 6],
  [/^(bike|biked|biking|cycling|cycled|cykel|cyklade|cyklat|cykling)$/, 'Cycling', RIDE_PACE],
  [/^(walk|walked|walking|promenad|promenerade|gick)$/, 'Walk', 12],
  [/^(hike|hiked|hiking|vandring|vandrade)$/, 'Hiking', 15],
  [/^(swim|swam|swimming|simning|simmade)$/, 'Swimming', 25],
  [/^(row|rowed|rowing|rodde|rodd)$/, 'Rowing', 5],
  [/^(elliptical|crosstrainer)$/, 'Elliptical', 0],
  [/^stairs$/, 'Stairs', 0],
  [/^(cardio|kondition)$/, '', 0]
];
// One name per activity, wherever it is read: "Walking", "walks", "Evening Walk" and "Promenad" are all Walk, "Bike Ride"
// is Cycling, "Soccer" is Football. A name it doesn't know stays as you said it.
const MOVEMENT_SAME = [[/^(football|soccer|fotboll)$/, 'Football'], [/^(padel|paddle|padle)( tennis)?$/, 'Padel'], [/^(table tennis|ping ?pong|pingis|bordtennis)$/, 'Table Tennis'], [/^(cross trainer|elliptical( trainer| machine)?)$/, 'Elliptical'], [/^(stair ?master|stair ?climber|stair climbing|trappor)$/, 'Stairs'], [/^(row machine|rowing machine|indoor rowing|rower)$/, 'Rowing'], [/^(ski|skis|skiing|skidor|skidåkning)$/, 'Skiing']];
const movementName = (raw) => {
  const name = String(raw || '').replace(/[-_]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!name || /^(cardio|movement)$/i.test(name)) return 'Movement';
  const word = name.toLowerCase().replace(/^((morning|evening|afternoon|lunch|night|easy|long|short|quick|slow) )+/, '').replace(/ (ride|tour|session)$/, '');
  const find = (one) => CARDIO_WORDS.find(([test, kind]) => kind && test.test(one))?.[1] || MOVEMENT_SAME.find(([test]) => test.test(one))?.[1];
  return find(word) || find(word.replace(/s$/, '')) || String(raw).trim().replace(/^\p{Ll}/u, (letter) => letter.toUpperCase());
};
const CARDIO_WORD = '(cardio|run|ran|running|jog|jogged|jogging|bike|biked|biking|cycling|cycled|walk|walked|walking|hike|hiked|hiking|swim|swam|swimming|row|rowed|rowing|elliptical|crosstrainer|stairs|kondition|löpning|sprang|sprungit|joggade|cykel|cyklade|cyklat|cykling|promenad|promenerade|gick|vandring|vandrade|simning|simmade|rodde|rodd)';
const CARDIO_NAMES = CARDIO_WORD.slice(1, -1).split('|');
const CARDIO_TIME = '(\\d+(?:[.,]\\d+)?)\\s*(min|mins|minutes?|minuter|h|hours?|hrs?|timmar?|tim)';
const CARDIO_DIST = '(\\d+(?:[.,]\\d+)?)\\s*(km|k|kilometers?|kilometres?|mil|mi|miles?|m|meters?|metres?|meter)';
// "ran 5k in 27 minutes", "walked for 40 minutes", "30min walking", "20 minute walk", "swimming 500 meters", "sprang en mil".
// The distance you said stays, for every activity (Marcus, 2 Jan: "Fix all", to runs losing their distance); before, only a ride kept it.
// "Intense", "hard", "hårt" anywhere in it is 85% effort; "easy", "light", "lugnt" is 50% (Marcus, 7 Dec: "bike intense 10 min").
const CARDIO_HARD = /\b(intense|intensive|intensivt|hard|hårt|tough|tufft)\b/;
const CARDIO_EASY = /\b(easy|light|lätt|lugnt)\b/;
const cardioEffortSaid = (text) => (CARDIO_HARD.test(text) ? { cardioEffort: 85 } : CARDIO_EASY.test(text) ? { cardioEffort: 50 } : {});
const parseCardio = (text) => {
  const effort = cardioEffortSaid(text);
  /* One typo in the activity ("swimmin 100m", "swiming 300m") is still that activity. */
  const plain = text.replace(new RegExp(`${CARDIO_HARD.source}|${CARDIO_EASY.source}`, 'g'), ' ').replace(/^(i|we|jag|vi)\s+/, '').replace(/\ben mil\b/g, '1 mil').replace(/\b(for|in|på|i|of|about|ungefär|normal pace|easy|lugnt|a|an)\b/g, ' ').replace(/\s+/g, ' ').trim()
    .split(' ').map((word) => (word.length >= 5 && !CARDIO_NAMES.includes(word) ? CARDIO_NAMES.find((name) => name.length >= 5 && oneTypo(word, name)) || word : word)).join(' ');
  const found = plain.match(new RegExp(`^${CARDIO_WORD} ${CARDIO_DIST}(?: ${CARDIO_TIME})?$`)) || plain.match(new RegExp(`^${CARDIO_WORD} ${CARDIO_TIME}(?: ${CARDIO_DIST})?$`))
    || plain.match(new RegExp(`^${CARDIO_TIME} ${CARDIO_WORD}$`)) || plain.match(new RegExp(`^${CARDIO_DIST}(?: ${CARDIO_TIME})? ${CARDIO_WORD}$`));
  if (!found) return null;
  const parts = found.slice(1).filter(Boolean);
  const word = parts.find((part) => CARDIO_WORDS.some(([test]) => test.test(part)));
  const [, name, pace] = CARDIO_WORDS.find(([test]) => test.test(word));
  let minutes = 0, km = 0;
  for (let at = 0; at < parts.length - 1; at++) {
    const amount = Number(String(parts[at]).replace(',', '.')), unit = parts[at + 1];
    if (!Number.isFinite(amount) || !/^\d/.test(parts[at])) continue;
    if (/^(min|mins|minutes?|minuter)$/.test(unit)) minutes = amount;
    else if (/^(h|hours?|hrs?|timmar?|tim)$/.test(unit)) minutes = amount * 60;
    else if (/^(km|k|kilomet)/.test(unit)) km = amount;
    else if (unit === 'mil') km = amount * 10;
    else if (/^(mi|miles?)$/.test(unit)) km = amount * 1.609;
    else if (/^(m|met)/.test(unit)) km = amount / 1000;
  }
  // A distance with no time: the usual pace for it (5 km running is about 30 minutes).
  const guess = !minutes && km > 0;
  if (guess && pace) minutes = km * (name === 'Cycling' ? ridePace(effort.cardioEffort) : pace);
  minutes = guess && name === 'Cycling' ? Math.max(1, Math.round(minutes)) : Math.round(minutes);
  return minutes > 0 && minutes <= 600 ? { cardio: minutes, ...(name ? { cardioName: name } : {}), ...(km ? { cardioMeters: Math.round(km * 1000), ...(guess ? { cardioGuess: true } : {}) } : {}), ...effort } : null;
};

const parseChunk = (chunk) => {
  const text = chunk.toLowerCase().replace(/kilos?|kg/g, ' ').replace(/[×*]/g, 'x').trim();
  if (!text) return { empty: true };
  const cardio = parseCardio(chunk.toLowerCase().replace(/[.,!?]+(?=\s|$)/g, ' ').trim());
  if (cardio) return cardio;
  const said = text.match(/^(cardio|run|ran|running|bike|biked|cycling|walk|walked|walking|hike|hiked|hiking|swim|swam|rowing|elliptical|stairs|löpning|cykel|promenad|vandring)\D*(\d+(?:[.,]\d+)?)\s*(min|minutes?|h|hours?|hrs?|timmar?|tim|km|k|mi|miles?|m|meters?)?\b/);
  if (said) {
    const amount = Number(said[2].replace(',', '.'));
    const unit = said[3] || 'min';
    // A distance in any other shape is left to the AI. Hours become minutes.
    if (/^(km|k|mi|miles?|m|meters?)$/.test(unit)) return null;
    const minutes = /^(h|hours?|hrs?|timmar?|tim)$/.test(unit) ? Math.round(amount * 60) : Math.round(amount);
    const [, name] = CARDIO_WORDS.find(([test]) => test.test(said[1])) || [];
    return minutes > 0 && minutes <= 600 ? { cardio: minutes, ...(name ? { cardioName: name } : {}) } : null;
  }
  // Holds: "1min plank", "plank 45s", "3x30s l-sit", "l-sit 3 x 30 sec".
  const holdBefore = text.match(/^(?:(\d+)\s*x\s*)?(\d+(?:[.,]\d+)?\s*(?:s|sec|secs|seconds?|min|mins|minutes?)|\d+:\d{2})\s+([\p{L}][\p{L}\s-]*)$/u);
  const holdAfter = text.match(/^([\p{L}][\p{L}\s-]*?)\s+(?:(\d+)\s*x\s*)?(\d+(?:[.,]\d+)?\s*(?:s|sec|secs|seconds?|min|mins|minutes?)|\d+:\d{2})$/u);
  const hold = holdBefore ? { count: holdBefore[1], time: holdBefore[2], name: holdBefore[3] } : holdAfter ? { name: holdAfter[1], count: holdAfter[2], time: holdAfter[3] } : null;
  if (hold) {
    const holdName = findExerciseName(hold.name);
    const sec = holdFrom(hold.time);
    const count = Number(hold.count || 1);
    if (!holdName || !isTimedLift(holdName) || !(sec > 0 && sec <= 3600) || !(count >= 1 && count <= 10)) return null;
    return { name: holdName, sets: Array.from({ length: count }, () => ({ kg: '0', reps: '1', sec: String(sec) })) };
  }
  // "bw" or "bodyweight" before or after the name: no added weight.
  const bodyweight = /\b(bw|bodyweight)\b/.test(text);
  const match = text.replace(/\b(bw|bodyweight)\b/g, ' ').replace(/\s+/g, ' ').trim().match(/^([\p{L}][\p{L}\s-]*?)\s+\+?(\d.*)$/u); // "+20 8": 20 kg added
  if (!match) return null;
  const name = typedLift(match[1]);
  if (!name) return null;
  if (bodyweight && !shownBodyweight(name)) return null;
  const raw = match[2].replace(/\s+/g, ' ').trim();
  // Reps said first: "6 reps 60, 1 set", "10 reps at 40".
  const repsFirst = raw.match(/^(\d+)\s*reps?\s*(?:x|at|@|with|på)?\s*(\d+(?:[.,]\d+)?)\s*(?:,?\s*(\d+)\s*sets?)?$/);
  if (repsFirst) {
    const count = Number(repsFirst[3] || 1);
    return count >= 1 && count <= 15 && Number(repsFirst[1]) <= 50 ? { name, sets: Array.from({ length: count }, () => ({ kg: repsFirst[2].replace(',', '.'), reps: repsFirst[1] })) } : null;
  }
  const numbers = raw.replace(/(\d)\s*reps?\b/g, '$1 ').replace(/\s+/g, ' ').trim();
  // One number. A bodyweight lift: that many reps ("dips 12"). Anything else: your best single ("bench 110").
  const single = numbers.match(/^(\d+(?:[.,]\d+)?)$/);
  if (single) {
    const value = Number(single[1].replace(',', '.'));
    if (shownBodyweight(name)) return Number.isInteger(value) && value >= 1 && value <= 100 ? { name, sets: [{ kg: '0', reps: String(value) }] } : null;
    // A weight with no reps is one rep, for every lift (Marcus, 13 Dec: "if no reps then just put 1").
    return value > 0 && value <= topKg() ? { name, sets: [{ kg: String(value), reps: '1' }] } : null;
  }
  // Anything that looks off (dozens of sets, reps over 50, a 2 kg squat) goes to the AI instead of being guessed.
  const sane = (sets) => sets.length > 0 && sets.length <= 15 && sets.every((set) => Number(set.reps) > 0 && Number(set.reps) <= 50 && Number(set.kg) >= 0 && Number(set.kg) <= topKg()) ? { name, sets } : null;
  // Weight then reps with nothing between: "80 8" (from "overhead press 80 kg 8 reps").
  const pair = numbers.match(/^(\d+(?:[.,]\d+)?)\s+(\d{1,2})$/);
  if (pair && Number(pair[1].replace(',', '.')) > Number(pair[2])) return sane([{ kg: pair[1].replace(',', '.'), reps: pair[2] }]);
  // "N sets" means N of the same set: "100 for 5, 3 sets", "3 sets of 5 at 100", "3x5 100".
  const copies = (count, kg, reps) => sane(Array.from({ length: Number(count) }, () => ({ kg: kg.replace(',', '.'), reps })));
  const forSets = numbers.match(/^(\d+(?:[.,]\d+)?)\s*(?:for|x)\s*(\d+)\s*,?\s*(\d+)\s*sets?$/);
  if (forSets) return copies(forSets[3], forSets[1], forSets[2]);
  const setsOf = numbers.match(/^(\d+)\s*sets?\s*(?:of|x)\s*(\d+)\s*(?:at|@|with|x)\s*(\d+(?:[.,]\d+)?)$/);
  if (setsOf) return copies(setsOf[1], setsOf[3], setsOf[2]);
  const setsFirst = numbers.match(/^(\d+)\s*x\s*(\d+)\s+(?:at\s*|@\s*)?(\d+(?:[.,]\d+)?)$/);
  if (setsFirst) return Number(setsFirst[1]) <= 12 && Number(setsFirst[3].replace(',', '.')) > 20 ? copies(setsFirst[1], setsFirst[3], setsFirst[2]) : null;
  // A bodyweight lift with no weight said: "pull ups 3x8" is 3 sets of 8, never one set with 3 kg added. With kg, a plus
  // or "weighted" ("pull ups 5kg x 5", "+5x5") the first number is the weight. Any other lift is kg x reps, always:
  // "squat 5x5" is 5 kg for 5 (Marcus, 22 Dec).
  const bare = /kg|kilo|\+|weighted/i.test(chunk) ? null : numbers.match(/^(\d{1,2})\s*x\s*(\d{1,2})$/);
  if (bare && shownBodyweight(name) && Number(bare[1]) <= 10 && Number(bare[1]) <= Number(bare[2])) return copies(bare[1], '0', bare[2]);
  // Weight, then sets x reps: "knäböj 140 3x5", "lat pulldown 70 3x10".
  const kgSets = numbers.match(/^(\d+(?:[.,]\d+)?)\s+(\d{1,2})\s*x\s*(\d{1,2})$/);
  if (kgSets && Number(kgSets[2]) <= 12 && Number(kgSets[1].replace(',', '.')) > Number(kgSets[3])) return copies(kgSets[2], kgSets[1], kgSets[3]);
  // A bodyweight lift with one number per set: "chins 10 8 6".
  if (shownBodyweight(name) && /^\d{1,2}(\s+\d{1,2}){1,9}$/.test(numbers)) return sane(numbers.split(' ').map((reps) => ({ kg: '0', reps })));
  // Weight and reps in turns, no x: "60 6 80 6" is 60 × 6 then 80 × 6 (Marcus, 7 Dec). Each weight must be above its reps.
  if (/^\d+(?:[.,]\d+)?\s+\d{1,2}(\s+\d+(?:[.,]\d+)?\s+\d{1,2})+$/.test(numbers)) {
    const values = numbers.split(' ');
    const sets = [];
    for (let at = 0; at < values.length; at += 2) sets.push({ kg: values[at].replace(',', '.'), reps: values[at + 1] });
    if (sets.every((set) => Number(set.kg) > Number(set.reps) && Number(set.reps) <= 30)) return sane(sets);
  }
  // Only weights, each over 30 kg: one rep each ("deadlift 220 250"; no reps is 1 rep, Marcus 13 Dec).
  if (!shownBodyweight(name) && /^\d+(?:[.,]\d+)?(\s+\d+(?:[.,]\d+)?){1,5}$/.test(numbers)) {
    const values = numbers.split(' ').map((value) => value.replace(',', '.'));
    if (values.every((value) => Number(value) > 30)) return sane(values.map((kg) => ({ kg, reps: '1' })));
  }
  // Any other way of saying sets is left to the AI rather than guessed.
  if (/\bsets?\b/.test(numbers)) return null;
  const straight = numbers.match(/^(\d+(?:[.,]\d+)?)\s*x\s*(\d+)\s*x\s*(\d+(?:[.,]\d+)?)\s*$/);
  if (straight) {
    const [first, second, third] = [straight[1], straight[2], straight[3]].map((value) => Number(value.replace(',', '.')));
    // 5x5x100 is sets × reps × kg; 100x5x3 is kg × reps × sets. The big number is the weight.
    if (third > 20 && first <= 12) return sane(Array.from({ length: first }, () => ({ kg: String(third), reps: String(second) })));
    return sane(Array.from({ length: third }, () => ({ kg: String(first), reps: String(second) })));
  }
  if (/^\d+(?:[.,]\d+)?\s*x\s*\d+(\s+\d+(?:[.,]\d+)?\s*x\s*\d+)*\s*$/.test(numbers)) {
    return sane([...numbers.matchAll(/(\d+(?:[.,]\d+)?)\s*x\s*(\d+)/g)].map((pair) => ({ kg: pair[1].replace(',', '.'), reps: pair[2] })));
  }
  const loose = numbers.match(/^(\d+(?:[.,]\d+)?)\s*(?:for|x)\s+(.+)$/);
  if (loose) {
    const parts = loose[2].split(/,|\band\b|\boch\b|\s+/).map((part) => part.trim()).filter(Boolean);
    const reps = parts.filter((part) => /^\d+$/.test(part));
    if (reps.length > 0 && reps.length === parts.length) return sane(reps.map((count) => ({ kg: loose[1].replace(',', '.'), reps: count })));
  }
  return null;
};

// "bench 144 1 deadlift 299 1" becomes one line per lift, "144 1" becomes 144x1.
const devLines = (text) => text
  .replace(/(\d)\s+(?=(?!(?:for|x|kg|kilos?|reps?|sets?|times|at|with|and|och|s|sec|secs|seconds?|min|mins|minutes?|bw|bodyweight)\b)[a-zåäö])/gi, '$1\n')
  .replace(/(\d+(?:[.,]\d+)?)\s+(\d{1,2})(?=\s*(?:\n|$))/g, '$1x$2');
// A lift said with its units in any order: "squat 140 kg, four sets, one rep", "130 kilo 10 reps bench press",
// "shoulder press 70kg 3X10", "overhead press 3 sets 60 for 6", "pull-ups, one set, eleven reps, body weight". Every
// number needs a unit or a clear place, and one lift name is left over; anything else goes to the AI.
const TAG_FILLER = /^(i|we|did|just|top|set|sets|rep|reps|of|for|at|with|x|and|a|the|also|add|then|kg|kilos?|on)$/;
const parseTagged = (chunk) => {
  let text = spokenAsTyped(chunk.replace(/(\d),(\d)/g, '$1.$2').replace(/[×*]/g, 'x').replace(/_+/g, ' ')).replace(/\b(body ?weight|bw|kroppsvikt)\b/g, ' bw ').replace(/(kg|kilos?)x/g, '$1 x ');
  const bw = /\bbw\b/.test(text);
  text = text.replace(/\bbw\b/g, ' ');
  let kg = null, reps = null, sets = null, clash = false;
  const put = (key, value) => { const now = { kg, reps, sets }[key]; if (now !== null && now !== value) clash = true; if (key === 'kg') kg = value; else if (key === 'reps') reps = value; else sets = value; };
  const take = (pattern, use) => { text = text.replace(pattern, (...found) => { use(found); return ' '; }); };
  take(/(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilos?|kilograms?|kilogram)(?![\p{L}])/gu, (f) => put('kg', f[1]));
  take(/(\d+)\s*sets?\s*(?:of|x)\s*(\d+)(?:\s*reps?)?(?![\d.])/g, (f) => { put('sets', f[1]); put('reps', f[2]); });
  take(/(\d+(?:\.\d+)?)\s*x\s*(\d+)(?:\s*reps?)?(?![\d.])/g, (f) => { const first = Number(f[1]); if (kg === null && first > 20) { put('kg', f[1]); put('reps', f[2]); } else if (kg !== null && first <= 10 && Number.isInteger(first)) { put('sets', f[1]); put('reps', f[2]); } else clash = true; });
  take(/x?\s*(\d+)\s*(?:reps?|repetitions|rep)\b/g, (f) => put('reps', f[1]));
  take(/(\d+)\s*(?:sets?)\b/g, (f) => put('sets', f[1]));
  take(/(\d+)\s*x(?![\p{L}\d])/gu, (f) => put('sets', f[1]));
  if (reps === null) take(/\bfor\s+(\d+)(?![\d.])/g, (f) => put('reps', f[1]));
  if (clash || (kg === null && reps === null && sets === null && !bw)) return null;
  const words = text.split(/\s+/).filter(Boolean);
  const loose = words.filter((word) => /^\d+(?:\.\d+)?$/.test(word));
  const nameWords = words.filter((word) => !/^\d+(?:\.\d+)?$/.test(word) && !TAG_FILLER.test(word));
  if (nameWords.some((word) => /\d/.test(word)) || loose.length > 1) return null;
  const name = typedLift(nameWords.join(' '));
  if (!name) return null;
  const bodyLift = shownBodyweight(name);
  if (loose.length) { if (kg === null && !bw && !bodyLift) kg = loose[0]; else if (reps === null) reps = loose[0]; else return null; }
  if (bw && (!bodyLift || (kg !== null && Number(kg) > 0))) return null;
  if (kg === null) { if (!bodyLift) return null; kg = '0'; }
  const count = Number(sets || 1);
  if (reps === null || !(Number(reps) >= 1 && Number(reps) <= 50 && Number.isInteger(Number(reps))) || !(count >= 1 && count <= 10 && Number.isInteger(count)) || !(Number(kg) >= 0 && Number(kg) <= topKg())) return null;
  return { name, sets: Array.from({ length: count }, () => ({ kg: String(kg), reps: String(reps) })) };
};
let apiCheck = null;
const apiReachable = () => (apiCheck ||= fetch('/api/features').then((response) => response.ok && /json/.test(response.headers.get('content-type') || '')).catch(() => false));
// Typed shorthands made plain before reading: "30xbw" (30 at bodyweight), "10kgx5", "45x4,4,4" and "130 3,3" (one
// weight, reps per set). All of these went to the AI before (14 Dec: "Decline Sit Up 30xbw" took 17 s).
const tidyLine = (chunk) => chunk
  .replace(/×/g, 'x')
  .replace(/(\d)\s*(?:kgs?|kilos?)\s*x\s*(?=\d)/gi, '$1x')
  .replace(/(\d+)\s*x\s*(?:bw|bodyweight)\b/gi, '$1 bw')
  .replace(/\b(?:bw|bodyweight)\s*x\s*(\d+)/gi, 'bw $1')
  .replace(/(\d+(?:\.\d+)?)(\s*x\s*|\s+)(\d{1,2}(?:\s*,\s*\d{1,2})+)(?![\d.,])/g, (all, kg, between, list) => list.split(',').map((reps) => `${kg}x${reps.trim()}`).join(' '));
// "bench 60 8 8 8": one weight, then the reps of each set (29 Dec: it waited for the AI). Read here only when it can mean
// nothing else ("60 10 8 6" was saved as 60 × 10 and 8 × 6): over 20 kg, three sets or more, 15 reps at most and never rising, no lift done at bodyweight or held for time.
// "raise 22 10 14 10" can still be two weights, so there the second number must be under half the weight.
const repsInRow = (chunk) => {
  const found = chunk.trim().match(/^([\p{L}][\p{L}\s-]*?)[\s:]+(\d+(?:[.,]\d+)?)(?:\s*(?:kgs?|kilos?))?((?:\s+\d{1,2}){3,8})(?:\s*reps?)?[.!]*$/iu);
  if (!found) return null;
  const name = typedLift(found[1].toLowerCase()), kg = found[2].replace(',', '.'), reps = found[3].trim().split(/\s+/).map(Number);
  if (!name || shownBodyweight(name) || !(Number(kg) > 20 && Number(kg) <= topKg())) return null;
  if (reps.length % 2 && !(reps[1] * 2 < Number(kg))) return null;
  return reps.every((count, at) => count >= 1 && count <= 15 && (!at || count <= reps[at - 1])) ? { name, sets: reps.map((count) => ({ kg, reps: String(count) })) } : null;
};
// Three bare numbers after a lift (Marcus, 30 Dec: "it thinks I literally did 25 sets of 3 kilograms … it's sets first, then reps, then kg
// usually, but you need to be smarter"): "leg curl 3 10 25" and "3x10x15" are 3 sets, not 3 kg. The phone left them to the AI, which reads the
// weight first. Which end is the weight: the one that says kg or stands apart from "sets", else the one closest to what you usually lift there,
// else the bigger one. "80 8 3" is 80 kg, 3 sets of 8; "60 10 8" one weight and the reps of two sets. Two numbers stay kg and reps (22 Dec).
const usualKg = (name) => { const tops = liftDayIndex(name).slice(-12).map((day) => Math.max(...day.sets.map((set) => Number(set.kg) || 0))).filter((kg) => kg > 0).sort((one, two) => one - two); return tops.length > 1 ? tops[tops.length >> 1] : 0; };
const threeNumbers = (chunk) => {
  const found = chunk.trim().replace(/[×*]/g, 'x').match(/^([\p{L}][\p{L}\s-]*?)[\s:]+(\d+(?:[.,]\d+)?)(\s*(?:kgs?|kilos?))?(\s*sets?(?:\s+of)?\s+|\s*x\s*|\s+)(\d+)(?:\s*reps?)?(\s*x\s*|\s*,?\s+(?:at\s+|with\s+|of\s+)?)(\d+(?:[.,]\d+)?)(\s*(?:kgs?|kilos?))?[.!]*$/iu);
  if (!found) return null;
  const [, said, one, oneKg, between, two, after, three, threeKg] = found, name = typedLift(said.toLowerCase());
  if (!name || isTimedLift(name) || (oneKg && threeKg)) return null;
  const [first, mid, last] = [one, two, three].map((value) => Number(value.replace(',', '.'))), spaces = !between.trim() && !after.trim(), sets = /set/i.test(between), whole = (value, most) => Number.isInteger(value) && value >= 1 && value <= most;
  const same = (count, kg, reps) => (kg > 0 && kg <= topKg() ? { name, sets: Array.from({ length: count }, () => ({ kg: String(kg), reps: String(reps) })) } : null);
  if (shownBodyweight(name) && !threeKg && !sets && !/x/i.test(between)) return null; /* "chins 10 8 6": the reps of each set */
  if (!between.trim() && /x/i.test(after)) return null; /* "140 3x5" says it already */
  if (!oneKg && whole(first, 10) && mid > 50 && whole(last, 30)) return same(first, mid, last); /* "3 100 5" */
  const setsFirst = !oneKg && whole(first, 12) && whole(mid, 50), kgFirst = !threeKg && !sets && whole(mid, 50) && whole(last, 12);
  const usual = usualKg(name), away = (kg) => Math.abs(Math.log(kg / usual)), closer = usual && setsFirst && kgFirst && !threeKg && Math.abs(away(first) - away(last)) > 0.5 ? (away(last) < away(first) ? 'last' : 'first') : '';
  if (setsFirst && (threeKg || sets || closer === 'last' || (closer !== 'first' && last >= first && (first <= 6 || last > 20 || !spaces)))) return same(first, last, mid);
  if (spaces && kgFirst && whole(last, 6) && last <= mid) return same(last, first, mid);
  if (spaces && whole(mid, 6) && whole(last, 30) && first > last && !threeKg) return same(mid, first, last);
  if (spaces && first > 6 && whole(mid, 30) && whole(last, 30) && !threeKg && Math.max(mid, last) <= Math.max(first, 15)) return { name, sets: [mid, last].map((reps) => ({ kg: String(first), reps: String(reps) })) };
  return kgFirst && /x/i.test(between) && /x/i.test(after) ? same(last, first, mid) : null;
};
/* the same said to the AI, when there is more in the line than the phone reads by itself: only where it can mean nothing else */
const setsSaid = (text) => text.replace(/(?<![\d.,x@]\s*)\b([1-6])(?:\s+|\s*[x×]\s*)(\d{1,2})(?:\s+|\s*[x×]\s*|\s+at\s+)(\d{2,3}(?:[.,]\d+)?)(?:\s*(?:kgs?|kilos?))?(?!\s*[x×\d%:/-]|\s*(?:reps?|sets?|sec|min|s|h)\b|\d)/gi, (all, sets, reps, kg) => (Number(kg.replace(',', '.')) > 12 && Number(reps) > 0 ? `${sets} sets of ${reps} reps at ${kg} kg` : all))
  .replace(/(?<![\d.,x×:/-]|\b(?:sets?|reps?)\s+of\s+|\bx\s+)(\d{2,3}(?:[.,]\d+)?)\s+for\s+(\d{1,2})(?=\s*(?:$|[.!?;\n]|[a-zåäö]))(?!\s*(?:kgs?|kilos?|reps?|sets?|x|sec|secs|seconds?|s|min|mins|minutes?|h|hours?|km|k|m|and|och|to)\b)/gi, '$1 kg for $2 reps');
// And what comes back: 25 sets of 3 kg is 3 sets of 25 kg, unless that many sets is what you said.
const turnedRight = (result, said) => { for (const exercise of result.exercises || []) { const { sets = [] } = exercise, [{ kg, reps, sec } = {}] = sets, many = sets.length; if (many > 12 && !sec && Number.isInteger(Number(kg)) && Number(kg) >= 1 && Number(kg) <= 12 && sets.every((set) => Number(set.kg) === Number(kg) && Number(set.reps) === Number(reps)) && !new RegExp(`\\b${many}\\s*sets?\\b`, 'i').test(said || '')) exercise.sets = sets.slice(0, Number(kg)).map((set) => ({ ...set, kg: many })); } return result; };
// "8 pullups", "25 decline sit ups", "15 bodyweight situps", "10 bw dips": reps first, a lift done at bodyweight.
const repsFirstBodyweight = (chunk) => {
  const found = chunk.toLowerCase().replace(/[.!]+$/, '').trim().match(/^(\d{1,3})\s+(?:(?:bw|bodyweight|body weight)\s+)?([\p{L}][\p{L}\s-]*?)(?:,?\s+(?:bw|bodyweight|body weight))?$/u);
  if (!found) return null;
  const name = typedLift(found[2]);
  const reps = Number(found[1]);
  return name && shownBodyweight(name) && reps >= 1 && reps <= 100 ? { name, sets: [{ kg: '0', reps: String(reps) }] } : null;
};
/* Up to here a weight is read on the phone: a slip like 1025 too, so it is asked about at once (askAboutKg, 15-logging). */
const topKg = () => 2000;
const parseLocally = (text) => {
  // "and" / "och" before a word starts the next thing ("bench 100 kg 3x5 and 20 min cardio"); "8, 8 and 6" stays one.
  const chunks = text.split(/\n|;|\.\s|\bthen\b|\bsen\b|\b(?:and|och)\b(?=\s+(?:[a-zåäö]|\d+\s*(?:min|minutes?|h|hours?|km|k)\b))/i).map((chunk) => (chunk || '').trim()).filter(Boolean);
  const result = { exercises: [], cardioMinutes: 0 }, moved = [];
  for (const chunk of chunks) {
    const tidy = tidyLine(chunk);
    const parsed = repsInRow(chunk) || threeNumbers(chunk) || parseChunk(chunk) || parseTagged(chunk) || (tidy !== chunk && (parseChunk(tidy) || parseTagged(tidy))) || repsFirstBodyweight(tidy);
    if (!parsed) return null;
    if (parsed.empty) continue;
    if (parsed.cardio) {
      result.cardioMinutes += parsed.cardio;
      moved.push(parsed);
      if (parsed.cardioName) result.cardioName = parsed.cardioName;
      if (parsed.cardioEffort) result.cardioEffort = parsed.cardioEffort;
    }
    else result.exercises.push(parsed);
  }
  /* how far you went, when one activity is all there is: one line can't say which of two a distance belongs to */
  if (moved.length && moved.every((part) => part.cardioMeters && part.cardioName === moved[0].cardioName)) { result.cardioMeters = moved.reduce((sum, part) => sum + part.cardioMeters, 0); if (moved.every((part) => part.cardioGuess)) result.cardioGuess = true; }
  return result.exercises.length > 0 || result.cardioMinutes > 0 ? result : null;
};

const recentLog = () => sortedSessions()
  .filter((session) => session.exercises.length || session.cardio)
  .slice(0, 12)
  .map((session) => `${session.date}: ${[...session.exercises.map((exercise) => `${exercise.name} ${validSets(exercise).map((set) => `${set.kg}x${isHold(set) ? `${set.sec}s hold` : set.reps}${set.rpe ? `@${set.rpe}` : ''}${set.warmup ? ' warm-up' : ''}`).join(', ')}`), session.cardio ? `Cardio ${session.cardio} min` : null].filter(Boolean).join('; ')}`)
  .join('\n');

const laterJobs = () => (state.later || []);
// What a note means depends on when it was written and which day was being edited: a note that waits for the AI
// keeps both, so "yesterday" and "make the last set 105" still land where they were meant to.
// While Exodia waits for an answer, the empty box shows what an answer looks like ("it was 10 reps").
const askedOpen = () => Boolean(view.asked && Date.now() - view.asked.at < 60 * 60000);
const exampleAnswer = (question) => {
  const words = String(question || '');
  if (/which (exercise|lift)|what (exercise|lift)/i.test(words)) return 'Answer, like: Hammer Curl';
  if (/which day|what day|when\b|date/i.test(words)) return 'Answer, like: yesterday';
  if (/rep/i.test(words)) return 'Answer, like: it was 10 reps';
  if (/kg|kilo|weight|heavy/i.test(words)) return 'Answer, like: it was 15 kg';
  if (/sets?\b/i.test(words)) return 'Answer, like: 3 sets';
  return 'Type your answer';
};
const noteContext = () => ({ ...(view.asked && Date.now() - view.asked.at < 60 * 60000 ? { asked: `${view.asked.question}${view.asked.said ? ` (about their note: "${view.asked.said.slice(0, 300)}")` : ''}` } : {}), today: todayIso(), viewing: view.editContext?.date || view.composerDate || todayIso(), focus: view.editContext ? `${view.editContext.names.join(', ') || 'the workout'} on ${view.editContext.date}` : '' });
// No connection at all is a "try again later", same as a busy AI.
// Every request a person waits on gives up after a while with a reason, so "writing…" never hangs forever on bad wifi.
const timedFetch = (url, options = {}, ms = 45000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return fetch(url, { ...options, signal: controller.signal })
    .catch((error) => {
      throw controller.signal.aborted ? Object.assign(new Error(`No answer in ${Math.round(ms / 1000)} seconds. Try again.`), { timedOut: true }) : error;
    })
    .finally(() => clearTimeout(timer));
};
// A parse that timed out is safe to try again by itself; an import (/api/add, which can save) is not.
const fetchOrLater = (url, options, ms = 45000) => timedFetch(url, options, ms).catch((error) => {
  if (error.timedOut && url !== '/api/parse') throw error;
  throw Object.assign(new Error(error.timedOut ? error.message : 'No connection right now.'), { later: true, busy: true });
});
const parseWithAi = async (text, audio, hint = '', saved = null) => {
  /* the server gives up at 20 s, so past 25 s it's the connection: the note moves to the background queue, which keeps
     trying by itself (21 Dec: a bad signal spun for 45 s) */
  const response = await fetchOrLater('/api/parse', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile },
    body: JSON.stringify({ text, audio, hint, ...(view.sandbox ? { dry: true } : {}), name: state.name || '', ...(state.body?.kg ? { bodyweight: state.body.kg } : {}), ...noteContext(), ...(saved || {}), recent: recentLog(), deviceId: state.deviceId, known: [...new Set(state.sessions.flatMap((session) => session.exercises.map((exercise) => exercise.name)))].slice(0, 40) })
  }, audio ? 45000 : 25000);
  const body = await response.json().catch(() => ({}));
  // Busy, rate-limited or down: worth trying again later by itself. A note the AI read but couldn't use is not.
  if (!response.ok) throw Object.assign(new Error(body.error || 'The AI could not read that.'), { heard: body.transcript || '', later: response.status === 429 || response.status === 503 });
  return turnedRight(body, `${text || ''} ${body.transcript || ''}`);
};

const announced = new Set();
// One pass per lift: its days in date order with their valid sets, so "before this day" is a quick cut, not a read of
// every workout for every PR badge on screen (that was most of the time Home took to open).
const liftDayIndex = (name) => remember(`liftDayIndex|${name}`, () => {
  const names = countsFor(name);
  return state.sessions.map((session) => ({ date: session.date, sets: session.exercises.filter((exercise) => names.includes(exercise.name)).flatMap(validSets) }))
    .filter((day) => day.sets.length).sort((one, two) => (one.date < two.date ? -1 : one.date > two.date ? 1 : 0));
});
const liftDaysBefore = (name, date) => {
  const days = liftDayIndex(name);
  let low = 0, high = days.length;
  while (low < high) { const mid = (low + high) >> 1; if (days[mid].date < date) low = mid + 1; else high = mid; }
  return days.slice(0, low);
};
const priorSets = (name, date) => remember(`prior|${name}|${date}`, () => liftDaysBefore(name, date).flatMap((day) => day.sets).map((set) => ({ kg: Number(set.kg), reps: Number(set.reps) })), date);
const singleBefore = (name, date, logged = false) => remember(`single|${name}|${date}|${logged}`, () => Math.max(logged ? 0 : Number(state.bests?.[name]) || 0, ...priorSets(name, date).filter((set) => set.reps === 1).map((set) => set.kg)));

const earlierToday = (name, date, set) => {
  const sets = (sessionFor(date)?.exercises || []).filter((exercise) => countsFor(name).includes(exercise.name)).flatMap(validSets);
  return sets.slice(0, Math.max(0, sets.indexOf(set))).filter((other) => !other.warmup);
};

const earlierDays = (name, date) => remember(`days|${name}|${date}`, () => new Set(liftDaysBefore(name, date).map((day) => day.date)).size);

const prKind = (name, date, set) => {
  const kg = Number(set.kg);
  const reps = Number(set.reps);
  if (set.warmup || isHold(set) || set.kg === '' || set.reps === '' || !(kg > 0) || !(reps > 0)) return null;
  const ask = view.kgAsk;
  if (ask && ask.name === name && ask.date === date && ask.kg === kg) return null; /* no PR while Exodia asks if the weight is right */
  const today = earlierToday(name, date, set);
  // PRs compare against logged history only; imported all-time bests would hide every climb up to them. A single is a
  // PR as soon as it beats every single you logged on earlier days (160, 180, then 200 × 1: the 200 is a PR).
  const before = Math.max(singleBefore(name, date, true), ...today.filter((other) => Number(other.reps) === 1).map((other) => Number(other.kg)));
  if (reps === 1 && singleBefore(name, date, true) > 0 && kg > before) return 'max';
  if (earlierDays(name, date) < 3) return null;
  // A rep PR is a set you really lifted, one rule for any number of reps (Marcus, 28 Dec: "just show the best set that would give the
  // highest estimated 1 rep max … Have those count as a rep PR also"): the highest e1RM you ever lifted (100 × 11 after 100 × 10), or,
  // as before, more kg than ever for this many reps or more (140 × 2 when your heaviest double was 135). RPE never counts:
  // 140 × 1 @8 with a 145 single is not a PR. A light set of reps you've never done before isn't one either.
  const others = [...priorSets(name, date), ...today.map((other) => ({ kg: Number(other.kg), reps: Number(other.reps) }))];
  if (!others.length) return null;
  if (liftedMax(name, { kg, reps }) > Math.max(...others.map((other) => liftedMax(name, other))) + 0.001) return 'est';
  const basis = others.filter((other) => other.reps >= reps);
  return basis.length && kg > Math.max(...basis.map((other) => other.kg)) ? 'est' : null;
};
/* the e1RM of a set as it was lifted, without RPE: what PRs compare */
const liftedMax = (name, set) => estimate(bodyLoad(name, set.kg), Number(set.reps));
/* the best of a day's PRs: a heavier single first, else the highest e1RM */
const bestPr = (name, date, sets) => sets.map((set) => ({ set, kind: prKind(name, date, set) })).filter(({ kind }) => kind).sort((one, two) => (two.kind === 'max') - (one.kind === 'max') || liftedMax(name, two.set) - liftedMax(name, one.set))[0] || null;
const highestYet = (name, date, set) => liftedMax(name, set) > Math.max(0, ...priorSets(name, date).map((other) => liftedMax(name, other))) + 0.001;
const prWhy = (name, date, set) => (highestYet(name, date, set) ? `your highest e1RM, ${Math.round(liftedMax(name, set))} kg` : `your heaviest for ${set.reps}`);

const checkPr = (name, date = todayIso()) => {
  const session = sessionFor(date);
  const exercise = session && session.exercises.find((item) => item.name === name);
  if (!exercise) return;
  if (askAboutKg(exercise, date)) return;
  const best = bestPr(name, date, validSets(exercise)), top = best && { kg: Number(best.set.kg), reps: Number(best.set.reps), kind: best.kind };
  const key = top ? `${name}:${date}:${top.kg}x${top.reps}` : '';
  if (!top || announced.has(key)) return;
  announced.add(key);
  view.toast = top.kind === 'max'
    ? { kind: 'max', name, pr: true, title: `New 1RM PR · ${name}`, text: `${top.kg} kg, +${round(top.kg - singleBefore(name, date))} kg · tap to see it` }
    : { kind: 'rep', name, pr: true, title: `New PR · ${name}`, text: `${top.kg} × ${top.reps}, ${prWhy(name, date, top)} · tap to see it` }; /* no Undo or Edit on a PR (Marcus, 30 Nov) */
  const shown = view.toast;
  buzz([12, 60, 12]);
  parisFor(6, 2500); /* a best is Training's: its part of the brain and the cord sparkle (27-rooms.js) */
  prWaits(name, date, top); /* your anatomy opens with it by itself and it stays until you tap Done (38-moment.js; Marcus, 30 Nov and 27 Dec) */
  setTimeout(() => {
    if (view.toast === shown) { prFlies(); clearToast(); }
  }, top.kind === 'max' ? 6000 : 3500);
};

const addEntries = (result, date = todayIso()) => {
  if (date === todayIso()) { areaLogged(); spotNow(); } /* only with Places on in Settings (25-travels.js) */
  const session = ensureSession(date);
  const names = new Set();
  for (const item of result.exercises || []) {
    const name = strengthLogName(findExerciseName(item.name) || titleCase(item.name));
    names.add(name);
    let exercise = session.exercises.find((existing) => existing.name === name);
    if (!exercise) {
      exercise = { name, sets: [] };
      session.exercises.push(exercise);
    }
    if (waitsGrey(session, exercise)) exercise.sets = []; /* typed or said instead of tapping the grey one */
    for (const set of item.sets) exercise.sets.push({ kg: String(set.kg), reps: Number(set.reps) > 0 ? String(set.reps) : '', ...(Number(set.sec) > 0 ? { sec: String(set.sec) } : {}), ...(set.rpe ? { rpe: Number(set.rpe) } : {}), ...(set.warmup ? { warmup: true } : {}), ...(set.waits ? { waits: true } : {}), edited: true });
    checkPr(name, date);
  }
  // "Change the cardio to 50" sets the day's cardio; "30 min cardio" adds to it. A note that says
  // "instead of", "change" or "not" also counts as a correction when the AI forgets to flag it.
  if (result.cardioMinutes) {
    const fixing = result.cardioTotal || (session.cardio && /\b(instead|change|changed|correct|should be|not \d+|was \d+)\b/i.test(`${result.transcript || ''} ${view.lastSaid || ''}`));
    const { name, minutes, ...rest } = cardioSaid(result), far = cardioFar({ name, ...rest });
    const parts = cardioParts(session);
    // A distance adds to a row of the same activity that has a distance; next to a time-only row it gets its own.
    const same = parts.find((part) => part.name.toLowerCase() === name.toLowerCase() && (fixing || Boolean(part.meters) === Boolean(far.meters)));
    if (fixing && (same || parts.length <= 1)) {
      // A correction changes the activity it names (or the only one there is).
      if (same) { const longer = same.minutes !== minutes; same.minutes = minutes; if (far.meters) { same.meters = far.meters; same.guess = far.guess; same.aboutTime = far.aboutTime; } else if (longer && same.guess && (same.aboutTime || same.name !== 'Cycling')) same.guess = false; if (far.effort) same.effort = far.effort; if (same.aboutMeters || far.aboutMeters) same.aboutMeters = same.meters ? 0 : rideMeters(same); }
      else parts.splice(0, parts.length, rideBoth({ name: result.cardioName ? name : parts[0]?.name || 'Movement', minutes, ...far, aboutMeters: 1 }));
    } else if (same) { addFar(same, { ...far, minutes }); if (far.effort) same.effort = far.effort; }
    else parts.push({ name, minutes, ...far });
    setCardioParts(session, parts);
  }
  view.open.add(date);
  save();
  return names;
};

const pickList = () => {
  const query = /\d/.test(view.draft) ? '' : view.draft.trim().toLowerCase();
  const recent = [];
  for (const session of sortedSessions()) {
    for (const exercise of session.exercises) if (!recent.includes(exercise.name)) recent.push(exercise.name);
  }
  const starters = ['Bench Press', 'Squat', 'Deadlift', 'Overhead Press', 'Pull-Up', 'Barbell Row'];
  const library = [...starters, ...LIBRARY.map((entry) => entry.name).filter((name) => !starters.includes(name))];
  const names = [...new Set([...BIG_THREE, ...recent, ...library])];
  // Lifts already logged today stay in the list too, so Bench Press is always one tap away.
  // Typed words match the start of any word in the name or a short name ("incline db" finds Incline Dumbbell Press);
  // names that start with what you typed come first, then the ones you've logged.
  const words = query.split(/\s+/).filter(Boolean);
  const aliasOf = (name) => LIBRARY.find((entry) => entry.name === name)?.aliases || [];
  const fits = (name) => [name.toLowerCase(), ...aliasOf(name)].some((label) => {
    const parts = label.split(/[\s-]+/);
    return words.every((word) => parts.some((part) => part.startsWith(word))) || label.includes(query);
  });
  const rank = (name) => (name.toLowerCase().startsWith(query) ? 0 : 1) * 2 + (recent.includes(name) ? 0 : 1);
  const matches = query ? names.filter(fits).sort((first, second) => rank(first) - rank(second)) : names;
  // Quick add shows the 12 you most likely want; the rest of yours follow, every other lift is in its group (quickPicks).
  return query ? matches : matches.slice(0, 12);
};
const morePicks = () => {
  if (/\S/.test(view.draft)) return [];
  return restLifts(pickList());
};
// Every lift that isn't already in the list above, A to Z (Marcus, 28 Dec: "they need to just be in alphabetical order. It's easier").
const restLifts = (above) => { const shown = new Set(above); return everyLift().filter((name) => !shown.has(name)); };
const everyLift = () => remember('everyLift', () => [...new Set([...loggedNames(), ...LIBRARY.map((entry) => entry.name)])].sort((one, two) => one.localeCompare(two, 'en', { sensitivity: 'base', numeric: true })));
const loggedNames = () => state.sessions.flatMap((session) => session.exercises.map((exercise) => exercise.name));

const renderBars = (pieces) => pieces.map((piece) => `
  <div>
    <div class="barTop"><span class="barLabel">${piece.name}</span></div>
    <div class="track"><div class="fill" style="width:${Math.min(100, Math.round((piece.done / piece.target) * 100))}%"></div></div>
  </div>`).join('');

const BIG_THREE = ['Bench Press', 'Squat', 'Deadlift'];
const BIG_LIFTS = ['Bench Press', 'Pause Bench Press', 'Close-Grip Bench Press', 'Squat', 'Front Squat', 'Pause Squat', 'Deadlift', 'Sumo Deadlift'];

// A lift's best set of a day: the set with the highest e1RM, and a single heavier than ever before it (Marcus, 28 Dec: "just show the best set that would
// give the highest estimated 1 rep max"; before, it was the heaviest, so PR could stand beside a set that wasn't it).
const bestSet = (session, { name, sets }) => {
  const all = validSets({ sets }).filter((set) => !set.warmup), single = session.date && all.length > 1 && dayPrKind(session, name) === 'max' ? bestPr(name, session.date, all) : null;
  if (single) return single.set;
  const by = (set) => [setValue(name, set), Number(set.kg), Number(set.reps), Number(set.sec || 0)], more = (one, two) => { const at = one.findIndex((value, index) => value !== two[index]); return at >= 0 && one[at] > two[at]; };
  return all.reduce((winner, set) => (!winner || more(by(set), by(winner)) ? set : winner), null);
};
const topSets = (session) => session.exercises
  .map((exercise) => ({ name: exercise.name, set: bestSet(session, exercise), most: Math.max(0, ...validSets(exercise).filter((set) => !set.warmup).map((set) => Number(set.kg))) }))
  .filter((item) => item.set)
  .sort((first, second) => Number(BIG_LIFTS.includes(second.name)) - Number(BIG_LIFTS.includes(first.name)) || second.most - first.most); /* the lifts keep their order: the heaviest first */

const e1rmCell = (value) => (value ? `<span class="e1rm">${Math.round(value)}</span>` : '');
const COLUMN_HEAD = '<span class="colHead">e1RM</span>';
const sameSet = (first, second) => first.kg !== '' && first.reps !== '' && ['kg', 'reps', 'rpe'].every((key) => String(first[key] ?? '') === String(second[key] ?? '')) && Boolean(first.warmup) === Boolean(second.warmup);

// The right end of a set row: the PR pill, the % of your best and the e1RM. Drawn with the day, and again in place
// while you type a number, so they follow every key without redrawing the row.
const setCells = (session, exercise) => {
  const best = bestBefore(exercise.name, session.date) || bestOverall(exercise.name);
  // The % is of your heaviest real single (not an estimate, RPE ignored): 290 × 1 against a 300 single is 97%,
  // 290 × 3 counts as 307 (Brzycki), so 102%. Lifts never done for a single fall back to your best estimate.
  const single = singleBefore(exercise.name, session.date) || singleBefore(exercise.name, '9999-12-31');
  const actualMax = single > 0 ? bodyLoad(exercise.name, single) : 0;
  /* The single stands as it is: no estimate and no RPE goes above it (Marcus, 8 Nov and 26 Dec: 145 x 1, his best single, read
     98% because an estimate of 148 was the bar). Only when sets for reps show far more (the single under 90% of them) is it an
     old light one, and they are the bar (Marcus, 5 Dec: Machine Chest Press 120 x 8 read 248%). Held by tools/percent-check.cjs. */
  /* Sets over 10 reps count here too (Marcus, 6 Dec: Chin-Up 11 reps read 102% though 11 was done before). */
  const byReps = remember(`anyBest|${exercise.name}|${session.date}|${actualMax > 0}`, () => Math.max(0, ...state.sessions.filter((day) => day.date < session.date).flatMap((day) => day.exercises.filter((one) => countsFor(exercise.name).includes(one.name)).flatMap((one) => validSets(one).filter((set) => !set.warmup).map((set) => (actualMax ? estimate(bodyLoad(one.name, set.kg), Number(set.reps)) : setValue(one.name, set)))))), session.date);
  const bySingle = actualMax > 0 && actualMax >= byReps * 0.9;
  const ref = bySingle ? actualMax : Math.max(actualMax, byReps, actualMax ? 0 : best || 0);
  const ofMaxBefore = (set) => (set.kg === '' || !(Number(set.reps) > 0) || !ref ? 0 : (actualMax ? estimate(bodyLoad(exercise.name, set.kg), Number(set.reps)) : setValue(exercise.name, set)) / ref);
  /* A set that beats your best (the PR) raises the bar for the rest of the day (Marcus, 4 Dec: the PR set's twin showed
     119% of a best it had just passed). Later sets are a share of the higher of the two, so they never read over 100%.
     Against a real single only a heavier single raises it, and a set for reps that is no PR stops at 100%. */
  /* Worked out once per exercise, not once per set: each set's share and the running best before it. */
  const shares = new Map(); let top = 1;
  for (const one of exercise.sets || []) {
    if (isHold(one)) continue;
    const share = ofMaxBefore(one), now = share / top;
    shares.set(one, bySingle && now > 1 && !prKind(exercise.name, session.date, one) ? 1 : now);
    if (!bySingle || Number(one.reps) === 1) top = Math.max(top, share);
  }
  const ofMax = (set) => (shares.has(set) ? shares.get(set) : ofMaxBefore(set));
  return (set) => {
    if (isHold(set)) return `<span class="setPct holdTime">${holdTime(set.sec)}</span>`;
    const value = set.kg !== '' && set.reps !== '' && Number(set.reps) > 0 ? estimate(bodyLoad(exercise.name, set.kg), Number(set.reps) + repsInTank(set)) : 0;
    const pr = prKind(exercise.name, session.date, set);
    return `${pr ? `<span class="prPill${pr === 'est' ? ' est' : ''}">PR</span>` : ''}<span class="setPct">${ofMax(set) ? `${Math.round(ofMax(set) * 100)}%` : ''}</span>${e1rmCell(value)}`;
  };
};

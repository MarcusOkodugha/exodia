'use strict';
// Recovery: how long each muscle takes, cardio on the muscles.

// How much a cardio session takes out of a muscle, as a share of its full recovery time: an hour at your usual effort
// (80% when you didn't say: only intense cardio counts) is about a third, 90 minutes of football at 80% about half (3 days on the quads), a long hard race all of it.
const cardioLoad = (part) => Math.min(1, Math.max(0.2, (Math.min(180, part.minutes) / 60) * ((part.effort || 80) / 100) * 0.4));
const cardioRule = (part) => (featureOn('cardio') ? CARDIO_RULES.find(([pattern]) => pattern.test(part.name.toLowerCase())) : null);
// Intense cardio counts on the recovery body (red, "trained today"); the rest is a warm-up and touches nothing. An effort
// you gave decides (70%+ is intense, "intense" in a note is 85%); without one, the activity and its length do.
const cardioIntense = (part) => { const rule = CARDIO_RULES.find(([pattern]) => pattern.test(String(part.name || '').toLowerCase())); return Boolean(rule) && (Number(part.effort) > 0 ? Number(part.effort) >= 70 : Number(part.minutes) >= rule[3]); };
const intenseRule = (part) => (cardioIntense(part) ? cardioRule(part) : null);
// Days until a muscle is recovered. After that it keeps a light tint until it drops out of the 7 days.
const RECOVERY_DAYS = { quads: 6, hamstrings: 6, glutes: 6, adductors: 5, lowerBack: 5, upperBack: 4, traps: 4, chest: 3, shoulders: 3, rearDelts: 3, biceps: 3, triceps: 3, calves: 3, forearms: 4, abs: 4 };
const daysBetween = (from, to) => Math.round((new Date(`${to}T12:00`) - new Date(`${from}T12:00`)) / 86400000);
const muscleLoad = (today = todayIso()) => {
  const since = addDays(today, -6);
  const sets = Object.fromEntries(MUSCLES.map(([key]) => [key, 0]));
  const fatigue = Object.fromEntries(MUSCLES.map(([key]) => [key, 0]));
  const fresh = Object.fromEntries(MUSCLES.map(([key]) => [key, 0]));
  const remaining = Object.fromEntries(MUSCLES.map(([key]) => [key, 0]));
  for (const session of state.sessions) {
    if (session.date < since || session.date > today) continue;
    const ago = Math.max(0, daysBetween(session.date, today) - 0.5);
    for (const exercise of session.exercises) {
      const rule = musclesFor(exercise.name);
      if (!rule) continue;
      const working = validSets(exercise).filter((set) => !set.warmup);
      const count = working.length;
      // How hard it was: the top set against your best for that lift. Near your max (85%+, like 290 when your best
      // is 300) takes the full time, so a heavy deadlift keeps the lower back recovering for about 5 days; a
      // moderate day three quarters of it, a light one half. A lift with nothing to compare to counts as moderate.
      // Three or more working sets at half your best or more are moderate too: 3×10 leg curls at 60% of your best
      // tire the hamstrings as much as the squats tired the quads that day (Marcus, 19 Nov).
      const best = bestOverall(exercise.name);
      const top = Math.max(0, ...working.map((set) => setValue(exercise.name, set)));
      const ratio = best > 0 && top > 0 ? top / best : null;
      const hard = ratio === null ? 0.75 : ratio >= 0.85 ? 1 : ratio >= 0.7 || (count >= 3 && ratio >= 0.5) ? 0.75 : 0.5;
      for (const [keys, share] of [[rule[1], 1], [rule[2] ?? [], 0.5]]) {
        for (const key of keys) {
          const needs = RECOVERY_DAYS[key] * hard * (share < 1 ? 0.75 : 1);
          const part = Math.max(0, 1 - ago / needs);
          sets[key] += count * share;
          fatigue[key] += count * share * part;
          // A heavy set near your max counts on its own, also for the muscles helping (a 250 × 2 deadlift is one set).
          if (count * share >= 1 || (hard === 1 && count >= 1)) {
            fresh[key] = Math.max(fresh[key], part);
            remaining[key] = Math.max(remaining[key], part * needs);
          }
        }
      }
    }
    for (const part of cardioParts(session)) {
      const rule = intenseRule(part);
      if (!rule) continue;
      for (const [keys, share] of [[rule[1], 1], [rule[2] ?? [], 0.6]]) {
        for (const key of keys) {
          const needs = RECOVERY_DAYS[key] * cardioLoad(part) * share;
          const left = Math.max(0, 1 - ago / needs);
          fatigue[key] += left;
          /* Only the main muscles colour, like the days column (Marcus, 7 Dec: 10 min cycling turned a friend's calves
             full red while the row said 6 days). The helping ones only add fatigue. */
          if (share < 1) continue;
          fresh[key] = Math.max(fresh[key], left);
          remaining[key] = Math.max(remaining[key], left * needs);
        }
      }
    }
  }
  /* PRANK (Marcus, 8 Dec), delete after 12 Dec 2026: Romi's glutes show stone in Recovery, he hip thrusts so much. state is whoever is shown here. */
  const stone = todayIso() < '2026-12-13' && /^romi\b/i.test(String(state.name || '').trim());
  return { sets, fatigue, fresh, remaining, stone };
};
// Two states you can tell apart at a glance: clay while a muscle is still recovering (deeper the more is left), and
// the plain body grey once it's ready, the same as a muscle you haven't trained.
// Four clear steps: full red the day you train it, lighter red, lighter green, then our green once it's recovered.
// A muscle you've never trained stays the plain body grey.
const recoveryStep = ({ fresh, stone }, key) => (stone && key === 'glutes' ? 'recovStone' : fresh[key] > 2 / 3 ? 'recov4' : fresh[key] > 1 / 3 ? 'recov3' : fresh[key] > 0 ? 'recov2' : lastTrained()[key] ? 'recov1' : '');
// The last day each muscle got a real working set (a main lift for it, or two sets that hit it on the side).
const lastTrained = () => remember('lastTrained', () => {
  const last = {};
  for (const session of state.sessions) {
    if (session.date > todayIso()) continue;
    for (const exercise of session.exercises) {
      const rule = musclesFor(exercise.name);
      if (!rule) continue;
      const working = validSets(exercise).filter((set) => !set.warmup);
      const count = working.length;
      const best = count && count < 2 ? bestOverall(exercise.name) : 0;
      const heavy = best > 0 && Math.max(...working.map((set) => setValue(exercise.name, set))) >= best * 0.85;
      for (const [keys, share] of [[rule[1], 1], [rule[2] ?? [], 0.5]]) for (const key of keys) if ((count * share >= 1 || (heavy && count >= 1)) && !(last[key] > session.date)) last[key] = session.date;
    }
    for (const part of cardioParts(session)) for (const key of intenseRule(part)?.[1] || []) if (!(last[key] > session.date)) last[key] = session.date;
  }
  return last;
});
const trainedWhen = (date) => {
  if (!date) return '–';
  const ago = daysBetween(date, todayIso());
  // Narrow rows show only the number of days, so today is 0 there (a long word would cut the muscle's name).
  return ago === 0 ? '<span class="tierShort">Today</span><span class="todayNum">0</span>' : `${ago}<span class="tierLong">d ago</span><span class="tierShort">d</span>`;
};
// Whole days until a muscle is ready again (0 = ready).
const daysLeft = ({ remaining }, key) => (remaining[key] > 0 ? Math.max(1, Math.ceil(remaining[key])) : 0);

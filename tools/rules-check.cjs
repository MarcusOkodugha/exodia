// What the numbers mean, held still (Marcus, 26 Dec: "I never said to change it but it was"). v704 mended one lift's 248% and changed
// the % of every lift with it; nothing noticed. This reads a made-up log in the real page and writes down what every rule he decided says
// about it: the %, PRs, warm-ups, Exodia, recovery, levels, what a typed line becomes. Any answer that differs from
// tools/rules-signed-off.json fails, with the rule and his decision, also when you meant to change something else.
// A rule may change only on his word. Then: YES="his words, 26 Dec" sh tools/with-server.sh node tools/rules-check.cjs
// writes the new answers and keeps his words in the file. Never make up or stretch a yes: no words from him, no change.
// Use: sh tools/with-server.sh node tools/rules-check.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const FILE = process.env.SIGNED || path.join(__dirname, 'rules-signed-off.json');

/* Every rule: what Marcus decided, and when. */
const DECIDED = {
  percent: 'The % beside a set is of your heaviest real single, never an estimate or RPE (8 Nov, again 26 Dec); over 100% only with a PR (4, 5 and 6 Dec)',
  e1rm: 'e1RM is the estimate, and only a real single is called 1RM (22 Dec)',
  pr: 'A PR is only a set really lifted: a heavier single, or more kg than ever for that many reps; never RPE (8 Nov). The highest e1RM ever is one too, with any number of reps (28 Dec)',
  best: 'The best set of a day is the one with the highest e1RM, 10 reps or 11 (28 Dec), and a single heavier than ever before it',
  warmups: 'Warm-ups only on the big lifts, only at the start, only under 80% of your e1RM (30 Nov)',
  exodia: 'Exodia is a rolling 10 days: 2 heavy presses, a heavy deadlift, legs (squat, hack squat or leg press at 80%), arms, 2 moves (12 Nov, legs 5 Dec)',
  recovery: 'Recovery has four steps; heavy days take the full time; only intense cardio counts (6 Nov, 7 Dec)',
  levels: 'Reps count: a set is its e1RM (26 Dec). A muscle has its main lift\'s level and a weaker lift never lowers it (15 Nov); abs one level harder (3 Dec); incline against bench (30 Nov)',
  typed: 'What a typed line becomes: no reps is 1 rep (13 Dec), squat 5x5 is 5 kg for 5, pull ups 3x8 is 3 sets (22 Dec)',
  kinds: 'a day of only movement is named by what you did, the longest first, two at most, as a day of lifts is; after lifts stands the longest activity',
  rides: 'A ride shows distance and time: what you said as you said it, the other with ~ at 18 km/h, 25 when intense (1 Jan); a run, a swim and other movement keep the distance you said, with the time when you said it (2 Jan); old rides as before',
  names: 'One lift has one name; variants stay their own (22 Nov, 21 Dec); plain leg curl is the seated one (5 Dec)',
  shortcuts: 'B, S, D, L and the other shortcuts (29 and 30 Nov)'
};
const TYPED = ['bench 100x5', 'squat 140 5', 'squat 5x5', 'pull ups 3x8', 'dips +20 8', 'dips bw 12', 'plank 1 min', 'leg extension 60', 'bench 110 squat 150 deadlift 210', 'bänk 100 5', 'incline smith press 60 6 80 6', 'bench 100 3x5', 'ran 5k in 27 minutes', 'bike 10 min intense', 'hammer curl 15x12 20x12', 'leg curl 40 10', 'sit ups 30', '1.5 kilometer bike', 'bike 10 km in 30 min', 'ran 5k'];
const NAMES = ['Leg Curl', 'Lying Leg Curl', 'Pause Squat', 'Pull-ups', 'Squat (Barbell)', 'Seated Overhead Press', 'Trap Bar Deadlift', 'Lat Pullover', 'Decline Sit Up', 'Rope Pushdown'];

(async () => {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 393, height: 852 }, timezoneId: 'Europe/Stockholm', serviceWorkers: 'block' });
  const errors = []; page.on('pageerror', (error) => errors.push(error.message));
  await page.clock.setFixedTime(new Date('2026-06-15T12:00:00+02:00')); /* the same day for ever, so the answers are too */
  await page.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: /features/.test(route.request().url()) ? '{"launched":["friends","body3d","cardio","notifications"]}' : route.request().url().includes('/api/sync') ? '{"admin":false,"cursor":1,"sessions":[],"meta":null}' : '{}' }));
  await page.addInitScript(() => {
    const day = (ago, exercises, more = {}) => { const at = new Date(Date.UTC(2026, 5, 15 - ago)).toISOString().slice(0, 10); return { date: at, cardio: 0, ...more, exercises: exercises.map(([name, ...sets]) => ({ name, sets: sets.map(([kg, reps, extra]) => ({ kg: String(kg), reps: String(reps), ...extra })) })) }; };
    const sessions = [
      day(200, [['Bench Press', [120, 1], [100, 5]], ['Squat', [150, 3]], ['Deadlift', [200, 1]]]),
      day(170, [['Bench Press', [130, 1], [110, 5]], ['Deadlift', [220, 1], [180, 5]], ['Machine Chest Press', [40, 1], [100, 8]]]),
      day(140, [['Bench Press', [145, 1], [120, 8]], ['Squat', [170, 1], [140, 6]], ['Pull-Up', [0, 11], [20, 5]]]), /* 120 x 8 is a higher estimate than the 145 single */
      day(110, [['Deadlift', [250, 1], [200, 5]], ['Machine Chest Press', [110, 8]], ['Triceps Pushdown', [40, 10], [40, 10]], ['Hammer Curl', [18, 10], [18, 10]]]),
      day(80, [['Overhead Press', [60, 5], [70, 1]], ['Leg Press', [200, 10], [240, 6]], ['Incline Bench Press', [100, 5]], ['Sit-Up', [0, 40], [0, 30]]]),
      day(50, [['Bench Press', [60, 5], [100, 5], [145, 1], [100, 10]], ['Leg Extension', [60, 12], [70, 10], [70, 10]], ['Lat Pulldown', [65, 10], [65, 10]]]),
      day(20, [['Bench Press', [100, 5], [130, 2, { rpe: '8' }]], ['Machine Chest Press', [120, 8]], ['Pull-Up', [0, 11]], ['Triceps Pushdown', [47.5, 10], [47.5, 10]]]),
      day(9, [['Bench Press', [120, 5], [122.5, 5]], ['Triceps Pushdown', [45, 10], [45, 10]]]),
      day(7, [['Deadlift', [140, 5], [215, 3]]], { cardio: 30, cardioParts: [{ name: 'Football', minutes: 90 }] }),
      day(5, [['Leg Press', [200, 10], [220, 8]], ['Seated Leg Curl', [50, 10], [50, 10], [50, 10]]]),
      day(3, [['Overhead Press', [62.5, 5]], ['Lateral Raise', [6, 10], [6, 10]]], { cardio: 45, cardioParts: [{ name: 'Cycling', minutes: 45 }] }),
      day(1, [['Incline Bench Press', [90, 8], [90, 8]], ['Hammer Curl', [20, 10], [20, 8]]])
    ];
    localStorage.setItem('exodia.v1', JSON.stringify({ version: 1, deviceId: 'rules', name: 'Test', started: true, bests: {}, body: { kg: 90, sex: 'male', cm: 185, age: 30 }, sessions, log: [] }));
    localStorage.setItem('exodia.highlightsSeen', 'x');
  });
  await page.goto(`${process.env.BASE}/`); await page.waitForTimeout(1500);
  const answers = await page.evaluate(({ typed, names }) => {
    const out = { percent: {}, e1rm: {}, pr: {}, best: {}, warmups: {}, exodia: {}, recovery: {}, levels: {}, typed: {}, rides: {}, kinds: {}, names: {}, shortcuts: {} };
    const safe = (fn) => { try { return fn(); } catch (error) { return `(${String(error.message).slice(0, 80)})`; } };
    const text = (html, pick) => { const at = document.createElement('div'); at.innerHTML = html; return at.querySelector(pick)?.textContent || ''; };
    for (const session of sortedSessions()) for (const exercise of session.exercises) {
      const cells = setCells(session, exercise);
      exercise.sets.forEach((set, index) => { const key = `${session.date} ${exercise.name} ${index + 1}: ${set.kg} x ${set.reps}${set.rpe ? ` @${set.rpe}` : ''}`, html = safe(() => cells(set)); out.percent[key] = text(html, '.setPct'); out.e1rm[key] = text(html, '.e1rm'); if (text(html, '.prPill')) out.pr[key] = 'PR'; });
    }
    const S = (kg, reps) => ({ kg: String(kg), reps: String(reps) });
    for (const [name, sets] of [['Bench Press', [S(20, 8), S(60, 5), S(100, 5), S(120, 5)]], ['Hammer Curl', [S(8, 10), S(18, 10)]], ['Squat', [S(60, 5), S(140, 5), S(60, 15)]]]) out.warmups[`${name}: ${sets.map((set) => `${set.kg} x ${set.reps}`).join(', ')}`] = safe(() => { const list = sets.map((set) => ({ ...set })), marked = markWarmups(name, list) || list; return marked.map((set) => (set.warmup ? 'W' : '-')).join(' '); });
    const card = safe(() => exodiaHistory()); out.exodia = { counts: JSON.stringify(card.counts), days: JSON.stringify(card.pieceDays), blue: String(card.active), hits: String(card.hits), needs: safe(() => PIECES.map((piece) => `${piece.id} ${piece.target}`).join(', ')), window: String(EXODIA_DAYS) };
    const load = muscleLoad(), levels = muscleLevels() || {};
    for (const [key] of MUSCLES) { if (key in load.fresh) out.recovery[key] = `${safe(() => recoveryStep(load, key)) || 'never'}, ${daysLeft(load, key)} days`; if (levels[key] !== undefined) out.levels[key] = Number(levels[key]).toFixed(2); }
    for (const line of typed) out.typed[line] = safe(() => { const got = parseLocally(line) || parseLocally(devLines(line)); /* as 17-send reads it */ return got ? JSON.stringify({ ...(got.entries ? { entries: got.entries } : got) }).replace(/"(heard|raw|text)":"[^"]*",?/g, '') : 'asks the AI'; });
    const mine = state, date = '2026-06-10', ride = (what, steps, was = {}) => { try { state = { ...mine, sessions: [{ date, cardio: 0, exercises: [], ...was }] }; out.rides[what] = safe(() => { let said = ''; for (const step of steps) { const got = typeof step === 'string' ? parseLocally(step) : step; addEntries(got, date); said = describeAdd(got, date); } return `${cardioParts(sessionFor(date)).map((part) => `${part.name} ${cardioAmount(part)}`).join(' | ')} (${said.replace(/ (to|on) .*/, '')})`; }); } finally { state = mine; } };
    for (const line of ['1.5 kilometer bike', '1.5 km bike intense', 'bike 10 min', 'bike 10 min intense', 'bike 10 km in 30 min', 'cyklade 1 mil', 'bike 100 m', 'bike 40 km intense', 'bike 2 hours', 'ran 5k', 'walk 20 min']) ride(line, [line]);
    ride('twice, distance', ['bike 1.5 km', 'bike 3 km']); ride('twice, time', ['bike 10 min', 'bike 20 min']); ride('distance, then time', ['bike 1.5 km', 'bike 10 min']);
    ride('from the AI, 1.5 km', [{ exercises: [], cardioMinutes: 4, cardioName: 'Cycling', cardioMeters: 1500, cardioGuess: true }]); ride('from the AI, swim 500 m', [{ exercises: [], cardioMinutes: 30, cardioName: 'Swimming', cardioMeters: 500, cardioGuess: true }]);
    ride('bike 10 min, no: 20', ['bike 10 min', { exercises: [], cardioMinutes: 20, cardioTotal: true }]); ride('bike 1.5 km, no: it took 7 min', ['bike 1.5 km', { exercises: [], cardioMinutes: 7, cardioName: 'Cycling', cardioTotal: true }]);
    ride('an old ride of 4 min', [], { cardio: 4, cardioName: 'Cycling' }); ride('an old ride of 90 km', [], { cardio: 216, cardioName: 'Cycling', cardioParts: [{ name: 'Cycling', minutes: 216, meters: 90000, guess: true }] });
    for (const line of ['ran 5k in 27 minutes', 'ran 30 minutes, 5 km', 'swam 500 m', 'swam 500 meters in 15 min', 'sprang en mil', 'walk 3 km']) ride(line, [line]);
    ride('ran 5k, no: it took 27 min', ['ran 5k', { exercises: [], cardioMinutes: 27, cardioName: 'Running', cardioTotal: true }]); ride('ran 5k in 27 min, then 20 min', ['ran 5k in 27 min', 'ran 20 min']);
    for (const parts of [[['Cycling', 4], ['Hiking', 90]], [['Cycling', 45]], [['Cycling', 20], ['Running', 30], ['Cycling', 15]], [['Swimming', 10], ['Running', 30], ['Cycling', 20]], [['Movement', 60], ['Running', 30]], [['Movement', 30]]]) out.kinds[parts.map(([name, minutes]) => `${name} ${minutes} min`).join(', ')] = safe(() => dayKind({ date, exercises: [], cardio: parts.reduce((sum, [, minutes]) => sum + minutes, 0), cardioName: parts[0][0], cardioParts: parts.map(([name, minutes]) => ({ name, minutes })) }));
    for (const [what, lifts, name] of [['Bench and 20 min Cycling', ['Bench Press'], 'Cycling'], ['Bench, Deadlift and 20 min Cycling', ['Bench Press', 'Deadlift'], 'Cycling'], ['Bench and 20 min without a name', ['Bench Press'], 'Movement'], ['Bench alone', ['Bench Press'], '']]) out.kinds[what] = safe(() => dayKind({ date, exercises: lifts.map((lift) => ({ name: lift, sets: [S(100, 5)] })), cardio: name ? 20 : 0, ...(name ? { cardioName: name } : {}) }));
    for (const name of names) out.names[name] = safe(() => strengthLogName(name));
    /* reps over 10 beside fewer (Marcus, 28 Dec), on a log of its own */
    const own = state, I = 'Incline Bench Press', on = (date, ...sets) => ({ date, cardio: 0, exercises: [{ name: I, sets }] });
    for (const [what, last] of [['100 x 11 after 100 x 10', [S(110, 3), S(100, 11)]], ['100 x 10 again', [S(100, 10)]], ['60 x 20, lighter and no best', [S(60, 20)]], ['90 x 12, the most for 12', [S(90, 12)]], ['112.5 x 1 and 100 x 11', [S(112.5, 1), S(100, 11)]], ['100 x 9 @7, a best only with RPE', [{ ...S(100, 9), rpe: '7' }]]]) {
      try { state = { ...own, sessions: [on('2026-05-01', S(95, 10)), on('2026-05-05', S(97.5, 10)), on('2026-05-10', S(100, 10), S(80, 15)), on('2026-05-15', S(110, 1)), on('2026-05-20', ...last)] }; lastSaved = `rules ${what}`;
        const day = state.sessions.at(-1); out.best[what] = safe(() => { const { set } = topSets(day)[0]; return `${set.kg} x ${set.reps}, PR: ${last.filter((one) => prKind(I, day.date, one)).map((one) => `${one.kg} x ${one.reps}`).join(' and ') || 'none'}, e1RM ${Math.round(bestOverall(I))}`; });
      } finally { state = own; lastSaved = 'rules done'; }
    }
    out.shortcuts = safe(() => Object.fromEntries(Object.entries(SHORTCUTS).map(([key, value]) => [key, String(value)])));
    return out;
  }, { typed: TYPED, names: NAMES });
  await browser.close();
  if (process.env.PRINT) { console.log(JSON.stringify(answers, null, 1)); return; }

  const signed = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : { yes: [], answers: {} }, changed = [];
  for (const rule of Object.keys(DECIDED)) {
    const was = signed.answers[rule] || {}, is = answers[rule];
    if (!is || typeof is !== 'object' || !Object.keys(is).length) { changed.push([rule, ['nothing could be read any more']]); continue; }
    const lines = [...new Set([...Object.keys(was), ...Object.keys(is)])].filter((key) => was[key] !== is[key]).map((key) => `${key}: ${was[key] ?? 'nothing'} -> ${is[key] ?? 'nothing'}`);
    if (lines.length) changed.push([rule, lines]);
  }
  for (const error of errors) console.log(`FAIL page error: ${error}`);
  if (errors.length) process.exit(1);
  if (changed.length && process.env.YES) {
    const words = process.env.YES.trim();
    if (words.length < 12 || !/\d/.test(words)) { console.log('FAIL YES must be Marcus\'s own words with the date'); process.exit(1); }
    signed.yes.push({ rules: changed.map(([rule]) => rule), words, answers: changed.reduce((sum, [, lines]) => sum + lines.length, 0) }); signed.answers = Object.fromEntries(Object.keys(DECIDED).map((rule) => [rule, answers[rule]]));
    fs.writeFileSync(FILE, `${JSON.stringify(signed, null, 1)}\n`);
    console.log(`Signed off: ${changed.map(([rule, lines]) => `${rule} (${lines.length})`).join(', ')}`); return;
  }
  for (const [rule, lines] of changed) console.log(`FAIL ${rule} changed. Marcus decided: ${DECIDED[rule]}\n${lines.slice(0, 6).map((line) => `FAIL   ${line}`).join('\n')}${lines.length > 6 ? `\nFAIL   and ${lines.length - 6} more` : ''}`);
  if (changed.length) { console.log('FAIL Change it back, or ask Marcus first (how to sign his yes: top of tools/rules-check.cjs).'); process.exit(1); }
  console.log(`Rules check passed: ${Object.keys(DECIDED).reduce((sum, rule) => sum + Object.keys(answers[rule]).length, 0)} answers as Marcus decided.`);
})();

// One thing, one name (Marcus, 21 Dec: Walk and Walking were two rows). Lifts, movement, moved days, imports and search,
// checked in the real page with a made-up log. Use: node tools/names-check.cjs. Exits 1 on any problem.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '../public');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer((request, response) => {
  let file = path.join(root, decodeURIComponent(request.url.split('?')[0]));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
  response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(response);
});

(async () => {
  await new Promise((done) => server.listen(0, done));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 393, height: 852 }, serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: new URL(route.request().url()).pathname === '/api/sync' ? '{"admin":false,"cursor":1,"sessions":[],"meta":null}' : '{}' }));
  await page.addInitScript(() => localStorage.setItem('exodia.v1', JSON.stringify({ version: 1, deviceId: 'names', name: 'Test', started: true, bests: {}, body: { kg: 90, sex: 'male', cm: 185 }, sessions: [], log: [] })));
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForTimeout(1200);
  const problems = await page.evaluate(() => {
    const bad = [];
    const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${what}: got ${JSON.stringify(got)}, should be ${JSON.stringify(want)}`); };
    const set = (kg, reps) => ({ kg: String(kg), reps: String(reps) });
    const day = (offset, exercises = [], more = {}) => ({ date: addDays(todayIso(), -offset), cardio: 0, exercises: exercises.map(([name, ...sets]) => ({ name, sets })), ...more });
    /* No lift swallows another: every library lift keeps its name, no two share a key, no old name leads to another old name. */
    for (const entry of LIBRARY) same(`library ${entry.name}`, strengthLogName(entry.name), entry.name);
    same('library keys', new Set(LIBRARY.map((entry) => liftKey(entry.name))).size, LIBRARY.length);
    for (const [old, name] of Object.entries(RENAMED)) { same(`old name ${old}`, strengthLogName(old), name); same(`new name ${name}`, strengthLogName(name), name); }
    /* Names that mean something else, or could, stay. */
    for (const name of ['Dumbbell Press', 'Row', 'Press', 'Curl', 'Machine Row', 'Pause Squat', 'Sumo Deadlift', 'Banded Bench Press', 'High Bar Squat', 'Single Leg Extension', 'Dumbbell Romanian Deadlift', 'Kettlebell Swing', 'Triceps Extension']) same(`stays ${name}`, strengthLogName(name), name);
    for (const [name, want] of [['Pull-ups', 'Pull-Up'], ['pullups', 'Pull-Up'], ['Lat Pulldowns', 'Lat Pulldown'], ['Lat Pull-Down', 'Lat Pulldown'], ['bench press', 'Bench Press'], ['Squats', 'Squat'], ['Squat (Barbell)', 'Squat'], ['Bench Press (Dumbbell)', 'Dumbbell Bench Press'], ['Lateral Raise (Dumbbell)', 'Lateral Raise'], ['DB Row', 'Dumbbell Row'], ['Cable Flyes', 'Cable Fly'], ['Tricep Pushdowns', 'Triceps Pushdown'], ['Barbell Back Squat', 'Squat'], ['Weighted Dips', 'Dips'], ['Face Pulls', 'Face Pull'], ['T Bar Row', 'T-Bar Row']]) same(name, strengthLogName(name), want);
    for (const [name, want] of [['Walking', 'Walk'], ['walks', 'Walk'], ['Evening Walk', 'Walk'], ['Promenad', 'Walk'], ['Jogging', 'Running'], ['Morning run', 'Running'], ['Bike Ride', 'Cycling'], ['Soccer', 'Football'], ['fotboll', 'Football'], ['padel', 'Padel'], ['Cross-trainer', 'Elliptical'], ['Rowing Machine', 'Rowing'], ['Hike', 'Hiking'], ['MMA', 'MMA'], ['Längdskidor', 'Längdskidor'], ['Spinning', 'Spinning'], ['Table Tennis', 'Table Tennis'], ['Tennis', 'Tennis'], ['American Football', 'American Football'], ['Cardio', 'Movement'], ['', 'Movement']]) same(`movement ${name}`, movementName(name), want);
    /* A saved log: rows of one lift on one day join, every set kept; your own lift takes the spelling you use most. */
    state.sessions = [day(1, [['Pull-Ups', set(0, 8)], ['Pull-Up', set(0, 7)], ['Sit Ups', set(0, 20)]]), day(3, [['Lat Pulldowns', set(60, 10)], ['Sit Up', set(0, 25)]]), day(5, [['Lat Pulldown', set(65, 8)], ['Sit Up', set(0, 30)]])];
    same('tidied', renameOld(), true);
    same('names', state.sessions.map((one) => one.exercises.map((exercise) => `${exercise.name} ${exercise.sets.length}`)), [['Pull-Up 2', 'Sit Up 1'], ['Lat Pulldown 1', 'Sit Up 1'], ['Lat Pulldown 1', 'Sit Up 1']]);
    same('tidied once', renameOld(), false);
    view.launched = ['cardio'];
    /* Movement: one row on Trends, whatever it was called, and typing the other name adds to today's row. */
    state.sessions = [day(0, [], { cardio: 30, cardioName: 'Walking' }), day(2, [], { cardio: 60, cardioName: 'Walk' }), day(4, [], { cardio: 45, cardioName: 'Evening Walk' }), day(6, [], { cardio: 20, cardioName: 'Soccer' })];
    addEntries({ cardioMinutes: 15, cardioName: 'Walk' });
    same('today after "walk 15"', cardioParts(sessionFor(todayIso())).map((part) => `${part.name} ${part.minutes}`), ['Walk 45']);
    const box = document.createElement('div'); box.innerHTML = renderCardio();
    same('Trends', [...box.querySelectorAll('.cardioName')].map((one) => one.textContent), ['Walk', 'Football']);
    for (const word of ['walk', 'walking', 'promenad']) same(`search ${word}`, searchLocal(word).length, 3);
    /* A moved day keeps what the cardio was. */
    state.sessions = [day(0, [], { cardio: 30, cardioName: 'Walk' }), day(1, [], { cardio: 60, cardioName: 'Walking' }), day(2, [], { cardio: 40, cardioName: 'Football' })];
    moveSession(sessionFor(addDays(todayIso(), -1)), todayIso()); moveSession(sessionFor(addDays(todayIso(), -2)), todayIso());
    same('moved days', cardioParts(sessionFor(todayIso())).map((part) => `${part.name} ${part.minutes}`), ['Walk 90', 'Football 40']);
    state.sessions = [day(2, [], { cardio: 40, cardioName: 'Football' })];
    applyEdits({ move: [{ from: addDays(todayIso(), -2), to: todayIso() }] });
    same('moved by a note', state.sessions.map((one) => cardioParts(one).map((part) => `${part.name} ${part.minutes}`)), [['Football 40']]);
    /* The same file twice adds nothing, under the lift's one name; its cardio keeps its name. */
    state.sessions = [];
    const file = () => [day(3, [['Triceps Pushdown With Rope', set(30, 10)], ['Lat Pulldowns', set(60, 10)]], { cardio: 25, cardioName: 'Walking' })];
    mergeImported(file()); mergeImported(file());
    same('imported twice', state.sessions[0].exercises.map((exercise) => `${exercise.name} ${exercise.sets.length}`), ['Rope Pushdown 1', 'Lat Pulldown 1']);
    same('imported cardio', cardioParts(state.sessions[0]).map((part) => `${part.name} ${part.minutes}`), ['Walk 25']);
    same('typed elliptical', parseCardio('elliptical 20 min'), { cardio: 20, cardioName: 'Elliptical' });
    return bad;
  });
  await browser.close();
  server.close();
  problems.push(...errors);
  if (problems.length) { console.log(`Names check: ${problems.length} problem(s)\n  ${problems.join('\n  ')}`); process.exit(1); }
  console.log('Names check passed: one row per lift and activity.');
})();

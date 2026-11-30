// Which muscles each lift works, checked without a browser (Marcus, 30 Nov: "Decline Sit Up" lit the chest because
// "decline" sat in the bench rule). Run: node tools/muscle-check.cjs. Exits 1 on any problem. core-flows runs it too.
//
// 1. Every library lift has its muscles written out in LIFT_MUSCLES.
// 2. The fallback for names the library doesn't know agrees with the table on every library name and alias, so a
//    lift typed a little differently still lands on the same muscles.
// 3. Names that went wrong before, and other easy traps, land where they should.
// 4. Words that only say how or on what (incline, decline, seated, close-grip, a brand, a machine) never change the
//    main muscle of a movement: each movement is tried with each of them.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const core = fs.readFileSync(path.join(root, 'public/js/01-core.js'), 'utf8');
const card = fs.readFileSync(path.join(root, 'public/js/04-exodia-card.js'), 'utf8');
const libStart = core.indexOf('const LIBRARY = [');
const LIBRARY = eval(`(${core.slice(libStart + 'const LIBRARY = '.length, core.indexOf('\n];', libStart) + 2)})`);
const block = card.slice(card.indexOf('// <muscles>'), card.indexOf('// </muscles>'));
const { LIFT_MUSCLES, MUSCLE_RULES, musclesFor, muscleName } = new Function('LIBRARY', `${block}; return { LIFT_MUSCLES, MUSCLE_RULES, musclesFor, muscleName };`)(LIBRARY);
const fallback = (name) => MUSCLE_RULES.find(([pattern]) => pattern.test(muscleName(name)));
const main = (found) => (found ? found[1].join('+') : 'nothing');
const problems = [];

for (const entry of LIBRARY) if (!LIFT_MUSCLES[entry.name]) problems.push(`${entry.name}: in the library but not in LIFT_MUSCLES`);
for (const name of Object.keys(LIFT_MUSCLES)) if (!LIBRARY.some((entry) => entry.name === name)) problems.push(`${name}: in LIFT_MUSCLES but not in the library`);

for (const entry of LIBRARY) {
  const want = LIFT_MUSCLES[entry.name]?.[0].join('+');
  for (const name of [entry.name, ...(entry.aliases || [])]) {
    // Short codes (bp, dl, sq) and bare words ("press", "sumo") are aliases for the library's matcher, not names anyone logs.
    if (name !== entry.name && (name.length <= 3 || /^(press|sumo|bulgarian|flies|t.?bar|trap bar|hex bar|ssb|close.?grip|closegrip)$/.test(name))) continue;
    const got = main(fallback(name));
    if (want && got !== want) problems.push(`"${name}" (${entry.name}): the fallback says ${got}, the table says ${want}`);
  }
}

const EXPECT = {
  'Decline Sit Up': 'abs', 'Decline Sit-Up': 'abs', 'Incline Sit-Up': 'abs', '45° Sit Up': 'abs', 'Lying Vertical Sit-Up': 'abs', 'Decline Crunch': 'abs',
  'Machine Crunch': 'abs', 'Cable Crunch': 'abs', 'Hanging Leg Raise': 'abs', 'Ab Wheel Rollout': 'abs',
  'Iso-lateral Bench (Hammer Strength)': 'chest', 'Iso-lateral Incline Bench (Hammer Strength)': 'chest', 'Iso-lateral Lat Pulldown (Hammer Strength)': 'upperBack',
  'Iso-lateral Shoulder Press (Hammer Strength)': 'shoulders', 'Hammer Strength Row': 'upperBack', 'HS MRS Shoulder press': 'shoulders', 'Nutilus chest press': 'chest',
  'Seated Dumbbell Press': 'shoulders', 'Seated Machine Chest Press': 'chest', 'Incline Machine Chest Press': 'chest', 'Decline Bench Press': 'chest', 'Decline Dumbbell Press': 'chest',
  'Reverse Dumbbell Flyes': 'rearDelts', 'Reverse Machine Fly': 'rearDelts', 'Rear Delt Fly': 'rearDelts', 'Cable Fly': 'chest', 'Pec Deck': 'chest',
  'Barbell Wrist Curl': 'forearms', 'Reverse Wrist Curl': 'forearms', 'Incline Dumbbell Curl': 'biceps', 'Hammer Curl': 'biceps+forearms', 'Bayesian Curl': 'biceps',
  'Close-Grip Lat Pulldown': 'upperBack', 'Close-Grip Bench Press': 'triceps', 'Close Grip Seated Row': 'upperBack', 'Dumbbell Pullover': 'upperBack',
  'Single Arm Cable Kick-back': 'triceps', 'Glute Kickback': 'glutes', 'Overhead Triceps Extension': 'triceps', 'Leg Extension': 'quads', 'Back Extension': 'lowerBack',
  'Lateral Raise (Lean In)': 'shoulders', 'Dumbbell Front Raise': 'shoulders', 'Upright Row': 'shoulders', 'Calf Raise': 'calves', 'Single Leg Standing Calf Raise': 'calves',
  'Leg Press': 'quads+glutes', 'One-Legged Seated Leg Press': 'quads+glutes', 'Hip Thrust Machine': 'glutes', 'Hip Adduction Machine': 'adductors',
  'Landmine Row': 'upperBack', 'Seated Cable Row': 'upperBack', 'Rack Pull': 'lowerBack+glutes+traps', 'Weighted Pull-Up': 'upperBack', 'Push-Up': 'chest', 'Dips': 'triceps',
};
for (const [name, want] of Object.entries(EXPECT)) { const got = main(musclesFor(name)); if (got !== want) problems.push(`"${name}": ${got}, should be ${want}`); }

// Each movement with each word that only says how or on what: the main muscle stays the movement's own.
const MOVES = { 'bench press': 'chest', 'chest press': 'chest', 'fly': 'chest', 'shoulder press': 'shoulders', 'lateral raise': 'shoulders', 'row': 'upperBack', 'lat pulldown': 'upperBack',
  'pull-up': 'upperBack', 'curl': 'biceps', 'triceps extension': 'triceps', 'pushdown': 'triceps', 'squat': 'quads+glutes', 'leg press': 'quads+glutes', 'leg curl': 'hamstrings',
  'calf raise': 'calves', 'sit-up': 'abs', 'crunch': 'abs', 'shrug': 'traps', 'hip thrust': 'glutes', 'deadlift': 'hamstrings+glutes+lowerBack+traps', 'reverse fly': 'rearDelts' };
const HOW = ['incline', 'decline', 'flat', 'seated', 'standing', 'lying', 'kneeling', 'single arm', 'one arm', 'single leg', 'close grip', 'wide grip', 'neutral grip', 'cable', 'dumbbell', 'barbell',
  'machine', 'smith machine', 'weighted', 'assisted', 'banded', 'pause', 'tempo', '45°', 'iso-lateral', 'hammer strength', 'hs', 'nautilus', 'technogym', 'plate loaded', 'ez bar'];
let tried = 0;
// Real lifts of their own, not variants: a close-grip bench is a triceps lift, a single-leg curl is a leg curl.
const OWN = new Set(['close grip bench press', 'single leg curl']);
for (const [move, want] of Object.entries(MOVES)) for (const how of HOW) for (const name of [`${how} ${move}`, `${move} (${how})`]) {
  if (OWN.has(name)) continue;
  tried += 1;
  const got = main(musclesFor(name));
  if (got !== want) problems.push(`"${name}": ${got}, should be ${want}`);
}

if (problems.length) { console.log(`Muscle check: ${problems.length} problem(s)\n  ${problems.join('\n  ')}`); process.exit(1); }
console.log(`Muscle check passed: ${LIBRARY.length} library lifts, their aliases, ${Object.keys(EXPECT).length} known traps and ${tried} variants.`);

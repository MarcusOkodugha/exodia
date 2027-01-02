'use strict';
// Start-up: storage, sync with the server, dates, the exercise library, icons.

// A colour from theme.css, the one place colours are set (the hex after it is only used if the theme can't be read).
const themeColour = (name, fallback) => {
  try { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback; } catch { return fallback; }
};
const CLAY_HEX = themeColour('--clay', '#C96442');
// Dev colours (the dev menu, this device only): colours and finishes picked there lie over theme.css before anything
// reads it, and change live. finish: 1 titanium, 2 Silver Surfer chrome; unset is what everyone has: Elite is Silver
// Surfer (Marcus's colour, 26 Dec: "for everybody"), the rest matte.
const LOOK_KEY = 'exodia.look';
const LOOK_PARTS = [['--bodySkin', 'Hands, feet, head'], ['--bodyPlain', 'Plain muscle'], ['--levelBeginner', 'Beginner'], ['--levelNovice', 'Novice'], ['--levelIntermediate', 'Intermediate'], ['--levelAdvanced', 'Advanced'], ['--levelElite', 'Elite']];
let look = (() => { try { return JSON.parse(localStorage.getItem(LOOK_KEY)) || {}; } catch { return {}; } })();
const LOOK_FINISH = { '--levelElite': 2 };
const finishOf = (name) => look.finish?.[name] ?? LOOK_FINISH[name] ?? 0;
const mixHex = (hex, to, share) => '#' + [1, 3, 5].map((at) => Math.round(parseInt(hex.slice(at, at + 2), 16) * (1 - share) + to * share).toString(16).padStart(2, '0')).join('');
const applyLook = () => {
  const root = document.documentElement.style, colours = look.colours || {};
  for (const [name] of LOOK_PARTS) colours[name] ? root.setProperty(name, colours[name]) : root.removeProperty(name);
  /* the light halves of the head marks; every other shade of Elite is mixed from it in theme.css */
  const derived = { '--bodyHeadBlueLight': colours['--levelElite'] && mixHex(colours['--levelElite'], 255, 0.65), '--bodyHeadClayLight': colours['--levelAdvanced'] && mixHex(colours['--levelAdvanced'], 255, 0.5) };
  for (const [name, hex] of Object.entries(derived)) hex ? root.setProperty(name, hex) : root.removeProperty(name);
};
applyLook();
const STORE_KEY = 'exodia.v1';
// Exodia: a heavy set is a top set at least 80% of your best; everything counts over the last 10 days.
const HEAVY_SHARE = 0.8;
// Legs and arms count from half of your best on that lift (a warm-up with the empty bar doesn't).
const WORK_SHARE = 0.5;
/* Legs for Exodia (Marcus, 5 Dec): only the big leg lifts count, one working set at 80% like the presses and the deadlift; leg curls,
   extensions, calves and hip thrusts are training but not the legs piece. */
const EXODIA_LEGS = new Set(['Squat', 'Front Squat', 'Pause Squat', 'Box Squat', 'Safety Bar Squat', 'Smith Machine Squat', 'Hack Squat', 'Leg Press']);
const EXODIA_DAYS = 10;

const LIBRARY = [
  { name: 'Bench Press', piece: 'push', heavy: true, aliases: ['bench', 'bench press', 'bp', 'barbell bench press', 'flat bench', 'flat bench press', 'flat barbell bench press', 'bänkpress', 'bänk', 'bänk press', 'bank press', 'bankpress'] },
  { name: 'Incline Bench Press', piece: 'push', heavy: true, aliases: ['incline', 'incline bench', 'incline bench press'] },
  { name: 'Incline Dumbbell Press', piece: 'push', heavy: true, aliases: ['incline db', 'incline dumbbell', 'incline dumbbell press'] },
  { name: 'Dumbbell Bench Press', piece: 'push', heavy: true, aliases: ['db bench', 'dumbbell bench', 'dumbbell press', 'dumbbell chest press'] },
  { name: 'Overhead Press', piece: 'push', heavy: true, aliases: ['ohp', 'overhead press', 'press', 'military press', 'axelpress', 'militärpress', 'stående press'] },
  { name: 'Dips', piece: 'push', heavy: false, aliases: ['dips', 'dip', 'bar dip', 'bar dips'] },
  { name: 'Pause Bench Press', piece: 'push', heavy: true, aliases: ['pause bench', 'pause bench press', 'paused bench'] },
  { name: 'Close-Grip Bench Press', piece: 'push', heavy: true, aliases: ['close grip', 'close grip bench', 'close-grip bench', 'closegrip'] },
  { name: 'Deadlift', piece: 'pull', heavy: true, aliases: ['deadlift', 'deadlifts', 'dl', 'marklyft', 'barbell deadlift', 'conventional deadlift'] },
  { name: 'Sumo Deadlift', piece: 'pull', heavy: true, aliases: ['sumo', 'sumo deadlift'] },
  { name: 'Barbell Row', piece: 'pull', heavy: false, aliases: ['row', 'rows', 'barbell row', 'rodd', 'stångrodd', 'skivstångsrodd'] },
  { name: 'Pull-Up', piece: 'pull', heavy: false, aliases: ['pullup', 'pullups', 'pull-up', 'pull-ups', 'pull up', 'pull ups', 'räckhäv'] },
  { name: 'Chin-Up', piece: 'pull', heavy: false, aliases: ['chins', 'chin-up', 'chin-ups', 'chinup', 'chinups', 'chin up', 'chin ups'] },
  { name: 'Lat Pulldown', piece: 'pull', heavy: false, aliases: ['pulldown', 'lat pulldown', 'lat pull', 'latsdrag', 'latdrag'] },
  { name: 'Lat Pullover', piece: 'pull', heavy: false, aliases: ['lat pullover', 'lat pull-over', 'pullover', 'pull-over', 'cable pullover', 'machine pullover'] },
  { name: 'Dumbbell Pullover', piece: 'pull', heavy: false, aliases: ['dumbbell pullover', 'db pullover'] },
  { name: 'Squat', piece: 'legs', heavy: true, aliases: ['squat', 'squats', 'sq', 'knäböj', 'barbell squat', 'back squat', 'barbell back squat'] },
  { name: 'Hack Squat', piece: 'legs', heavy: true, aliases: ['hack', 'hack squat'] },
  { name: 'Front Squat', piece: 'legs', heavy: true, aliases: ['front squat', 'frontböj'] },
  { name: 'Romanian Deadlift', piece: 'legs', heavy: false, aliases: ['rdl', 'romanian deadlift', 'rumänska marklyft', 'rumänsk marklyft'] },
  { name: 'Stiff-Legged Deadlift', piece: 'legs', heavy: false, aliases: ['stiff leg', 'stiff-legged deadlift', 'sldl', 'raka marklyft', 'rak marklyft'] },
  { name: 'Split Squat', piece: 'legs', heavy: false, aliases: ['bulgarian', 'bulgarian split squat', 'split squat', 'barbell split squat', 'barbell bulgarian split squat', 'bss'] },
  { name: 'Hip Thrust', piece: 'legs', heavy: false, aliases: ['hip thrust', 'hip thrusts', 'höftlyft'] },
  { name: 'Hip Abduction Machine', piece: 'legs', heavy: false, aliases: ['hip abduction', 'abduction'] },
  { name: 'Reverse Hyperextension', piece: 'legs', heavy: false, aliases: ['reverse hyper', 'reverse hyperextension'] },
  { name: 'Leg Press', piece: 'legs', heavy: false, aliases: ['leg press', 'benpress'] },
  { name: 'Leg Extension', piece: 'legs', heavy: false, aliases: ['leg extension', 'leg extensions'] },
  { name: 'Calf Raise', piece: 'legs', heavy: false, aliases: ['calf raise', 'calf raises', 'calves', 'vadpress', 'tåhävningar'] },
  { name: 'Barbell Curl', piece: 'arms', heavy: false, aliases: ['curl', 'curls', 'barbell curl', 'bicep curl', 'biceps curl'] },
  { name: 'Dumbbell Curl', piece: 'arms', heavy: false, aliases: ['db curl', 'dumbbell curl', 'dumbbell curls'] },
  { name: 'Hammer Curl', piece: 'arms', heavy: false, aliases: ['hammer', 'hammer curl', 'hammer curls'] },
  { name: 'Triceps Pushdown', piece: 'arms', heavy: false, aliases: ['pushdown', 'pushdowns', 'triceps pushdown', 'tricep pushdown'] },
  { name: 'Skull Crusher', piece: 'arms', heavy: false, aliases: ['skull crusher', 'skull crushers', 'skullcrusher', 'skullcrushers', 'lying triceps extension'] },
  { name: 'Overhead Triceps Extension', piece: 'arms', heavy: false, aliases: ['triceps extension', 'overhead extension'] },
  { name: 'Lateral Raise', piece: null, heavy: false, aliases: ['lateral', 'laterals', 'lateral raise', 'lateral raises', 'side raise', 'dumbbell lateral raise', 'lat raise', 'lat raises', 'side raises'] },
  { name: 'Cable Fly', piece: null, heavy: false, aliases: ['fly', 'flys', 'flies', 'cable fly', 'cable flys', 'cable flies', 'cable crossover'] },
  { name: 'Face Pull', piece: null, heavy: false, aliases: ['face pull', 'face pulls'] },
  // Variants are their own lifts, never folded into the plain one (seated is not standing, Marcus 22 Nov). Their
  // aliases also let sharpenNames put back a variant the AI shortened ("seated leg curl" logged as Leg Curl).
  { name: 'Seated Dumbbell Press', piece: 'push', heavy: true, aliases: ['seated dumbbell press', 'seated db press', 'seated dumbbell shoulder press', 'seated dumbbell overhead press'] },
  { name: 'Dumbbell Shoulder Press', piece: 'push', heavy: true, aliases: ['dumbbell shoulder press', 'db shoulder press', 'dumbbell overhead press', 'db overhead press', 'standing dumbbell press'] },
  { name: 'Machine Shoulder Press', piece: 'push', heavy: false, aliases: ['machine shoulder press', 'shoulder press machine', 'machine overhead press'] },
  { name: 'Smith Machine Bench Press', piece: 'push', heavy: true, aliases: ['smith bench', 'smith machine bench', 'smith machine bench press', 'smith bench press'] },
  { name: 'Incline Smith Bench', piece: 'push', heavy: true, aliases: ['incline smith', 'incline smith bench', 'incline smith press', 'incline smith bench press', 'incline smith machine', 'incline smith machine press', 'incline smith machine bench', 'incline smith machine bench press', 'smith incline', 'smith incline bench', 'smith incline press', 'smith machine incline', 'smith machine incline press', 'smith machine incline bench', 'smith machine incline bench press'] },
  { name: 'Decline Bench Press', piece: 'push', heavy: true, aliases: ['decline bench', 'decline bench press', 'decline press'] },
  { name: 'Machine Chest Press', piece: 'push', heavy: false, aliases: ['machine chest press', 'chest press machine', 'chest press', 'seated chest press'] },
  { name: 'Pause Squat', piece: 'legs', heavy: true, aliases: ['pause squat', 'paused squat', 'pause squats', 'paused squats'] },
  { name: 'Box Squat', piece: 'legs', heavy: true, aliases: ['box squat', 'box squats'] },
  { name: 'Safety Bar Squat', piece: 'legs', heavy: true, aliases: ['safety bar squat', 'ssb squat', 'ssb', 'safety squat bar squat'] },
  { name: 'Smith Machine Squat', piece: 'legs', heavy: false, aliases: ['smith squat', 'smith machine squat'] },
  { name: 'Pause Deadlift', piece: 'pull', heavy: false, aliases: ['pause deadlift', 'paused deadlift'] },
  { name: 'Deficit Deadlift', piece: 'pull', heavy: false, aliases: ['deficit deadlift', 'deficit deadlifts', 'deficit dl'] },
  { name: 'Trap Bar Deadlift', piece: 'pull', heavy: false, aliases: ['trap bar deadlift', 'trap bar', 'hex bar deadlift', 'hex bar'] },
  { name: 'Rack Pull', piece: 'pull', heavy: false, aliases: ['rack pull', 'rack pulls', 'block pull', 'block pulls'] },
  { name: 'Pendlay Row', piece: 'pull', heavy: false, aliases: ['pendlay row', 'pendlay rows'] },
  { name: 'Dumbbell Row', piece: 'pull', heavy: false, aliases: ['dumbbell row', 'db row', 'one arm dumbbell row', 'single arm dumbbell row', 'dumbbell rows'] },
  { name: 'Seated Cable Row', piece: 'pull', heavy: false, aliases: ['seated cable row', 'cable row', 'seated row', 'seated cable rows', 'kabelrodd', 'sittande rodd'] },
  { name: 'T-Bar Row', piece: 'pull', heavy: false, aliases: ['t-bar row', 't bar row', 'tbar row', 't-bar', 't bar'] },
  { name: 'Close-Grip Lat Pulldown', piece: 'pull', heavy: false, aliases: ['close grip lat pulldown', 'close-grip lat pulldown', 'close grip pulldown'] },
  { name: 'Reverse-Grip Lat Pulldown', piece: 'pull', heavy: false, aliases: ['reverse grip lat pulldown', 'reverse-grip lat pulldown', 'underhand pulldown', 'reverse grip pulldown'] },
  /* Plain "leg curl" is the seated one (Marcus, 5 Dec): it logs here, and old Leg Curl sets moved here (RENAMED). */
  { name: 'Seated Leg Curl', piece: 'legs', heavy: false, aliases: ['seated leg curl', 'seated leg curls', 'seated hamstring curl', 'leg curl', 'leg curls', 'hamstring curl', 'hamstring curls'] },
  { name: 'Lying Leg Curl', piece: 'legs', heavy: false, aliases: ['lying leg curl', 'lying leg curls', 'lying hamstring curl'] },
  { name: 'Seated Calf Raise', piece: 'legs', heavy: false, aliases: ['seated calf raise', 'seated calf raises', 'seated calves'] },
  { name: 'Incline Dumbbell Curl', piece: 'arms', heavy: false, aliases: ['incline dumbbell curl', 'incline curl', 'incline db curl', 'incline curls'] },
  { name: 'Preacher Curl', piece: 'arms', heavy: false, aliases: ['preacher curl', 'preacher curls'] },
  { name: 'EZ Curl', piece: 'arms', heavy: false, aliases: ['ez curl', 'ez bar curl', 'ez-bar curl', 'ez curls'] },
  { name: 'Cable Curl', piece: 'arms', heavy: false, aliases: ['cable curl', 'cable curls', 'cable bicep curl'] },
  { name: 'Rope Pushdown', piece: 'arms', heavy: false, aliases: ['rope pushdown', 'rope pushdowns', 'rope push down', 'rope triceps pushdown'] },
  { name: 'Cable Lateral Raise', piece: null, heavy: false, aliases: ['cable lateral raise', 'cable lateral raises', 'cable laterals', 'cable lateral'] },
  { name: 'Machine Lateral Raise', piece: null, heavy: false, aliases: ['machine lateral raise', 'machine lateral raises', 'machine laterals'] },
  { name: 'Seated Overhead Press', piece: 'push', heavy: true, aliases: ['seated overhead press', 'seated ohp', 'seated press', 'seated barbell press', 'seated military press', 'seated barbell overhead press', 'seated shoulder press'] }
];

const PIECES = [
  { id: 'push', name: 'Push', target: 2, rule: 'heavy press, 2 times' },
  { id: 'pull', name: 'Pull', target: 1, rule: 'heavy deadlift' },
  { id: 'legs', name: 'Legs', target: 1, rule: 'squat, hack squat or leg press at 80% of your best' },
  { id: 'arms', name: 'Arms', target: 1, rule: 'arm work, 2 working sets' },
  { id: 'move', name: 'Move', target: 2, rule: 'movement or a walk, 20 min or more, 2 times' }
];

// A light tick under the finger where the phone lets a page vibrate: Android. iPhone Safari doesn't, so it stays silent
// there. (v782 laid a label with Safari's own switch under every tap to make it tick: taps got lost on a real iPhone, taken out in v783.)
let tickAt = 0;
const buzz = (pattern = 8) => {
  const now = performance.now();
  if (now - tickAt < 35) return;
  tickAt = now;
  try { navigator.vibrate?.(pattern); } catch { /* not allowed here */ }
};
const ICONS = {
  expand: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-6.5 6.5M10 20H4v-6M4 20l6.5-6.5"/></svg>',
  pencil: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/></svg>',
  menu: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 8h16M4 16h10"/></svg>',
  check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  trash: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5h16M9 6.5V4h6v2.5M6.2 6.5L7 20h10l.8-13.5M10 10.5v5.5M14 10.5v5.5"/></svg>',
  bell: '<svg width="22" height="22" viewBox="0 1.5 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>',
  trends: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 18l5-6 4 3 7-8"/></svg>',
  home: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11L12 4.5 20 11v8a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/></svg>',
  log: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-7l-4 3v-3H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/></svg>',
  idea: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>',
  search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
  admin: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l7 2.8v5.2c0 4.3-2.9 7.7-7 9-4.1-1.3-7-4.7-7-9V6.3z"/></svg>',
  settings: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
  you: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>',
  chevRight: '<svg class="exChev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  chev: '<svg class="chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  stop: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/></svg>',
  mic: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11.5" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
  up: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  clip: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 11.5l-8.2 8.2a5 5 0 0 1-7.1-7.1l8.6-8.6a3.4 3.4 0 0 1 4.8 4.8l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9"/></svg>',
  sun: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2M12 19.4v2M2.6 12h2M19.4 12h2M5.4 5.4l1.4 1.4M17.2 17.2l1.4 1.4M5.4 18.6l1.4-1.4M17.2 6.8l1.4-1.4"/></svg>',
  moon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.4 14.6A8.6 8.6 0 0 1 9.4 3.6a8.6 8.6 0 1 0 11 11z"/></svg>',
  plusThin: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  plus: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  trophy: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H5.5a2.5 2.5 0 0 0 2.6 3.5M16 6h2.5a2.5 2.5 0 0 1-2.6 3.5"/><path d="M12 13v4M9 20h6M10 17h4"/></svg>'
};

const esc = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
// Here and not later: timers in earlier files read it while the last files still load.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const estimate = (kg, reps) => (reps <= 1 ? kg : reps <= 10 ? (kg * 36) / (37 - reps) : kg * (1 + reps / 30));
const weightFor = (oneRepMax, reps) => (reps <= 1 ? oneRepMax : reps <= 10 ? (oneRepMax * (37 - reps)) / 36 : oneRepMax / (1 + reps / 30));
const ESTIMATE_INFO = `<div class="info" role="note"><p>e1RM is your estimated 1RM. It uses the Brzycki formula up to 10 reps: weight × 36 ÷ (37 − reps), and the Epley formula above 10: weight × (1 + reps ÷ 30). Example: 120 × 7 gives about 144 kg.</p><p>Each day counts the set with the highest e1RM, whatever its reps; RPE adds the reps you had left. The more reps, the rougher the estimate. A single you actually lifted is never estimated; it counts as it is.</p></div>`;
/* A letter or number that stands in the middle of its circle or square, everywhere the same way (Marcus, 28 Dec: "The 5 is too low. Don't
   make this kind of mistake ever"): put down by its own height, never by a line of text, which no font has in the middle. The hair of a
   turn is there on purpose: words that stand straight are moved to a whole pixel by the browser, up to half a pixel off. Held by tools/center-check.cjs. */
const inMiddle = (words, lean = 0) => `<svg class="mid"><text x="50%" y="50%" dx="${lean}em" dy="0.357em" transform="rotate(0.03)">${esc(words)}</text></svg>`;
const infoButton = () => `<button class="infoBtn" data-action="toggle-info" aria-expanded="${Boolean(view.info)}" aria-label="How the estimate works">${inMiddle('i')}</button>`;
const round = (value) => Math.round(value * 10) / 10;
const pad = (number) => String(number).padStart(2, '0');
const isoDate = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const todayIso = () => isoDate(new Date());
const parseIso = (iso) => {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
};
// Day-by-day walks (Exodia's 10-day window, calendars) ask for the next day thousands of times on open: remembered.
const nextDayCache = new Map();
const addDays = (iso, days) => {
  if (days === 1) {
    let next = nextDayCache.get(iso);
    if (next === undefined) {
      const date = parseIso(iso);
      date.setDate(date.getDate() + 1);
      next = isoDate(date);
      if (nextDayCache.size > 20000) nextDayCache.clear();
      nextDayCache.set(iso, next);
    }
    return next;
  }
  const date = parseIso(iso);
  date.setDate(date.getDate() + days);
  return isoDate(date);
};
// One formatter each, made once: toLocaleDateString builds a new one per call, and the Trends calendar asks thousands of times.
const DAY_FORMAT = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const DAY_FORMAT_YEAR = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const dayLabels = new Map(); /* every calendar day asks for its label on each redraw: remembered per day */
const dayLabel = (iso) => { const key = `${todayIso()}|${iso}`; let label = dayLabels.get(key); if (label === undefined) { label = dayLabelFresh(iso); if (dayLabels.size > 4000) dayLabels.clear(); dayLabels.set(key, label); } return label; };
/* A day inside a sentence (Marcus, 5 Dec: "on Today is weird"): today, yesterday, on Tue 1 Dec. */
const onDay = (iso) => { const label = dayLabel(iso); return label === 'Today' || label === 'Yesterday' ? label.toLowerCase() : `on ${label}`; };
const dayLabelFresh = (iso) => {
  const today = todayIso();
  if (iso === today) return 'Today';
  if (iso === addDays(today, -1)) return 'Yesterday';
  /* the last half year needs no year either: in January every day of December said 2026 and took the room of what you trained (Marcus, 2 Jan) */
  return (iso.slice(0, 4) === today.slice(0, 4) || (iso < today && daysBetween(iso, today) < 180) ? DAY_FORMAT : DAY_FORMAT_YEAR).format(parseIso(iso)).replace(',', '');
};
// A length of time the way a person says it: "45 minutes", "1 hour", "1 hour and 26 minutes".
const humanMinutes = (total) => {
  const minutes = Math.round(Number(total) || 0);
  const [hours, rest] = [Math.floor(minutes / 60), minutes % 60];
  const part = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
  return hours ? `${part(hours, 'hour')}${rest ? ` and ${part(rest, 'minute')}` : ''}` : part(rest, 'minute');
};
const tonnes = (kg) => (kg / 1000).toFixed(kg >= 1e6 ? 0 : 1) + ' t'; /* from a thousand on without the decimal: it has to fit the calendar's line */
// Weight moved between two days (kg × reps, warm-ups left out), for the calendar's tonnes, with what you lifted but never logged (02-history).
const liftedBetween = (from, to) => state.sessions.filter((session) => session.date >= from && session.date <= to).reduce((sum, session) => sum + session.exercises.reduce((total, exercise) => total + validSets(exercise).filter((set) => !set.warmup).reduce((inner, set) => inner + Number(set.kg) * Number(set.reps), 0), 0), 0) + unloggedBetween(from, to);
const setCount = (count) => count + (count === 1 ? ' set' : ' sets');
const titleCase = (text) => text.trim().replace(/\s+/g, ' ').replace(/\b\p{L}/gu, (letter) => letter.toUpperCase());

/* The library by lower-case name: asked for hundreds of times per key while you type. */
const libraryByName = new Map([...LIBRARY].reverse().map((entry) => [entry.name.toLowerCase(), entry]));
const libraryEntry = (name) => libraryByName.get(name.toLowerCase());

const loadState = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY));
    if (saved && Array.isArray(saved.sessions)) return saved;
  } catch (error) {
    console.error('Could not read saved data', error);
  }
  return { version: 1, deviceId: crypto.randomUUID(), sessions: [], bests: {} };
};

// Running on Marcus's Mac (localhost): no service worker, a test log to look at, and logging without the server.
// Never true on the live site.
const LOCAL_DEV = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
let devFresh = false;
try {
  devFresh = LOCAL_DEV && !navigator.webdriver && !localStorage.getItem(STORE_KEY);
} catch {
  // no storage: nothing to seed
}
let state = loadState();
// From 2 to 5 Nov a new phone started with someone else's bench best (145) saved as its own; it showed as a 145 bench
// on logs that never went near it. It's dropped here, on the phone that still has it (the server drops it too).
const LEAKED_BESTS = '{"Bench Press":145}';
if (JSON.stringify(state.bests || {}) === LEAKED_BESTS) state.bests = {};
const view = { route: 'home', menu: false, composer: false, open: new Set([todayIso()]), exodiaOpen: false, trendOpen: null, range: 0, draft: '', status: '', listening: false, toast: null, pending: [], fresh: null, search: { query: '', local: [], ai: [], loading: false, answer: null } };

const SYNC_KEY = 'exodia.sync';
const PROFILE_KEY = /^[a-f0-9]{32}$/;
const newProfileKey = () => [...crypto.getRandomValues(new Uint8Array(16))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
const freshSync = (profile) => ({ profile, cursor: 0, synced: {}, stamps: {}, metaSynced: null, metaStamp: 0 });

// What the server last had for a day is kept as a short fingerprint, not a second copy of the day, so ten years
// of training still fits in the phone's storage.
const fingerprint = (text) => {
  if (text === null || text === undefined) return null;
  let first = 0xdeadbeef;
  let second = 0x41c6ce57;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    first = Math.imul(first ^ code, 2654435761);
    second = Math.imul(second ^ code, 1597334677);
  }
  first = Math.imul(first ^ (first >>> 16), 2246822507) ^ Math.imul(second ^ (second >>> 13), 3266489909);
  second = Math.imul(second ^ (second >>> 16), 2246822507) ^ Math.imul(first ^ (first >>> 13), 3266489909);
  return `#${(4294967296 * (2097151 & second) + (first >>> 0)).toString(36)}`;
};
const loadSync = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(SYNC_KEY));
    if (saved && PROFILE_KEY.test(saved.profile)) {
      for (const [date, value] of Object.entries(saved.synced || {})) if (typeof value === 'string' && !value.startsWith('#')) saved.synced[date] = fingerprint(value);
      return saved;
    }
  } catch (error) {
    console.error('Could not read sync state', error);
  }
  return freshSync(newProfileKey());
};

let syncState = loadSync();
// Remembered from the last sync, so Admin and /admin work from the first moment, not only after the server answers.
view.isAdmin = Boolean(syncState?.admin);
try { view.adminTab = localStorage.getItem('exodia.adminTab') || 'chat'; } catch { view.adminTab = 'chat'; }
const localJson = () => Object.fromEntries(state.sessions.map((session) => [session.date, JSON.stringify(session)]));
const metaJson = () => JSON.stringify({ name: state.name || '', bests: state.bests || {}, log: state.log || [], ...(state.body ? { body: state.body } : {}), ...(state.visits && Object.keys(state.visits).length ? { visits: state.visits } : {}), ...(state.levelsSeen && Object.keys(state.levelsSeen).length ? { levelsSeen: state.levelsSeen } : {}) });
let lastSaved = localJson();
let lastMeta = metaJson();

const writeLocal = () => {
  if (view.sandbox || view.preview) return;
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
    localStorage.setItem(SYNC_KEY, JSON.stringify(syncState));
  } catch (error) {
    console.error('Could not save', error);
  }
};

// Undo and redo, several steps back. Each step keeps only the days it changed (as they were before), so even a big
// import is one small step. Kept in memory for this visit; changes that arrive from other devices are not steps.
let undoSteps = [];
let redoSteps = [];
let replaying = false;
/* The steps are kept on the phone for a day, so Undo still works after a reload or an update (27 Dec: someone's lifts were
   gone and Undo did nothing). A step for a day that has changed since then is dropped: it would wipe what came after it. */
const UNDO_KEY = 'exodia.undo';
let undoTimer = 0;
const keepUndo = () => {
  clearTimeout(undoTimer);
  undoTimer = 0;
  if (view.sandbox || view.preview || state.demo) return;
  const steps = [], days = {};
  let size = 0;
  for (const step of [...undoSteps].reverse()) {
    size += JSON.stringify(step.before).length;
    if (size > 200000) break;
    steps.unshift(step);
    for (const date of Object.keys(step.before)) days[date] = fingerprint(lastSaved[date] ?? null);
  }
  try { localStorage.setItem(UNDO_KEY, JSON.stringify({ profile: syncState.profile, steps, days })); } catch { /* no room: Undo lasts this visit, as before */ }
};
/* After the tap, never in it: a big log takes a moment to write. */
const keepUndoSoon = () => { undoTimer ||= setTimeout(keepUndo, 400); };
try {
  const kept = JSON.parse(localStorage.getItem(UNDO_KEY) || 'null');
  if (kept?.profile === syncState.profile) undoSteps = kept.steps.filter((step) => Date.now() - step.at < 24 * 3600000 && Object.keys(step.before).every((date) => fingerprint(lastSaved[date] ?? null) === kept.days[date]));
} catch { undoSteps = []; }
window.addEventListener('pagehide', () => { if (undoTimer) keepUndo(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && undoTimer) keepUndo(); });
const recordStep = (before, now) => {
  const last = undoSteps.at(-1);
  // Typing a number fires many saves; changes within a moment of each other are one step. A step that already has
  // a name (an add, a delete) is finished, so the next change is its own Undo.
  if (last && now - last.at < 1500 && !last.title) {
    for (const [date, json] of Object.entries(before)) if (!(date in last.before)) last.before[date] = json;
    last.at = now;
  } else undoSteps = [...undoSteps, { at: now, title: '', before }].slice(-30);
  redoSteps = [];
};
// One name per exercise, so friends' logs line up: old or other name → it. StrengthLog's name (Marcus, 19 Nov), unless
// that's longer than what people already write: then the short one everyone uses (Lateral Raise, Cable Fly, Skull
// Crusher). Matched in any case, with or without hyphens. A plain name stays plain when the lifter didn't say which
// machine (Leg Curl, Calf Raise, Cable Curl). Bulgarian split squat is logged with a barbell, so "Split Squat".
const RENAMED = {
  'Bulgarian Split Squat': 'Split Squat',
  'Pull Up': 'Pull-Up', 'Chin Up': 'Chin-Up', 'Bar Dip': 'Dips', 'Parallel Bar Triceps Dip': 'Dips',
  'Dumbbell Chest Press': 'Dumbbell Bench Press', 'Incline Dumbbell Bench Press': 'Incline Dumbbell Press', 'Incline Barbell Bench Press': 'Incline Bench Press',
  'Bench Press With Pause': 'Pause Bench Press', 'Paused Bench Press': 'Pause Bench Press',
  'Seated Machine Chest Press': 'Machine Chest Press', 'Nutilus Chest Press': 'Machine Chest Press', 'Seated Machine Fly': 'Machine Chest Fly',
  'Cable Crossover': 'Cable Fly', 'Standing Cable Chest Fly': 'Cable Fly', 'Dumbbell Fly': 'Dumbbell Chest Fly',
  'Dumbbell Lateral Raise': 'Lateral Raise', 'Lateral Dumbbell Raise': 'Lateral Raise', 'HS Lateral Raiase': 'Machine Lateral Raise', 'AS Standing Lateral Raise': 'Machine Lateral Raise',
  'Front Dumbbell Raise': 'Dumbbell Front Raise', 'Rear Delt Dumbbell Raise': 'Reverse Dumbbell Flyes', 'Rear Delt Machine Fly': 'Reverse Machine Fly',
  'Arnold Dumbbell Press': 'Arnold Press', 'Dumbell Overhead Press': 'Dumbbell Shoulder Press', 'Dumbbell Overhead Press': 'Dumbbell Shoulder Press',
  'HS MRS Shoulder Press': 'Machine Shoulder Press',
  'Seated Barbell Overhead Press': 'Seated Overhead Press', 'Seated Barbell Press': 'Seated Overhead Press', 'Seated Military Press': 'Seated Overhead Press', 'Seated OHP': 'Seated Overhead Press',
  'Tricep Pushdown': 'Triceps Pushdown', 'Triceps Pushdown With Bar': 'Triceps Pushdown', 'V-Bar Push Down': 'Triceps Pushdown',
  'Triceps Pushdown With Rope': 'Rope Pushdown', 'Rope Push Down': 'Rope Pushdown',
  'EZ-Bar Skullcrusher': 'Skull Crusher', 'Skullcrusher': 'Skull Crusher',
  'Cable Overhead Triceps Extension': 'Overhead Triceps Extension', 'Rope Overhead Extension': 'Overhead Triceps Extension',
  'Cable Curls': 'Cable Curl', 'Cable Curl (Behind Back)': 'Bayesian Curl', 'EZ-Bar Curl': 'EZ Curl', 'Dumbbell Hammer Curl': 'Hammer Curl',
  'Seated Machine Curl': 'Machine Bicep Curl',
  'Machine Lat Pull-down': 'Machine Lat Pulldown', 'Seated Machine Row': 'Machine Row', 'One Arm Cable Row': 'One-Handed Cable Row',
  'Leg Extension Machine': 'Leg Extension', 'Lying Leg Curl Machine': 'Lying Leg Curl', 'Leg Curls': 'Seated Leg Curl', 'Leg Curl': 'Seated Leg Curl', 'Hamstring Curl': 'Seated Leg Curl',
  'Abduction': 'Hip Abduction Machine', 'Adduction': 'Hip Adduction Machine', 'Crunch Machine': 'Machine Crunch',
  // Long names v523 gave for a day, back to the short ones.
  'Tricep Pushdown With Bar': 'Triceps Pushdown', 'Tricep Pushdown With Rope': 'Rope Pushdown', 'Barbell Lying Triceps Extension': 'Skull Crusher',
  'EZ Bar Lying Triceps Extension': 'Skull Crusher', 'Overhead Cable Triceps Extension': 'Overhead Triceps Extension',
  'Lat Pulldown With Supinated Grip': 'Reverse-Grip Lat Pulldown', 'Reverse-grip Lat Pulldown': 'Reverse-Grip Lat Pulldown',
  'Smith Machine Incline Bench Press': 'Incline Smith Bench', 'Seated Dumbbell Shoulder Press': 'Seated Dumbbell Press',
  'Dumbbell Standing Triceps Extension': 'Dumbbell Overhead Triceps Extension', 'Lying Bicep Cable Curl On Bench': 'Lying Biceps Cable Curl on Bench',
  // The same lift by another full name (21 Dec). Only names that can't mean anything else: "Dumbbell Press" or "Row" stay.
  'Barbell Bench Press': 'Bench Press', 'Flat Bench Press': 'Bench Press', 'Flat Barbell Bench Press': 'Bench Press', 'Barbell Incline Bench Press': 'Incline Bench Press', 'Flat Dumbbell Bench Press': 'Dumbbell Bench Press',
  'Barbell Squat': 'Squat', 'Back Squat': 'Squat', 'Barbell Back Squat': 'Squat', 'Barbell Front Squat': 'Front Squat', 'Barbell Deadlift': 'Deadlift', 'Conventional Deadlift': 'Deadlift',
  'Barbell Romanian Deadlift': 'Romanian Deadlift', 'RDL': 'Romanian Deadlift', 'Barbell Hip Thrust': 'Hip Thrust', 'Barbell Overhead Press': 'Overhead Press', 'Military Press': 'Overhead Press', 'OHP': 'Overhead Press',
  'Weighted Pull Up': 'Pull-Up', 'Weighted Chin Up': 'Chin-Up', 'Weighted Dip': 'Dips', 'Bodyweight Pull Up': 'Pull-Up', 'Bodyweight Dip': 'Dips',
  'Cable Lat Pulldown': 'Lat Pulldown', 'Cable Face Pull': 'Face Pull', 'Cable Triceps Pushdown': 'Triceps Pushdown', 'Cable Seated Row': 'Seated Cable Row',
  'Machine Leg Extension': 'Leg Extension', 'Machine Leg Press': 'Leg Press', 'Machine Hack Squat': 'Hack Squat', 'Machine Seated Leg Curl': 'Seated Leg Curl', 'Machine Lying Leg Curl': 'Lying Leg Curl',
  'Side Raise': 'Lateral Raise', 'Dumbbell Side Raise': 'Lateral Raise',
};
const nameKey = (name) => String(name || '').toLowerCase().replace(/[-_]/g, ' ').replace(/\s+/g, ' ').trim();
// One key for every spelling of a lift: any case, hyphens or not, one or many ("Lat Pulldowns", "lat pull-down"), db for
// dumbbell, and an app's "Squat (Barbell)" read as "Barbell Squat".
const liftKey = (name) => nameKey(name).replace(/^(.*?) ?\((barbell|dumbbell|cable|machine|smith machine|weighted|bodyweight)\)$/, '$2 $1').split(' ')
  .map((word) => ({ db: 'dumbbell', bb: 'barbell', dumbell: 'dumbbell', flys: 'fly', flyes: 'fly', flies: 'fly' })[word] || word.replace(/(ch|sh|ss|x)es$/, '$1').replace(/([^s])s$/, '$1')).join('');
/* Library names win over old names, whatever order they are listed in. */
const LIFT_NAMES = new Map([...Object.values(RENAMED).map((name) => [liftKey(name), name]), ...Object.entries(RENAMED).map(([old, name]) => [liftKey(old), name]), ...LIBRARY.map((entry) => [liftKey(entry.name), entry.name])]);
const strengthLogName = (name) => LIFT_NAMES.get(liftKey(name)) || name;
// Lifts of your own, not in the library, spelled two ways ("Sit Up" and "Sit Ups"): the spelling you use most, so every
// device picks the same one.
const ownSpellings = () => {
  const keys = new Map();
  for (const session of state.sessions) for (const exercise of session.exercises || []) {
    if (LIFT_NAMES.has(liftKey(exercise.name))) continue;
    const spellings = keys.get(liftKey(exercise.name)) || new Map();
    keys.set(liftKey(exercise.name), spellings.set(exercise.name, (spellings.get(exercise.name) || 0) + 1));
  }
  const best = new Map();
  for (const spellings of keys.values()) if (spellings.size > 1) {
    const [name] = [...spellings].sort((one, two) => two[1] - one[1] || one[0].length - two[0].length || (one[0] < two[0] ? -1 : 1))[0];
    for (const other of spellings.keys()) best.set(other, name);
  }
  return best;
};
const renameOld = () => {
  if (view.sandbox) return false;
  let renamed = false;
  const own = ownSpellings();
  for (const session of state.sessions) for (const exercise of session.exercises || []) {
    const name = own.get(exercise.name) || strengthLogName(exercise.name);
    if (name !== exercise.name) {
      exercise.name = name;
      renamed = true;
    }
  }
  // Two rows of the same lift on one day (Pull Up and Pull-up) become one.
  if (renamed) for (const session of state.sessions) {
    const merged = [];
    for (const exercise of session.exercises || []) {
      const same = merged.find((other) => other.name === exercise.name);
      if (same) same.sets.push(...exercise.sets);
      else merged.push(exercise);
    }
    session.exercises = merged;
  }
  for (const old of Object.keys(state.bests || {})) {
    const name = own.get(old) || strengthLogName(old);
    /* the old name stays: the server keeps every best it has seen, so deleting it here re-sent the profile on every
       sync, for ever (2 Dec) */
    if (name !== old && (Number(state.bests[name]) || 0) < (Number(state.bests[old]) || 0)) {
      state.bests[name] = Number(state.bests[old]) || 0;
      renamed = true;
    }
  }
  return renamed;
};
const save = () => {
  const now = Date.now();
  const current = localJson();
  const before = {};
  for (const date of new Set([...Object.keys(current), ...Object.keys(lastSaved)])) {
    if ((current[date] ?? null) !== (lastSaved[date] ?? null)) {
      syncState.stamps[date] = now;
      before[date] = lastSaved[date] ?? null;
    }
  }
  if (!replaying && !view.sandbox && Object.keys(before).length) recordStep(before, now);
  if (Object.keys(before).length) { lastSaved = current; keepUndoSoon(); }
  const meta = metaJson();
  if (meta !== lastMeta) syncState.metaStamp = now;
  lastMeta = meta;
  writeLocal();
  scheduleSync();
};

let syncTimer = 0;
let syncing = null;
const scheduleSync = (delay = 800) => {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(syncNow, delay);
};

/* The day whose numbers are being typed right now: another device's change to it waits until you leave the box. Its lifts
   could move under the open box, and the digits then landed in another lift (22 Dec). */
const typingDay = () => { const box = document.activeElement; return (box?.matches?.('.page input[data-field]') && box.dataset.date) || (box?.matches?.('.dayWords') && box.dataset.day) || ''; };
const applyIncoming = (result) => {
  let changed = false;
  const busyDay = typingDay();
  for (const row of result.sessions) {
    const incoming = row.data ? JSON.stringify(row.data) : null;
    const local = lastSaved[row.date] ?? null;
    const dirty = fingerprint(local) !== (syncState.synced[row.date] ?? null);
    if (row.date === busyDay && !dirty && local !== incoming) { result.cursor = syncState.cursor; continue; } /* asked for again next time */
    // Changed here while the server had another version: keep it; the next sync sends it and the server merges. If the
    // server's version is exactly what this device sent (edited again while that save was on its way), it is this
    // device's base now: without it the next save merged old and new, so a changed set showed twice and a deleted one
    // came back (2 Dec).
    if (dirty) {
      if (fingerprint(incoming) === (syncState.synced[row.date] ?? null)) syncState.bases = { ...(syncState.bases || {}), [row.date]: row.updated };
      continue;
    }
    // Which server version this device now has: sent along with its next edit of that day.
    syncState.bases = { ...(syncState.bases || {}), [row.date]: row.updated };
    syncState.synced[row.date] = fingerprint(incoming);
    if (local === incoming) continue;
    /* another device changed this day: an older Undo or Redo of it would wipe their sets, so it goes (2 Dec) */
    undoSteps = undoSteps.filter((step) => !(row.date in step.before));
    redoSteps = redoSteps.filter((step) => !(row.date in step.before));
    state.sessions = state.sessions.filter((session) => session.date !== row.date);
    if (row.data) state.sessions.push(row.data);
    changed = true;
  }
  if (result.meta) {
    const { updated, ...incomingMeta } = result.meta;
    if (JSON.stringify(incomingMeta.bests || {}) === LEAKED_BESTS) incomingMeta.bests = {};
    const incoming = JSON.stringify({ name: incomingMeta.name || '', bests: incomingMeta.bests || {}, log: incomingMeta.log || [], ...(incomingMeta.body ? { body: incomingMeta.body } : {}), ...(incomingMeta.visits && Object.keys(incomingMeta.visits).length ? { visits: incomingMeta.visits } : {}), ...(incomingMeta.levelsSeen && Object.keys(incomingMeta.levelsSeen).length ? { levelsSeen: incomingMeta.levelsSeen } : {}) });
    // Level-ups shown on another device count here too, at once (the highest of both), so it never plays twice.
    if (incomingMeta.levelsSeen && typeof incomingMeta.levelsSeen === 'object') {
      const merged = { ...(state.levelsSeen || {}) };
      for (const [key, rank] of Object.entries(incomingMeta.levelsSeen)) merged[key] = Math.max(Number(merged[key]) || 0, Number(rank) || 0);
      if (JSON.stringify(merged) !== JSON.stringify(state.levelsSeen || {})) { state.levelsSeen = merged; changed = true; }
    }
    const dirty = lastMeta !== syncState.metaSynced;
    // Bodyweight saved on another device comes through even while this one has unsent log lines (a body just
    // typed here is kept: it goes up with the next sync).
    if (dirty && incomingMeta.body && !state.body?.kg) {
      state.body = incomingMeta.body;
      changed = true;
    }
    if (!dirty) {
      syncState.metaSynced = incoming;
      if (incoming !== lastMeta) {
        state.name = incomingMeta.name || '';
        state.bests = incomingMeta.bests || {};
        state.log = incomingMeta.log || [];
        if (incomingMeta.body) state.body = incomingMeta.body;
        // Visits only ever add up: an older copy without them never wipes the ones here.
        state.visits = { ...(state.visits || {}), ...(incomingMeta.visits || {}) };
        changed = true;
      }
    }
  }
  if (changed) lastSaved = localJson(); /* the same object while nothing changed: what's worked out from the log is kept (every quiet sync threw it away, 22 Dec) */
  if (changed) keepUndoSoon();
  lastMeta = metaJson();
  return changed;
};

const syncNow = () => {
  if (view.sandbox || state.demo) return Promise.resolve();
  if (syncing) {
    scheduleSync();
    return syncing;
  }
  if (!navigator.onLine) return Promise.resolve(false);
  const current = { ...lastSaved };
  const changes = [...new Set([...Object.keys(current), ...Object.keys(syncState.synced)])]
    .filter((date) => fingerprint(current[date]) !== (syncState.synced[date] ?? null))
    .slice(0, 500)
    .map((date) => ({ date, updated: syncState.stamps[date] || 1, base: syncState.bases?.[date] || 0, data: current[date] ? JSON.parse(current[date]) : null }));
  const sentMeta = lastMeta;
  const meta = sentMeta !== syncState.metaSynced ? { ...JSON.parse(sentMeta), updated: syncState.metaStamp || 1 } : null;
  /* A request that never answers (weak signal, a train, a cellar) held every later sync back until the app was closed
     (22 Dec): it's given up after 25 s, longer for a big first upload, and the next round sends it again. */
  const sent = JSON.stringify({ since: syncState.cursor, changes, meta, ...(!view.syncedAt || !state.body?.kg ? { wantMeta: true } : {}) });
  syncing = timedFetch('/api/sync', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile },
    // The first sync after opening, or while the bodyweight is missing, asks for the whole profile: a device that
    // synced past a change on an older version would otherwise never get it (the phone asked for 100 kg again).
    body: sent
  }, sent.length > 200000 || !syncState.cursor ? 90000 : 25000)
    .then((response) => (response.ok ? response.json() : Promise.reject(new Error('Sync failed'))))
    .then((result) => {
      for (const change of changes) syncState.synced[change.date] = fingerprint(current[change.date]);
      if (meta) syncState.metaSynced = sentMeta;
      const changed = applyIncoming(result);
      // Old exercise names the library has since renamed: saved like an edit by hand, so every device gets them.
      if (renameOld() | tidyWarmups() | tidyTheirs()) { /* all run */
        replaying = true;
        save();
        replaying = false;
        renderSoon();
      }
      syncState.cursor = result.cursor;
      syncState.admin = Boolean(result.admin);
      writeLocal();
      view.syncedAt = Date.now();
      if (Boolean(result.admin) !== Boolean(view.isAdmin)) {
        view.isAdmin = Boolean(result.admin);
        loadLeft();
        // Right away, even with the box focused (the computer focuses it on open): the redraw keeps your words and
        // caret, and waiting for a blur left Admin hidden until you clicked somewhere.
        render();
      }
      view.syncFailed = false;
      askCame(result.ask);
      if (view.isAdmin) loadLeft();
      if (Array.isArray(result.split) && result.split.length > 1 && !view.splitAsk) {
        let answered = '';
        try {
          answered = localStorage.getItem(SPLIT_KEY) || '';
        } catch {
          answered = '';
        }
        if (answered !== syncState.profile) {
          view.splitAsk = result.split.map((name) => String(name).slice(0, 40));
          render();
        }
      }
      if (changed) renderSoon();
      else if (view.route === 'you') renderSoon();
      if (changes.length === 500) scheduleSync(0);
      return true;
    })
    .catch(() => {
      view.syncFailed = true;
      return false;
    })
    .finally(() => {
      syncing = null;
    });
  return syncing;
};

const clearToast = () => {
  if (view.toast?.pinned) return;
  view.toast = null;
  document.querySelector('.toast')?.remove();
};

const renderSoon = () => {
  if (document.activeElement && document.activeElement.matches('.page input, #draft')) view.renderOnBlur = true;
  else render();
};

const profileLink = () => `${location.origin}/me/${syncState.profile}`;

'use strict';
// Friends, a friend's page, Train together, notifications.

// Friends: what the server says (you, requests, friends with what they share, plans), kept per profile so the
// sidebar has it on the next open even offline.
const socialKey = () => `exodia.social.${syncState?.profile || ''}`;
try {
  view.social = JSON.parse(localStorage.getItem(socialKey()) || 'null');
} catch {
  view.social = null;
}
let socialLoading = null, socialSeen = '';
const socialPost = (path, body) => timedFetch(path, { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ ...body, today: todayIso() }) }, 15000)
  .then(async (response) => ({ ok: response.ok, status: response.status, data: await response.json().catch(() => ({})) }));
const keepSocial = (data) => {
  if (!data?.me) return;
  view.social = data;
  view.friendStates = null;
  try {
    localStorage.setItem(socialKey(), JSON.stringify(data));
  } catch {
    // too big or private mode: kept in memory only
  }
};
// Everyone public, for the list on Friends (no typing needed). Refreshed with the rest of Friends.
const loadEveryone = () => {
  if (view.route !== 'friends' || view.everyoneLoading) return;
  view.everyoneLoading = true;
  socialPost('/api/friends', { action: 'search', q: '' })
    .then(({ data }) => {
      view.everyone = data?.people || [];
      if (view.route === 'friends') render();
    })
    .catch(() => {})
    .finally(() => { view.everyoneLoading = false; });
};
// Your own invite (Marcus, 14 Nov: "a link that opens Exodia and sends a friend request to the one who shared it"): /join?by=<your
// handle, the one your friends page already has>. Whoever opens it asks to be your friend by itself, once they are in and the server
// knows their name; you still say yes. Kept on the phone until then, so the welcome page and closing the app in between don't lose it.
const INVITED_KEY = 'exodia.invitedBy', INVITED_NAME = 'exodia.invitedName';
try {
  const asked = new URLSearchParams(location.search), by = asked.get('by'), from = (asked.get('from') || '').trim();
  if (/^[a-f0-9]{16}$/.test(by || '')) { localStorage.setItem(INVITED_KEY, by); if (/^\p{L}[\p{L}\-' ]{0,29}$/u.test(from)) localStorage.setItem(INVITED_NAME, from); else localStorage.removeItem(INVITED_NAME); }
  if (by !== null) history.replaceState(history.state, '', `${location.pathname}${location.hash}`);
} catch { /* private mode: they can still add each other by name */ }
/* your first name goes along, so the welcome page says who invited them (Marcus, 28 Dec) */
const inviteBy = () => { const me = view.social?.me, first = String(state.name || '').trim().split(/\s+/)[0]; return `${location.origin}/join${me?.handle ? `?by=${me.handle}${first ? `&from=${encodeURIComponent(first)}` : ''}` : ''}`; };
const invitedLine = () => { let name = ''; try { name = localStorage.getItem(INVITED_KEY) && localStorage.getItem(INVITED_NAME) || ''; } catch { /* private mode */ } return name ? `<p class="onboardFrom">${avatar(name)}<span><b>${esc(name)}</b> invited you</span></p>` : ''; };
const askInviter = (data) => {
  let by = '';
  try { by = localStorage.getItem(INVITED_KEY) || ''; } catch { return; }
  if (!by || view.sandbox || state.demo || !state.started || !data?.me?.name) return;
  const known = by === data.me.handle || [...(data.friends || []), ...(data.asked || [])].some((one) => one.handle === by);
  const done = () => { try { localStorage.removeItem(INVITED_KEY); localStorage.removeItem(INVITED_NAME); } catch { /* asked again, the server ignores it */ } };
  if (known) return done();
  socialPost('/api/friends', { action: 'ask', handle: by }).then(({ ok, status, data: next }) => { if (ok || status === 404) done(); if (ok) { keepSocial(next); render(); } }).catch(() => {}); /* offline: at the next load */
};
const loadSocial = () => {
  // On the Mac without the server: the test friends (20-gestures devFriends).
  if (LOCAL_DEV && !navigator.webdriver && !view.social?.friends?.length) apiReachable().then((up) => { if (!up && !view.social?.friends?.length) { keepSocial(devFriends()); prepareBodies(); render(); } });
  if (!featureOn('friends') || !syncState?.profile || socialLoading) return socialLoading;
  view.socialAt = Date.now(); /* the 20 s refresh waits a minute from any load */
  const sent = plansSent;
  socialLoading = socialPost('/api/friends', { action: 'list' })
    .then(({ ok, data }) => {
      // On the Mac the local Worker doesn't know this profile ("Not found") or has no friends: the test three, local
      // only, so nobody real is ever asked or told anything.
      if (LOCAL_DEV && !navigator.webdriver && (!ok || !data?.friends?.length)) { ok = true; data = devFriends(); }
      // Nothing changed since the last check (most of the 20-second checks): nothing to redraw. Redrawing the page and
      // rebuilding every body anyway made Aura and a turning figure hitch every 20 s (29 Nov, at 4x slower CPU).
      // A friend's "last seen" (admin.online) changes all the time and alone redrew the page every 20 s, which blinked
      // Aura's text and any animation (Marcus, 30 Nov): it's kept quietly and shows on the next redraw.
      const seen = ok ? JSON.stringify({ ...data, friends: (data?.friends || []).map(({ admin, ...friend }) => friend) }) : '';
      if (ok && seen === socialSeen && view.social) { for (const friend of view.social.friends || []) { const now = (data.friends || []).find((one) => one.handle === friend.handle); if (now) friend.admin = now.admin; } return; }
      if (ok) socialSeen = seen;
      /* a plan you changed since this was asked: its answer is older than your tap, taking it would flip your tap back (29 Dec) */
      if (ok && view.social && (view.together?.pending || sent !== plansSent)) { data.plans = view.social.plans; socialSeen = ''; }
      if (ok) {
        keepSocial(data);
        askInviter(data);
        if (view.route === 'notifications') markInvitesSeen();
        if (view.route === 'together') markPlansSeen();
        prepareBodies();
        syncTogether();
        autoTogether(data.withNow);
      }
      render();
    })
    .catch(() => {})
    .finally(() => {
      socialLoading = null;
    });
  return socialLoading;
};
const friendsList = () => view.social?.friends || [];
const friendByHandle = (handle) => friendsList().find((friend) => friend.handle === handle) || null;
/* someone in your workout who isn't your friend: that day's sets and nothing else of theirs (Marcus's yes, 2 Jan), in the shape of a friend */
const guestsOn = (date) => { const all = [...(view.social?.plans || []).filter((plan) => plan.date === date).flatMap((plan) => plan.members), ...((view.social?.past || []).find((day) => day.date === date)?.guests || [])]; return all.filter((one, at) => one.day && !friendByHandle(one.handle) && all.findIndex((other) => other.handle === one.handle && other.day) === at).map(({ handle, name, day }) => ({ handle, name, guest: true, shares: { workouts: true }, sessions: [day] })); };
const withByHandle = (handle, date) => friendByHandle(handle) || guestsOn(date).find((one) => one.handle === handle) || null;
const myName = () => state.name || view.social?.me?.name || 'You';

// Seeing a friend through the same code as yourself: their sessions are swapped in for a moment.
// Your own remembered results (the calendar's PRs, bests…) are kept aside and put back after, untouched (Marcus, 30 Nov:
// they were thrown away on every look at a friend, so Train together worked out two years of PRs again on every
// redraw and every Aura look: 1.4 s on a fast Mac with a long log, the lag on Aura's first person).
// asFriend says "this is someone else's log" for as long as compute runs. It used to be read from memoSaved being a
// Symbol, but the first remember() inside replaced it, so a friend's figure took your level-ups (Marcus, 2 Dec: Enes's
// Advanced chest was held at your Intermediate purple, since 15 Nov). Never infer it from the memo again.
let asFriend = false;
const asPerson = (person, compute) => {
  const [keepState, keepHits, keepMemo, keepSaved, keepBests, keepCount, keepDays, keepDated, keepHitDays, keepFriend, keepBody] = [state, hitsCache, memo, memoSaved, memoBests, memoCount, memoDays, memoDated, hitsDays, asFriend, memoBody];
  state = person;
  asFriend = true;
  memoSaved = Symbol('friend');
  hitsCache = null;
  memoDays = new Map(); /* a friend's days never count as changes to yours */
  hitsDays = new Map();
  memoDated = new Map();
  try {
    return compute();
  } finally {
    state = keepState;
    asFriend = keepFriend;
    memoBody = keepBody;
    hitsCache = keepHits;
    [memo, memoSaved, memoBests, memoCount, memoDays, memoDated, hitsDays] = [keepMemo, keepSaved, keepBests, keepCount, keepDays, keepDated, keepHitDays];
  }
};
// A friend as Exodia sees them: their last 3 weeks of sessions, plus their heaviest set of each lift (for levels).
const friendState = (friend) => {
  view.friendStates ||= new Map();
  if (view.friendStates.has(friend.handle)) return view.friendStates.get(friend.handle);
  const recentFrom = addDays(todayIso(), -21);
  const byDate = new Map();
  /* every set that beat a best (climbs), so the clock can show how they grew; older servers send only the tops */
  const had = new Set();
  for (const top of [...(friend.climbs || []), ...(friend.tops || [])]) {
    const sig = `${top.name}|${top.date}|${top.set?.kg}|${top.set?.reps}`;
    if (had.has(sig)) continue;
    had.add(sig);
    /* recent days come as full sessions only when recovery or workouts are shared; otherwise the climbs are all there is */
    if (top.date >= recentFrom && (friend.sessions || []).length) continue;
    if (!byDate.has(top.date)) byDate.set(top.date, { date: top.date, exercises: [] });
    byDate.get(top.date).exercises.push({ name: top.name, sets: [top.set] });
  }
  const person = { version: 1, deviceId: friend.handle, name: friend.name, body: friend.body || null, bests: {}, visits: {}, log: [], sessions: [...(friend.sessions || []), ...byDate.values()] };
  view.friendStates.set(friend.handle, person);
  return person;
};
const friendHasExodia = (friend) => asPerson(friendState(friend), () => exodiaActive());

// Avatars: a soft gradient from a hash of the name (auroraOf below); two who start with the same letter show two letters.
const nameHash = (name) => {
  let hash = 2166136261;
  for (const character of String(name).toLowerCase()) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0;
  return hash;
};
// One letter, or two when someone else starts with the same one: the first letters of the first and last name
// (Test Ava → TA), or for one name its first and last letter (Isabella → IA, Isak → IK).
const initials = (name, names) => {
  const first = name.trim()[0] || '?';
  if (!names.some((other) => other !== name && other.trim()[0]?.toLowerCase() === first.toLowerCase())) return first.toUpperCase();
  const words = name.trim().split(/\s+/);
  return (words.length > 1 ? `${first}${words.at(-1)[0]}` : `${first}${name.trim().at(-1)}`).toUpperCase();
};
// Aurora (Marcus picked D, 15 Nov): three soft clouds in Exodia's own colours (theme.css --avatar1…6: clay, peach,
// sand, green, blue, mauve; no light green or light purple, Marcus 30 Nov), always three different ones, placed from a
// hash of the name, with heavy grain. The same person is the same colour everywhere: lists, Train together, its icon.
const AVATAR_TONES = [1, 2, 3, 4, 5, 6].map((n) => themeColour(`--avatar${n}`, '#BDB7AA'));
const nameSeed = (name) => { let seed = nameHash(String(name)); seed ^= seed >>> 16; seed = Math.imul(seed, 0x85ebca6b) >>> 0; seed ^= seed >>> 13; seed = Math.imul(seed, 0xc2b2ae35) >>> 0; return (seed ^ (seed >>> 16)) >>> 0; }; // similar names land far apart
const nameTone = (name) => nameSeed(name) % AVATAR_TONES.length;
const auroraOf = (name, base = nameTone(name)) => {
  let seed = nameSeed(name);
  const next = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const n = AVATAR_TONES.length, top = (base + 1 + Math.floor(next() * (n - 1))) % n;
  let bottom = (base + 1 + Math.floor(next() * (n - 1))) % n;
  if (bottom === top) bottom = (bottom + 1) % n === base ? (bottom + 2) % n : (bottom + 1) % n;
  const x1 = Math.round(next() * 100), x2 = Math.round(next() * 100);
  return `radial-gradient(120% 90% at ${x1}% 0%, ${AVATAR_TONES[top]} 0, transparent 62%), radial-gradient(110% 90% at ${x2}% 100%, ${AVATAR_TONES[bottom]} 0, transparent 64%), ${AVATAR_TONES[base]}`;
};
const avatarLook = () => {
  // Everyone who can be on screen (you, friends, requests, People on Exodia, search) gets a colour from their name,
  // and the colours are spread evenly round the wheel so no two people look alike.
  const others = [...friendsList(), ...(view.social?.requests || []), ...(view.social?.asked || []), ...(view.everyone || []), ...(view.friendSearch?.people || [])].map((row) => row.name).filter(Boolean);
  const names = [...new Set([myName(), ...others])];
  const sig = names.join('|');
  if (view.avatarLook?.sig === sig) return view.avatarLook.map;
  const map = new Map();
  // Two people on the same base colour: the later one (by hash, so it's the same on every screen) moves to the next one
  // nobody has yet, until all are used; then they repeat, each with its own two clouds.
  const used = new Map();
  for (const name of [...names].sort((one, two) => nameSeed(one) - nameSeed(two))) {
    let tone = nameTone(name);
    const fewest = Math.min(...AVATAR_TONES.map((_, index) => used.get(index) || 0));
    for (let tries = 0; tries < AVATAR_TONES.length && (used.get(tone) || 0) > fewest; tries += 1) tone = (tone + 3) % AVATAR_TONES.length;
    used.set(tone, (used.get(tone) || 0) + 1);
    map.set(name, { background: auroraOf(name, tone), letters: name === myName() ? initials(name, []) : initials(name, names) }); /* you are one letter, whoever else starts with it (Marcus, 29 Dec: "why is my icon now MS … Should be maybe just M") */
  }
  view.avatarLook = { sig, map };
  return map;
};
// The letter stands in the middle of the circle by its own shape, not by the line of text it would sit in (Marcus, 28 Dec: "it needs
// to be centered"). In SVG no browser rounds it to a whole pixel: down by half a capital's height, and sideways for the letters
// whose own room is uneven, both in parts of the letter's size, measured in fonts/sans.woff2.
const LETTER_LEAN = { B: -0.014, D: -0.011, E: -0.008, F: -0.012, J: 0.017, K: -0.024, L: -0.016, P: -0.015, R: -0.025 };
const avatarLetters = (letters) => inMiddle(letters, LETTER_LEAN[letters.at(-1)]);
const avatar = (name, exodia = false) => {
  if (exodia) return '<span class="fav exo" aria-hidden="true"><img src="/hamsa-512-blue.png" alt="" draggable="false"></span>';
  const look = avatarLook().get(name) || { background: auroraOf(name), letters: String(name).trim().slice(0, 1).toUpperCase() };
  return `<span class="fav" style="background:${look.background}" aria-hidden="true"><i class="favFx"></i>${avatarLetters(look.letters)}</span>`;
};

// What fits whom: muscles per kind of day, and how fresh they are for each person on a day.
const KIND_MUSCLES = { Push: ['chest', 'shoulders', 'triceps'], Pull: ['upperBack', 'rearDelts', 'biceps', 'traps'], Legs: ['quads', 'hamstrings', 'glutes', 'adductors'] };
// Full body is every muscle: core, forearms, calves and lower back too, not just push, pull and legs together.
KIND_MUSCLES['Full body'] = MUSCLES.map(([key]) => key);
const KIND_REGION = { Push: 'chest and shoulders', Pull: 'back', Legs: 'legs', 'Full body': 'whole body', Move: 'cardio' };
const PLAN_KINDS = ['Push', 'Pull', 'Legs', 'Full body', 'Move'];
const areOrIs = (region) => (region === 'legs' || region.includes(' and ') ? 'are' : 'is');
const readiness = (load, kind) => {
  const muscles = KIND_MUSCLES[kind];
  if (!muscles) return 1;
  return 1 - muscles.reduce((sum, key) => sum + (load.fresh[key] || 0), 0) / muscles.length;
};
// The people on the page (you first), each with how fresh they are on the day and what they last trained.
const togetherPeople = (date, there = view.together?.people) => {
  const handles = [...(there || [])];
  const people = [{ name: myName(), me: true, person: state }];
  for (const handle of handles) {
    const friend = friendByHandle(handle);
    if (friend) people.push({ name: friend.name, handle, friend, person: friendState(friend) });
  }
  const row = brief?.year && view.together?.row; if (row) people.splice(0, people.length, ...row.map((handle) => people.find((entry) => (entry.me ? 'me' : entry.handle) === handle)).filter(Boolean));
  else if (brief?.year && briefMiddle(people.length)) people.splice(briefMiddle(people.length), 0, people.shift());
  for (const entry of people) {
    const [load, last] = entry.me ? [muscleLoad(date), lastTrained()] : asPerson(entry.person, () => [muscleLoad(date), lastTrained()]);
    entry.load = load;
    entry.last = last;
    entry.ready = Object.fromEntries(PLAN_KINDS.map((kind) => [kind, readiness(load, kind)]));
  }
  return people;
};
const whenTrained = (date, day) => {
  if (!date) return '';
  const ago = daysBetween(date, day);
  return ago <= 0 ? 'today' : ago === 1 ? 'yesterday' : `${ago} days ago`;
};
// Best fit: the kind of day that is freshest for everyone, from fixed rules (no AI): Push, Pull or Legs by how
// recovered everyone's muscles are; Full body only when everyone is fully fresh; Move when nothing is.
const bestFit = (people, date) => {
  const main = ['Pull', 'Push', 'Legs'];
  const average = (kind) => people.reduce((sum, entry) => sum + entry.ready[kind], 0) / people.length;
  const ranked = [...main].sort((one, two) => average(two) - average(one));
  let best = ranked[0];
  let second = ranked[1];
  if (main.every((kind) => average(kind) >= 0.97)) {
    // Everyone fresh everywhere: the muscles trained longest ago go first.
    const since = (kind) => Math.min(...people.map((entry) => Math.min(...KIND_MUSCLES[kind].map((key) => (entry.last[key] ? daysBetween(entry.last[key], date) : 99)))));
    const byRest = [...main].sort((one, two) => since(two) - since(one));
    [best, second] = [byRest[0], byRest[1]];
  } else if (average(best) < 0.35) [best, second] = ['Move', best];
  const solo = people.length === 1;
  const who = solo ? 'Your' : people.length === 2 ? 'Both your' : "Everyone's";
  const region = KIND_REGION[best];
  const lead = best === 'Move' ? `Most muscles are still recovering, so movement fits ${solo ? 'you' : 'everyone'} well.` : average(best) >= 0.9 ? (solo ? `Your ${region} ${areOrIs(region)} fresh.` : `${region[0].toUpperCase()}${region.slice(1)} ${areOrIs(region)} fresh for ${people.length === 2 ? 'both of you' : 'everyone'}.`) : `${region[0].toUpperCase()}${region.slice(1)} ${areOrIs(region)} the freshest for ${solo ? 'you' : 'everyone'}.`;
  // What the second option needs to know: the one who trained it most recently.
  const tired = second === 'Move' ? null : [...people].sort((one, two) => one.ready[second] - two.ready[second])[0];
  const lastOf = tired && KIND_MUSCLES[second].map((key) => tired.last[key]).filter(Boolean).sort().at(-1);
  const note = tired && tired.ready[second] < 0.7 && lastOf ? `${second} works too, ${tired.me ? 'you' : esc(tired.name)} trained ${KIND_REGION[second]} ${whenTrained(lastOf, date)}.` : `${second} works well too.`;
  return { best, second, why: `${lead} ${note}` };
};
// Recommended until then: for a plan a few days ahead, the order of other sessions that fit, and the last day for a
// heavy session of the same muscles so they're fresh on the day. Works for tomorrow and for two weeks ahead alike,
// and never assumes you train every day.
const leadUp = (date, kind) => {
  const today = todayIso();
  const days = daysBetween(today, date);
  if (days < 1) return '';
  const short = (iso) => parseIso(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const load = muscleLoad();
  const others = ['Legs', 'Pull', 'Push'].filter((other) => other !== kind && kind !== 'Full body').sort((one, two) => readiness(load, two) - readiness(load, one));
  const rows = [];
  if (kind === 'Move') rows.push('<li>Anything works until then. Easy movement is light on the muscles.</li>');
  else if (kind === 'Full body') rows.push(`<li>Lighter sessions until then, so everything is fresh on ${short(date)}.</li>`);
  else {
    const order = days === 1 ? others.slice(0, 2) : others;
    rows.push(`<li><span class="leadOrder">${order.map((other, index) => `<span><b>${index + 1}</b>${other}</span>`).join('')}</span>${days === 1 ? '<span class="leadWhen">or rest</span>' : ''}</li>`);
    const rest = Math.max(...KIND_MUSCLES[kind].map((key) => RECOVERY_DAYS[key] || 3));
    const lastHeavy = addDays(date, -rest);
    rows.push(lastHeavy > today ? `<li>Last heavy ${KIND_REGION[kind]} day by ${short(lastHeavy)}, so your ${KIND_REGION[kind]} ${areOrIs(KIND_REGION[kind])} fresh on the day.</li>` : `<li>Easy on ${KIND_REGION[kind]} until then, so ${areOrIs(KIND_REGION[kind]) === 'are' ? 'they are' : 'it is'} fresh on ${short(date)}.</li>`);
  }
  const still = kind !== 'Move' && readiness(muscleLoad(date), kind) < 0.66 ? `<li>Your ${KIND_REGION[kind]} may still be recovering ${days === 1 ? 'tomorrow' : `on ${short(date)}`}.</li>` : '';
  // Still recovering on the day: say that alone (the "easy until then" line would argue with it).
  if (still && rows.length > 1) rows.pop();
  return `<div class="leadUp"><p class="tgLabel">Recommended until then</p><ul>${rows.join('')}${still}</ul></div>`;
};

// Train together state: the day, who's coming (friend handles) and what you picked. The plan on that day, if there is
// one, decides; the server keeps it, so everyone coming sees the same.
const togetherPlan = (date = view.together?.date) => (view.social?.plans || []).find((plan) => plan.date === date) || null;
const syncTogether = () => {
  if (!view.together || view.together.pending) return;
  const plan = togetherPlan();
  if (plan) {
    view.together.people = new Set(plan.members.filter((member) => !member.me && friendByHandle(member.handle)).map((member) => member.handle));
    if (!view.together.conflict) view.together.kind = plan.kind;
    if (plan.members.some((member) => member.auto)) view.together.saved = plan.date; /* who came in by themselves goes again when the other one takes them off */
  } else if (view.together.saved === true || view.together.saved === view.together.date) {
    view.together.people = new Set(); view.together.added = null;
    view.together.saved = false;
  }
};
// Who you trained with on a past day (Marcus, 26 Dec: "to see in the past ... that you did have that"): names, from the server's
// `past`. withWords says it after the kind of day, the same wherever a day is named: "Push with Romi".
const trainedWith = (iso) => (featureOn('friends') && iso < todayIso() && trainedDays().has(iso) && (view.social?.past || []).find((day) => day.date === iso)?.names) || [];
const withWords = (iso) => { const names = trainedWith(iso); return names.length ? ` with ${names.length > 2 ? `${names[0]} and ${names.length - 1} others` : names.join(' and ')}` : ''; };
const everyoneWith = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names.join(''));
// Everyone's face in one line from left to right, never over each other (Marcus, 28 Dec: "show all that I trained with").
const facesOf = (names) => names.map((name) => avatar(name)).join('');
// A past day opened in Train together: who was there stands in the row on top, a tap adds someone who was forgotten, or takes them off
// (Marcus, 28 Dec: "you can add him later so he can also get the lifts"). `was` says the server knows how.
const visitedDay = () => (view.route === 'together' && view.visitOpen && view.visitOpen < todayIso() ? view.visitOpen : null);
const wasThere = (iso) => { const day = (view.social?.past || []).find((one) => one.date === iso); return new Set((day?.names || []).map((name, index) => day.handles?.[index] || friendsList().find((friend) => friend.name === name)?.handle).filter(Boolean)); };
/* what you did that day, as the kind of day a plan can be */
const didKind = (iso) => PLAN_KINDS.find((one) => dayKind(sessionFor(iso) || { exercises: [] }).startsWith(one));
const wasSet = (iso, handle, on) => {
  const together = view.together, past = view.social.past || [], day = past.find((one) => one.date === iso) || { date: iso, names: [] };
  const handles = [...wasThere(iso)].filter((one) => one !== handle).concat(on ? handle : []), kind = didKind(iso);
  view.social = { ...view.social, past: [...past.filter((one) => one !== day), ...(handles.length ? [{ date: iso, names: handles.map((one) => friendByHandle(one)?.name || '').filter(Boolean), handles }] : [])] };
  openWith.delete(iso); /* your own change shows on the open day at once */
  together.added = on ? { handle, name: friendByHandle(handle)?.name || '', date: iso, at: Date.now(), past: true } : null;
  if (on) setTimeout(render, ADD_UNDO + 50);
  together.shine = on ? handle : null; together.shineAt = Date.now(); together.note = ''; together.pending += 1;
  render();
  togetherQueue = togetherQueue.then(() => socialPost('/api/together', { action: 'was', date: iso, handle, on, kind }))
    .then(({ ok, data }) => { if (!ok || !data?.past) throw new Error('no'); if (together.pending < 2) keepSocial({ ...view.social, past: data.past, plans: data.plans || view.social.plans }); })
    .catch(() => { together.note = 'That didn’t save. Try again.'; together.added = null; loadSocial(); })
    .finally(() => { together.pending -= 1; render(); });
};
const withFaces = (iso) => { const names = trainedWith(iso), says = esc(`Trained with ${everyoneWith(names)}`); return names.length ? `<span class="dayWith" role="img" aria-label="${says}" title="${says}" data-action="day-together" data-date="${iso}">${facesOf(names)}</span>` : ''; };
// The next workout you have planned (today or later): Train together opens on it.
const nextPlan = () => (view.social?.plans || []).filter((plan) => plan.date >= todayIso()).sort((one, two) => one.date.localeCompare(two.date))[0] || null;
// "today", "tomorrow", "on Sunday" within the week, else "on Sun 30 Nov".
const planWhen = (iso) => { const days = daysBetween(todayIso(), iso); return days <= 0 ? 'today' : days === 1 ? 'tomorrow' : `on ${parseIso(iso).toLocaleDateString('en-GB', days < 7 ? { weekday: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' })}`; };
const startTogether = (handle) => {
  view.together = { date: todayIso(), people: new Set(handle ? [handle] : []), kind: null, conflict: null, pending: 0, note: '', chosen: Boolean(handle) };
  syncTogether();
  if (handle && !togetherPlan()?.members.some((member) => member.handle === handle)) { justAdded(handle); togetherSend({ action: 'add', handle }); }
};
// Every change goes out in order, one at a time; the answer is the plan as the server has it.
let togetherQueue = Promise.resolve(), plansSent = 0;
/* You have trained already today: who you add now was there (Marcus, 2 Jan: "when i add someone after they can see the sets so far and each
   other and it counts"). `there` tells the server so: no draft, no Send invite, in at once for everyone. */
const startedToday = (date) => date === todayIso() && Boolean(sessionFor(date)?.exercises.some((exercise) => exercise.sets.some((set) => !isBlank(set))) || Number(sessionFor(date)?.cardio) > 0);
// Who really trained with you today is added by itself (Marcus, 2 Jan: "auto add the ones who have actually trained together"). The server says
// who (trainedNow in worker.js); nobody is told, and a tap on their face takes them off for good that day.
const autoAsked = new Set();
const autoTogether = (handles) => {
  const date = todayIso(), fresh = (handles || []).filter((handle) => !autoAsked.has(`${date}:${handle}`) && friendByHandle(handle));
  if (!fresh.length || view.together?.pending) return;
  for (const handle of fresh) {
    autoAsked.add(`${date}:${handle}`);
    togetherQueue = togetherQueue.then(() => { plansSent += 1; return socialPost('/api/together', { action: 'add', there: true, auto: true, handle, date, kind: togetherPlan(date)?.kind || didKind(date) || 'Full body' }); })
      .then(({ ok, data }) => { if (!ok || !data?.plans) return; keepSocial({ ...view.social, plans: data.plans }); syncTogether(); render(); })
      .catch(() => { autoAsked.delete(`${date}:${handle}`); });
  }
};
/* said once, the first time you see them there, in the same words and with the same Undo as someone you tapped */
const autoSaid = () => {
  const together = view.together, plan = togetherPlan(), key = (one) => `${plan.date}:${one.handle}`, said = kept('exodia.autoSaid').split('|');
  const one = !together.added && !visitedDay() && plan?.members.find((member) => member.auto && !member.me && friendByHandle(member.handle) && !said.includes(key(member)));
  if (one) { keep('exodia.autoSaid', [...said.filter(Boolean), key(one)].slice(-20).join('|')); justAdded(one.handle); }
};
const togetherSend = (body) => {
  const together = view.together;
  /* the day it was tapped on: picking another day while it waits in the queue must not send it there */
  const date = together.date, late = body.action === 'add' && startedToday(date), kind = together.kind || (late && didKind(date)) || together.fit || 'Pull';
  together.pending += 1; plansSent += 1;
  togetherQueue = togetherQueue.then(() => socialPost('/api/together', { date, kind, ...(late ? { there: true } : {}), ...(typeof body === 'function' ? body() : body) })
    .then(({ ok, status, data }) => {
      const added = together.added;
      if (added && body.action === 'add' && added.handle === body.handle && added.date === date) {
        if (!ok) together.added = null;
        else Object.assign(added, { joined: Boolean(data?.joined), folded: Boolean(data?.folded) });
      }
      /* more muscles tapped since: this answer is already old, taking it would flip them back (27 Dec); the last answer has them all */
      const old = ['muscles', 'skip'].includes(body.action) && together.pending > 1;
      if (data?.plans && !old) view.social = { ...(view.social || {}), plans: data.plans };
      if (status === 409 && data?.conflict && data.plan) together.conflict = { plan: data.plan, wanted: body.kind };
      else if (!ok && status !== 409) { together.note = data?.error || 'Exodia could not save that. Try again.'; together.failed = true; }
      else { together.note = ''; together.failed = false; }
      together.saved = Boolean(data?.plan);
    })
    .catch(() => {
      together.note = "You're offline. Nothing changed, try again when you're back.";
      if (body.action === 'add') together.added = null;
      together.failed = true;
    })
    .finally(() => {
      together.pending -= 1;
      if (!together.pending) {
        if (view.social) keepSocial(view.social);
        /* a save that failed keeps what you picked on screen, with the note; it never flips back under your finger (Marcus, 30 Nov: Hamada) */
        if (!together.failed) syncTogether();
      }
      render();
    }));
  return togetherQueue;
};

// A friend you just tapped: "Romi added" beside the day, right under their picture, with Undo for as long as nobody has
// been told (the server holds the invite a little longer than ADD_UNDO). A plan of theirs that yours was put together
// with can't be taken apart again, so there is no Undo then.
const ADD_UNDO = 8000;
const justAdded = (handle) => { view.together.added = { handle, name: friendByHandle(handle)?.name || '', date: view.together.date, at: Date.now() }; setTimeout(render, ADD_UNDO + 50); };
const addedStatus = () => {
  if (view.together) autoSaid();
  const added = view.together?.added;
  if (!added || added.date !== (visitedDay() || view.together.date)) return '';
  const undo = !added.folded && Date.now() - added.at < ADD_UNDO;
  return `<span class="tgStatus tgAdded" role="status"><span class="tgAddedName">${added.joined ? `Joined ${esc(added.name)}` : `${esc(added.name)} added`}</span>${undo ? '<button class="tgUndo" data-action="together-undo">Undo</button>' : ''}</span>`;
};

const friendStatus = (friend) => {
  if (view.isAdmin && friend.admin) {
    const at = friend.admin.online;
    const ago = at ? Math.round((Date.now() - at) / 60000) : null;
    const when = ago === null ? 'Not online yet' : ago < 5 ? 'In the app now' : ago < 60 ? `Opened ${ago} min ago` : ago < 60 * 24 ? `Opened ${Math.round(ago / 60)} h ago` : `Opened ${Math.round(ago / 1440)} days ago`;
    return `${when}${friend.admin.phone ? ` · ${esc(friend.admin.phone)}` : ''}`;
  }
  if (friendHasExodia(friend)) return 'Exodia';
  const person = friendState(friend);
  if (person.sessions.some((session) => session.date === todayIso() && session.exercises.length)) return 'Trained today';
  if (!friend.shares?.recovery) return '';
  const entry = asPerson(person, () => muscleLoad());
  const best = ['Pull', 'Push', 'Legs'].sort((one, two) => readiness(entry, two) - readiness(entry, one))[0];
  return `Fresh for ${best.toLowerCase()}`;
};
// The Friends part of the sidebar and the phone menu.
// They take the room the menu has; more than fit scroll inside it under a soft fade, so it's clear there are more (Marcus, 29 Nov).
const friendsSide = () => {
  if (!featureOn('friends')) return '';
  const requests = (view.social?.requests || []).length;
  const friends = friendsList();
  return `<div class="fxSide"><div class="fxHead"><p class="drawerLabel">Friends</p><a class="iconBtn fxPlus" href="#/friends" aria-label="Add friends">${requests ? `<span class="fxCount">${inMiddle(requests)}</span>` : ICONS.plus}</a></div>
    ${friends.length ? `<a class="fxRow${view.route === 'together' ? ' on' : ''}" href="#/together">${togetherIcon()}<span class="fxName">Train together</span></a>` : ''}
    <div class="fxScroll">${friends.map((friend) => `<a class="fxRow${view.route === 'friend' && view.friendHandle === friend.handle ? ' on' : ''}" href="#/friend/${friend.handle}">${avatar(friend.name, friendHasExodia(friend))}<span class="fxText"><span class="fxName">${esc(friend.name)}</span>${friendStatus(friend) ? `<span class="fxSub">${friendStatus(friend)}</span>` : ''}</span>${view.isAdmin && friend.admin?.errors ? `<span class="fxErr" data-action="friend-fails" data-handle="${friend.handle}">${friend.admin.errors} ${friend.admin.errors === 1 ? 'error' : 'errors'}</span>` : ''}</a>`).join('')}</div></div>`;
};

// The Friends page: find people by name, answer requests, and choose what friends see.
const SHARE_ROWS = [['recovery', 'Recovery', 'Which muscles are fresh, days since trained'], ['strength', 'Strength levels', 'Anatomy levels and the strength web'], ['workouts', 'Workouts', 'Your recent lifts and sets, your year in total, which days you trained and with whom, and routes without the first and last 500 m'], ['bodyweight', 'Bodyweight', 'Shown next to your strength levels'], ['findable', 'Public profile', 'In the list everyone sees. Off: only people you already know can add you']];
const renderFriends = () => {
  if (!featureOn('friends')) return renderHome();
  const social = view.social;
  const search = view.friendSearch || { q: '', people: [] };
  if (!view.everyone && !view.everyoneLoading) setTimeout(loadEveryone, 0);
  // Marcus can take someone off People on Exodia (their log stays; they're just not listed or findable).
  const person = (row, button) => `<div class="fxLine">${avatar(row.name)}<span class="fxText"><span class="fxName">${esc(row.name)}</span></span>${view.isAdmin && row.status === 'none' ? `<button class="fxBtn quiet" data-action="friend-hide" data-handle="${row.handle}">Hide</button>` : ''}${button}</div>`;
  const statusButton = (row) => (row.status === 'friends' ? '<span class="fxState">Friends</span>' : row.status === 'asked' ? `<button class="fxBtn quiet" data-action="friend-cancel" data-handle="${row.handle}">Asked</button>` : row.status === 'asks' ? `<button class="fxBtn clay" data-action="friend-accept" data-handle="${row.handle}">Accept</button>` : `<button class="fxBtn clay" data-action="friend-ask" data-handle="${row.handle}">Add</button>`);
  return `<main class="page friendsPage">
    <h1 class="title">Friends</h1>
    <label class="fxSearch">${ICONS.search}<span class="sr">Search names</span><input id="friendSearch" type="search" placeholder="Search names" autocomplete="off" enterkeyhint="search" value="${esc(search.q)}"></label>
    <div class="fxLine"><span class="fav add" aria-hidden="true">${ICONS.plus}</span><span class="fxText"><span class="fxName">Invite someone new</span></span><button class="fxBtn clay" data-action="share-invite" data-mine>${view.copiedInvite ? 'Copied' : 'Send link'}</button></div>
    ${search.q.trim().length < 2 && view.everyone?.length ? `<p class="section">People on Exodia</p><div class="fxList">${view.everyone.filter((row) => row.status !== 'friends' && row.status !== 'asked').map((row) => person(row, statusButton(row))).join('')}</div>` : ''}
    ${search.q.trim().length >= 2 ? `<div class="fxList">${search.people.length ? search.people.map((row) => person(row, statusButton(row))).join('') : `<p class="fxEmpty">${search.loading ? 'Looking…' : 'Nobody with that name yet.'}</p>`}</div>` : ''}
    ${social?.requests?.length ? `<p class="section">Wants to be your friend</p><div class="fxList">${social.requests.map((row) => person(row, `<button class="fxBtn quiet" data-action="friend-decline" data-handle="${row.handle}">No</button><button class="fxBtn clay" data-action="friend-accept" data-handle="${row.handle}">Accept</button>`)).join('')}</div>` : ''}
    ${social?.friends?.length && featureOn('notifications') && pushSupported() && pushState() === 'off' && !view.pushOfferGone ? `<p class="tgWhy tgPush">Get a notice when a friend adds you to a workout. Only plans and friend requests, never reminders. <button class="textBtn clay" data-action="push-toggle">Turn on notifications</button></p>` : ''}
    ${social?.friends?.length ? `<p class="section">Your friends</p><div class="fxList">${social.friends.map((friend) => `<div class="fxLine"><a class="fxLink" href="#/friend/${friend.handle}">${avatar(friend.name, friendHasExodia(friend))}<span class="fxText"><span class="fxName">${esc(friend.name)}</span></span></a><button class="fxBtn quiet" data-action="friend-remove" data-handle="${friend.handle}">${view.removeSure?.handle === friend.handle ? 'Remove?' : 'Remove'}</button></div>`).join('')}</div>` : ''}
    ${social?.asked?.length ? `<p class="section">Waiting for them</p><div class="fxList">${social.asked.map((row) => person(row, `<button class="fxBtn quiet" data-action="friend-cancel" data-handle="${row.handle}">Cancel</button>`)).join('')}</div>` : ''}
    ${!social ? `<p class="fxEmpty">${navigator.onLine ? 'Loading…' : "You're offline. Friends show up when you're back."}</p>` : ''}
    ${social?.me ? `<p class="section">What friends see</p><div class="fxSettings">${SHARE_ROWS.map(([key, title, note]) => `<button class="fxSet" role="switch" aria-checked="${Boolean(social.me.shares?.[key])}" data-action="friend-share" data-key="${key}"><span class="fxSetText"><b>${title}</b><small>${note}</small></span><i class="fxSwitch" aria-hidden="true"></i></button>`).join('')}${areaRow()}<div class="fxSet still"><span class="fxSetText"><b>What you said</b><small>Voice notes, messages and feedback</small></span><span class="fxNever">Never shared</span></div></div>` : ''}
    ${view.friendNote ? `<p class="fxNote" role="status">${esc(view.friendNote)}</p>` : ''}
  </main>`;
};

// A friend's Exodia: their name as the title, everything read only, and the way back where your box sits.
// Admin: what didn't go through for this friend in the last 7 days, newest first: when, what they sent (and what the
// voice note was heard as), and what Exodia answered. The error count on their row leads here.
// A message that didn't go through, the same everywhere it shows (a friend's page, Admin's dashboard): when, what was
// sent and heard, what Exodia answered, and for Marcus a Fix it that hands it to Exodia builder (Marcus, 28 Nov).
const failWhen = (at) => `${dayLabel(isoDate(new Date(at)))} · ${new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
const failRow = (entry, who, handle = '') => {
  const fixed = (state.claudeRuns || []).some((run) => run.fixFor === `${who}|${entry.at}`);
  const fixedLine = entry.fixed ? `<p class="fxFailFix muted">Fixed ${esc(failWhen(entry.fixed.at))} · ${entry.fixed.seen ? `${esc(who || 'They')} saw it ${esc(failWhen(entry.fixed.seen))}` : 'not seen yet'}</p>` : '';
  const said = entry.said && entry.said !== 'Voice note';
  // On a friend's page (Marcus, 30 Nov): Yes, build it (with what you add in the box), or No, seen. Either way it
  // leaves the list for good, so a thing you've handled never sits there as an error.
  const acts = handle && view.isAdmin && !entry.fixed
    ? `${said ? `<input class="fxFailNote" id="failNote-${entry.at}" data-at="${entry.at}" value="${esc(view.failNotes?.[entry.at] || '')}" placeholder="Add context for the build (optional)" autocomplete="off" enterkeyhint="send">` : ''}<div class="fxFailActs">${said ? `<button class="fxBtn clay" data-action="fail-build" data-handle="${handle}" data-who="${esc(who)}" data-said="${esc(entry.said)}" data-did="${esc(entry.did)}" data-at="${entry.at}">Yes, build it</button>` : ''}<button class="fxBtn" data-action="fail-seen" data-handle="${handle}" data-at="${entry.at}">${said ? 'No, seen' : 'Seen'}</button></div>`
    : !entry.fixed && view.isAdmin && said ? (fixed ? '<p class="fxFailFix muted">Sent to Exodia builder</p>' : `<button class="textBtn fxFailFix" data-action="fix-for" data-who="${esc(who)}" data-said="${esc(entry.said)}" data-did="${esc(entry.did)}" data-at="${entry.at}">Fix it</button>`) : '';
  return `<div class="fxFail${entry.fixed ? ' fixed' : ''}"><p class="fxFailWhen num">${esc(failWhen(entry.at))}${who ? ` · ${esc(who)}` : ''}${entry.by ? ` · ${esc(engineName(entry.by))}` : ''}</p><p class="fxFailSaid">${esc(entry.said || 'Voice note')}${!said ? `<span class="fxFailHeard">${entry.heard ? `Heard: ${esc(entry.heard)}` : 'Heard: nothing, the recording had no words'}</span>` : ''}</p><p class="fxFailDid">${esc(entry.did)}</p>${fixedLine}${acts}</div>`;
};
const friendFailed = (friend) => {
  const failed = view.isAdmin ? friend.admin?.failed || [] : [];
  if (!failed.length) return '';
  return `<p class="section" id="fails">Didn’t go through</p><div class="fxFails">${failed.map((entry) => failRow(entry, friend.name, friend.handle)).join('')}</div>`;
};
// A friend who doesn't share Strength only ever shows Recovery, and one who doesn't share Recovery only Strength.
const friendMuscles = (friend) => {
  const keep = view.muscleMode, mode = !friend.shares?.strength ? 'recovery' : !friend.shares?.recovery ? 'strength' : keep;
  view.muscleMode = mode;
  try { return renderMuscles(); } finally { view.muscleMode = keep; }
};
const renderFriend = () => {
  const friend = friendByHandle(view.friendHandle);
  if (!featureOn('friends')) return renderHome();
  if (!friend) return `<main class="page"><h1 class="title">Not found</h1><p class="empty">${view.social ? 'This person is not on your friends list.' : 'Loading…'}</p></main>`;
  const person = friendState(friend);
  const days = [...person.sessions].filter((session) => (session.exercises.length || session.cardio) && session.date >= addDays(todayIso(), -21)).sort((one, two) => two.date.localeCompare(one.date)).slice(0, 7);
  const readOnly = (html) => html.replace(/ data-action="(jump-session|body-edit|body-save|body-sex|level-info)"[^>]*?(?=>)/g, '');
  const body = asPerson(person, () => `
    ${friend.shares?.recovery || friend.shares?.strength ? `<section class="friendAnatomy">${friendMuscles(friend)}</section>` : ''}
    ${friend.shares?.strength && friend.body ? readOnly(renderStrength()).replace('Your best in each', `${esc(friend.name)}&#39;s best in each`).replace(/<button class="textBtn bodyEdit"[^>]*>([^<]*)<\/button>/, friend.body.exact ? '<span class="muted">$1</span>' : '') : ''}
    ${friend.shares?.strength && friend.body ? renderImpressive().replace('Your most impressive lift', `${esc(friend.name)}&#39;s most impressive lift`) : ''}
    `) + (friend.shares?.workouts ? friendDays(friend, days) : '');
  return `<main class="page friendPage">
    <p class="eyebrow">${friendHasExodia(friend) ? 'Has Exodia' : 'Friend'}</p>
    <div class="titleRow"><h1 class="title">${esc(friend.name)}</h1>${friendWrapFace(friend)}</div>
    ${friendWrapLine(friend)}<a class="fxTogether" href="#/together" data-action="together-with" data-handle="${friend.handle}">Train together with ${esc(friend.name)}${ICONS.chevRight}</a>
    ${friendFailed(friend)}
    ${body}
  </main>`;
};
const backDock = () => `<div class="backDock"><a class="backHome" href="#/">${ICONS.chevRight.replace('class="exChev"', 'class="exChev back"')}Back to ${esc(myName())}</a></div>`;

// Train together.
// Optional, off the normal path: a note everyone in the plan sees, and the muscles you'll train, tapped on the
// figures above. Both are quiet text until someone uses them.
// Aura mode (Train together, Marcus's pick 9, 16 Nov). A switch under the squad. On: the song plays and the figures run
// with it. Everyone starts fully see-through; at the drop they build from the feet up into their strength colours while
// turning, then what you train today, then recovery, and on through more build-ups, a new scene every four bars. The
// song is not in the app: it is asked from the Worker (/api/aura-song, kept in KV) only when the switch goes on, and it
// starts inside that tap, so the phone never asks for permission. If it can't be had, a soft beat made on the phone
// keeps the time instead. Scenes follow the song's own clock, so they stay in step even if the phone stutters. It
// stops when the switch goes off, when you leave Train together and when the app goes to the background.
const AURA = { drop: 39.5, bpm: 99, bars: 4 }; // drop at 0:39.5 (Marcus, 16 Nov: 39–40 s) // measured from the song: the drop, the tempo, bars per scene
const AURA_BEAT = 60 / AURA.bpm;
let aura = null;
let auraBodiesOnly = false;
const auraSynth = (ac, into = ac.destination) => {
  const out = ac.createGain();
  out.gain.value = 0.4;
  out.connect(into);
  const chords = [[220, 261.63, 329.63], [174.61, 220, 261.63], [261.63, 329.63, 392], [196, 246.94, 293.66]];
  const start = ac.currentTime + 0.08;
  const began = performance.now(); // scenes go by the wall clock, so they run even if the phone holds the sound back
  let count = 0;
  let next = start;
  const note = (type, from, to, at, length, volume, attack) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, at + length * 0.6);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain).connect(out);
    osc.start(at);
    osc.stop(at + length + 0.05);
  };
  const fill = () => {
    while (next < ac.currentTime + 0.4) {
      const dropped = count >= (LOCAL_DEV ? Math.round(AURA.drop / AURA_BEAT) : 8);
      if (dropped) note('sine', 105, 44, next, 0.34, 0.6, 0.01);
      if (count % 8 === 0) for (const tone of chords[(count / 8) % 4]) note('triangle', tone, 0, next, AURA_BEAT * 8, dropped ? 0.11 : 0.07, 0.5);
      count += 1;
      next += AURA_BEAT;
    }
  };
  const timer = setInterval(fill, 120);
  fill();
  return { drop: LOCAL_DEV ? Math.round(AURA.drop / AURA_BEAT) * AURA_BEAT : AURA_BEAT * 8, time: /* on the Mac (no song in the local Worker) the beat keeps the song's own drop, so the whole show can be tried */ () => (performance.now() - began) / 1000, mute: (muted) => out.gain.setTargetAtTime(muted ? 0.0001 : 0.4, ac.currentTime, 0.05), stop: () => clearInterval(timer) };
};
// A new scene only changes the figures: they're worked out again and handed to the 3D body, without redrawing the
// page (a full redraw mid-build was a visible hitch on the phone). Anywhere else, or before the figures exist, the
// page draws as usual.
const auraKey = (scene) => `${JSON.stringify(scene)}|${(aura.day || []).join(',')}|${aura.look || ''}|${view.together?.date || ''}`; // a change of what you train or the day makes new looks
const auraLook = (scene) => {
  const was = aura.scene; aura.scene = scene; body3dWant = null; auraBodiesOnly = true;
  try { renderTogether(); } finally { auraBodiesOnly = false; aura.scene = was; }
  const want = body3dWant; body3dWant = null;
  return ((aura.looks ||= {})[auraKey(scene)] = want);
};
// Ahead of the switches, in a quiet moment: the looks the run will need.
const auraPrepare = (scenes) => scenes.forEach((scene, index) => setTimeout(() => { if (aura && !(aura.looks || {})[auraKey(scene)]) auraLook(scene); }, index * 180)); // one look at a time, never a stall
const auraShow = (scene) => {
  if (!aura) return;
  aura.scene = scene;
  if (view.route === 'together' && document.querySelector('[data-body3d="squad"]') && body3d && !view.body3dOpen) {
    // Each look is worked out once per run (the people don't change during Aura), ahead of time where possible
    // (auraPrepare), so the switch itself only hands the figures over (Marcus, 29 Nov: the switch lagged).
    body3dWant = (aura.looks ||= {})[auraKey(scene)] || auraLook(scene);
    placeBody3d();
    return;
  }
  render();
};
// How each person builds at the drop, in squad order, round again for more people (Marcus, 28 Nov): one from the
// feet up, one from the head down, one out from the hands. Group by group, each built like a level-up on Trends.
const AURA_FROM = [
  [['calves'], ['quads', 'hamstrings', 'adductors'], ['glutes'], ['abs', 'lowerBack'], ['chest', 'upperBack'], ['shoulders', 'traps', 'rearDelts'], ['biceps', 'triceps'], ['forearms']],
  [['traps'], ['shoulders', 'rearDelts'], ['chest', 'upperBack'], ['biceps', 'triceps'], ['abs', 'lowerBack', 'forearms'], ['glutes'], ['quads', 'hamstrings', 'adductors'], ['calves']],
  [['forearms'], ['biceps', 'triceps'], ['shoulders', 'rearDelts'], ['chest', 'upperBack', 'traps'], ['abs', 'lowerBack'], ['glutes'], ['quads', 'hamstrings', 'adductors'], ['calves']]
];
// Every Aura change builds its colours in, never a plain swap (Marcus, 28 Nov): the bodies stay standing (what isn't
// built yet is the plain body) and the new colours build over them group by group, each person from their own place (AURA_FROM: feet, head,
// hands), the same build as a level-up on Trends. picks 'day' builds only the muscles of the planned day (clay).
// together: everyone at once with a strong shine (the drop); otherwise a beat apart.
const auraOrder = () => {
  const plan = togetherPlan(), names = ['me', ...[...(view.together?.people || [])].map((handle) => friendByHandle(handle)?.name)];
  return { names, first: Math.max(0, plan?.by ? names.indexOf(plan.by) : 0) };
};
// A new look after the drop the smooth way: everyone see-through in the new colours, then one steady sweep from the
// feet up makes them solid (the drop's own paint), then they stand in it (Marcus, 30 Nov).
/* What you'll train (Marcus, 4 Dec: "make it smoother"): one thing at a time. Everyone first glides see-through (the
   600 ms colour glide), then the day's muscles build up from the feet in clay, starting and landing softly. Before,
   the glide and the build ran on top of each other. */
const auraSweep = (show, ms) => {
  const mine = aura, focus = show === 'focus';
  auraShow({ show, picks: 'none', pick: true });
  const go = () => { if (aura !== mine || aura.scene.show !== show) return; body3d?.sweep(AURA_DIRS, ms, [], { ease: focus }).then(() => { if (aura === mine && aura.scene.show === show) auraShow({ show, picks: 'has', pick: true }); }); };
  if (focus) aura.timers.push(setTimeout(go, 650)); else go();
};
const auraBuild = (show, ms = AURA_BEAT * 10 * 1000, { picks = 'all' } = {}) => {
  const keys = picks === 'day' ? aura.day : null;
  if (picks === 'day' && !keys.length) return auraShow({ show, picks: 'has', pick: true });
  // The new colours on see-through figures, then each group turns solid as its colour climbs, a beat apart per person.
  auraShow({ show, picks: 'none', pick: true });
  if (!body3d) return;
  const seqs = keys ? AURA_FROM.map((seq) => seq.map((group) => group.filter((key) => keys.includes(key))).filter((group) => group.length)) : AURA_FROM;
  const mine = aura; // a build from an Aura that was stopped must not touch a new one (it showed full strength 5 s in)
  body3d.buildSeq(seqs, ms, { stagger: AURA_BEAT * 1000, first: auraOrder().first, shine: 1.4, ghost: true })
    .then(() => { if (aura === mine && aura.scene.show === show) auraShow(keys ? { show, picks: 'day', pick: true } : { show, picks: 'has', pick: true }); });
};
// The landings: the first person right away (a moment after the tap, even while the song loads), the others a few
// seconds apart, so there's always something coming while you wait for the drop.
const auraLand = () => {
  if (!aura || !body3d) return;
  aura.landed = true;
  const { names, first } = auraOrder();
  // Spread over the wait (the song's drop is about 40 s after the tap), the last one in about 12 s before the drop:
  // the timing Marcus liked (28 Nov), kept even though the muscles of the day now get their own time after it.
  const step = names.length > 1 ? Math.min(10000, (AURA.drop * 1000 - 12000) / (names.length - 1)) : 0;
  // The one in the middle arrives first, the others in a random order, each from their own side (Marcus, 28 Nov).
  const middle = Math.floor((names.length - 1) / 2);
  const order = [middle, ...names.map((_, index) => index).filter((index) => index !== middle).sort(() => Math.random() - 0.5)];
  const now = performance.now();
  aura.lands = [];
  // Everyone after the first comes half a second sooner than an even spread, so they land on the song (Marcus, 28 Nov).
  order.forEach((index, k) => { aura.lands[index] = now + (k ? k * step - 200 : 300) + 1800; }); // when each one stands
  body3d.appearIn(step, 1800, first, -200, 500, order, true); // each one forms from dust in their spot, on the timing Marcus approved (29 Nov)
};
// Before the drop, after the last person lands (Marcus, 28 Nov): the orange headline stays ("Pull day on Tuesday") and
// beside it, in the same orange, each of the day's muscles assembles from particles while it's painted clay on
// everyone (the bodies turn to show it), then dissolves as the next begins. Then the clay drains away and in the last
// seconds everyone's strength colours paint over their bodies in one steady sweep from the feet up, done on the drop.
const AURA_SMALL_FIRST = ['forearms', 'calves', 'biceps', 'triceps', 'rearDelts', 'shoulders', 'traps', 'abs', 'lowerBack', 'adductors', 'hamstrings', 'chest', 'upperBack', 'glutes', 'quads'];
const AURA_DIRS = ['feet', 'feet', 'feet']; // everyone from the feet up (Marcus, 28 Nov)
// Words that form from dust and blow away again: the muscles in Aura, the greeting of the brief (37-brief.js). find: the element with
// the words, read again every frame, so a redraw of the page never cuts them; until: when they go (ms); home: where the canvas lies.
const DUST_IN = 1300, DUST_OUT = 800;
// The words as grains of one pixel, and the grains at one moment: t ms since they began to form, out 0 to 1 as they blow away, crisp how much
// of the words themselves shows by then. Also in the video of the Wrap (47-share.js).
// set: where each letter stands on the page and the line they stand on, so the dust builds straight into the words (Marcus, 29 Dec: "it moves like
// down and to the left … when the letters are completed": a canvas knows no letter spacing and puts the middle of a line higher than the page).
const dustGrains = (words, font, w, high, pad, set = null) => {
  const off = document.createElement('canvas'), dots = [];
  off.width = w; off.height = high;
  const o = off.getContext('2d', { willReadFrequently: true }); /* read back on the CPU: no GPU round trip (a 200 ms stall) */
  o.font = font; if (set) { for (const { letter, x } of set.letters) o.fillText(letter, pad + x, set.base); } else { o.textBaseline = 'middle'; o.fillText(words, pad, high / 2); }
  const data = o.getImageData(0, 0, w, off.height).data;
  for (let y = 0; y < off.height; y += 1) for (let x = 0; x < w; x += 1) if (data[(y * w + x) * 4 + 3] > 128) {
    const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 60;
    dots.push({ x, y: y + pad, sx: x + Math.cos(a) * r, sy: y + pad + Math.sin(a) * r * 0.6, d: Math.random() * 0.35, e: Math.random() });
  }
  return dots;
};
const dustDraw = (g, dots, { t, out, crisp }) => {
  const ease = (u) => 1 - (1 - u) ** 3, LEVELS = 6, paths = Array.from({ length: LEVELS }, () => new Path2D()); // batched like the storm: one fill per level
  for (const p of dots) {
    const u = Math.min(1, Math.max(0, (t / DUST_IN - p.d) / (1 - p.d))), k = ease(u), v = ease(Math.min(1, out * (1 + p.e)));
    const a = Math.min(1, u * 1.6) * (1 - v);
    if (a <= 0.01) continue;
    const x = p.sx + (p.x - p.sx) * k + (p.x - p.sx) * -0.9 * v, y = p.sy + (p.y - p.sy) * k - 14 * v * p.e;
    paths[Math.min(LEVELS - 1, Math.floor(a * LEVELS))].rect(x, y, 1, 1);
  }
  paths.forEach((path, level) => { g.globalAlpha = ((level + 0.5) / LEVELS) * (1 - crisp); g.fill(path); });
};
const dustSet = (here, box) => {
  const words = here.firstChild; if (words?.nodeType !== 3) return null;
  const range = document.createRange(), letters = [...words.data].reduce((list, letter) => { const from = list.length ? list.at(-1).to : 0; range.setStart(words, from); range.setEnd(words, from + letter.length); return [...list, { letter, to: from + letter.length, x: range.getBoundingClientRect().left - box.left }]; }, []);
  const mark = document.createElement('i'); mark.style.cssText = 'display:inline-block;width:0;height:0'; here.append(mark); const base = mark.getBoundingClientRect().bottom - box.top; mark.remove();
  return { letters, base };
};
const dustWords = ({ find, until, alive, home = () => document.body, show = () => {} }) => {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), pad = 70;
  canvas.className = 'auraDust';
  let w = 0, h = 0, wide = 0, dots = [], colour = '';
  /* Where the letters are: the word drawn once off screen in the name's own font, read back as grains of one pixel.
     Again when the name gets another length or size (full screen, a turned phone), so the dust always fits the words. */
  const shape = (here, box) => {
    const style = getComputedStyle(here);
    wide = box.width; colour = style.color; w = Math.ceil(box.width + pad * 2); h = Math.ceil(box.height + pad * 2);
    canvas.width = w * dpr; canvas.height = h * dpr; canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    g.scale(dpr, dpr);
    dots = dustGrains(here.textContent, `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`, w, Math.ceil(box.height), pad, dustSet(here, box));
  };
  const first = find(); shape(first, first.getBoundingClientRect());
  home().appendChild(canvas);
  const t0 = performance.now(), inMs = DUST_IN, outMs = DUST_OUT;
  const frame = (now) => {
    const t = now - t0, here = find(), outAt = until() - t0;
    if (!here || !alive() || t > outAt + outMs) { canvas.remove(); return; }
    if (canvas.parentNode !== home()) home().appendChild(canvas); /* full screen opened or closed, or the page redrawn */
    const at = here.getBoundingClientRect();
    if (Math.abs(at.width - wide) > 1) shape(here, at);
    canvas.style.transform = `translate(${at.left - pad}px, ${at.top + at.height / 2 - h / 2}px)`;
    g.clearRect(0, 0, w, h); g.fillStyle = colour;
    const out = t > outAt ? (t - outAt) / outMs : 0;
    // The crisp text and the dust cross over gradually both ways: no frame where one swaps for the other.
    const on = t > inMs * 0.7 && !out; show(on);
    here.classList.toggle('on', on);
    const crisp = out ? Math.max(0, 1 - out * 3) : Math.min(1, Math.max(0, (t - inMs * 0.7) / 500));
    /* words that never blow away again are done here. Kept on, the name of the Wrapped was read back and cut into grains anew in every picture while it
       got smaller to make room for the Earth, just as that began to turn: that was the stutter (Marcus, 30 Dec: "erth lags agin in start fix") */
    if (crisp === 1 && until() === Infinity) { canvas.remove(); return; }
    if (crisp === 1) { requestAnimationFrame(frame); return; } /* only the words show: nothing to draw */
    dustDraw(g, dots, { t, out, crisp });
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};
// The particles live on a canvas over the name's place, outside the page, so a redraw of the page doesn't cut them.
const auraName = (text, ms) => {
  if (!aura) return;
  /* the same title already showing just stays longer: no second dust-in */
  if (aura.name === text && performance.now() < (aura.nameOutAt || 0)) { aura.nameOutAt = Math.max(aura.nameOutAt, performance.now() + ms - 800); return; }
  aura.name = text;
  aura.nameOf = aura.day;
  const run = aura.nameRun = {};
  aura.nameOn = false;
  const span = document.querySelector('.auraName');
  if (span) { span.textContent = text; span.classList.remove('on'); }
  if (!span || matchMedia('(prefers-reduced-motion: reduce)').matches) { span?.classList.add('on'); return; }
  aura.nameOutAt = performance.now() + Math.max(DUST_IN + 300, ms - DUST_OUT);
  // Behind the figures like the headline (Marcus, 30 Nov): inside the full screen view when it's open (it was under it,
  // unseen), and under the squad's layer on the page. nameOn is kept on aura, so a redraw of the page draws the text as it is, no blink.
  dustWords({ find: () => document.querySelector('.auraName'), until: () => aura?.nameOutAt || 0, alive: () => Boolean(aura?.name) && aura.nameRun === run, home: () => document.querySelector('.tgStage.full') || document.body, show: (on) => { aura.nameOn = on; } });
};
const auraBeforeDrop = (now, dropAt) => {
  const later = (at, run) => aura.timers.push(setTimeout(() => { if (aura && aura.at < 0) run(); }, Math.max(0, at - now)));
  const sweepMs = Math.max(1500, Math.min(2500, dropAt - now - 400)); // starts 2.5 s before the drop, done on it (Marcus, 28 Nov)
  const sweepAt = dropAt - 150 - sweepMs;
  // The strength colours paint up over the day's clay muscles (no draining first): each stays clay until the paint
  // reaches it (Marcus, 29 Nov).
  later(sweepAt, () => { auraShow({ show: 'strength', picks: 'none', pick: true }); body3d?.sweep(AURA_DIRS, sweepMs, aura.day || []); auraNameClear(); });
  // Every muscle of the day, smallest first, so the build grows to the big ones (Marcus, 28 Nov).
  const muscles = (aura.day || []).filter((key) => MUSCLES.some(([one]) => one === key)).sort((one, two) => AURA_SMALL_FIRST.indexOf(one) - AURA_SMALL_FIRST.indexOf(two));
  const lastLand = Math.max(now, ...(aura.lands || []));
  const drainAt = sweepAt - 1200;
  const focusAt = lastLand + 400;
  if (!muscles.length) return;
  later(Math.max(now, focusAt - 1200), () => auraPrepare([{ show: 'focus', picks: 'none', pick: true }, { show: 'strength', picks: 'none', pick: true }, { show: 'strength', picks: 'has', pick: true }, { show: 'recovery', picks: 'has', pick: true }]));
  // The day's muscles paint on in clay the way the strength paints on at the drop: one steady sweep from the feet up,
  // never muscle by muscle (Marcus, 30 Nov: the group by group build was choppy; the drop's sweep is the smooth one).
  later(focusAt, () => { auraSweep('focus', Math.min(6000, Math.max(2500, drainAt - focusAt - 950))); if (auraDayTitle()) auraName(auraDayTitle(), drainAt - focusAt); });
};
// The orange glow round everyone at the drop: it lives in the page (aura.glow), and switching it fades it in or out.
const auraGlow = (on) => {
  if (!aura || aura.glow === on) return;
  aura.glow = on;
  requestAnimationFrame(() => document.querySelector('.auraGlow')?.classList.toggle('on', on));
};
// The drop's particle field (Marcus, 29 Nov): fine orange specks across the whole squad, rising and swirling a little,
// each twinkling, behind the figures; it fades in on the drop and out after a few seconds. A canvas of its own in the
// squad, put back if the page redraws, so a redraw never cuts it.
const auraFieldReady = () => {
  if (aura?.field) return aura.field;
  const canvas = document.createElement('canvas'); canvas.className = 'auraField'; canvas.setAttribute('aria-hidden', 'true');
  const squad = document.querySelector('.tgSquad'), dpr = Math.min(2, devicePixelRatio || 1);
  if (squad) { squad.insertBefore(canvas, squad.firstChild); canvas.width = Math.round(canvas.offsetWidth) * dpr; canvas.height = Math.round(canvas.offsetHeight) * dpr; canvas.getContext('2d').clearRect(0, 0, 1, 1); }
  if (aura) aura.field = canvas;
  return canvas;
};
const auraField = (ms = 6500) => {
  // A storm of the same fine dust the bodies form from (Marcus, 29 Nov): ~1800 specks, mostly ink with some orange,
  // pouring up from the bottom with a swirl, fast at first and calming as it fades. Plain rectangles: cheap to draw.
  const dpr = Math.min(2, devicePixelRatio || 1), style = getComputedStyle(document.documentElement);
  const ink = style.getPropertyValue('--text').trim() || '#1F1E1D', clay = style.getPropertyValue('--clay').trim() || '#C96442';
  // The canvas is made ahead (auraFieldReady, while everyone just stands): making a big one at the drop froze it.
  const canvas = aura.field || auraFieldReady(); aura.field = null;
  const g = canvas.getContext('2d'); let w = 0, h = 0, last = 0, frames = 0;
  const dots = Array.from({ length: 5200 }, () => ({ x: Math.random(), y: 0.2 + Math.random() * 1.1, s: 0.35 + Math.random() * 0.55, v: 0.55 + Math.random() * 1.4, p: Math.random() * 6.283, o: Math.random() < 0.14 })); // rain pouring up from below (Marcus, 29 Nov)
  const t0 = performance.now();
  const frame = (now) => {
    const t = now - t0, squad = document.querySelector('.tgSquad');
    if (!aura || !squad || t > ms) { canvas.remove(); return; }
    if (canvas.parentNode !== squad) squad.insertBefore(canvas, squad.firstChild);
    // Its size is read now and then, not every frame (each read made the browser lay the page out again).
    if (!w || frames++ % 30 === 0) { const bw = Math.round(canvas.offsetWidth), bh = Math.round(canvas.offsetHeight); if (bw !== w || bh !== h) { w = bw; h = bh; if (canvas.width !== w * dpr || canvas.height !== h * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; } g.setTransform(dpr, 0, 0, dpr, 0, 0); } }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    const energy = 2.8 * Math.exp(-t / 3200) + 0.5, fade = Math.min(1, t / 350) * Math.min(1, (ms - t) / 1800);
    g.clearRect(0, 0, w, h);
    // Drawn in batches: each speck goes into one of 6 paths by how see-through it is, and each path is filled once
    // (a transparency change per speck, thousands a frame, is what phones are slow at).
    const LEVELS = 6, streak = 2 + energy * 3; // long thin streaks, like rain falling upwards
    for (const colour of [ink, clay]) {
      const clayOnes = colour === clay, paths = Array.from({ length: LEVELS }, () => new Path2D());
      for (const d of dots) {
        if (d.o !== clayOnes) continue;
        const k = clayOnes ? 1.2 : 1;
        d.y -= d.v * energy * k * dt; d.x += (Math.sin(d.y * (clayOnes ? 7 : 9) + d.p + t / (clayOnes ? 450 : 500)) * (clayOnes ? 0.1 : 0.09) + Math.sin(d.y * (clayOnes ? 19 : 23) + d.p * (clayOnes ? 3 : 2) + t / (clayOnes ? 210 : 230)) * (clayOnes ? 0.05 : 0.04)) * energy * dt;
        if (d.y < -0.05) { d.y = 1.05; d.x = Math.random(); }
        const edge = Math.min(1, d.x * 8, (1 - d.x) * 8, d.y * 6, (1 - d.y) * 6);
        if (edge <= 0) continue;
        paths[Math.min(LEVELS - 1, Math.floor(edge * LEVELS))].rect(d.x * w, d.y * h, d.s, d.s * streak);
      }
      g.fillStyle = colour;
      paths.forEach((path, level) => { g.globalAlpha = fade * ((level + 0.5) / LEVELS) * (clayOnes ? 0.75 : 0.45); g.fill(path); });
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};
// The orange beside the headline names only the muscles of the planned day (Marcus, 30 Nov: no "Strength anatomy" or
// "Squad recovery"); it fades out when the squad shows something else.
const auraNameClear = () => { if (!aura) return; aura.name = ''; aura.nameOn = false; aura.nameOutAt = 0; document.querySelector('.auraName')?.classList.remove('on'); };
const AURA_SCENE_MS = AURA_BEAT * 4 * AURA.bars * 1000;
/* The day's muscles beside the headline: as many whole names as the line has room for (Marcus, 25 Dec: it stopped at
   three with half the line empty on the computer). */
const auraDayTitle = (day = aura?.day) => {
  const names = (day || []).map((key) => MUSCLES.find(([one]) => one === key)?.[1]).filter(Boolean);
  const say = (count) => `${names.slice(0, count).join(' · ')}${count < names.length ? ' …' : ''}`;
  const span = document.querySelector('.auraName'), head = span?.closest('.tgHead');
  if (!head) return say(3);
  const style = getComputedStyle(span), pen = document.createElement('canvas').getContext('2d');
  pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const room = head.getBoundingClientRect().right - span.getBoundingClientRect().left - 4;
  let count = names.length;
  while (count > 1 && pen.measureText(say(count)).width > room) count -= 1;
  return say(count);
};
/* Another width or full screen while the names show: fit them again, the same muscles. */
const auraNameFit = () => {
  const span = aura?.name && document.querySelector('.auraName'), text = span && auraDayTitle(aura.nameOf);
  if (text && text !== aura.name) aura.name = span.textContent = text;
};
const AURA_SCENES = [
  // The drop: everyone is built by now (the paint ran up to it), so they all shine at once inside an orange glow and
  // spin in it for two scenes' time (Marcus, 28 Nov), before anything else happens.
  () => { auraNameClear(); auraShow({ show: 'strength', picks: 'has', pick: true }); body3d?.shineAll(2.6, 1800); auraGlow(true); auraField(); aura.timers.push(setTimeout(() => auraGlow(false), 4000)); },
  // After the drop: everyone breaks into dust and streams back in wearing their recovery (Marcus, 29 Nov).
  () => auraNameClear() || body3d?.reform(1100, 250, 1800, () => { auraShow({ show: 'recovery', picks: 'has', pick: true }); }),
  () => { auraNameClear(); auraSweep('strength', AURA_BEAT * 10 * 1000); },
  () => { auraSweep('focus', AURA_BEAT * 8 * 1000); if (auraDayTitle()) auraName(auraDayTitle(), AURA_SCENE_MS); }
];
const auraTick = () => {
  if (!aura) return;
  aura.raf = requestAnimationFrame(auraTick);
  const playing = aura.synth || (!aura.audio.paused && aura.audio.readyState > 2);
  if (!playing) return;
  const time = aura.synth ? aura.synth.time() : aura.audio.currentTime;
  const drop = aura.synth ? aura.synth.drop : AURA.drop;
  const at = time < drop ? -1 : Math.floor((time - drop) / (AURA_BEAT * 4 * AURA.bars));
  if (at === aura.at) return;
  aura.at = at;
  for (const timer of aura.timers) clearTimeout(timer);
  aura.timers = [];
  if (at < 0) { // before the drop (and when the song comes round again)
    // Everyone is landing (from the tap); the squad turns a little on every second bar while you wait.
    if (!aura.landed) auraLand();
    auraGlow(false);
    auraShow({ show: 'strength', picks: 'none', pick: true });
    auraBeforeDrop(performance.now(), performance.now() + (drop - time) * 1000);
    const bar = AURA_BEAT * 4;
  } else if (aura.at === 0) body3d?.appearIn(null);
  // After the drop: the glow and the spin hold for a second scene, then a new look only every other scene, so each one
  // still feels special (Marcus, 28 Nov: recovery first, don't overuse them).
  if (at === 0) AURA_SCENES[0]();
  else if (at % 2 === 0) { auraGlow(false); AURA_SCENES[1 + ((at - 2) / 2) % (AURA_SCENES.length - 1)](); }
};
// Exodia mode (Marcus, 29 Nov): Aura with your hands on the figures, through the camera. Google's open hand tracker
// (MediaPipe Hand Landmarker) is fetched only when Exodia is picked, so the app itself loads no slower. Each camera
// frame is read the moment it arrives (requestVideoFrameCallback) and moves the figures that same frame:
// one hand, left and right, turns everyone; two hands apart or together zoom. Stops with Aura.
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const HAND_MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
// The tracker in its own worker (public/hands-worker.js): resolves with the worker once it's ready, or null if this
// browser can't (then hand mode reads the camera on the page's thread, as before).
const handsWorker = () => new Promise((done) => {
  let worker;
  try { worker = new Worker('/hands-worker.js'); } catch { done(null); return; }
  const fail = () => { clearTimeout(timer); worker.terminate(); done(null); };
  const timer = setTimeout(fail, 25000);
  worker.onerror = fail;
  worker.onmessage = (event) => {
    if (event.data?.type === 'ready') { clearTimeout(timer); worker.onerror = null; worker.onmessage = null; done(worker); }
    else if (event.data?.type === 'failed') fail();
  };
  worker.postMessage({ type: 'start', mp: MP, model: HAND_MODEL });
});
// The hand in the figures' bottom-right corner (Trends and Train together): your hands steer the figures, with or
// without Aura (Marcus, 29 Nov).
const HAND_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M11 10V4.5a1.5 1.5 0 0 1 3 0V11"/><path d="M14 10.5V6a1.5 1.5 0 0 1 3 0v7.5a6.5 6.5 0 0 1-6.5 6.5h-.6a6 6 0 0 1-4.6-2.2L3.6 15a1.5 1.5 0 0 1 2.3-1.9L8 15"/></svg>';
let hands = null;
let motionAllowed = false;
const HANDS_IDLE_MS = 5 * 60 * 1000;
const handsStop = () => {
  if (!hands) return;
  hands.on = false;
  if (hands.away) steered()?.gather(); /* never left gone when hand mode stops */
  hands.stream?.getTracks().forEach((track) => track.stop());
  hands.landmarker?.close?.();
  hands.worker?.terminate();
  hands = null;
  handsPanel(false);
  steered()?.letGo();
  steered()?.zoomBack(); // back to the normal size when your hands let go of Exodia (Marcus, 29 Nov)
};
// Pinch to grab (Marcus, 29 Nov: going from one hand to two zoomed and turned by itself). Open hands do nothing, so
// they can move freely. One hand pinched (thumb tip to index tip) turns everyone when moved sideways, as far round as
// you like, and zooms when moved up or down; both hands pinched zoom too, apart for bigger. Every move is measured from the last frame, so starting, stopping or adding a
// hand never jumps.
const pinchOf = (points, was) => {
  const size = Math.hypot(points[0].x - points[9].x, points[0].y - points[9].y) || 0.1;
  const gap = Math.hypot(points[4].x - points[8].x, points[4].y - points[8].y) / size;
  if (!was && fingerReach(points, 8, 5) < 0.95) return false; /* a fist (index tucked right into the palm) never starts a pinch; a pinch already held is never dropped by this (a real pinch curls the index to about 1.1-1.4) */
  return was ? gap < 0.55 : gap < 0.35; // a little give, so a pinch doesn't flicker on and off
};
// How far a fingertip reaches from the wrist, against its knuckle: about 1.8 straight out, about 1 folded into the palm.
const fingerReach = (points, tip, knuckle) => Math.hypot(points[tip].x - points[0].x, points[tip].y - points[0].y) / (Math.hypot(points[knuckle].x - points[0].x, points[knuckle].y - points[0].y) || 0.01);
// The hand's pose (Marcus, 2 Dec: more hand controls, reliable): open, fist, point (index only), peace (index and
// middle). Each needs clear margins (out past 1.5, folded under 1.2), so a pose in between is nothing.
const handsPose = (points) => {
  const reach = [[8, 5], [12, 9], [16, 13], [20, 17]].map(([tip, knuckle]) => fingerReach(points, tip, knuckle));
  const out = reach.map((r) => r > 1.5), folded = reach.map((r) => r < 1.2);
  if (out.filter(Boolean).length >= 3) return 'open';
  if (folded.every(Boolean)) return 'fist';
  if (out[0] && out[1] && folded[2] && folded[3]) return 'peace';
  if (out[0] && folded[1] && folded[2] && folded[3]) return 'point';
  return '';
};
// Made-up hands for tools/hand-check.cjs: each pose must read as itself and as nothing else.
const handsFake = (fingers, pinch = false, shift = 0, lift = 0) => {
  const points = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.8, z: 0 }));
  [[1, 0.44], [5, 0.47], [9, 0.5], [13, 0.53], [17, 0.56]].forEach(([base, x], finger) => {
    const knuckle = { x, y: finger ? 0.62 : 0.7 }, state = finger ? fingers[finger - 1] : 'side';
    for (let joint = 0; joint < 4; joint++) {
      const t = (joint + 1) / 4;
      points[base + joint] = joint === 0 ? { ...knuckle, z: 0 } : state === 'out' ? { x, y: knuckle.y - 0.06 * joint, z: 0 } : state === 'half' ? { x: x - 0.01 * joint, y: knuckle.y - 0.035 * joint, z: 0 } : state === 'side' ? { x: x - 0.03 * joint, y: knuckle.y - 0.02 * joint, z: 0 } : { x, y: knuckle.y + 0.012 * joint * (t > 0.5 ? 1 : 0.4), z: 0 };
    }
  });
  if (pinch) points[4] = { ...points[8] };
  for (const point of points) { point.x += shift; point.y += lift; }
  return points;
};
const handsPoseSelfTest = () => {
  const make = handsFake;
  const cases = [['open', make(['out', 'out', 'out', 'out']), 'open', false], ['fist', make(['down', 'down', 'down', 'down']), 'fist', false], ['point', make(['out', 'down', 'down', 'down']), 'point', false], ['peace', make(['out', 'out', 'down', 'down']), 'peace', false], ['pinch', make(['half', 'out', 'out', 'out'], true), 'pinch', true], ['pinch, fingers folded', make(['half', 'down', 'down', 'down'], true), 'pinch', true]];
  const read = (points) => (pinchOf(points, false) ? 'pinch' : handsPose(points)) || 'nothing';
  const failed = cases.filter(([, points, pose]) => read(points) !== pose).map(([name, points]) => `${name} read as ${read(points)}`);
  return { total: cases.length, passed: cases.length - failed.length, failed };
};
// What a raised finger goes through: the muscles, with the brain first where it is on; inside the brain its parts and
// notes (brainSteps in 27-rooms.js).
const brainFirst = () => brainOn() && (Boolean(view.brain) || ['trends', 'home'].includes(view.route)); /* your own anatomy, not Train together or a friend's */
const inBrainNow = () => Boolean(view.brain && !view.brain.body);
const handsList = () => (inBrainNow() ? (stepList ||= brainSteps()) : brainFirst() ? [['brain'], ...MUSCLES] : MUSCLES);
const handsAt = () => (inBrainNow() ? brainStepAt() : view.musclePick ? Math.max(0, handsList().findIndex(([key]) => key === view.musclePick)) : 0);
// The muscle passing while you scroll by hand: lit on the figure and in the list, nothing else redrawn (cheap enough for
// every camera frame); its info opens only once it settles.
const handsScrollShow = (index) => {
  const list = handsList(), one = list[((index % list.length) + list.length) % list.length];
  if (inBrainNow()) { brainStep(one); return; }
  const [key] = one;
  view.musclePick = key; musclePeekOn = '';
  body3d?.setSelected(key); if (document.querySelector('[data-beside]')) bodyBeside?.setSelected(key);
  for (const box of document.querySelectorAll('.muscles')) box.classList.add('picking');
  for (const item of document.querySelectorAll('[data-action="pick-muscle"], .brainEntry')) item.classList.toggle('picked', item.dataset.muscle === key);
  fleshShown();
};
const HAND_STEP_MS = 850, HAND_FIRST_MS = 1500; /* the brain, first in line, waits a little longer: time to stop there */
/* Strength and Recovery, the other side: on Trends (data-mode) and Train together (data-show) alike */
/* Train together has its own row (Recovery / Workout / Strength / Aura, 3 Dec: "switching to Strength does not work"):
   there it goes Strength from anything else, and back to Recovery from Strength. */
/* Pinch and pull (Marcus, 4 Dec: "is it up or down to switch back? make them clear"): down is always Recovery, up is
   always Strength, so each way has one meaning; pulling the way that's already on does nothing. */
const handsFlip = (dir) => {
  const mode = dir === 'down' ? 'recovery' : dir === 'up' ? 'strength' : '';
  const visible = (list) => [...list].find((one) => one.offsetParent);
  const row = visible(document.querySelectorAll('.tgRadios'));
  if (row) { const now = row.querySelector('[aria-checked="true"]')?.dataset.show; const want = mode || (now === 'strength' ? 'recovery' : 'strength'); if (now !== want) row.querySelector(`[data-show="${want}"]`)?.click(); return; }
  const button = mode ? visible(document.querySelectorAll(`.anatomySwitch [data-mode="${mode}"]`)) : visible(document.querySelectorAll('.anatomySwitch [aria-pressed="false"]'));
  if (button && button.getAttribute('aria-pressed') !== 'true') button.click();
};
const handsGestures = (poses, lists, time) => {
  const g = (hands.g ||= { pose: '', since: 0, fired: false });
  const two = poses.length === 2;
  const pose = two && poses.every((one) => one === 'open') ? 'open2' : poses.filter((one) => one === 'point').length === 1 && !poses.includes('peace') ? 'point' : poses.filter((one) => one === 'peace').length === 1 ? 'peace' : ''; /* peace counts with your other hand in view too */
  if (pose !== g.pose) Object.assign(g, { pose, since: time, fired: false });
  const held = time - g.since, scroll = hands.scroll;
  if (pose === 'point') {
    const tip = lists[poses.indexOf('point')][8];
    if (!scroll && held > 300) { hands.scroll = { index: handsAt(), at: time, auto: true, y: tip.y, first: !inBrainNow() && brainFirst() }; handsScrollShow(hands.scroll.index); }
    else if (scroll) { const dy = tip.y - scroll.y; if (Math.abs(dy) > 0.07) { scroll.index += dy > 0 ? 1 : -1; scroll.y = tip.y; scroll.at = time; scroll.auto = false; handsScrollShow(scroll.index); } }
  }
  /* on by itself until you catch it; stepping with the finger takes over and it waits for you */
  if (hands.scroll?.auto && time - hands.scroll.at > (hands.scroll.first && handsList()[hands.scroll.index % handsList().length]?.[0] === 'brain' ? HAND_FIRST_MS : HAND_STEP_MS)) { hands.scroll.index++; hands.scroll.at = time; handsScrollShow(hands.scroll.index); }
  if (hands.scroll && pose === 'open2' && held > 80) { /* caught: picked, no zoom (Marcus, 2 Dec: no auto zooming in) */
    const caught = hands.scroll; hands.scroll = null;
    if (caught.auto && time - caught.at < 220) caught.index--; /* it moved on just as you opened your hands: the one you saw */
    const list = handsList(), one = list[((caught.index % list.length) + list.length) % list.length];
    if (inBrainNow()) brainStop(one);
    else if (one[0] === 'brain') { if (view.brain) brainBack(); else { view.musclePick = null; brainOpen(); } }
    else { view.musclePick = null; pickMuscle(one[0]); }
  }
  if (pose === 'peace' && held > 450 && !g.fired) { g.fired = true; hands.scroll = null; handsFlip(); }
};
// An open hand: at least three fingertips well out past their knuckles (a fist or a pinch isn't).
const openHand = (points) => [[8, 5], [12, 9], [16, 13], [20, 17]].filter(([tip, knuckle]) => Math.hypot(points[tip].x - points[0].x, points[tip].y - points[0].y) > 1.5 * Math.hypot(points[knuckle].x - points[0].x, points[knuckle].y - points[0].y)).length >= 3;
// Palms together (Marcus, 29 Nov): everyone turns to dust the instant both open hands meet, and comes back the moment
// you do anything else. The tracker often loses one or both hands while they touch, so a pair that was closing in and
// then drops to one hand or none counts as together. While gone they come back as soon as: two hands are seen apart,
// one hand shows up away from where you clapped, a hand pinches, or no hand is seen for 4 s.
const handsClap = (lists, time) => {
  const size = (points) => Math.hypot(points[0].x - points[9].x, points[0].y - points[9].y) || 0.1;
  const two = lists.length === 2 ? lists : null;
  const gap = two ? Math.hypot(two[0][9].x - two[1][9].x, two[0][9].y - two[1][9].y) / ((size(two[0]) + size(two[1])) / 2) : Infinity;
  const open = Boolean(two && two.every(openHand));
  if (two) hands.pair = { gap, open, at: time, x: (two[0][9].x + two[1][9].x) / 2, y: (two[0][9].y + two[1][9].y) / 2 };
  const closing = hands.pair && hands.pair.open && hands.pair.gap < 1.6 && time - hands.pair.at < 250;
  const together = (open && gap < 1.1) || (lists.length < 2 && closing);
  if (together) { hands.clapSeen = time; if (!hands.away) { hands.away = true; steered()?.scatter(); } return true; }
  if (!hands.away) return false;
  let back = Object.values(hands.pinched || {}).some(Boolean);
  if (two) back ||= gap > 1.6;
  else if (lists.length === 1) back ||= !hands.pair || Math.hypot(lists[0][9].x - hands.pair.x, lists[0][9].y - hands.pair.y) / size(lists[0]) > 1.2;
  else back ||= time - (hands.clapSeen || 0) > 4000;
  if (back) { hands.away = false; steered()?.gather(); }
  return hands.away;
};
// What Exodia mode shows while it runs (no words): a small round view of the points it sees on your hands, orange
// while a hand pinches, and for the first seconds pictures of the moves.
// The moves as pictures (Marcus, 2 Dec: "they look bad, you don't see a pinch"): a hand facing you with thumb and index
// meeting in a ring, the touch in clay, as Apple shows its pinch; open hands; the peace sign. Same line weight, a soft fill.
const HAND_ARROW = (d) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.7"/>`;
const HAND_GUIDE_KEY = 'exodia.handGuide4'; /* shown by itself the first 3 times; again from 22 Dec, when the brain got its hands back */
// The moves, the Apple Vision Pro way (2 Dec): pinch and drag for everything, let go to throw, pinch to catch.
/* The pinch is the pinching-hand emoji made white (Marcus, 2 Dec: "use the pinching emoji, make it white, same size"):
   everyone knows it, at any size. Line icons stood here in v1121 (Marcus, 30 Dec: "Keep the old hand emojis, they were better"): the one place with emojis. Arrows are drawn over it; the other moves keep their line drawings. */
const HAND_EMOJI = (spot, emoji = '\u{1F90F}') => `<span class="handEmoji ${spot}" aria-hidden="true">${emoji}</span>`;
const HAND_HOW = (swap = true, flip = true) => [
  [HAND_EMOJI('mid'), HAND_ARROW('M6 38h52M6 38l3.5-3M6 38l3.5 3M58 38l-3.5-3M58 38l-3.5 3'), 'Turn', 'Pinch and move sideways. Let go to spin, pinch to stop.'],
  [`${HAND_EMOJI('pairL')}${HAND_EMOJI('pairR')}`, HAND_ARROW('M24 38h-7M17 38l3-2.5M17 38l3 2.5M40 38h7M47 38l-3-2.5M47 38l-3 2.5'), 'Zoom', 'Pinch with both hands and pull apart.'],
  [HAND_EMOJI('left'), '<text x="50" y="25" font-size="12" font-weight="700" fill="currentColor" text-anchor="middle">2×</text>', ...(inBrainNow() ? ['Muscles', 'Pinch twice, quickly: out of the mind, to the whole body.'] : ['Reset', 'Pinch twice, quickly.'])],
  [`${HAND_EMOJI('left', '\u261D\uFE0F')}`, HAND_ARROW('M52 4v32M52 36l-3-3.5M52 36l3-3.5'), 'Scroll', inBrainNow() ? 'Hold one finger up: the parts go by, and in a part its notes. Open both hands to stop on one.' : `Hold one finger up: ${brainFirst() ? 'the brain, then ' : ''}the muscles go by one by one. Open both hands to stop on one${brainFirst() ? '. On the brain you go in.' : '.'}`],
  ...(flip ? [[HAND_EMOJI('left'), HAND_ARROW('M52 4v32M52 36l-3-3.5M52 36l3-3.5'), 'Switch', 'Pinch and pull down: Recovery. Pull up: Strength. A peace sign works too.']] : []),
  ...(swap ? [[HAND_EMOJI('left', '\u270B'), HAND_ARROW('M42 20h16M58 20l-3.5-3M58 20l-3.5 3'), 'Swap', 'Flick an open hand sideways: someone else in the middle.']] : []),
  [HAND_EMOJI('mid', '\u{1F64F}'), '', 'Vanish', 'Hold your palms together.'],
].map(([emoji, art, name, how]) => `<p><i class="handArt">${emoji}<svg viewBox="0 0 64 40" aria-hidden="true">${art}</svg></i><span><b>${name}</b> ${how}</span></p>`).join('');
// The guide (Marcus, 2 Dec): Apple glass, always opening to the left of the hand button, bottoms level (above it on
// a phone, where the left has no room); it stays until × or the (i), and follows the button if the page scrolls.
const handGuidePlace = () => {
  const guide = document.querySelector('.handGuide');
  if (!guide) return;
  const button = [...document.querySelectorAll('[data-action="hands-toggle"]')].find((one) => one.offsetParent);
  if (button) {
    const at = button.getBoundingClientRect(), w = guide.offsetWidth, h = guide.offsetHeight;
    const edge = button.parentElement.querySelector('[data-action="hand-guide"]')?.getBoundingClientRect().left ?? at.left; /* left of the (i) too, so it stays tappable */
    const left = edge - 10 - w >= 8;
    const x = left ? edge - 10 - w : Math.max(8, Math.min(at.right - w, innerWidth - w - 8));
    const y = left ? Math.max(8, Math.min(at.bottom - h, innerHeight - h - 8)) : Math.max(8, at.top - 10 - h);
    guide.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  requestAnimationFrame(handGuidePlace);
};
const handGuide = () => {
  if (document.querySelector('.handGuide')) return;
  document.body.insertAdjacentHTML('beforeend', `<div class="handGuide" role="note">${HAND_HOW(view.route === 'together', !view.brain)}
    <button class="bannerClose" data-action="hand-guide-close" aria-label="Close">×</button></div>`);
  handGuidePlace();
  requestAnimationFrame(() => document.querySelector('.handGuide')?.classList.add('on'));
};
// The hand dots and their (i) right beside them (Marcus, 29 Nov): made again whenever a redraw took them away.
const handViewHtml = () => `<canvas class="handView${hands?.live ? ' live' : ''}" width="320" height="240" aria-hidden="true"></canvas>`; /* its (i) sits in the figure's buttons now, so it never moves */
const handsPanel = (on) => {
  document.querySelector('.handView')?.remove(); document.querySelector('.handInfo')?.remove(); document.querySelector('.handGuide')?.remove();
  if (!on) return;
  document.body.insertAdjacentHTML('beforeend', handViewHtml());
  let shown = 0; try { shown = Number(localStorage.getItem(HAND_GUIDE_KEY)) || 0; } catch {}
  if (shown >= 3) return;
  try { localStorage.setItem(HAND_GUIDE_KEY, String(shown + 1)); } catch {}
  handGuide();
};
// It lives in the bottom-left corner of the figures' own area (the Aura squad, full screen or the Trends figure), out
// of everyone's way (Marcus, 29 Nov), and follows that area when the page draws again.
/* The figure your hands, the tilt and the 3D view move: beside Home it is the whole body on the right, not the head on the card.
   Another one than a moment ago (opened full screen, another page): the one before is let go. */
let steeredLast = null;
const steered = () => {
  const now = bodyBeside && !view.body3dOpen && !view.brain && document.querySelector('[data-beside] canvas') ? bodyBeside : body3d;
  if (steeredLast && now !== steeredLast) { steeredLast.lookOff(); steeredLast.tiltBack(); }
  steeredLast = now;
  return now;
};
const handsHome = () => document.querySelector('.body3dOver.on') || document.querySelector('.tgRadios') || document.querySelector('[data-beside]') || document.querySelector('.body3dSlot.one'); /* Train together: bottom left, on the Recovery / Workout / Aura line (Marcus, 29 Nov) */ // Train together: the free right end of the headline row; Trends: beside the figure
// Each hand as dots only, no lines (Marcus, 29 Nov): right hand Exodia clay, left hand Exodia blue. A pinching hand's
// dots grow a little, so you still see the grab. MediaPipe names hands as if the picture were mirrored; ours isn't,
// so its "Left" is your right hand.
const handsDraw = (lists, pinched, sides = []) => {
  if (!document.querySelector('.handView') && hands?.on) document.body.insertAdjacentHTML('beforeend', handViewHtml());
  const view = document.querySelector('.handView'); if (!view) return;
  const home = handsHome(); if (home && view.parentNode !== home) home.appendChild(view);
  const g = view.getContext('2d'), W = view.width, H = view.height; g.clearRect(0, 0, W, H);
  lists.forEach((points, index) => {
    const at = (point) => [(1 - point.x) * W, point.y * H];
    hands.ink ||= { right: themeColour('--exodiaBlue'), left: themeColour('--clay') }; /* read once: a style read on every camera frame costs the page a recalculation */
    g.fillStyle = sides[index] === 'Right' ? hands.ink.right : hands.ink.left;
    g.globalAlpha = 0.9;
    const r = (pinched[index] ? 2.1 : 1.5) * W / (view.clientWidth || W); // the same dot size on screen at any width
    for (const point of points) { const [x, y] = at(point); g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); }
  });
};
// The One Euro filter (Casiez et al., the standard for hand tracking): smooths a lot while the hand is nearly still,
// so the tracker's 1 mm jitter never reaches the figures, and almost not at all while it moves fast, so turning stays
// as quick as your hand (Marcus, 29 Nov: twitchy, but keep it reactive).
const oneEuro = (minCutoff = 0.3, beta = 20, dCutoff = 1) => { // tuned 29 Nov on simulated jitter: still hand 5° wobble (was 14°), fast moves a touch quicker
  let x = null, dx = 0, t0 = 0;
  const alpha = (cutoff, dt) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt));
  return (value, t) => {
    if (x === null) { x = value; t0 = t; return x; }
    const dt = Math.max(1e-3, (t - t0) / 1000); t0 = t;
    dx += alpha(dCutoff, dt) * ((value - x) / dt - dx);
    x += alpha(minCutoff + beta * Math.abs(dx), dt) * (value - x);
    return x;
  };
};
// One hand let go: a turn thrown keeps spinning, a short still pinch is a tap, two taps in half a second put
// everything back (Apple's double tap).
const handsRelease = (time) => {
  const path = hands.path || [], first = path[0], last = path.at(-1), ms = first && last ? Math.max(16, last.t - first.t) : 0;
  const vx = ms ? (last.x - first.x) / ms : 0;
  /* a flick quicker than the smoothing: let go before the move counted as a drag still spins the way it went */
  if (!hands.axis && first && Math.hypot(last.x - first.x, last.y - first.y) > 0.04) hands.axis = Math.abs(last.x - first.x) >= Math.abs(last.y - first.y) ? 'turn' : 'still';
  if (hands.axis === 'turn') { const spin = vx * Math.PI * 6 * 16.7; if (Math.abs(spin) > 0.012) steered()?.throwSpin(spin); }
  else if (!hands.axis && time - (hands.grab?.at || 0) < 400) {
    if (time - (hands.tapAt || 0) < 550) { hands.tapAt = 0; handsReset(); }
    else hands.tapAt = time;
  }
};
const handsReset = () => { hands.scroll = null; if (inBrainNow()) { brainBody(); steered()?.reset(); return; } /* in the brain: the muscles again */ pickMuscle(null); steered()?.reset(); if (tilt?.base && tilt.raw) Object.assign(tilt.base, { g: tilt.raw.g, b: tilt.raw.b }); };
const handsApply = (result) => {
  const lists = result?.landmarks || [], sides = (result?.handedness || result?.handednesses || []).map((h) => h?.[0]?.categoryName || '');
  const time = performance.now(); hands.filters ||= {};
  // Nobody using it for 5 minutes (Marcus, 29 Nov): no hand seen, or hands held still, and the camera turns off and hand
  // mode ends by itself. A hand that moves a little (3% of the camera's view) counts as someone using it.
  const wrist = lists[0]?.[0];
  if (wrist && (!hands.anchor || Math.hypot(wrist.x - hands.anchor.x, wrist.y - hands.anchor.y) > 0.03)) { hands.anchor = { x: wrist.x, y: wrist.y }; hands.activeAt = time; }
  if (time - (hands.activeAt || time) > HANDS_IDLE_MS) { handsStop(); render(); return; }
  const now = lists.map((points, index) => { const side = sides[index] || String(index), was = hands.pinched?.[side];
    const f = (hands.filters[side] ||= { x: oneEuro(), y: oneEuro() });
    const palm = [0, 5, 9, 13, 17], rawX = 1 - palm.reduce((sum, i) => sum + points[i].x, 0) / 5, rawY = palm.reduce((sum, i) => sum + points[i].y, 0) / 5; /* the palm, not the fingertips: opening the fingers to let go no longer moves the figure or the scroll a step back */
    return { side, pinch: pinchOf(points, was), x: f.x(rawX, time), y: f.y(rawY, time), rawX, rawY }; });
  hands.pinched = Object.fromEntries(now.map((hand) => [hand.side, hand.pinch]));
  handsDraw(lists, now.map((hand) => hand.pinch), sides);
  if (handsClap(lists, time)) { hands.key = ''; hands.last = []; hands.trail = {}; return; } /* gone as dust: nothing turns or zooms until they're back */
  handsGestures(lists.map((points, index) => (now[index].pinch ? 'pinch' : handsPose(points))), lists, time); /* a pinch is a grab, never a pose */
  const grabs = now.filter((hand) => hand.pinch);
  const key = grabs.map((hand) => hand.side).sort().join('+');
  if (hands.key && !key) hands.grabEnd = time;
  // A flick (Marcus, 29 Nov): an open hand swept fast sideways, at least a fifth of the camera's view within a fifth of
  // a second, moves everyone one place round in Train together. Open hands never turn or zoom, a slow open hand does
  // nothing, and it waits after a pinch is let go and after each flick, so it can't fire by accident.
  if (!grabs.length && now.length && view.route === 'together' && (view.squadHandles?.length || 0) > 1 && !aura) {
    hands.trail ||= {};
    for (const hand of now) {
      const trail = (hands.trail[hand.side] ||= []);
      trail.push({ x: hand.x, t: time });
      while (trail.length > 1 && time - trail[0].t > 260) trail.shift();
      const dx = hand.x - trail[0].x;
      if (Math.abs(dx) > 0.15 && /* 2 Dec: "switching person doesn't work": a sixth of the view in a quarter second, was a fifth in a fifth */ time - (hands.flickAt || 0) > 1400 && time - (hands.grabEnd || 0) > 500) { hands.flickAt = time; hands.trail = {}; handsShuffle(dx > 0 ? 1 : -1); break; }
    }
  } else hands.trail = {};
  /* A pinch the tracker loses for a frame or two (a fast move blurs the fingers) is still the same pinch: without
     this every dropout let go, caught and waited for a new start, so a quick turn went 15 degrees, stopped, 15 more. */
  if (key === hands.key && key) hands.drops = 0;
  else if (hands.key && key.length < hands.key.length && (hands.drops = (hands.drops || 0) + 1) <= 2) return; /* up to two camera frames */
  if (key !== hands.key) {
    if (hands.key.split('+').length === 1 && hands.key && !key) handsRelease(time); /* one hand let go: throw, glide, tap */
    if (key && !hands.key) { /* a new pinch catches whatever still moves */
      steered()?.catchSpin();
      hands.grab = { at: time };
    }
    hands.key = key; hands.last = grabs; hands.axis = ''; hands.flipped = false; hands.travel = { x: 0, y: 0 }; hands.path = [];
    return; // a new grab starts from here: nothing moves this frame
  }
  if (grabs.length === 1) {
    // One hand, the Apple Vision Pro way (Marcus, 2 Dec): pinch and drag sideways turns everyone; let go mid-move and
    // it keeps spinning. Up or down does nothing (2 Dec, late: it scrolled the muscles by accident when you meant to
    // zoom; scrolling is the pointed finger again). Each grab decides after the first 2.5 % of the camera's view.
    const dx = grabs[0].x - hands.last[0].x, dy = grabs[0].y - hands.last[0].y;
    hands.travel.x += dx; hands.travel.y += dy;
    hands.path.push({ x: grabs[0].rawX, y: grabs[0].rawY, t: time }); /* the throw's speed from the camera's own points: the smoothing lags a fast flick */ while (hands.path.length > 3 && time - hands.path[0].t > 160) hands.path.shift(); /* the last ~5 camera frames: the speed at the moment you let go */
    if (!hands.axis && Math.hypot(hands.travel.x, hands.travel.y) > 0.025) hands.axis = Math.abs(hands.travel.x) >= Math.abs(hands.travel.y) ? 'turn' : 'still';
    if (hands.axis === 'turn') steered()?.steer((steered()?.angleNow() ?? 0) + dx * Math.PI * 6); /* a third of the camera's width is a full turn */
    /* Switch (Marcus, 2 Dec, late: the peace sign stopped working): pinch and pull down or up, an eighth of the view,
       flips Strength and Recovery once per pinch, like pulling a cord. The pinch is the move the tracker reads best. */
    else if (hands.axis === 'still' && !hands.flipped && Math.abs(hands.travel.y) > 0.12) { hands.flipped = true; handsFlip(hands.travel.y > 0 ? 'down' : 'up'); }
  } else if (grabs.length === 2) {
    const gap = (pair) => Math.hypot(pair[0].x - pair[1].x, pair[0].y - pair[1].y);
    const ratio = gap(grabs) / Math.max(0.02, gap(hands.last));
    if (Math.abs(ratio - 1) > 0.002) steered()?.steer(undefined, (steered()?.zoomNow() ?? 1) * ratio); // below 0.2 % is the tracker's own shimmer
  }
  hands.last = grabs;
  clearTimeout(hands.gone);
  hands.gone = grabs.length ? 0 : setTimeout(() => steered()?.letGo(), 2500); // let go for a while: back to the slow turn
};
// Everyone moves one place round: they break into dust, the order turns, they stream back in their new places.
const handsShuffle = (dir) => {
  if (!view.together || !body3d) return;
  view.together.shift = (view.together.shift || 0) + dir; view.together.swapAt = Date.now(); render(); /* everyone slides to their new place (body3d setPeople), no dust (Marcus, 2 Dec) */
};
const handsStart = async () => {
  if (hands) return;
  hands = { on: true, key: '', last: [], pinched: {}, activeAt: performance.now() };
  const mine = hands;
  // The tracker loads while the camera question is still open (it was one after the other: slow on the phone).
  /* The tracker runs in its own worker (2 Dec: reading each frame on the page's thread stopped the figure every frame);
     only where a worker can't start does it run here as before. */
  const loading = handsWorker().then((worker) => worker ? { worker } : import(`${MP}/vision_bundle.mjs`).then(async (vision) => ({ landmarker: await vision.HandLandmarker.createFromOptions(await vision.FilesetResolver.forVisionTasks(`${MP}/wasm`), { baseOptions: { modelAssetPath: HAND_MODEL, delegate: 'GPU' }, runningMode: 'VIDEO', numHands: 2 }) })));
  loading.catch(() => {});
  handsPanel(true);
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60 } }, audio: false });
    if (hands !== mine) { stream.getTracks().forEach((track) => track.stop()); return; }
    const video = document.createElement('video');
    Object.assign(video, { muted: true, playsInline: true, srcObject: stream });
    video.setAttribute('playsinline', '');
    await video.play();
    const { worker, landmarker } = await loading;
    document.querySelector('.handView')?.classList.add('live'); mine.live = true; steered()?.prepareDust?.(); /* the dust is ready before your palms ever meet */
    if (hands !== mine) { landmarker?.close(); worker?.terminate(); stream.getTracks().forEach((track) => track.stop()); return; }
    Object.assign(hands, { stream, video, landmarker, worker });
    const next = () => (video.requestVideoFrameCallback ? video.requestVideoFrameCallback(read) : requestAnimationFrame(read));
    /* One frame at a time to the worker: while it reads one, newer camera frames are skipped, never queued (no lag build-up). */
    let busy = false;
    if (worker) worker.onmessage = (event) => { if (event.data?.type !== 'hands') return; busy = false; mine.trackMs = event.data.ms; if (hands === mine && mine.on) handsApply(event.data); };
    const read = () => {
      if (hands !== mine || !mine.on) return;
      if (!worker) handsApply(landmarker.detectForVideo(video, performance.now()));
      else if (!busy) { busy = true; createImageBitmap(video).then((bitmap) => { if (hands !== mine || !mine.on) { bitmap.close(); return; } worker.postMessage({ type: 'frame', bitmap, time: performance.now() }, [bitmap]); }).catch(() => { busy = false; }); }
      next();
    };
    next();
  } catch (error) {
    if (hands === mine) { handsStop(); view.status = 'Hand steering needs the camera.'; render(); }
  }
};
// 3D view (Marcus, 19 Dec, from a video of a screen made 3D by tracking the face): the camera finds your face (Google's
// BlazeFace, in the same worker as the hands) and the figure is drawn as if the screen were a window: move your head to
// the side and you see round the side, rise and you look down on it, lean in and it comes closer. The page's cards float
// at their own depth with it. Where you sit when it starts is straight on. Hands and the 3D view share the camera, so
// one at a time.
const FACE_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';
const LOOK_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5"/><path d="M12 12v9"/></svg>';
let lookMode = null;
const lookPage = { x: 0, y: 0, tx: 0, ty: 0, raf: 0 };
/* The page follows the head on screen frames, not camera frames, so the cards glide at 120 Hz. */
const lookPageTick = () => {
  lookPage.raf = 0;
  const k = 0.22;
  lookPage.x += (lookPage.tx - lookPage.x) * k; lookPage.y += (lookPage.ty - lookPage.y) * k;
  const root = document.documentElement.style;
  root.setProperty('--lookX', lookPage.x.toFixed(4)); root.setProperty('--lookY', lookPage.y.toFixed(4));
  if (Math.abs(lookPage.tx - lookPage.x) > 0.0005 || Math.abs(lookPage.ty - lookPage.y) > 0.0005) lookPage.raf = requestAnimationFrame(lookPageTick);
  else if (!lookMode) { document.documentElement.classList.remove('looking'); root.removeProperty('--lookX'); root.removeProperty('--lookY'); }
};
const lookPageTo = (x, y) => { lookPage.tx = x; lookPage.ty = y; if (!lookPage.raf) lookPage.raf = requestAnimationFrame(lookPageTick); };
const lookStop = () => {
  if (!lookMode) return;
  lookMode.on = false;
  lookMode.stream?.getTracks().forEach((track) => track.stop());
  lookMode.detector?.close?.();
  lookMode.worker?.terminate();
  clearInterval(lookMode.watch);
  lookMode = null;
  steered()?.lookOff();
  lookPageTo(0, 0);
};
/* One face position to the figure and the page. Mirrored (the front camera sees you the other way round); the start
   position is the average of the first 8 frames; a lost face eases back to straight on. */
const lookApply = (faces, mine) => {
  const now = performance.now(), one = faces?.[0];
  if (!one || !(one.w > 0.02)) { if (++mine.lost > 8) { steered()?.lookAt(0, 0, 1); lookPageTo(0, 0); } return; }
  mine.lost = 0;
  if (mine.seen.length < 8) { mine.seen.push(one); if (mine.seen.length < 8) return; const n = mine.seen.length; mine.base = { x: mine.seen.reduce((a, f) => a + f.x, 0) / n, y: mine.seen.reduce((a, f) => a + f.y, 0) / n, w: mine.seen.reduce((a, f) => a + f.w, 0) / n }; }
  const x = mine.fx(-(one.x - mine.base.x) * 3.2, now), y = mine.fy(-(one.y - mine.base.y) * 3.2, now), z = mine.fz(mine.base.w / one.w, now);
  steered()?.lookAt(x, y, z);
  lookPageTo(Math.max(-1.4, Math.min(1.4, x)), Math.max(-1.4, Math.min(1.4, y)));
};
const lookStart = async () => {
  if (lookMode) return;
  handsStop();
  const mine = (lookMode = { on: true, seen: [], lost: 0, base: null, fx: oneEuro(0.8, 6), fy: oneEuro(0.8, 6), fz: oneEuro(0.5, 2) });
  document.documentElement.classList.add('looking');
  /* The worker loads while the camera question is open, like the hands. */
  const loading = new Promise((done) => {
    let worker;
    try { worker = new Worker('/hands-worker.js'); } catch { done(null); return; }
    const fail = () => { clearTimeout(timer); worker.terminate(); done(null); };
    const timer = setTimeout(fail, 25000);
    worker.onerror = fail;
    worker.onmessage = (event) => { if (event.data?.type === 'ready') { clearTimeout(timer); worker.onerror = null; worker.onmessage = null; done(worker); } else if (event.data?.type === 'failed') fail(); };
    worker.postMessage({ type: 'start', mp: MP, model: FACE_MODEL, task: 'face' });
  }).then((worker) => worker ? { worker } : import(`${MP}/vision_bundle.mjs`).then(async (vision) => ({ detector: await vision.FaceDetector.createFromOptions(await vision.FilesetResolver.forVisionTasks(`${MP}/wasm`), { baseOptions: { modelAssetPath: FACE_MODEL, delegate: 'GPU' }, runningMode: 'VIDEO' }) })));
  loading.catch(() => {});
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60 } }, audio: false });
    if (lookMode !== mine) { stream.getTracks().forEach((track) => track.stop()); return; }
    const video = document.createElement('video');
    Object.assign(video, { muted: true, playsInline: true, srcObject: stream });
    video.setAttribute('playsinline', '');
    await video.play();
    const { worker, detector } = await loading;
    if (lookMode !== mine) { detector?.close?.(); worker?.terminate(); stream.getTracks().forEach((track) => track.stop()); return; }
    Object.assign(mine, { stream, video, worker, detector });
    /* Off when its button is gone for 3 s (another page): the camera never stays on behind your back. */
    let missing = 0;
    mine.watch = setInterval(() => { if (document.querySelector('[data-action="look-toggle"]')) missing = 0; else if (++missing >= 3) { lookStop(); render(); } }, 1000);
    const next = () => (video.requestVideoFrameCallback ? video.requestVideoFrameCallback(read) : requestAnimationFrame(read));
    let busy = false;
    if (worker) worker.onmessage = (event) => { if (event.data?.type !== 'face') return; busy = false; if (lookMode === mine && mine.on) lookApply(event.data.faces, mine); };
    const toFaces = (found) => (found?.detections || []).map((one) => { const k = one.keypoints || [], box = one.boundingBox || {}; return { x: k.length > 1 ? (k[0].x + k[1].x) / 2 : 0.5, y: k.length > 1 ? (k[0].y + k[1].y) / 2 : 0.5, w: (box.width || 0) / (video.videoWidth || 1) }; });
    const read = () => {
      if (lookMode !== mine || !mine.on) return;
      if (!worker) lookApply(toFaces(detector.detectForVideo(video, performance.now())), mine);
      else if (!busy) { busy = true; createImageBitmap(video).then((bitmap) => { if (lookMode !== mine || !mine.on) { bitmap.close(); return; } worker.postMessage({ type: 'frame', bitmap, time: performance.now() }, [bitmap]); }).catch(() => { busy = false; }); }
      next();
    };
    next();
  } catch {
    if (lookMode === mine) { lookStop(); view.status = 'The 3D view needs the camera.'; render(); }
  }
};
// Tilt (Marcus, 29 Nov): the figures, steered by tilting the phone, on its own or with the hands and Aura. Left and right turns everyone, forward and back
// shows them from above or below, measured from how you hold it when you pick Tilt. The sensor is smoothed with the
// same One Euro filter as the hands: steady when you hold still, quick when you move. Phones with a motion sensor only.
const TILT_OK = typeof window !== 'undefined' && 'DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches;
let tilt = null;
const tiltStop = () => {
  if (!tilt) return;
  window.removeEventListener('deviceorientation', tilt.on);
  tilt = null;
  steered()?.tiltBack();
  steered()?.letGo();
};
const tiltStart = () => {
  if (tilt) return;
  const mine = (tilt = { on: null, base: null, fx: oneEuro(1.0, 0.04), fy: oneEuro(1.0, 0.04) });
  mine.on = (event) => {
    if (tilt !== mine || event.gamma === null) return;
    const now = performance.now();
    mine.raw = { g: event.gamma, b: event.beta };
    if (!mine.base) mine.base = { g: event.gamma, b: event.beta, a: steered()?.angleNow() ?? 0 };
    const side = mine.fx(event.gamma - mine.base.g, now), front = mine.fy(event.beta - mine.base.b, now);
    // Turning: 3x the phone (1:1 could not reach a full circle, 4x spun too fast). Tipping the top of the phone
    // towards you looks down from above, away looks up from below (it was the wrong way).
    steered()?.steer(mine.base.a + (side * 3 * Math.PI) / 180); /* 3x (Marcus, 29 Nov: 1:1 couldn't turn a full circle): 60 degrees of tilt is half a turn */
    steered()?.tilt((-front * Math.PI) / 180);
  };
  const listen = () => window.addEventListener('deviceorientation', mine.on);
  // iPhone asks first, and only from the tap itself.
  // Asked once per visit: a yes is kept, so turning tilt off and on again never asks twice (Marcus, 30 Nov).
  if (motionAllowed) listen();
  else if (typeof DeviceOrientationEvent.requestPermission === 'function') DeviceOrientationEvent.requestPermission().then((answer) => { if (answer === 'granted') motionAllowed = true; if (answer === 'granted' && tilt === mine) listen(); else { tiltStop(); view.status = 'Tilt needs motion access.'; render(); } }).catch(() => { tiltStop(); render(); });
  else listen();
};
// The (i) beside the hand while hand mode is on: shows the guide again. Grey and quiet, the hand's size.
const INFO_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.6" r="0.6" fill="currentColor"/></svg>';
// The phone tilting in the hand, for the button beside the hand.
const TILT_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8.5" y="3" width="7" height="12.5" rx="1.8" transform="rotate(-16 12 9.25)"/><path d="M4.5 16.5a9 9 0 0 0 15 0"/><path d="M19.5 13.6v2.9h-2.9"/></svg>';
// Tilt (phones only) and hand: small switches in the figures' bottom-right corner, on together or apart (Marcus, 29 Nov).
// Inside the brain Tilt's button says whether moving the phone moves the view (insideMotion in 29-inside.js).
const tiltTool = () => { const on = Boolean(inside ? inside.moves : tilt); return `<button class="iconBtn b3dTool tiltTool${on ? ' on' : ''}" data-action="tilt-toggle" aria-pressed="${on}" aria-label="${inside ? (on ? 'Keep the view still when the phone moves' : 'Look around by moving the phone') : on ? 'Stop tilt' : 'Tilt the phone to turn'}"${TILT_OK ? '' : ' hidden'}>${inside && !on ? TILT_ICON.replace('</svg>', '<path d="M4 3.500 20 20.500"/></svg>') : TILT_ICON}</button>`; };
const steerTools = () => `${tiltTool()}<button class="iconBtn b3dTool${lookMode ? ' on' : ''}" data-action="look-toggle" aria-pressed="${Boolean(lookMode)}" aria-label="${lookMode ? 'Stop the 3D view' : '3D view: look around with your head'}">${LOOK_ICON}</button><span class="b3dHandPair">${hands ? `<button class="iconBtn b3dTool b3dInfoBtn" data-action="hand-guide" aria-label="How to steer with your hands">${INFO_ICON}</button>` : ''}<button class="iconBtn b3dTool${hands ? ' on' : ''}" data-action="hands-toggle" aria-pressed="${Boolean(hands)}" aria-label="${hands ? 'Stop hand steering' : 'Steer with your hands'}">${HAND_ICON}</button></span>`;
// The same switches in the corner of an opened (zoomed in) figure, over the sheet that covers the page.
const openTools = () => `<div class="b3dTools openTools">${briefTool()}${guideTool()}${centreTool()}${insideTool()}${cnsTools()}${lockTool()}${growTool()}${steerTools()}</div>`;
// Back to the normal view: normal size and level, after a tap beside the figures or leaving full screen. Hands and
// tilt stay on; with tilt the way you hold the phone now becomes level, and the figures glide back to it.
const viewBack = () => {
  steered()?.zoomBack();
  if (tilt?.base && tilt.raw) Object.assign(tilt.base, { g: tilt.raw.g, b: tilt.raw.b });
  else steered()?.tiltBack();
};
const auraStop = (quiet = false) => {
  if (!aura) return;
  const was = aura;
  aura = null;
  cancelAnimationFrame(was.raf);
  for (const timer of was.timers) clearTimeout(timer);
  was.audio.pause();
  was.audio.removeAttribute('src');
  was.audio.load();
  if (was.synth) was.synth.stop();
  body3d?.appearIn(null);
  body3d?.calm();
  if (was.ac) was.ac.close().catch(() => {});
  if (!quiet) render();
};
// Called from the tap on the switch, so the sound may start.
const auraStart = () => {
  // iPhone: play like a music app, so the silent switch doesn't mute Aura (it muted even the stand-in beat).
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  const Context = window.AudioContext || window.webkitAudioContext;
  const ac = Context ? new Context() : null;
  if (ac?.state === 'suspended') ac.resume().catch(() => {});
  const audio = new Audio();
  audio.loop = true;
  aura = { audio, ac, synth: null, muted: false, scene: { show: 'strength', picks: 'none', pick: true }, timers: [], at: null, raf: 0, day: [] }; // at: null, not -1, so the first tick runs the before-the-drop steps (with -1 the real song skipped them)
  const fallBack = () => { if (aura?.audio !== audio || aura.synth || !ac) return; aura.synth = auraSynth(ac); aura.synth.mute(aura.muted); };
  audio.addEventListener('error', fallBack);
  audio.src = '/api/aura-song';
  audio.play().catch(fallBack);
  render();
  auraFieldReady(); // the storm's canvas is made at the tap, while nothing moves yet
  // Empty for a moment, then the first person lands right away; the others follow (auraLand).
  body3d?.hideAll();
  auraLand();
  auraTick();
};
document.addEventListener('visibilitychange', () => { if (document.hidden) { auraStop(); handsStop(); tiltStop(); lookStop(); } });
const AURA_SOUND = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path class="on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/><path class="off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
// The plan's one row under What to train: where and when, and one clay button on its right, the size of a What to
// train option. Yours: Send invite, then Invite sent; change anything after that and it becomes Notify again (nobody
// is told by itself). Invited: the note as it is, and Going. Who's in is the figures; who's going is a check on them.
// Only a plan the server marks as a draft is one: plans saved on a phone by an older version have no flag and were sent.
const isDraft = (plan) => plan?.sent === false;
// Yours: the server says so (mine); a plan saved by an older version only knows who picked it last.
const isMine = (plan) => plan?.mine ?? plan?.by === 'me';
const listNames = (list) => esc(list.map((member) => (member.me ? 'You' : member.name)).join(', ').replace(/, ([^,]*)$/, ' and $1'));
// Going calls out (Marcus, 19 Dec: "super hard to find"): until you have tapped Going once on this phone, an open
// invite's Going is a soft clay pill that glows a few times, like the app's other first-time things.
const goingFound = () => { try { return localStorage.getItem('exodia.goingFound') === '1'; } catch { return true; } };
const goingPill = (date, going) => `<button class="goingPill${going || goingFound() ? '' : ' fresh'}" data-action="invite-going" data-date="${date}" aria-pressed="${going}">${going ? `${ICONS.check}Going` : 'Going'}</button>`;
const planStatus = (plan) => {
  const others = plan.members.filter((member) => !member.me);
  if (!others.length) return '';
  if (!isDraft(plan) && !isMine(plan)) {
    const me = plan.members.find((member) => member.me);
    return `<div class="tgSendForm tgInvited">${plan.note ? `<p class="tgNoteShown">${esc(plan.note)}</p>` : '<span></span>'}${goingPill(plan.date, me?.going === 'yes')}</div>`;
  }
  const typed = view.together?.inviteNote;
  const noteChanged = isDraft(plan) || plan.edited || (typed !== undefined && typed.replace(/\s+/g, ' ').trim() !== (plan.note || ''));
  const calOnly = !noteChanged && calendarPending(plan);
  const changed = noteChanged || calOnly;
  const label = isDraft(plan) ? 'Send invite' : calOnly ? 'Add to calendar' : changed ? 'Notify again' : 'Invite sent';
  if (inviteWaiting && isDraft(plan)) inviteWokeAt = Date.now();
  inviteWaiting = false;
  const woke = Date.now() - inviteWokeAt < 700;
  return `<form class="tgSendForm"><label class="sr" for="planInviteNote">Where and when</label><input id="planInviteNote" class="tgNoteField" maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="Where and when" value="${esc(typed ?? plan.note ?? '')}"><button class="tgCta${changed ? '' : ' sent'}${woke ? ' woke' : ''}" type="submit"${woke ? ` style="--since:-${Math.min(20000, Date.now() - inviteWokeAt)}ms"` : ''}${changed ? '' : ' disabled'}>${label}</button></form>${calendarFields(plan)}`;
};
// Google Calendar (Marcus, 6 Dec): under your plan's row, the time (empty = all day, the day is the one picked in
// When) and each friend's email, already filled when Exodia knows it (kept on this device per friend). An unknown
// one starts with the friend's first name and the phone offers name@gmail.com style guesses. Send invite also puts
// the workout in their Google Calendar: Exodia's Google account invites them (most Gmail calendars add it by
// themselves) or, before that account is connected, Google Calendar opens prefilled and one tap on Save sends it.
const emailBook = () => { try { return JSON.parse(localStorage.getItem('exodia.emails') || '{}'); } catch { return {}; } };
const calSent = () => { try { return JSON.parse(localStorage.getItem('exodia.calSent') || '{}'); } catch { return {}; } };
const VALID_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const firstName = (name) => String(name || '').trim().split(/\s+/)[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9.]/g, '');
const calendarFields = (plan) => {
  const others = plan.members.filter((member) => !member.me && member.handle);
  if (!others.length) return '';
  const book = emailBook();
  const typed = view.together?.calEmails || {};
  const time = view.together?.calTime ?? '';
  const known = [...new Set(Object.values(book))];
  const fields = others.map((member) => {
    const first = firstName(member.name);
    const last = firstName(String(member.name || '').trim().split(/\s+/).slice(1).join(''));
    const value = typed[member.handle] ?? book[member.handle] ?? first;
    const guesses = [...new Set([...known.filter((email) => first && email.startsWith(first)), ...(first ? [`${first}@gmail.com`, last ? `${first}.${last}@gmail.com` : '', `${first}@hotmail.com`, `${first}@outlook.com`] : [])].filter(Boolean))];
    const done = (calSent()[plan.id] || []).includes(String(value).trim().toLowerCase());
    return `<span class="tgEmailWrap"><label class="sr" for="calEmail-${member.handle}">${esc(member.name)}'s email</label><input id="calEmail-${member.handle}" class="tgNoteField tgEmail" data-handle="${member.handle}" type="text" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" list="calList-${member.handle}" placeholder="${esc(member.name)}'s email" value="${esc(value)}"><span class="tgEmailHint" aria-hidden="true">${done ? 'In calendar' : `${esc(String(member.name || '').split(/\s+/)[0])}'s email`}</span></span><datalist id="calList-${member.handle}">${guesses.map((email) => `<option value="${esc(email)}"></option>`).join('')}</datalist>`;
  }).join('');
  return `<div class="tgCal"><span class="tgTimeWrap${time ? '' : ' blank'}"><label class="sr" for="planTime">Time, empty is all day</label><input id="planTime" class="tgNoteField tgTime" type="time" step="300" value="${esc(time)}"><span class="tgAllDay" aria-hidden="true">All day</span></span>${fields}</div>`;
};
// Valid emails in the fields that this plan hasn't sent to Google Calendar yet (Add to calendar after Invite sent).
const calendarPending = (plan) => {
  const done = new Set(calSent()[plan.id] || []);
  const book = emailBook();
  const typed = view.together?.calEmails || {};
  return plan.members.some((member) => { if (member.me || !member.handle) return false; const email = String(typed[member.handle] ?? book[member.handle] ?? '').trim().toLowerCase(); return VALID_EMAIL.test(email) && !done.has(email); });
};
// On Send invite / Notify again: emails not sent for this plan yet get the calendar invite, once per person.
const calendarSend = (plan, note) => {
  const book = emailBook();
  const sent = calSent();
  const done = new Set(sent[plan.id] || []);
  const emails = [];
  document.querySelectorAll('.tgEmail').forEach((field) => {
    const email = field.value.trim().toLowerCase();
    if (!VALID_EMAIL.test(email)) return;
    book[field.dataset.handle] = email;
    if (!done.has(email)) emails.push(email);
  });
  try { localStorage.setItem('exodia.emails', JSON.stringify(book)); } catch { /* private mode */ }
  if (!emails.length) return;
  const time = document.getElementById('planTime')?.value || '';
  const names = plan.members.filter((member) => !member.me).map((member) => member.name);
  const title = `${plan.kind} with ${state.name ? `${state.name.split(/\s+/)[0]}, ` : ''}${names.join(', ')}`.replace(/, ([^,]*)$/, ' and $1');
  const mark = () => { sent[plan.id] = [...done, ...emails]; try { localStorage.setItem('exodia.calSent', JSON.stringify(sent)); } catch { /* private mode */ } if (view.route === 'together') render(); };
  if (!view.calendarAuto) {
    const day = plan.date.replace(/-/g, '');
    const next = (() => { const date = parseIso(plan.date); date.setDate(date.getDate() + 1); return isoDate(date).replace(/-/g, ''); })();
    const [hour, minute] = time ? time.split(':').map(Number) : [0, 0];
    const endMin = Math.min(hour * 60 + minute + 90, 23 * 60 + 59);
    const hhmm = (total) => `${String(Math.floor(total / 60)).padStart(2, '0')}${String(total % 60).padStart(2, '0')}00`;
    const dates = time ? `${day}T${hhmm(hour * 60 + minute)}/${day}T${hhmm(endMin)}` : `${day}/${next}`;
    const link = `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: title, dates, ctz: 'Europe/Stockholm', add: emails.join(','), ...(note ? { location: note, details: note } : {}) })}`;
    window.open(link, '_blank', 'noopener');
    mark();
    return;
  }
  timedFetch('/api/calendar', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ date: plan.date, time, title, note, emails }) }, 15000)
    .then((response) => {
      if (response.ok) { mark(); return; }
      if (view.together) { view.together.note = 'Google Calendar did not take it. Send invite again to retry.'; render(); }
    })
    .catch(() => { if (view.together) { view.together.note = "You're offline, so it isn't in their calendar yet."; render(); } });
};
// Before anyone is picked (Marcus, 19 Nov): Where and when is already there to fill in, and Send invite waits greyed,
// the way Mail's Send waits for a recipient. Tapping it then lights up the people to pick from; picking someone wakes
// the button with one small pop (inviteWokeAt), and what was typed stays.
let inviteWaiting = false;
let inviteWokeAt = 0;
const waitingInvite = () => {
  inviteWaiting = true;
  return `<form class="tgSendForm"><label class="sr" for="planInviteNote">Where and when</label><input id="planInviteNote" class="tgNoteField" maxlength="200" autocomplete="off" enterkeyhint="done" placeholder="Where and when" value="${esc(view.together?.inviteNote ?? '')}"><button class="tgCta wait" type="submit" aria-disabled="true" aria-label="Send invite, pick who you train with first">Send invite</button></form>`;
};
// Notifications: the bell left of Trends opens the Notifications page. Its place is always there (nothing moves when
// invites load); the clay count shows invites and friend requests you haven't looked at, and the page clears it.
const comingUp = () => (featureOn('friends') ? (view.social?.plans || []).filter((plan) => !isDraft(plan) && plan.date >= todayIso()) : []);
const openInvites = () => comingUp().filter((plan) => !isMine(plan) && plan.members.find((member) => member.me)?.going !== 'yes');
const inviteKey = (plan) => `${plan.id}|${plan.date}`;
const invitesSeen = () => { try { return JSON.parse(localStorage.getItem('exodia.invitesSeen') || '[]'); } catch { return []; } };
// What the bell counts: notices you haven't seen, plus invites and friend requests that have no notice of their own
// (from before notices were kept for everyone). Opening Notifications marks them all seen.
const noticesNew = () => (featureOn('friends') ? view.social?.notices || [] : []);
const unseenInvites = () => {
  const seen = invitesSeen();
  const notices = noticesNew().filter((notice) => !seen.includes(`n|${notice.id}`));
  const told = new Set(notices.map((notice) => notice.url));
  return [
    ...notices.map((notice) => `n|${notice.id}`),
    ...openInvites().filter((plan) => !told.has(`/#/together/${plan.date}`)).map(inviteKey),
    ...(featureOn('friends') ? view.social?.requests || [] : []).filter(() => !told.has('/#/friends')).map((row) => `r|${row.handle}`),
    ...missedKeys(), /* boxes you missed (43-missed.js) */
  ].filter((key) => !seen.includes(key));
};
// Train together in the menu: two plain circles until a workout is lined up; then the people you'll train with (the
// next workout's first, at most two, never you), and a clay dot while a plan or a change to one is still unseen.
// Opening Train together or Notifications sees them.
const unseenPlanKeys = () => {
  const seen = invitesSeen();
  return [...noticesNew().filter((notice) => /\/together/.test(notice.url)).map((notice) => `n|${notice.id}`), ...openInvites().map(inviteKey)].filter((key) => !seen.includes(key));
};
const togetherIcon = () => {
  const people = [...new Map(comingUp().flatMap((plan) => plan.members.filter((member) => !member.me)).map((member) => [member.handle || member.name, member])).values()].slice(0, 2);
  /* the two bubbles always (Marcus, 30 Nov: they looked best); a workout lined up puts its friend's first letter in one */
  return `<span class="fxStack" aria-hidden="true"><i></i><i${people.length ? ` class="who" style="background:${(avatarLook().get(people[0].name) || { background: auroraOf(people[0].name) }).background}"` : ''}>${people.length ? esc((people[0].name || '?').trim()[0].toUpperCase()) : ''}</i>${unseenPlanKeys().length ? '<b class="fxDot"></b>' : ''}</span>`;
};
const markPlansSeen = () => {
  try { localStorage.setItem('exodia.invitesSeen', JSON.stringify([...new Set([...invitesSeen(), ...unseenPlanKeys()])].slice(-120))); } catch { /* private mode */ }
};
const markInvitesSeen = () => {
  try { localStorage.setItem('exodia.invitesSeen', JSON.stringify([...new Set([...invitesSeen(), ...unseenInvites()])].slice(-120))); } catch { /* private mode */ }
};
// The glow plays once per visit when something new is waiting. Redraws build the bell new, so its animation is
// started at the same moment it had reached (a negative delay) instead of starting over.
const bellButton = () => {
  if (!featureOn('friends')) return '';
  const count = unseenInvites().length;
  if (count && !view.bellGlowAt) view.bellGlowAt = Date.now();
  const since = view.bellGlowAt ? Date.now() - view.bellGlowAt : 0;
  const glow = count && since < 2600 ? ` glow" style="--since:-${since}ms` : '';
  return `<a class="iconBtn bellBtn${view.route === 'notifications' ? ' on' : ''}${glow}" href="#/notifications" aria-label="Notifications${count ? `, ${count} new` : ''}">${ICONS.bell}${count ? `<span class="bellCount num">${inMiddle(count)}</span>` : ''}</a>`;
};
// The Notifications page: the same title, sections and rows as Friends. Each row opens where it's about (the plan in
// Train together, Friends for a request), with the chevron every link row in Exodia has; invites keep a small Going.
const renderNotifications = () => {
  if (!featureOn('friends')) return renderHome();
  const requests = view.social?.requests || [], missed = missedRows();
  const plans = comingUp();
  const row = (href, who, top, main, sub, extra = '') => `<div class="fxLine noteRow"><a class="fxLink" href="${href}">${avatar(who)}<span class="fxText">${top}<span class="fxName">${main}</span>${sub ? `<span class="fxSub">${sub}</span>` : ''}</span></a>${extra}<a class="noteChev" href="${href}" tabindex="-1" aria-hidden="true">${ICONS.chevRight}</a></div>`;
  const planRows = plans.map((plan) => {
    const me = plan.members.find((member) => member.me);
    const others = plan.members.filter((member) => !member.me);
    const owner = plan.members.find((member) => member.owner);
    const invite = !isMine(plan) && me?.going !== 'yes';
    const top = invite ? `<span class="fxSub noteFrom">${esc(owner?.name || plan.by)} invited you</span>` : `<span class="fxSub">With ${listNames(others)}</span>`;
    return row(`#/together/${plan.date}`, (invite ? owner?.name : others[0]?.name) || plan.by, top, `${esc(plan.kind)} day ${planWhen(plan.date)}`, plan.note ? esc(plan.note) : '', isMine(plan) ? '' : goingPill(plan.date, me?.going === 'yes'));
  }).join('');
  const requestRows = requests.map((one) => row('#/friends', one.name, '', esc(one.name), 'Wants to be your friend')).join('');
  // Recent: everything friends did that concerns you, last two weeks, each back to where it happened.
  const recentRows = noticesNew().map((notice) => row(notice.url.startsWith('/#/') ? notice.url.slice(1) : '#/', notice.who || notice.title.split(' ')[0], '', esc(notice.title), `${stamp(notice.created)}${notice.body ? ` · ${esc(notice.body)}` : ''}`)).join('');
  return `<main class="page notificationsPage">
    <h1 class="title">Notifications</h1>
    ${missed ? `<p class="section">Missed</p><div class="fxList">${missed}</div>` : ''}
    ${requestRows ? `<p class="section">Friend requests</p><div class="fxList">${requestRows}</div>` : ''}
    ${planRows ? `<p class="section">Coming up</p><div class="fxList">${planRows}</div>` : ''}
    ${recentRows ? `<p class="section">Recent</p><div class="fxList">${recentRows}</div>` : ''}
    ${!missed && !planRows && !requestRows && !recentRows ? `<p class="fxEmpty">${view.social ? 'Nothing yet. When a friend plans a workout with you, it shows up here.' : 'Loading…'}</p>` : ''}
  </main>`;
};
// Going from anywhere: shown at once, then saved; the plans come back from the server. Taking Going back is quiet.
const answerInvite = (date, going, pill) => {
  const plan = (view.social?.plans || []).find((one) => one.date === date && !isDraft(one));
  const me = plan?.members.find((member) => member.me);
  if (!me) return;
  const was = me.going;
  me.going = going;
  // The tapped pill changes where it is (colour eases over), and the page redraws once that has played.
  if (going === 'yes') try { localStorage.setItem('exodia.goingFound', '1'); } catch {}
  if (pill) {
    pill.classList.remove('fresh');
    pill.setAttribute('aria-pressed', String(going === 'yes'));
    pill.innerHTML = going === 'yes' ? `${ICONS.check}Going` : 'Going';
    setTimeout(render, 300);
  } else render();
  socialPost('/api/together', { date, action: 'rsvp', going })
    .then(({ ok, data }) => {
      if (data?.plans) view.social = { ...(view.social || {}), plans: data.plans };
      if (!ok) me.going = was;
      if (view.social) keepSocial(view.social);
    })
    .catch(() => { me.going = was; })
    .finally(render);
};
const planExtras = (plan) => {
  const together = view.together;
  const label = (key) => MUSCLES.find(([muscle]) => muscle === key)?.[1] || key;
  const chosen = plan.muscles || [];
  // Who leaves what out: "Romi leaves out biceps."
  const skips = plan.members.filter((member) => member.skip?.length).map((member) => ` ${member.me ? 'You leave' : `${esc(member.name)} leaves`} out ${member.skip.map((key) => esc(label(key).toLowerCase())).join(', ')}.`).join('');
  const note = '';
  // Each planned muscle has a small cross: one tap takes it off the plan, without opening the picker.
  const list = chosen.length ? `<p class="tgFocusList"><span>Planned</span><b>${chosen.map((key) => `<span class="tgMus">${esc(label(key))}<button data-action="together-muscle-off" data-muscle="${key}" aria-label="Remove ${esc(label(key))}">${ICONS.close || '×'}</button></span>`).join('')}</b></p>` : '';
  const muscles = together.picking
    ? `<p class="tgWhy">Tap a muscle to add it to the workout.</p>${list}${skips ? `<p class="tgWhy">${skips.trim()}</p>` : ''}`
    : `${list}${skips ? `<p class="tgWhy">${skips.trim()}</p>` : ''}`;
  return muscles ? `<div class="tgPlanExtras">${note}${muscles}</div>` : '';
};
// Pick muscles stands in the row of What to train, right above the kinds of day (Marcus, 27 Dec: "that button is too far away").
const pickLink = (plan) => (plan ? `<button class="textBtn clay" data-action="together-muscles">${view.together.picking ? 'Done' : plan.muscles?.length ? 'Change muscles' : 'Pick muscles'}</button>` : '');
// What the last tap did, with Undo, and what to do (Marcus, 27 Dec: "it should say removed chest from workout, and then select
// which muscles you want to train"). Two lines from the first frame, so a tap moves nothing.
const pickSays = (plan) => {
  const said = view.together.muscleSaid?.plan === plan.id ? view.together.muscleSaid : null;
  const name = said && (MUSCLES.find(([key]) => key === said.key)?.[1] || said.key).toLowerCase();
  return `<div class="pickSays"><p class="pickDid"><span role="status">${said ? `${said.added ? 'Added' : 'Removed'} ${esc(name)} ${said.added ? 'to' : 'from'} workout` : `${esc(plan.kind)} day`}</span>${said ? '<button class="tgUndo" data-action="together-muscle-undo">Undo</button>' : ''}</p><p class="pickAsk">Select which muscles you want to train</p></div>`;
};
// The radios under an opened figure: the same as under the squad, without Aura (Aura keeps playing if it's on).
const squadSwitch = (show, focus) => `<div class="tgRadios" role="radiogroup" aria-label="Showing">${[['recovery', 'Recovery'], ['focus', 'Workout'], ['strength', 'Strength']].map(([key, label]) => `<button class="tgRadio${view.together?.showAt && Date.now() - view.together.showAt < 1800 && show === key ? ' just' : ''}" role="radio" data-action="together-show" data-show="${key}" aria-checked="${show === key}"${key === 'focus' && !focus ? ' disabled' : ''}><i aria-hidden="true"></i>${label}</button>`).join('')}</div>`;
// An opened (full-screen) figure keeps the same switch at the bottom: Strength / Recovery on Trends and a friend's
// page, Recovery / Strength / Focus in Train together.
const openSwitch = () => {
  if (view.moment?.on) return momentPanel();
  if (!view.body3dOpen || !body3d) return '';
  if (view.route === 'together' && view.together) {
    const plan = togetherPlan();
    // Picking muscles: your figure opens and stands still; under it the muscles as a list and Done.
    if (view.together.picking && plan) {
      const me = plan.members.find((member) => member.me) || {};
      const on = new Set((plan.muscles?.length ? plan.muscles : KIND_MUSCLES[plan.kind] || []).filter((key) => !(me.skip || []).includes(key)));
      // The same muscle rows as on Trends: a picked one glows clay, tapping a row adds or leaves it out like a tap on the
      // figure. Phone: two columns under the figure; computer: one column to its right.
      return `<div class="body3dModes pickPanel">${pickSays(plan)}<div class="muscleList pickList">${MUSCLES.map(([key, label]) => `<div class="muscleRow${on.has(key) ? ' picked' : ' muted'}" data-action="together-pick" data-muscle="${key}" role="button" tabindex="0" aria-pressed="${on.has(key)}"><i class="muscleSwatch"></i><span>${esc(label)}</span></div>`).join('')}</div><button class="fxBtn clay pickDone" data-action="together-muscles">Done</button></div>`;
    }
    const kind = view.together.kind || view.together.fit;
    const focus = Boolean(plan?.muscles?.length || (KIND_MUSCLES[plan?.kind || kind] || []).length);
    const show = aura ? aura.look || aura.scene.show : view.together.show === 'focus' && !focus ? 'recovery' : view.together.show || 'recovery';
    const opened = view.together.openShow || 'strength';
    return `<div class="body3dModes">${aura ? squadSwitch(show, focus) : `<div class="segment full anatomySwitch" role="group" aria-label="Showing">${[['strength', 'Strength'], ['recovery', 'Recovery']].map(([key, label]) => `<button class="segmentOption" data-action="together-open-show" data-show="${key}" aria-pressed="${opened === key}">${label}</button>`).join('')}<i class="segmentKnob${opened === 'recovery' ? ' on' : ''}" aria-hidden="true"></i></div>`}</div>${openTools()}`;
  }
  // Trends and a friend's page: no switch on the opened figure (switch on the page, then open it, as before); the
  // hand and tilt stay with it in the corner.
  if (['trends', 'home', 'friend'].includes(view.route)) return openTools();
  return '';
};
const renderTogether = () => {
  if (!featureOn('friends')) return renderHome();
  if (!view.together) startTogether();
  const together = view.together;
  const today = todayIso();
  if (together.date < today) together.date = today;
  // Until you pick a day yourself, the page shows your next planned workout.
  const next = nextPlan();
  if (!together.chosen && !together.pending && next && together.date !== next.date) {
    together.date = next.date;
    together.kind = null;
    syncTogether();
  }
  const visited = visitedDay(), there = visited && wasThere(visited), plan = visited ? null : togetherPlan();
  let people = togetherPeople(together.date, there || together.people);
  // Aura: everyone gets a random spot for the whole run (who lands first in the middle is random too), kept across redraws.
  if (aura) {
    if (aura.seats?.length !== people.length) aura.seats = people.map((_, index) => index).sort(() => Math.random() - 0.5);
    people = aura.seats.map((index) => people[index]);
  }
  // A flick of an open hand moves everyone one place round (handsShuffle): who stands in the middle changes.
  if (together.shift && people.length > 1) { const by = ((together.shift % people.length) + people.length) % people.length; people = people.map((_, index) => people[(index + by) % people.length]); }
  view.squadHandles = people.map((entry) => (entry.me ? 'me' : entry.handle));
  const fit = bestFit(people, together.date);
  together.fit = fit.best;
  const didKinds = visited ? dayKind(sessionFor(visited) || { exercises: [] }) : '';
  const picked = (visited && PLAN_KINDS.find((kind) => didKinds.startsWith(kind))) || together.kind || fit.best;
  const friends = friendsList();
  const short = (iso) => parseIso(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const coming = (handle) => (there || together.people).has(handle);
  /* in it too, added by someone else and not your friend: you see who you train with (Marcus, 2 Jan: "the new person can see the other ones") */
  const others = visited ? ((view.social.past || []).find((day) => day.date === visited)?.names || []).filter((name) => !friends.some((friend) => friend.name === name)) : (plan?.members || []).filter((member) => !member.me && member.name && !friendByHandle(member.handle)).map((member) => member.name);
  const row = `<div class="tgWho" role="group" aria-label="${visited ? 'Who was there' : "Who's coming"}">
    <span class="tgP on me${plan && !isDraft(plan) && !isMine(plan) && plan.members.find((member) => member.me)?.going !== 'yes' ? ' waiting' : ''}">${avatar(myName(), view.blue)}<span class="tgName">${esc(myName())}</span></span>
    ${friends.map((friend) => `<button class="tgP${coming(friend.handle) ? ' on' : ''}${plan && !isDraft(plan) && plan.members.some((member) => member.handle === friend.handle && member.going !== 'yes') ? ' waiting' : ''}" ${visited && !view.social?.was ? 'disabled' : `data-action="${visited ? 'together-was' : 'together-person'}"`} data-handle="${friend.handle}" aria-pressed="${coming(friend.handle)}">${avatar(friend.name, friendHasExodia(friend)).replace('class="fav" style="', view.together?.shine === friend.handle ? `class="fav shine" style="--shineSince:-${Math.min(5000, Date.now() - view.together.shineAt)}ms;` : 'class="fav" style="')}<span class="tgName">${esc(friend.name)}</span></button>`).join('')}${others.map((name) => `<span class="tgP on other">${avatar(name)}<span class="tgName">${esc(name)}</span></span>`).join('')}
    <a class="tgP add" href="#/friends"><span class="fav add" aria-hidden="true">${ICONS.plus}</span><span class="tgName">Add</span></a></div>`;
  // The figures turn to fit what you train: Pull shows the back, Push, Legs and Move the front, Full body both.
  const sides = picked === 'Pull' ? ['back'] : picked === 'Full body' ? ['front', 'back'] : ['front'];
  const heightAsk = body3dOn() && !state.body?.cm ? '<p class="tgWhy">Add your height so you stand right next to your friends. <button class="textBtn clay" data-action="body3d-height">Add height</button></p>' : '';
  // Picking muscles: each person's own muscles (the plan's, minus the ones they leave out), you bigger, all still and
  // turned to the side the day trains (the back for Pull).
  const picking = Boolean(together.picking && plan);
  // What the day trains: the muscles picked for the plan, else what Push / Pull / Legs / Full body work.
  const dayMuscles = plan?.muscles?.length ? plan.muscles : visited ? [...new Set(PLAN_KINDS.filter((kind) => didKinds.includes(kind)).flatMap((kind) => KIND_MUSCLES[kind] || []))] : KIND_MUSCLES[picked] || [];
  const picksOf = (entry) => { const member = plan?.members.find((one) => (entry.me ? one.me : one.handle === entry.handle)); return (picking ? (plan?.muscles?.length ? plan.muscles : KIND_MUSCLES[plan?.kind] || []) : dayMuscles).filter((key) => !(member?.skip || []).includes(key)); };
  // What the figures show, picked in the row under them: Recovery (who's fresh, the default), Workout (the day's
  // muscles, the rest see-through, the same view as picking but nothing changes when you tap), Strength (everyone's
  // levels) or Aura (the song runs the figures).
  // Strength isn't one of the choices here (Marcus, 19 Nov); a phone that still has it saved shows recovery.
  // An opened figure has its own switch, Strength or Recovery like Trends (Marcus, 29 Nov); the row under the squad keeps Recovery / Workout.
  /* Opening a figure keeps what the squad showed (Marcus, 4 Dec: "don't reset what was selected"): Recovery stays
     Recovery; only Workout, which an opened figure doesn't have, opens on Strength. */
  if (view.body3dOpen && !together.openShow && !aura) together.openShow = (together.show || 'recovery') === 'recovery' ? 'recovery' : 'strength';
  const show = view.body3dOpen && together.openShow && !aura ? together.openShow : together.show === 'focus' && !dayMuscles.length ? 'recovery' : together.show || 'recovery';
  const focusView = show === 'focus' && !picking;
  // Aura runs the figures while it is on: its scene says which colours they wear and which muscles stand solid.
  if (picking && aura) auraStop(true);
  // An opened figure while Aura plays: your pick only changes the colours; Aura's own build and drop go on.
  const scene = aura ? (aura.look && view.body3dOpen ? { ...aura.scene, show: aura.look, ...(aura.look === 'focus' ? { picks: 'day' } : {}) } : aura.scene) : null;
  if (aura) Object.assign(aura, { day: dayMuscles, what: picked, date: together.date });
  // Picking and Focus: the planned muscles in clay, the same colour as the chips under an opened figure.
  const colourOf = (entry) => (!entry.me && entry.handle && !friendByHandle(entry.handle)?.shares?.strength && (scene ? scene.show === 'strength' : show === 'strength') && !(focusView || picking) ? () => null : scene ? (scene.show === 'strength' ? strengthColour : scene.show === 'focus' && dayMuscles.length ? (key) => (picksOf(entry).includes(key) ? CLAY_HEX : null) : recoveryColour(entry.load)) : focusView || picking ? (key) => (picksOf(entry).includes(key) ? CLAY_HEX : null) : show === 'strength' ? strengthColour : recoveryColour(entry.load));
  const labelOf = show === 'strength' ? strengthLabel : recoveryLabel;
  // A friend's opened figure has their name as a link to their page.
  view.squadMe = people.findIndex((entry) => entry.me);
  const extra = (entry) => ({ ...(entry.me ? {} : { link: `#/friend/${entry.handle}` }), ...(scene ? { ...(scene.picks === 'has' ? { pickHas: true } : {}), picks: scene.picks === 'all' ? MUSCLES.map(([key]) => key) : scene.picks === 'day' ? picksOf(entry) : Array.isArray(scene.picks) ? scene.picks : [] } : picking ? { picks: picksOf(entry), zoom: entry.me && people.length > 1 ? 1.6 : 1 } : focusView ? { picks: picksOf(entry) } : {}) });
  const squad3d = body3dOn() ? body3dSlot('squad', people.map((entry) => (entry.me ? body3dPerson('me', entry.name, state.body?.cm, colourOf(entry), labelOf, extra(entry)) : asPerson(entry.person, () => body3dPerson(entry.name, entry.name, entry.person.body?.cm, colourOf(entry), labelOf, extra(entry))))), '', scene ? (scene.pick ? { pick: true, spin: true } : null) : picking ? { pick: true, face: picked === 'Pull' ? Math.PI : 0 } : focusView ? { pick: true, spin: true } : null) : null;
  if (auraBodiesOnly) return ''; // an Aura scene change only needs the figures, not the rest of the page (it stalled the switch)
  // One row under the figures, evenly spaced: what they show. Aura plays while it's picked; its sound button sits in the
  // corner of the figures, so the row never changes.
  const showing = aura ? 'aura' : show;
  // Radio buttons, iOS-clean: a ring each, the picked one filled clay with the planned-day glow as it's picked.
  const justPicked = together.showAt && Date.now() - together.showAt < 1800 ? showing : null;
  const showRow = squad3d && !picking ? `<div class="tgRadios${hands?.live ? ' hasHands' : ''}" role="radiogroup" aria-label="Showing">${[['recovery', 'Recovery'], ['focus', 'Workout'], ['strength', 'Strength'], ['aura', 'Aura']].map(([key, label]) => `<button class="tgRadio${justPicked === key ? ' just' : ''}"${justPicked === key ? ` style="--since:-${Math.min(20000, Date.now() - together.showAt)}ms"` : ''} role="radio" data-action="together-show" data-show="${key}" aria-checked="${showing === key}"${key === 'focus' && !dayMuscles.length ? ' disabled' : ''}><i aria-hidden="true"></i>${label}</button>`).join('')}</div>` : '';
  // Everyone full screen (Marcus, 29 Nov): the corner arrow, the same one a single figure has.
  const fullBtn = squad3d ? `<button class="iconBtn tgFullBtn" data-action="squad-full" aria-label="${view.squadFull ? 'Close full screen' : 'Everyone full screen'}">${view.squadFull ? ICONS.close : ICONS.expand}</button>` : '';
  const auraMute = squad3d && aura ? `<button class="tgAuraMute" data-action="together-aura-mute" aria-pressed="${aura.muted}" aria-label="${aura.muted ? 'Sound on' : 'Sound off'}">${AURA_SOUND}</button>` : '';
  const tools = squad3d && !picking ? `<div class="tgTools">${cnsTools()}${steerTools()}${fullBtn}${auraMute}</div>` : auraMute; /* full screen sits right beside the hand (Marcus, 29 Nov) */
  const glow = aura ? `<div class="auraGlow${aura.glow ? ' on' : ''}"></div>` : ''; // one soft glow behind the whole squad at the drop
  // Full screen, a muscle tapped: beside the squad, each person's level in it, the lifts that set it and what their
  // next level takes (the same explanation as on Trends).
  const pickKey = view.squadFull && view.musclePick && MUSCLES.some(([key]) => key === view.musclePick) ? view.musclePick : null;
  const why = (entry) => (entry.me ? muscleWhy(pickKey) : entry.person && friendByHandle(entry.handle)?.shares?.strength ? asPerson(entry.person, () => muscleWhy(pickKey)) : '');
  const whose = (entry) => (entry.me ? muscleOwn(pickKey) : why(entry) && asPerson(entry.person, () => muscleOwn(pickKey)));
  const infoPanel = pickKey ? `<aside class="tgInfo" style="--since:-${Math.min(2000, Date.now() - (view.pickAt || 0))}ms" aria-label="${esc(MUSCLES.find(([key]) => key === pickKey)[1])}"><p class="tgInfoTitle">${esc(MUSCLES.find(([key]) => key === pickKey)[1])}</p>${people.map((entry) => `<div class="tgInfoWho"><p class="tgInfoName"><span>${esc(entry.me ? 'You' : entry.name)}</span>${whose(entry)}</p>${why(entry) || '<p class="b3iNext">Strength not shared.</p>'}</div>`).join('')}</aside>` : '';
  const bodies = squad3d ? `<div class="tgSquad">${glow}${squad3d}${picking ? fullBtn : ''}${tools}${infoPanel}</div><div class="tgNames${together.swapAt && Date.now() - together.swapAt < 700 ? ' swap' : ''}" style="grid-template-columns:${picking ? people.map((entry) => (entry.me && people.length > 1 ? '1.6fr' : '1fr')).join(' ') : `repeat(${people.length},1fr)`}">${people.map((entry, index) => `<span class="tgNameCell">${entry.me || !entry.handle ? `<span>${esc(entry.name)}</span>` : `<a href="#/friend/${entry.handle}">${esc(entry.name)}</a>`}<button data-action="body3d-expand" data-index="${index}" aria-label="${esc(entry.name)} full screen">${ICONS.expand}</button></span>`).join('')}</div>${showRow}${heightAsk}` : `<div class="tgBodies${people.length > 3 ? ' many' : ''}">${people.map((entry) => `<figure><figcaption>${esc(entry.name)}</figcaption></figure>`).join('')}</div>`; // never the old flat figure (Marcus, 15 Nov): names only until the 3D body is there
  // The top line says what this is: "Pull day on Sunday" for a plan, else the day; and the way back to the next workout.
  const headline = visited ? `${esc(didKinds || 'Training')} ${onDay(visited)}` : plan ? `${esc(plan.kind)} day ${planWhen(together.date)}` : together.date === today ? 'Today' : parseIso(together.date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
  const back = visited && (!next || next.date === together.date) ? `<button class="textBtn clay tgNext" data-action="together-next">${next ? `Next: ${esc(next.kind)} ${next.date === today ? 'today' : planWhen(next.date).replace(/^on /, '')}` : 'Today'}${ICONS.chevRight}</button>` : next && next.date !== together.date ? `<button class="textBtn clay tgNext" data-action="together-next">Next: ${esc(next.kind)} ${next.date === today ? 'today' : planWhen(next.date).replace(/^on /, '')}${ICONS.chevRight}</button>` : !next && together.date !== today ? `<button class="textBtn clay tgNext" data-action="together-next">Today${ICONS.chevRight}</button>` : '';
  // Top right: the way to the next workout when there is one; otherwise "not planned yet" for a day without a plan.
  const status = addedStatus() || back || (plan ? '' : `<span class="tgStatus">${esc(picked)} · not planned yet</span>`);
  const head = `<div class="tgHead"><p class="tgDay${plan ? ' plan' : ''}">${headline}${aura ? `<span class="auraName${aura.nameOn ? ' on' : ''}" aria-live="polite">${esc(aura.name || '')}</span>` : ''}</p>${status}</div>`; // Aura: the muscle being painted, beside the headline
  const conflict = together.conflict;
  const what = `<div class="tgLabel tgWhatTop">What to train${pickLink(plan)}</div>
    <div class="segment full tgWhat" role="group" aria-label="What to train">${PLAN_KINDS.map((kind) => `<button class="segmentOption" data-action="together-kind" data-kind="${kind}" aria-pressed="${picked === kind}">${kind}</button>`).join('')}</div>
    <div class="tgMarks" aria-hidden="true">${PLAN_KINDS.map((kind) => `<span class="${kind === fit.best ? 'best' : ''}">${kind === fit.best ? 'Best fit' : kind === fit.second ? 'Also good' : ''}</span>`).join('')}</div>
    ${conflict ? (() => { const others = (conflict.plan.members || []).filter((member) => !member.me).map((member) => member.name); return `<p class="tgWhy">${conflict.plan.by === 'me' ? 'Change' : `${esc(conflict.plan.by)} picked <b>${esc(conflict.plan.kind)}</b>. Change`} it to <b>${esc(conflict.wanted)}</b>?<span class="tgAsk"><button class="textBtn clay" data-action="together-confirm" data-kind="${esc(conflict.wanted)}">Change to ${esc(conflict.wanted)}</button><button class="textBtn" data-action="together-keep">Keep ${esc(conflict.plan.kind)}</button></span></p>`; })()
      : `<p class="tgWhy">${picked === fit.best || (people.length === 1 && !plan) ? fit.why : plan ? `${esc(plan.kind)} is planned. ${fit.best} would be fresher for ${people.length === 1 ? 'you' : people.length === 2 ? 'both of you' : 'everyone'}.` : `${fit.best} is the best fit${together.date === today ? ' today' : ' that day'}. ${picked} works too.`}${!plan && next && next.by === 'me' ? ` <button class="textBtn clay" data-action="together-move" data-from="${next.date}">Move your ${esc(next.kind)} day here</button>` : ''}</p>`}`;
  const planLine = plan && plan.members.some((member) => !member.me) ? planStatus(plan) : waitingInvite();
  return `<main class="page togetherPage">
    <div class="titleRow"><h1 class="title">Train together</h1></div>
    ${row}
    ${friends.length ? '' : '<p class="tgWhy">Add a friend to train together. Their recovery shows next to yours.</p>'}
    <div class="tgStage${view.squadFull && squad3d ? ' full' : ''}" data-stage style="--since:-${Math.min(2000, Date.now() - (view.squadFullAt || 0))}ms">${head}${whenStrip()}${view.visitOpen && view.visitOpen < today ? visitCard() : ''}${bodies}</div>
    ${visited ? '' : what}
    ${visited ? '' : planLine}
    ${plan ? planExtras(plan) : ''}
    ${visited ? loggedTogether(visited, null, there) : together.date <= today ? loggedTogether(together.date, plan) : ''}
    ${together.note ? `<p class="tgNote" role="status">${esc(together.note)}</p>` : ''}
    ${!visited && together.date > today ? leadUp(together.date, picked) : ''}
  </main>`;
};
// A friend's recent days (Marcus, 12 Dec): each day with every lift and its sets, like your own days on Home but read
// only, and like Train together a + per lift (Copy all for the day) that copies it to your today. Lifts you already
// have today show a tick. Their sets are copied as theirs; your today opens in Edit to make them yours.
const friendDays = (friend, days) => {
  if (!days.length) return '<p class="section">Recent days</p><p class="empty">Nothing in the last 3 weeks.</p>';
  const today = todayIso();
  const sets = (exercise) => condenseSets(exercise.sets.map((set) => ({ kg: String(set.kg), reps: String(set.reps), ...(Number(set.sec) > 0 ? { sec: String(set.sec) } : {}), ...(set.warmup ? { warmup: true } : {}) })), exercise.name);
  const row = (name, detail, add) => `<div class="tgLiftRow"><span class="tgLiftText"><span class="tgLiftName">${esc(name)}</span><span class="tgLiftSets num">${esc(detail)}</span></span>${add || `<span class="tgHave" aria-label="You have it today">${ICONS.check}</span>`}</div>`;
  const cards = days.map((day) => {
    const later = new Map(laterSets(day, today).map((exercise) => [exercise.name, exercise.sets.length])); /* same as Train together: a lift you have today takes the sets you're missing (Marcus, 22 Dec: always) */
    const can = new Set([...copyable(day, today).map((exercise) => exercise.name), ...later.keys()]);
    const canCardio = new Set(copyableCardio(day, today).map((part) => part.name));
    const plus = (data, what) => `<button class="tgAdd" data-action="together-copy" data-handle="${friend.handle}" data-from="${day.date}" data-date="${today}" ${data} aria-label="Copy ${esc(friend.name)}'s ${esc(what)} to today">${ICONS.plusThin || '+'}</button>`;
    const lifts = day.exercises.filter((exercise) => exercise.sets?.length).map((exercise) => row(exercise.name, sets(exercise), can.has(exercise.name) ? plus(`data-lift="${esc(exercise.name)}"`, lastSets(later, exercise.name)) : ''));
    const cardio = Number(day.cardio) > 0 ? cardioParts(day).map((part) => row(part.name, cardioAmount(part), canCardio.has(part.name) ? plus(`data-cardio="${esc(part.name)}"`, part.name) : '') + friendRoutesUnder(friend, day, part.name)) : [];
    const left = can.size + canCardio.size;
    return `<div class="tgLoggedCard fxDayCard"><div class="tgLoggedTop"><span class="tgLoggedName">${esc(dayLabel(day.date))}<span class="fxDayKind">${esc(dayKind(day))}</span></span>${left > 1 ? `<button class="tgCopyAll" data-action="together-copy" data-handle="${friend.handle}" data-from="${day.date}" data-date="${today}">Copy all</button>` : ''}</div><div class="tgLiftRows">${[...lifts, ...cardio].join('')}</div></div>`;
  });
  return `<p class="section">Recent days</p><div class="fxDayCards">${cards.join('')}</div>`;
};
// Logged: what the friends you train with that day have logged (only friends who share workouts). One person logs,
// the others tap Copy: the lifts you don't have that day yet are added (with Undo), and your day opens in Edit to
// change weights and reps. Copying again later adds only what they logged since.
const friendDay = (friend, date) => (friend?.shares?.workouts ? (friend.sessions || []).find((session) => session.date === date && (session.exercises?.length || Number(session.cardio) > 0)) : null);
// Their walk, run or football that day which you don't have yet (Marcus, 30 Nov: "we also had a walk today").
const copyableCardio = (day, date) => { const mine = new Set(cardioParts(sessionFor(date) || {}).map((part) => part.name.toLowerCase())); return day && Number(day.cardio) > 0 ? cardioParts(day).filter((part) => !mine.has(part.name.toLowerCase())) : []; };
const copyable = (day, date) => { const mine = new Set((sessionFor(date)?.exercises || []).map((exercise) => findExerciseName(exercise.name) || exercise.name)); return (day?.exercises || []).filter((exercise) => exercise.sets?.length && !mine.has(findExerciseName(exercise.name) || titleCase(exercise.name))); };
const lastSets = (later, name) => (later.has(name) ? `last ${later.get(name) === 1 ? 'set' : `${later.get(name)} sets`} of ${name}` : name);
// Sets they logged after you copied the lift, or more of it than you have (Marcus, 22 Dec: "I want to add them after"):
// the last ones you're missing, never one you have. A lift you logged yourself counts working sets only, so their
// warm-ups don't come along; one you copied (shared) counts every set, also after you changed the numbers.
const laterSets = (day, date) => (day?.exercises || []).map((exercise) => {
  const name = strengthLogName(findExerciseName(exercise.name) || titleCase(exercise.name));
  const mine = (sessionFor(date)?.exercises || []).filter((one) => (findExerciseName(one.name) || one.name) === (findExerciseName(name) || name));
  if (!mine.length) return null;
  const own = mine.flatMap((one) => one.sets).filter((set) => !set.waits || !isBlank(set)), theirs = exercise.sets || [];
  const working = (sets) => sets.filter((set) => !set.warmup);
  const more = theirs.length - Math.max(own.length, ...mine.map((one) => one.covers || 0)); /* covers: theirs that wait in grey */
  const missing = mine.some((one) => one.shared || one.from) ? more : Math.min(more, working(theirs).length - working(own).length);
  return missing > 0 ? { name: exercise.name, sets: theirs.slice(-missing), later: true } : null;
}).filter(Boolean);
// Logged today (Marcus, 30 Nov: "this whole section looks janky"): the friend and their picture on top with Copy all,
// then one row per lift or cardio, every name the same size, its sets under it, lines between rows like a day's sets,
// and a round + to copy that one; what you already have shows a tick instead.
const loggedTogether = (date, plan, there = view.together?.people) => {
  const handles = [...new Set([...(plan?.members || []).filter((member) => !member.me && member.handle).map((member) => member.handle), ...(there || []), ...guestsOn(date).map((one) => one.handle)])];
  const sets = (exercise) => condenseSets(exercise.sets.map((set) => ({ kg: String(set.kg), reps: String(set.reps), ...(Number(set.sec) > 0 ? { sec: String(set.sec) } : {}), ...(set.warmup ? { warmup: true } : {}) })), exercise.name);
  const undoFor = (handle, name) => view.copyUndo && view.copyUndo.handle === handle && view.copyUndo.names.includes(name) && Date.now() - view.copyUndo.at < 60000;
  const row = (name, detail, add, undo) => `<div class="tgLiftRow"><span class="tgLiftText"><span class="tgLiftName">${esc(name)}</span><span class="tgLiftSets num">${esc(detail)}</span></span>${add || (undo ? '<button class="tgUndo" data-action="undo-change">Undo</button>' : `<span class="tgHave" aria-label="You have it">${ICONS.check}</span>`)}</div>`;
  const rows = handles.map((handle) => withByHandle(handle, date)).filter(Boolean).map((friend) => [friend, friendDay(friend, date)]).filter(([, day]) => day).map(([friend, day]) => {
    const later = new Map(laterSets(day, date).map((exercise) => [exercise.name, exercise.sets.length])); /* you have the lift, they did more sets: the + stays and adds only those */
    const can = new Set([...copyable(day, date).map((exercise) => exercise.name), ...later.keys()]);
    const canCardio = new Set(copyableCardio(day, date).map((part) => part.name));
    const plus = (data, what) => `<button class="tgAdd" data-action="together-copy" data-handle="${friend.handle}" data-date="${date}" ${data} aria-label="Copy ${esc(friend.name)}'s ${esc(what)}">${ICONS.plusThin || '+'}</button>`;
    const lifts = day.exercises.filter((exercise) => exercise.sets?.length).map((exercise) => row(exercise.name, sets(exercise), can.has(exercise.name) ? plus(`data-lift="${esc(exercise.name)}"`, lastSets(later, exercise.name)) : ''));
    const cardio = Number(day.cardio) > 0 ? cardioParts(day).map((part) => row(part.name, `${part.minutes} min${part.meters ? ` · ${part.meters >= 1000 ? `${Math.round(part.meters / 100) / 10} km` : `${part.meters} m`}` : ''}`, canCardio.has(part.name) ? plus(`data-cardio="${esc(part.name)}"`, part.name) : '', undoFor(friend.handle, part.name))) : [];
    const left = can.size + canCardio.size;
    return `<div class="tgLoggedCard"><div class="tgLoggedTop">${avatar(friend.name, !friend.guest && friendHasExodia(friend))}<span class="tgLoggedName">${esc(friend.name)}</span>${left ? `<button class="tgCopyAll" data-action="together-copy" data-handle="${friend.handle}" data-date="${date}">Copy all</button>` : `<span class="goingPill" aria-pressed="true">${ICONS.check}Copied</span>`}</div><div class="tgLiftRows">${[...lifts, ...cardio].join('')}</div></div>`;
  });
  return rows.length ? `<p class="section tgLoggedHead">Logged ${date === todayIso() ? 'today' : dayLabel(date).toLowerCase()}</p><div class="tgLogged">${rows.join('')}</div>` : '';
};
// When: one row of days under the headline (Marcus, 26 Dec: who, when, what), today first and the week ahead in view.
// Swipe for later days, or back through your history: logged days are dots in the same shades as the Every session
// calendar (PR blue, Exodia outlined); a past day opens like there. The 1st of a month says the month.
const whenStrip = () => {
  const today = todayIso();
  const { days, steps } = calendarDays();
  const exodiaDays = new Set(exodiaHistory().days || []);
  const first = [...days.keys()].sort()[0] || today;
  const start = addDays(today, -26 * 7) > first ? addDays(today, -26 * 7) : first < today ? first : today;
  const planned = new Set((view.social?.plans || []).map((plan) => plan.date));
  const cells = [];
  for (let iso = start; iso <= addDays(today, 62); iso = addDays(iso, 1)) {
    const date = parseIso(iso), weekend = date.getDay() % 6 === 0;
    const day = days.get(iso);
    const shade = day ? (day.volume > steps[2] ? 4 : day.volume > steps[1] ? 3 : day.volume > steps[0] ? 2 : 1) : 0;
    const mark = day ? `<i class="calDay ${exodiaDays.has(iso) ? 'exodia' : `shade${shade}${day.pr ? ' pr' : ''}`}"></i>` : '';
    const classes = `wnDay${iso === today ? ' today' : ''}${iso === (visitedDay() || view.together.date) ? ' picked' : ''}${planned.has(iso) ? ' planned' : ''}${iso < today ? ' past' : ''}${weekend ? ' we' : ''}`;
    const inside = `<small${date.getDate() === 1 ? ' class="wnFirst"' : ''} aria-hidden="true">${date.getDate() === 1 ? date.toLocaleDateString('en-GB', { month: 'short' }) : 'SMTWTFS'[date.getDay()]}</small><span>${date.getDate()}</span>${mark}`;
    cells.push(iso >= today ? `<button class="${classes}" data-action="together-date" data-date="${iso}" aria-label="${dayLabel(iso)}" aria-pressed="${iso === (visitedDay() || view.together.date)}">${inside}</button>`
      : day ? `<button class="${classes}" data-action="visit-day" data-date="${iso}" aria-label="${dayLabel(iso)}, open">${inside}</button>` : `<span class="${classes}">${inside}</span>`);
  }
  /* a planned day glows once as the page opens, not again at every redraw */
  view.together.glowAt ||= Date.now();
  return `<div class="wnScroll" role="group" aria-label="When" data-today="${daysBetween(start, today)}" data-picked="${daysBetween(start, view.together.date)}" ${planned.size ? ` style="--since:-${Math.min(6000, Date.now() - view.together.glowAt)}ms"` : ''}>${cells.join('')}</div>`;
};
// The row of days keeps its place across redraws (view.whenScroll, in days), and opens on today, or further on when the
// picked day is more than a week away (no jump: set before paint).
const placeWhen = () => {
  const box = document.querySelector('.wnScroll');
  if (!box || !box.firstElementChild?.offsetWidth) return;
  const wide = box.firstElementChild.getBoundingClientRect().width;
  const today = Number(box.dataset.today), picked = Number(box.dataset.picked);
  if (view.whenTo) { view.whenScroll = Math.max(0, today + daysBetween(todayIso(), view.whenTo) - 3); view.whenTo = null; } /* opened on a day that has been: it stands in the middle */
  box.scrollLeft = Math.round((view.whenScroll ?? (picked - today > 6 ? picked - 3 : today)) * wide);
  const placed = box.scrollLeft;
  drawSides(sidesOf(box));
  box.addEventListener('scroll', () => { if (view.whenScroll !== null && view.whenScroll !== undefined || Math.abs(box.scrollLeft - placed) > 2) view.whenScroll = box.scrollLeft / wide; }, { passive: true });
};

// The last Exodia hit this device has shown the animation for.
let hitSeen = null;
const seenHit = (date) => {
  if (date) hitSeen = date;
  try {
    if (date) localStorage.setItem('exodia.hitSeen', date);
    hitSeen = localStorage.getItem('exodia.hitSeen') || hitSeen;
  } catch {
    // private mode: remembered until the app closes
  }
  return hitSeen;
};

// The friends list in the menu fades at the top once it's scrolled down (it always fades at the bottom).
document.addEventListener('scroll', (event) => { const box = event.target; if (box?.classList?.contains('fxScroll')) box.classList.toggle('up', box.scrollTop > 2); }, { capture: true, passive: true });

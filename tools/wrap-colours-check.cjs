// The body's colours in the Wrapped (Marcus, 29 Dec: "color on anatomy during Wrapped looks wrong, shoulders gray"): on a log where the shoulders only
// come in November and the first weeks are light, no muscle you have a level in is ever without colour, or a Beginner when you are Intermediate or
// more today; every colour only rises from scene to scene; and at the end it is the anatomy page's own. Somebody who really is new stays one.
//   sh tools/with-server.sh node tools/wrap-colours-check.cjs
const { chromium } = require('playwright'); let fails = 0; const say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : JSON.stringify(more)?.slice(0, 900)); };
const T0 = Date.parse('2026-12-28T14:30:00+01:00'), iso = (back) => new Date(T0 - back * 86400000).toISOString().slice(0, 10), set = (name, kg, reps = '5') => ({ name, sets: [{ kg: String(kg), reps }] });
const logs = {
  late: [...Array.from({ length: 6 }, (_, at) => ({ date: iso(400 - at * 6), exercises: [set('Squat', 60), set('Bench Press', 90)] })), ...Array.from({ length: 28 }, (_, at) => ({ date: iso(57 - at * 2), exercises: [set('Squat', 130 + at), set('Bench Press', 105 + at), ...(at > 3 ? [set('Overhead Press', 60 + at), set('Lateral Raise', 14, '10')] : []), ...(at > 6 ? [set('Deadlift', 170 + at * 2), set('Barbell Curl', 45)] : [])] }))],
  fresh: Array.from({ length: 30 }, (_, at) => ({ date: iso(120 - at * 4), exercises: [set('Squat', 40 + at * 1.6), set('Bench Press', 32 + at * 1.2), set('Deadlift', 50 + at * 1.8)] }))
};
(async () => {
  const browser = await chromium.launch(); for (const [name, sessions] of Object.entries(logs)) {
    const context = await browser.newContext({ viewport: { width: 393, height: 852 }, serviceWorkers: 'block', timezoneId: 'Europe/Stockholm' }), page = await context.newPage(); await page.clock.install({ time: new Date(T0) }); await page.clock.resume();
    await context.addInitScript((data) => localStorage.setItem('exodia.v1', data), JSON.stringify({ version: 1, deviceId: 'colours', name: 'Colour test', started: true, bests: {}, log: [], sessions, visits: { [iso(300)]: { place: 'Hall', minutes: 60 } }, body: { kg: 84, cm: 182, sex: 'male', birth: 1992 } }));
    await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"admin":true,"cursor":1,"sessions":[],"meta":null}' })); await page.goto(`${process.env.BASE}/#/`); await page.waitForFunction('window.__exodiaBooted && typeof wrapHold === "function"');
    const out = await page.evaluate(() => {
      const year = wrapYear(), rank = (level) => TIER_RANK[tierOf(level || 0)?.[2]] || 0, last = growDays().at(-1), today = muscleLevels(), parts = ['open', 'year', 'friends', 'mind', 'locked', 'levels', 'last'], days = [...wrapDays(year)], was = {}, wrong = [], first = {};
      const mine = { year, scenes: parts.map((part) => ({ part })), at: 0 }, look = (where, iso) => { const { muscles } = growPerson(iso); for (const [key] of MUSCLES) { const { level, color } = muscles[key], now = rank(level); first[key] ??= now; if (today[key] && (!color || !now)) wrong.push(['no colour', key, where]); if (rank(today[key]) >= 3 && now < 2) wrong.push(['a Beginner', key, where]); if (now < (was[key] || 0)) wrong.push(['goes down', key, where]); was[key] = now; } };
      let ups; for (const [at, part] of parts.entries()) { if (!at) continue; brief = mine; mine.at = at; wrapHold(mine); if (part === 'year') for (const iso of [year.from, ...days].filter((iso) => growDays().includes(iso))) look(`year ${iso}`, iso); else if (part === 'levels') { ups = wrapLevels(year); look('levels', last); for (const { key } of ups) { const before = rank(growPerson(last).muscles[key].level); mine.held.go(key); if (rank(growPerson(last).muscles[key].level) <= before) wrong.push(['no step', key]); look(`up ${key}`, last); } } else look(part, last); }
      const end = MUSCLES.filter(([key]) => (growPerson(last).muscles[key].color || null) !== (strengthColour(key, today[key]) || null)).map(([key]) => key); brief = null;
      return { wrong: wrong.slice(0, 8), end, first, today: Object.fromEntries(MUSCLES.map(([key]) => [key, rank(today[key])])), ups: ups.map(({ key, was, tier }) => `${key} ${was} ${tier[1]}`) };
    });
    say(!out.wrong.length, `${name}: every muscle in its own colour from the first picture, only ever up`, out); say(!out.end.length, `${name}: at the end the anatomy page's own`, out.end); console.log(JSON.stringify([out.first, out.today, out.ups]));
    if (name === 'fresh') say(out.ups.some((one) => / Beginner Novice/.test(one)), 'fresh: a real Beginner goes up from Beginner', out.ups); else say(out.first.shoulders >= 2 && out.today.shoulders >= 2, 'late: the shoulders have their first known level before they are logged', out);
    await context.close();
  }
  await browser.close(); console.log(fails ? `${fails} wrong` : 'The Wrapped\'s colours are right'); process.exit(fails ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });

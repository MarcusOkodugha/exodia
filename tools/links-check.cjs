// Only notes that really belong together are linked (Marcus, 27 Dec: "Just because they're the same category don't mean they're linked"):
// about the same thing, in one part of the mind or in two, or one came from the other. Every note here is made up.
//   sh tools/with-server.sh node tools/links-check.cjs      (PRINT=1 shows every link there is)
const { chromium } = require('playwright');
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails++; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, more); };
const NOTES = {
  heli: ['work', 'Research how to acquire a helicopter'], heli2: ['work', 'What a used helicopter costs to run per hour'], heliDo: ['todo', 'Call the flying school about a helicopter licence'],
  sauna: ['ideas', 'A sauna on wheels you can rent for a weekend'], saunaDo: ['todo', 'Ask the bank about a loan for the sauna'],
  flowers: ['todo', 'Buy flowers for Sara'], tulips: ['people', 'Sara loves tulips, never roses'], saraJob: ['people', 'Sara starts her new job in March'], tulipsDo: ['todo', 'Order tulips before Friday'],
  roof: ['work', 'The garage roof leaks when it rains'], roofDo: ['todo', 'Get a price for the garage roof'],
  deck: ['work', 'Finish the slides for the board'], budget: ['work', 'Send the budget numbers to finance'], exoColour: ['work', 'Exodia: softer colours on the map', 'Exodia'], exoVoice: ['work', 'Exodia: talk to it from the lock screen', 'Exodia'],
  ramen: ['finds', 'Great ramen restaurant in Hornstull'], pizza: ['finds', 'Pizza restaurant in Hornstull with a garden'], sleepCast: ['finds', 'Podcast about sleep and light'], warCast: ['finds', 'Podcast about the Roman empire'],
  kneeA: ['training', 'Left knee hurts after squats'], shoulderA: ['training', 'Shoulder feels better after stretching'], walk: ['thoughts', 'Long walks clear the head'], calm: ['thoughts', 'I feel calm when the phone is in another room'],
  passport: ['todo', 'Renew the passport'], milk: ['todo', 'Buy milk and coffee'], watchA: ['todo', 'Watch the new Dune movie'], watchB: ['todo', 'Watch a movie about chess'],
  barn: ['ideas', 'Bygga om ladan till en verkstad'], barnDo: ['todo', 'Ring snickaren om ladan']
};
const LINKED = [['heli', 'heli2'], ['heli', 'heliDo'], ['sauna', 'saunaDo'], ['tulips', 'tulipsDo'], ['roof', 'roofDo'], ['barn', 'barnDo'], ['child', 'deck'],
  ['exoColour', 'exoVoice'] /* both say Exodia: tied by themselves (Marcus, 28 Dec: "Why don't these with Exodia get connected by themselves?") */];
const run = async () => {
  const browser = await chromium.launch(), context = await browser.newContext({ viewport: { width: 393, height: 852 }, serviceWorkers: 'block' }), page = await context.newPage();
  page.on('pageerror', (error) => say(false, `error: ${error.message}`));
  await context.addInitScript(() => { localStorage.setItem('exodia.v1', JSON.stringify({ version: 1, deviceId: 'links-check', name: 'Links test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }] })); localStorage.setItem('exodia.highlightsSeen', 'x'); });
  await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  await page.goto(`${process.env.BASE}/#/`);
  await page.waitForFunction("typeof notes !== 'undefined' && notesOn()", null, { timeout: 30000 });
  const out = await page.evaluate(async (all) => {
    openNotes();
    const set = (some) => { notes.splice(0, notes.length, ...Object.entries(some).map(([id, [place, text, project = '']], i) => ({ id, place, text, project, at: Date.now() - i * 36e5, moved: true, date: '2026-01-05', time: '10:00' }))); saveNotes(); };
    set(all); notes.push({ id: 'child', place: 'todo', text: 'Ask Lisa', under: 'deck', at: Date.now() - 1e9, date: '2026-01-05', time: '10:00' }); saveNotes();
    const early = notePairs().map((pair) => pair.slice().sort().join());
    for (let i = 0; i < 100 && !wordRank().size; i += 1) await new Promise((done) => setTimeout(done, 100));
    const late = notePairs().map((pair) => pair.slice().sort().join()), ranked = wordRank().size;
    const rows = noteLinks(notes.find((one) => one.id === 'heli')).map((one) => one.id).sort();
    /* the words of a note change: its link goes */
    const heliDo = notes.find((one) => one.id === 'heliDo'); heliDo.text = 'Call the dentist'; saveNotes(); const after = noteLinks(notes.find((one) => one.id === 'heli')).map((one) => one.id); heliDo.text = all.heliDo[1]; saveNotes();
    /* three years of notes: how long the links take */
    const many = {}; for (let i = 0; i < 1200; i += 1) many[`m${i}`] = [['work', 'todo', 'ideas', 'finds'][i % 4], `${Object.values(all)[i % Object.keys(all).length][1]} ${WORDS_EN.split(' ')[1200 + i * 7 % 6000]} ${i}`];
    set(many); const from = performance.now(); notePairs(); const first = performance.now() - from; saveNotes(); const again = performance.now(); notePairs();
    return { early, late, ranked, rows, after, first, again: performance.now() - again };
  }, NOTES);
  if (process.env.PRINT) for (const pair of out.late) console.log(pair.split(',').map((id) => NOTES[id]?.[1] || id).join('   <>   '));
  const right = LINKED.map((pair) => pair.slice().sort().join()), maybe = ['heli2,heliDo', 'flowers,tulips'];
  say(out.ranked > 10000, 'the word list is there');
  for (const pair of right) say(out.late.includes(pair), `linked: ${pair}`);
  for (const pair of out.late) say(right.includes(pair) || maybe.includes(pair), `nothing linked that has nothing to do with each other: ${pair}`);
  say(out.early.every((pair) => out.late.includes(pair)), 'no link comes first and goes away once the word list is there', out.early.filter((pair) => !out.late.includes(pair)).join(' '));
  say(out.early.includes('child,deck'), 'a note that came from another is always linked');
  say(out.rows.join() === 'heli2,heliDo', 'the rows under a note are the same links', out.rows.join());
  say(out.after.join() === 'heli2', 'other words, other links', out.after.join());
  say(out.again < 400, 'quick with 1,200 notes', `${Math.round(out.first)} and ${Math.round(out.again)} ms`);
  await browser.close();
};
run().then(() => { console.log(fails ? `Links: ${fails} wrong` : 'Links: all right'); process.exit(fails ? 1 : 0); }, (error) => { console.log('FAIL', error.message); process.exit(1); });

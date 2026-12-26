// The mind's eight places (Marcus, 25 and 26 Dec): the zones on both halves have the very same shapes, a note lands where the rule
// says (to do, idea, body, project, the past, then the words weighed), and when the notes were sorted again those you placed stayed.
//   sh tools/with-server.sh node tools/zones-check.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails++; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, more); };
{ /* every dot has its twin on the other half, in the part that lies there */
  const file = fs.readFileSync(path.join(__dirname, '../public/models/brain-dust.bin')), [nv, ni, dots] = [4, 8, 12].map((at) => file.readUInt32LE(at)), size = file.readFloatLE(28), mid = file.readFloatLE(16), from = 32 + nv * 6, parts = from + dots * 6 + ni * 2 + nv * 3 + dots * 3 + nv * 2, TWIN = [3, 4, 5, 0, 1, 2, 6, 7], count = new Array(9).fill(0); let odd = 0;
  const place = (dot, axis) => file.readInt16LE(from + dot * 6 + axis * 2) / 32767 * size + (axis ? 0 : mid), part = (dot) => file[parts + dot] % 8;
  for (let dot = 0; dot < dots; dot += 2) { count[part(dot)]++; count[part(dot + 1)]++; if (Math.abs(place(dot, 0) + place(dot + 1, 0)) > 1e-5 || Math.abs(place(dot, 1) - place(dot + 1, 1)) > 1e-5 || Math.abs(place(dot, 2) - place(dot + 1, 2)) > 1e-5 || TWIN[part(dot)] !== part(dot + 1)) odd++; }
  say(odd === 0, 'both halves have the same shapes', `${odd} of ${dots / 2} dots without a twin`); say(count.slice(0, 8).every((one) => one > 2000), 'all eight places have dust', count.join(' '));
}
const LANDS = { todo: ['Fix the login in Exodia', 'Exodia fix the login', 'Buy flowers for Sara', 'I need to email the landlord', 'Ring mamma', 'Watch Dune 2021'], ideas: ['What if Exodia had music', 'Idea: a small cafe', 'Exodia could light up at night'], training: ['Slept badly', 'Eat more protein', 'Left knee sore after squats', 'Sov dåligt', 'Bench felt heavy'], work: ['Exodia 3.0 roadmap', 'Budget meeting numbers'], people: ['Omar likes black coffee', "Sara's birthday 12 March 1994", 'Sara has a headache'], finds: ['Ramen place at Odenplan', 'Podcast about sleep'], memories: ['Rome with Sara, summer 2019', 'Remember when we missed the ferry', 'First day of school, 20 August 2001'], thoughts: ['Tired today', 'I feel calm'] };
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage();
  page.on('pageerror', (error) => say(false, `error: ${error.message}`));
  await page.addInitScript(() => localStorage.setItem('exodia.v1', JSON.stringify({ version: 1, deviceId: 'zones-check', name: 'Test one', started: true, bests: {}, log: [], sessions: [], body: {} })));
  await page.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
  await page.route('https://cdn.jsdelivr.net/**', (route) => route.abort());
  try {
    await page.goto(`${process.env.BASE}/#/`); await page.waitForFunction('notesOn()', null, { timeout: 20000 });
    const went = await page.evaluate((lands) => { openNotes(); return Object.entries(lands).flatMap(([want, texts]) => texts.map((text) => [text, want, sortNote(text).place])); }, LANDS);
    for (const [text, want, got] of went) say(got === want, `"${text}" lands in ${want}`, got);
    const sorted = await page.evaluate(() => {
      const make = (id, text, place, more = {}) => wholeNote({ id, text, place, at: Date.now() - 9e8, ...more }), picture = [{ id: 'f', type: 'image/png', name: 'a.png' }];
      notes.splice(0, notes.length, make('auto', 'Exodia fix the login', 'work'), make('mine', 'Fix the login in Exodia', 'work', { moved: true }), make('chosen', 'Slept badly', 'people'), make('body', 'Slept badly', 'thoughts'), make('picture', 'Picture', 'finds', { files: picture }), make('project', 'What if sand moved', 'work', { project: 'Exodia', moved: true }), make('calm', 'Calm', 'thoughts'));
      view.brainNotes = notes; localStorage.removeItem(`exodia.notes.zones.${openedFor}`); rezone();
      const sent = noteToSend(notes[4]);
      return { places: notes.map((note) => note.place).join(' '), sent: sent.place, back: noteArrived(sent).place, lost: BRAIN_PARTS[partOf('nowhere')].id, same: BRAIN_PARTS.every((part) => placeOf(part.id).name === part.name && placeOf(part.id).colour === part.color) };
    });
    say(sorted.places === 'todo work people training memories ideas thoughts', 'sorted again: Exodia\'s own move, yours stay', sorted.places);
    say(sorted.sent === 'thoughts' && sorted.back === 'memories', 'an older version on another device gets a place it knows', JSON.stringify(sorted)); say(sorted.lost === 'thoughts' && sorted.same, 'the list and the brain say the same', JSON.stringify(sorted));
  } catch (error) { say(false, `stopped: ${error.message.slice(0, 200)}`); }
  await browser.close();
  console.log(fails ? `Zones check: ${fails} things are wrong.` : 'Zones check passed: the halves match and every note lands where the rule says.');
  process.exit(fails ? 1 : 0);
})();

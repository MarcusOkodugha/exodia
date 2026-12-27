// The brain's zones: every kind of note in one direction (Marcus, 26 Dec: "you only need to look in one direction to find all the things
// about that category. Only the symmetrical one, like maybe projects can be big in the center"), so what is in the middle has both sides
// and the rest one; each with its own colour and brain part; you come in looking at Projects and the button takes you back there. New notes where the rule
// says (something to do, an idea, my body, a project, a person, a thing or a place, else a thought), older notes moved once and
// never one you placed yourself.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/zones-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails++; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, more); };
// The model itself: a zone in the middle has as much on both sides, any other keeps to its own.
{ const buf = fs.readFileSync(path.join(__dirname, '../public/models/brain-dust.bin')), [nv, ni, nd] = [4, 8, 12].map((o) => buf.readUInt32LE(o)), size = buf.readFloatLE(28), midX = buf.readFloatLE(16), kinds = 32 + nv * 6 + nd * 6 + ni * 2 + nv * 3 + nd * 3 + nv * 2, count = {}, left = {}, wrong = {};
  for (let i = 0; i < nd; i++) { const part = buf[kinds + i] % 16, x = buf.readInt16LE(32 + nv * 6 + i * 6) / 32767 * size + midX; count[part] = (count[part] || 0) + 1; if (x > 0) left[part] = (left[part] || 0) + 1; if (([1, 3, 7].includes(part) && x < 0) || ([2, 4].includes(part) && x > 0)) wrong[part] = 1; }
  say(!Object.keys(wrong).length, 'every zone keeps to its own side', JSON.stringify(wrong));
  for (const [one, two] of [[1, 2], [3, 4]]) say(Math.abs(count[one] / count[two] - 1) < 0.05, `zones ${one} and ${two} are equally large`, JSON.stringify(count));
  for (const one of [0, 5, 6]) say(Math.abs(left[one] / count[one] - 0.5) < 0.05, `zone ${one} is in the middle`, `${left[one]} of ${count[one]}`);
  say(count[6] > 1000 && count[7] > 1000, 'Movement and Memories are there', JSON.stringify(count)); }
const CASES = [['Fix the login in Exodia', 'todo'], ['Buy milk', 'todo'], ['Exodia: fix the login', 'todo'], ['Idea for Exodia, a quiet Sunday page', 'ideas'], ['What if Exodia had music', 'ideas'], ['Exodia: the colours look good now', 'work'], ['Client meeting about the budget', 'work'],
  ['Slept badly', 'training'], ['Sov dåligt i natt', 'training'], ['Ate two eggs and bread', 'training'], ['Knees sore after squats', 'training'], ['Sara loves tulips', 'people'], ['Good ramen place', 'finds'], ['Ate the best ramen at Odenplan', 'finds'],
  ['Remember when we swam in the lake', 'memories'], ['När jag var liten bodde vi vid havet', 'memories'], ['The house by the sea, summer 2009', 'memories'], ['Remember to call the bank', 'todo'], ['Worried about the move', 'thoughts'], ['The light was nice today', 'thoughts']];
const OLD = [{ id: 'a', text: 'Fix the lamp', place: 'work' }, { id: 'b', text: 'Fix the bike', place: 'work', moved: true }, { id: 'c', text: 'Slept nine hours', place: 'thoughts' }, { id: 'd', text: 'Something quiet', place: 'finds' }, { id: 'e', text: 'Picture', place: 'finds', files: [{ id: 'f1', name: 'x.jpg', type: 'image/jpeg', w: 10, h: 10 }] }, { id: 'f', text: 'Slept well', place: 'thoughts', locked: true }, { id: 'letter-1', text: 'Buy a lamp', place: 'finds' }];
const WANT = { a: 'todo', b: 'work', c: 'training', d: 'finds', e: 'memories', f: 'training', 'letter-1': 'finds' };
const LOG = JSON.stringify({ version: 1, deviceId: 'zones-check', name: 'Zones test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  for (const wide of SHOTS ? [393, 1440] : [393]) {
    const context = await browser.newContext({ viewport: { width: wide, height: wide === 393 ? 852 : 900 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: wide === 393, isMobile: wide === 393, serviceWorkers: 'block' }), page = await context.newPage();
    page.on('pageerror', (error) => say(false, `error: ${error.message}`));
    await context.addInitScript(([data]) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); }, [LOG]);
    await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
    if (THREE) await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
    await page.goto(`${process.env.BASE}/#/`);
    await page.waitForFunction("typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 40000 });
    const places = await page.evaluate((old) => { localStorage.setItem(NOTES_KEY(), old); localStorage.removeItem(ZONES_KEY()); openedFor = null; openNotes(); return Object.fromEntries(notes.map((note) => [note.id, note.place])); }, JSON.stringify(OLD.map((note, i) => ({ date: '2026-01-05', time: '10:00', at: 1767600000000 - i, ...note }))));
    for (const [id, place] of Object.entries(WANT)) say(places[id] === place, `older note ${id} is in ${place}`, places[id]);
    const kept = await page.evaluate(() => { const one = notes.find((note) => note.id === 'a'); one.place = 'work'; saveNotes(); openedFor = null; openNotes(); return notes.find((note) => note.id === 'a').place; });
    say(kept === 'work', 'it is done once: a note moved later stays');
    const sorted = await page.evaluate((cases) => cases.map(([text]) => { const note = addNote(text, { onDay: false }); return note.place; }), CASES);
    CASES.forEach(([text, place], i) => say(sorted[i] === place, `"${text}" goes to ${place}`, sorted[i]));
    const trip = await page.evaluate(() => { const sent = noteToSend({ id: 'zone1', place: 'memories', text: 'Example' }); return [sent.place, noteArrived(sent).place, 'zone' in noteArrived(sent), noteToSend({ ...sent, place: 'finds' }).zone, noteArrived({ place: 'thoughts' }).place]; });
    say(JSON.stringify(trip) === JSON.stringify(['thoughts', 'memories', false, null, 'thoughts']), 'a memory travels so an older version still shows it', JSON.stringify(trip));
    const calm = async (ms = 1500) => { await page.waitForTimeout(200); await page.waitForFunction('!veilBusy', null, { timeout: 30000 }); await page.waitForTimeout(ms); };
    await page.evaluate(() => { notes.forEach((note) => { note.locked = false; }); saveNotes(); });
    /* what flows down the cord comes out of the cerebellum, with no gap on the way (Marcus, 26 Dec: "like the neurons are coming from a source") */
    const gap = await page.evaluate(() => { const { made } = body3d.brainMade(), { data, width, height } = made.NU.uPath.value.image, at = (row, i) => [0, 1, 2].map((m) => data[(row * width + i) * 4 + m]), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), dots = made.grain.geometry.getAttribute('position').array, kind = made.grain.geometry.getAttribute('aR').array, green = [];
      for (let i = 0; i < kind.length; i++) if (Math.floor(kind[i]) % 16 === 6) green.push([dots[i * 3], dots[i * 3 + 1], dots[i * 3 + 2]]);
      let cords = 0, away = 0, step = 0; for (let row = 0; row < height; row++) { if (data[row * width * 4 + 3] !== 0) continue; cords++; away = Math.max(away, Math.min(...green.map((one) => far(one, at(row, 0))))); for (let i = 1; i < width; i++) step = Math.max(step, far(at(row, i), at(row, i - 1))); } return { cords, away, step }; });
    say(gap.cords === 60 && gap.away < 0.003 && gap.step < 0.025, 'the cord flows out of the cerebellum without a gap', JSON.stringify(gap));
    if (SHOTS) { await page.waitForTimeout(3000); await page.screenshot({ path: `${SHOTS}/${wide}-home.png` }); }
    await page.evaluate('brainOpen()'); await calm(2500);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${wide}-all.png` });
    for (let part = 0; part < 8; part++) {
      await page.evaluate((sel) => brainGo({ sel, note: null }), part); await calm(SHOTS ? 2200 : 500);
      const { sel, count, head } = await page.evaluate(() => ({ sel: body3d.brainState().sel, count: BRAIN_PARTS.length, head: document.querySelector('.brainList').textContent.includes(document.querySelector('.brainOne nav') ? partSaid(view.brain.sel) : BRAIN_PARTS[view.brain.sel].latin) }));
      say(sel === part && count === 8 && head, `part ${part} lights up with its name`);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${wide}-part${part}.png` });
    }
    await page.evaluate('brainGo({ sel: null, note: null }); insideOpen()'); await page.waitForFunction('inside?.frame', null, { timeout: 40000 }); await calm();
    const names = await page.evaluate(() => { const out = {}; for (const one of inside.list) if (!one.note) (out[one.name] ||= []).push(Math.sign(Math.round(one.at[0] * 1000))); return out; });
    say(JSON.stringify(names) === JSON.stringify({ Projects: [0], 'To do': [1], Ideas: [-1], Finds: [1], People: [-1], Thoughts: [0], Movement: [0], Memories: [1] }), 'inside: each name once, on its own side', JSON.stringify(names));
    const unlike = await page.evaluate(() => ['name', 'latin', 'where', 'why', 'color'].filter((key) => new Set(BRAIN_PARTS.map((part) => part[key])).size !== BRAIN_PARTS.length || BRAIN_PARTS.some((part) => !part[key])));
    const sided = await page.evaluate(() => BRAIN_PARTS.filter((part) => /\b(left|right)\b/i.test(part.latin)).map((part) => part.latin));
    say(!sided.length, 'no brain part says left or right (Marcus, 26 Dec: "why even put right and left?")', sided.join());
    say(!unlike.length, 'no two zones share a name, a brain part, a direction or a colour', unlike.join());
    /* the phone turns once around you, from wherever it pointed: every zone comes by once, Projects first (until v833 it was twice) */
    const round = await page.evaluate(async () => {
      const look = (deg) => { inside.sense.raw = phoneLooks({ alpha: 77 - deg, beta: 50, gamma: 0 }); }, wait = () => new Promise((done) => setTimeout(done, 330)), seen = {};
      inside.aimed = false; look(0); await wait(); const first = inside.view.turn;
      const facing = () => { const away = inside.list.filter((one) => !one.note).map((one) => [one.name, Math.abs(turnGap(Math.atan2(-(one.at[0] - inside.eye[0]), one.at[2] - inside.eye[2]), inside.view.turn))]); return away.filter(([, off]) => off < 0.4).map(([name]) => name); };
      const start = facing(); let was = start;
      for (let deg = 15; deg < 360; deg += 15) { look(deg); await wait(); const now = facing(); for (const name of now) if (!was.includes(name)) seen[name] = (seen[name] || 0) + 1; was = now; }
      const end = { turn: inside.view.turn }; look(200); await wait(); document.querySelector('.centreTool').click(); for (let i = 0; i < 40 && (i < 8 || Math.abs(turnGap(inside.view.turn, 0)) > 0.02); i++) await new Promise((done) => setTimeout(done, 200)); return { first, start, seen, end, back: [inside.view.turn, facing()] };
    });
    say(Math.abs(round.first) < 0.01 && round.start.join() === 'Projects', 'you come in looking at Projects, however the phone points', JSON.stringify(round));
    say(['To do', 'Ideas', 'Finds', 'People', 'Thoughts', 'Movement', 'Memories', 'Projects'].every((name) => round.seen[name] === 1), 'one turn of the phone and every zone comes by once', JSON.stringify(round.seen));
    say(Math.abs(Math.atan2(Math.sin(round.back[0]), Math.cos(round.back[0]))) < 0.03 && round.back[1].join() === 'Projects', 'the button takes you back to Projects', JSON.stringify(round.back));
    await page.evaluate(() => { inside.sense.raw = null; }); await page.waitForTimeout(300);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${wide}-inside.png` });
    await context.close();
  }
  await browser.close();
  console.log(fails ? `Zones check: ${fails} problem(s)` : 'Zones check passed.');
  process.exit(fails ? 1 : 0);
})().catch((error) => { console.log(`Zones check: ${error.message}`); process.exit(1); });

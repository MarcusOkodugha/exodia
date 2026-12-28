// A name your notes share is a project, with them under it (Marcus, 28 Dec: "exodia should automatically, and you can edit manually, be the
// main, and all sub notes with exodia link to it, and one sub for songs and then all songs"): on the phone, the computer and under the mouse;
// opening, closing, moving, taking out and renaming by hand; the lines meet; his words are never changed. Every note here is made up.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/projects-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
let fails = 0; const say = (ok, what, more = '') => { if (!ok) fails++; if (!ok || process.env.SAY) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : more); };
const LOG = JSON.stringify({ version: 1, deviceId: 'projects-check', name: 'Projects test', started: true, bests: {}, log: [], sessions: [{ date: '2026-01-05', exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  await Promise.all([393, 1440].filter((wide) => !process.env.WIDE || Number(process.env.WIDE) === wide).map(async (wide) => {
    const phone = wide === 393, at = phone ? 'phone' : 'computer', context = await browser.newContext({ viewport: { width: wide, height: phone ? 852 : 900 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: phone, isMobile: phone, serviceWorkers: 'block' }), page = await context.newPage();
    page.setDefaultTimeout(20000); page.on('pageerror', (error) => say(false, `${at}, error: ${error.message}`));
    await context.addInitScript(([data]) => { localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); }, [LOG]);
    await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
    if (THREE) await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }));
    await context.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(route.request().url()) ? { launched: ['friends', 'body3d'] } : { admin: true, cursor: 1, sessions: [], meta: null }) }));
    await page.goto(`${process.env.BASE}/#/`);
    await page.waitForFunction("window.__exodiaBooted && view.isAdmin && notesOn() && typeof body3d !== 'undefined' && body3d?.brainState?.().ready", null, { timeout: 60000 });
    const wait = (ms) => page.waitForTimeout(ms), ev = (run, more) => page.evaluate(run, more);
    const notesAre = (some) => ev((some) => { const now = Date.now(); openNotes(); notes = some.map(([id, text, more = {}], i) => ({ id, place: 'work', text, at: now - (i + 1) * 60000, date: todayIso(), time: '10:00', topic: '', tags: [], moved: true, ...more })); saveNotes(); }, some);
    /* the list as it stands: "-" for each step in, a head in capitals with its count */
    const tree = (box = '.b3dList .b3dWhyIn, .b3dList .bnPage') => ev((box) => [...document.querySelector(box).children].filter((one) => one.matches('.projHead, .bnNote, .bnLinkRow')).map((one) => `${'-'.repeat(Number(one.style.getPropertyValue('--deep')) || 0)}${one.matches('.projHead') ? `${one.querySelector('b').textContent.toUpperCase()}(${one.querySelector('.num').textContent})` : one.dataset.line || one.dataset.row}`).join(' '), box);
    const open = async () => { await ev(() => { orderHere.clear(); touchHere.clear(); doneHere.clear(); brainGo({ sel: partOf('work'), note: null }); beadsNow(); }); await wait(600); };
    const is = async (what, want, box) => { const has = await tree(box); say(has === want, `${at}: ${what}`, `\n     ${has}\n     ${want}`); };
    const press = async (where) => { const one = page.locator(where).first(); await (phone ? one.tap() : one.click()); await wait(450); };
    const NOTES = [['s1', 'Exodia songs Midnight City M83'], ['s2', 'Exodia songs take on me a-ha'], ['set', 'Exodia bigger numbers on the timer'], ['by', 'Clocks by Coldplay as the music when exodia wakes me up'], ['roof', 'The garage roof leaks'], ['mark', 'Sand that moves to the song I play', { project: 'Exodia' }], ['idea', 'A lamp that shows exodia colours', { place: 'ideas' }], ['do', 'Tell Ada about Exodia', { place: 'todo' }],
      ['k1', 'Kitchen lamps over the table'], ['k2', 'Kitchen lamps by the window'], ['k3', 'Kitchen floor in oak'], ['bus', 'A bus with a sauna'], ['old', 'Exodia with a clock', { done: true }]];
    const ALL = 'EXODIA(5) -SONGS(3) --s1 --s2 --by -set -mark -IN OTHER PARTS(2) KITCHEN(3) -LAMPS(2) --k1 --k2 -k3 roof bus old';
    await notesAre(NOTES); await ev(() => { localStorage.removeItem('exodia.projects.open'); render(); brainOpen({ sel: null, note: null }); }); await wait(300); await page.waitForFunction(() => !veilBusy, null, { timeout: 30000 }); await wait(1200);
    if (!phone) { await page.locator('.brainList .muscleRow', { hasText: 'Projects' }).hover(); await wait(900); await is('the mouse on Projects shows the same', ALL, '.peekWhy[data-block="0"] .b3dWhyIn'); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'projects-hover.png') }); await page.mouse.move(400, 5); await wait(700); }
    await open(); await is('Exodia on top by itself, Songs and all songs under it, the rest', ALL);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `projects-${wide}.png`) });
    const shown = await ev(() => ['s1', 's2', 'by', 'set'].map((id) => document.querySelector(`.b3dList [data-line="${id}"] .bnWords`).innerText.trim()).join('|'));
    say(shown === 'Midnight City M83|Take on me a-ha|Clocks by Coldplay|Exodia bigger numbers on the timer', `${at}: a song's row says the song only`, shown);
    const lines = await ev(() => { const rows = [...document.querySelectorAll('.b3dList .hang')], bad = []; rows.forEach((row, i) => { const next = rows[i + 1]; for (const rail of row.querySelectorAll('.treeRail')) { const end = rail.getBoundingClientRect(), on = next && [...next.querySelectorAll('.treeRail, .treeBend')].map((one) => one.getBoundingClientRect()).find((one) => Math.abs(one.left - end.left) < 0.6); if (!on || on.top - end.bottom > 0.6) bad.push(row.dataset.line || row.dataset.row); } }); return bad; });
    say(!lines.length, `${at}: every line meets the next one`, lines);
    await press('[data-proj="exodia/songs"]'); await is('Songs closes', 'EXODIA(5) -SONGS(3) -set -mark -IN OTHER PARTS(2) KITCHEN(3) -LAMPS(2) --k1 --k2 -k3 roof bus old');
    await press('[data-proj="exodia"]'); await press('[data-proj="kitchen"]'); await is('so does a project', 'EXODIA(5) KITCHEN(3) roof bus old');
    say(await ev(() => JSON.parse(localStorage.getItem('exodia.projects.open')).exodia === false), `${at}: and stays so the next time`);
    await ev(() => brainGo({ sel: partOf('work'), note: 's2', inList: true })); await wait(600); await is('a note you go to in a closed one is there', 'EXODIA(5) -SONGS(3) --s2 KITCHEN(3) roof bus old');
    await open(); await press('[data-proj="exodia"]'); await press('[data-proj="kitchen"]'); await press('[data-proj="exodia/songs"]'); await press('[data-proj="exodia/~"]'); await is('open again, also what lives elsewhere', ALL.replace('PARTS(2)', 'PARTS(2) --idea --do'));
    await press('[data-proj="exodia/~"]');
    /* his own words come back when he writes in it */
    await press('.b3dList [data-line="s1"] .bnShort'); say(await ev(() => document.activeElement.dataset.text === 's1' && document.activeElement.innerText.trim() === 'Exodia songs Midnight City M83'), `${at}: a tap on a song opens your own words`, await ev(() => document.activeElement.outerHTML.slice(0, 200)));
    await press('.bnTools [data-note-move]'); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `projects-move-${wide}.png`) }); await press('.hangPlaces [data-to=""]'); await open(); await is('taken out by hand', ALL.replace('--s1 ', '').replace('(5)', '(4)').replace('SONGS(3)', 'SONGS(2)').replace('k3 roof', 'k3 s1 roof'));
    say(await ev(() => notes.find((one) => one.id === 's1').text === 'Exodia songs Midnight City M83'), `${at}: your words are untouched`);
    await ev(() => { projHang(notes.find((one) => one.id === 's1'), 'exodia/songs'); projHang(notes.find((one) => one.id === 'roof'), 'kitchen'); }); await open(); await is('and put under another by hand', ALL.replace('KITCHEN(3)', 'KITCHEN(4)').replace('-k3 roof', '-roof -k3'));
    await press('[data-proj-name="exodia/songs"]'); await page.fill('.projField', 'Music'); await page.keyboard.press('Enter'); await wait(400); await notesAreMore(); await open(); await is('renamed, also for a new one', ALL.replace('SONGS(3) --s1', 'MUSIC(4) --new --s1').replace('EXODIA(5)', 'EXODIA(6)').replace('KITCHEN(3)', 'KITCHEN(4)').replace('-k3 roof', '-roof -k3'));
    async function notesAreMore() { await ev(() => { notes.unshift({ id: 'new', place: 'work', text: 'Exodia songs Yellow Coldplay', at: Date.now(), tags: [], topic: '' }); saveNotes(); }); }
    /* every song, wherever it landed and whatever it starts with (Marcus, 28 Dec: "why songs not linked") */
    await notesAre([['s1', 'Exodia songs Midnight City M83'], ['lone', 'Song Clocks by Coldplay'], ['th', 'Song: Viva la Vida', { place: 'thoughts' }], ['todo', 'Listen to Fix You by Coldplay', { place: 'todo' }], ['set', 'Exodia bigger numbers'], ['out', 'Song Yellow by Coldplay', { hang: '' }], ['oak', 'Oak floor in the hall', { place: 'thoughts' }]]); await open();
    await is('a song without the name, and one in another part, stand under Songs too', 'EXODIA(5) -SONGS(4) --s1 --lone --th --todo -set out');
    say(await ev(() => { const pairs = notePairs().map((pair) => [...pair].sort().join()); return [['s1', 'lone'], ['lone', 'th'], ['th', 'todo']].every((pair) => pairs.includes(pair.sort().join())); }), `${at}: a line from each song to the next in the brain`);
    say(!await page.locator('.b3dList [data-line="lone"] .bnLinkRow:visible').count(), `${at}: a closed song under Songs doesn't say the others again`);
    for (const id of ['s1', 'th']) { await ev((id) => brainGo({ sel: partOf(notes.find((one) => one.id === id).place), note: id, inList: true }), id); await wait(600); const has = await ev((id) => [...document.querySelectorAll(`.b3dList [data-line="${id}"] .bnLinkRow [data-note-link]`)].filter((one) => one.offsetHeight).map((one) => one.dataset.noteLink), id); say(['s1', 'lone', 'th', 'todo'].every((one) => one === id || has.includes(one)) && !has.includes('out') && !has.includes('oak'), `${at}: an open song shows the other songs (${id})`, has); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `songs-${id}-${wide}.png`) }); }
    await press('.b3dList [data-line="th"] [data-note-link="lone"]'); say(await ev(() => view.brain.note) === 'lone', `${at}: a tap on one goes there`);
    await ev(() => brainGo({ sel: null, note: null })); await wait(600); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `songs-newest-${wide}.png`) }); await open(); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `songs-list-${wide}.png`) });
    const loose = await ev(() => ['Track my sleep', 'Music festival in June', 'Song for dad', 'Songs', 'Add the settings by Friday', 'Add Settings by Friday to exodia', 'Exodia music page needs a pause', 'Dinner by Ada'].filter((text) => songIn({ text, tags: [] }) !== null)); say(!loose.length, `${at}: these are no songs`, loose);
    const songs = await ev(() => ['Play Viva la Vida by Coldplay in exodia', 'Listen to Fix You by Coldplay', 'Song for Exodia: Halo', 'Exodia wake up song: Stronger', 'https://open.spotify.com/track/abc'].map((text) => songIn({ text, tags: [] })).join('|')); say(songs === 'Viva la Vida by Coldplay|Fix You by Coldplay|Halo|Stronger|', `${at}: these are`, songs);
    const no = await ev(() => ['Exodia songs should follow the sand', 'Sand that moves to the song I play', 'Exodia song ideas', 'Stand by me', 'Exodia made by Ada Berg with music'].filter((text) => songOf(text, 'exodia'))); say(!no.length, `${at}: not everything with a song in it is a song`, no);
    say(await ev(() => { const note = wholeNote({ id: 'q', place: 'work', text: 'Exodia songs Yellow', at: Date.now(), offers: { songs: 'song' } }); return offerIn(note)?.word !== 'songs'; }), `${at}: "songs" is never offered as "song"`);
    const ms = await ev(() => { notes = Array.from({ length: 1200 }, (_, i) => wholeNote({ id: `m${i}`, place: i % 3 ? 'work' : 'ideas', text: `${i % 2 ? 'Exodia songs' : 'Garden'} number ${i} ${['blue', 'red', 'oak'][i % 3]}`, at: Date.now() - i * 6e4 })); saveNotes(); const from = performance.now(); projRows(); const one = performance.now() - from; mindSeen(); const two = performance.now(); projRows(); return [one, performance.now() - two]; });
    say(ms[0] < 150 && ms[1] < 40, `${at}: quick with 1,200 notes`, ms); if (process.env.SAY) console.log(ms);
    await context.close();
  }));
  await browser.close(); console.log(fails ? `Projects: ${fails} wrong` : 'Projects: all right'); process.exit(fails ? 1 : 0);
})().catch((error) => { console.log('FAIL', error.message); process.exit(1); });

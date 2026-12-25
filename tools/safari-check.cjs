// The most used taps in Safari's own engine, with a real touch (Marcus, 23 Dec: v782 had only been tried in Chrome dressed as an iPhone).
// The cloud can't download Playwright's Safari, so this drives WebKitGTK (from Ubuntu, installed here when missing) over WebDriver, with
// the iPhone's name and Safari's switch turned on. Same engine as an iPhone, not the same finger: how iOS itself hands out a tap, its
// keyboard, vibrations, the camera, the mic's question and the Home Screen app are proven only on a phone.
// Use: sh tools/with-server.sh node tools/safari-check.cjs
const { spawn, execSync } = require('child_process');
const fs = require('fs');
const BASE = process.env.BASE, PORT = 4400 + (process.pid % 500), SCREEN = `:${100 + (process.pid % 400)}`;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const BROWSER = '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', has = () => fs.existsSync(BROWSER) && fs.existsSync('/usr/bin/WebKitWebDriver') && fs.existsSync('/usr/bin/Xvfb');
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1';
const iso = (back) => { const day = new Date(Date.now() - back * 86400000); return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`; };
const lift = (name, kg, count) => ({ name, sets: Array.from({ length: count }, () => ({ kg: String(kg), reps: '5' })) });
const stateOf = (name) => JSON.stringify({ version: 1, deviceId: 'safari', name, started: true, bests: {}, log: [], body: { kg: 90, sex: 'male', cm: 185, age: 30 }, sessions: [{ date: iso(0), exercises: [lift('Bench Press', 100, 1), lift('Squat', 140, 1)] }, ...Array.from({ length: 12 }, (_, index) => ({ date: iso(2 + index * 2), exercises: [lift('Bench Press', 95, 3), lift('Squat', 130, 3), lift('Deadlift', 170, 2)] }))] });
class Fail extends Error {}
const is = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Fail(`${what}: ${JSON.stringify(got)}, should be ${JSON.stringify(want)}`); };
(async () => {
  if (!has() && fs.existsSync('/usr/bin/apt-get')) { try { execSync('(apt-get update -qq; apt-get install -y -qq webkit2gtk-driver xvfb) >/dev/null 2>&1', { shell: '/bin/sh' }); } catch { /* said below */ } }
  if (!has()) { console.log('FAIL Safari\'s engine is missing here, so nothing was tested in it: apt-get install webkit2gtk-driver xvfb (Linux only)'); process.exit(1); }
  const env = { ...process.env, DISPLAY: SCREEN, GDK_BACKEND: 'x11', WEBKIT_DISABLE_COMPOSITING_MODE: '1', NO_AT_BRIDGE: '1' };
  for (const key of Object.keys(env)) if (/proxy/i.test(key)) delete env[key];
  const screen = spawn('Xvfb', [SCREEN, '-screen', '0', '1000x1000x24'], { stdio: 'ignore' }); await wait(600);
  const driver = spawn('WebKitWebDriver', [`--port=${PORT}`], { env, stdio: 'ignore', detached: true }); await wait(700);
  const ask = async (method, where, body) => { const reply = await fetch(`http://127.0.0.1:${PORT}${where}`, { method, body: method === 'POST' ? JSON.stringify(body || {}) : undefined, signal: AbortSignal.timeout(20000) }), { value } = await reply.json(); if (value?.error) throw new Error(`${value.error}: ${value.message}`); return value; };
  let failed = 0, session = '';
  try {
    const made = await ask('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'MiniBrowser', 'webkitgtk:browserOptions': { binary: BROWSER, args: ['--automation', '--features=+SwitchControl', `--user-agent=${IPHONE}`] } } } });
    session = `/session/${made.sessionId}`;
    await ask('POST', `${session}/window/rect`, { width: 430, height: 930 });
    const js = (run, ...args) => ask('POST', `${session}/execute/sync`, { script: `return (${run}).apply(null, arguments)`, args });
    const open = async (name, hash = '#/') => {
      await ask('POST', `${session}/url`, { url: `${BASE}/changes.json` });
      await js(function (data) { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'hands,instant,paste,seethrough'); localStorage.setItem('exodia.bodyAsked', '1'); }, stateOf(name));
      await ask('POST', `${session}/url`, { url: `${BASE}/${hash}` });
      for (let count = 0; count < 60 && !await js(function () { return Boolean(window.__exodiaBooted && document.querySelector('.page')); }); count += 1) await wait(100);
      await wait(700);
      await js(function () { window.errors = []; addEventListener('error', (event) => errors.push(event.message)); });
    };
    const tap = async (selector, times = 1, gap = 90) => {
      const where = () => js(function (sel) { const one = [...document.querySelectorAll(sel)].find((item) => item.getClientRects().length); if (!one) return null; if (!one.closest('.dock, header')) one.scrollIntoView({ block: 'center' }); const box = one.getBoundingClientRect(); return [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)]; }, selector);
      let at = await where(); for (let count = 0; count < 15; count += 1) { await wait(100); const now = await where(); if (String(now) === String(at)) break; at = now; } /* until it lies still */
      if (!at) throw new Fail(`no ${selector} on the page`);
      await wait(120);
      for (let count = 0; count < times; count += 1) { await ask('POST', `${session}/actions`, { actions: [{ type: 'pointer', id: 'finger', parameters: { pointerType: 'touch' }, actions: [{ type: 'pointerMove', duration: 0, x: at[0], y: at[1] }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 50 }, { type: 'pointerUp', button: 0 }] }] }); await wait(gap); }
      await wait(350);
    };
    const type = (text) => ask('POST', `${session}/actions`, { actions: [{ type: 'key', id: 'keys', actions: [...text].flatMap((value) => [{ type: 'keyDown', value }, { type: 'keyUp', value }]) }] });
    const today = () => js(function () { return state.sessions.find((day) => day.date === todayIso()).exercises.map((one) => `${one.name} ${one.sets.length}`).join(', '); });
    const checks = [
      ['+ on a set, two fast taps (Marcus)', async () => { await open('Test one'); await tap('.rowPlus', 2); is('sets', await today(), 'Bench Press 3, Squat 1'); }],
      ['+ on a set, two fast taps (a friend)', async () => { await open('Someone'); await tap('.rowPlus', 2); is('sets', await today(), 'Bench Press 3, Squat 1'); }],
      ['A typed set logs', async () => { await open('Someone'); await tap('#draft'); await type('deadlift 200x3\uE007'); await wait(500); is('sets', await today(), 'Bench Press 1, Squat 1, Deadlift 1'); }],
      ['Quick add opens and adds a lift', async () => { await open('Someone'); await tap('[data-action="open-quick"]'); await wait(500); await tap('.quickAdd [data-action="pick"][data-name="Deadlift"]'); is('sets', (await today()).includes('Deadlift'), true); }],
      ['Menu opens, Trends opens, Strength and Recovery switch at every tap', async () => {
        await open('Test one'); await tap('[data-action="open-menu"]'); is('the menu', await js(function () { return Boolean(view.menu); }), true);
        await open('Test one'); await tap('a.iconBtn[href="#/trends"]'); is('page', await js(function () { return view.route; }), 'trends'); await wait(500);
        for (const mode of ['recovery', 'strength', 'recovery']) { await tap(`[data-action="muscle-mode"][data-mode="${mode}"]`); is('shows', await js(function () { return view.muscleMode; }), mode); }
      }],
      ['Trends range: every tap counts', async () => { await open('Test one', '#/trends'); const days = await js(function () { return [...document.querySelectorAll('[data-action="range"][data-days]')].filter((one) => one.getClientRects().length).map((one) => one.dataset.days); }); for (const day of [...new Set(days)]) { await tap(`[data-action="range"][data-days="${day}"]`); is('range', await js(function () { return String(view.range); }), day); } }],
      ['Writing in a note: Enter, a list, bigger, bold, back out (17h-write.js)', async () => {
        await open('Test one', '#/'); await js(function () { view.isAdmin = true; openNotes(); notes = [wholeNote({ id: 'w1', text: 'Groceries', place: 'todo', at: Date.now() - 9e6 })]; saveNotes(); location.hash = '#/notes'; }); await wait(900);
        await tap('#note-w1 .noteText'); is('in the note', await js(function () { return Boolean(writingIn()); }), true);
        await js(function () { pick(writingIn(), 9); }); await tap('.dock [data-write="big"]'); await type('\uE007milk\uE007- a\uE007b\uE007\uE007end'); await wait(200);
        await js(function () { pick(writingIn(), 10, 14); }); await tap('.dock [data-write="bold"]');
        const seen = await js(function () { return writingIn().innerHTML; }); await tap('.dock [data-write="done"]'); await wait(300);
        const kept = await js(function () { const note = notes.find((one) => one.id === 'w1'); return [note.text, note.look && note.look.b, note.look && note.look.h, Boolean(writingIn())]; });
        try { is('kept', kept, ['Groceries\nmilk\n- a\n- b\nend', [[10, 14]], [[0, 9]], false]); } catch (error) { throw new Fail(`${error.message} from ${seen}`); }
      }]
    ];
    for (const [name, run] of checks) {
      try { await run(); const errors = await js(function () { return window.errors || []; }); if (errors.length) throw new Fail(`page errors: ${errors.join(' | ')}`); console.log(`ok   ${name}`); } catch (error) { failed += 1; console.log(`FAIL ${name}: ${error.message.slice(0, 300)}`); }
    }
  } catch (error) { failed += 1; console.log(`FAIL Safari's engine stopped: ${error.message.slice(0, 200)}`); }
  if (session) await ask('DELETE', session).catch(() => {});
  try { process.kill(-driver.pid, 'SIGKILL'); } catch { /* gone */ } screen.kill(); /* its browser too */
  console.log(failed ? `Safari check: ${failed} failed.` : 'Safari check passed: the most used taps in Safari\'s engine.');
  process.exit(failed ? 1 : 0);
})();

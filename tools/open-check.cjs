// The brain on Home when Exodia opens (Marcus, 30 Dec: "the brain flashes, especially if I close the app completely and open it ... It lags
// and it changes direction, the spin"). From the first picture until the living figure has stood there a while: the card is never without
// its brain, and the brain only ever turns one way, also when the figure takes long to come. And when the phone takes the graphics away.
//   THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/open-check.cjs      SHOTS=<folder> keeps pictures
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const THREE = process.env.THREE_DIR, SHOTS = process.env.SHOTS;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Open check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
let fails = 0;
const say = (ok, what, more = '') => { if (!ok) fails += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`, ok ? '' : JSON.stringify(more)?.slice(0, 700)); };
const LOG = JSON.stringify({ version: 1, deviceId: 'open-check', name: 'Open test', started: true, bests: {}, log: [], sessions: [{ date: new Date(Date.now() - 864e5).toISOString().slice(0, 10), exercises: [{ name: 'Bench Press', sets: [{ kg: '90', reps: '5' }] }] }], body: { kg: 82, cm: 180, sex: 'male', birth: 1990 } });
/* what stands in the card, at every picture the page draws: how the brain is turned, and whether anything of it is there */
const WATCH = () => {
  window.seen = [];
  const look = () => {
    if (typeof headLive !== 'undefined' && document.querySelector('.brainCard')) {
      const live = document.documentElement.classList.contains('headLive'), film = headFilm?.el?.isConnected ? headFilm : null;
      const still = document.querySelector('.headStill'), stillOn = Boolean(still?.complete && still.naturalWidth && getComputedStyle(still).opacity !== '0');
      seen.push({ t: Math.round(performance.now()), kind: live ? 'live' : film ? 'film' : 'still', at: live ? body3d?.brainState().angle : film ? filmNow().at : null, stillOn, lost: Boolean(body3d?.debug.state().lost) });
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
};
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  for (const night of [true, false].filter((one) => !process.env.ONLY || process.env.ONLY === (one ? 'dark' : 'light'))) {
    const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: true, isMobile: true, reducedMotion: 'no-preference', serviceWorkers: 'allow' }), who = night ? 'dark' : 'light';
    await context.addInitScript(([data, night]) => { if (localStorage.getItem('exodia.v1')) return; localStorage.setItem('exodia.v1', data); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.bodyAsked', '1'); if (night) localStorage.setItem('exodia.cardNight', '1'); }, [LOG, night]);
    let slow = 0;
    await context.route((url) => !url.href.startsWith(process.env.BASE), (route) => route.abort());
    await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', async (route) => { await new Promise((done) => setTimeout(done, slow)); route.fulfill({ status: 200, contentType: 'application/javascript', headers: { 'Access-Control-Allow-Origin': '*' }, body: fs.readFileSync(path.join(THREE, route.request().url().split('three@0.170.0/')[1])) }); });
    await context.route('**/api/**', (route) => { const url = route.request().url(); route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/features/.test(url) ? { launched: ['friends', 'body3d'] } : /letter/.test(url) ? { letters: [] } : { admin: true, cursor: 1, sessions: [], meta: null }) }); });
    /* a computer without graphics draws slowly: here a film may have longer gaps between its pictures than on a phone */
    await context.route('**/js/22-brain-home.js', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(__dirname, '../public/js/22-brain-home.js'), 'utf8').replace('now - last > 110', 'now - last > 3000') }));
    let page = await context.newPage(); const errors = [];
    const until = (what, ms) => page.waitForFunction(what, null, { timeout: ms }).then(() => true, () => false);
    await page.goto(`${process.env.BASE}/#/`);
    say(await until("typeof headLive !== 'undefined' && headLive && Object.keys(filmsKept()).length > 0", 120000), `${who}: this phone kept its film`);
    await page.close();
    for (slow of [0, 7000]) {
      const name = `${who}, ${slow ? 'a slow start' : 'the next opening'}`;
      page = await context.newPage(); page.on('pageerror', (error) => errors.push(error.message)); await page.addInitScript(WATCH);
      await page.goto(`${process.env.BASE}/#/`);
      const shots = []; const from = Date.now(); let over = 0;
      while (Date.now() - from < 60000 && (!over || Date.now() - over < 3500)) { const share = await page.locator('.brainCard').screenshot({ timeout: 5000, animations: 'allow' }).catch(() => null); if (share) shots.push([Date.now() - from, share]); if (!over && await page.evaluate('headLive')) over = Date.now(); }
      if (SHOTS) shots.forEach(([at, one]) => fs.writeFileSync(path.join(SHOTS, `open-${who}-${slow}-${String(at).padStart(5, '0')}.png`), one));
      /* how much of the card's right side is drawn, read from the pictures themselves */
      const parts = await page.evaluate(async (all) => { const out = []; for (const one of all) { const picture = await createImageBitmap(await (await fetch(`data:image/png;base64,${one}`)).blob()), w = picture.width, h = picture.height, c = new OffscreenCanvas(w, h).getContext('2d'); c.drawImage(picture, 0, 0); const left = Math.round(w * 0.68), dots = c.getImageData(left, Math.round(h * 0.1), Math.round(w * 0.24), Math.round(h * 0.7)).data; let some = 0; for (let i = 0; i < dots.length; i += 4) if (Math.abs(dots[i] - dots[0]) + Math.abs(dots[i + 1] - dots[1]) + Math.abs(dots[i + 2] - dots[2]) > 24) some++; out.push(Math.round(some / dots.length * 400)); } return out; }, shots.map(([, one]) => one.toString('base64')));
      const seen = await page.evaluate('seen'), kinds = [...new Set(seen.map((one) => one.kind))], turns = [];
      for (let i = 1; i < seen.length; i++) if (seen[i].at !== null && seen[i - 1].at !== null) { const by = seen[i].at - seen[i - 1].at; if (Math.abs(by) > 0.0003) turns.push({ t: seen[i].t, by: Math.round(by * 1000) / 1000, kind: seen[i].kind }); }
      const back = turns.filter((one) => one.by < -0.002);
      say(kinds.includes('film') && kinds.includes('live'), `${name}: the film, then the living figure`, kinds);
      say(!back.length, `${name}: it turns one way only`, { back: back.length, of: turns.length, first: back.slice(0, 3), live: seen.find((one) => one.kind === 'live')?.t });
      const jump = seen.findIndex((one) => one.kind === 'live'); say(seen[jump].at - seen[jump - 1].at > -0.01 && seen[jump].at - seen[jump - 1].at < 0.06 + (seen[jump].t - seen[jump - 1].t) * 0.0004, `${name}: the living figure goes on where the film was`, [seen[jump - 1], seen[jump]]);
      const full = Math.max(...parts), empty = parts.findIndex((one) => one < full * 0.35); say(full > 10 && empty < 0, `${name}: never without its brain (${parts.length} pictures, least ${Math.min(...parts)}% drawn of ${full}%)`, { at: shots[empty]?.[0], parts });
      if (slow) { await page.close(); continue; }
      /* the phone takes the graphics away */
      await page.evaluate(() => { body3d.debug.state().canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(); });
      await page.waitForTimeout(700);
      const gone = await page.locator('.brainCard').screenshot(); if (SHOTS) fs.writeFileSync(path.join(SHOTS, `open-${who}-lost.png`), gone);
      say(await page.evaluate(() => { const still = document.querySelector('.brainCard .headStill'); return Boolean(still?.complete && still.naturalWidth && getComputedStyle(still).opacity === '1'); }), `${name}: graphics taken away, a picture of the brain stands there`);
      say(await until('headLive && !body3d.debug.state().lost', 60000), `${name}: and the living one comes back`);
      await page.close();
    }
    say(!errors.length, `${who}: no errors`, errors); await context.close();
  }
  await browser.close();
  console.log(fails ? `Open check: ${fails} failed` : 'Open check passed: the brain on Home is there from the first picture and turns one way.'); process.exit(fails ? 1 : 0);
})();

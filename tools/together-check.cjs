// Train together layout check (Marcus, 2 Dec: a name lay over the Recovery/Workout/Strength/Aura row in full screen,
// and the row sat off centre while hand mode was on). Phone and computer, normal and full screen, hand mode on:
// the row is centred under the figures and no name touches it. Needs three.js locally like hand-check:
// THREE_DIR=<folder>/node_modules/three sh tools/with-server.sh node tools/together-check.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const THREE = process.env.THREE_DIR;
if (!THREE || !fs.existsSync(path.join(THREE, 'build/three.module.min.js'))) { console.log('Together check skipped: set THREE_DIR to a local three@0.170.0.'); process.exit(0); }
const social = { me: { name: 'Test', handle: 'aaaaaaaaaaaaaaaa', shares: {} }, friends: [{ handle: 'bbbbbbbbbbbbbbbb', name: 'Friend', shares: { recovery: true, strength: true, workouts: true }, body: { kg: 75, sex: 'male', cm: 180, exact: true }, sessions: [], tops: [] }] };
const sessions = Array.from({ length: 20 }, (_, i) => ({ date: new Date(Date.now() - (i + 1) * 86400000 * 2).toISOString().slice(0, 10), exercises: [['Bench Press', 100], ['Squat', 140]].map(([name, kg]) => ({ name, sets: [{ kg: String(kg), reps: '5' }] })) }));
const state = JSON.stringify({ version: 1, deviceId: 'together-check', name: 'Test', started: true, sessions, bests: {}, log: [], body: { kg: 90, sex: 'male', cm: 185, age: 30 } });
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const fails = [];
  for (const [w, h] of [[1440, 900], [1046, 1005], [393, 852]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await page.addInitScript(([saved, soc]) => { window.SOCIAL = soc; localStorage.setItem('exodia.v1', saved); localStorage.setItem('exodia.highlightsSeen', 'x'); localStorage.setItem('exodia.handGuide4', '3'); }, [state, social]);
    await page.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ admin: true, cursor: 1, sessions: [], meta: null }) }));
    await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(path.join(THREE, r.request().url().split('three@0.170.0/')[1])) }));
    await page.goto(`${process.env.BASE}/#/`); await page.waitForTimeout(1200);
    await page.evaluate(() => { keepSocial(SOCIAL); location.hash = '#/together'; }); await page.waitForTimeout(2500);
    await page.evaluate(() => { hands = { on: true, live: true, key: '', last: [], pinched: {}, activeAt: performance.now() }; render(); });
    for (const mode of ['normal', 'full']) {
      if (mode === 'full') { await page.locator('[data-action="squad-full"]').first().click(); await page.waitForTimeout(1200); }
      const m = await page.evaluate(() => {
        const box = (el) => el && el.getBoundingClientRect();
        const row = [...document.querySelectorAll('.tgRadios')].find((el) => el.offsetParent), radios = [...row.querySelectorAll('.tgRadio')].map(box);
        const slot = box([...document.querySelectorAll('.body3dSlot.squad')].find((el) => el.offsetParent));
        const names = [...document.querySelectorAll('.tgNames button, .tgNames span')].filter((el) => el.offsetParent && el.textContent.trim()).map(box);
        const left = radios[0].left, right = radios.at(-1).right, top = Math.min(...radios.map((r) => r.top));
        const gaps = radios.slice(1).map((r, k) => r.left - radios[k].right);
        return { tight: Math.round(Math.min(...gaps)), off: Math.round((left + right) / 2 - (slot.left + slot.right) / 2), overlap: names.some((n) => n.bottom > top - 1 && n.top < top + 24), outside: left < 0 || right > innerWidth };
      });
      console.log(`${w} ${mode}: row off centre ${m.off} px, ${m.tight} px between choices, name over the row ${m.overlap}, off screen ${m.outside}`);
      if (Math.abs(m.off) > 12) fails.push(`${w} ${mode}: Recovery/Workout/Strength/Aura not centred (${m.off} px)`);
      if (m.overlap) fails.push(`${w} ${mode}: a name lies over the Recovery/Workout/Strength/Aura row`);
      if (m.tight < 12) fails.push(`${w} ${mode}: the choices are squeezed together (${m.tight} px apart)`);
      if (m.outside) fails.push(`${w} ${mode}: the row runs off the screen`);
    }
    /* Aura: the day's muscles form from dust beside the headline (Marcus, 28 Nov; from that same night to v801 nothing
       was drawn). With the most names there can be, and with another width half way. */
    const grains = () => page.evaluate(() => { const c = document.querySelector('.auraDust'); if (!c) return { count: 0, off: 0 }; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let count = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) count++; return { count, off: Math.round(c.offsetWidth - 140 - document.querySelector('.auraName').getBoundingClientRect().width) }; });
    await page.evaluate(() => { hands = { on: false }; auraStart(); cancelAnimationFrame(aura.raf); aura.timers.forEach(clearTimeout); aura.audio.pause(); aura.day = MUSCLES.map(([key]) => key); render(); auraName(auraDayTitle(), 20000); });
    let dust = { count: 0 };
    for (let n = 0; n < 60 && !dust.count; n++) { dust = await grains(); if (!dust.count) await page.waitForTimeout(50); }
    await page.setViewportSize({ width: w - 60, height: h }); await page.waitForTimeout(2500);
    const fits = await grains();
    console.log(`${w} Aura: ${dust.count} pixels of dust, ${fits.off} px off the words after another width`);
    if (!dust.count) fails.push(`${w}: the muscle names no longer form from dust`);
    if (Math.abs(fits.off) > 2) fails.push(`${w}: the dust does not fit the names after another width`);
    await page.close();
  }
  await browser.close();
  if (fails.length) { console.log(`Together check failed: ${fails.join('; ')}`); process.exit(1); }
  console.log('Together check passed.');
})();

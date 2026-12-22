// The brain on Home: the card under the Exodia card, and the Dev menu on top of the page (light or dark, how fast the way
// into the brain ran). Both only while brainOn() (21-brain.js); for everyone else Home is what it was.
const devSaved = (key) => { try { return localStorage.getItem(`exodia.${key}`); } catch { return null; } };
const devSave = (key, value) => { try { localStorage.setItem(`exodia.${key}`, value); } catch { /* private mode: until the page closes */ } };
view.night ??= devSaved('night') === '1';
view.cardNight ??= devSaved('cardNight') === '1';
view.cardOff ??= devSaved('cardOff') === '1';
const devRow = (name, options) => `<div class="devTopRow"><span>${name}</span><p>${options.map(([label, key, value, on]) => `<button data-dev="${key}" data-value="${value}" aria-pressed="${on}">${label}</button>`).join('')}</p></div>`;
// How the last way into the brain ran on this phone, measured while it moved.
const devPace = () => { const pace = body3d?.brainPace?.(); return pace?.frames ? `Last way in: slowest ${pace.slowest} ms, ${pace.slow} of ${pace.frames} slow, sharpness ${pace.sharp}` : 'Open the brain once'; };
// The owner's phone sends how smoothly the body ran, by itself, when Exodia is put away: "v745 turn n120 slow3 …" as
// frames, slow ones (over 25 ms), the slowest and the average. Times only (/api/pace shows the last ones).
const paceSend = () => {
  if (!view.isAdmin || !body3d?.paces) return;
  const all = { ...body3d.paces(), ...(darkTook ? { dark: darkTook } : {}) }, { sharp } = all; darkTook = null; delete all.sharp;
  for (const [what, one] of Object.entries(all)) if (one.n >= (what === 'touch' || what === 'dark' ? 1 : 20)) noteUse('pace', `v${installedVersion()} ${what} n${one.n} s${one.slow || 0} w${Math.round(one.worst)} a${(one.sum / one.n).toFixed(1)} m${sharp.move} r${sharp.spin}`);
  sendUse();
};
document.addEventListener('visibilitychange', () => { if (document.hidden) paceSend(); });
const brainDev = () => (brainOn() ? `<div class="devTop"><button class="devTopBtn" data-dev="open" aria-expanded="${Boolean(view.devTop)}">Dev ${ICONS.chev}</button><div class="devTopIn${view.devTop ? ' on' : ''}"${view.devTop ? '' : ' inert'}><div>
    ${devRow('Page', [['Light', 'night', '', !view.night], ['Dark', 'night', '1', view.night]])}
    ${devRow('Brain card', [['Light', 'cardNight', '', !view.cardNight], ['Night', 'cardNight', '1', view.cardNight]])}
    ${devRow('On Home', [['Shown', 'cardOff', '', !view.cardOff], ['Hidden', 'cardOff', '1', view.cardOff]])}
    <div class="devTopRow"><span>Speed</span><p data-dev-speed>${devPace()}</p></div>
  </div></div></div>` : '');
const nightNow = () => {
  const night = view.night && brainOn(), card = brainOn() && view.route === 'home' && !view.cardOff;
  if (night !== document.documentElement.classList.contains('night')) {
    document.documentElement.classList.toggle('night', night);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--bg').trim());
  }
  body3d?.brainNight?.(card && (night || view.cardNight), night, card);
};
document.addEventListener('click', (event) => {
  const hit = event.target.closest?.('[data-dev]');
  if (!hit) return;
  event.preventDefault(); event.stopImmediatePropagation();
  const { dev, value } = hit.dataset;
  if (dev === 'open') { view.devTop = !view.devTop; const speed = document.querySelector('[data-dev-speed]'); if (speed) speed.textContent = devPace(); const box = document.querySelector('.devTopIn'); box?.classList.toggle('on', view.devTop); if (box) box.inert = !view.devTop; hit.setAttribute('aria-expanded', view.devTop); return; }
  view[dev] = value === '1'; devSave(dev, value);
  nightNow(); render();
}, true);
const noteTap = (note) => `<button class="inNote" data-brain-note="${note.id}" style="--place:var(${BRAIN_PARTS[partOf(note.place)].color})"><i></i><span>${esc(note.text)}</span></button>`;
// A twin of the Exodia card for the brain: your newest notes, and your own head. Tap the head to go in.
const brainCard = () => {
  if (!brainOn() || view.cardOff) return '';
  // The figure is built when Exodia has been open for a moment (the end of 19-inputs.js), never while Home starts, so the
  // box answers at once. Until then its place stands empty, at full size.
  // Whatever is missing, the card stays and says what it needs (22 Dec: it must never just be gone).
  const measured = state.body?.kg && state.body?.sex;
  const slot = body3d && measured ? body3dSlot('one', [body3dPerson('me', state.name || '', state.body.cm, strengthColour, strengthLabel)], '') : '';
  const arrives = slot && !view.headSeen;
  if (slot) view.headSeen = true;
  const needs = !measured ? '<a class="inNote brainEmpty" href="#/you">Add your weight and sex in Settings to see your own head here</a>' : body3dState === 'failed' ? '<button class="inNote brainEmpty" data-brain-open>Your head did not load. Tap to try again</button>' : '';
  const notes = brainNotes().filter((note) => !note.under);
  return `<section class="card brainCard${view.cardNight || view.night ? ' night' : ''}">
    <div class="brainCardIn"><button class="oneHead" data-brain-open><span class="headName">Brain</span>${notes.length ? `<span class="brainCount num">${notes.length} ${notes.length === 1 ? 'note' : 'notes'}</span>` : ''}</button>${needs || (notes.length ? notes.slice(0, 3).map(noteTap).join('') : '<button class="inNote brainEmpty" data-brain-open>Tap your head and write what is on your mind</button>')}</div>
    <div class="ideaFig bust${arrives ? ' arrives' : ''}" style="height:178px"><div class="ideaFigIn" style="--tall:800px">${slot}</div>${measured ? '<button class="ideaTap" data-brain-open aria-label="Open the brain"></button>' : ''}</div>
  </section>`;
};
nightNow();
addEventListener('hashchange', () => setTimeout(nightNow, 0));

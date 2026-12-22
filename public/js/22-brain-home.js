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
// frames, slow ones (over 25 ms), the slowest and the average, the sharpness and the screen's width; "brainturn" is a turn
// inside the brain. Times only (/api/pace shows the last ones).
const paceSend = () => {
  if (!view.isAdmin || !body3d?.paces) return;
  const all = { ...body3d.paces(), ...(darkTook ? { dark: darkTook } : {}) }, { sharp } = all; darkTook = null; delete all.sharp;
  for (const [what, one] of Object.entries(all)) if (one.n >= (what === 'touch' || what === 'dark' ? 1 : 20)) noteUse('pace', `v${installedVersion()} ${what} n${one.n} s${one.slow || 0} w${Math.round(one.worst)} a${(one.sum / one.n).toFixed(1)} m${sharp.move} r${sharp.spin} i${innerWidth}`);
  sendUse();
};
document.addEventListener('visibilitychange', () => { if (document.hidden) paceSend(); });
// How the start went on the owner's phone, sent a moment later by itself (a phone that swipes Exodia away says nothing
// more): "v748 cold i393 c310 p330 b1900", the screen's width, then when the card, its picture and the living brain were
// there, and after an opening "k480", the time from the tap until it stood there. Milliseconds since Exodia opened.
const cold = { card: 0, picture: 0, brain: 0 };
const coldSend = ({ tap = 0 } = {}) => {
  if (!view.isAdmin) return;
  noteUse('pace', `v${installedVersion()} cold i${innerWidth} c${Math.round(cold.card)} p${Math.round(cold.picture)} b${Math.round(cold.brain)}${tap ? ` k${Math.round(tap)}` : ''}`);
  setTimeout(sendUse, 1500);
};
// The card's figure takes a second or two to build, so until then a still picture of it stands in its place from the first
// frame: the one this phone took of its own figure last time, or the general one the first time. The living figure starts
// in the same pose, behind the picture, and the picture fades away over it: nothing moves.
let headLive = false;
const HEAD_POSE = 1.2, STILLS = 'exodia-still-1';
const stillKind = () => (view.cardNight || view.night ? 'dark' : 'light');
const stillKept = () => { try { return JSON.parse(localStorage.getItem('exodia.stills') || '{}'); } catch { return {}; } };
const headStill = () => { const kind = stillKind(), kept = stillKept()[kind]; return headLive ? '' : `<img class="headStill" src="${kept ? `/still/${kind}?k=${kept}` : `/models/head-${kind}.webp`}" onerror="this.onerror=null;this.src='/models/head-${kind}.webp'" alt="" decoding="sync" draggable="false">`; };
const headArrives = () => {
  if (headLive) return;
  cold.brain = performance.now();
  const box = document.querySelector('.brainCard .ideaFig'), canvas = box?.querySelector('.body3dCanvas'), kind = stillKind();
  const done = () => { headLive = true; document.documentElement.classList.add('headLive'); setTimeout(() => coldSend(), 1500); };
  if (!canvas || view.body3dOpen || view.brain) { done(); return; }
  body3d.pose(HEAD_POSE, () => {
    const from = canvas.getBoundingClientRect(), to = box.getBoundingClientRect(), k = canvas.width / from.width;
    const copy = document.createElement('canvas'); copy.width = Math.round(to.width * k); copy.height = Math.round(to.height * k);
    const pen = copy.getContext('2d');
    if (kind === 'dark') { pen.fillStyle = getComputedStyle(box.closest('.brainCard')).backgroundColor; pen.fillRect(0, 0, copy.width, copy.height); } /* light on black has no edge of its own to cut out */
    pen.drawImage(canvas, Math.round((to.left - from.left) * k), Math.round((to.top - from.top) * k), copy.width, copy.height, 0, 0, copy.width, copy.height);
    const name = [canvas.width, installedVersion(), body3dSig.length, state.body?.kg, new Date().getDate()].join('-');
    if (stillKept()[kind] !== name && window.caches) setTimeout(() => copy.toBlob((picture) => { if (picture) caches.open(STILLS).then((cache) => cache.put(`/still/${kind}`, new Response(picture))).then(() => localStorage.setItem('exodia.stills', JSON.stringify({ ...stillKept(), [kind]: name }))).catch(() => {}); }, 'image/webp', 0.92), 1200);
  });
  requestAnimationFrame(() => requestAnimationFrame(done));
};
document.addEventListener('load', (event) => { if (!cold.picture && event.target?.classList?.contains('headStill')) cold.picture = performance.now(); }, true);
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
  // box answers at once. Until then a still picture stands there (headStill).
  // Whatever is missing, the card stays and says what it needs (22 Dec: it must never just be gone).
  const measured = state.body?.kg && state.body?.sex;
  const slot = body3d && measured ? body3dSlot('one', [body3dPerson('me', state.name || '', state.body.cm, strengthColour, strengthLabel)], '') : '';
  cold.card ||= performance.now();
  const needs = !measured ? '<a class="inNote brainEmpty" href="#/you">Add your weight and sex in Settings to see your own head here</a>' : body3dState === 'failed' ? '<button class="inNote brainEmpty" data-brain-open>Your head did not load. Tap to try again</button>' : '';
  const notes = brainNotes().filter((note) => !note.under);
  return `<section class="card brainCard${view.cardNight || view.night ? ' night' : ''}">
    <div class="brainCardIn"><button class="oneHead" data-brain-open><span class="headName">Brain</span>${notes.length ? `<span class="brainCount num">${notes.length} ${notes.length === 1 ? 'note' : 'notes'}</span>` : ''}</button>${needs || (notes.length ? notes.slice(0, 3).map(noteTap).join('') : '<button class="inNote brainEmpty" data-brain-open>Tap your head and write what is on your mind</button>')}</div>
    <div class="ideaFig bust" style="height:178px"><div class="ideaFigIn" style="--tall:800px">${slot}</div>${measured ? headStill() : ''}${measured ? '<button class="ideaTap" data-brain-open aria-label="Open the brain"></button>' : ''}</div>
  </section>`;
};
nightNow();
addEventListener('hashchange', () => setTimeout(nightNow, 0));

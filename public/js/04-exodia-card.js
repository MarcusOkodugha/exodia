'use strict';
// The Exodia card on Home and the Trends charts.

// Exodia assembles like the card: each bar (Push, Pull, Legs, Arms, Move) flies up to become a finger,
// the counter becomes the eye. Entries are [clip of the piece, its centre x %, centre y %].
const HAND = [
  ['0 0, 24% 0, 24% 46%, 27% 64%, 0 64%', 13, 50],
  ['24% 0, 42% 0, 42% 46%, 24% 46%', 33, 24],
  ['42% 0, 59% 0, 59% 46%, 42% 46%', 50, 22],
  ['59% 0, 77% 0, 77% 46%, 59% 46%', 68, 24],
  ['77% 0, 100% 0, 100% 64%, 73% 64%, 77% 46%', 87, 50],
];
const EXODIA_TIMES = { impact: 1750, fly: 2250, done: 2800 };
const preloadHands = () => ['/hamsa-512.png', '/hamsa-512-blue.png', ...['palm', 'thumb-left', 'index', 'middle', 'ring', 'thumb-right'].flatMap((name) => [`/fist/${name}-line.png`, `/fist/${name}-fill.png`])].forEach((src) => { new Image().src = src; });
const centre = (el) => {
  const box = el?.getBoundingClientRect();
  return box && box.width ? { x: box.left + box.width / 2, y: box.top + box.height / 2, w: box.width } : null;
};

const celebrate = () => {
  view.celebrating = 'orange';
  if (reducedMotion.matches) {
    view.celebrating = false;
    return;
  }
  parisFor(6, FIST_TIMES.done + 300);
  requestAnimationFrame(() => (view.exodiaStyle === 'bars' ? playExodia() : playFist()));
};
// The hand starts as a fist, opens one finger per piece (slow, then faster), then the eye opens.
// Fingers slide out of the palm whole, never squashed; peach rims close the fist's cut edges until they do.
const FIST_LABELS = ['Push', 'Pull', 'Legs', 'Arms', 'Move'];
// Push and Pull open slowly, Legs and Arms speed up, Move lands slow: start of each finger and how long it takes.
const FIST_OPEN = [500, 1350, 2000, 2420, 2900];
const FIST_DURATION = [700, 620, 440, 420, 780];
const FIST_TIMES = { eye: 3600, impact: 4120, fly: 4750, done: 5350 };
// [window the piece shows through, folded offset x %, y %, rim style]
// The real logo cut into pieces, each as an outline layer and a fill layer (/fist/*.png). All outlines sit
// below all fills, so wherever pieces overlap the fills merge and no inner line shows; a moving piece always
// has its real outline. At rest the layers add up to the logo exactly, so the end only opens the eye.
// [piece, how it starts tucked into the palm].
const FIST = [
  ['thumb-left', 'translate(22%, 15%)'],
  ['index', 'translateY(27%)'],
  ['middle', 'translateY(31%)'],
  ['ring', 'translateY(27%)'],
  ['thumb-right', 'translate(-22%, 15%)'],
];
// Each side line runs up the palm's cut edge and curves into the first knuckle, so the closed fist has one clean outline.
const FIST_SIDES = ['M22.3 70.7 C21.6 67.38 22.01 56.64 22.8 49 C23.05 46.7 24.3 44.9 27.73 44.14', 'M77.7 70.7 C78.4 67.38 77.99 56.64 77.2 49 C76.95 46.7 75.7 44.9 72.27 44.14'];
// Wait until every piece is decoded (at most 600 ms) so nothing pops in or stutters on the first frames.
const decoded = (images) => Promise.race([Promise.all(images.map((image) => image.decode().catch(() => {}))), new Promise((done) => setTimeout(done, 600))]);

/* told: the Wrap tells of it (46-wrap.js). The same hand, bars and blue, and nothing on Home changes; it says when the blue comes and when it is over */
const playFist = async (told = null) => {
  const show = document.createElement('div');
  show.className = 'exodiaShow';
  show.setAttribute('aria-hidden', 'true');
  const layer = (name, kind, index) => `<img class="exLayer" ${index === undefined ? '' : `data-piece="${index}"`} src="/fist/${name}-${kind}.png" alt="" draggable="false">`;
  show.innerHTML = `<div class="exFly"><div class="exHand">
    ${FIST.map(([name], index) => layer(name, 'line', index)).join('')}${layer('palm', 'line')}
    ${layer(FIST[0][0], 'fill', 0)}${layer(FIST[4][0], 'fill', 4)}${layer('palm', 'fill')}
    ${FIST_SIDES.map((side) => `<svg class="exSides" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${side}"/></svg>`).join('')}
    ${[1, 2, 3].map((index) => layer(FIST[index][0], 'fill', index)).join('')}
    <i class="exLid"></i>
    <i class="exBlue"></i><i class="exFlash"></i><i class="exRing"></i><i class="exRing"></i>
  </div>
  <div class="exBars">${FIST_LABELS.map((label) => `<div><span>${label}<em>${label}</em></span><i><b></b></i></div>`).join('')}</div></div>`;
  await decoded([...show.querySelectorAll('img')]);
  if (told?.gone()) { told.done(); return; }
  document.body.append(show);
  const hand = show.querySelector('.exHand');
  hand.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out', fill: 'backwards' });
  // The bars' card comes in with the first bar, so it never sits there empty.
  show.querySelector('.exBars').animate([{ opacity: 0, transform: 'translateX(-50%) translateY(8px)' }, { opacity: 1, transform: 'translateX(-50%)' }], { duration: 420, delay: FIST_OPEN[0] - 120, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'backwards' });
  const bars = show.querySelectorAll('.exBars > div');
  show.querySelectorAll('.exLayer[data-piece]').forEach((piece) => {
    const index = Number(piece.dataset.piece);
    // Fingers overshoot a touch; thumbs settle without it, so their outline meets the palm's without a step.
    const easing = index === 0 || index === 4 ? 'cubic-bezier(0.22, 1, 0.36, 1)' : 'cubic-bezier(0.3, 1.25, 0.45, 1)';
    piece.animate([{ transform: FIST[index][1] }, { transform: 'none' }], { duration: FIST_DURATION[index], delay: FIST_OPEN[index], easing, fill: 'backwards' });
  });
  // The palm's side line stays in front while a thumb slides out from behind it, then fades as the thumb arrives
  // (a finger covers most of its way in the first 45% of its time, then settles).
  show.querySelectorAll('.exSides').forEach((side, index) => {
    const piece = index === 0 ? 0 : 4;
    side.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35, easing: 'ease-in-out' }, { opacity: 0, offset: 0.7 }, { opacity: 0 }], { duration: FIST_DURATION[piece], delay: FIST_OPEN[piece], fill: 'both' });
  });
  bars.forEach((bar, index) => {
    bar.querySelector('b').animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: FIST_DURATION[index], delay: FIST_OPEN[index], easing: 'cubic-bezier(0.3, 0.8, 0.3, 1)', fill: 'both' });
    bar.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: FIST_OPEN[index] - 80, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'both' });
    const pulse = { duration: Math.max(560, FIST_DURATION[index]), delay: FIST_OPEN[index], easing: 'ease-out' };
    bar.querySelector('span').animate([{ transform: 'none' }, { transform: 'scale(1.18)', offset: 0.35 }, { transform: 'none' }], pulse);
    bar.querySelector('em').animate([{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], pulse);
  });
  show.querySelector('.exLid').animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.9)' }], { duration: 480, delay: FIST_TIMES.eye, easing: 'ease-in-out', fill: 'both' });
  const timers = [];
  const finish = () => {
    timers.forEach(clearTimeout);
    show.remove();
    if (told) { told.done(); return; }
    view.celebrating = false;
    view.reveal = true;
    render();
    document.querySelectorAll('.brand .logo, .sideBrand .logo').forEach((logo) => logo.classList.add('land'));
    if (view.devHit && !fullExodia()) setTimeout(() => {
      view.devHit = false;
      render();
    }, 8000);
  };
  if (told) told.stop = () => { show.style.opacity = 0; setTimeout(finish, 500); }; else show.addEventListener('click', finish);
  timers.push(setTimeout(() => {
    if (told) told.blue(); else {
      view.celebrating = 'blue';
      view.blue = true;
      document.querySelector('.exodiaCard')?.classList.add('hit');
      document.querySelectorAll('.logo').forEach((logo) => logo.classList.add('blue'));
    }
    show.classList.add('impact');
    show.querySelector('.exFlash').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, easing: 'ease-out' });
    show.querySelectorAll('.exRing').forEach((ring, index) => ring.animate([{ transform: 'scale(0.4)', opacity: 0.9 }, { transform: `scale(${3.2 + index})`, opacity: 0 }], { duration: 720, delay: index * 110, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'backwards' }));
  }, FIST_TIMES.impact));
  timers.push(setTimeout(() => {
    const logo = document.querySelector('.brand .logo, .sideBrand .logo');
    const fly = show.querySelector('.exFly');
    show.classList.add('leaving');
    if (!logo || turn || told) return;
    const start = fly.getBoundingClientRect();
    const end = logo.getBoundingClientRect();
    fly.animate([{ transform: 'none' }, { transform: `translate(${end.left + end.width / 2 - (start.left + start.width / 2)}px, ${end.top + end.height / 2 - (start.top + start.height / 2)}px) scale(${end.width / start.width})` }], { duration: FIST_TIMES.done - FIST_TIMES.fly, easing: 'cubic-bezier(0.55, 0, 0.25, 1)', fill: 'forwards' });
  }, FIST_TIMES.fly));
  timers.push(setTimeout(told ? told.done : finish, FIST_TIMES.done)); /* in the Wrap the hand stays until its scene is over: told.stop() */
};

const playExodia = () => {
  const sources = turn ? [] : [...document.querySelectorAll('.homePage .bars .track')].map(centre);
  const badge = turn ? null : centre(document.querySelector('.homePage .exodiaHits'));
  const show = document.createElement('div');
  show.className = 'exodiaShow';
  show.setAttribute('aria-hidden', 'true');
  show.innerHTML = `<div class="exFly"><div class="exHand">
    ${HAND.map(([clip, x, y]) => `<i class="exPiece" style="clip-path:polygon(${clip});transform-origin:${x}% ${y}%"></i>`).join('')}
    <i class="exPiece exPalm"></i><i class="exPiece exEye"></i><i class="exBlue"></i><i class="exRing"></i><i class="exRing"></i>
  </div></div>`;
  document.body.append(show);
  const hand = show.querySelector('.exHand');
  const box = hand.getBoundingClientRect();
  const at = (x, y) => ({ x: box.left + (box.width * x) / 100, y: box.top + (box.height * y) / 100 });
  const ease = 'cubic-bezier(0.45, 0, 0.2, 1)';
  show.querySelectorAll('.exPiece:not(.exPalm):not(.exEye)').forEach((piece, index) => {
    const [, x, y] = HAND[index];
    const to = at(x, y);
    const from = sources[index] || { x: to.x + (index - 2) * 70, y: box.bottom + 160 };
    const dx = from.x - to.x;
    const dy = from.y - to.y;
    piece.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(0.25)`, opacity: 0 },
      { opacity: 1, offset: 0.12 },
      { transform: `translate(${dx * 0.3}px, ${dy * 0.3 - 46}px) scale(1.06) rotate(${(index - 2) * 7}deg)`, offset: 0.62 },
      { transform: 'none', opacity: 1 },
    ], { duration: 720, delay: 120 + index * 110, easing: ease, fill: 'backwards' });
  });
  show.querySelector('.exPalm').animate([{ opacity: 0, transform: 'scale(0.82)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 760, easing: ease, fill: 'backwards' });
  const eye = at(50, 66);
  const from = badge || { x: eye.x, y: box.top - 140, w: 24 };
  show.querySelector('.exEye').animate([
    { transform: `translate(${from.x - eye.x}px, ${from.y - eye.y}px) scale(${from.w / (box.width * 0.44)}) rotate(-120deg)`, opacity: 0 },
    { opacity: 1, offset: 0.15 },
    { transform: 'none', opacity: 1 },
  ], { duration: 560, delay: EXODIA_TIMES.impact - 560, easing: 'cubic-bezier(0.55, 0, 0.3, 1.15)', fill: 'backwards' });
  const timers = [];
  const finish = () => {
    timers.forEach(clearTimeout);
    show.remove();
    view.celebrating = false;
    view.reveal = true;
    render();
    document.querySelectorAll('.brand .logo, .sideBrand .logo').forEach((logo) => logo.classList.add('land'));
    if (view.devHit && !fullExodia()) setTimeout(() => {
      view.devHit = false;
      render();
    }, 8000);
  };
  show.addEventListener('click', finish);
  timers.push(setTimeout(() => {
    view.celebrating = 'blue';
    view.blue = true;
    document.querySelector('.exodiaCard')?.classList.add('hit');
    document.querySelectorAll('.logo').forEach((logo) => logo.classList.add('blue'));
    show.classList.add('impact');
    hand.animate([{ filter: 'brightness(2.6)' }, { filter: 'brightness(1)' }], { duration: 480, easing: 'ease-out' });
    show.querySelectorAll('.exRing').forEach((ring, index) => ring.animate([{ transform: 'scale(0.4)', opacity: 0.9 }, { transform: `scale(${3.2 + index})`, opacity: 0 }], { duration: 720, delay: index * 110, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'backwards' }));
  }, EXODIA_TIMES.impact));
  timers.push(setTimeout(() => {
    const logo = document.querySelector('.brand .logo, .sideBrand .logo');
    const fly = show.querySelector('.exFly');
    show.classList.add('leaving');
    if (!logo || turn) return;
    const start = fly.getBoundingClientRect();
    const end = logo.getBoundingClientRect();
    const dx = end.left + end.width / 2 - (start.left + start.width / 2);
    const dy = end.top + end.height / 2 - (start.top + start.height / 2);
    fly.animate([{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${end.width / start.width})` }], { duration: EXODIA_TIMES.done - EXODIA_TIMES.fly, easing: 'cubic-bezier(0.55, 0, 0.25, 1)', fill: 'forwards' });
  }, EXODIA_TIMES.fly));
  timers.push(setTimeout(finish, EXODIA_TIMES.done));
};

const enterSandbox = () => {
  view.sandbox = { state, sync: structuredClone(syncState) };
  state = { version: 1, deviceId: crypto.randomUUID(), sessions: [], bests: {} };
  lastSaved = localJson();
  lastMeta = metaJson();
  Object.assign(view, { devHit: false, wasHit: undefined, onboard: null, toast: null, composer: false, draft: '', open: new Set([todayIso()]) });
  location.hash = '#/';
  render();
};
const exitSandbox = () => {
  state = view.sandbox.state;
  syncState = view.sandbox.sync;
  lastSaved = localJson();
  lastMeta = metaJson();
  Object.assign(view, { sandbox: null, devHit: false, wasHit: undefined, onboard: null, toast: null, composer: false, draft: '' });
  location.hash = '#/';
  render();
};
const devExtras = () => `${view.sandbox ? '<div class="testPill" role="status">Test mode · nothing is saved<button data-action="dev-exit">Exit</button></div>' : ''}`;

// Colours (dev menu): each part with the colour wheel, its hex and a finish. It lives outside the app so the page
// redraws under it while the wheel turns; changes show at once everywhere a level shows and stay on this device.
const LOOK_FINISHES = ['Matte', 'Titanium', 'Silver Surfer'];
const lookHex = (name) => (look.colours?.[name] || themeColour(name, '#000000')).toLowerCase();
// The drag picker (Marcus, 30 Nov: "the best kind of colour picker"): the arrow after the hex opens a square to drag a
// circle around in (how strong and how light) and a hue bar under it; the hex and the swatch follow as you drag.
const hexToHsv = (hex) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const h = d ? (max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : 0;
  return { h: (h + 360) % 360, s: max ? d / max : 0, v: max };
};
const hsvToHex = ({ h, s, v }) => {
  const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return `#${[f(5), f(3), f(1)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('')}`;
};
const lookPickHtml = () => '<div class="lookPick"><div class="lookSV" data-drag="sv"><i class="lookKnob"></i></div><div class="lookHue" data-drag="hue"><i class="lookKnob"></i></div></div>';
const lookPickShow = (row) => {
  const pick = row.querySelector('.lookPick');
  if (!pick) return;
  const hsv = row.hsv || hexToHsv(row.querySelector('.lookHex').value.toLowerCase());
  pick.style.setProperty('--hue', hsv.h);
  const [sv, hue] = pick.querySelectorAll('.lookKnob');
  sv.style.left = `${hsv.s * 100}%`;
  sv.style.top = `${(1 - hsv.v) * 100}%`;
  sv.style.background = hsvToHex(hsv);
  hue.style.left = `${(hsv.h / 360) * 100}%`;
};
const lookPanelHtml = () => `<div class="lookHead"><b>Colours</b><button class="iconBtn lookClose" data-look="close" aria-label="Close">${ICONS.close}</button></div>
  ${LOOK_PARTS.map(([name, label]) => `<div class="lookRow" data-part="${name}"><span class="lookName">${label}</span><input class="lookWheel" type="color" value="${lookHex(name)}" aria-label="${label} colour"><input class="lookHex num" value="${lookHex(name).toUpperCase()}" maxlength="7" spellcheck="false" autocomplete="off" autocapitalize="characters" aria-label="${label} hex"><button class="iconBtn lookOpen" data-look="pick" aria-expanded="false" aria-label="${label}: pick by dragging">${ICONS.chev}</button>
    <div class="segment lookFin" role="group" aria-label="${label} finish">${LOOK_FINISHES.map((finish, index) => `<button class="segmentOption" data-look="finish" data-fin="${index}" aria-pressed="${finishOf(name) === index}">${finish}</button>`).join('')}</div></div>`).join('')}
  <button class="lookReset" data-look="reset">Reset</button>`;
let lookFrame = 0;
const setLook = (change) => {
  change(look);
  try { Object.keys(look.colours || {}).length || Object.keys(look.finish || {}).length ? localStorage.setItem(LOOK_KEY, JSON.stringify(look)) : localStorage.removeItem(LOOK_KEY); } catch {}
  applyLook();
  readTierColours();
  if (!lookFrame) lookFrame = requestAnimationFrame(() => { lookFrame = 0; render(); });
};
// From the Developer list: the anatomy full screen with the colours beside it (Marcus, 25 Dec). The panel stays when the body closes.
const labColours = (tries = 0) => {
  if (!tries) openLookPanel();
  if (view.body3dOpen || !document.querySelector('.lookPanel')) return;
  const open = body3d && document.querySelector('.body3dExpand');
  if (open) { open.click(); return; }
  if (!tries && !document.querySelector('[data-body3d]')) location.hash = '#/trends';
  if (tries < 60) setTimeout(() => labColours(tries + 1), 150);
};
const openLookPanel = () => {
  document.querySelector('.lookPanel')?.remove();
  const panel = document.createElement('div');
  panel.className = 'lookPanel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Colours');
  panel.innerHTML = lookPanelHtml();
  document.body.append(panel);
  const colourOf = (row, hex) => setLook((next) => { next.colours = { ...next.colours, [row.dataset.part]: hex }; });
  panel.addEventListener('click', (event) => {
    event.stopPropagation();
    const button = event.target.closest('[data-look]');
    if (!button) return;
    if (button.dataset.look === 'close') return panel.remove();
    if (button.dataset.look === 'reset') {
      setLook((next) => { delete next.colours; delete next.finish; });
      panel.innerHTML = lookPanelHtml();
      return;
    }
    if (button.dataset.look === 'pick') {
      const row = button.closest('.lookRow'), open = !row.querySelector('.lookPick');
      if (open) { row.querySelector('.lookFin').insertAdjacentHTML('beforebegin', lookPickHtml()); row.hsv = hexToHsv(row.querySelector('.lookHex').value.toLowerCase()); lookPickShow(row); } else row.querySelector('.lookPick').remove();
      button.setAttribute('aria-expanded', String(open));
      return;
    }
    const row = button.closest('.lookRow'), fin = Number(button.dataset.fin);
    row.querySelectorAll('[data-fin]').forEach((option) => option.setAttribute('aria-pressed', String(option === button)));
    setLook((next) => { next.finish = { ...next.finish, [row.dataset.part]: fin }; if (fin === (LOOK_FINISH[row.dataset.part] || 0)) delete next.finish[row.dataset.part]; });
  });
  panel.addEventListener('input', (event) => {
    event.stopPropagation();
    const row = event.target.closest('.lookRow');
    if (!row) return;
    if (event.target.classList.contains('lookWheel')) {
      row.querySelector('.lookHex').value = event.target.value.toUpperCase();
      colourOf(row, event.target.value.toLowerCase());
    } else {
      const typed = event.target.value.trim().replace(/^#?/, '#');
      if (!/^#[0-9a-f]{6}$/i.test(typed)) return;
      row.querySelector('.lookWheel').value = typed.toLowerCase();
      colourOf(row, typed.toLowerCase());
    }
    row.hsv = null;
    lookPickShow(row);
  });
  // Dragging in the square or along the hue bar: the circle follows the finger or mouse, and the colour with it.
  let drag = null;
  const dragTo = (event) => {
    const { area, row } = drag, box = area.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)), y = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height));
    row.hsv = area.dataset.drag === 'hue' ? { ...row.hsv, h: x * 359.9 } : { ...row.hsv, s: x, v: 1 - y };
    const hex = hsvToHex(row.hsv);
    row.querySelector('.lookHex').value = hex.toUpperCase();
    row.querySelector('.lookWheel').value = hex;
    lookPickShow(row);
    colourOf(row, hex);
  };
  panel.addEventListener('pointerdown', (event) => {
    const area = event.target.closest('[data-drag]');
    if (!area) return;
    event.preventDefault();
    event.stopPropagation();
    const row = area.closest('.lookRow');
    row.hsv ||= hexToHsv(row.querySelector('.lookHex').value.toLowerCase());
    drag = { area, row };
    area.setPointerCapture(event.pointerId);
    dragTo(event);
  });
  panel.addEventListener('pointermove', (event) => { if (drag) dragTo(event); });
  const stop = () => { drag = null; };
  panel.addEventListener('pointerup', stop);
  panel.addEventListener('pointercancel', stop);
};

// Bottom right of the opened Exodia card, a thin ring like a usage meter: while you're blue it shows the days until
// the oldest piece leaves the 10 days (if nothing new is logged); before that it fills with the pieces you have.
const exodiaRing = (complete) => {
  const { left, runsOut } = exodiaHistory();
  const share = left ? left / EXODIA_DAYS : complete / 5;
  const label = left ? `Blue ${left} more ${left === 1 ? 'day' : 'days'}${runsOut ? `<br>${esc(runsOut)} runs out first` : ''}` : `${complete} of 5 in 10 days`;
  return `<div class="exoRingBox" title="${left ? `Blue until ${dayLabel(addDays(todayIso(), left - 1))} unless you train again` : 'Pieces in the last 10 days'}"><svg class="exoRing${left ? ' hit' : ''}" viewBox="0 0 36 36" aria-hidden="true"><circle class="exoRingTrack" cx="18" cy="18" r="15"/><circle class="exoRingArc" cx="18" cy="18" r="15" pathLength="100" stroke-dasharray="${(share * 100).toFixed(1)} 100" transform="rotate(-90 18 18)"/><text x="18" y="22.5" text-anchor="middle">${left || complete}</text></svg><span class="exoRingLabel">${label}</span></div>`;
};
// Home draws the newest 30 days (fast to open); "Show older sessions" adds 60 at a time, back to the first.
const HOME_PAGE = 30;
const greetingNow = () => {
  const hour = new Date().getHours(), greeting = hour < 5 ? 'Late session?' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  return state.name ? greeting.replace(/\??$/, (mark) => `, ${esc(state.name.split(' ')[0])}${mark}`) : greeting;
};
const renderHome = () => {
  const pieces = pieceProgress(todayIso());
  const complete = pieces.filter((piece) => piece.complete).length;
  const { left } = exodiaHistory(); /* while blue: the days until the first piece runs out (Marcus, 26 Dec: on top of the card) */
  const hits = exodiaHistory().hits + (view.devHit && complete < 5 ? 1 : 0) - (view.celebrating ? 1 : 0);
  const { hits: ever, last: hitOn } = exodiaHistory(), explain = !ever || (ever === 1 && hitOn === todayIso()); /* the day of your first one it stays, so nothing under the card jumps while it is hit */
  const weekVolume = state.sessions.filter((session) => session.date >= addDays(todayIso(), -(EXODIA_DAYS - 1))).reduce((sum, session) => sum + sessionVolume(session), 0);
  const sessions = sortedSessions().filter((session) => session.exercises.length > 0 || session.cardio > 0);
  return `<main class="page homePage">
    <p class="eyebrow">${todayLine()}</p>
    <h1 class="title${view.reveal ? ' reveal' : ''}">${exodiaHit() && !view.celebrating ? `${esc(state.name || 'You')} hit Exodia` : greetingNow()}</h1>${briefInvite()}
    <section class="card exodiaCard${view.exodiaOpen ? ' open' : ''}${view.reveal ? ' reveal' : ''}${view.blue ? ' hit' : ''}" style="margin-top:20px">
      <button class="head" data-action="toggle-exodia" aria-expanded="${view.exodiaOpen}">
        <span class="headName">Exodia</span>
        <span class="exodiaHits num" aria-label="Exodia hit ${hits} times">${inMiddle(hits)}</span>
        <span class="meta num">${complete < 5 ? `${complete} of 5` : left ? `${left} ${left === 1 ? 'day' : 'days'} left` : 'Complete'} · ${tonnes(weekVolume)}</span>
        ${ICONS.chev}
      </button>
      <button class="bars" data-action="toggle-exodia" tabindex="-1" aria-hidden="true">${renderBars(pieces)}</button>
      ${explain && !view.exodiaOpen ? '<p class="exoWhat">Train all five within 10 days and that’s an Exodia.</p>' : ''}
      ${view.exodiaOpen ? `<div class="rules${view.rulesEnter ? ' enter' : ''}">${pieces.map((piece) => `<div class="rule"><span><b>${piece.name}</b> <span class="muted">· ${piece.rule}</span></span><span class="muted num">${pieceWhen(piece)}</span></div>`).join('')}<div class="exoFoot"><p class="empty">Heavy means your top set is at least 80% of your best. Last 10 days, any program.</p>${exodiaRing(complete)}</div></div>` : ''}
    </section>${brainCard()}
    <p class="section sessionsHead">Sessions${sessions[0] && !view.open.has(sessions[0].date) ? COLUMN_HEAD : ''}</p>
    <div class="list">${sessions.length || inFlight().length ? listWithGhosts(sessions.slice(0, view.homeCount || HOME_PAGE)) : quickStart()}</div>
    ${sessions.length > (view.homeCount || HOME_PAGE) ? `<button class="liftExpand homeMore" data-action="home-more">Show older sessions <span class="muted num">${sessions.length - (view.homeCount || HOME_PAGE)} more</span>${ICONS.chev}</button>` : ''}
  </main>`;
};

const smoothPath = (points) => {
  if (points.length < 2) return '';
  const slopes = points.slice(0, -1).map(([x, y], index) => (points[index + 1][1] - y) / (points[index + 1][0] - x));
  const tangents = points.map((point, index) => {
    if (index === 0) return slopes[0];
    if (index === points.length - 1) return slopes.at(-1);
    if (slopes[index - 1] * slopes[index] <= 0) return 0;
    const tangent = (slopes[index - 1] + slopes[index]) / 4;
    const limit = 3 * Math.min(Math.abs(slopes[index - 1]), Math.abs(slopes[index]));
    return Math.sign(tangent) * Math.min(Math.abs(tangent), limit);
  });
  return points.slice(0, -1).reduce((path, [x, y], index) => {
    const [nextX, nextY] = points[index + 1];
    const third = (nextX - x) / 3;
    return `${path} C${x + third},${y + tangents[index] * third} ${nextX - third},${nextY - tangents[index + 1] * third} ${nextX},${nextY}`;
  }, `M${points[0][0]},${points[0][1]}`);
};

const niceStep = (span) => [5, 10, 20, 25, 50, 100].find((step) => span / step <= 4) || 200;

const monthlyBest = (points) => {
  /* Sets over 20 reps say little about strength, but a day made only of them (30 sit-ups) still gets its dot: they
     were dropped, so Decline Sit Up showed 1 of its 3 sessions (Romi, 14 Dec). */
  const usable = points
    .map((point) => ({ ...point, sets: point.sets.some((set) => Number(set.reps) <= 20) ? point.sets.filter((set) => Number(set.reps) <= 20) : point.sets }))
    .filter((point) => point.sets.length);
  // Every session gets its own dot (the count in the lift list matches what you see); only a long history, too many
  // dots to tap, keeps the best of each month.
  if (usable.length <= 36) return usable;
  const months = new Map();
  for (const point of usable) {
    const key = point.date.slice(0, 7);
    const month = months.get(key) || { date: point.date, value: 0, sets: [], topKg: -1 };
    const top = Math.max(...point.sets.map((set) => Number(set.kg)));
    if (top > month.topKg) Object.assign(month, { date: point.date, topKg: top });
    month.value = Math.max(month.value, point.value);
    month.sets.push(...point.sets);
    months.set(key, month);
  }
  // The latest session always gets its own dot, so the most recent top set can be tapped.
  const latest = usable.at(-1);
  const kept = [...months.values()];
  if (kept.at(-1).date !== latest.date) {
    const month = kept.at(-1);
    if (month.date.slice(0, 7) === latest.date.slice(0, 7)) month.sets = month.sets.filter((set) => !latest.sets.includes(set));
    kept.push(latest);
  }
  return kept;
};

// A range with no sessions keeps the chart's frame (same height, faint grid in this lift's own kg range) with a
// calm line in the middle: when it was last done, and one tap to see all of it.
const emptyChart = (name, all) => {
  const values = all.map((point) => point.value).filter((value) => value > 0);
  const top = Math.max(...values, 20);
  const bottom = Math.min(...values, top);
  const step = niceStep(top - bottom || 10);
  const low = Math.floor(bottom / step) * step;
  const high = Math.max(low + step, Math.ceil(top / step) * step);
  const ticks = Array.from({ length: Math.round((high - low) / step) + 1 }, (unused, index) => high - index * step).filter((tick, index, list) => list.length <= 6 || index % 2 === 0);
  const last = all.at(-1);
  const range = view.range === 90 ? '3 months' : view.range === 180 ? '6 months' : 'year';
  return `<div class="trend trendEmpty" role="img" aria-label="No ${esc(name)} in the last ${range}">
    ${ticks.map((tick) => `<span class="tick" style="top:${(((high - tick) / (high - low)) * 100).toFixed(2)}%"><b class="num">${tick}</b></span>`).join('')}
    <div class="emptyChart"><p class="emptyTitle">No ${esc(name)} in the last ${range}</p>${last ? `<p class="emptySub">Last time ${dayLabel(last.date)}</p>` : ''}<button class="chip" data-action="range" data-days="0"><span class="chipFace">Show all time</span></button></div>
  </div>
  <div class="axis num"><span>${dayLabel(addDays(todayIso(), -view.range))}</span><span>Today</span></div>`;
};
// Reading a graph (Marcus, 28 Dec: "you can use your thumb to drag around"): a finger or a held mouse along it, or the mouse just resting
// on it, reads the nearest day; let go and it stays there (trendTo, 20-gestures). What it reads stands on two lines under the graph that are
// always there, the latest day until you pick one, so nothing on the page moves for it. One graph at a time: trendRead is the one on screen.
let trendRead = null;
const trendReader = (rows, x, says) => {
  trendRead = { days: rows.map((row) => ({ date: row.date, left: x(row.date) / 10 })), last: rows.at(-1).date, says: (date) => {
    const row = rows.find((one) => one.date === date) || rows.at(-1);
    return `<span class="pickDay"><b>${dayLabel(row.date)}</b><span class="pickOpen">Open day${ICONS.chevRight}</span></span><span class="readSays">${says(row)}</span>`;
  } };
  const picked = rows.find((row) => row.date === view.chartPick);
  return { picked, line: `<i class="readLine" style="left:${picked ? x(picked.date) / 10 : 0}%"${picked ? '' : ' hidden'}></i>`, info: `<button class="pickInfo num" data-action="jump-session" data-date="${(picked || rows.at(-1)).date}">${trendRead.says(picked?.date)}</button>` };
};
const readDot = (row, picked, x, top, kind, label) => `<button class="dot${kind}${row === picked ? ' on' : ''}" data-action="pick-point" data-date="${row.date}" style="left:${x(row.date) / 10}%;top:${top / 10}%" aria-label="${dayLabel(row.date)}, ${label}"></button>`;
// Reps (or seconds) per day for lifts done without added weight: one line, a dot per session, same frame as chartFor.
const countChart = (points) => {
  const timed = points.some((point) => point.sets.some(isHold));
  const amount = (set) => Number(timed ? set.sec || 0 : set.reps) || 0;
  const rows = points.map((point) => {
    const top = point.sets.reduce((winner, set) => (!winner || amount(set) > amount(winner) ? set : winner), null);
    return { date: point.date, value: amount(top), top };
  });
  const all = rows.map((row) => row.value);
  const step = [1, 2, 5, 10, 20, 25, 50, 100].find((size) => (Math.max(...all) - Math.min(...all) || 10) / size <= 4) || 200;
  const low = Math.max(0, Math.floor(Math.min(...all) / step) * step);
  const high = Math.max(low + step, Math.ceil(Math.max(...all) / step) * step);
  const first = parseIso(rows[0].date).getTime();
  const span = Math.max(1, parseIso(rows.at(-1).date).getTime() - first);
  const order = new Map(rows.map((row, index) => [row.date, index]));
  const x = (date) => (rows.length === 1 ? 500 : 0.8 * (order.get(date) / (rows.length - 1)) * 1000 + 0.2 * ((parseIso(date).getTime() - first) / span) * 1000);
  const y = (value) => ((high - value) / (high - low)) * 1000;
  const ticks = Array.from({ length: Math.round((high - low) / step) + 1 }, (unused, index) => high - index * step);
  const unit = timed ? 'Seconds' : 'Reps';
  const said = (set) => (timed ? `${set.sec} s` : `${Number(set.kg) > 0 ? set.kg : 'BW'} × ${set.reps}`), { picked, line, info } = trendReader(rows, x, (row) => said(row.top));
  return `<div class="chips lineChips"><button class="lineChip lift" aria-pressed="true" tabindex="-1"><i></i>${unit}</button></div>
  <div class="trend reads" role="img" aria-label="${unit} over time">
    ${ticks.map((tick) => `<span class="tick" style="top:${(y(tick) / 10).toFixed(2)}%"><b class="num">${tick}</b></span>`).join('')}
    <div class="plot">
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><path d="${smoothPath(rows.map((row) => [x(row.date), y(row.value)]))}" class="lineLift" vector-effect="non-scaling-stroke"/></svg>
      ${line}${rows.map((row) => readDot(row, picked, x, y(row.value), '', said(row.top))).join('')}
    </div>
  </div>
  <div class="axis num"><span>${dayLabel(rows[0].date)}</span><span>${dayLabel(rows.at(-1).date)}</span></div>
  ${info}`;
};
const chartFor = (allPoints, goal = null) => {
  /* No added weight on any day (sit-ups, dips at bodyweight, planks): the chart shows reps (seconds for holds), since a
     line along 0 kg shows nothing. */
  const unweighted = allPoints.every((point) => point.sets.every((set) => !(Number(set.kg) > 0)));
  const points = unweighted ? allPoints.filter((point) => point.sets.length) : monthlyBest(allPoints);
  if (points.length === 0) return '';
  if (unweighted) return countChart(points);
  let bestSingle = 0;
  let bestSoFar = 0;
  const rows = points.map((point) => {
    const top = point.sets.reduce((winner, set) => (!winner || Number(set.kg) > Number(winner.kg) ? set : winner), null);
    const single = Math.max(0, ...point.sets.filter((set) => Number(set.reps) === 1).map((set) => Number(set.kg)));
    const isPr = single > bestSingle && bestSingle > 0;
    bestSingle = Math.max(bestSingle, single);
    const rose = Math.round(point.value * 10) > Math.round(bestSoFar * 10);
    bestSoFar = Math.max(bestSoFar, point.value);
    return { date: point.date, lifted: Number(top.kg), top, from: estimateSet({ sets: point.sets }), sessionEstimate: point.value, estimate: bestSoFar, isPr, rose };
  });
  return kgChart(rows, goal, ['Weight lifted', 'e1RM'], (row) => `<span class="nw">${row.top.kg} × ${row.top.reps}</span>${row.top.rpe ? ` @ RPE ${row.top.rpe}` : ''}${row.isPr ? ' · 1RM PR' : ''}${row.sessionEstimate > 0 ? ` · e1RM ${Math.round(row.sessionEstimate)} kg${row.from && (row.from.kg !== row.top.kg || row.from.reps !== row.top.reps) ? ` from ${row.from.kg} × ${row.from.reps}` : ''}` : ''}`, (row) => `${row.top.kg} × ${row.top.reps}`);
};
// The two lines in kg, of a lift or of the total: what was really lifted, and the e1RM your sets add up to.
const kgChart = (rows, goal, names, says, liftSays) => {
  const lines = { lift: view.lines?.lift !== false, est: view.lines?.est !== false }, lifts = rows.filter((row) => row.lifted > 0);
  const values = rows.flatMap((row) => [...(lines.lift && row.lifted > 0 ? [row.lifted] : []), ...(lines.est ? [row.estimate] : [])]);
  const all = values.length ? values : rows.map((row) => row.lifted || row.estimate);
  /* The lift's next level as a dashed line, when it's near enough that your own lines keep their shape (28 Dec). Only for a one-rep max
     in kg, which is what the e1RM line is; an RPE can put that line past it already, and then it says nothing. */
  const target = goal && goal.next <= 5 && !goal.lift.reps && lines.est ? liftTarget(goal, goal.next) : null, peak = Math.max(...all), reach = peak - Math.min(...all) || 10;
  const goalKg = target && target.value > peak && target.value - peak <= reach * 0.6 ? target.value : 0;
  if (goalKg) all.push(goalKg);
  const step = niceStep(Math.max(...all) - Math.min(...all) || 10);
  const low = Math.floor(Math.min(...all) / step) * step;
  const high = Math.max(low + step, Math.ceil(Math.max(...all) / step) * step);
  const first = parseIso(rows[0].date).getTime();
  const span = Math.max(1, parseIso(rows.at(-1).date).getTime() - first);
  // Mostly even spacing so every dot can be tapped, with a little real time mixed in for the shape.
  const order = new Map(rows.map((row, index) => [row.date, index]));
  const x = (date) => (rows.length === 1 ? 500 : 0.8 * (order.get(date) / (rows.length - 1)) * 1000 + 0.2 * ((parseIso(date).getTime() - first) / span) * 1000);
  const y = (value) => ((high - value) / (high - low)) * 1000;
  const ticks = Array.from({ length: Math.round((high - low) / step) + 1 }, (unused, index) => high - index * step);
  const { picked, line, info } = trendReader(rows, x, says);
  const path = (key) => smoothPath((key === 'lifted' ? lifts : rows).map((row) => [x(row.date), y(row[key])]));
  return `<div class="chips lineChips">${[['lift', names[0]], ['est', names[1]]].map(([key, label]) => `<button class="lineChip ${key}" data-action="toggle-line" data-line="${key}" aria-pressed="${lines[key]}"><i></i>${label}</button>`).join('')}${infoButton()}</div>
  <div class="trend reads" role="img" aria-label="${names[0]} and ${names[1]} over time">
    ${ticks.map((tick) => `<span class="tick" style="top:${(y(tick) / 10).toFixed(2)}%"><b class="num">${tick}</b></span>`).join('')}
    ${goalKg ? `<span class="goalLine" style="top:${(y(goalKg) / 10).toFixed(2)}%"><b class="num">${LEVELS[goal.next - 1]} ${goalKg}</b></span>` : ''}
    <div class="plot">
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
        ${lines.est ? `<path d="${path('estimate')}" class="lineEst" vector-effect="non-scaling-stroke"/>` : ''}
        ${lines.lift ? `<path d="${path('lifted')}" class="lineLift" vector-effect="non-scaling-stroke"/>` : ''}
      </svg>
      ${line}${lines.est ? rows.filter((row) => row.rose).map((row) => readDot(row, picked, x, y(row.estimate), ' est', `e1RM ${Math.round(row.estimate)} kg`)).join('') : ''/* a dot where a set took your e1RM up (Marcus, 28 Dec: "that one can have dots too") */}
      ${lines.lift ? lifts.map((row) => readDot(row, picked, x, y(row.lifted), row.isPr ? ' pr' : '', liftSays(row))).join('') : ''}
    </div>
  </div>
  <div class="axis num"><span>${dayLabel(rows[0].date)}</span><span>${dayLabel(rows.at(-1).date)}</span></div>
  ${info}`;
};

// Top of the body to the bottom (Marcus, 15 Nov), so the list reads the way the figure stands.
const MUSCLES = [
  ['traps', 'Traps'], ['shoulders', 'Shoulders'], ['rearDelts', 'Rear delts'], ['chest', 'Chest'], ['upperBack', 'Upper back'], ['biceps', 'Biceps'], ['triceps', 'Triceps'], ['forearms', 'Forearms'],
  ['abs', 'Abs'], ['lowerBack', 'Lower back'], ['glutes', 'Glutes'], ['quads', 'Quads'], ['adductors', 'Adductors'], ['hamstrings', 'Hamstrings'], ['calves', 'Calves'],
];
// <muscles> Which muscles a lift works: [muscles worked hard, muscles helping (half a set)].
// Every library lift has its muscles written out (LIFT_MUSCLES). Only a name the library doesn't know falls back to
// MUSCLE_RULES, read from the name with brand words taken out (Marcus, 30 Nov: "Decline Sit Up" counted as chest
// because "decline" sat in the bench rule; "Iso-lateral Bench (Hammer Strength)" counted as biceps because of
// "Hammer"). tools/muscle-check.cjs checks every library name, alias and a few hundred made-up variants on each ship.
const PRESS_HELP = ['shoulders', 'triceps'], ROW_HELP = ['biceps', 'traps', 'rearDelts'], PULL_HELP = ['biceps'], CURL_HELP = ['forearms'];
const DEADLIFT = [['hamstrings', 'glutes', 'lowerBack', 'traps'], ['upperBack', 'forearms']], SQUAT = [['quads', 'glutes'], ['adductors']];
const LIFT_MUSCLES = {
  'Bench Press': [['chest'], PRESS_HELP], 'Incline Bench Press': [['chest'], PRESS_HELP], 'Incline Dumbbell Press': [['chest'], PRESS_HELP],
  'Dumbbell Bench Press': [['chest'], PRESS_HELP], 'Pause Bench Press': [['chest'], PRESS_HELP], 'Smith Machine Bench Press': [['chest'], PRESS_HELP], 'Incline Smith Bench': [['chest'], PRESS_HELP],
  'Decline Bench Press': [['chest'], PRESS_HELP], 'Machine Chest Press': [['chest'], PRESS_HELP],
  'Close-Grip Bench Press': [['triceps'], ['chest', 'shoulders']], 'Dips': [['triceps'], ['chest']],
  'Overhead Press': [['shoulders'], ['triceps']], 'Seated Overhead Press': [['shoulders'], ['triceps']], 'Seated Dumbbell Press': [['shoulders'], ['triceps']],
  'Dumbbell Shoulder Press': [['shoulders'], ['triceps']], 'Machine Shoulder Press': [['shoulders'], ['triceps']],
  'Lateral Raise': [['shoulders'], []], 'Cable Lateral Raise': [['shoulders'], []], 'Machine Lateral Raise': [['shoulders'], []],
  'Cable Fly': [['chest'], ['shoulders']], 'Face Pull': [['rearDelts'], ['traps']],
  'Deadlift': DEADLIFT, 'Sumo Deadlift': DEADLIFT, 'Pause Deadlift': DEADLIFT, 'Deficit Deadlift': DEADLIFT, 'Trap Bar Deadlift': [['quads', 'glutes', 'hamstrings', 'lowerBack', 'traps'], ['upperBack', 'forearms']],
  'Rack Pull': [['lowerBack', 'glutes', 'traps'], ['hamstrings', 'upperBack', 'forearms']],
  'Romanian Deadlift': [['hamstrings'], ['glutes', 'lowerBack']], 'Stiff-Legged Deadlift': [['hamstrings'], ['glutes', 'lowerBack']],
  'Barbell Row': [['upperBack'], ROW_HELP], 'Pendlay Row': [['upperBack'], ROW_HELP], 'Dumbbell Row': [['upperBack'], ROW_HELP],
  'Seated Cable Row': [['upperBack'], ROW_HELP], 'T-Bar Row': [['upperBack'], ROW_HELP],
  'Pull-Up': [['upperBack'], PULL_HELP], 'Chin-Up': [['upperBack'], PULL_HELP], 'Lat Pulldown': [['upperBack'], PULL_HELP],
  'Close-Grip Lat Pulldown': [['upperBack'], PULL_HELP], 'Reverse-Grip Lat Pulldown': [['upperBack'], PULL_HELP],
  'Lat Pullover': [['upperBack'], ['chest']], 'Dumbbell Pullover': [['upperBack'], ['chest']],
  'Squat': SQUAT, 'Hack Squat': SQUAT, 'Front Squat': SQUAT, 'Split Squat': SQUAT, 'Leg Press': SQUAT, 'Pause Squat': SQUAT,
  'Box Squat': SQUAT, 'Safety Bar Squat': SQUAT, 'Smith Machine Squat': SQUAT,
  'Hip Thrust': [['glutes'], []], 'Hip Abduction Machine': [['glutes'], []], 'Reverse Hyperextension': [['lowerBack'], ['glutes', 'hamstrings']],
  'Seated Leg Curl': [['hamstrings'], []], 'Lying Leg Curl': [['hamstrings'], []], 'Leg Extension': [['quads'], []],
  'Calf Raise': [['calves'], []], 'Seated Calf Raise': [['calves'], []],
  'Barbell Curl': [['biceps'], CURL_HELP], 'Dumbbell Curl': [['biceps'], CURL_HELP], 'Incline Dumbbell Curl': [['biceps'], CURL_HELP],
  'Preacher Curl': [['biceps'], CURL_HELP], 'EZ Curl': [['biceps'], CURL_HELP], 'Cable Curl': [['biceps'], CURL_HELP], 'Hammer Curl': [['biceps', 'forearms'], []],
  'Triceps Pushdown': [['triceps'], []], 'Rope Pushdown': [['triceps'], []], 'Skull Crusher': [['triceps'], []], 'Overhead Triceps Extension': [['triceps'], []],
};
// Names the library doesn't know. First match wins, so the most specific movement comes first and the words that
// only say how (incline, decline, seated, close-grip) or on what (a brand, a machine) never decide on their own.
const MUSCLE_RULES = [
  // Holds (Romi, 26 Nov), before the patterns their names would also match.
  [/planche/, ['shoulders', 'chest'], ['triceps', 'abs']],
  [/front lever|back lever|\blevers?\b/, ['upperBack', 'abs'], ['biceps', 'rearDelts']],
  [/handstand/, ['shoulders'], ['triceps', 'traps']],
  [/\bl-?\s?sits?\b|hollow|v-?sit/, ['abs'], ['triceps', 'quads']],
  [/dead ?hang/, ['forearms'], ['upperBack']],
  [/wall ?sit/, ['quads'], ['glutes']],
  [/wrist|forearm|farmer|gripper|grip trainer|grip work/, ['forearms']],
  [/leg curl|hamstring curl|nordic|ham curl/, ['hamstrings']],
  [/leg ext/, ['quads']],
  [/back ext|hyperext|reverse hyper|good morning/, ['lowerBack'], ['glutes', 'hamstrings']],
  [/romanian|\brdl\b|stiff|\bsldl\b|rumänsk|raka? marklyft/, ['hamstrings'], ['glutes', 'lowerBack']],
  [/rack pull|block pull/, ['lowerBack', 'glutes', 'traps'], ['hamstrings', 'upperBack', 'forearms']],
  // The traps hold a deadlift's whole weight (they're its main lift in the Strength view), so they count fully.
  [/trap.?bar|hex.?bar/, ['quads', 'glutes', 'hamstrings', 'lowerBack', 'traps'], ['upperBack', 'forearms']],
  [/deadlift|\bdl\b|marklyft/, ['hamstrings', 'glutes', 'lowerBack', 'traps'], ['upperBack', 'forearms']],
  [/shrug/, ['traps'], ['forearms']],
  // Core before anything a sit-up or crunch could also be called (decline, incline, machine, cable).
  [/crunch|sit.?ups?\b|situp|plank|\babs?\b|ab wheel|rollout|roll.?out|leg raise|knee raise|toes to bar|core|oblique|russian twist|dead ?bug|pallof/, ['abs']],
  [/calf|calves|tåhäv|vadpress/, ['calves']],
  [/hack|leg press|benpress|squat|knäböj|\bböj|frontböj|lunge|split|\bbss\b|step.?up|\bssb\b/, ['quads', 'glutes'], ['adductors']],
  [/glute.*kick|kick.*glute|donkey|hip thrust|höftlyft|glute|bridge|abduct/, ['glutes']],
  [/adduct/, ['adductors']],
  [/pull.?over/, ['upperBack'], ['chest']],
  [/face pull|rear delt|reverse.*fl[iy]|reverse pec|rear fl|band pull/, ['rearDelts'], ['traps']],
  [/kick.?back/, ['triceps']],
  [/close.?grip.*bench|\bdips?\b/, ['triceps'], ['chest']],
  [/pulldown|pull.?down|pull.?ups?\b|chin.?ups?\b|\bchins\b|\blats?\b(?! ?raises?)|latsdrag|latdrag|räckhäv/, ['upperBack'], ['biceps']],
  [/upright/, ['shoulders'], ['traps']],
  [/\brows?\b|rodd/, ['upperBack'], ['biceps', 'traps', 'rearDelts']],
  [/tricep|pushdown|push.?down|skull|extension|french/, ['triceps']],
  [/hammer/, ['biceps', 'forearms']],
  [/curl/, ['biceps'], ['forearms']],
  [/lateral|\blat raises?\b|side raises?|front raise|\bdelts?\b|y.?raise/, ['shoulders']],
  [/\bfl(y|ye|ies|yes|ys)\b|crossover|pec deck|\bpec\b/, ['chest'], ['shoulders']],
  [/overhead|\bohp\b|shoulder|military|militär|arnold|push press|axelpress|stående press|(seated|standing)( dumbbell| db| barbell| smith)? press/, ['shoulders'], ['triceps']],
  [/bench|bänk|\bbp\b|chest|push.?ups?\b|incline|decline|press/, ['chest'], ['shoulders', 'triceps']],
];
// Brand and machine words say nothing about the muscle (Hammer Strength, Iso-lateral, HS, Nautilus, Technogym).
const muscleName = (name) => String(name || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/hammer strength|iso.?lateral|\bhs\b|\bmrs\b|nautilus|nutilus|technogym|life ?fitness|cybex|matrix|gym80/g, ' ').replace(/\s+/g, ' ').trim();
const muscleMemo = new Map();
const musclesFor = (name) => {
  if (muscleMemo.has(name)) return muscleMemo.get(name);
  const known = LIBRARY.find((entry) => entry.name.toLowerCase() === String(name || '').toLowerCase());
  const own = known && LIFT_MUSCLES[known.name];
  const clean = muscleName(name);
  const rule = own ? null : MUSCLE_RULES.find(([pattern]) => pattern.test(clean)) || null;
  const found = own ? [null, own[0], own[1]] : rule || null;
  muscleMemo.set(name, found);
  return found;
};
// </muscles>
// Cardio on the muscles it works, by what it was: [name pattern, muscles worked, muscles helping, minutes from which it's
// intense by default]. First match wins. Plain "Cardio", walks, yoga and anything unknown touch nothing.
// Intense by default (Marcus, 7 Dec): a match, a run, a spin class or plyos always; 10–15 min on a bike is a warm-up,
// an hour or more isn't. See cardioIntense in 05-recovery: only intense cardio counts on the recovery body.
const CARDIO_RULES = [
  [/cross.?country|längd|langd|nordic|xc|skate ski|ski erg|skierg/, ['upperBack', 'triceps', 'quads', 'glutes'], ['shoulders', 'abs'], 45],
  [/ski|snowboard|slalom|alpin|utför/, ['quads', 'glutes'], ['adductors', 'abs'], 90],
  [/swim|simn/, ['upperBack', 'shoulders'], ['triceps', 'chest'], 30],
  [/run|jog|sprint|löp|trail|interval/, ['quads', 'hamstrings', 'calves'], ['glutes'], 15],
  [/football|soccer|fotboll|futsal|rugby|basket|handball|handboll|floorball|innebandy|hockey/, ['quads', 'hamstrings', 'calves', 'adductors'], ['glutes'], 0],
  [/spin|peloton/, ['quads', 'glutes'], ['calves', 'hamstrings'], 0],
  [/cycl|bike|biking|cykel/, ['quads', 'glutes'], ['calves', 'hamstrings'], 60],
  [/row|rodd|erg/, ['upperBack', 'quads'], ['biceps', 'glutes', 'lowerBack'], 20],
  [/padel|tennis|squash|badminton|pickleball|table tennis|pingis/, ['shoulders', 'forearms'], ['quads', 'calves'], 60],
  [/box|kick|muay|mma/, ['shoulders'], ['triceps', 'abs'], 30],
  [/climb|boulder|klättr/, ['forearms', 'upperBack'], ['biceps'], 45],
  [/stair|trapp|step/, ['quads', 'glutes', 'calves'], [], 20],
  [/hik|vandr/, ['quads', 'glutes', 'calves'], [], 120],
  [/ellip|cross.?trainer|crosstrainer/, ['quads'], ['glutes', 'calves'], 45],
  [/plyo|jump|hopp/, ['calves', 'quads'], ['glutes'], 0],
];

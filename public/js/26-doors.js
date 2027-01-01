// The way between your three places: the log, the brain and the map. Two small icons in the box's own row, always the two
// places you are not in. Home always comes first, before the calendar and the others (Marcus, 1 Jan: "always home is like the most
// important thing. We can't have calendar then home or calendar then brain then home"). Until then the one you tapped became the way
// back in the same spot; between Mind and the map it still does. One dark
// takes you straight there, and each place is as you left it. The box itself comes along to the Earth too, so they never move.
// Shown only where both the brain and the Earth are on (betas).
const placeNow = () => (earth ? 'earth' : view.brain ? 'brain' : 'log');
const doorIcon = (path) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const DOORS = {
  log: ['Training log', ICONS.home.replace('stroke-width="2"', 'stroke-width="1.7"')],
  brain: ['Mind', doorIcon('<path d="M12 5.3a3 3 0 0 0-5.7-.6 3.4 3.4 0 0 0-2.5 4.9 3.7 3.7 0 0 0 .5 6.2 3.7 3.7 0 0 0 4.5 3.7 2.7 2.7 0 0 0 3.2-1.7 2.7 2.7 0 0 0 3.2 1.7 3.7 3.7 0 0 0 4.5-3.7 3.7 3.7 0 0 0 .5-6.2 3.4 3.4 0 0 0-2.5-4.9 3 3 0 0 0-5.7.6zM12 5.3v12.5M8.2 9.2c1 .1 1.8.8 1.9 1.9M15.8 9.2c-1 .1-1.8.8-1.9 1.9M7 14.7c.9-.6 2-.6 2.9 0M17 14.7c-.9-.6-2-.6-2.9 0"/>')],
  earth: ['Map', doorIcon('<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.4 2.5 3.6 5.4 3.6 8.6s-1.2 6.1-3.6 8.6c-2.4-2.5-3.6-5.4-3.6-8.6s1.2-6.1 3.6-8.6z"/>')],
};
const doorsOn = () => brainOn() && earthOn();
const doorsHtml = (here = placeNow()) => {
  const home = boxHome(); /* your body full screen, or a friend: Home first, where the timeline's stands on a page (54-box-up.js) */
  if (!doorsOn() && !home) return '';
  const door = (place) => `<button class="roundBtn door" data-door="${place}" aria-label="${home && place === 'log' ? 'Home' : DOORS[place][0]}">${DOORS[place][1]}</button>`;
  if (menuHasDoors(here)) return `<nav class="doors" aria-label="Go to">${home ? '' : timeDoor()}${doorsOn() && here !== 'earth' ? door('earth') : ''}</nav>`; /* 55-menus.js: Home and Mind stand there */
  if (!doorsOn()) return `<nav class="doors" aria-label="Go to">${door('log')}</nav>`;
  return `<nav class="doors" aria-label="Go to">${home || here !== 'log' ? door('log') : ''}${home ? '' : timeDoor()}${['brain', 'earth'].filter((place) => place !== here).map(door).join('')}</nav>`;
};
// The words on the Earth end above the box.
const doorsOver = () => {
  const bar = document.querySelector('.dock .prompt')?.getBoundingClientRect(), root = document.documentElement;
  if (!earth || !bar?.width || root.classList.contains('keyboard')) return;
  const y = root.classList.contains('turned') ? innerHeight - bar.top : bar.top; /* the box lies along the short side of a turned phone */
  earth.box.style.setProperty('--doors', `${Math.max(0, Math.round((earth.box.clientHeight || innerHeight) - y - 20))}px`);
};
// Where you were in the brain and on the Earth, for as long as Exodia is open.
let brainLeft = null, earthLeft = null, doorSoon = 0;
const doorGo = (place) => {
  clearTimeout(doorSoon);
  if (veilBusy) { doorSoon = setTimeout(() => doorGo(place), 40); return; } /* the dark is still on its way: the tap waits for it */
  const here = placeNow();
  if (here === place && boxHome()) { boxGoHome(); return; }
  if (here === place) return;
  if (view.menu && place === 'brain') { mindGo(brainLeft || undefined); return; } /* from the menu: it closes behind you */
  document.activeElement?.blur?.();
  if (here === 'brain') brainLeft = { ...view.brain, body: false };
  if (here === 'earth') earthLeft = earthKept();
  if (place === 'earth') {
    if (view.time) { earthOpen(view.time); return; } /* the timeline goes along, on its day */
    /* from an open note: straight to its flight or place, as its own small Earth would */
    const note = here === 'brain' && view.brainNotes.find((one) => one.id === view.brain.note), made = document.createElement('template');
    made.innerHTML = note ? placeSpot(note) : '';
    const spot = made.content.querySelector('[data-earth]')?.dataset;
    if (spot?.trip) { earthOpen(spot.earth || null, 0, spot.trip); return; }
    if (!earthLeft || (earthLeft.live && !earthLeft.trip && !earthLeft.cam && !earthLeft.steps?.length)) { earthOpen(); return; }
    earthLoad();
    throughDark(here === 'brain' ? 'out' : 'in', () => earthShow(earthLeft.live ? Date.now() : earthLeft.at, earthLeft.live, false, earthLeft.trip, earthLeft.cam, earthLeft.strip, earthLeft.steps));
    return;
  }
  if (here !== 'earth') { if (place === 'log') brainClose(); else brainOpen(brainLeft || undefined); return; }
  /* from the Earth: what is under it changes in the same dark */
  if (place === 'log') { earth.leaving = true; throughDark('out', () => { earthGone(); if (view.brain) brainLeave(); }); return; }
  if (view.brain) { earthClose(); return; }
  if (body3dState === 'failed') { earthClose(); return; }
  earth.leaving = true;
  if (!brainReady()) loadBody3d();
  throughDark('out', () => { earthGone(); if (brainReady()) brainEnter(brainLeft || undefined); }, brainReady() ? null : brainComing());
};
document.addEventListener('click', (event) => {
  const door = event.target.closest?.('[data-door]');
  if (!door) return;
  event.preventDefault(); event.stopImmediatePropagation();
  doorGo(door.dataset.door);
}, true);

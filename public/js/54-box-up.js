'use strict';
// The box where it is out of sight (Marcus, 1 Jan: "Find pages where we don't see the prompt box and have it so that you can swipe it up. Maybe
// you're full screen looking at the anatomy, but then you want to go home. Then we already have that mechanic to swipe up"): the same way as the
// Wrapped's chapters (53-chapters.js). A finger swipes up anywhere over the body and the box follows it, down and it goes; brought up by you it
// stays. On the computer it is there while the mouse is down there, or when you begin to type. It is the one box of every page, never a second
// one, with Home among its icons. What stands at the foot goes up with it, and the body gets as much smaller by the graphics alone, so it is seen
// whole. Held by tools/box-up-check.cjs.
const BOX_LOW = 120, BOX_GLIDE = { duration: 340, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }; /* as the chapters: PARTS_LOW, .wrapTime */
// Where you are without the box, '' where it stands by itself. Not where something waits for its own Done, nor in the brief and the Wrapped, whose
// swipe up brings the chapters, nor on the music page (Marcus, 28 Dec: no swipes there).
const boxWhere = () => {
  if (onboarding() || view.moment || view.together?.picking && view.route === 'together' || inside || earth || brief) return '';
  if (view.brain) return view.brain.body ? 'mind' : '';
  const friend = view.route === 'friend' && featureOn('friends');
  if (view.body3dOpen) return !friend && time ? '' /* the timeline brought the box already */ : 'body';
  return view.route === 'together' && view.squadFull ? 'squad' : friend ? 'friend' : '';
};
const boxHome = () => ['body', 'squad', 'friend'].includes(boxWhere()); /* Home stands among the box's icons there, where the timeline's is otherwise: the clock is at the body */
let boxAt = '', boxUp = false, boxByMouse = false, boxDrag = null, boxLate = 0, boxBar = null, boxLift = 0 /* how far what stands at the foot is up by it now, px */;
const boxTall = () => { const dock = document.querySelector('.dock'); return dock ? dockBox(dock) : 0; };
// On the computer the mouse brings it, over what you look at, and nothing else moves. Where a switch or the timeline stands at the foot the mouse is
// on its way to that, so there the small line brings it, and they go up with it as on the phone.
const boxLine = () => !desktopQuery.matches || Boolean(time || document.querySelector('.body3dModes, .tgStage.full .tgRadios'));
const boxRises = () => [...document.querySelectorAll(`${time && desktopQuery.matches || document.documentElement.classList.contains('timeBody') ? '' : '.openTools, '}.body3dModes, .body3dOver .body3dName, .timeline:not(.wrapTime), .tgStage.full > :is(.tgNames, .tgRadios)`), boxBar].filter(Boolean);
/* the body, as much smaller as the box is high. Over the timeline that is its own work (timeStage) */
const boxFigure = (rise, glide) => {
  boxLift = boxLine() ? rise : 0; if (!boxLine()) return;
  const squad = document.querySelector('.tgStage.full .tgSquad'); if (squad) { const all = squad.clientHeight; squad.style.transformOrigin = '50% 0'; squad.style.transition = glide && !reducedMotion.matches ? 'scale 0.34s cubic-bezier(0.2, 0.8, 0.2, 1)' : 'none'; squad.style.scale = rise > 0 ? ((all - rise) / all).toFixed(4) : ''; return; }
  if (time) { if (time.host !== 'earth') timeStage(undefined, glide); return; }
  const over = document.querySelector('.body3dOver.on'), whole = over?.clientHeight; if (!whole) return;
  over.style.setProperty('--figMove', glide && !reducedMotion.matches ? 'scale 0.34s cubic-bezier(0.2, 0.8, 0.2, 1)' : 'none');
  over.style.setProperty('--figScale', rise > 0 ? ((whole - rise) / whole).toFixed(4) : '1');
};
/* by: how much of it is in sight, px. Only the finger's own pictures are written here; where it rests stands in the stylesheet */
const boxPut = (by) => {
  const tall = boxDrag.tall, root = document.documentElement; root.classList.add('boxHeld');
  document.querySelector('.dock').style.transform = `translateY(${tall - by}px)`;
  for (const one of boxLine() ? boxRises() : [boxBar]) one.style.translate = `0 ${-by}px`;
  boxFigure(by, false);
};
const boxShow = (up, from = boxUp ? boxTall() : 0) => {
  boxStays(); const root = document.documentElement, dock = document.querySelector('.dock'); if (!dock || (up && !boxAt)) return;
  const tall = boxTall(), to = up ? tall : 0, was = boxUp; boxUp = up; if (!up) { boxByMouse = false; if (showSheet()) closeTray(); if (dock.contains(document.activeElement)) document.activeElement.blur(); }
  if (up) setVar('--boxRise', `${tall}px`);
  dock.style.transform = ''; for (const one of boxRises()) one.style.translate = '';
  root.classList.remove('boxHeld'); root.classList.toggle('boxUp', up); boxBar?.setAttribute('aria-expanded', String(up)); boxBar?.setAttribute('aria-label', up ? 'Put the box away' : 'Bring up the box');
  if (up && !was) syncDock();
  boxFigure(to, true);
  if (reducedMotion.matches || from === to) return;
  root.classList.add('boxHeld'); /* in sight all the way down */
  const glide = dock.animate([{ transform: `translateY(${tall - from}px)`, visibility: 'visible', opacity: 1, zIndex: 86 }, { transform: `translateY(${tall - to}px)`, visibility: 'visible', opacity: 1, zIndex: 86 }], BOX_GLIDE); glide.onfinish = glide.oncancel = () => { if (!boxDrag?.on) root.classList.remove('boxHeld'); };
  for (const one of boxLine() ? boxRises() : [boxBar]) one.animate([{ translate: `0 ${-from}px` }, { translate: `0 ${-to}px` }], BOX_GLIDE);
};
const boxLater = () => { if (!boxLate) boxLate = setTimeout(() => { boxLate = 0; if (boxByMouse && !boxBusy()) boxShow(false); }, 500); };
const boxStays = () => { clearTimeout(boxLate); boxLate = 0; };
const boxBusy = () => Boolean(view.listening || recording || view.draft.trim() || document.querySelector('.dock')?.contains(document.activeElement) || document.querySelector('.dock .confirm'));
// After every redraw and every way in or out. Leaving with the box up it stays in sight while the body flies back, as with the timeline (timeDockDown).
const boxGone = () => { if (boxAt) return; if (document.querySelector('.body3dOver.on') && !view.brain) { setTimeout(boxGone, 50); return; } boxUp = boxByMouse = false; document.documentElement.classList.remove('boxHere', 'boxUp', 'boxHeld'); syncDock(); };
const boxSync = () => {
  const now = boxWhere(), was = boxAt; document.documentElement.classList.toggle('boxLine', Boolean(now) && boxLine()); if (now === was) return; boxAt = now; boxLift = 0;
  if (now && !boxUp && document.activeElement?.id === 'draft') document.activeElement.blur(); /* on the computer the cursor stands in it from the start */ boxDrag = null;
  const root = document.documentElement, under = Boolean(document.querySelector('.body3dOver.on')) && !view.brain && !time && boxUp && !now; root.classList.toggle('boxHere', Boolean(now) || under); root.classList.toggle('boxPage', now === 'friend');
  if (!boxBar) { boxBar = document.createElement('button'); boxBar.type = 'button'; boxBar.className = 'boxBar'; boxBar.setAttribute('aria-label', 'Bring up the box'); boxBar.setAttribute('aria-expanded', 'false'); document.body.append(boxBar); }
  const over = document.querySelector('.body3dOver'); if (over && !time) { over.style.setProperty('--figMove', 'scale 0.28s cubic-bezier(0.2, 0.8, 0.2, 1)'); over.style.setProperty('--figScale', '1'); }
  if (!now) { if (under) boxGone(); else { boxUp = boxByMouse = false; root.classList.remove('boxUp', 'boxHeld'); syncDock(); } return; }
  if (boxUp) { boxUp = boxByMouse = false; root.classList.remove('boxUp', 'boxHeld'); } /* another place: there it waits again until you bring it */
  syncDock();
};
// Home, from the figure or a friend: as its cross does where Home is under it, else the page itself.
const boxGoHome = () => {
  document.activeElement?.blur?.();
  if (view.route === 'home') { document.querySelector('.body3dOver.on .body3dClose')?.click(); return; }
  if (view.squadFull) { view.squadFull = false; viewBack(); }
  location.hash = '#/';
};

/* ---------- the finger, the mouse and the keys ---------- */
const BOX_SKIP = '.timeline, .body3dInfo, .b3dWhy, .tgInfo, .b3dList, .edgeStrip, .handGuide, .overlay, .toast, .sheet, .grabber, .slashList, .tgWho, .whenStrip, textarea';
document.addEventListener('pointerdown', (event) => {
  boxDrag = null; const { target } = event; if (!boxAt || event.pointerType === 'mouse' || !event.isPrimary || document.documentElement.classList.contains('keyboard') || turn || veilBusy || document.querySelector('.dock.open')) return;
  if (target !== boxBar && (target.closest?.(BOX_SKIP) || (boxAt === 'friend' && !target.closest?.('.backDock, .dock')))) return;
  boxDrag = { id: event.pointerId, target, x: event.clientX, y: event.clientY, on: false, tall: 0, by: 0, seen: [] };
}, true);
document.addEventListener('pointermove', (event) => {
  const drag = boxDrag; if (!drag || drag.id !== event.pointerId) return;
  const up = drag.y - event.clientY, aside = Math.abs(event.clientX - drag.x);
  if (!drag.on) {
    if (Math.abs(up) < 8 && aside < 8) return;
    if (aside >= Math.abs(up) || (up > 0) === boxUp) { boxDrag = null; return; } /* it turns the body */
    /* the finger is the box's now: the body goes on as it did, a button under it is not tapped */
    drag.on = true; drag.tall = boxTall(); drag.from = boxUp ? drag.tall : 0;
    drag.target.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: event.pointerId, pointerType: event.pointerType })); boxDrag = drag;
    if (!boxUp) syncDock();
  }
  event.stopImmediatePropagation(); drag.by = Math.max(0, Math.min(drag.tall, drag.from + up)); drag.seen = [...drag.seen.slice(-5), [event.timeStamp, event.clientY]]; boxPut(drag.by);
}, true);
for (const kind of ['pointerup', 'pointercancel']) document.addEventListener(kind, (event) => {
  const drag = boxDrag; if (!drag || drag.id !== event.pointerId || !event.isTrusted) return; boxDrag = null; if (!drag.on) return;
  event.stopImmediatePropagation();
  const [first, last] = [drag.seen[0], drag.seen.at(-1)], speed = (first[1] - last[1]) / Math.max(1, last[0] - first[0]);
  boxShow(Math.abs(speed) > 0.5 ? speed > 0 : drag.by > drag.tall * (drag.from ? 0.7 : 0.3), drag.by);
  const eat = (click) => { click.preventDefault(); click.stopImmediatePropagation(); }; document.addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', eat, true), 60);
}, true);
document.addEventListener('click', (event) => { if (event.target !== boxBar) return; event.stopImmediatePropagation(); boxShow(!boxUp); }, true);
document.addEventListener('pointermove', (event) => {
  if (!boxAt || boxAt === 'friend' || boxLine() || event.pointerType !== 'mouse' || event.buttons) return;
  const box = document.querySelector('.dock .prompt')?.getBoundingClientRect(); if (!box) return;
  const over = event.clientX > box.left - 12 && event.clientX < box.right + 12;
  if (over && event.clientY > innerHeight - BOX_LOW && !event.target.closest?.('.timeline, .openTools, .b3dList')) { boxStays(); if (!boxUp) { boxShow(true); boxByMouse = true; } return; }
  if (boxUp && boxByMouse) { if (over && event.clientY > box.top - 12) boxStays(); else boxLater(); }
}, { passive: true });
document.addEventListener('keydown', (event) => { if (boxAt && !boxUp && event.key.length === 1 && event.key !== ' ' && !event.metaKey && !event.ctrlKey && !event.altKey && !event.target.closest?.('input, textarea, select, [contenteditable]')) boxShow(true); }, true); /* you begin to type: in sight, so the cursor can go into it (19-inputs.js) */
addEventListener('resize', () => { if (!boxAt || !boxUp || document.documentElement.classList.contains('keyboard')) return; setVar('--boxRise', `${boxTall()}px`); boxFigure(boxTall(), false); });

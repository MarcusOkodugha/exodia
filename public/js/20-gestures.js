'use strict';
// Swipes and drags: the panel, rows, banners.

/* One line to drag for more or less, wherever text is cut off (Marcus, 26 Dec: "you can bring that up or down"): the panel over
   the box, the notes in Mind, a note while the keyboard is up, and a long text in the box. It moves only what it stands on, and
   each stays where you left it. A tap or a flick goes to the usual size or all the way, as it always did on the panel. */
const GRAB_LEAST = 150, GRAB_TOP = 72, BOX_USUAL = 136; /* Mind's title and one note; under the cross; the box as in .promptInput */
const grabLeft = Object.fromEntries(['mindTop', 'writeTop', 'draftMax', 'timeDay'].map((name) => [name, parseFloat(kept(`exodia.${name}`)) || null])); /* px; null is the usual */
const grabKeep = (name, value) => { grabLeft[name] = value; setVar(`--${name}`, value === null ? '' : `${value}px`); };
const grabSave = () => { for (const [name, value] of Object.entries(grabLeft)) keep(`exodia.${name}`, value === null ? '' : String(value)); }; /* once you let go */
const mindBack = () => { const top = grabLeft.mindTop; setVar('--mindBack', String(top ? Math.max(0, Math.min(1, (window.innerHeight * 0.43 - top) / 60)).toFixed(2) : 0)); };
const mindGrab = () => {
  const list = document.querySelector('.brainOne'), pad = document.documentElement.classList.contains('notePad'), room = pad ? 0 : 28; /* the line's own strip over the title */
  const name = pad ? 'writeTop' : 'mindTop', under = parseFloat(getComputedStyle(list).paddingBottom) || 0 /* the row of buttons and the keyboard, while you write */, bottom = list.getBoundingClientRect().bottom - under, usual = Math.round(bottom - window.innerHeight * (pad ? 0.3 : 0.43) + room);
  return {
    size: () => list.offsetHeight - under, usual, least: GRAB_LEAST, most: Math.round(bottom - GRAB_TOP + room),
    set: (height, animate) => {
      list.style.transition = animate && !reducedMotion.matches ? 'top 0.28s cubic-bezier(0.2, 0.8, 0.2, 1)' : 'none';
      grabKeep(name, height === usual ? null : Math.round(bottom - height + room)); mindBack(); frontAt = null;
    }
  };
};
const boxGrab = () => {
  const draft = document.getElementById('draft'), box = draft.closest('.prompt').getBoundingClientRect(), whole = draft.scrollHeight;
  const most = Math.max(BOX_USUAL, Math.round(Math.min((window.visualViewport?.height || window.innerHeight) - 240, view.brain ? window.innerHeight * 0.57 - 270 : Infinity))); /* as --draftHigh */
  return {
    size: () => draft.offsetHeight, usual: Math.min(BOX_USUAL, whole), least: 66, most: Math.min(most, whole),
    /* pulled to the end of the text: all of it, also when you write on */
    set: (height) => { grabKeep('draftMax', height === BOX_USUAL ? null : height >= whole - 2 ? 2000 : height); fitDraft(draft); tuckCards(); }
  };
};
const sheetGrab = (grab) => {
  const dockBox = document.querySelector('.dock .prompt')?.getBoundingClientRect();
  return { size: () => (grab.isConnected ? grab.closest('.sheet') : document.querySelector('.dock .sheet'))?.offsetHeight || SHEET_PEEK, usual: Math.round(preferredSheet()), least: SHEET_PEEK, most: Math.max(SHEET_PEEK, (dockBox ? dockBox.top : window.innerHeight) - 72), set: setSheet };
};
const grabOf = (grab) => ({ mind: mindGrab, box: boxGrab, time: timeGrab, moment: momentGrab }[grab.dataset.grab] || sheetGrab)(grab);
const grabTap = (grab) => { const it = grabOf(grab); it.set(Math.abs(it.size() - it.usual) > 4 ? it.usual : it.most, true); grabSave(); };
mindBack();
for (const [name, value] of Object.entries(grabLeft)) if (value) grabKeep(name, value);
if (time) timeRoom(); /* the timeline was open at the reload: it stands at the height you left it */
document.addEventListener('mousedown', (event) => { if (event.target.closest?.('.grabber[data-grab]')) event.preventDefault(); }, true); /* the cursor and the keyboard stay */

let sheetDrag = null;
document.addEventListener('pointerdown', (event) => {
  /* the small line, and the whole row of dots under it: up and down there is the same drag (Marcus, 26 Dec: "a little less in the way") */
  const over = event.target.closest('.briefOver') ? briefUnder(event) : null, on = over || event.target; /* the brief lies over it (37-brief.js) */
  const row = on.closest('.brainOne header, .momentRoom'), grab = on.closest('.grabber') || row?.parentElement.querySelector('.grabber');
  if (!grab || (row && !grab.getClientRects().length)) return;
  const it = grabOf(grab);
  sheetDrag = { it, row, over: Boolean(over), x: event.clientX, own: Boolean(grab.dataset.grab), y: event.clientY, h: it.size(), moved: false, samples: [[event.timeStamp, event.clientY]] };
  if (!row && !over) grab.setPointerCapture?.(event.pointerId);
});
document.addEventListener('pointermove', (event) => {
  if (!sheetDrag) return;
  if (event.pointerType === 'mouse' && !event.buttons) { sheetDrag = null; grabSave(); return; } /* let go where the app didn't hear it: a mouse that only passes by never changes a size */
  const pulled = sheetDrag.y - event.clientY, { it } = sheetDrag;
  if (sheetDrag.row && !sheetDrag.moved) { /* sideways it is a swipe to the next part */
    const aside = Math.abs(event.clientX - sheetDrag.x);
    if (Math.max(aside, Math.abs(pulled)) <= 8) return;
    if (aside >= Math.abs(pulled)) { sheetDrag = null; return; }
    sheetDrag.y = event.clientY; sheetDrag.moved = true; if (!sheetDrag.over) sheetDrag.row.setPointerCapture?.(event.pointerId); return;
  }
  if (Math.abs(pulled) > 5) sheetDrag.moved = true;
  if (!sheetDrag.moved) return;
  const most = sheetDrag.own ? it.most : sheetGrab(event.target).most;
  it.set(Math.round(Math.max(it.least, Math.min(most, sheetDrag.h + pulled))));
  sheetDrag.samples = [...sheetDrag.samples.slice(-5), [event.timeStamp, event.clientY]];
});
for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, () => {
  const drag = sheetDrag;
  sheetDrag = null;
  if (!drag?.moved) return;
  view.sheetDragged = Date.now(); if (drag.row) swipedAt = performance.now(); /* no dot is tapped by it */
  const [first, last] = [drag.samples[0], drag.samples.at(-1)];
  const speed = (first[1] - last[1]) / Math.max(1, last[0] - first[0]);
  const { it } = drag, now = it.size();
  if (drag.own) {
    if (speed > 0.5) it.set(it.most, true); else if (speed < -0.5) it.set(now > it.usual + 24 ? it.usual : it.least, true);
    grabSave();
    return;
  }
  const usual = Math.round(preferredSheet());
  if (speed > 0.5) setSheet(Math.max(now, usual), true);
  else if (speed < -0.5) {
    if (now > usual + 24) setSheet(usual, true);
    else if (drag.h <= SHEET_SMALL + 4) closeTray();
    else setSheet(SHEET_SMALL, true);
  }
});

let hold = null;
let held = false;
let renameHeld = false;
document.addEventListener('pointerdown', (event) => {
  held = false;
  renameHeld = false;
  // Holding a lift's name: the box opens with that name selected, so you just type the right one (or pick it below).
  const nameButton = event.target.closest('.homePage .exName:not(input)');
  if (nameButton) {
    const section = nameButton.closest('.session');
    const date = section?.id.replace('session-', '');
    const name = nameButton.dataset.name;
    hold = { ...uiPoint(event), timer: setTimeout(() => {
      hold = null;
      if (!sessionFor(date)?.exercises.some((exercise) => exercise.name === name)) return;
      buzz(15);
      startRename(date, name);
      held = true;
      renameHeld = true;
    }, 550) };
    return;
  }
  const section = event.target.closest('.homePage .session:not(.editing)');
  if (!section || event.target.closest('.dayLift, input, .dayActions, .swipeDel, .dayNote')) return;
  const date = section.id.replace('session-', '');
  hold = { ...uiPoint(event), timer: setTimeout(() => {
    hold = null;
    const session = sessionFor(date);
    if (!session) return;
    if (!view.open.has(date)) view.opening = date;
    view.open.add(date);
    view.editDay = date;
    view.moveDay = null;
    buzz(15);
    view.menuEnter = true;
    view.fixing = null;
    view.editContext = { date, names: session.exercises.map((exercise) => exercise.name), label: dayKind(session) };
    held = true;
    render();
  }, 700) };
});
for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, () => {
  if (hold) clearTimeout(hold.timer);
  hold = null;
  // The phone only opens the keyboard from a touch: the finger lifting off the name is that touch.
  if (renameHeld) {
    renameHeld = false;
    const draft = document.getElementById('draft');
    draft?.focus();
    draft?.setSelectionRange(0, draft.value.length);
  }
});
document.addEventListener('pointermove', (event) => {
  const point = uiPoint(event);
  if (hold && Math.hypot(point.x - hold.x, point.y - hold.y) > 10) {
    clearTimeout(hold.timer);
    hold = null;
  }
});

document.addEventListener('mousedown', (event) => {
  if (event.target.closest('.dock .promptBar button, .dock .contextX')) event.preventDefault();
});
// A second tap in the same spot within half a second never presses something else that has just come up there: a double
// tap on + Exercise logged a lift from Quick add, on + Set it deleted a set, on the menu it went Home (22 Dec). The same
// button may be tapped as fast as you like. Timed by when the finger landed, not when a busy phone got round to it.
let lastTap = { x: 0, y: 0, at: 0, key: '' };
const tapKeyOf = (target) => { const hit = target.closest?.('[data-action], a[href], button, input, textarea, label'); return hit ? [hit.dataset.action || '', hit.id, hit.dataset.field || '', hit.getAttribute('href') || '', hit.dataset.action ? '' : hit.className].join('|') : ''; };
document.addEventListener('click', (event) => {
  if (!event.isTrusted || !event.detail) return; /* Enter on a button and the app's own clicks */
  const key = tapKeyOf(event.target), now = event.timeStamp, { x, y, at, key: before } = lastTap;
  if (before && key !== before && now - at < 500 && Math.hypot(event.clientX - x, event.clientY - y) < 14) {
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }
  lastTap = { x: event.clientX, y: event.clientY, at: now, key };
}, true);
let swipe = null;
let lastSwipe = 0;
// The Delete behind a row is out of the Tab order until a swipe shows it.
const openSwipe = (row, open) => {
  row.classList.toggle('open', open);
  row.querySelector('.swipeDel')?.setAttribute('tabindex', open ? '0' : '-1');
};
document.addEventListener('pointerdown', (event) => {
  const face = event.target.closest('.swipeFace');
  // A tap on the Delete a swipe showed must reach it: closing its row first slid the row back over the button.
  const shown = event.target.closest('.swipe.open .swipeDel')?.closest('.swipe');
  for (const open of document.querySelectorAll('.swipe.open')) if (open !== face?.parentElement && open !== shown) openSwipe(open, false);
  if (shown) {
    swipe = null;
    lastSwipe = 0;
    return;
  }
  // A finger in the box you're typing in moves the cursor (press and drag on iPhone), never the row (Marcus, 19 Dec:
  // dragging to fix 890 slid the set away; a long drag even deleted it).
  const typing = event.target.closest('input, textarea') && event.target.closest('input, textarea') === document.activeElement;
  swipe = face && !typing && event.pointerType !== 'mouse' ? { face, ...uiPoint(event), dx: 0, active: false } : null;
});
document.addEventListener('pointermove', (event) => {
  if (!swipe) return;
  const point = uiPoint(event);
  const dx = point.x - swipe.x;
  const dy = point.y - swipe.y;
  if (!swipe.active) {
    if (Math.abs(dy) > 10) swipe = null;
    if (!swipe || Math.abs(dx) < 10) return;
    swipe.active = true;
    swipe.face.style.transition = 'none';
  }
  swipe.dx = Math.min(0, Math.max(-swipe.face.offsetWidth, dx + (swipe.face.parentElement.classList.contains('open') ? -76 : 0)));
  swipe.face.style.transform = `translateX(${swipe.dx}px)`;
});
const endSwipe = () => {
  if (!swipe) return;
  const { face, dx, active } = swipe;
  swipe = null;
  face.style.transition = '';
  face.style.transform = '';
  if (!active) return;
  // A long swipe deletes a set at once; a whole lift only goes after its Delete is tapped (a swipe just above the first
  // set used to take the lift and the day with it).
  if (dx < -face.offsetWidth * 0.55 && !face.matches('.exHead')) {
    buzz(15);
    face.parentElement.querySelector('.swipeDel').click();
    lastSwipe = Date.now();
    return;
  }
  lastSwipe = Date.now();
  openSwipe(face.parentElement, dx < -40);
};
document.addEventListener('pointerup', endSwipe);
document.addEventListener('pointercancel', endSwipe);
document.addEventListener('click', (event) => {
  if (held) {
    held = false;
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  if (Date.now() - lastSwipe < 350) {
    event.preventDefault();
    event.stopPropagation();
  }
}, true);

const closeTray = () => {
  if (!view.composer) return;
  stopRename();
  view.composer = false;
  /* Closed without answering: the next note is a new one, read on the phone, not a fix or an answer (14 Dec review). */
  view.fixing = null;
  if (!view.draft.trim()) view.asked = null;
  // Nothing typed: the next log goes to today again, not to the old day the box was pointed at.
  if (!view.draft.trim() && !view.editDay) view.composerDate = null;
  view.showQuick = false;
  view.quickHidden = false;
  if (!desktopQuery.matches && document.activeElement?.closest?.('.dock')) document.activeElement.blur();
  syncDock();
};
for (const type of ['wheel', 'touchmove']) {
  document.addEventListener(type, (event) => {
    if (!event.target.closest('.dock')) closeTray();
  }, { passive: true });
}
document.addEventListener('focusout', (event) => {
  if (event.target.closest?.('.dock') && event.relatedTarget && !event.relatedTarget.closest('.dock')) closeTray();
});
document.addEventListener('focusout', () => {
  if (!view.renderOnBlur) return;
  setTimeout(() => {
    if (document.activeElement && document.activeElement.matches('.page input, #draft')) return;
    view.renderOnBlur = false;
    render();
  });
});
tickTypewriter();

if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
// On the Mac: an old service worker would keep serving yesterday's files, so it goes and edits show on reload.
if (LOCAL_DEV && 'serviceWorker' in navigator) navigator.serviceWorker.getRegistrations().then((list) => list.forEach((one) => one.unregister())).catch(() => {});
// On the Mac (localhost) Exodia opens in a test world, never a real log: a strong test body with half a year of
// training, and three friends for Train together (two men, one woman) with their own lifts, so colours and the 3D
// bodies can be tried at once (Marcus, 28 Nov). It comes when there's no training yet, or with ?seed in the address.
const devFriendSessions = (scale) => demoSessions(8).map((day) => ({ ...day, exercises: day.exercises.map((exercise) => ({ ...exercise, sets: exercise.sets.map((set) => ({ ...set, kg: String(Math.round((Number(set.kg) * scale) / 2.5) * 2.5) })) })) }));
const devTops = (sessions) => { const best = new Map();
  for (const day of sessions) for (const exercise of day.exercises) for (const set of exercise.sets) { const e = Number(set.kg) * (1 + Number(set.reps) / 30), was = best.get(exercise.name);
    if (!was || e > was.e) best.set(exercise.name, { e, top: { name: exercise.name, date: day.date, set: { kg: Number(set.kg), reps: Number(set.reps) } } }); }
  return [...best.values()].map((item) => item.top); };
const devFriends = () => {
  const friend = (handle, name, sex, kg, cm, scale) => { const sessions = devFriendSessions(scale);
    return { handle, name, shares: { recovery: true, strength: true, workouts: true, bodyweight: true }, body: { kg, sex, cm, exact: true }, sessions, tops: devTops(sessions) }; };
  return { me: { name: state.name || 'Test Marcus', handle: 'testmarcustestma', shares: {} }, requests: [], asked: [], plans: [], notices: [],
    friends: [friend('romiromiromiromi', 'Romi', 'male', 84, 180, 0.8), friend('benjaminbenjamin', 'Benjamin', 'male', 96, 195, 1.05), friend('sarasarasarasara', 'Sara', 'female', 62, 168, 0.5)] };
};
if (LOCAL_DEV && !navigator.webdriver && (devFresh || !state.sessions.length || /[?&]seed\b/.test(location.search))) {
  state = { version: 1, deviceId: state.deviceId || 'local-test', name: 'Test Marcus', started: true, bests: {}, body: { kg: 100, sex: 'male', cm: 194, age: 26 }, sessions: demoSessions(26) };
  writeLocal();
  render();
}
if ('serviceWorker' in navigator && location.protocol === 'https:' && !LOCAL_DEV) {
  // New versions install quietly in the background and load only while Exodia is out of sight (updateQuietly).
  // Looks for a new version as the app opens (index.html), when you come back to it or leave, and every 20 s on screen.
  navigator.serviceWorker.register('/sw.js').then((registration) => {
    // Also when you leave: a new version then installs (and loads) while Exodia is out of sight, not as you open it.
    document.addEventListener('visibilitychange', () => registration.update().catch(() => {}));
    // Every minute while it's on screen (a check is one tiny request), so a new version is downloaded and ready
    // before you next leave the app, and loads that same time instead of the time after.
    setInterval(() => {
      if (!document.hidden) registration.update().catch(() => {});
    }, 20000); // every 20 s while it's on screen: a new version is ready by the time you next switch away
    setInterval(() => { if (document.hidden) registration.update().catch(() => {}); }, 600000); /* away too: a computer then takes it before you are back */
    window.addEventListener('pageshow', () => registration.update().catch(() => {}));
    /* Android's installed app fetches new versions now and then while it's closed (nothing is asked, nothing shows). */
    if (registration.periodicSync) navigator.permissions.query({ name: 'periodic-background-sync' }).then((may) => may.state === 'granted' && registration.periodicSync.register('new-version', { minInterval: 12 * 3600000 })).catch(() => {});
  });
  navigator.serviceWorker.addEventListener('message', (event) => {
    const open = typeof event.data?.open === 'string' ? new URL(event.data.open, location.origin) : null;
    if (open && open.origin === location.origin && open.hash) location.hash = open.hash;
  });
  // A new version took over in the background: it loads the next time Exodia is out of sight, with nothing shown.
  let hadVersion = Boolean(navigator.serviceWorker.controller);
  if (hadVersion && window.__newer) view.updateReady = true; /* it took over while this page was still opening */
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadVersion) { hadVersion = true; return; } /* the very first copy on this phone, not a newer one */
    if (view.updateReady) return;
    view.updateReady = true;
    if (!updateQuietly()) pillPaint(); /* "Update" at once, in the pill itself */
  });
}

// Every button gives a little the moment a finger lands on it, before the tap is even finished: small controls sink to
// 96 %, wide rows (a day, a setting) dim a touch instead, since a whole row shrinking reads as the page moving. It
// eases back when the finger lifts, and lets go at once if the finger starts to scroll or swipe. With reduced motion
// everything dims instead. Web Animations on `scale` and `opacity`, so it never fights an element's own transform or
// transitions. Things you drag (swipe rows' Delete, the box's grabber, the 3D body) and controls with their own press
// look are left alone.
const PRESSABLE = 'button, a[href], label.chip, [role="button"], .daySummary, .muscleRow[data-action]';
const NO_PRESS = ':disabled, [aria-disabled="true"], .swipeDel, .grabber, .body3dSlot *, .body3dOver, .body3dOver *, .calDay, .onboardChoice.main, .bubbleIn, .repTable button, .leftDev button';
const canScale = Boolean(window.CSS?.supports?.('scale', '0.5'));
let pressing = null;
const pressOff = () => {
  if (!pressing) return;
  const { animation, at } = pressing;
  pressing = null;
  // A quick tap still shows its press for a moment before it eases back.
  setTimeout(() => {
    animation.reverse();
    animation.finished.then(() => animation.cancel(), () => {});
  }, Math.max(0, 90 - (performance.now() - at)));
};
document.addEventListener('pointerdown', (event) => {
  pressOff();
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  const element = event.target.closest?.('[contenteditable]') ? null : event.target.closest?.(PRESSABLE);
  if (!element || !element.animate || element.matches(NO_PRESS)) return;
  const wide = element.offsetWidth > Math.min(260, window.innerWidth * 0.6);
  const frames = !wide && canScale && !reducedMotion.matches ? [{ scale: 1 }, { scale: 0.96 }] : [{ opacity: getComputedStyle(element).opacity }, { opacity: 0.6 }];
  pressing = { element, x: event.clientX, y: event.clientY, at: performance.now(), animation: element.animate(frames, { duration: 90, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'forwards' }) };
}, { capture: true, passive: true });
document.addEventListener('pointermove', (event) => {
  if (pressing && Math.hypot(event.clientX - pressing.x, event.clientY - pressing.y) > 10) pressOff();
}, { capture: true, passive: true });
for (const type of ['pointerup', 'pointercancel', 'dragstart']) document.addEventListener(type, pressOff, { capture: true, passive: true });
document.addEventListener('scroll', pressOff, { capture: true, passive: true });

// A warm, quiet sign of life: a soft clay bloom where a finger lands, and a faint glow along the edge the page is
// being scrolled toward, fading as it slows. Nothing to tap, never in the way; off with reduced motion.
(() => {
  if (reducedMotion.matches) return;
  const bloom = document.createElement('div');
  bloom.className = 'touchBloom';
  bloom.setAttribute('aria-hidden', 'true');
  const edge = document.createElement('div');
  edge.className = 'scrollGlow';
  edge.setAttribute('aria-hidden', 'true');
  document.body.append(bloom, edge);
  let blooming = null, glowing = null;
  document.addEventListener('pointerdown', (event) => {
    if ((event.pointerType === 'mouse' && event.button !== 0) || event.target.closest?.('[contenteditable]')) return; /* words are the phone's own to touch */
    bloom.style.left = `${event.clientX}px`;
    bloom.style.top = `${event.clientY}px`;
    blooming?.cancel(); /* kept, not asked for: asking restyles the whole page on every tap */
    blooming = bloom.animate([
      { opacity: 0, transform: 'translate(-50%, -50%) scale(0.4)' },
      { opacity: 1, transform: 'translate(-50%, -50%) scale(0.9)', offset: 0.25 },
      { opacity: 0, transform: 'translate(-50%, -50%) scale(1.25)' }
    ], { duration: 720, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
  }, { passive: true });
  let lastY = 0;
  let lastT = 0;
  const onScroll = () => {
    const y = scroller().scrollTop;
    const now = performance.now();
    const speed = Math.abs(y - lastY) / Math.max(16, now - lastT);
    const down = y > lastY;
    lastY = y;
    lastT = now;
    if (speed < 0.4) return;
    edge.classList.toggle('up', !down);
    glowing?.cancel();
    glowing = edge.animate([{ opacity: Math.min(0.9, speed / 4) }, { opacity: 0 }], { duration: 650, easing: 'ease-out' });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  document.getElementById('app')?.addEventListener('scroll', onScroll, { passive: true });
})();

// Reading a graph in Trends by its nearest day (trendReader, 04). Only the graph's own marks and the two lines under it change, by hand and in
// place: nothing is drawn again, nothing moves. The finger reads from its first few pixels sideways, never at landing, so a tap stays a tap;
// up and down still scrolls the page.
let trendDrag = null;
const trendTo = (chart, date) => {
  const day = trendRead?.days.find((one) => one.date === date), info = chart.parentElement.querySelector('.pickInfo'), line = chart.querySelector('.readLine');
  if (!trendRead || !info || !line) return;
  line.hidden = !day;
  if (day) line.style.left = `${day.left}%`;
  for (const dot of chart.querySelectorAll('.dot')) dot.classList.toggle('on', dot.dataset.date === date);
  info.dataset.date = date || trendRead.last;
  info.innerHTML = trendRead.says(date);
};
const trendAt = (chart, clientX) => {
  const box = chart.getBoundingClientRect(), at = (clientX - box.left) / box.width * 100;
  return trendRead?.days.reduce((best, day) => (!best || Math.abs(day.left - at) < Math.abs(best.left - at) ? day : best), null)?.date || null;
};
const trendRest = (event) => { const chart = event.target.closest?.('.trend.reads'); if (chart && event.pointerType === 'mouse' && !chart.contains(event.relatedTarget) && !trendDrag) { trendTo(chart, view.chartPick); chart.dataset.at = ''; } };
document.addEventListener('pointerout', trendRest);
document.addEventListener('pointerdown', (event) => {
  const chart = event.isPrimary && event.button === 0 && event.target.closest?.('.trend.reads');
  trendDrag = chart ? { chart, id: event.pointerId, x: event.clientX, y: event.clientY, on: false } : null;
  if (chart) view.reading = true;
});
document.addEventListener('pointermove', (event) => {
  if (trendDrag && event.pointerType === 'mouse' && !event.buttons) trendDone(); /* let go outside the window */
  const chart = trendDrag?.chart || (event.pointerType === 'mouse' && event.target.closest?.('.trend.reads'));
  if (!chart?.isConnected || (trendDrag && event.pointerId !== trendDrag.id)) return;
  if (trendDrag && !trendDrag.on) {
    const dx = Math.abs(event.clientX - trendDrag.x), dy = Math.abs(event.clientY - trendDrag.y);
    if (dy > 10 && dy > dx) { trendDone(); return; }
    if (dx < 6) return;
    trendDrag.on = true;
    getSelection()?.removeAllRanges();
  }
  const date = trendAt(chart, event.clientX);
  if (!date || chart.dataset.at === date) return;
  chart.dataset.at = date;
  if (trendDrag?.on) { view.chartPick = date; buzz(4); }
  trendTo(chart, date);
});
const trendDone = () => {
  const drag = trendDrag;
  trendDrag = null;
  if (view.reading) { delete view.reading; if (renderHeld) { renderHeld = false; setTimeout(render, 0); } } /* after the tap itself */
  if (!drag?.on) return;
  drag.chart.dataset.at = '';
  /* the drag's own click is no tap on the dot it ends on */
  const eat = (event) => { event.preventDefault(); event.stopPropagation(); };
  document.addEventListener('click', eat, { capture: true, once: true });
  setTimeout(() => document.removeEventListener('click', eat, true), 0);
};
document.addEventListener('pointerup', trendDone);
document.addEventListener('pointercancel', trendDone);
window.addEventListener('blur', () => trendDone());
document.addEventListener('click', (event) => {
  const chart = !event.target.closest?.('[data-action]') && event.target.closest?.('.trend.reads');
  if (!chart) return;
  view.chartPick = trendAt(chart, event.clientX);
  trendTo(chart, view.chartPick);
});

// Phone: swipe between the three screens like an app. On Home, swipe left for Trends and right for the sidebar; on
// Trends, swipe right back to Home. The page follows the finger and glides out; a short or slow swipe springs back.
// Held on a note's words before it moved: that finger moves the cursor or picks words, it never swipes.
const heldWords = (event, since) => Boolean(event.target.closest?.('[contenteditable]')) && (performance.now() - since > 280 || getSelection()?.isCollapsed === false);
let pageSwipe = null;
let pageSwipedAt = 0;
// The anatomy (3D body and flat figures) is never a page swipe: a sideways drag there spins the body.
const PAGE_SWIPE_SKIP = '.trend.reads, .dayWith, .decidePicks, .earth, .timeline, .body3dSlot, .body3dOver, .muscles, .dock, .sheet, .swipeFace, .calScroll, .wnScroll, .growScroll, .growStrip, .days, .dayActions, input, textarea, select, .grabber, .drawer, .scrim, .segment, .toast, .buildBanner, .confirm';
document.addEventListener('pointerdown', (event) => {
  pageSwipe = null;
  if (event.pointerType !== 'touch' || desktopQuery.matches || turn || view.menu || view.composer || event.target.closest('[contenteditable]:focus') || !['home', 'trends', 'ideas'].includes(view.route)) return;
  // A body opened full screen is spun sideways; the page under it never moves (it used to slide away to Home).
  if (event.target.closest(PAGE_SWIPE_SKIP) || document.querySelector('.body3dOver.on')) return;
  const page = document.querySelector('main.page');
  if (page) pageSwipe = { page, x: event.clientX, y: event.clientY, t: event.timeStamp, dx: 0, active: false };
});
document.addEventListener('pointermove', (event) => {
  if (!pageSwipe) return;
  const dx = event.clientX - pageSwipe.x;
  const dy = event.clientY - pageSwipe.y;
  if (!pageSwipe.active) {
    if (heldWords(event, pageSwipe.t)) { pageSwipe = null; return; }
    // Mostly up or down is scrolling: let it be.
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
      pageSwipe = null;
      return;
    }
    if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    pageSwipe.active = true;
    pageSwipe.page.style.transition = 'none';
  }
  // Trends has nothing further right: that way only gives a little.
  const allowed = view.route === 'home' || dx > 0;
  pageSwipe.dx = allowed ? dx : dx * 0.18;
  pageSwipe.page.style.transform = `translateX(${pageSwipe.dx.toFixed(1)}px)`;
  pageSwipe.page.style.opacity = String(1 - Math.min(0.35, Math.abs(pageSwipe.dx) / window.innerWidth * 0.5));
});
const endPageSwipe = (event) => {
  const swipe = pageSwipe;
  pageSwipe = null;
  if (!swipe?.active) return;
  pageSwipedAt = Date.now();
  const width = window.innerWidth;
  const speed = swipe.dx / Math.max(1, event.timeStamp - swipe.t);
  const far = Math.abs(swipe.dx) > width * 0.28 || Math.abs(speed) > 0.45;
  const target = swipe.dx < 0 ? (view.route === 'home' ? 'trends' : null) : view.route === 'home' ? 'menu' : 'home';
  const page = swipe.page;
  page.style.transition = 'transform 0.24s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.24s ease';
  if (!far || !target || event.type === 'pointercancel') {
    page.style.transform = '';
    page.style.opacity = '';
    return;
  }
  if (target === 'menu') {
    page.style.transform = '';
    page.style.opacity = '';
    view.menu = true;
    render();
    return;
  }
  page.style.transform = `translateX(${swipe.dx < 0 ? -width : width}px)`;
  page.style.opacity = '0';
  setTimeout(() => {
    view.pageEnter = swipe.dx < 0 ? 'right' : 'left';
    location.hash = target === 'trends' ? '#/trends' : '#/';
  }, 200);
};
document.addEventListener('pointerup', endPageSwipe);
document.addEventListener('pointercancel', endPageSwipe);
// A swipe that ends on a button is not a tap on it.
document.addEventListener('click', (event) => {
  if (Date.now() - pageSwipedAt < 400) {
    event.stopPropagation();
    event.preventDefault();
  }
}, true);
const phoneKind = /iPhone|iPod/.test(navigator.userAgent) ? 'iPhone' : /iPad/.test(navigator.userAgent) ? 'iPad' : /Android/.test(navigator.userAgent) ? 'Android' : /Mac/.test(navigator.userAgent) ? 'Mac' : /Windows/.test(navigator.userAgent) ? 'Windows' : '';
/* A quiet update reloads the page in place: that's no new visit, so it's noted as a reload, not an open (opens were
   counted about twice, 14 Dec). */
noteUse(resume ? 'reload' : 'open', `${window.matchMedia('(display-mode: standalone)').matches || navigator.standalone ? 'app' : 'browser'}${phoneKind ? ` · ${phoneKind}` : ''}`);
loadFeatures();
loginLook(); /* back from Google's page (53-login.js) */
if (featureOn('friends')) loadSocial();
// Friends' changes (a new request, a plan someone changed) show up while Exodia is open, without a reload.
setInterval(() => {
  if (!document.hidden && featureOn('friends') && Date.now() - (view.socialAt || 0) > (view.route === 'home' || view.route === 'together' ? 15000 : 55000) && (['friends', 'together', 'friend'].includes(view.route) || (view.route === 'home' && togetherPlan(todayIso())))) loadSocial(); /* Home too on a day you train together: a friend's log shows as Copy within 20 s (8 Dec, was a minute) */
}, 20000);
for (const type of ['focus', 'visibilitychange']) window.addEventListener(type, () => {
  if (document.hidden) return;
  loadFeatures();
  if (featureOn('friends')) loadSocial();
});
setTimeout(sendUse, 4000);
// The app started: the rescue in index.html stands down (and may help again another day).
addEventListener('beforeunload', (event) => {
  if (view.pending.some((item) => item.import)) event.preventDefault();
});
window.__exodiaBooted = true;
try { sessionStorage.removeItem('exodia.rescued'); } catch { /* private mode */ }

// Swipe a pill above the box away, left or right (Marcus, 30 Nov): it follows the finger, and past 70 px (or a flick)
// it slides off and is done for good; less and it springs back. A tap is still a tap.
let pillSwipe = null;
document.addEventListener('pointerdown', (event) => {
  const pill = event.target.closest?.('.anatomyGo[data-pill]');
  if (!pill || event.button > 0) return;
  pillSwipe = { pill, x: event.clientX, y: event.clientY, t: event.timeStamp, dx: 0, moved: false };
}, { passive: true });
document.addEventListener('pointermove', (event) => {
  if (!pillSwipe) return;
  const dx = event.clientX - pillSwipe.x, dy = event.clientY - pillSwipe.y;
  if (!pillSwipe.moved && Math.abs(dx) < 8) return;
  if (!pillSwipe.moved && Math.abs(dy) > Math.abs(dx)) { pillSwipe = null; return; }
  pillSwipe.moved = true;
  pillSwipe.dx = dx;
  pillSwipe.pill.style.transition = 'none';
  pillSwipe.pill.style.translate = `${dx}px 0`;
  pillSwipe.pill.style.opacity = String(Math.max(0.2, 1 - Math.abs(dx) / 220));
}, { passive: true });
const pillSwipeEnd = (event) => {
  const swipe = pillSwipe;
  pillSwipe = null;
  if (!swipe?.moved) return;
  const { pill, dx } = swipe;
  const fast = Math.abs(dx) / Math.max(1, event.timeStamp - swipe.t) > 0.5;
  pill.addEventListener('click', (click) => { click.stopPropagation(); click.preventDefault(); }, { capture: true, once: true });
  pill.style.transition = 'translate 0.22s ease-out, opacity 0.22s ease-out';
  if (Math.abs(dx) > 70 || fast) {
    if (!pillFlies(pill)) { pill.style.translate = `${Math.sign(dx) * innerWidth}px 0`; pill.style.opacity = '0'; } /* one you may want later flies to Notifications (43-missed.js) */
    pillGone(pill.dataset.pill);
    setTimeout(() => { pill.remove(); render(); }, 230);
  } else {
    pill.style.translate = '0 0';
    pill.style.opacity = '';
  }
};
document.addEventListener('pointerup', pillSwipeEnd);
document.addEventListener('pointercancel', pillSwipeEnd);

// Calm (Marcus, 30 Nov: the Mac app took 18% CPU sitting in the background). With the window in the background, or a
// minute without a touch, the 3D bodies stop their idle spin and the looping glows pause, so nothing is drawn until
// something changes. The first touch, key or scroll brings it all back at once. Never while Aura plays, the camera
// hands are on or the mic is listening.
const CALM_MS = 60000;
let lastUse = Date.now(), calmNow = false;
const calmCheck = () => {
  const busy = Boolean(aura || hands?.on || view.listening || recording);
  const idle = matchMedia('(pointer: coarse)').matches && Date.now() - lastUse > CALM_MS; /* a phone rests after a minute; a computer keeps going while the window is in sight, hidden or covered windows still rest */
  const on = !busy && (document.hidden || idle);
  if (on === calmNow) return;
  calmNow = on;
  document.documentElement.classList.toggle('calm', on);
  document.dispatchEvent(new CustomEvent('exodiacalm', { detail: on }));
};
for (const type of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll']) addEventListener(type, () => { lastUse = Date.now(); if (calmNow) calmCheck(); }, { passive: true, capture: true });
for (const type of ['focus', 'blur']) addEventListener(type, calmCheck);
document.addEventListener('visibilitychange', calmCheck);
setInterval(calmCheck, 5000);

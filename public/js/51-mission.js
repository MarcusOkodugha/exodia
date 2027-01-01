'use strict';
// The mission, from its row in Settings (in the menu until 1 Jan): the hand and one sentence over the whole screen, a tap closes it.
//
// Marcus, 29 Dec: "Remember, the best version isn't in here, it's out there", "We just want to have a place where they can see the mission
// statement and that for now", and not when someone logs in. So nothing but its row (or its address, #/mission) ever opens it.
// It lies over the page you were on, which stays as it was: its address is kept in the history, so Back and a reload work too.
let mission = null; /* { over: the address under it, box } */
let missionLeft = null; /* just closed: the address under it, until route() has seen it */
const missionHash = () => location.hash === '#/mission';
const missionGone = () => {
  if (!mission) return;
  const { box } = mission; missionLeft = mission.over; mission = null;
  box.classList.add('off'); /* it takes every tap until it is away */
  setTimeout(() => box.remove(), reducedMotion.matches ? 0 : 220);
};
const missionShow = (over, still) => {
  if (mission) return;
  const box = document.createElement('button');
  box.type = 'button'; box.className = `mission${still ? ' still' : ''}${inTheDark() ? ' dark' : ''}`;
  box.innerHTML = '<img src="/hamsa-512.png" alt="" draggable="false"><span>Remember,</span> <span>your best version</span> <span>isn’t in here.</span> <span>It’s out there.</span>';
  mission = { over, box };
  document.body.append(box);
  box.focus({ preventScroll: true });
};
const missionClose = () => {
  if (!mission) return;
  missionGone();
  if (typeof history.state?.over === 'string') history.back();
  else { history.replaceState(null, '', '#/'); route(); }
};
// Asked by route() first: which page to show, or null when the page under the mission stays exactly as it is.
const missionWay = (event) => {
  const page = (hash) => hash.replace(/^#\/?/, '');
  if (missionHash()) {
    if (event?.oldURL && !mission) {
      const over = typeof history.state?.over === 'string' ? history.state.over : new URL(event.oldURL).hash;
      history.replaceState({ ...history.state, over }, '');
      missionShow(over);
      if (view.menu) setTimeout(() => { view.menu = false; render(); }, 300); /* under it, once it covers the menu */
      return null;
    }
    const over = history.state?.over || '';
    missionShow(over, true);
    return page(over);
  }
  missionGone();
  const over = missionLeft; missionLeft = null;
  return over !== null && page(over) === page(location.hash) && event ? null : page(location.hash);
};
/* a finger on it is on nothing under it: what a tap beside closes there (a day you edit, a picked muscle) stays open */
for (const kind of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'mouseup', 'wheel', 'click']) addEventListener(kind, (event) => {
  if (!event.target.closest?.('.mission')) return;
  event.stopImmediatePropagation();
  if (kind === 'wheel') event.preventDefault();
  if (kind === 'click' && mission) { buzz(6); missionClose(); }
}, { capture: true, passive: kind !== 'wheel' });
addEventListener('keydown', (event) => {
  if (!mission || event.metaKey || event.ctrlKey || event.altKey) return;
  event.stopImmediatePropagation();
  if (['Escape', 'Enter', ' '].includes(event.key)) { event.preventDefault(); missionClose(); }
}, true);

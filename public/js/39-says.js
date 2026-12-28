'use strict';
// Every icon says what it does (Marcus, 27 Dec: "They should be explained ... you did it in the mind, but not everywhere, which is the
// problem. Everywhere"). On the computer: rest the mouse on it. On the phone: hold it; lifting the finger then does nothing else.
//
// One piece for the whole app, and nothing to do for a new icon: the words are the button's own name (aria-label). An icon whose name
// alone leaves you guessing has a line more in SAYS. tools/icons-check.cjs stops a version with an icon that has no name.
const SAYS = { /* what stands on the button: what it is for, in plain words. Only while it is off: on, its name says how to stop it */
  '[data-action="look-toggle"]': 'The camera follows your face: lean and you see the body from the side',
  '[data-action="hands-toggle"]': 'The camera sees your hand: turn, zoom and pick without touching',
  '[data-action="grow-open"]': 'Your body on every day you trained',
  '[data-door="log"]': 'Back to what you trained',
  '[data-door="brain"]': 'Your notes and to-dos',
  '[data-door="earth"]': 'Your places and trips on the Earth',
  '[data-music="open"]': 'Play a song and see it move the sand, or steer your Spotify',
  '[data-music="listen"]': 'The sand moves to what the microphone hears. Nothing is recorded',
  '[data-time="open"]': 'Every day on one line, to slide through',
  '[data-action="open-quick"]': 'Pick a lift instead of typing it',
  '[data-action="mic"]': 'Say what you did or want to keep'
};
const SAY_REST = 140, SAY_HOLD = 600, SAY_STAY = 2200; /* ms: the mouse resting, a finger holding, how long the words stay after it */
const SAY_ACTS = '.rowPlus, .roundBtn.send'; /* logging never waits: held long, these still do their job when the finger lifts */
const sayQuery = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1024px)');
let sayMouse = sayQuery.matches; sayQuery.addEventListener('change', () => { sayMouse = sayQuery.matches; }); /* asked once: asking in every tap makes the browser work out the page */
const iconOf = (at) => {
  const one = at?.closest?.('button, a[href], [role="button"], label.nameEdit');
  if (!one || one.closest('svg') || one.title || one.matches('.dot')) return null; /* a point in a chart; a day in the calendar says its own */
  const words = one.textContent.trim();
  if (words && (/\p{L}/u.test(words) || !(words === '×' || one.querySelector('svg')))) return null; /* it has words already; a count on the bell is none */
  const { width, height } = one.getBoundingClientRect();
  return width && width <= 64 && height <= 64 ? one : null;
};
const iconSays = (one) => [one.getAttribute('aria-label') || '', one.getAttribute('aria-pressed') === 'true' ? '' : SAYS[Object.keys(SAYS).find((key) => one.matches(key))] || ''];

let sayTip = null, sayOn = null, sayTimer = 0;
const sayHide = () => { clearTimeout(sayTimer); sayOn = null; sayTip?.classList.remove('on'); };
/* the corners of something on the page itself, also with the phone sideways */
const sayBox = (el) => { const { left, top, right, bottom } = el.getBoundingClientRect(), [a, b] = earthPoint({ clientX: left, clientY: top }), [c, d] = earthPoint({ clientX: right, clientY: bottom }); return { left: Math.min(a, c), right: Math.max(a, c), top: Math.min(b, d), bottom: Math.max(b, d) }; };
const sayShow = (one, x, y) => {
  if (!one.isConnected && x !== undefined) one = iconOf(document.elementFromPoint(x, y)) || one; /* the page was drawn anew meanwhile */
  const [name, why] = iconSays(one);
  if (!name || !one.isConnected) return;
  if (!sayTip) { sayTip = document.createElement('div'); sayTip.className = 'iconSays'; sayTip.setAttribute('aria-hidden', 'true'); document.body.appendChild(sayTip); }
  sayTip.innerHTML = `<b>${esc(name)}</b>${why ? `<span>${esc(why)}</span>` : ''}`;
  const at = sayBox(one), across = document.body.clientWidth, down = document.documentElement.classList.contains('turned') ? innerWidth : innerHeight;
  const others = [...document.querySelectorAll('button, a[href], [role="button"]')].filter((other) => other !== one && other.getClientRects().length && iconOf(other) === other).map(sayBox);
  const box = one.closest('.dock .prompt'), edge = box ? sayBox(box) : { left: 2, right: across - 2 }; /* in the box the words stay inside its line */
  sayTip.classList.toggle('inBox', Boolean(box));
  /* beside the icons at the right, above the others; never over another icon when there is a side where it isn't */
  const spot = (side) => {
    sayTip.dataset.side = side; sayTip.style.maxWidth = side === 'left' ? `${Math.min(300, Math.max(150, Math.floor(at.left)))}px` : '';
    const wide = sayTip.offsetWidth, tall = sayTip.offsetHeight, x = Math.max(edge.left + 2, Math.min(edge.right - wide - 2, (at.left + at.right - wide) / 2)), y = Math.max(4, Math.min(down - tall - 4, (at.top + at.bottom - tall) / 2));
    const [left, top] = { left: [at.left - wide, y], up: [x, at.top - tall - 2], down: [x, at.bottom + 2], right: [at.right, y] }[side];
    const out = left < 0 || top < 0 || left + wide > across || top + tall > down, over = others.filter((box) => box.left < left + wide - 12 && box.right > left + 12 && box.top < top + tall - 4 && box.bottom > top + 4).length;
    return { side, left, top, cost: (out ? 1000 : 0) + over };
  };
  let best = null;
  for (const side of one.closest('.b3dTools, .tgTools') ? ['left', 'up', 'down', 'right'] : ['up', 'down', 'left', 'right']) { const next = spot(side); if (!best || next.cost < best.cost) best = next; if (!best.cost) break; }
  spot(best.side); sayTip.style.left = `${Math.round(best.left)}px`; sayTip.style.top = `${Math.round(best.top)}px`;
  sayTip.classList.add('on'); sayOn = one;
};

/* the computer */
document.addEventListener('mouseover', ({ target, clientX, clientY }) => {
  if (!sayMouse) return;
  const one = iconOf(target);
  if (one && one === sayOn) return;
  const next = Boolean(sayOn); sayHide(); /* from one icon to the next its words come at once */
  if (one) sayTimer = setTimeout(() => sayShow(one, clientX, clientY), next ? 0 : SAY_REST);
}, { passive: true });
document.documentElement.addEventListener('mouseleave', sayHide);
document.addEventListener('focusin', ({ target }) => { if (!sayMouse || !target.matches?.(':focus-visible')) return; sayHide(); const one = iconOf(target); if (one === target) sayShow(one); });
document.addEventListener('keydown', sayHide, { capture: true, passive: true });
for (const type of ['wheel', 'scroll']) document.addEventListener(type, () => { if (sayOn && !sayHeld) sayHide(); }, { capture: true, passive: true });

/* the phone: hold */
let sayHeld = null, sayQuiet = false; /* where the finger landed; the lift after the words were shown is no tap */
window.addEventListener('pointerdown', (event) => {
  sayQuiet = false; sayHeld = null; sayHide();
  if (event.pointerType === 'mouse' || !event.isPrimary) return;
  const button = event.target.closest?.('button, a[href], [role="button"], label.nameEdit'); /* nothing is measured under a landing finger: that would slow every tap */
  if (!button || button.closest('.homePage .session:not(.editing)')) return; /* holding a day changes it, also on its icons (20-gestures) */
  sayHeld = { x: event.clientX, y: event.clientY };
  const { clientX, clientY } = event;
  sayTimer = setTimeout(() => { const one = iconOf(button.isConnected ? button : document.elementFromPoint(clientX, clientY)); if (!one) return; buzz(15); sayShow(one, clientX, clientY); sayQuiet = Boolean(sayOn) && !one.matches(SAY_ACTS); }, SAY_HOLD);
}, { capture: true, passive: true });
window.addEventListener('pointermove', (event) => { if (sayHeld && Math.hypot(event.clientX - sayHeld.x, event.clientY - sayHeld.y) > 10) { sayHeld = null; if (!sayOn) sayHide(); } }, { capture: true, passive: true });
for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, (event) => {
  if (event.pointerType === 'mouse') return;
  sayHeld = null; clearTimeout(sayTimer);
  if (sayOn) sayTimer = setTimeout(sayHide, SAY_STAY);
}, { capture: true, passive: true });
window.addEventListener('click', (event) => { if (sayQuiet && event.detail) { sayQuiet = false; event.preventDefault(); event.stopImmediatePropagation(); } }, true);
window.addEventListener('contextmenu', (event) => { if (sayHeld && iconOf(event.target)) event.preventDefault(); }, true); /* Android's own menu on a held link */

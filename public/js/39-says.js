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
/* The sheet the words lie on, as in the small sidebar: rounded, and it reaches out to its icon with a tab that flows out of it, no corner
   anywhere (Marcus, 2 Jan: "so cut off ... The way we did tabs on the left sidebar"). Drawn once, as if the icon were under it, and turned. */
const saySheet = ({ side, wide, tall }, iconX, iconY, tab) => {
  const flat = side === 'up' || side === 'down', long = flat ? wide : tall, deep = flat ? tall : wide, mid = flat ? iconX : iconY, far = { up: iconY - tall, down: -iconY, left: iconX - wide, right: -iconX }[side] + tab / 2;
  const put = (along, out) => { const [x, y] = { up: [along, out], down: [along, tall - out], left: [out, along], right: [wide - out, along] }[side]; return `${x.toFixed(1)} ${y.toFixed(1)}`; };
  const round = Math.min(18, long / 2, deep / 2), end = tab / 2, k = 0.45;
  /* from the sheet's side to the tab's side; `way` mirrors it for the other half */
  const half = (way) => {
    const on = (along, out) => put(way > 0 ? along : long - along, out), from = (way > 0 ? mid : long - mid) - end, fit = Math.min(1, from / (round + 14)), turn = round * fit, flow = Math.min(14 * fit, far - end); /* little room beside the tab: both bends smaller */
    const bend = fit > 0.45
      ? [['L', [0, deep - turn]], ['C', [0, deep - turn * k], [turn * k, deep], [turn, deep]], ['L', [from - flow, deep]], ['C', [from - flow * k, deep], [from, deep + flow * k], [from, deep + flow]]]
      : [['L', [0, deep - 12]], ['C', [0, deep + 2], [from, deep - 6], [from, deep + Math.min(10, far - end)]]];
    return [['M', [round, 0]], ['C', [round * k, 0], [0, round * k], [0, round]], ...bend, ['L', [from, deep + far - end]], ['C', [from, deep + far - end * k], [from + end * k, deep + far], [from + end, deep + far]], ['L', [from + end, 0]], ['L', [round, 0]]].map(([to, ...points]) => to + points.map((point) => on(...point)).join(' ')).join('');
  };
  return `${half(1)}Z${half(-1)}Z`;
};
/* the icon lies on its tab as it looks where it stands: a picture of it, no button */
const SAY_LOOK = ['color', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'background', 'border', 'border-radius', 'box-sizing', 'width', 'height', 'min-width', 'padding', 'margin', 'display', 'align-items', 'justify-content', 'place-items', 'position', 'left', 'top', 'right', 'bottom', 'transform', 'font', 'line-height', 'opacity', 'overflow'];
const sayFilled = (one) => { const { backgroundColor, borderRadius } = getComputedStyle(one); return !/, 0\)$|\/ 0\)$|transparent/.test(backgroundColor) && parseFloat(borderRadius) >= 12; };
const sayIcon = (one, at, { left, top }, filled) => {
  const copy = document.createElement('i'); copy.innerHTML = one.innerHTML;
  const dress = (to, from) => { const look = getComputedStyle(from); to.removeAttribute('class'); for (const { name } of [...to.attributes]) if (/^(id|data-|aria-|role|title)/.test(name)) to.removeAttribute(name); for (const key of SAY_LOOK) to.style.setProperty(key, look.getPropertyValue(key)); };
  const was = one.querySelectorAll('*'); copy.querySelectorAll('*').forEach((part, index) => { if (was[index]) dress(part, was[index]); });
  dress(copy, one); if (!filled) copy.style.background = 'none'; if (!/flex|grid/.test(copy.style.display)) Object.assign(copy.style, { display: 'flex', alignItems: 'center', justifyContent: 'center' });
  Object.assign(copy.style, { position: 'absolute', margin: 0, right: 'auto', bottom: 'auto', transform: 'none', left: `${at.left - left}px`, top: `${at.top - top}px` });
  return copy;
};
const sayShow = (one, x, y) => {
  if (!one.isConnected && x !== undefined) one = iconOf(document.elementFromPoint(x, y)) || one; /* the page was drawn anew meanwhile */
  const [name, why] = iconSays(one);
  if (!name || !one.isConnected) return;
  if (!sayTip) { sayTip = document.createElement('div'); sayTip.className = 'iconSays'; sayTip.setAttribute('aria-hidden', 'true'); document.body.appendChild(sayTip); }
  sayTip.innerHTML = `<svg class="saySheet" aria-hidden="true"><path></path></svg><b>${esc(name)}</b>${why ? `<span>${esc(why)}</span>` : ''}`;
  const at = sayBox(one), across = document.body.clientWidth, down = document.documentElement.classList.contains('turned') ? innerWidth : innerHeight;
  const others = [...document.querySelectorAll('button, a[href], [role="button"]')].filter((other) => other !== one && other.getClientRects().length && iconOf(other) === other).map(sayBox);
  const midX = (at.left + at.right) / 2, midY = (at.top + at.bottom) / 2, small = Math.min(at.right - at.left, at.bottom - at.top), filled = sayFilled(one);
  const tab = Math.min(filled ? small + 8 : Math.max(36, Math.min(44, small)), 2 * Math.min(midX, across - midX, midY, down - midY) - 2), half = tab / 2;
  /* in the box: one line over its icons, inside the box's own line */
  const box = one.closest('.dock .prompt'), edge = box ? sayBox(box) : { left: 0, right: across };
  sayTip.classList.toggle('inBox', Boolean(box));
  /* beside the icons at the right, above the others; never over another icon when there is a side where it isn't */
  const spot = (side) => {
    sayTip.dataset.side = side; sayTip.style.maxWidth = side === 'left' ? `${Math.min(300, Math.max(150, Math.floor(at.left)))}px` : box ? `${Math.floor(edge.right - edge.left) - 12}px` : '';
    const wide = sayTip.offsetWidth, tall = sayTip.offsetHeight, x = Math.max(edge.left + 6, Math.min(edge.right - wide - 6, midX - wide / 2)), y = Math.max(4, Math.min(down - tall - 4, midY - tall / 2));
    const [left, top] = { left: [midX - half - wide, y], up: [x, midY - half - 2 - tall], down: [x, midY + half + 2], right: [midX + half, y] }[side];
    const out = left < 0 || top < 0 || left + wide > across || top + tall > down, hit = others.filter((box) => box.left < left + wide - 12 && box.right > left + 12 && box.top < top + tall - 4 && box.bottom > top + 4).length;
    return { side, left: Math.round(left), top: Math.round(top), wide, tall, cost: (out ? 1000 : 0) + hit };
  };
  let best = null;
  for (const side of box ? ['up'] : one.matches('.leftPill') ? ['down'] : /* never over the name beside it */ one.closest('.b3dTools, .tgTools') ? ['left', 'up', 'down', 'right'] : ['up', 'down', 'left', 'right']) { const next = spot(side); if (!best || next.cost < best.cost) best = next; if (!best.cost) break; }
  spot(best.side); sayTip.style.left = `${best.left}px`; sayTip.style.top = `${best.top}px`; sayTip.style.transformOrigin = `${midX - best.left}px ${midY - best.top}px`;
  sayTip.querySelector('path').setAttribute('d', saySheet(best, midX - best.left, midY - best.top, tab));
  sayTip.appendChild(sayIcon(one, at, best, filled));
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

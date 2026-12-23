// The tick under your finger on iPhone (beta `ticks`). Safari has no vibration for pages: its only tick is the one of its own switch, and
// since iOS 26.5 only a finger's own tap on that switch's label gives it, never a click made by code. So the moment a finger lands on a
// button, a see-through label with a switch inside is laid under it; Safari passes the tap on to the switch and ticks once. The button still
// gets the tap as before. What has no tap has no tick on iPhone: scrolls, drags, holds, and anything that lands after the finger left.
const TICKS = /iPhone/.test(navigator.userAgent) && !navigator.vibrate && 'switch' in HTMLInputElement.prototype;
const tickSpots = new WeakMap(); /* element -> the label lying in it */
const tickHost = (target) => {
  const button = target.closest?.('[data-action], button, a[href], .chip, [role="button"]');
  if (!button || target.closest('input, textarea, select, label, summary, [contenteditable]:not([contenteditable="false"])')) return null;
  const link = target.closest('a[href]');
  if (link && (link.target || !link.getAttribute('href').startsWith('#/'))) return null; /* a link out opens the way it always did */
  if (button.disabled || (button.type === 'submit' && button.form)) return null;
  /* The deepest element under the finger, so whatever asks "what was tapped" gets the same answer. A drawing can't hold a label. */
  const svg = target.closest('svg'), host = svg ? svg.parentElement : target;
  return host instanceof HTMLElement && button.contains(host) && !host.matches('img, video, canvas') ? { host, link } : null;
};
/* The switch's own events are nobody else's: the button already had the tap. */
const TICK_EVENTS = ['click', 'input', 'change'];
const tickTapped = (event) => {
  const label = event.target.parentElement;
  if (label?.className !== 'tickSpot') return;
  event.stopImmediatePropagation();
  if (event.type !== 'click') return;
  if (label.link) location.hash = label.link; /* the label took the tap, so the link is followed here */
  setTimeout(() => label.remove());
};
const layTick = (event) => {
  if (event.touches.length !== 1 || !featureOn('ticks')) return;
  const found = tickHost(event.target);
  if (!found || tickSpots.get(found.host)?.isConnected) return; /* a fast second tap uses the one that lies there: swapping it would lose the first */
  const { host, link } = found, { clientX: x, clientY: y } = event.touches[0], area = host.getBoundingClientRect();
  const left = Math.max(area.left, x - 12), top = Math.max(area.top, y - 12), right = Math.min(area.right, x + 12), bottom = Math.min(area.bottom, y + 12);
  if (right - left < 1 || bottom - top < 1) return;
  const label = document.createElement('label'), input = document.createElement('input');
  label.className = 'tickSpot';
  label.setAttribute('role', 'button'); /* or iOS waits 32 ms before the tap, and drops it when something shows up meanwhile */
  label.setAttribute('aria-hidden', 'true');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  input.inert = true; /* never takes the caret, so the keyboard stays */
  label.append(input);
  /* Between the button's own parts, so its first and last stay first and last. */
  host.insertBefore(label, host.childElementCount > 1 ? host.lastElementChild : null);
  /* Moved from where it falls by itself, never from the page's corner: a button that shrinks while pressed takes it along. */
  label.style.cssText = `width:${right - left}px;height:${bottom - top}px`;
  const from = label.getBoundingClientRect();
  label.style.transform = `translate(${left - from.left}px, ${top - from.top}px)`;
  tickSpots.set(host, label);
  label.link = link?.getAttribute('href');
  for (const type of TICK_EVENTS) input.addEventListener(type, tickTapped); /* for when the tap took the button, and the label with it, off the page */
  const gone = () => setTimeout(() => label.remove(), 700); /* a scroll or a hold: no tap came */
  event.target.addEventListener('touchend', gone, { once: true });
  event.target.addEventListener('touchcancel', gone, { once: true });
};
if (TICKS) {
  window.addEventListener('touchstart', layTick, { capture: true, passive: true });
  for (const type of TICK_EVENTS) window.addEventListener(type, tickTapped, true); /* before every other listener: they would take it for a second tap */
}

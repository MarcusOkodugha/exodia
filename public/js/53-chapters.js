'use strict';
// The Wrapped's chapters (Marcus, 29 Dec: "have the timeline if you bring the mouse down or drag the vertical bar up, you can use it to go back to
// chapters in the Wrapped and replay them"): a strip at the foot in the look of the timeline. On the computer it is there while the mouse is down
// there; on the phone the bar is dragged up, or a finger swipes up anywhere, and it follows the finger. A tap on a chapter plays it from its
// start: its song at its spot, your body as it is in that part of the story. It goes on by itself meanwhile.
// The chapters are the scenes themselves (wrapPart in 46-wrap.js), the ones of the same name as one; nothing is listed here a second time.
const PARTS_LOW = 120; /* how far from the foot the mouse brings it, px */
/* where in the song each begins when it plays by itself, seconds, measured; the level-ups bring their own song and find their own spot */
const PART_SPOT = { open: 19.4, year: 25, friends: 66, song: 76, sparks: 84, mind: 84, inside: 91, trips: 103, built: 112, twin: 118, locked: 145 };
const partsOf = (mine) => mine.scenes.flatMap((scene, at) => (at && mine.scenes[at - 1].title === scene.title ? [] : [{ at, title: scene.title }]));
const partsOn = (mine) => {
  const box = document.createElement('nav'), list = partsOf(mine); if (list.length < 3) return; box.className = 'wrapParts'; box.setAttribute('aria-label', 'Chapters'); box.inert = true;
  box.innerHTML = `<span class="grabber" aria-hidden="true"></span><div class="wrapPartsIn">${list.map(({ at, title }) => `<button data-brief="part" data-at="${at}"><i></i><span>${esc(title)}</span></button>`).join('')}</div>`;
  mine.over.append(box); mine.parts = box; partsNow(mine);
};
const partsNow = (mine) => {
  if (!mine.parts) return; const all = [...mine.parts.querySelectorAll('button')], here = all.findLast((one) => Number(one.dataset.at) <= mine.at);
  for (const one of all) { one.classList.toggle('been', Number(one.dataset.at) < Number(here.dataset.at)); if (one === here) one.setAttribute('aria-current', 'true'); else one.removeAttribute('aria-current'); }
  const row = here.parentElement; row.scrollTo({ left: here.offsetLeft + here.offsetWidth / 2 - row.clientWidth / 2, behavior: mine.partsUp && !reducedMotion.matches ? 'smooth' : 'instant' });
};
const partsShow = (mine, up) => { if (!mine?.parts) return; clearTimeout(mine.partsGo); mine.parts.style.transform = ''; mine.parts.classList.remove('held'); if (Boolean(mine.partsUp) === up) return; mine.partsUp = up; mine.parts.classList.toggle('up', up); mine.parts.inert = !up; };
const partsLater = (mine, ms) => { clearTimeout(mine.partsGo); mine.partsGo = setTimeout(() => partsShow(mine, false), ms); };
/* to a chapter: what plays now is left as a swipe leaves it, and briefPlay goes on from there */
const partsGo = (mine, at) => { if (veilBusy || !mine.scenes[at]) return; mine.to = at; mine.skip?.(NEXT); if (!matchMedia('(hover: hover)').matches) partsLater(mine, 900); };
/* its song, at its spot: down to nothing, there, and softly up again. His own song only plays where it belongs */
const partsSong = async (mine) => {
  const { sound } = mine, { part } = mine.scenes[mine.at], order = mine.scenes.map((one) => one.part), locked = order.indexOf('locked'); if (locked < 0 || mine.at <= locked) mine.dropped = false;
  if (!sound?.main || part === 'levels' && !sound.tune) return;
  briefSay(mine, null); soundMain(sound, 0, 0.12); clearTimeout(sound.resting); await briefWait(mine, 600);
  const spot = part === 'last' ? songNext(mine) - 4 : PART_SPOT[part];
  if (sound.swap) strongBack(sound, spot || songNext(mine) - 4); else if (sound.tune) { const { other, first, loud, bed, beat, ac } = sound; other.pause(); for (const [{ gain }, to] of [[loud, 0.0001], [bed, 1]]) { gain.cancelScheduledValues(ac.currentTime); gain.setValueAtTime(to, ac.currentTime); } Object.assign(sound, { audio: first, tune: null }); if (beat) sound.synth = auraSynth(ac, bed); }
  if (spot && sound.audio && !sound.synth && sound.audio.duration > SONG.end) sound.audio.currentTime = spot;
  soundOn(sound, part === 'open' ? 2.2 : 0.8);
};
/* the mouse at the foot, and the finger that drags it */
let partsDrag = null;
addEventListener('pointermove', (event) => {
  const mine = brief; if (!mine?.parts) return;
  if (event.pointerType === 'mouse' && !event.buttons) { if (event.clientY > innerHeight - PARTS_LOW) partsShow(mine, true); else if (mine.partsUp && !event.target.closest?.('.wrapParts')) { if (!mine.partsOut) { mine.partsOut = true; partsLater(mine, 500); } return; } mine.partsOut = false; return; }
  const drag = partsDrag; if (!drag || drag.mine !== mine || sheetDrag?.over) return;
  const down = event.clientY - drag.y, aside = Math.abs(event.clientX - drag.x);
  if (!drag.on) { if (Math.abs(down) < 8 && aside < 8) return; if (aside >= Math.abs(down) || (down > 0) !== Boolean(mine.partsUp)) { partsDrag = null; return; } drag.on = true; clearTimeout(mine.partsGo); mine.parts.classList.add('held'); }
  const tall = mine.parts.offsetHeight; drag.now = Math.max(0, Math.min(tall, (mine.partsUp ? 0 : tall) + down)); mine.parts.style.transform = `translateY(${drag.now}px)`;
}, true);
document.addEventListener('pointerdown', (event) => { partsDrag = brief?.parts && event.pointerType !== 'mouse' && event.target.closest?.('.briefOver') && !briefUnder(event) ? { mine: brief, x: event.clientX, y: event.clientY, on: false } : null; }, true);
const partsLet = () => {
  const drag = partsDrag; partsDrag = null; if (!drag?.on || brief !== drag.mine) return;
  const { mine } = drag, tall = mine.parts.offsetHeight, was = Boolean(mine.partsUp), up = was ? drag.now < tall * 0.3 : drag.now < tall * 0.7; briefSwiped = performance.now(); briefFrom = null; /* the click that follows stops nothing */
  mine.partsUp = !up; partsShow(mine, up);
};
for (const kind of ['pointerup', 'pointercancel']) document.addEventListener(kind, partsLet, true);
document.documentElement.addEventListener('mouseleave', () => { if (brief?.partsUp) partsLater(brief, 500); });

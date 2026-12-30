'use strict';
// The Wrapped's chapters (Marcus, 29 Dec: "have the timeline if you bring the mouse down or drag the vertical bar up, you can use it to go back to
// chapters in the Wrapped and replay them", and when v1083 had made a strip of its own for them: "I said reuse timeline for chapters"): the timeline
// itself, with the chapters where the days are. The strip, its still clay line, scrolling, dragging, the arrows and what the mouse shows are the
// code of 35-timeline.js (stripHtml, stripLive, timePeek); only what is drawn on it and what one of them does stand here. You move it, let go, and
// it plays from there: its song at its spot, your body as it is in that part of the story. It goes on by itself meanwhile. On the computer it is
// there while the mouse is down there; on the phone the bar is dragged up, or a finger swipes up anywhere, and it follows the finger.
// The chapters are the scenes themselves (wrapPart in 46-wrap.js), the ones of the same name as one; nothing is listed here a second time.
const PARTS_LOW = 120; /* how far from the foot the mouse brings it, px */
/* where in the song each begins when it plays by itself, seconds, measured; the level-ups bring their own song and find their own spot */
const PART_SPOT = { open: 19.4, year: 25, friends: 66, song: 76, sparks: 84, mind: 84, inside: 91, trips: 103, built: 112, twin: 265.6, locked: 138.6 };
const partsOf = (mine) => mine.scenes.flatMap((scene, at) => (at && mine.scenes[at - 1].title === scene.title ? [] : [{ at, title: scene.title }]));
const PARTS_REST = 260; /* the strip has to lie still this long, with no finger on it, before a chapter plays, ms */
const partsOn = (mine) => {
  const list = partsOf(mine), box = document.createElement('nav'), wide = innerWidth >= 1024; if (list.length < 3) return;
  box.className = 'timeline inMind noBox wrapTime'; box.setAttribute('aria-label', 'Chapters'); box.inert = true;
  box.innerHTML = `<div class="timeIn">${stripHtml({ label: 'Chapter', day: 'data-brief="part"', dots: ['kg'], grab: '<span class="grabber" aria-hidden="true"></span>' })}</div>`;
  mine.over.append(box); const find = (name) => box.querySelector(`.time${name}`), look = getComputedStyle(box);
  const strip = mine.strip = { box, list, auto: null, days: list.length, per: wide ? 168 : 124, piece: 4, tall: 74, tiles: new Map(), scroll: find('Scroll'), inner: find('Days'), says: { day: find('Day'), kind: find('Kind') }, font: `500 ${wide ? 12 : 13}px ${look.fontFamily}`, colours: timeColours(look), here: 0,
    paint: partsPaint, moves: () => {}, ticks: () => true,
    passes: (nth) => { if (strip.auto !== null) { if (Math.abs(strip.x - strip.auto) < 1) { strip.auto = null; if (strip.peek) partsSay(strip, partsUnder(timeMouse)); } return; } strip.peek = null; strip.held = true; if (strip.shown !== nth) partsSay(strip, nth); partsRest(mine); },
    tapped: (event) => { const nth = partsUnder(event); strip.peek = null; strip.auto = null; if (nth === strip.here) partsGo(mine, list[nth].at); else { strip.held = true; stripTo(strip, nth, true); } },
    step: (by) => { strip.auto = null; strip.held = true; stripTo(strip, Math.max(0, Math.min(strip.days - 1, strip.shown + Math.sign(by))), true); } };
  box.querySelector('.timeStrip').style.height = `${strip.tall}px`; box.querySelector('.timeDot').style.transform = `translate3d(0,${PARTS_LINE}px,0)`; strip.scroll.setAttribute('aria-valuemax', strip.days - 1);
  for (const [type, down] of [['touchstart', true], ['touchend', false], ['touchcancel', false]]) strip.scroll.addEventListener(type, () => { strip.finger = down; if (!down && strip.held) partsRest(mine); }, { passive: true });
  for (const type of ['wheel', 'pointerdown', 'touchstart']) strip.scroll.addEventListener(type, () => { strip.auto = null; if (mine.partsAuto) { mine.partsAuto = false; clearTimeout(mine.partsGo); } }, { passive: true }); /* yours from here on */
  stripLive(strip); partsRoom(strip); partsNow(mine);
};
/* the strip goes to the one that plays: moved by the app, so nothing is picked by it */
const partsGlide = (strip, nth, smooth) => { strip.auto = nth * strip.per + strip.per / 2; stripTo(strip, nth, smooth); if (Math.abs(strip.x - strip.auto) < 1) strip.auto = null; };
/* the white line goes on through all of them, each a dot on it, what you have seen in clay, with its name where the months stand */
const PARTS_LINE = 26;
const partsPaint = (ink, { first, many, left, wide }) => {
  const { list, per, tall, colours, here } = brief.strip, x = (nth) => nth * per + per / 2, end = x(list.length - 1);
  for (const [from, to, colour, seen] of [[x(0), x(here), colours.clay, 1], [x(here), end, colours.text, 0.32]]) { const start = Math.max(from, left), stop = Math.min(to, left + wide); if (stop <= start) continue; ink.globalAlpha = seen; ink.strokeStyle = colour; ink.lineWidth = 2.25; ink.beginPath(); ink.moveTo(start, PARTS_LINE); ink.lineTo(stop, PARTS_LINE); ink.stroke(); }
  ink.textAlign = 'center';
  for (let nth = first; nth < first + many; nth += 1) { ink.globalAlpha = 1; ink.fillStyle = nth <= here ? colours.clay : colours.text; ink.beginPath(); ink.arc(x(nth), PARTS_LINE, 4, 0, 7); ink.fill(); ink.fillStyle = colours.text; ink.globalAlpha = nth === here ? 1 : 0.72; ink.fillText(list[nth].title, x(nth), tall - 4); }
};
const partsRoom = (strip) => { strip.half = strip.scroll.clientWidth / 2; strip.inner.style.width = `${strip.days * strip.per}px`; strip.inner.style.marginInline = `${strip.half}px`; stripTo(strip, strip.here); stripTiles(strip); };
const partsSay = (strip, nth) => { const { list, says, scroll } = strip; strip.shown = nth; says.day.textContent = list[nth].title; says.day.dataset.at = list[nth].at; says.kind.textContent = `${nth + 1} of ${list.length}`; scroll.setAttribute('aria-valuenow', nth); scroll.setAttribute('aria-valuetext', list[nth].title); };
/* which one is under the mouse; resting on it says its name, as a day in the timeline does (timePeek), and the strip stays where it is */
const partsUnder = (event) => { const { strip } = brief, room = strip.scroll.getBoundingClientRect(); return Math.max(0, Math.min(strip.days - 1, Math.floor((event.clientX - room.left + strip.scroll.scrollLeft - strip.half) / strip.per))); };
const partsPeek = (nth) => { const { strip } = brief; if (typeof nth === 'number') { strip.peek = true; partsSay(strip, nth); return true; } if (nth === null && strip.peek) { strip.peek = null; if (!strip.held) partsSay(strip, strip.here); return true; } return false; };
/* you let go and it lies still: it plays from there. Back on the one that plays, that one goes on */
const partsRest = (mine) => {
  const { strip } = mine; clearTimeout(strip.timer); strip.timer = setTimeout(() => {
    if (brief !== mine || !strip.held) return; if (strip.finger || growDrag || veilBusy) { partsRest(mine); return; }
    strip.held = false; const nth = strip.shown; if (nth === strip.here) { partsGlide(strip, nth, true); partsNow(mine); } else partsGo(mine, strip.list[nth].at);
  }, PARTS_REST);
};
const partsNow = (mine) => {
  const { strip } = mine; if (!strip || strip.held) return; const nth = strip.list.findLastIndex(({ at }) => at <= mine.at);
  if (nth !== strip.here) { strip.here = nth; if (strip.peek) { strip.peek = null; dayRest.at = dayRest.over = null; } /* the next one says its name, until the mouse moves again */ for (const tile of strip.tiles.values()) tile.remove(); strip.tiles.clear(); stripTiles(strip); }
  if (!strip.peek) partsSay(strip, nth); partsGlide(strip, nth, mine.partsUp); if (mine.partsAuto) partsLater(mine, 1200);
};
const partsShow = (mine, up) => { if (!mine?.strip) return; const { box } = mine.strip; clearTimeout(mine.partsGo); box.style.transform = ''; box.classList.remove('held'); if (Boolean(mine.partsUp) === up) return; mine.partsUp = up; if (!up) mine.partsAuto = false; box.classList.toggle('up', up); box.inert = !up; };
const partsLater = (mine, ms) => { clearTimeout(mine.partsGo); mine.partsGo = setTimeout(() => partsShow(mine, false), ms); };
/* to a chapter: what plays now is left as a swipe leaves it, and briefPlay goes on from there */
const partsGo = (mine, at) => { if (veilBusy || !mine.scenes[at]) return; mine.to = at; mine.skip?.(NEXT); if (!mine.partsAuto && !matchMedia('(hover: hover)').matches) partsLater(mine, 900); };
/* one on, or back: the left arrow or a finger to the right, as in a story or a film (Marcus, 30 Dec: "with the mouse or with the keyboard, you should be able to
   jump chapters like a video"). Back begins this one again; right at its start it goes to the one before. The strip says for a moment where you are */
const PARTS_AGAIN = 3000;
const partsStep = (mine, by) => {
  if (!mine.strip) { if (by > 0) mine.skip?.(NEXT); return; } /* the brief only goes on */
  const { list } = mine.strip, nth = Math.max(0, list.findLastIndex(({ at }) => at <= mine.at)), next = list[nth + 1]?.at, inside = mine.at > list[nth].at || performance.now() - mine.since > PARTS_AGAIN, to = by < 0 ? list[inside ? nth : Math.max(0, nth - 1)].at : next;
  if (!mine.partsUp) { mine.partsAuto = true; partsShow(mine, true); } if (mine.partsAuto) partsLater(mine, 2600);
  if (by > 0 && (next === undefined || next === mine.at + 1)) { mine.skip?.(NEXT); return; } /* one on: the song just plays on */
  const go = () => { if (brief !== mine) return; if (veilBusy) setTimeout(go, 60); else partsGo(mine, to); }; go(); /* pressed while one page turns into the next: as soon as it is there */
};
// As in a story on the phone (Marcus, 30 Dec: "have story controls on the phone, and when you click navigate, the bottom timeline thing goes up
// smoothly, and you navigate to the right, you see it move, so you understand you can also use that one … But still don't be in the way, so go away"):
// a tap at the right goes on, at the left back, and the chapters come up, move there and leave by themselves (partsNow). A finger that rests holds
// everything still: the picture, the words, the song. The cross is the way out. With a mouse a click stops it, as in the brief.
const storyOn = (mine) => Boolean(mine?.year && mine.strip && matchMedia('(hover: none)').matches);
const storyTap = (mine, { clientX }) => {
  if (!storyOn(mine) || (mine.partsUp && !mine.partsAuto)) return false; /* brought up by hand: a tap beside puts them away */
  partsStep(mine, clientX < innerWidth / 3 ? -1 : 1); return true;
};
/* one clock for all that moves while the Wrapped plays: held, no picture is drawn and no time goes by; let go, it goes on from there */
const STORY_REST = 240; /* ms a finger rests before it holds */
let storyHeld = null;
const storyClock = { now: performance.now, frame: window.requestAnimationFrame, lost: 0, at: 0, asked: null };
const storyTime = () => (storyHeld ? storyClock.at : storyClock.now.call(performance) - storyClock.lost);
const storyFrame = (run) => { if (!storyHeld) return storyClock.frame.call(window, (time) => (storyHeld ? storyClock.asked.push(run) : run(time - storyClock.lost))); storyClock.asked.push(run); return -1; };
const storyHold = (mine) => {
  const { sound } = mine, clock = storyClock; if (storyHeld || brief !== mine || veilBusy) return;
  if (performance.now !== storyTime) { performance.now = storyTime; window.requestAnimationFrame = storyFrame; }
  clock.at = performance.now(); clock.asked = []; mine.still = true; const left = Math.max(0, (mine.due || 0) - clock.at); mine.waits?.(null);
  const moving = document.getAnimations().filter((one) => one.playState === 'running'), songs = [sound?.audio, sound?.first].filter((one) => one && !one.paused);
  storyHeld = { mine, left, moving, songs }; for (const one of moving) one.pause(); for (const one of songs) one.pause(); sound?.ac?.suspend?.().catch?.(() => {}); buzz(4);
};
const storyLet = () => {
  const held = storyHeld, clock = storyClock; if (!held) return false; const { mine, left, moving, songs } = held;
  storyHeld = null; clock.lost = clock.now.call(performance) - clock.at; mine.still = false; const { asked } = clock; clock.asked = null;
  for (const one of moving) if (one.playState === 'paused') one.play(); mine.sound?.ac?.resume?.().catch?.(() => {}); if (brief === mine) { for (const one of songs) one.play().catch(() => {}); mine.waits?.(left); }
  for (const run of asked) requestAnimationFrame(run); return true;
};
/* the Wrapped is over: the phone's own clock again */
const storyOff = () => { storyLet(); if (performance.now === storyTime) { delete performance.now; if (performance.now === storyTime) performance.now = storyClock.now; window.requestAnimationFrame = storyClock.frame; storyClock.lost = 0; } };
let storyWait = null;
document.addEventListener('pointerdown', (event) => {
  clearTimeout(storyWait); const mine = brief; if (event.pointerType === 'mouse' || !event.isPrimary || !storyOn(mine) || !event.target.closest?.('.briefOver') || event.target.closest('button, .wrapTime') || briefUnder(event)) return;
  storyWait = setTimeout(() => { if (partsDrag?.on || sheetDrag?.over) return; storyHold(mine); }, STORY_REST);
}, true);
document.addEventListener('pointermove', (event) => { if (!storyHeld && briefFrom && Math.hypot(event.clientX - briefFrom[0], event.clientY - briefFrom[1]) > 8) clearTimeout(storyWait); }, true);
for (const kind of ['pointerup', 'pointercancel']) document.addEventListener(kind, () => { clearTimeout(storyWait); if (storyLet()) { briefSwiped = performance.now(); briefFrom = null; partsDrag = null; } }, true);
document.addEventListener('visibilitychange', () => { clearTimeout(storyWait); storyLet(); });
/* a tap on the bar at the foot, wherever the phone's own bar leaves it */
const partsGrabbed = (mine, { clientX, clientY }) => { const bar = mine.strip.box.querySelector('.grabber').getBoundingClientRect(); return clientY > bar.top - 14 && Math.abs(clientX - innerWidth / 2) < 70; };
/* its song, at its spot: down to nothing, there, and softly up again. His own song only plays where it belongs */
const partsSong = async (mine) => {
  const { sound } = mine, { part } = mine.scenes[mine.at], order = mine.scenes.map((one) => one.part), locked = order.indexOf('locked'); if (locked < 0 || mine.at <= locked) mine.dropped = false;
  if (!sound?.main || part === 'levels' && !sound.tune) return;
  briefSay(mine, null); soundMain(sound, 0, 0.12); clearTimeout(sound.resting); await briefWait(mine, 600);
  const spot = part === 'last' ? SONG.drops[2] - 4 : PART_SPOT[part];
  if (sound.swap) strongBack(sound, spot || songNext(mine) - 4); else if (sound.tune) { const { other, first, loud, bed, beat, ac } = sound; other.pause(); for (const [{ gain }, to] of [[loud, 0.0001], [bed, 1]]) { gain.cancelScheduledValues(ac.currentTime); gain.setValueAtTime(to, ac.currentTime); } Object.assign(sound, { audio: first, tune: null }); if (beat) sound.synth = auraSynth(ac, bed); }
  if (spot && sound.audio && !sound.synth && sound.audio.duration > SONG.end) sound.audio.currentTime = spot;
  soundOn(sound, part === 'open' ? 2.2 : 0.8);
};
/* the mouse at the foot, and the finger that drags it */
let partsDrag = null;
addEventListener('pointermove', (event) => {
  const mine = brief; if (!mine?.strip) return;
  if (event.pointerType === 'mouse' && !event.buttons) { if (event.clientY > innerHeight - PARTS_LOW) partsShow(mine, true); else if (mine.partsUp && !event.target.closest?.('.wrapTime')) { if (!mine.partsOut) { mine.partsOut = true; partsLater(mine, 500); } return; } mine.partsOut = false; return; }
  const drag = partsDrag; if (!drag || drag.mine !== mine || sheetDrag?.over) return;
  const down = event.clientY - drag.y, aside = Math.abs(event.clientX - drag.x);
  if (!drag.on) { if (Math.abs(down) < 8 && aside < 8) return; if (aside >= Math.abs(down) || (down > 0) !== Boolean(mine.partsUp)) { partsDrag = null; return; } drag.on = true; mine.partsAuto = false; clearTimeout(mine.partsGo); mine.strip.box.classList.add('held'); }
  const tall = mine.strip.box.offsetHeight; drag.now = Math.max(0, Math.min(tall, (mine.partsUp ? 0 : tall) + down)); mine.strip.box.style.transform = `translateY(${drag.now}px)`;
}, true);
document.addEventListener('pointerdown', (event) => { partsDrag = brief?.strip && event.pointerType !== 'mouse' && event.target.closest?.('.briefOver') && !briefUnder(event) ? { mine: brief, x: event.clientX, y: event.clientY, on: false } : null; }, true);
const partsLet = () => {
  const drag = partsDrag; partsDrag = null; if (!drag?.on || brief !== drag.mine) return;
  const { mine } = drag, tall = mine.strip.box.offsetHeight, was = Boolean(mine.partsUp), up = was ? drag.now < tall * 0.3 : drag.now < tall * 0.7; briefSwiped = performance.now(); briefFrom = null; /* the click that follows stops nothing */
  mine.partsUp = !up; partsShow(mine, up);
};
for (const kind of ['pointerup', 'pointercancel']) document.addEventListener(kind, partsLet, true);
document.documentElement.addEventListener('mouseleave', () => { if (brief?.partsUp) partsLater(brief, 500); });
addEventListener('resize', () => { if (brief?.strip) partsRoom(brief.strip); });

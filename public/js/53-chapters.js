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
const PART_SPOT = { open: 19.4, year: 27, friends: 66, song: 76, sparks: 84, mind: 84, inside: 91, trips: 103, built: 112, twin: 265.6, locked: 138.6 };
const partsOf = (mine) => mine.scenes.flatMap((scene, at) => (at && mine.scenes[at - 1].title === scene.title ? [] : [{ at, title: scene.title }]));
const PARTS_REST = 260; /* the strip has to lie still this long, with no finger on it, before a chapter plays, ms */
const partsOn = (mine) => {
  { const words = mine.over.querySelector('.briefBar')?.getBoundingClientRect(); if (words?.height) document.documentElement.style.setProperty('--wrapFoot', `${Math.round(innerHeight - words.top)}px`); } /* how far up the words reach */
  const list = mine.parts = partsOf(mine), box = document.createElement('nav'), wide = innerWidth >= 1024; if (list.length < 3) return;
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
  for (const type of ['wheel', 'pointerdown', 'touchstart']) strip.scroll.addEventListener(type, () => { strip.auto = null; if (mine.hint) mine.hint.used = true; if (mine.partsAuto) { mine.partsAuto = false; clearTimeout(mine.partsGo); } }, { passive: true }); /* yours from here on */
  stripLive(strip); partsRoom(strip); partsNow(mine);
};
/* the strip goes to the one that plays: moved by the app, so nothing is picked by it */
const partsGlide = (strip, nth, smooth) => { strip.auto = nth * strip.per + strip.per / 2; stripTo(strip, nth, smooth); if (Math.abs(strip.x - strip.auto) < 1) strip.auto = null; };
// On the phone the days stay down and your body has all of the screen above the words, as on the computer (Marcus, 30 Dec: "By default on the phone is
// down, so you see the actual anatomy bigger on the phone, like on the computer. So you can choose to swipe up to go front and back in chapters"). The
// timeline is there all the time, unseen: it is what makes your body grow. Only where the hand flies to your days (wrapExodia) it comes up. Whatever
// comes up, the chapters too, your body gets as much smaller, by the graphics alone, so it is always seen whole.
const WRAP_UP = 122; /* how far the words go up for the chapters, px: .wrapTime.up in brain.css */
const wrapStage = (over, strip) => {
  if (!brief?.year || desktopQuery.matches || !document.documentElement.classList.contains('timeBody')) return null;
  const whole = over.clientHeight; return { whole, down: brief.partsUp ? 36 : 24 /* the numbers stand over your shoulders */, floor: brief.daysUp ? Math.min(whole, strip) : whole - (brief.partsUp ? WRAP_UP : 0) };
};
const wrapDaysUp = (mine, on) => { if (Boolean(mine.daysUp) === on) return; mine.daysUp = on; document.documentElement.classList.toggle('wrapCalendar', on); if (time && brief === mine) timeStage(undefined, true); };
/* the Wrapped ends or you leave it: the timeline is there again, and your body goes to its place over it without a jump */
const wrapStageOff = (gone) => {
  const root = document.documentElement, over = document.querySelector('.body3dOver.on'), had = over?.clientHeight; gone(); root.classList.remove('wrapCalendar');
  if (!time || !over || desktopQuery.matches || !root.classList.contains('timeBody')) return; const has = over.clientHeight, was = parseFloat(over.style.getPropertyValue('--figScale')) || 1; if (Math.abs(had - has) < 2) return;
  over.style.setProperty('--figMove', 'none'); over.style.setProperty('--figScale', (had * was / has).toFixed(4)); over.querySelector('canvas')?.getBoundingClientRect(); requestAnimationFrame(() => { if (time) timeStage(undefined, true); });
};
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
  const { strip } = mine; if (!strip || strip.held || mine.goal !== undefined || strip.comes) return; const nth = strip.list.findLastIndex(({ at }) => at <= mine.at);
  if (nth !== strip.here) { strip.here = nth; if (strip.peek) { strip.peek = null; dayRest.at = dayRest.over = null; } /* the next one says its name, until the mouse moves again */ for (const tile of strip.tiles.values()) tile.remove(); strip.tiles.clear(); stripTiles(strip); }
  if (mine.hint && mine.hint.at !== nth) { if (mine.hint.used) Object.assign(mine.hint, { at: nth, used: false }); else partsShow(mine, false); }
  if (!strip.peek) partsSay(strip, nth); partsGlide(strip, nth, mine.partsUp); if (mine.partsAuto) partsLater(mine, 1200);
};
// At the start they stand there by themselves, faint, so you see that there is something to tap and to pull (Marcus, 31 Dec: "in the beginning, you
// should show the controls. Show the bottom bar super subtly always. Or until they swipe it down or swipe it more up … If they haven't touched it for
// like a whole screen, just take it down"): a whole chapter without a tap and they go; pulled up, or with the mouse on them, they are yours as always.
const partsHint = (mine) => { if (brief !== mine || !mine.strip || mine.partsUp) return; partsShow(mine, true); mine.hint = { at: mine.strip.here, used: mine.goal !== undefined || mine.to !== undefined }; mine.strip.box.classList.add('quiet'); };
const partsMine = (mine) => { mine.hint = null; mine.strip.box.classList.remove('quiet'); };
const partsShow = (mine, up) => { if (!mine?.strip) return; if (!up) partsMine(mine); const { box } = mine.strip; clearTimeout(mine.partsGo); box.style.transform = ''; box.classList.remove('held'); if (Boolean(mine.partsUp) === up) return; mine.partsUp = up; if (!up) mine.partsAuto = false; box.classList.toggle('up', up); box.inert = !up; if (time) timeStage(undefined, true); };
const partsLater = (mine, ms) => { clearTimeout(mine.partsGo); mine.partsGo = setTimeout(() => partsShow(mine, false), ms); };
/* to a chapter: what plays now is left as a swipe leaves it, and briefPlay goes on from there */
const partsGo = (mine, at) => { if (veilBusy || !mine.scenes[at]) return; mine.to = at; mine.on = false; mine.back = at < mine.at; mine.goal = undefined; briefSay(mine, null); mine.skip?.(NEXT); storyGo(mine); };
/* one on, or back: an arrow, a finger to the side, a tap (Marcus, 30 Dec: "with the mouse or with the keyboard, you should be able to jump chapters like a
   video"). The strip says at once where you go; pressed while one page turns into the next, or a few times quickly, it goes as soon as it can */
let storyFinger = false; /* the last tap was a finger's */
/* it comes up where you are and then moves, so you see it go (Marcus, 30 Dec: "you see it move, so you understand you can also use that one") */
const partsTo = (mine) => { const { strip } = mine, nth = strip.goes; if (strip.held || !strip.list[nth]) return; partsSay(strip, nth); partsGlide(strip, nth, true); };
const partsStep = (mine, by) => {
  const { strip, parts, scenes } = mine; if (!parts) return;
  const here = Math.max(0, parts.findLastIndex(({ at }) => at <= mine.at)), nth = Math.max(0, (mine.goal ?? here) + by), waits = mine.goal !== undefined; mine.goal = Math.min(nth, parts.length);
  if (strip) { const comes = !mine.partsUp; if (comes) { mine.partsAuto = true; partsShow(mine, true); } if (!storyFinger && strip.box.matches(':hover')) mine.partsAuto = false; strip.held = false; strip.peek = null; clearTimeout(strip.timer); strip.goes = nth; if (comes && !reducedMotion.matches) { strip.comes = true; setTimeout(() => { strip.comes = false; if (brief !== mine) return; partsTo(mine); if (mine.goal === undefined && mine.to === undefined) partsNow(mine); }, 300); } else if (!strip.comes) partsTo(mine); if (mine.partsAuto) partsLater(mine, 2600); }
  if (mine.hint) mine.hint.used = true;
  briefSay(mine, null); storyGo(mine); if (waits) return;
  const go = () => { if (brief !== mine) return; if (veilBusy) { setTimeout(go, 40); return; } const goal = mine.goal; mine.goal = undefined; if (goal === undefined) return; mine.on = goal > here; mine.back = goal < here; mine.to = parts[goal]?.at ?? scenes.length; mine.skip?.(NEXT); }; go(); /* on: the song just plays on */
};
// As in a story on the phone (Marcus, 30 Dec: "have story controls on the phone, and when you click navigate, the bottom timeline thing goes up
// smoothly, and you navigate to the right, you see it move, so you understand you can also use that one … But still don't be in the way, so go away"):
// a tap at the right goes on, at the left back (in the middle it pauses, since 2 Jan), and the chapters come up, move there and leave by themselves. Brought up by your own finger they stay
// until you put them away ("the timeline should stay if you bring it up manually by the finger"). A finger that rests holds everything still: the
// picture, the words, the song. On the computer a click or the space bar does, as in a video. The cross is the way out.
const STORY_SOON = 2000; /* ms: a second click right after the one that opened it neither stops it nor skips (Marcus, 30 Dec: "I almost double click") */
const storyTap = (mine, { clientX }) => {
  if (!mine?.year) return false; if (!mine.rests && performance.now() - mine.began < STORY_SOON) return true;
  /* in the middle it pauses, at the sides it goes back and on (Marcus, 2 Jan: "tapping in the middle doesn't pass it"); until then the middle went on too */
  const side = storyFinger ? Math.sign(Math.trunc((clientX / innerWidth - 0.5) * 6)) : 0;
  if (mine.rests) storyGo(mine); else if (side) partsStep(mine, side); else storyPause(mine);
  return true;
};
/* one clock for all that moves while the Wrapped plays: held, no picture is drawn and no time goes by; let go, it goes on from there. Only the
   chapters go on, by the phone's own (stripFrame in 35-timeline.js), so you can look through them meanwhile */
const STORY_REST = 240, STORY_ROLL = 14; /* ms a finger rests before it holds, and how far a thumb may roll meanwhile, px: from 8 on it was no hold, and letting go skipped the chapter */
let storyHeld = null, storyWait = null;
const storyClock = { now: performance.now, frame: window.requestAnimationFrame, lost: 0, at: 0, asked: null };
const storyTime = () => (storyHeld ? storyClock.at : storyClock.now.call(performance) - storyClock.lost);
const storyFrame = (run) => { if (!storyHeld) return storyClock.frame.call(window, (time) => (storyHeld ? storyClock.asked.push(run) : run(time - storyClock.lost))); storyClock.asked.push(run); return -1; };
/* A pause goes down to nothing first, and only what is silent is stopped (Marcus, 2 Jan: "When you pause it, it's a loud pitch voice sound"): until then the
   song and the sound's own engine were stopped at full strength in one moment. Then the song is put back where the picture stopped, so its drops stay
   where they were; going on it is heard once it really plays */
const HUSH_DOWN = 0.05, HUSH_STOP = 140, HUSH_UP = 0.12; /* s, ms until all is stopped, s */
const hushTo = ({ ac, hush }, to, long) => { const now = ac.currentTime, { gain } = hush, was = gain.value; gain.cancelScheduledValues(now); gain.setValueAtTime(was, now); gain.linearRampToValueAtTime(to, now + long); };
const storyHush = (mine) => {
  const { sound } = mine; if (mine.hushed) return; const held = mine.hushed = { at: performance.now(), real: storyClock.now.call(performance), far: 0, list: [] };
  const add = () => { for (const one of new Set([sound?.audio, sound?.first])) if (one && !one.paused) held.list = [...held.list.filter((it) => it.one !== one), { one, src: one.src, spot: one.readyState === 0 ? null : one.currentTime, far: held.far }]; }; add();
  if (!sound?.hush) return; hushTo(sound, 0, HUSH_DOWN);
  held.stop = () => {
    clearTimeout(held.timer); const ran = held.done ? 0 : (storyClock.now.call(performance) - held.real) / 1000; if (held.done) add(); held.done = true; /* a phone that is put away lets a timer come late */
    for (const it of held.list) { const { one, src, spot } = it; one.pause(); if (spot === null || one.src !== src || Math.abs(one.currentTime - (it.left ?? spot)) > ran + 0.6) continue; it.left = one.currentTime = spot + (held.far - it.far) / 1000; } /* moved by its scene meanwhile: it stays there */
    sound.ac.suspend?.().catch?.(() => {});
  };
  held.timer = setTimeout(held.stop, HUSH_STOP);
};
const storyHear = (mine, { list, done, stop }) => {
  const { sound } = mine; if (!sound?.hush) return; if (!done) stop();
  let up = false; const rise = () => { if (up || mine.hushed || brief !== mine || sound.ac.state === 'closed') return; up = true; hushTo(sound, 1, HUSH_UP); };
  sound.ac.resume?.().catch?.(() => {}); const waits = list.filter(({ one }) => one.addEventListener);
  for (const { one } of waits) one.addEventListener('playing', rise, { once: true }); for (const { one } of list) one.play().catch(() => {});
  setTimeout(rise, waits.length ? 1500 : 0);
};
const storyHold = (mine) => {
  if (storyHeld || brief !== mine) return; mine.wants = true; storyHush(mine);
  if (veilBusy) { setTimeout(() => { if (mine.wants) storyHold(mine); }, 40); return; } /* the dark between two places goes by first */
  const clock = storyClock; if (performance.now !== storyTime) { clock.own = Object.hasOwn(performance, 'now'); performance.now = storyTime; window.requestAnimationFrame = storyFrame; }
  clock.at = performance.now(); clock.asked = []; mine.still = true; mine.waits?.(null);
  const { hushed } = mine; hushed.far = clock.at - hushed.at; if (hushed.done) hushed.stop(); /* the picture went on through the dark: the song is as far */
  const moving = document.getAnimations().filter((one) => one.playState === 'running' && !one.effect?.target?.closest?.('.wrapTime, .briefTop, .briefRests')); storyHeld = { mine, moving }; for (const one of moving) one.pause();
};
const storyLet = (over = false) => { /* over: it ends here, so nothing is heard again */
  const held = storyHeld, clock = storyClock, mine = held?.mine || brief; if (mine) { mine.wants = false; const { hushed } = mine; mine.hushed = null; if (hushed) { clearTimeout(hushed.timer); if (!over) storyHear(mine, hushed); } }
  if (!held) return; const { moving } = held, { asked } = clock, left = Math.max(0, (mine.due || 0) - clock.at);
  storyHeld = null; clock.asked = null; clock.lost = clock.now.call(performance) - clock.at; mine.still = false;
  for (const one of moving) if (one.playState === 'paused') one.play(); if (!over) mine.waits?.(left);
  for (const run of asked) requestAnimationFrame(run);
};
/* it stays still until you go on: a click, the space bar, or you left Exodia (Marcus, 30 Dec: "When I pause the wrapped or go out of the app or something, I
   should be able to continue where I left off") */
const storySays = (mine, name) => mine.over.querySelector('[data-brief="pause"]')?.setAttribute('aria-label', name); /* on the phone only a finger that stayed down held it (Marcus, 2 Jan: "It's hard to pause in the wrapped"): a pause button beside the sound */
const storyPause = (mine) => { if (!mine?.year || mine.rests) return; mine.rests = true; mine.over.classList.add('rests'); storySays(mine, 'Go on'); storyHold(mine); };
const storyGo = (mine) => { if (!mine.rests && !mine.wants) return; mine.rests = false; mine.over.classList.remove('rests'); storySays(mine, 'Pause'); storyLet(); };
/* the Wrapped is over: the phone's own clock again */
const storyOff = () => { clearTimeout(storyWait); storyLet(true); if (performance.now === storyTime) { if (storyClock.own) performance.now = storyClock.now; else delete performance.now; window.requestAnimationFrame = storyClock.frame; storyClock.lost = 0; } };
document.addEventListener('pointerdown', (event) => {
  storyFinger = event.pointerType !== 'mouse'; clearTimeout(storyWait); const mine = brief;
  if (!storyFinger || !event.isPrimary || !mine?.year || mine.rests || !event.target.closest?.('.briefOver') || event.target.closest('button, .wrapTime') || briefUnder(event) || partsGrabbed(mine, event)) return;
  storyWait = setTimeout(() => { if (partsDrag?.on || sheetDrag?.over || brief !== mine) return; partsDrag = null; mine.finger = true; storyHold(mine); }, STORY_REST);
}, true);
document.addEventListener('pointermove', (event) => { if (briefFrom && Math.hypot(event.clientX - briefFrom[0], event.clientY - briefFrom[1]) > STORY_ROLL) clearTimeout(storyWait); }, true);
for (const kind of ['pointerup', 'pointercancel']) document.addEventListener(kind, () => { clearTimeout(storyWait); const mine = brief; if (!mine?.finger) return; mine.finger = false; briefFrom = null; partsDrag = null; if (!mine.rests) storyLet(); briefSwiped = performance.now(); }, true);
/* where you were, kept on this device from chapter to chapter: closed with the cross, or by the phone itself, the line on Home goes on from there */
const WRAP_AT = () => `exodia.wrapAt.${syncState?.profile || 'new'}`;
const wrapLeft = (year) => { try { const left = JSON.parse(kept(WRAP_AT()) || 'null'); return left?.year === year?.name ? left.part : null; } catch { return null; } };
const wrapLeave = (mine) => { const { year, part, at, scenes } = mine; if (!year || year.trial || part) return; if (at && at < scenes.length - 1 && scenes[at].part) keep(WRAP_AT(), JSON.stringify({ year: year.name, part: scenes[at].part })); else if (at) keep(WRAP_AT(), ''); };
/* a tap on the bar at the foot, wherever the phone's own bar leaves it */
const partsGrabbed = (mine, { clientX, clientY }) => { if (!mine.strip) return false; const bar = mine.strip.box.querySelector('.grabber').getBoundingClientRect(); return clientY > bar.top - 14 && Math.abs(clientX - innerWidth / 2) < 70; };
const partSpot = (part) => (part === 'last' ? SONG.drops[2] - 4 : PART_SPOT[part]);
/* its song, at its spot: down to nothing, there, and softly up again. His own song only plays where it belongs */
const partsSong = async (mine) => {
  const { sound } = mine, { part } = mine.scenes[mine.at], order = mine.scenes.map((one) => one.part), locked = order.indexOf('locked'); if (locked < 0 || mine.at <= locked) mine.dropped = false;
  if (!sound?.main || part === 'levels' && !sound.tune) return;
  briefSay(mine, null); soundMain(sound, 0, 0.12); clearTimeout(sound.resting); await briefWait(mine, 600);
  const spot = partSpot(part);
  if (sound.swap) strongBack(sound, spot || songNext(mine) - 4); else if (sound.tune) { const { other, first, loud, bed, beat, ac } = sound; other.pause(); for (const [{ gain }, to] of [[loud, 0.0001], [bed, 1]]) { gain.cancelScheduledValues(ac.currentTime); gain.setValueAtTime(to, ac.currentTime); } Object.assign(sound, { audio: first, tune: null }); if (beat) sound.synth = auraSynth(ac, bed); }
  if (spot && sound.audio && !sound.synth && sound.audio.duration > SONG.end) sound.audio.currentTime = spot;
  soundOn(sound, part === 'open' ? 2.2 : 0.8);
};
/* the mouse at the foot, and the finger that drags it */
let partsDrag = null;
addEventListener('pointermove', (event) => {
  const mine = brief; if (!mine?.strip) return;
  if (event.pointerType === 'mouse' && !event.buttons) { if (event.clientY > innerHeight - PARTS_LOW) { partsShow(mine, true); partsMine(mine); mine.partsAuto = false; } else if (mine.partsUp && !mine.partsAuto && !mine.hint && !event.target.closest?.('.wrapTime')) { if (!mine.partsOut) { mine.partsOut = true; partsLater(mine, 500); } return; } mine.partsOut = false; return; }
  const drag = partsDrag; if (!drag || drag.mine !== mine || sheetDrag?.over) return;
  const down = event.clientY - drag.y, aside = Math.abs(event.clientX - drag.x);
  if (!drag.on) { if (Math.abs(down) < 8 && aside < 8) return; if (mine.hint && down < 0 && aside < -down) partsMine(mine); /* pulled further up: they stay */ if (aside >= Math.abs(down) || (down > 0) !== Boolean(mine.partsUp)) { partsDrag = null; return; } drag.on = true; mine.partsAuto = false; clearTimeout(mine.partsGo); mine.strip.box.classList.add('held'); }
  const tall = mine.strip.box.offsetHeight; drag.now = Math.max(0, Math.min(tall, (mine.partsUp ? 0 : tall) + down)); mine.strip.box.style.transform = `translateY(${drag.now}px)`;
}, true);
document.addEventListener('pointerdown', (event) => { partsDrag = brief?.strip && event.pointerType !== 'mouse' && event.target.closest?.('.briefOver') && !briefUnder(event) ? { mine: brief, x: event.clientX, y: event.clientY, on: false } : null; }, true);
const partsLet = () => {
  const drag = partsDrag; partsDrag = null; if (!drag?.on || brief !== drag.mine) return;
  const { mine } = drag, tall = mine.strip.box.offsetHeight, was = Boolean(mine.partsUp), up = was ? drag.now < tall * 0.3 : drag.now < tall * 0.7; briefSwiped = performance.now(); briefFrom = null; /* the click that follows stops nothing */
  mine.partsUp = !up; partsShow(mine, up);
};
for (const kind of ['pointerup', 'pointercancel']) document.addEventListener(kind, partsLet, true);
document.documentElement.addEventListener('mouseleave', () => { if (brief?.partsUp && !brief.hint) partsLater(brief, 500); });
addEventListener('resize', () => { if (brief?.strip) partsRoom(brief.strip); });

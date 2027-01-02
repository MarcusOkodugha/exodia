'use strict';
// What you lifted in a year, as things that weigh it, in the Wrap (Marcus, 29 Dec: "drop some cars and you see the ton doesn't even go up fast
// enough, and then start dropping tanks … drop the marble house or something"): cars first, then tanks, then a Greek temple in marble, while
// the tonnes count up by what has landed. They stand beside you and the pile of plates, all true to scale, on the pile's own stage (48-plates.js).
//
// Every weight and size is a real one, and together they weigh what you lifted, short of less than one car: heapLoad() works out how many of each. A
// coach or two stands in for what is too much for cars and too little for a tank. The temple comes from 358 tonnes on however tall the plates
// stand: they may tower over it (Marcus, 29 Dec: "Hopefully the plates are taller than the tanks"). kg: Porsche 911 Turbo S of the 992, the
// generation built now, 1,640 (in silver, seen from behind as on the picture he sent: Marcus, 30 Dec: "actual 911 Turbo S silver … make it feel ultra premium"); a coach with everyone in it 19,500 (the highest permitted on two axles in the EU); T-10M 52,000 (Wikipedia); the temple 358,000:
// its blocks measured one by one, 132 cubic metres, in marble (tools/things/temple.py). It is no copy of a real one.
//
// The pictures are rendered from 3D models people made and share (public/things/SOURCES.md: who, where, which licence), with names, logos and
// flags taken off. picture: its file; sprite: how many metres its width is; foot: where the middle of its ground is in it, from the left and the
// top; wide, deep, high: what it takes on the stage, metres; low: how much of that is in front of its middle; soft: how much it gives on its springs.
// A thing that doesn't look real beside your figure is left out, never drawn (Marcus, 29 Dec: "They makes Exodia look like a AI bullshit app").
const THINGS = [
  { kg: 1640, one: 'car', many: 'cars', picture: 'car', sprite: 4.52, foot: [0.4778, 0.7266], wide: 4.15, deep: 3.56, high: 1.88, low: 0.51, soft: 0.03 },
  { kg: 19500, one: 'full coach', many: 'full coaches', picture: 'bus', sprite: 12.96, foot: [0.5058, 0.8235], wide: 12.0, deep: 9.51, high: 5.68, low: 1.0, soft: 0.022 },
  { kg: 52000, one: 'tank', many: 'tanks', picture: 'tank', sprite: 10.21, foot: [0.4996, 0.8078], wide: 9.29, deep: 8.1, high: 3.73, low: 0.72, soft: 0.02 },
  { kg: 358000, one: 'marble temple', many: 'marble temples', picture: 'temple', sprite: 14.85, foot: [0.5555, 0.777], wide: 14.14, deep: 13.0, high: 10.06, low: 2.24, soft: 0, near: 1.5 }
];
// How many of each, the lightest first. At least three cars whenever there is something heavier to follow them, unless that would cost you your only tank or your temple.
// swap: one of several tanks comes as the Porsches that weigh as much (Marcus, 2 Jan, of his own: "instead of dropping that many tanks … swap out a tank to some Porsches").
const heapLoad = (kg, swap = false) => {
  const [car, ...heavier] = THINGS, load = []; let left = kg;
  for (const thing of heavier.reverse()) {
    let count = Math.floor(left / thing.kg); if (!count) continue;
    if (thing !== THINGS.at(-1) && (load.length || count > 1) && left - count * thing.kg < car.kg * 3) count -= 1;
    if (swap && thing.picture === 'tank' && count > 1) { load.unshift({ thing, count: count - 1 }); left -= (count - 1) * thing.kg; break; } /* straight on to the cars, no coach in between */
    if (count) load.unshift({ thing, count }); left -= count * thing.kg;
  }
  if (left >= car.kg) load.unshift({ thing: car, count: Math.floor(left / car.kg) });
  return load;
};
/* how high so many kg stand in 20 kg plates on each other, metres: 600 tonnes are 30,000 plates, 1,470 metres */
const heapHigh = (kg) => kg / 20 * PLATE.thick;
const heavySaid = (kg) => (kg < 100000 ? tonnes(kg) : `${Math.round(kg / 1000)} t`).replace('.', ',').replace(' ', '\u00a0');
const thingSaid = (kg) => heavySaid(kg).replace(',0', '');
/* asked for when the Wrap starts, so nothing is waited for on the stage */
const heapReady = (kg) => { for (const name of ['plates', 'plate', 'car', 'lamps', 'bloom', ...heapLoad(kg).map(({ thing }) => thing.picture), towerFor(heapHigh(kg))?.picture].filter(Boolean)) heapPicture(name); };
// The scene: trained: what was lifted on each day trained (of a friend only how many days they were is known). who: a friend's, { name, cm, title }; then their own figure stands there.
/* from its first plate to the first thing that lands beside the pile, ms: the song's drop falls on that */
const heapLead = (many, kg) => { const { lands, thud } = heapHits(many, heapLoad(kg), null); return thud[0] ?? lands[Math.min(many - 1, 4)]; };
const heapFrom = (mine, many, load) => { const soon = performance.now() + 60, now = songNow(mine), drop = mine.heapAt; if (!drop || now === null) return soon; const { lands, thud } = heapHits(many, load, null), at = performance.now() + (drop - now) * 1000 - (thud[0] ?? lands[Math.min(many - 1, 4)]); return at > soon && at < soon + 2500 ? at : soon; };
const wrapHeap = async (mine, trained, kg, who) => {
  const many = Array.isArray(trained) ? trained.length : trained, load = heapLoad(kg, !who && Boolean(view.isAdmin));
  const { said } = mine, desk = desktopQuery.matches, bar = said.getBoundingClientRect(), tall = Math.max(1.2, Math.min(2.3, ((who ? who.cm : state.body?.cm) || 178) / 100)), pictures = Promise.all(['plates', 'plate', ...load.map(({ thing }) => thing.picture)].map(heapPicture));
  const wasWide = innerWidth, name = who?.name, counted = ({ thing, count }) => (count > 1 ? `${count} ${thing.many}` : `1 ${thing.one}`);
  const all = [...load].reverse().map(counted), allSaid = all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0] || wrapTimes(many, 'day');
  const lifted = (whole) => (whole && load.length ? briefSay(mine, allSaid, TIME_ICON, `${name || 'You'} lifted`) : briefSay(mine, `${name || 'You'} lifted ${heavySaid(kg)}`, TIME_ICON, allSaid)); /* on the stage the tonnes stand large already */
  const all20 = heapHigh(kg), building = towerFor(all20);
  briefSay(mine, 'A 20 kg plate for each day', TIME_ICON, name || 'Your training');
  const [you, [pile, turning, ...objects], hear, tower, lamps] = await Promise.all([plateYou(wrapFigure()), pictures, heapSound(mine).catch(() => () => {}), building && heapPicture(building.picture), load[0]?.thing === THINGS[0] && Promise.all(['lamps', 'bloom'].map(heapPicture)).then(([lamp, bloom]) => lamp && bloom && { lamps: lamp, bloom })]); if (brief !== mine) throw GONE; if (!who) mine.you = you;
  if (!pile) { lifted(); await briefWait(mine, 3600); return; } /* no net and never fetched: the words alone */
  const things = load.map((one, at) => ({ ...one, picture: objects[at] })).filter(({ picture }) => picture), now = heapFrom(mine, many, load), beats = typeof songBeats === 'function' ? songBeats(mine, now, now + 24000) : null, eighths = beats?.length > 1 ? beats.flatMap((beat, at) => (at + 1 < beats.length ? [beat, (beat + beats[at + 1]) / 2] : [beat])).map((beat) => beat - now) : null;
  let rang = -1e9; const pause = (ms) => (typeof songBeat === 'function' ? songBeat(mine, ms) : briefWait(mine, ms));
  said.setAttribute('aria-live', 'off');
  /* the words while it goes on: the days first, the tonnes from the first car on */
  const scene = mine.at, put = (line, what) => { if (mine.at !== scene || mine.goal !== undefined || mine.to !== undefined) return; /* you went to another chapter: a last car says nothing there */ const one = said.querySelector('.briefLine'), two = said.querySelector('.briefWhat span:last-child'); if (!one) return; one.classList.add('num'); if (one.textContent !== line) one.textContent = line; if (what && two) two.textContent = what; };
  const room = () => (desk ? { left: innerWidth * 0.02, wide: innerWidth * 0.55, top: innerHeight * 0.05, high: innerHeight * 0.82 } : { left: 0, wide: innerWidth, top: 60, high: (innerWidth === wasWide ? bar.top : said.getBoundingClientRect().top) - 60 - 32 });
  /* all of it is more than a plate for each day: the pile goes on to its real height, for everyone (Marcus, 31 Dec: "The stack does not look 52 meters high") */
  const goes = all20 > many * PLATE.thick * 1.1;
  const stage = heapOn(mine, {
    many, on: goes ? Math.floor(all20 / PLATE.thick) : 0, load: things, tall, you, plates: pile, turning, lamps, beats: eighths, from: now, name: name || 'You', says: thingSaid,
    room,
    big: (sum) => (sum ? heavySaid(sum) : ''), /* how many days was counted just before this */
    landed: (down, apart) => { const end = !goes && down === many; hear(false, end ? 1 : Math.max(0.85, Math.min(1, 0.7 + apart / 300)), end ? 0.94 : 0.94 + 0.12 * Math.min(1, down / many), end ? 0.93 : Math.max(0.24, Math.min(0.93, apart / 180))); if (apart > 60) buzz(4); },
    thud: (thing, count) => { const car = thing === THINGS[0], now2 = performance.now(), quiet = car && now2 - rang < 80; /* so many at once would only be noise */ if (!quiet) rang = now2; if (!quiet) hear(true, car ? 0.45 : 1, car ? 1.32 : Math.max(0.8, Math.min(1.1, 1.35 - Math.log10(thing.kg) * 0.09)), car ? 0.7 : 2.3); if (!quiet) buzz(car ? 4 : 12); put(`${count > 1 ? counted({ thing, count }) : `A ${thing.one}`}, ${thingSaid(thing.kg)}${count > 1 ? ' each' : ''}`); }
  });
  try {
    await Promise.race([stage.done, briefWait(mine, stage.long + 9000)]); if (brief !== mine) throw GONE; await briefWait(mine, 60); said.setAttribute('aria-live', 'polite');
    if (goes) { /* it goes on at once */ } else if (things.length) await pause(1200); else { lifted(true); await pause(2400); } /* each was named as it landed: no list of them again (Marcus, 29 Dec: "Let's not repeat ourselves") */
    if (goes) {
      const high = tower ? building : null, long = high ? TOWER_LONG : Math.max(2000, Math.min(TOWER_LONG, Math.log(all20 / (many * PLATE.thick)) * 1000));
      /* the plates never stopped: the last thing that landed is still read while they go on, and the last plate lies on a strong beat of the song */
      const at = songNow(mine), { one, bar } = songTune(mine), left = at === null ? 0 : (one + Math.ceil((at + long / 1000 - 1 - one) / bar * 2) * bar / 2 - at) * 1000;
      const stands = stage.goOn({ metres: all20, kg, building: high, picture: tower, ms: left || long, clang: (last) => { hear(false, 1, last ? 0.94 : 1, last ? 0.93 : 0.4); if (last) { hear(true, 1, 0.9); buzz(14); } }, passed: () => buzz(10), read: [things.length ? 1000 : 0, () => briefSay(mine, 'All of it in 20 kg plates', TIME_ICON, `${name || 'You'} lifted`)] });
      await Promise.race([stands, briefWait(mine, TOWER_LONG + 5000)]); if (brief !== mine) throw GONE;
      if (high) { const times = all20 / high.high; briefSay(mine, times < 1.15 ? `Higher than ${building.name}` : `${times.toFixed(1).replace('.0', '').replace('.', ',')} times ${building.name}`, TIME_ICON, `${name || 'You'} lifted`); }
      await pause(2700);
    }
  } finally { said.setAttribute('aria-live', 'polite'); stage.off(); hear.off?.(); }
};

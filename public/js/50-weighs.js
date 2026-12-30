'use strict';
// What you lifted in a year, as things that weigh it, in the Wrap (Marcus, 29 Dec: "drop some cars and you see the ton doesn't even go up fast
// enough, and then start dropping tanks … drop the marble house or something"): cars first, then tanks, then a Greek temple in marble, while
// the tonnes count up by what has landed. They stand beside you and the pile of plates, all true to scale, on the pile's own stage (48-plates.js).
//
// Every weight and size is a real one, and together they weigh what you lifted, short of less than one car: heapLoad() works out how many of each. A
// coach or two stands in for what is too much for cars and too little for a tank. The temple comes from 358 tonnes on however tall the plates
// stand: they may tower over it (Marcus, 29 Dec: "Hopefully the plates are taller than the tanks"). kg: Porsche 911 Turbo S of the 992, the
// generation built now, 1,640 (in silver: Marcus, 29 Dec: "The Porsches should be 911 newest one in silver"); a coach with everyone in it 19,500 (the highest permitted on two axles in the EU); T-10M 52,000 (Wikipedia); the temple 358,000:
// its blocks measured one by one, 132 cubic metres, in marble (tools/things/temple.py). It is no copy of a real one.
//
// The pictures are rendered from 3D models people made and share (public/things/SOURCES.md: who, where, which licence), with names, logos and
// flags taken off. picture: its file; sprite: how many metres its width is; foot: where the middle of its ground is in it, from the left and the
// top; wide, deep, high: what it takes on the stage, metres; low: how much of that is in front of its middle; soft: how much it gives on its springs.
// A thing that doesn't look real beside your figure is left out, never drawn (Marcus, 29 Dec: "They makes Exodia look like a AI bullshit app").
const THINGS = [
  { kg: 1640, one: 'car', many: 'cars', picture: 'car', sprite: 4.46, foot: [0.4968, 0.7751], wide: 4.13, deep: 3.53, high: 1.82, low: 0.41, soft: 0.03 },
  { kg: 19500, one: 'full coach', many: 'full coaches', picture: 'bus', sprite: 12.96, foot: [0.5058, 0.8235], wide: 12.0, deep: 9.51, high: 5.68, low: 1.0, soft: 0.022 },
  { kg: 52000, one: 'tank', many: 'tanks', picture: 'tank', sprite: 10.21, foot: [0.4996, 0.8078], wide: 9.29, deep: 8.1, high: 3.73, low: 0.72, soft: 0.02 },
  { kg: 358000, one: 'marble temple', many: 'marble temples', picture: 'temple', sprite: 14.85, foot: [0.5555, 0.777], wide: 14.14, deep: 13.0, high: 10.06, low: 2.24, soft: 0 }
];
// How many of each, the lightest first. At least three cars whenever there is something heavier to follow them, unless that would cost you your only tank or your temple.
const heapLoad = (kg) => {
  const [car, ...heavier] = THINGS, load = []; let left = kg;
  for (const thing of heavier.reverse()) {
    let count = Math.floor(left / thing.kg); if (!count) continue;
    if (thing !== THINGS.at(-1) && (load.length || count > 1) && left - count * thing.kg < car.kg * 3) count -= 1;
    if (count) load.unshift({ thing, count }); left -= count * thing.kg;
  }
  if (left >= car.kg) load.unshift({ thing: car, count: Math.floor(left / car.kg) });
  return load;
};
/* how high so many kg stand in 20 kg plates on each other, metres: 600 tonnes are 30,000 plates, 1,500 metres */
const heapHigh = (kg) => kg / 20 * PLATE.thick;
const heavySaid = (kg) => (kg < 100000 ? tonnes(kg) : `${Math.round(kg / 1000)} t`).replace('.', ',').replace(' ', '\u00a0');
const thingSaid = (kg) => heavySaid(kg).replace(',0', '');
/* asked for when the Wrap starts, so nothing is waited for on the stage */
const HEAP_THINGS = false; /* true: a plate for each day first, with cars, tanks and the temple landing beside it, and the climb after it, as from v1065 to v1109 */
const heapReady = (kg) => { for (const name of ['plates', ...(HEAP_THINGS ? ['plate', ...heapLoad(kg).map(({ thing }) => thing.picture)] : []), towerFor(heapHigh(kg))?.picture].filter(Boolean)) heapPicture(name); };
// All you lifted in 20 kg plates, one climb from the floor (Marcus, 30 Dec: "why do you first show a stack of plates? Like continuously keep stacking the
// plates until the Burj Khalifa height. Don't split it up, it's so confusing", and about a plate for each day: "Nobody cares"). That the cars and tanks
// went with it was not his own word: they stand behind HEAP_THINGS.
const wrapClimb = async (mine, trained, kg, who) => {
  const { said } = mine, desk = desktopQuery.matches, bar = said.getBoundingClientRect(), wasWide = innerWidth, name = who?.name || 'You', many = Array.isArray(trained) ? trained.length : trained, CLIMB = 5800, metres = heapHigh(kg), building = towerFor(metres), all = `${heavySaid(kg)} in 20 kg plates`;
  const room = () => (desk ? { left: innerWidth * 0.02, wide: innerWidth * 0.55, top: innerHeight * 0.05, high: innerHeight * 0.82 - 12 } : { left: 0, wide: innerWidth, top: 60, high: (innerWidth === wasWide ? bar.top : said.getBoundingClientRect().top) - 60 - 44 });
  briefSay(mine, `${name} lifted ${heavySaid(kg)}`, TIME_ICON, `In ${wrapTimes(many, 'day')}, all of it in 20 kg plates`);
  const [plates, picture] = await Promise.all([heapPicture('plates'), building && heapPicture(building.picture)]); if (brief !== mine) throw GONE;
  if (!plates || (building && !picture)) { await briefWait(mine, 3600); return; } /* no net and never fetched: the words alone */
  const hear = await heapSound(mine).catch(() => () => {}); let tower = null;
  try {
    if (brief !== mine) throw GONE;
    tower = towerOn(mine, { metres, from: Math.min(0.15, metres / 4), stand: Math.min(2.4, metres), long: CLIMB, plates, building, picture, room, clang: (last) => { hear(false, 1, last ? 0.94 : 1, last ? 0.93 : 0.4); if (last) { hear(true, 1, 0.9); buzz(14); } }, passed: () => buzz(10) });
    await Promise.race([tower.done, briefWait(mine, CLIMB + 5000)]); if (brief !== mine) throw GONE;
    const times = building && metres / building.high; briefSay(mine, !building ? `${wrapMetres(metres)} high` : times < 1.15 ? `Higher than ${building.name}` : `${times.toFixed(1).replace('.0', '').replace('.', ',')} times ${building.name}`, TIME_ICON, all); await songBeat(mine, 3200);
  } finally { tower?.off(); hear.off?.(); }
};
// The scene: trained: what was lifted on each day trained (of a friend only how many days they were is known). who: a friend's, { name, cm, title }; then their own figure stands there.
const wrapHeap = async (mine, trained, kg, who) => {
  if (!HEAP_THINGS) { await wrapClimb(mine, trained, kg, who); return; }
  const many = Array.isArray(trained) ? trained.length : trained, load = heapLoad(kg);
  const { said } = mine, desk = desktopQuery.matches, bar = said.getBoundingClientRect(), tall = Math.max(1.2, Math.min(2.3, ((who ? who.cm : state.body?.cm) || 178) / 100)), pictures = Promise.all(['plates', 'plate', ...load.map(({ thing }) => thing.picture)].map(heapPicture));
  const wasWide = innerWidth, name = who?.name, counted = ({ thing, count }) => (count > 1 ? `${count} ${thing.many}` : `1 ${thing.one}`);
  const all = [...load].reverse().map(counted), allSaid = all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0] || wrapTimes(many, 'day');
  const lifted = (whole) => (whole && load.length ? briefSay(mine, allSaid, TIME_ICON, `${name || 'You'} lifted`) : briefSay(mine, `${name || 'You'} lifted ${heavySaid(kg)}`, TIME_ICON, allSaid)); /* on the stage the tonnes stand large already */
  briefSay(mine, 'A 20 kg plate for each day', TIME_ICON, name || 'Your training');
  const [you, [pile, turning, ...objects], hear] = await Promise.all([plateYou(wrapFigure()), pictures, heapSound(mine).catch(() => () => {})]); if (brief !== mine) throw GONE; if (!who) mine.you = you;
  if (!pile) { lifted(); await briefWait(mine, 3600); return; } /* no net and never fetched: the words alone */
  const things = load.map((one, at) => ({ ...one, picture: objects[at] })).filter(({ picture }) => picture), now = performance.now() + 60, beats = typeof songBeats === 'function' ? songBeats(mine, now, now + 24000) : null, eighths = beats?.length > 1 ? beats.flatMap((beat, at) => (at + 1 < beats.length ? [beat, (beat + beats[at + 1]) / 2] : [beat])).map((beat) => beat - now) : null;
  const pause = (ms) => (typeof songBeat === 'function' ? songBeat(mine, ms) : briefWait(mine, ms));
  said.setAttribute('aria-live', 'off');
  /* the words while it goes on: the days first, the tonnes from the first car on */
  const put = (line, what) => { const one = said.querySelector('.briefLine'), two = said.querySelector('.briefWhat span:last-child'); if (!one) return; one.classList.add('num'); if (one.textContent !== line) one.textContent = line; if (what && two) two.textContent = what; };
  const room = () => (desk ? { left: innerWidth * 0.02, wide: innerWidth * 0.55, top: innerHeight * 0.05, high: innerHeight * 0.82 } : { left: 0, wide: innerWidth, top: 60, high: (innerWidth === wasWide ? bar.top : said.getBoundingClientRect().top) - 60 - 32 }); let tower = null;
  const stage = heapOn(mine, {
    many, load: things, tall, you, plates: pile, turning, beats: eighths, from: now, name: name || 'You', says: thingSaid,
    room,
    big: (sum) => (sum ? heavySaid(sum) : ''), /* how many days was counted just before this */
    landed: (down, apart) => { hear(false, down === many ? 1 : Math.max(0.85, Math.min(1, 0.7 + apart / 300)), down === many ? 0.94 : 0.94 + 0.12 * down / many, down === many ? 0.93 : Math.max(0.24, Math.min(0.93, apart / 180))); if (apart > 60) buzz(4); },
    thud: (thing, count) => { const car = thing === THINGS[0]; hear(true, car ? 0.45 : 1, car ? 1.32 : Math.max(0.8, Math.min(1.1, 1.35 - Math.log10(thing.kg) * 0.09)), car ? 0.7 : 2.3); buzz(car ? 4 : 12); put(`${count > 1 ? counted({ thing, count }) : `A ${thing.one}`}, ${thingSaid(thing.kg)}${count > 1 ? ' each' : ''}`); }
  });
  try {
    await Promise.race([stage.done, briefWait(mine, stage.long + 9000)]); if (brief !== mine) throw GONE; await briefWait(mine, 60); said.setAttribute('aria-live', 'polite');
    if (things.length) await pause(1500); else { lifted(true); await pause(2400); } /* each was named as it landed: no list of them again (Marcus, 29 Dec: "Let's not repeat ourselves") */
    /* the pile was a plate for each day; now all of it in such plates, one number: how high that is */
    const all20 = heapHigh(kg), building = towerFor(all20), picture = building && await heapPicture(building.picture); if (brief !== mine) throw GONE;
    const words = `All ${heavySaid(kg)} in 20 kg plates`;
    if (picture) {
      briefSay(mine, words, TIME_ICON, `${name || 'You'} lifted`);
      tower = towerOn(mine, { metres: all20, from: stage.top, plates: pile, building, picture, room: () => { const one = room(); return { ...one, high: one.high - 12 }; }, clang: (last) => { hear(false, 1, last ? 0.94 : 1, last ? 0.93 : 0.4); if (last) { hear(true, 1, 0.9); buzz(14); } }, passed: () => buzz(10) });
      stage.off(); await Promise.race([tower.done, briefWait(mine, TOWER_LONG + 5000)]); if (brief !== mine) throw GONE;
      const times = all20 / building.high; briefSay(mine, times < 1.15 ? `Higher than ${building.name}` : `${times.toFixed(1).replace('.0', '').replace('.', ',')} times ${building.name}`, TIME_ICON, words); await pause(2800);
    } else if (all20 > stage.top) { briefSay(mine, `${wrapMetres(all20)} high`, TIME_ICON, words); await pause(2400); }
  } finally { said.setAttribute('aria-live', 'polite'); if (tower) tower.off(); else stage.off(); hear.off?.(); }
};

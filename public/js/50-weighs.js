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
const heapReady = (kg) => { for (const name of ['plates', ...heapLoad(kg).map(({ thing }) => thing.picture), towerFor(heapHigh(kg))?.picture].filter(Boolean)) heapPicture(name); };
// All you lifted in 20 kg plates, one climb from the floor (Marcus, 30 Dec: "why do you first show a stack of plates? Like continuously keep stacking the
// plates until the Burj Khalifa height. Don't split it up, it's so confusing", and about a plate for each day: "Nobody cares"). You stand in the middle of it
// from the first plate to the last, and the cars, coaches, tanks and the temple land behind you meanwhile (Marcus, 30 Dec: "You want to see you next to the cars,
// buses, and tanks landing. Have yourself visible at all times"). In v1110 they were out, which he had not asked for.
// trained: what was lifted on each day trained (of a friend only how many days they were is known). who: a friend's, { name, cm, title }; then their own figure stands there.
const CLIMB_FROM = 2500;
const wrapHeap = async (mine, trained, kg, who) => {
  const { said } = mine, desk = desktopQuery.matches, bar = said.getBoundingClientRect(), wasWide = innerWidth, name = who?.name || 'You', many = Array.isArray(trained) ? trained.length : trained, metres = heapHigh(kg), building = towerFor(metres), load = heapLoad(kg), tall = Math.max(1.2, Math.min(2.3, ((who ? who.cm : state.body?.cm) || 178) / 100));
  const room = () => (desk ? { left: innerWidth * 0.02, wide: innerWidth * 0.55, top: innerHeight * 0.05, high: innerHeight * 0.82 - 12 } : { left: 0, wide: innerWidth, top: 60, high: (innerWidth === wasWide ? bar.top : said.getBoundingClientRect().top) - 60 - 20 });
  briefSay(mine, `${name} lifted ${heavySaid(kg)}`, TIME_ICON, `In ${wrapTimes(many, 'day')}`);
  const [you, plates, picture, ...objects] = await Promise.all([plateYou(wrapFigure()), heapPicture('plates'), building && heapPicture(building.picture), ...load.map(({ thing }) => heapPicture(thing.picture))]); if (brief !== mine) throw GONE; if (!who) mine.you = you;
  if (!plates || (building && !picture)) { await briefWait(mine, 3600); return; } /* no net and never fetched: the words alone */
  const things = load.map((one, at) => ({ ...one, picture: objects[at] })).filter((one) => one.picture), counted = ({ thing, count }) => (count > 1 ? `${count} ${thing.many}` : `a ${thing.one}`), all = things.map(counted), allSaid = all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0];
  const hear = await heapSound(mine).catch(() => () => {}); let tower = null, told = false;
  const tell = () => { if (told || !allSaid || brief !== mine) return; told = true; briefSay(mine, `As much as ${allSaid}`, TIME_ICON, `${name} lifted ${heavySaid(kg)}`); };
  try {
    if (brief !== mine) throw GONE;
    const front = frontOn({ load: things, tall, you, from: CLIMB_FROM, thud: (thing, count, last) => { const car = thing === THINGS[0]; hear(true, car ? 0.45 : 1, car ? 1.32 : Math.max(0.8, Math.min(1.1, 1.35 - Math.log10(thing.kg) * 0.09)), car ? 0.7 : 2.3); buzz(car ? 4 : 12); if (!car || last) tell(); } }), long = Math.max(5800, front.last + 900);
    tower = towerOn(mine, { front, metres, from: Math.min(0.15, metres / 4), stand: Math.min(2.4, metres), long, plates, building, picture, room, clang: (last) => { hear(false, 1, last ? 0.94 : 1, last ? 0.93 : 0.4); if (last) { hear(true, 1, 0.9); buzz(14); } }, passed: () => buzz(10) });
    await Promise.race([tower.done, briefWait(mine, long + 5000)]); if (brief !== mine) throw GONE; await briefWait(mine, 700);
    const times = building && metres / building.high; briefSay(mine, !building ? `${wrapMetres(metres)} high` : times < 1.15 ? `Higher than ${building.name}` : `${times.toFixed(1).replace('.0', '').replace('.', ',')} times ${building.name}`, TIME_ICON, `${heavySaid(kg)} in 20 kg plates`); await songBeat(mine, 3400);
  } finally { tower?.off(); hear.off?.(); }
};

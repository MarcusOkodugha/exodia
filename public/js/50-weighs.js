'use strict';
// What you lifted in a year, as something that weighs it (Marcus, 29 Dec: "show the vehicle size that you lifted that year. So maybe somebody
// lifted a car, somebody lifted a tank, somebody lifted a boat … Somebody lifted a house, maybe"), in the Wrap: it lands beside you and the
// pile of plates when you had lifted that much, all true to scale, on the pile's own stage (48-plates.js).
//
// Every weight and size is a real one, and it is always one you lifted all of: the heaviest that fits in your year. From several of the same on,
// as many land as the words say, seven at most. kg: Porsche 911 Turbo of the seventies 1,379 (its heaviest); a wooden cutter of 10.3 m 11,500; a
// coach with everyone in it 19,500 (the highest permitted on two axles in the EU); Airbus A320 empty 42,600; Abrams M1A1 57,000; the locomotive
// Deltic 101,000; Airbus A380 empty 277,000 and at take-off 560,000; the ship Vasa 1,210,000; a Type 214 submarine on the surface 1,690,000 (makers,
// Wikipedia, aerocorner, globalmilitary). A house of two floors with its foundation: about 150,000 (275 pounds a square foot, Seattle Times).
//
// The pictures are rendered from 3D models people made and share (public/things/SOURCES.md: who, where, which licence), with names, logos and
// flags taken off. picture: its file; sprite: how many metres its width is; foot: where the middle of its ground is in it, from the left and the
// top; wide, deep, high: what it takes on the stage, metres; soft: how much it gives on its springs. A thing that doesn't look real beside your
// figure is left out, never drawn (Marcus, 29 Dec: "They makes Exodia look like a AI bullshit app").
const THINGS = [
  { kg: 1379, one: 'a car', many: 'cars', picture: 'car', sprite: 4.39, foot: [0.502, 0.8131], wide: 4.06, deep: 3.43, high: 2.13, low: 0.4, soft: 0.03 },
  { kg: 11500, one: 'a sailing boat', many: 'sailing boats', picture: 'boat', sprite: 12.42, foot: [0.5003, 0.9558], wide: 11.5, deep: 8.34, high: 10.5, low: 0.46, soft: 0.004 },
  { kg: 19500, one: 'a full coach', many: 'full coaches', picture: 'bus', sprite: 12.96, foot: [0.5058, 0.8235], wide: 12.0, deep: 9.51, high: 5.68, low: 1.0, soft: 0.022 },
  { kg: 42600, one: 'a passenger plane', many: 'passenger planes', picture: 'a320', sprite: 36.51, foot: [0.4609, 0.8381], wide: 33.8, deep: 28.42, high: 16.51, low: 2.67, soft: 0.02 },
  { kg: 57000, one: 'a tank', many: 'tanks', picture: 'tank', sprite: 9.64, foot: [0.458, 0.8759], wide: 8.92, deep: 7.26, high: 5.77, low: 0.72, soft: 0.02 },
  { kg: 101000, one: 'a locomotive', many: 'locomotives', picture: 'loco', sprite: 20.17, foot: [0.4997, 0.7549], wide: 18.67, deep: 14.1, high: 6.96, low: 1.71, soft: 0.01 },
  { kg: 150000, one: 'a whole house', many: 'houses', picture: 'house', sprite: 15.6, foot: [0.3992, 0.8135], wide: 14.45, deep: 17.51, high: 10.41, low: 1.94, soft: 0.003, about: true },
  { kg: 277000, one: 'the biggest passenger plane there is', many: 'of the biggest passenger planes', picture: 'a380', sprite: 72.56, foot: [0.4495, 0.8193], wide: 67.19, deep: 62.25, high: 31.62, low: 5.71, soft: 0.014 },
  { kg: 560000, one: 'the biggest passenger plane, full', many: 'of the biggest passenger planes, full', picture: 'a380', sprite: 72.56, foot: [0.4495, 0.8193], wide: 67.19, deep: 62.25, high: 31.62, low: 5.71, soft: 0.014 },
  { kg: 1210000, one: 'a ship as heavy as Vasa', many: 'ships as heavy as Vasa', picture: 'ship', sprite: 55.55, foot: [0.5062, 0.9486], wide: 51.44, deep: 30.76, high: 56.3, low: 2.89, soft: 0.003 },
  { kg: 1690000, one: 'a submarine', many: 'submarines', picture: 'sub', sprite: 64.1, foot: [0.4995, 0.845], wide: 59.35, deep: 31.02, high: 27.98, low: 4.34, soft: 0.003 }
];
const thingFor = (kg) => { const thing = THINGS.findLast((one) => one.kg <= kg); return thing ? { thing, count: Math.floor(kg / thing.kg) } : null; };
const heavySaid = (kg) => (kg < 100000 ? tonnes(kg) : `${Math.round(kg / 1000)} t`).replace('.', ',').replace(' ', '\u00a0');
/* asked for when the Wrap starts, so nothing is waited for on the stage */
const heapReady = (kg) => { const found = thingFor(kg); heapPicture('plates'); if (found) heapPicture(found.thing.picture); };
// The scene: trained: what was lifted on each day trained (of a friend only how many days they were is known: then the same each day). who: a friend's, { name, cm, title }; then their own figure stands there.
const wrapHeap = async (mine, trained, kg, who) => {
  const days = Array.isArray(trained) ? trained : Array(trained).fill(kg / trained);
  const { said } = mine, desk = desktopQuery.matches, bar = said.getBoundingClientRect(), tall = Math.max(1.2, Math.min(2.3, ((who ? who.cm : state.body?.cm) || 178) / 100)), many = days.length, found = thingFor(kg), plates = heapPicture('plates'), object = found && heapPicture(found.thing.picture);
  const wasWide = innerWidth, lifted = () => (found ? `${who?.name || 'You'} lifted ${found.count > 1 ? `${found.count} ${found.thing.many}` : found.thing.one}` : `${who?.name || 'You'} lifted ${heavySaid(kg)}`), weighs = () => (found ? `${heavySaid(kg)}. ${found.count > 1 ? 'Each' : 'It'} weighs ${found.thing.about ? 'about ' : ''}${heavySaid(found.thing.kg)}` : wrapTimes(many, 'day'));
  let down = 0, sum = 0; const words = () => `${wrapTimes(down, 'day')}, ${heavySaid(sum)}`, name = who?.name;
  briefSay(mine, words(), TIME_ICON, `${who?.title ? `${who.title}. ` : ''}A 20 kg plate for each day`);
  const [you, pile, picture, hear] = await Promise.all([plateYou(wrapFigure()), plates, object, heapSound(mine).catch(() => () => {})]); if (brief !== mine) throw GONE; if (!who) mine.you = you;
  if (!pile) { briefSay(mine, lifted(), TIME_ICON, weighs()); await briefWait(mine, 3600); return; } /* no net and never fetched: the words alone */
  const thing = picture ? found.thing : null, now = performance.now() + 60, beats = typeof songBeats === 'function' ? songBeats(mine, now, now + 20000) : null, eighths = beats?.length > 1 ? beats.flatMap((beat, at) => (at + 1 < beats.length ? [beat, (beat + beats[at + 1]) / 2] : [beat])).map((beat) => beat - now) : null;
  const pause = (ms) => (typeof songBeat === 'function' ? songBeat(mine, ms) : briefWait(mine, ms));
  said.setAttribute('aria-live', 'off');
  const stage = heapOn(mine, {
    days, thing, count: found?.count || 0, tall, you, plates: pile, picture, beats: eighths, from: now, name: name || 'You',
    room: () => (desk ? { left: innerWidth * 0.02, wide: innerWidth * 0.55, top: innerHeight * 0.05, high: innerHeight * 0.82 } : { left: 0, wide: innerWidth, top: 60, high: (innerWidth === wasWide ? bar.top : said.getBoundingClientRect().top) - 60 - 32 }),
    landed: (count, hard) => { while (down < count) { sum += days[down]; down += 1; } const line = said.querySelector('.briefLine'); if (line && / t$|t$/.test(line.textContent)) { line.classList.add('num'); line.textContent = words(); } if (hard) { hear(false, Math.min(0.62, 0.34 + hard * 0.03), Math.max(0.86, 1.04 - hard * 0.014)); buzz(4); } },
    thud: (at) => { hear(true, thing.kg > 30000 ? 1 : 0.8, Math.max(0.82, Math.min(1.25, 1.35 - Math.log10(thing.kg) * 0.09 + at * 0.02))); buzz(12); }
  });
  try {
    await Promise.race([stage.done, briefWait(mine, stage.long + 9000)]); if (brief !== mine) throw GONE; await briefWait(mine, 60); said.setAttribute('aria-live', 'polite');
    if (thing) { briefSay(mine, lifted(), TIME_ICON, weighs()); await pause(3600); }
    const times = stage.top / tall, high = wrapMetres(stage.top); briefSay(mine, times >= 1.2 ? `${times.toFixed(1).replace('.', ',')} times as tall as ${name || 'you'}` : `${high} of plates`, TIME_ICON, `${wrapTimes(many, 'plate')}, ${high}`); await pause(3000);
  } finally { said.setAttribute('aria-live', 'polite'); stage.off(); hear.off?.(); }
};

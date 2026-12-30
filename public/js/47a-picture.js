'use strict';
// The Wrap as one picture to post (Marcus, 30 Dec: "a picture that you can share, and it should be tight, like you can pick the picture or the
// video", "information dense, you know, like with different graph consistencies and whatever. … But some people, maybe not consistency, for
// those who have not been consistent"). Drawn on the device over the same figure as the video (47-share.js), and held to the same rule:
// never a friend, a note, a place or your name in it.
//
// Every number is counted as the Wrap counts it. What it shows follows from your year: who trained steadily gets the calendar, who found it
// again gets the weeks round that day, anyone else every training day by its tonnes. Never a graph full of holes, nothing at zero, and what
// has nothing to tell is left out: the figure takes its room.
const PICTURE = { side: 80, weeks: 26 /* fewer make no calendar */, steady: 0.7, often: 1.5 };
let sharePicture = null; /* { key, file }: the last one, there at once when it is opened again */

const pictureNumber = (value, digits = 0) => value.toLocaleString('sv-SE', { maximumFractionDigits: digits });
const pictureDate = (iso) => parseIso(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
/* the name for your year, when the Wrap has one for it (46-wrap.js) */
const pictureTitle = (year) => (typeof wrapCalled === 'function' && wrapCalled(year)) || '';

/* ---------- what it tells ---------- */
/* your weeks from the first day you trained this year; a week that has only begun doesn't count against you */
const pictureSteady = (year, days) => {
  const monday = (iso) => addDays(iso, -((parseIso(iso).getDay() + 6) % 7)), first = monday(days[0]), on = new Set(days.map(monday)), now = monday(year.to);
  const last = on.has(now) || addDays(now, 6) <= year.to ? now : addDays(now, -7), weeks = daysBetween(first, last) / 7 + 1; let run = 0, most = 0, count = 0;
  for (let at = 0; at < weeks; at += 1) { run = on.has(addDays(first, at * 7)) ? run + 1 : 0; count += run > 0; most = Math.max(most, run); }
  return { first, last, weeks, count, run: most, ok: weeks >= PICTURE.weeks && count / weeks >= PICTURE.steady && days.length / weeks >= PICTURE.often };
};
const pictureGraph = (year, days) => {
  const steady = pictureSteady(year, days); if (steady.ok) return { kind: 'calendar', ...steady };
  const turn = wrapTurn(year);
  if (turn) {
    /* whole weeks counted out from that day, both ways */
    const back = Math.floor(daysBetween(turn.from, turn.iso) / 7), on = Math.floor((daysBetween(turn.iso, turn.to) + 1) / 7), all = growDays();
    const bars = Array.from({ length: back + on }, (_, at) => { const from = addDays(turn.iso, (at - back) * 7), to = addDays(from, 6); return { size: all.filter((iso) => iso >= from && iso <= to).length, lit: at >= back }; });
    return { kind: 'turn', turn, bars };
  }
  const loads = days.map((iso) => ({ iso, size: liftedBetween(iso, iso) / 1000 })).filter(({ size }) => size > 0); if (loads.length < 5) return null;
  const best = loads.reduce((top, one) => (one.size > top.size ? one : top));
  return { kind: 'loads', best, bars: loads.map((one) => ({ size: one.size, lit: one === best })) };
};
/* your big lifts: what you could at best so far, day by day through the year. Growth first; a lift without it stands there with its weight alone */
const pictureLifts = (year) => {
  const all = new Map(), long = Math.max(1, daysBetween(year.from, year.to));
  for (const { date, exercises } of [...state.sessions].filter(({ date }) => wrapIn(year, date)).sort((one, two) => (one.date < two.date ? -1 : 1))) for (const { name, sets } of exercises) {
    if (isBodyweightLift(name) || !musclesFor(name)?.[1]?.length) continue; /* a dip's max holds your bodyweight: that is nobody's business here */
    const max = Math.max(0, ...validSets({ sets }).filter((set) => !set.warmup).map((set) => liftedMax(name, set))); if (!(max > 0)) continue;
    if (!all.has(name)) all.set(name, { name, line: [], max: 0 });
    const lift = all.get(name); lift.max = Math.max(lift.max, max); lift.line.push([daysBetween(year.from, date) / long, lift.max]);
  }
  const list = wrapBig([...all.values()], ({ max }) => max).map((lift) => {
    const before = Math.max(0, ...priorSets(lift.name, year.from).map((set) => liftedMax(lift.name, set))), from = before || lift.line[0][1], more = Math.round(lift.max) - Math.round(from);
    return { ...lift, more: Math.max(0, more), line: before ? [[0, before], ...lift.line.map(([at, max]) => [at, Math.max(before, max)])] : lift.line };
  });
  const rank = ({ name, more }) => (more >= 1 ? 2 : 0) + SBD.includes(name);
  return list.sort((one, two) => rank(two) - rank(one) || two.more - one.more || two.max - one.max).slice(0, 3).sort((one, two) => two.max - one.max);
};
const pictureStory = async (year) => {
  const days = wrapDays(year), graph = pictureGraph(year, days), prs = await wrapPrs({ year, alone: true }), ups = wrapLevels(year), levels = growLevels(days.at(-1)) || {};
  const hits = new Set((exodiaHistory().days || []).filter((iso) => wrapIn(year, iso))), kg = liftedBetween(year.from, year.to), tonnes = Math.round(kg / 1000), steady = graph?.kind === 'calendar';
  const cells = [
    (steady || days.length >= 50) && [days.length, 'days trained'], kg >= 1000 ? [pictureNumber(tonnes), `${tonnes === 1 ? 'tonne' : 'tonnes'} lifted`] : kg >= 1 && [pictureNumber(kg), 'kg lifted'],
    prs?.count > 0 && [prs.count, prs.count === 1 ? 'PR' : 'PRs'], hits.size > 0 && [hits.size, hits.size === 1 ? 'Exodia hit' : 'Exodia hits', 'blue'],
    ups.length > 0 && [ups.length, `${ups.length === 1 ? 'muscle' : 'muscles'} up a level`], steady && graph.run >= 4 && graph.run < graph.count && [graph.run, 'weeks in a row']].filter(Boolean).slice(0, 4); /* four have room to be large */
  /* how many muscles stand at each level, the highest first */
  const tiers = STRENGTH_TIERS.slice(0, 4).map(([, name, key]) => ({ name, colour: TIER_COLOURS[key], count: MUSCLES.filter(([muscle]) => tierOf(levels[muscle] || 0)?.[2] === key).length })).filter(({ count }) => count).slice(0, 3);
  return { year, days: new Set(days), last: days.at(-1), hits, graph, cells, tiers, lifts: pictureLifts(year), title: pictureTitle(year) };
};

/* ---------- drawing it ---------- */
/* one line of words from the left or up to the right; too long, it is set smaller, never cut */
const pictureWords = (g, look, words, x, y, { size, serif = false, weight = 400, colour = look.ink, right = false, wide = 920 }) => {
  g.save(); g.font = `${weight} ${size}px ${serif ? look.serif : look.sans}`; const small = Math.min(1, wide / g.measureText(words).width), long = g.measureText(words).width * small;
  g.fillStyle = colour; g.textBaseline = 'alphabetic'; g.textAlign = right ? 'right' : 'left'; g.translate(x, y); g.scale(small, small); g.fillText(words, 0, 0); g.restore(); return long;
};
const PICTURE_ROW = 78, PICTURE_HEAD = 58;
const pictureCalendarSize = ({ weeks }) => Math.min(30, (SHARE_WIDE - 2 * PICTURE.side + 4) / weeks);
const pictureGraphHigh = (graph) => (!graph ? 0 : PICTURE_HEAD + (graph.kind === 'calendar' ? pictureCalendarSize(graph) * 7 + 44 : 170));
const pictureDrawGraph = (g, look, { graph, days, hits, year }, top) => {
  const { side } = PICTURE, far = SHARE_WIDE - side, wide = far - side, base = top + 34, small = { size: 34, weight: 600 }, quiet = { size: 34, colour: look.quiet, right: true };
  if (graph.kind === 'calendar') {
    pictureWords(g, look, `Trained ${graph.count} of ${graph.weeks} weeks`, side, base, small);
    const step = pictureCalendarSize(graph), gap = step * 0.22, from = top + PICTURE_HEAD; let month = '', free = -1;
    for (let at = 0; at < graph.weeks; at += 1) {
      for (let day = 0; day < 7; day += 1) {
        const iso = addDays(graph.first, at * 7 + day); if (iso < year.from || iso > year.to) continue; const on = days.has(iso);
        g.globalAlpha = on ? 1 : 0.13; g.fillStyle = on ? (hits.has(iso) ? look.blue : look.clay) : look.ink; g.beginPath(); g.roundRect(side + at * step, from + day * step, step - gap, step - gap, step * 0.2); g.fill();
      }
      g.globalAlpha = 1; const name = parseIso(addDays(graph.first, at * 7 + 6)).toLocaleDateString('en-GB', { month: 'short' }).slice(0, 3), x = side + at * step;
      if (name !== month) { month = name; if (x >= free && x < far - 44) { free = x + 62; pictureWords(g, look, name, x, from + 7 * step + 32, { size: 26, colour: look.quiet }); } }
    }
    return;
  }
  if (graph.kind === 'turn') {
    const { was, now, iso } = graph.turn, a = pictureNumber(was, 1), b = pictureNumber(now, 1);
    pictureWords(g, look, was >= 0.5 ? `From ${a} to ${b} days a week` : `${b} days a week`, side, base, small); pictureWords(g, look, `Locked in ${pictureDate(iso)}`, far, base, quiet);
  } else { pictureWords(g, look, 'Every training day, in tonnes', side, base, small); pictureWords(g, look, `${pictureNumber(graph.best.size, 1)} on ${pictureDate(graph.best.iso)}`, far, base, quiet); }
  const { bars } = graph, step = Math.min(92, wide / bars.length), each = Math.max(2, step * 0.72), high = 150, floor = top + PICTURE_HEAD + high, most = Math.max(...bars.map(({ size }) => size));
  bars.forEach(({ size, lit }, at) => { if (!size) return; const tall = Math.max(4, size / most * high); g.globalAlpha = lit ? 1 : graph.kind === 'turn' ? 0.3 : 0.45; g.fillStyle = lit || graph.kind === 'loads' ? look.clay : look.ink; g.beginPath(); g.roundRect(side + at * step, floor - tall, each, tall, Math.min(6, each / 3)); g.fill(); });
  g.globalAlpha = 1;
};
const pictureDrawLifts = (g, look, lifts, top) => {
  const { side } = PICTURE, far = SHARE_WIDE - side, from = 420, to = 720, grown = lifts.some(({ more }) => more >= 1);
  pictureWords(g, look, 'Estimated max', side, top + 34, { size: 34, weight: 600 }); if (grown) pictureWords(g, look, 'over the year', side + 250, top + 34, { size: 34, colour: look.quiet });
  lifts.forEach(({ name, max, more, line }, at) => {
    const base = top + PICTURE_HEAD + at * PICTURE_ROW + 50;
    pictureWords(g, look, name, side, base, { size: 38, wide: from - side - 30 });
    if (more >= 1) {
      const low = line[0][1], x = (value) => from + value * (to - from), y = (value) => base + 2 - (value - low) / (max - low) * 34;
      g.save(); g.strokeStyle = look.clay; g.lineWidth = 5; g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.moveTo(x(line[0][0]), y(low));
      for (const [when, value] of line.slice(1)) g.lineTo(x(when), y(value)); g.stroke(); const [when, value] = line.at(-1); g.fillStyle = look.clay; g.beginPath(); g.arc(x(when), y(value), 9, 0, Math.PI * 2); g.fill(); g.restore();
      pictureWords(g, look, `+${more}`, far, base, { size: 38, weight: 600, colour: look.clay, right: true });
    }
    pictureWords(g, look, `${Math.round(max)}\u00a0kg`, grown ? far - 100 : far, base, { size: 38, weight: 600, right: true });
  });
};
const pictureDraw = (g, look, story, hand, shoot) => {
  const { side } = PICTURE, far = SHARE_WIDE - side, { year, title, cells, tiers, lifts, graph } = story, foot = 1790;
  g.globalAlpha = 1; g.fillStyle = look.room; g.fillRect(0, 0, SHARE_WIDE, SHARE_HIGH);
  /* from the foot up: what is left over is the figure's */
  const graphAt = foot - 110 - pictureGraphHigh(graph), liftsAt = graphAt - (lifts.length ? PICTURE_HEAD + lifts.length * PICTURE_ROW + (graph ? 44 : 0) : 0), keyAt = liftsAt - (tiers.length ? 96 : 20), top = 290;
  shoot({ top, foot: keyAt - 24, x: cells.length ? 330 : SHARE_WIDE / 2 });
  if (title) { pictureWords(g, look, `My ${year.name}`, side, 150, { size: 42, colour: look.quiet }); pictureWords(g, look, title, side, 256, { size: 112, serif: true }); } else pictureWords(g, look, `My ${year.name}`, side, 236, { size: 132, serif: true });
  const room = (keyAt - top) / Math.max(4, cells.length), start = top + (keyAt - top - room * cells.length) / 2;
  cells.forEach(([number, words, colour], at) => { const base = start + room * at + room / 2 + 14; pictureWords(g, look, String(number), 640, base, { size: 108, serif: true, wide: 360, colour: colour ? look.blue : look.ink }); pictureWords(g, look, words, 642, base + 46, { size: 34, colour: look.quiet, wide: 358 }); });
  let x = side; for (const { name, colour, count } of tiers) { g.fillStyle = colour; g.beginPath(); g.arc(x + 11, keyAt + 22, 11, 0, Math.PI * 2); g.fill(); x += 34 + pictureWords(g, look, `${count} ${name}`, x + 34, keyAt + 34, { size: 34 }) + 40; }
  if (lifts.length) pictureDrawLifts(g, look, lifts, liftsAt);
  if (graph) pictureDrawGraph(g, look, story, graphAt);
  if (hand) g.drawImage(hand, side - 8, foot - 50, 64, 64);
  pictureWords(g, look, 'Exodia', side + 70, foot, { size: 48, serif: true }); pictureWords(g, look, SHARE.host || location.host, far, foot - 2, { size: 30, colour: look.quiet, right: true, wide: 600 });
};
/* made with the figure the video is about to use, before it sets off */
const pictureMake = async (mine) => {
  const { year, view: figure } = mine, story = await pictureStory(year), look = await shareLetters(shareLook()), hand = await shareImage('/hamsa-512.png'); if (share !== mine) throw GONE;
  const canvas = document.createElement('canvas'); canvas.width = SHARE_WIDE; canvas.height = SHARE_HIGH; const g = canvas.getContext('2d', { alpha: false }); g.imageSmoothingQuality = 'high';
  pictureDraw(g, look, story, hand, ({ top, foot, x }) => {
    const high = foot - top, stand = { zoom: 0.5 * high / 1000, down: (top + foot) / 2 / SHARE_HIGH - 0.5 }, clock = performance.now();
    for (let warm = 40; warm >= 0; warm -= 1) figure.shoot(clock - warm * 33, warm ? () => {} : (drawn) => g.drawImage(drawn, x - SHARE_WIDE / 2, 0, SHARE_WIDE, SHARE_WIDE * drawn.height / drawn.width), 0.32, stand);
  });
  const blob = await new Promise((done) => { canvas.toBlob(done, 'image/png'); }); canvas.width = 0; if (!blob) throw new Error('no picture');
  return new File([blob], `Exodia Wrapped ${year.name}.png`, { type: 'image/png' });
};

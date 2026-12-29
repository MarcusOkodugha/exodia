// The Wrap's pile (Marcus, 28 Dec: "stacking 20 kg plates, and … stack pile next to the house or a car or something, or a human being, yeah, or
// yourself"): one blue 20 kg plate for each day you trained, beside your own figure, true to scale; when it grows past you the view goes back
// until a house stands there too. Drawn flat on one canvas, light for a phone. Real sizes: 450 mm across, 55 mm thick (a Rogue competition plate).
// The house has two floors of 2.4 m and is 6.1 m to the top of its roof (Marcus, 29 Dec: "that house is too tall … make it still a 2-story
// house", and "you said taller than a house, and then the plates were not taller"): HOUSE.ridge is the highest line that is drawn, and it
// stands on the same ground as you and the pile, so the words can't say anything else than the picture.
const PLATE = { wide: 0.45, thick: 0.055 }, HOUSE = { wide: 6.4, eaves: 4.55, ridge: 6.1, x: -4.1 }, PLATES_LONG = 6800;
// Your figure as it stands now, cut to its own edges, out of the next picture drawn of it.
const plateYou = (figure) => new Promise((done) => {
  const late = setTimeout(() => { figure?.film?.(null); done(null); }, 700);
  if (!figure?.film) { clearTimeout(late); done(null); return; }
  figure.film((canvas) => {
    if (!canvas?.width) return;
    const all = document.createElement('canvas'); all.width = canvas.width; all.height = canvas.height;
    const ink = all.getContext('2d', { willReadFrequently: true }); ink.drawImage(canvas, 0, 0);
    const shot = ink.getImageData(0, 0, all.width, all.height), { data, width, height } = shot, plain = [data[8], data[9], data[10]]; /* the page's own colour behind it goes, softly at its edges */
    for (let at = 0; at < data.length; at += 4) { const off = Math.max(Math.abs(data[at] - plain[0]), Math.abs(data[at + 1] - plain[1]), Math.abs(data[at + 2] - plain[2])); if (off < 30) data[at + 3] = Math.min(data[at + 3], Math.max(0, (off - 5) * 10)); }
    ink.putImageData(shot, 0, 0);
    let [left, right, top, low] = [width, 0, height, 0];
    for (let y = 0; y < height; y += 2) for (let x = 0; x < width; x += 2) if (data[(y * width + x) * 4 + 3] > 60) { left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); low = Math.max(low, y); }
    if (low <= top) return;
    clearTimeout(late); figure.film(null); done({ all, left, top, wide: right - left, high: low - top });
  });
});
const plateSmooth = (from, to, x) => { const t = Math.min(1, Math.max(0, (x - from) / (to - from))); return t * t * (3 - 2 * t); };
const plateRgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(' ');
const STAGE_COLOURS = ['--room', '--plate', '--plateSteel', '--houseWood', '--houseRoof', '--houseTrim', '--levelElite', '--onRoom', '--thingRed', '--thingOrange', '--thingOlive', '--thingSteel', '--thingWhite', '--thingOak'];
const stageColours = () => Object.fromEntries(STAGE_COLOURS.map((name) => [name.slice(2), themeColour(name)]));
// The dark stage the pile and what you lifted (50-weighs.js) stand on: one canvas over the page. draw(ink, now, ms since the last picture) is
// called for every picture until off().
const stageOn = (mine, draw) => {
  const box = document.createElement('div'); box.className = 'briefSand briefPlates'; box.innerHTML = '<canvas aria-hidden="true"></canvas>'; mine.over.prepend(box);
  const canvas = box.firstChild, ink = canvas.getContext('2d'), sharp = Math.min(2, devicePixelRatio || 1); let was = 0, stop = false;
  const size = () => { canvas.width = Math.round(box.clientWidth * sharp); canvas.height = Math.round(box.clientHeight * sharp); };
  const step = (now) => { if (stop || brief !== mine) return; requestAnimationFrame(step); ink.setTransform(sharp, 0, 0, sharp, 0, 0); ink.clearRect(0, 0, canvas.width, canvas.height); draw(ink, now, Math.min(50, now - (was || now))); was = now; };
  size(); addEventListener('resize', size); requestAnimationFrame(() => { box.classList.add('on'); canvas.classList.add('on'); }); requestAnimationFrame(step);
  return { sharp, off() { box.classList.remove('on'); removeEventListener('resize', size); setTimeout(() => { stop = true; box.remove(); }, 720); } };
};
/* the light on the floor, and the shadow under what stands on it, in points */
const stagePool = (ink, colours, x, y, wide, high) => { const pool = ink.createRadialGradient(0, 0, 0, 0, 0, 1); pool.addColorStop(0, `rgb(${plateRgb(colours.onRoom)} / 0.13)`); pool.addColorStop(1, `rgb(${plateRgb(colours.onRoom)} / 0)`); ink.save(); ink.translate(x, y); ink.scale(wide, high); ink.fillStyle = pool; ink.fillRect(-1, -1, 2, 2); ink.restore(); };
const stageShadow = (ink, x, y, wide, high = wide * 0.15) => { ink.beginPath(); ink.ellipse(x, y, wide, high, 0, 0, 7); ink.fillStyle = 'rgb(0 0 0 / 0.5)'; ink.fill(); };
const stageYou = (ink, you, x, y, tall) => { if (!you) return; const wide = tall * you.wide / you.high; ink.imageSmoothingQuality = 'high'; ink.drawImage(you.all, you.left, you.top, you.wide, you.high, x - wide / 2, y - tall, wide, tall); };
// Everything on the stage is drawn in metres, up from the ground: x0, y0 is where its middle stands, px how many points a metre is.
const inMetres = (ink, px, x0, y0, alpha, draw) => { if (alpha <= 0) return; ink.save(); ink.translate(x0, y0); ink.scale(px, -px); ink.globalAlpha = alpha; draw((metres, least = 0.6) => Math.max(metres, least / px)); ink.restore(); };
/* one shape in its colour, with the light from above: paler at the top, dark towards the ground, a thin bright edge */
const litShape = (ink, path, colour, [low, top], pen, { light = 0.2, dark = 0.5, edge = 0.28 } = {}) => {
  ink.fillStyle = colour; ink.fill(path); const down = ink.createLinearGradient(0, top, 0, low); down.addColorStop(0, `rgb(255 255 255 / ${light})`); down.addColorStop(0.42, 'rgb(255 255 255 / 0)'); down.addColorStop(0.55, 'rgb(0 0 0 / 0)'); down.addColorStop(1, `rgb(0 0 0 / ${dark})`); ink.fillStyle = down; ink.fill(path);
  if (edge) { ink.save(); ink.clip(path); const rim = ink.createLinearGradient(0, top, 0, low); rim.addColorStop(0, `rgb(255 255 255 / ${edge})`); rim.addColorStop(0.5, 'rgb(255 255 255 / 0.04)'); rim.addColorStop(1, 'rgb(0 0 0 / 0.4)'); ink.strokeStyle = rim; ink.lineWidth = pen(0.05, 1.4); ink.stroke(path); ink.restore(); }
};
/* a lit window: x, y its lower left corner. on: 0 to 1, how far its light is on */
const litPane = (ink, colours, x, y, w, h, on = 1, glow = 0) => {
  const warm = plateRgb(colours.levelElite); ink.fillStyle = colours.houseRoof; ink.fillRect(x, y, w, h);
  if (glow && on) { const far = glow * 1.6, halo = ink.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, far); halo.addColorStop(0, `rgb(${warm} / ${0.26 * on})`); halo.addColorStop(1, `rgb(${warm} / 0)`); ink.fillStyle = halo; ink.fillRect(x + w / 2 - far, y + h / 2 - far, far * 2, far * 2); }
  const light = ink.createLinearGradient(0, y + h, 0, y); light.addColorStop(0, `rgb(${warm} / ${0.12 + 0.6 * on})`); light.addColorStop(1, `rgb(${warm} / ${0.16 + 0.84 * on})`); ink.fillStyle = light; ink.fillRect(x, y, w, h);
};
// A red wooden house with white corners, as they stand all over Sweden, its gable towards you.
const houseDraw = (ink, colours, pen, on = 1) => {
  const { wide, eaves, ridge } = HOUSE, half = wide / 2, thick = 0.3, top = ridge - thick, foot = 0.3, wall = new Path2D(), trim = colours.houseTrim;
  wall.moveTo(-half, foot); wall.lineTo(-half, eaves); wall.lineTo(0, top); wall.lineTo(half, eaves); wall.lineTo(half, foot); wall.closePath();
  const stone = new Path2D(); stone.rect(-half - 0.04, 0, wide + 0.08, foot); litShape(ink, stone, colours.thingSteel, [0, foot], pen, { edge: 0 });
  litShape(ink, wall, colours.houseWood, [foot, top], pen, { light: 0.06, dark: 0.34, edge: 0 });
  ink.save(); ink.clip(wall); ink.beginPath(); for (let m = -half; m < half; m += 0.2) { ink.moveTo(m, 0); ink.lineTo(m, top); } ink.strokeStyle = 'rgb(0 0 0 / 0.26)'; ink.lineWidth = pen(0.022, 0.4); ink.stroke();
  ink.beginPath(); for (let m = -half + 0.035; m < half; m += 0.2) { ink.moveTo(m, 0); ink.lineTo(m, top); } ink.strokeStyle = 'rgb(255 255 255 / 0.05)'; ink.stroke();
  const under = ink.createLinearGradient(0, top, 0, eaves - 0.7); under.addColorStop(0, 'rgb(0 0 0 / 0.5)'); under.addColorStop(1, 'rgb(0 0 0 / 0)'); ink.fillStyle = under; ink.fillRect(-half, 0, wide, top); ink.restore();
  ink.fillStyle = trim; ink.fillRect(-half, foot, 0.16, eaves - foot); ink.fillRect(half - 0.16, foot, 0.16, eaves - foot); ink.fillRect(-half, foot, wide, 0.07); ink.fillRect(-half, 2.72, wide, 0.09); /* the line between the two floors */
  const pane = (m, low, w, h) => { litPane(ink, colours, m - w / 2, low, w, h, on, 1); ink.fillStyle = trim; const t = 0.11; ink.fillRect(m - w / 2 - t, low + h, w + 2 * t, t); ink.fillRect(m - w / 2 - t * 1.4, low - t, w + 2.8 * t, t); ink.fillRect(m - w / 2 - t, low, t, h); ink.fillRect(m + w / 2, low, t, h); ink.fillRect(m - 0.025, low, 0.05, h); ink.fillRect(m - w / 2, low + h * 0.62, w, 0.045); };
  for (const m of [-2.05, 2.05]) pane(m, 1.0, 1.15, 1.3); for (const m of [-1.75, 0, 1.75]) pane(m, 3.2, 0.92, 1.15);
  /* the door, its little roof, its steps */
  ink.fillStyle = trim; ink.fillRect(-0.62, foot, 1.24, 2.2); ink.fillStyle = colours.houseRoof; ink.fillRect(-0.5, foot, 1, 2.08); litPane(ink, colours, -0.27, foot + 1.12, 0.54, 0.7, on, 0.7); ink.fillStyle = colours.plateSteel; ink.fillRect(0.34, foot + 0.95, 0.06, 0.16);
  for (const [w, low] of [[1.9, 0], [1.6, 0.15]]) { const step = new Path2D(); step.rect(-w / 2, low, w, 0.15); litShape(ink, step, colours.plateSteel, [low, low + 0.15], pen, { dark: 0.62, edge: 0 }); }
  /* the roof lies over the walls; nothing of it is higher than the ridge */
  const out = half + 0.42, rise = (ridge - thick - eaves) / half, low = ridge - rise * out, roof = new Path2D(); roof.moveTo(-out, low - thick); roof.lineTo(-out, low); roof.lineTo(0, ridge); roof.lineTo(out, low); roof.lineTo(out, low - thick); roof.lineTo(0, ridge - thick); roof.closePath();
  litShape(ink, roof, trim, [low - thick, ridge], pen, { light: 0.1, dark: 0.3, edge: 0 }); const tiles = new Path2D(); tiles.moveTo(-out - 0.05, low - 0.13); tiles.lineTo(-out - 0.05, low); tiles.lineTo(0, ridge); tiles.lineTo(out + 0.05, low); tiles.lineTo(out + 0.05, low - 0.13); tiles.lineTo(0, ridge - 0.13); tiles.closePath(); ink.fillStyle = colours.thingSteel; ink.fill(tiles);
};
// One plate, seen a little from above, made once in a few sizes and then only laid down: rubber with rounded edges, a raised ring with its
// weight on it, a steel middle. face: the one on top, or in the air; the others show their edge.
const PLATE_FLAT = 0.17;
const plateMade = (colours) => {
  const kept = new Map(), white = plateRgb(colours.onRoom);
  const make = (wide, face) => {
    const canvas = document.createElement('canvas'), r = wide / 2, h = wide * PLATE.thick / PLATE.wide, flat = r * PLATE_FLAT; canvas.width = wide; canvas.height = Math.ceil(h + flat * 2); const ink = canvas.getContext('2d'), low = canvas.height - flat, slim = r * 0.965, soft = h * 0.2;
    /* the edge from the lower rounding to the upper one: [how high, how wide there] */
    const band = (y0, r0, y1, r1) => { const path = new Path2D(); path.moveTo(r - r1, low - y1); path.lineTo(r - r0, low - y0); path.ellipse(r, low - y0, r0, flat * r0 / r, 0, Math.PI, 0, true); path.lineTo(r + r1, low - y1); path.ellipse(r, low - y1, r1, flat * r1 / r, 0, 0, Math.PI, false); path.closePath(); return path; };
    const round = ink.createLinearGradient(0, 0, wide, 0); for (const [at, shade] of [[0, '0 0 0 / 0.72'], [0.1, '0 0 0 / 0.34'], [0.27, '255 255 255 / 0.3'], [0.36, '255 255 255 / 0.1'], [0.55, '0 0 0 / 0.08'], [0.86, '0 0 0 / 0.58'], [1, '0 0 0 / 0.72']]) round.addColorStop(at, `rgb(${shade})`);
    for (const [path, shade] of [[band(0, slim, soft, r), 'rgb(0 0 0 / 0.55)'], [band(soft, r, h - soft, r), ''], [band(h - soft, r, h, slim), 'rgb(255 255 255 / 0.2)']]) { ink.fillStyle = colours.plate; ink.fill(path); if (shade) { ink.fillStyle = shade; ink.fill(path); } ink.fillStyle = round; ink.fill(path); }
    if (!face) return canvas;
    ink.translate(r, low - h); ink.scale(1, PLATE_FLAT); /* from here a plain round plate, laid down */
    const disc = (part, style) => { ink.beginPath(); ink.arc(0, 0, slim * part, 0, 7); ink.fillStyle = style; ink.fill(); }, sheen = ink.createLinearGradient(-r, -r, r * 0.8, r); sheen.addColorStop(0, 'rgb(255 255 255 / 0.12)'); sheen.addColorStop(0.36, 'rgb(255 255 255 / 0.34)'); sheen.addColorStop(0.6, 'rgb(255 255 255 / 0.04)'); sheen.addColorStop(1, 'rgb(0 0 0 / 0.3)');
    disc(1, colours.plate); disc(1, sheen); disc(0.9, 'rgb(0 0 0 / 0.42)'); disc(0.875, colours.plate); disc(0.875, 'rgb(0 0 0 / 0.2)'); disc(0.875, sheen); disc(0.5, 'rgb(0 0 0 / 0.4)'); disc(0.47, colours.plate); disc(0.47, sheen);
    if (wide > 60) { ink.fillStyle = `rgb(${white} / 0.92)`; ink.font = `700 ${slim * 0.27}px ${getComputedStyle(document.body).fontFamily}`; ink.textAlign = 'center'; ink.textBaseline = 'middle'; for (const [words, turn] of [['20 KG', 0], ['20 KG', Math.PI]]) { ink.save(); ink.rotate(turn); [...words].forEach((letter, at) => { ink.save(); ink.rotate((2 - at) * 0.27); ink.fillText(letter, 0, slim * 0.69); ink.restore(); }); ink.restore(); } }
    const steel = ink.createConicGradient ? ink.createConicGradient(0.6, 0, 0) : null; if (steel) for (let at = 0; at <= 8; at += 1) steel.addColorStop(at / 8, at % 2 ? `rgb(${white})` : colours.plateSteel);
    disc(0.335, 'rgb(0 0 0 / 0.5)'); disc(0.31, colours.plateSteel); if (steel) { ink.globalAlpha = 0.55; disc(0.31, steel); ink.globalAlpha = 1; } disc(0.15, 'rgb(0 0 0 / 0.35)'); disc(0.12, colours.room);
    return canvas;
  };
  return (ink, cx, y, wide, face, sharp, lean = 0) => { /* y: its lower edge at the front of its middle */
    const need = wide * sharp, size = [48, 72, 108, 162, 243, 364, 546].find((one) => one >= need) || 820, key = size * 2 + (face ? 1 : 0); if (!kept.has(key)) kept.set(key, make(size, face));
    const one = kept.get(key), scale = wide / size, high = one.height * scale, flat = wide / 2 * PLATE_FLAT; ink.imageSmoothingQuality = 'high';
    if (lean) { ink.save(); ink.translate(cx, y); ink.rotate(lean); ink.drawImage(one, -wide / 2, flat - high, wide, high); ink.restore(); } else ink.drawImage(one, cx - wide / 2, y + flat - high, wide, high);
  };
};
// mine: the brief that plays it. room: what of the screen it has, in points. Each plate that lands calls landed(how many).
const platesOn = (mine, { many, tall, you, room, landed }) => {
  const colours = stageColours(), plate = plateMade(colours), wideWay = 8.9, top = many * PLATE.thick, house = top > tall * 1.9, space = room(), first = Math.max(tall * 1.45, 1.78 * space.high / space.wide), last = Math.max(first, top * 1.1 + 0.3, house ? Math.max(HOUSE.ridge * 1.1, wideWay * space.high / space.wide) : 0); /* the whole house, you and the pile, on a narrow phone too */
  let whole = null; const done = new Promise((end) => { whole = end; });
  /* the first ones land one by one, then faster and faster */
  const lands = Array.from({ length: many }, (_, at) => PLATES_LONG * (at / Math.max(1, many - 1)) ** 0.58), fall = 340;
  /* never two exactly over each other, as when a hand laid them; a millimetre or three */
  const aside = (at) => (at ? (((at * 7919) % 97) / 97 - 0.5) * 0.012 : 0);
  let down = 0, from = 0, view = first, bump = 0;
  const stage = stageOn(mine, (ink, now, gone) => {
    from ||= now + 500; const t = now - from;
    let there = down; while (there < many && lands[there] + fall <= t) there += 1;
    if (there !== down) { down = there; bump = 1; landed(down); if (down === many) setTimeout(whole, 900); }
    bump *= Math.exp(-gone / 70);
    const pile = down * PLATE.thick, want = Math.min(last, Math.max(first, pile * 1.13 + tall * 0.42)), goal = down === many ? last : want; view += (goal - view) * (1 - Math.exp(-gone / 420));
    const { left, wide: w, top: upper, high: h } = room(), px = h * 0.97 / view, y0 = upper + h, back = house ? plateSmooth(tall * 1.7, last * 0.86, view) : 0, x0 = Math.min(left + w - 0.84 * px, left + w / 2 + (0.07 + 3.45 * back) * px);
    stagePool(ink, colours, x0 + HOUSE.x * 0.7 * back * px, y0, (1.5 + 3.4 * back) * px, 0.26 * (1 + back) * px);
    if (back > 0) { ink.globalAlpha = back; stageShadow(ink, x0 + HOUSE.x * px, y0, HOUSE.wide * 0.56 * px, 0.12 * px); ink.globalAlpha = 1; } inMetres(ink, px, x0 + HOUSE.x * px, y0, back, (pen) => houseDraw(ink, colours, pen, plateSmooth(0.5, 1, back)));
    stageShadow(ink, x0 - 0.4 * px, y0, 0.36 * px); stageShadow(ink, x0 + 0.5 * px, y0, 0.31 * px, 0.06 * px);
    stageYou(ink, you, x0 - 0.4 * px, y0, tall * px);
    const cx = x0 + 0.5 * px, wide = PLATE.wide * px;
    for (let at = 0; at < down; at += 1) plate(ink, cx + aside(at) * px, y0 - (at * PLATE.thick - (at > down - 4 ? bump * 0.006 : 0)) * px, wide, at === down - 1, stage.sharp);
    for (let at = down; at < many && lands[at] <= t; at += 1) { const k = (t - lands[at]) / fall, up = (1 - k * k) * view * 0.34; ink.globalAlpha = Math.min(1, k * 4); plate(ink, cx + aside(at) * px, y0 - (at * PLATE.thick + up) * px, wide, true, stage.sharp, (1 - k) * (at % 2 ? 0.12 : -0.1)); ink.globalAlpha = 1; }
  });
  return { done, long: PLATES_LONG + fall + 500, top, house, off: stage.off };
};

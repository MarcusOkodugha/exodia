// The Wrap's pile (Marcus, 28 Dec: "stacking 20 kg plates, and … stack pile next to the house or a car or something, or a human being, yeah, or
// yourself"): one blue 20 kg plate for each day you trained, beside your own figure, true to scale; when it grows past you the view goes back
// until a house stands there too. Drawn flat on one canvas, light for a phone. Real sizes: 450 mm across, 55 mm thick (a Rogue competition plate).
const PLATE = { wide: 0.45, thick: 0.055 }, HOUSE = { wide: 5.4, eaves: 3.7, ridge: 7.2, x: -2.95 }, PLATES_LONG = 6800;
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
// mine: the brief that plays it. room: what of the screen it has, in points. Each plate that lands calls landed(how many).
const platesOn = (mine, { many, tall, you, room, landed }) => {
  const box = document.createElement('div'); box.className = 'briefSand briefPlates'; box.innerHTML = '<canvas aria-hidden="true"></canvas>'; mine.over.prepend(box);
  const canvas = box.firstChild, ink = canvas.getContext('2d'), sharp = Math.min(2, devicePixelRatio || 1);
  const colours = Object.fromEntries(['--room', '--plate', '--plateSteel', '--houseWood', '--houseRoof', '--houseTrim', '--levelElite', '--onRoom'].map((name) => [name.slice(2), themeColour(name)]));
  const top = many * PLATE.thick, house = top > tall * 1.9, space = room(), first = Math.max(tall * 1.45, 1.78 * space.high / space.wide), last = Math.max(first, top * 1.13 + 0.3, house ? Math.max(HOUSE.ridge * 1.1, 7.2 * space.high / space.wide) : 0); /* the whole house, you and the pile, on a narrow phone too */
  let whole = null; const done = new Promise((end) => { whole = end; });
  /* the first ones land one by one, then faster and faster */
  const lands = Array.from({ length: many }, (_, at) => PLATES_LONG * (at / Math.max(1, many - 1)) ** 0.58), fall = 340;
  let wide = 0, high = 0, down = 0, from = 0, view = first, was = 0, stop = false, bump = 0;
  const size = () => { wide = box.clientWidth; high = box.clientHeight; canvas.width = Math.round(wide * sharp); canvas.height = Math.round(high * sharp); };
  const shade = (x, w, dark, light) => { const one = ink.createLinearGradient(x, 0, x + w, 0); one.addColorStop(0, `rgb(0 0 0 / ${dark})`); one.addColorStop(0.28, `rgb(255 255 255 / ${light})`); one.addColorStop(0.5, 'rgb(0 0 0 / 0)'); one.addColorStop(1, `rgb(0 0 0 / ${dark * 1.15})`); return one; };
  const drawHouse = (px, x0, y0, alpha) => {
    if (alpha <= 0) return;
    const X = (m) => x0 + (HOUSE.x + m) * px, Y = (m) => y0 - m * px, half = HOUSE.wide / 2; ink.save(); ink.globalAlpha = alpha;
    ink.fillStyle = colours.houseWood; ink.beginPath(); ink.moveTo(X(-half), Y(0)); ink.lineTo(X(-half), Y(HOUSE.eaves)); ink.lineTo(X(0), Y(HOUSE.ridge)); ink.lineTo(X(half), Y(HOUSE.eaves)); ink.lineTo(X(half), Y(0)); ink.closePath(); ink.fill();
    ink.save(); ink.clip(); /* boards, and the light falling off towards the roof */
    ink.strokeStyle = 'rgb(0 0 0 / 0.22)'; ink.lineWidth = Math.max(0.5, 0.012 * px); ink.beginPath(); for (let m = -half; m < half; m += 0.18) { ink.moveTo(X(m), Y(0)); ink.lineTo(X(m), Y(HOUSE.ridge)); } ink.stroke();
    const dim = ink.createLinearGradient(0, Y(HOUSE.ridge), 0, Y(0)); dim.addColorStop(0, 'rgb(0 0 0 / 0.55)'); dim.addColorStop(0.75, 'rgb(0 0 0 / 0.12)'); dim.addColorStop(1, 'rgb(0 0 0 / 0.4)'); ink.fillStyle = dim; ink.fillRect(X(-half), Y(HOUSE.ridge), HOUSE.wide * px, HOUSE.ridge * px);
    ink.restore();
    ink.fillStyle = colours.houseTrim; for (const m of [-half, half - 0.13]) ink.fillRect(X(m), Y(HOUSE.eaves), 0.13 * px, HOUSE.eaves * px); ink.fillRect(X(-half), Y(0.28), HOUSE.wide * px, 0.28 * px * 0.35);
    /* the roof's edge, a hand outside the wall */
    const out = 0.32, rise = (HOUSE.ridge - HOUSE.eaves) / half; ink.lineJoin = 'miter'; ink.lineCap = 'butt';
    for (const [line, colour, up] of [[0.24, colours.houseRoof, 0.14], [0.1, colours.houseTrim, 0]]) { ink.strokeStyle = colour; ink.lineWidth = line * px; ink.beginPath(); ink.moveTo(X(-half - out), Y(HOUSE.eaves - out * rise + up)); ink.lineTo(X(0), Y(HOUSE.ridge + up)); ink.lineTo(X(half + out), Y(HOUSE.eaves - out * rise + up)); ink.stroke(); }
    const pane = (m, low, w, h) => {
      const x = X(m - w / 2), y = Y(low + h), glow = ink.createRadialGradient(X(m), Y(low + h / 2), 0, X(m), Y(low + h / 2), 1.7 * px); glow.addColorStop(0, `rgb(${plateRgb(colours.levelElite)} / 0.3)`); glow.addColorStop(1, `rgb(${plateRgb(colours.levelElite)} / 0)`); ink.fillStyle = glow; ink.fillRect(X(m) - 1.7 * px, Y(low + h / 2) - 1.7 * px, 3.4 * px, 3.4 * px);
      const warm = ink.createLinearGradient(0, y, 0, y + h * px); warm.addColorStop(0, `rgb(${plateRgb(colours.levelElite)} / 0.78)`); warm.addColorStop(1, `rgb(${plateRgb(colours.levelElite)})`); ink.fillStyle = colours.houseRoof; ink.fillRect(x, y, w * px, h * px); ink.fillStyle = warm; ink.fillRect(x, y, w * px, h * px);
      ink.strokeStyle = colours.houseTrim; ink.lineWidth = 0.1 * px; ink.strokeRect(x, y, w * px, h * px); ink.lineWidth = 0.045 * px; ink.beginPath(); ink.moveTo(X(m), y); ink.lineTo(X(m), y + h * px); ink.moveTo(x, y + h * px * 0.36); ink.lineTo(x + w * px, y + h * px * 0.36); ink.stroke();
    };
    pane(-1.45, 1.05, 1.15, 1.3); pane(0, 4.25, 1.0, 1.2); pane(1.45, 1.05, 1.15, 1.3);
    ink.fillStyle = colours.houseRoof; ink.fillRect(X(-0.5), Y(2.15), 1.0 * px, 2.15 * px); ink.strokeStyle = colours.houseTrim; ink.lineWidth = 0.1 * px; ink.strokeRect(X(-0.5), Y(2.15), 1.0 * px, 2.15 * px); ink.fillStyle = `rgb(${plateRgb(colours.levelElite)} / 0.85)`; ink.fillRect(X(-0.24), Y(1.85), 0.48 * px, 0.55 * px);
    ink.restore();
  };
  const plate = (cx, y, px, face) => { /* y: its lower edge; the eye is a little above it */
    const w = PLATE.wide * px, h = PLATE.thick * px, r = w / 2, flat = r * 0.13, x = cx - r;
    const side = () => { ink.beginPath(); ink.moveTo(x, y - h); ink.lineTo(x, y); ink.ellipse(cx, y, r, flat, 0, Math.PI, 0, true); ink.lineTo(x + w, y - h); ink.ellipse(cx, y - h, r, flat, 0, 0, Math.PI, false); ink.closePath(); };
    side(); ink.fillStyle = colours.plate; ink.fill(); ink.fillStyle = shade(x, w, 0.62, 0.2); ink.fill();
    if (h > 1.6) { ink.lineWidth = Math.max(0.6, h * 0.13); ink.strokeStyle = 'rgb(0 0 0 / 0.5)'; ink.beginPath(); ink.ellipse(cx, y - ink.lineWidth / 2, r, flat, 0, Math.PI, 0, true); ink.stroke(); ink.strokeStyle = 'rgb(255 255 255 / 0.16)'; ink.lineWidth = Math.max(0.5, h * 0.07); ink.beginPath(); ink.ellipse(cx, y - h + ink.lineWidth, r * 0.97, flat, 0, Math.PI * 0.86, Math.PI * 0.14, true); ink.stroke(); }
    if (!face) return;
    const disc = (part, style, up = 0) => { ink.beginPath(); ink.ellipse(cx, y - h - up, r * part, flat * part, 0, 0, 7); ink.fillStyle = style; ink.fill(); };
    disc(1, colours.plate); const sheen = ink.createLinearGradient(x, 0, x + w, 0); sheen.addColorStop(0, 'rgb(255 255 255 / 0.05)'); sheen.addColorStop(0.35, 'rgb(255 255 255 / 0.3)'); sheen.addColorStop(1, 'rgb(0 0 0 / 0.2)'); disc(1, sheen); disc(0.84, 'rgb(0 0 0 / 0.16)'); disc(0.8, colours.plate); disc(0.8, sheen); disc(0.36, colours.plateSteel, 0.12 * h); disc(0.12, 'rgb(0 0 0 / 0.75)', 0.12 * h);
  };
  const draw = (now) => {
    if (stop || brief !== mine) return;
    requestAnimationFrame(draw);
    from ||= now + 500; const t = now - from, gone = Math.min(50, now - (was || now)); was = now;
    let there = down; while (there < many && lands[there] + fall <= t) there += 1;
    if (there !== down) { down = there; bump = 1; landed(down); if (down === many) setTimeout(whole, 900); }
    bump *= Math.exp(-gone / 70);
    const pile = down * PLATE.thick, want = Math.min(last, Math.max(first, pile * 1.13 + tall * 0.42)), goal = down === many ? last : want; view += (goal - view) * (1 - Math.exp(-gone / 420));
    const { left, wide: w, top: upper, high: h } = room(), px = h * 0.97 / view, y0 = upper + h, back = house ? plateSmooth(tall * 1.7, last * 0.86, view) : 0, x0 = Math.min(left + w - 0.84 * px, left + w / 2 + (0.07 + 2.5 * back) * px);
    ink.setTransform(sharp, 0, 0, sharp, 0, 0); ink.clearRect(0, 0, wide, high);
    const pool = ink.createRadialGradient(0, 0, 0, 0, 0, 1); pool.addColorStop(0, `rgb(${plateRgb(colours.onRoom)} / 0.13)`); pool.addColorStop(1, `rgb(${plateRgb(colours.onRoom)} / 0)`); ink.save(); ink.translate(x0 + HOUSE.x * 0.7 * back * px, y0); ink.scale((1.5 + 3.4 * back) * px, 0.26 * (1 + back) * px); ink.fillStyle = pool; ink.fillRect(-1, -1, 2, 2); ink.restore();
    drawHouse(px, x0, y0 - 0.1 * px * back, back);
    const shadow = (x, r) => { ink.beginPath(); ink.ellipse(x, y0, r * px, r * 0.15 * px, 0, 0, 7); ink.fillStyle = 'rgb(0 0 0 / 0.5)'; ink.fill(); };
    shadow(x0 - 0.4 * px, 0.36); shadow(x0 + 0.5 * px, 0.29);
    if (you) { const tallPx = tall * px, widePx = tallPx * you.wide / you.high; ink.imageSmoothingQuality = 'high'; ink.drawImage(you.all, you.left, you.top, you.wide, you.high, x0 - 0.4 * px - widePx / 2, y0 - tallPx, widePx, tallPx); }
    const cx = x0 + 0.5 * px, low = y0; for (let at = 0; at < down; at += 1) plate(cx, low - (at * PLATE.thick - (at > down - 4 ? bump * 0.006 : 0)) * px, px, at === down - 1);
    for (let at = down; at < many && lands[at] <= t; at += 1) { const k = (t - lands[at]) / fall, up = (1 - k * k) * view * 0.34; ink.globalAlpha = Math.min(1, k * 4); plate(cx, low - (at * PLATE.thick + up) * px, px, true); ink.globalAlpha = 1; }
  };
  size(); addEventListener('resize', size); requestAnimationFrame(() => { box.classList.add('on'); canvas.classList.add('on'); }); requestAnimationFrame(draw);
  return { done, long: PLATES_LONG + fall + 500, top, house, off() { box.classList.remove('on'); removeEventListener('resize', size); setTimeout(() => { stop = true; box.remove(); }, 720); } };
};
const plateRgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(' ');

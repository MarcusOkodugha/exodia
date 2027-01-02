// The one who built Exodia, in the Wrap (Marcus, 28 Dec: "we hit 1,000 Exodia versions on December whatever … cool for New Year's Eve without
// feeling like promotion. So really feel like it's personal somehow"): one point of light for every version, and together they are Exodia's own
// hand. Only on Marcus's user. The number is the version you run, the days are the ones in the repo's history; nothing here is made up.
const BUILT_ON = [['2026-11-01', 1], ['2026-11-05', 279], ['2026-11-06', 300], ['2026-11-15', 489], ['2026-11-29', 622], ['2026-12-03', 698], ['2026-12-14', 730], ['2026-12-21', 736], ['2026-12-22', 779], ['2026-12-25', 804], ['2026-12-26', 876], ['2026-12-27', 916], ['2026-12-28', 1000], ['2026-12-31', 1149]];
const BUILT_WAS = [[1, '2026-11-01', 'the first one'], [279, '2026-11-05', 'your levels'], [440, '2026-11-13', 'your body in 3D'], [489, '2026-11-15', 'Aura'], [737, '2026-12-22', 'the brain'], [758, '2026-12-22', 'the Earth'], [844, '2026-12-26', 'the timeline'], [1000, '2026-12-28', 'number 1\u00a0000']], BUILT_LONG = 2200;
const builtDay = (version) => { const at = BUILT_ON.findIndex(([, last]) => last >= version); return at < 0 ? null : BUILT_ON[at][0]; };
const builtOn = async (mine, { many, room, landed }) => {
  const box = document.createElement('div'); box.className = 'briefSand'; box.innerHTML = '<canvas aria-hidden="true"></canvas>'; mine.over.querySelector('.briefSand').after(box);
  const canvas = box.firstChild, ink = canvas.getContext('2d'), sharp = Math.min(2, devicePixelRatio || 1), hand = new Image(); hand.src = '/hamsa-512.png';
  requestAnimationFrame(() => { box.classList.add('on'); canvas.classList.add('on'); });
  let stop = false, whole = null; const done = new Promise((end) => { whole = end; });
  const off = () => { box.classList.remove('on'); setTimeout(() => { stop = true; removeEventListener('resize', size); box.remove(); }, 720); };
  const size = () => { canvas.width = Math.round(box.clientWidth * sharp); canvas.height = Math.round(box.clientHeight * sharp); };
  await hand.decode().catch(() => {}); size(); addEventListener('resize', size);
  /* as many places in the hand as there are versions: rows a step apart, the step found by trying */
  const small = document.createElement('canvas'); small.width = small.height = 256; const see = small.getContext('2d', { willReadFrequently: true }); see.drawImage(hand, 0, 0, 256, 256); const { data } = see.getImageData(0, 0, 256, 256);
  const places = (step) => { const out = []; for (let row = 0, y = step / 2; y < 256; y += step * 0.866, row += 1) for (let x = step / 2 + (row % 2) * step / 2; x < 256; x += step) { const at = (Math.floor(y) * 256 + Math.floor(x)) * 4; if (data[at + 3] > 128) out.push([x / 256 - 0.5, y / 256 - 0.5, data[at + 1] > 130 ? 1 : 0]); } return out; };
  let step = 20; while (step > 1.5 && places(step).length < many) step *= 0.985;
  const spots = places(step); for (let at = spots.length - 1; at > 0; at -= 1) { const to = Math.floor(Math.random() * (at + 1)); [spots[at], spots[to]] = [spots[to], spots[at]]; }
  const dots = spots.slice(0, many).map(([x, y, light], at) => { const way = Math.random() * 7, far = 0.75 + Math.random() * 0.6; return { x, y, light, from: [Math.cos(way) * far, Math.sin(way) * far], at: BUILT_LONG * (at / Math.max(1, many - 1)) ** 0.6, turn: Math.random() * 7 }; });
  const [clay, peach, blue, pale] = ['--clay', '--levelElite', '--exodiaBlue', '--onRoom'].map((name) => plateRgb(themeColour(name)).split(' ').map(Number)), fly = 900;
  let from = 0, count = 0, hit = 0;
  const draw = (now) => {
    if (stop || brief !== mine) return;
    requestAnimationFrame(draw);
    from ||= now + 500; const t = now - from, { left, wide, top, high } = room(), side = Math.min(wide * 0.86, high * 0.92), cx = left + wide / 2, cy = top + high / 2, r = Math.max(1.1, side / 256 * step * 0.36);
    let there = count; while (there < many && dots[there].at + fly <= t) there += 1;
    if (there !== count) { count = there; landed(count); if (count === many) { hit = now; setTimeout(whole, 700); } }
    const blow = hit ? Math.min(1, (now - hit) / 900) : 0;
    ink.setTransform(sharp, 0, 0, sharp, 0, 0); ink.clearRect(0, 0, box.clientWidth, box.clientHeight);
    if (blow > 0 && blow < 1) { ink.strokeStyle = `rgb(${blue.join(' ')} / ${(1 - blow) * 0.7})`; ink.lineWidth = 2 + 6 * (1 - blow); ink.beginPath(); ink.arc(cx, cy + side * 0.19, side * (0.1 + blow * 0.9), 0, 7); ink.stroke(); }
    for (const dot of dots) {
      if (dot.at > t) break;
      const k = Math.min(1, (t - dot.at) / fly), e = 1 - (1 - k) ** 3, x = dot.from[0] + (dot.x - dot.from[0]) * e, y = dot.from[1] + (dot.y - dot.from[1]) * e, reach = Math.hypot(dot.x, dot.y - 0.19) / 0.8, on = blow ? Math.min(1, Math.max(0, blow * 1.9 - reach)) : 0;
      const base = dot.light ? peach : clay, goal = dot.light ? pale : blue, glow = Math.max(0, 1 - (t - dot.at - fly * 0.8) / 500) * (k > 0.8 ? 1 : 0) + (blow && blow < 1 ? Math.max(0, 1 - Math.abs(blow * 1.9 - reach) * 5) : 0), part = (at) => Math.round(Math.min(255, base[at] + (goal[at] - base[at]) * on + 70 * glow));
      ink.fillStyle = `rgb(${part(0)} ${part(1)} ${part(2)} / ${Math.min(1, k * 2.5) * (0.86 + 0.14 * Math.sin(now / 700 + dot.turn))})`; ink.beginPath(); ink.arc(cx + x * side, cy + y * side, r * (1 + 0.5 * glow), 0, 7); ink.fill();
    }
  };
  requestAnimationFrame(draw);
  return { done, long: BUILT_LONG + fly + 1200, off };
};
/* it stays dark until the next page has closed its own dark over it: the map from before stood there again for a moment */
const builtDark = async (mine, dark) => { const from = performance.now(), past = () => performance.now() - from; while (brief === mine && !veilBusy && past() < 1500) await new Promise((next) => setTimeout(next, 50)); if (veilBusy) await new Promise((next) => setTimeout(next, 420)); dark.classList.remove('on'); setTimeout(() => dark.remove(), 720); };
const wrapBuilt = async (mine) => {
  /* in January the year is over: what came after its last day is not of that year (Marcus, 2 Jan) */
  const run = Number(view.appVersion || installedVersion()) || 0, many = todayIso() > mine.year.to ? Math.min(run, BUILT_ON.findLast(([iso]) => iso <= mine.year.to)?.[1] || run) : run, { said, over } = mine, desk = desktopQuery.matches, bar = said.getBoundingClientRect(), days = daysBetween(BUILT_ON[0][0], builtDay(many) || String(view.appBuilt || BUILT_ON.at(-1)[0]).slice(0, 10)) + 1, number = (n) => n.toLocaleString('sv-SE').replace(/\s/g, '\u00a0');
  if (many < 300) return;
  briefList(mine, false); const dark = document.createElement('div'); dark.className = 'briefSand'; over.prepend(dark); requestAnimationFrame(() => dark.classList.add('on'));
  let shown = null; mine.put = '';
  try {
    briefSay(mine, `In ${mine.year.name} you also built something`, TIME_ICON, 'Exodia', ''); let count = 1; /* the first points come in under these words */
    said.setAttribute('aria-live', 'off');
    shown = await builtOn(mine, { many, room: () => (desk ? { left: 0, wide: innerWidth * 0.58, top: innerHeight * 0.04, high: innerHeight * 0.88 } : { left: 0, wide: innerWidth, top: 40, high: bar.top - 60 }), landed: (now) => {
      count = now;
      const line = said.querySelector('.briefLine'), what = said.querySelector('.briefWhat span:last-child'); if (!line || !/version/.test(line.textContent)) return;
      line.classList.add('num'); line.textContent = `${number(now)} ${now === 1 ? 'version' : 'versions'}`; const [, day, words] = BUILT_WAS.findLast(([first]) => first <= now) || BUILT_WAS[0]; what.textContent = `${dayMonth(day)}, ${words}`;
    } });
    if (brief !== mine) throw GONE;
    await briefWait(mine, 500); briefSay(mine, `${number(count)} ${count === 1 ? 'version' : 'versions'}`, TIME_ICON, `${dayMonth(BUILT_WAS[0][1])}, ${BUILT_WAS[0][2]}`);
    await Promise.race([shown.done, briefWait(mine, shown.long + 9000)]); if (brief !== mine) throw GONE; buzz(12); await briefWait(mine, 300);
    briefSay(mine, `${number(many)} versions of Exodia in ${days} days`, TIME_ICON, `From ${dayMonth(BUILT_ON[0][0])}`); await songBeat(mine, 1900); /* shorter (Marcus, 29 Dec: "Exodia versions, show it quicker. Just get to the point") */
  } finally { mine.put = undefined; said.setAttribute('aria-live', 'polite'); shown?.off(); builtDark(mine, dark); }
};

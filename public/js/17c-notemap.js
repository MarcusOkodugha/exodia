'use strict';
// The map of your notes: a dot per note in its place's colour, tied to the people and places it mentions.

const noteMap = (() => {
  const box = document.createElement('div');
  box.className = 'noteMap';
  box.innerHTML = `<canvas role="img" aria-label="Map of your notes. Tap a dot to open the note."></canvas><p class="mapDate num" aria-hidden="true"></p><div class="mapCard"></div><div class="mapTools"><button class="mapBtn" data-map="play" aria-label="Watch it grow">${PLAY}</button><button class="mapBtn" data-map="full" aria-label="Open the map">${ICONS.expand}</button></div>`;
  const canvas = box.querySelector('canvas'), pen = canvas.getContext('2d'), date = box.querySelector('.mapDate'), card = box.querySelector('.mapCard');
  let W = 0, H = 0, ratio = 1, nodes = [], links = [], byId = new Map(), full = false, frame = 0, dirty = true;
  const cam = { x: 0, y: 0, k: 1 }, want = { x: 0, y: 0, k: 1 };
  let lit = null, best = null, picked = null, playing = 0, playAt = Infinity, places = [], shape = 1, tall = 1;
  const seed = (text) => { let value = 7; for (const letter of text) value = (value * 31 + letter.charCodeAt(0)) >>> 0; return () => { value = (value * 1664525 + 1013904223) >>> 0; return value / 4294967296; }; };

  // Every place has its own corner, always the same one, so you learn where things are.
  const CORNER = { todo: [-0.95, -0.55], work: [-0.05, -0.95], ideas: [0.9, -0.65], finds: [0.95, 0.3], people: [0.3, 0.85], thoughts: [-0.45, 0.95], training: [-1, 0.35], memories: [0.95, 0.85] };
  const build = (fresh) => {
    const old = byId, list = seenNotes();
    shape = Math.max(0.5, Math.min(2, W / Math.max(1, H)));
    const rx = 150 * Math.sqrt(shape), ry = 150 / Math.sqrt(shape);
    places = PLACES.map((place) => ({ ...place, x: CORNER[place.id][0] * rx, y: CORNER[place.id][1] * ry * (fresh ? 1 : tall) }));
    nodes = []; links = []; byId = new Map();
    const hubs = new Map();
    const hub = (id, name, kind) => { if (!hubs.has(id)) hubs.set(id, { id: `#${id}`, name, kind, hub: true, notes: [] }); return hubs.get(id); };
    for (const note of list) {
      const home = places.find((place) => place.id === note.place) || places[0], roll = seed(note.id);
      const node = { id: note.id, note, at: note.at, x: home.x + (roll() - 0.5) * 90, y: home.y + (roll() - 0.5) * 90, home, r: 3.6 + Math.min(3, (note.lines?.length || 0) * 0.5), a: 1 };
      nodes.push(node); byId.set(node.id, node);
      for (const tag of note.tags) hub(tag.id, tag.name, tag.kind).notes.push(node);
      if (note.topic && TOPICS[note.topic]) hub(`t-${note.topic}`, TOPICS[note.topic][0], 'topic').notes.push(node);
    }
    for (const one of hubs.values()) {
      if (one.notes.length < 2) continue;
      one.x = one.notes.reduce((sum, node) => sum + node.x, 0) / one.notes.length; one.y = one.notes.reduce((sum, node) => sum + node.y, 0) / one.notes.length;
      one.r = 3.5 + Math.sqrt(one.notes.length) * 1.9; one.at = Math.min(...one.notes.map((node) => node.at)); one.a = 1;
      nodes.push(one); byId.set(one.id, one);
      for (const node of one.notes) links.push({ a: one, b: node });
    }
    /* something coming up is tied to its to-do and the notes closest to it */
    for (const node of [...nodes]) { if (!node.note) continue; const source = byId.get(node.note.under); if (source) links.push({ a: source, b: node }); if (node.note.until) for (const other of relatedTo(node.note, 4)) if (other.under !== node.id && byId.has(other.id)) links.push({ a: node, b: byId.get(other.id) }); }
    /* what was there keeps its spot; only new dots find theirs */
    const keep = !fresh && old.size > 0;
    if (keep) for (const node of nodes) { const was = old.get(node.id); if (was && (node.hub || was.home?.id === node.home.id)) { node.x = was.x; node.y = was.y; node.a = was.a; node.pin = true; } else { node.a = 0; node.born = performance.now(); } }
    /* In plain number lists: the same steps as with the dots themselves, several times faster. Dots that keep their spot
       only push, so with one new note only its own pairs are worked out. */
    const count = nodes.length, turns = keep ? 60 : 260, xs = new Float64Array(count), ys = new Float64Array(count), stuck = new Uint8Array(count), wide = new Uint8Array(count), spot = new Map(), free = [];
    nodes.forEach((node, at) => { xs[at] = node.x; ys[at] = node.y; stuck[at] = node.pin ? 1 : 0; wide[at] = node.hub ? 1 : 0; spot.set(node, at); if (!node.pin) free.push(at); });
    const pulls = links.map(({ a, b }) => [spot.get(a), spot.get(b)]).filter(([a, b]) => !stuck[a] || !stuck[b]);
    for (let turn = 0; turn < turns; turn += 1) {
      const heat = 1 - turn / turns;
      const pair = (i, j) => {
        let dx = xs[i] - xs[j], dy = ys[i] - ys[j];
        const far = dx * dx + dy * dy || 0.01;
        if (far > 6400) return;
        const push = (wide[i] || wide[j] ? 190 : 95) / far * heat;
        dx = Math.max(-4, Math.min(4, dx * push)); dy = Math.max(-4, Math.min(4, dy * push));
        if (!stuck[i]) { xs[i] += dx; ys[i] += dy; } if (!stuck[j]) { xs[j] -= dx; ys[j] -= dy; }
      };
      if (keep) { for (const i of free) for (let j = 0; j < count; j += 1) if (j !== i && (stuck[j] || j > i)) pair(i, j); }
      else for (let i = 0; i < count; i += 1) for (let j = i + 1; j < count; j += 1) if (Math.abs(xs[i] - xs[j]) <= 80) pair(i, j);
      for (const [a, b] of pulls) { const dx = xs[b] - xs[a], dy = ys[b] - ys[a], far = Math.hypot(dx, dy) || 1, pull = (far - 34) / far * 0.05 * heat; if (!stuck[a]) { xs[a] += dx * pull; ys[a] += dy * pull; } if (!stuck[b]) { xs[b] -= dx * pull * 0.6; ys[b] -= dy * pull * 0.6; } }
      for (const at of free) { const { home } = nodes[at]; if (home) { xs[at] += (home.x - xs[at]) * 0.045 * heat; ys[at] += (home.y - ys[at]) * 0.045 * heat; } }
    }
    nodes.forEach((node, at) => { node.x = xs[at]; node.y = ys[at]; });
    /* a tall panel gets a tall map */
    if (!keep && nodes.length) {
      const span = (key) => Math.max(...nodes.map((node) => node[key])) - Math.min(...nodes.map((node) => node[key])) || 1;
      tall = Math.max(1, Math.min(1.7, (H / W) * span('x') / span('y') * 0.92));
      for (const node of nodes) node.y *= tall;
      for (const place of places) place.y *= tall;
    }
    if (keep) for (const node of nodes) node.pin = false;
  };
  const near = (node) => { const set = new Set([node]); for (const { a, b } of links) { if (a === node) set.add(b); if (b === node) set.add(a); } if (!node.hub) for (const one of [...set]) if (one.hub) for (const other of one.notes) set.add(other); return set; };
  const fit = (list, most = 2.4) => {
    if (!list.length) return;
    const pad = full ? 56 : 30, low = full && picked ? 150 : 0;
    const xs = list.map((node) => node.x), ys = list.map((node) => node.y);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    want.k = Math.min(most, (W - pad * 2) / Math.max(30, x1 - x0), (H - pad * 2 - low) / Math.max(30, y1 - y0));
    want.x = (x0 + x1) / 2; want.y = (y0 + y1) / 2 + low / 2 / want.k;
  };
  const wake = () => { dirty = true; if (!frame) frame = requestAnimationFrame(step); };
  const ease = (from, to, by) => (Math.abs(to - from) < 0.002 ? to : from + (to - from) * by);
  let lastT = 0;
  const step = (now) => {
    frame = 0;
    if (!box.isConnected) return;
    const gap = lastT ? Math.min(50, now - lastT) : 16; lastT = now;
    const by = reducedMotion.matches ? 1 : 1 - Math.exp(-gap / 95);
    let moving = false;
    for (const key of ['x', 'y', 'k']) { const next = ease(cam[key], want[key], by); if (next !== cam[key]) moving = true; cam[key] = next; }
    if (playing) {
      const first = Math.min(...nodes.map((node) => node.at)), share = Math.min(1, (now - playing) / 7000);
      playAt = first + (Date.now() - first) * share;
      date.textContent = share < 1 ? new Date(playAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : '';
      if (share === 1) { playing = 0; playAt = Infinity; }
      moving = true;
    }
    for (const node of nodes) { const goal = node.at > playAt ? 0 : lit && !lit.has(node) ? 0.13 : 1, next = ease(node.a, goal, by); if (next !== node.a) moving = true; node.a = next; }
    draw();
    if (moving) frame = requestAnimationFrame(step); else lastT = 0;
  };
  let colours = null;
  const colour = (name) => { colours ||= getComputedStyle(document.documentElement); return colours.getPropertyValue(name).trim(); };
  const paint = {};
  const tint = (name) => (paint[name] ||= colour(name));
  const widths = new Map(); let family = '';
  const draw = () => {
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.clearRect(0, 0, W, H);
    const sx = (x) => (x - cam.x) * cam.k + W / 2, sy = (y) => (y - cam.y) * cam.k + H / 2;
    const size = Math.max(0.75, Math.min(1.7, cam.k));
    pen.lineWidth = 1;
    for (const { a, b } of links) {
      const alpha = Math.min(a.a, b.a);
      if (alpha < 0.02) continue;
      const hot = lit && lit.has(a) && lit.has(b);
      pen.globalAlpha = hot ? 0.55 : alpha * 0.5; pen.strokeStyle = hot ? tint(b.home.colour) : tint('--mapLine');
      pen.beginPath(); pen.moveTo(sx(a.x), sy(a.y)); pen.lineTo(sx(b.x), sy(b.y)); pen.stroke();
    }
    for (const node of nodes) {
      if (node.a < 0.02) continue;
      const x = sx(node.x), y = sy(node.y), r = node.r * size * (0.4 + 0.6 * Math.min(1, node.a * 1.2)) * (node === picked || node === best ? 1.6 : 1);
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      pen.globalAlpha = node.a;
      pen.beginPath(); pen.arc(x, y, r, 0, 7);
      if (node.hub) { pen.fillStyle = tint('--bg'); pen.fill(); pen.lineWidth = 1.6; pen.strokeStyle = tint('--text2'); pen.stroke(); }
      else { pen.fillStyle = tint(node.home.colour); pen.fill(); if (node === picked || node === best) { pen.globalAlpha = 0.22; pen.beginPath(); pen.arc(x, y, r + 6, 0, 7); pen.fill(); } }
    }
    /* names: what's lit first, then the biggest; one that would touch another is left out */
    const taken = []; family ||= getComputedStyle(document.body).fontFamily;
    const name = (text, x, y, font, fill, alpha, middle) => {
      pen.font = `${font} ${family}`;
      const key = `${font}|${text}`; let wide = widths.get(key); if (wide === undefined) { wide = pen.measureText(text).width; if (document.fonts.status === 'loaded') widths.set(key, wide); }
      const left = Math.max(4, Math.min(W - wide - 4, middle ? x - wide / 2 : x)), spot = [left - 3, y - 9, left + wide + 3, y + 9];
      if (taken.some((other) => spot[0] < other[2] && spot[2] > other[0] && spot[1] < other[3] && spot[3] > other[1])) return;
      taken.push(spot); pen.globalAlpha = alpha; pen.lineWidth = 3.5; pen.strokeStyle = tint('--bg'); pen.lineJoin = 'round'; pen.textBaseline = 'middle'; pen.strokeText(text, left, y); pen.fillStyle = fill; pen.fillText(text, left, y);
    };
    const say = (node) => { const text = (node.note.until ? shortOf(node.note) : node.note.text); return text.length > 30 ? `${text.slice(0, 29)}…` : text; };
    for (const node of [picked, best]) if (node && !node.hub && node.a > 0.5) name(say(node), sx(node.x), sy(node.y) - node.r * size * 1.6 - 15, '600 13px', tint('--text'), 1, true);
    const hubs = nodes.filter((node) => node.hub && node.a > 0.4).sort((one, two) => two.r - one.r);
    for (const node of hubs) if ((cam.k > 0.55 || node.r > 6 || lit) && sx(node.x) > 0 && sx(node.x) < W && sy(node.y) > 0 && sy(node.y) < H) name(node.name, sx(node.x), sy(node.y) + node.r * size + 11, '600 12px', tint('--text'), node.a, true);
    if (lit && lit.size < 26 && cam.k > 1.15) for (const node of lit) if (!node.hub && node !== picked && node !== best && node.a > 0.5) name(say(node), sx(node.x), sy(node.y) - node.r * size - 11, '400 12px', tint('--text2'), node.a * 0.95, true);
    dirty = false;
  };
  const all = () => { fit(nodes, 1.5); };
  const refit = () => { if (picked) fit([...near(picked)]); else if (lit) fit([...lit]); else all(); };
  const settle = () => { for (const key of ['x', 'y', 'k']) cam[key] = want[key]; };
  const measure = (jump) => {
    const wide = canvas.clientWidth, high = canvas.clientHeight;
    if (!wide || !high) return;
    if (wide === W && high === H && nodes.length) { wake(); return; }
    const first = !nodes.length; W = wide; H = high; ratio = Math.min(2.5, devicePixelRatio || 1);
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
    if (first || Math.abs(Math.max(0.5, Math.min(2, W / H)) - shape) > 0.5) { build(true); if (picked) picked = byId.get(picked.id) || null; best = best ? byId.get(best.id) : null; if (lit) { const had = [...lit].map((node) => node.id); lit = new Set(had.map((id) => byId.get(id)).filter(Boolean)); } }
    if (first && view.query) noteMap.find(view.query); else if (first && view.noteOpen2 && !full) show(byId.get(view.noteOpen2));
    refit(); if (first || jump) settle();
    draw(); wake();
  };
  const show = (node) => {
    picked = node || null; lit = picked ? near(picked) : null; best = null;
    card.innerHTML = full && picked && !picked.hub ? noteMini(picked.note) : full && picked ? `<p class="section">${esc(picked.name)} · ${picked.notes.length} notes</p>${picked.notes.map((one) => one.note).sort((one, two) => two.at - one.at).slice(0, 3).map((note) => noteMini(note)).join('')}` : '';
    refit(); wake();
  };
  const setFull = (on) => {
    full = on;
    document.documentElement.classList.toggle('mapFull', on); box.classList.toggle('full', on);
    const button = box.querySelector('[data-map="full"]'); button.innerHTML = on ? ICONS.close : ICONS.expand; button.setAttribute('aria-label', on ? 'Close the map' : 'Open the map');
    if (on) { document.body.append(box); if (!view.query) { picked = null; lit = null; } } else { show(null); place(); }
    nodes = nodes.length ? nodes : []; W = 0; measure(true);
  };
  const place = () => {
    if (full) return;
    const slot = document.querySelector('.noteMapSlot');
    if (!slot) { if (box.isConnected) box.remove(); return; }
    if (box.parentElement !== slot) slot.append(box);
    measure(true);
    if (stale) update();
  };

  /* fingers: drag to move, pinch or scroll to zoom, tap a dot */
  const hands = new Map(); let moved = 0, spread = 0;
  const at = (event) => { const spot = canvas.getBoundingClientRect(); return [event.clientX - spot.left, event.clientY - spot.top]; };
  const zoom = (by, x, y) => { const k = Math.max(0.3, Math.min(5, cam.k * by)), wx = (x - W / 2) / cam.k + cam.x, wy = (y - H / 2) / cam.k + cam.y; cam.k = want.k = k; cam.x = want.x = wx - (x - W / 2) / k; cam.y = want.y = wy - (y - H / 2) / k; wake(); };
  canvas.addEventListener('pointerdown', (event) => { canvas.setPointerCapture(event.pointerId); hands.set(event.pointerId, at(event)); moved = 0; Object.assign(want, cam); const two = [...hands.values()]; if (two.length === 2) spread = Math.hypot(two[0][0] - two[1][0], two[0][1] - two[1][1]); });
  canvas.addEventListener('pointermove', (event) => {
    const was = hands.get(event.pointerId);
    if (!was) { if (event.pointerType === 'mouse') canvas.style.cursor = hit(...at(event)) ? 'pointer' : 'grab'; return; }
    const now = at(event); hands.set(event.pointerId, now); moved += Math.hypot(now[0] - was[0], now[1] - was[1]);
    const two = [...hands.values()];
    if (two.length === 2) { const far = Math.hypot(two[0][0] - two[1][0], two[0][1] - two[1][1]); zoom(far / (spread || far), (two[0][0] + two[1][0]) / 2, (two[0][1] + two[1][1]) / 2); spread = far; }
    cam.x = want.x = cam.x - (now[0] - was[0]) / cam.k / two.length; cam.y = want.y = cam.y - (now[1] - was[1]) / cam.k / two.length; wake();
  });
  const hit = (x, y) => { let found = null, near2 = 22; for (const node of nodes) { if (node.a < 0.1) continue; const far = Math.hypot((node.x - cam.x) * cam.k + W / 2 - x, (node.y - cam.y) * cam.k + H / 2 - y); if (far < near2) { near2 = far; found = node; } } return found; };
  const up = (event) => {
    if (!hands.delete(event.pointerId) || moved > 8 || event.type === 'pointercancel') return;
    const node = hit(...at(event));
    if (!node) { if (picked) { show(null); if (!full && view.noteOpen2) { view.noteOpen2 = null; render(); } } else if (lit) { refit(); wake(); } return; }
    if (full || node.hub) { show(node === picked ? null : node); return; }
    view.noteOpen2 = node.id; if (view.notePlace && view.notePlace !== node.note.place) view.notePlace = null; if (view.query && !matchNotes(view.query).includes(node.note)) view.query = ''; render(); show(node);
    document.getElementById(`note-${node.id}`)?.scrollIntoView({ block: 'center', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (event) => { if (!full && !event.ctrlKey && !desktopQuery.matches) return; event.preventDefault(); zoom(Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0016)), ...at(event)); }, { passive: false });
  const grow = () => { show(null); lit = null; for (const node of nodes) node.a = 0; all(); playing = performance.now(); wake(); };
  box.addEventListener('click', (event) => {
    const button = event.target.closest('[data-map]');
    if (button) { event.stopPropagation(); if (button.dataset.map === 'full') setFull(!full); else grow(); return; }
    if (event.target.closest('[data-action="note-go"]') && full) setFull(false);
  });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && full) { event.stopPropagation(); setFull(false); } }, true);
  window.addEventListener('resize', () => measure(true));
  /* A saved note shows at once; its dot comes right after, when that frame is on the screen. Away from the page the map
     waits until it is opened. */
  let stale = false, later = 0;
  const update = () => { clearTimeout(later); later = 0; stale = false; const id = picked?.id; build(false); picked = id ? byId.get(id) || null : null; if (view.query) noteMap.find(view.query); else if (view.notePlace && !picked) noteMap.place2(view.notePlace); else { lit = picked ? near(picked) : null; best = null; refit(); wake(); } };
  const caughtUp = () => { if (later) update(); };
  return {
    place, grow,
    changed: () => { if (!W) return; if (!box.isConnected) { stale = true; return; } const seen = new Set(seenNotes().map((note) => note.id)); if (nodes.some((node) => node.note && !seen.has(node.id))) { update(); return; } /* locked or deleted: gone at once */ clearTimeout(later); later = setTimeout(update, 60); },
    find: (query) => { caughtUp(); picked = null; const found = query ? matchNotes(query) : []; best = found[0] ? byId.get(found[0].id) || null : null; lit = found.length ? new Set(found.map((note) => byId.get(note.id)).filter(Boolean)) : null; if (lit) for (const node of nodes) if (node.hub && node.notes.filter((one) => lit.has(one)).length > 1) lit.add(node); refit(); wake(); },
    place2: (id) => { caughtUp(); picked = null; best = null; lit = id ? new Set(nodes.filter((node) => node.home?.id === id)) : null; refit(); wake(); },
    pick: (id) => { caughtUp(); show(id ? byId.get(id) || null : null); },
    get full() { return full; }, state: () => ({ W, H, nodes: nodes.length, links: links.length, cam: { ...cam }, lit: lit?.size || 0 })
  };
})();

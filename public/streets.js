// The streets under your own map (js/28-week.js), drawn away from the page in a worker of their own, so nothing you touch ever
// waits for them. In: { room, line, water, green } once, then { id, z, x, y } for a square, or { id, lat, lon } for an address.
// Out: { id, picture } (an ImageBitmap), or { id, address, area }. Squares come from /api/street and stay on the device, so
// an address is worked out here: the exact point is never sent anywhere.
const SQUARE = 768, DEEPEST = 14, KEPT = 'exodia-streets-1', MOST = 500;
let look = null;

// ----- Reading a square (a Mapbox vector tile, which is a protocol buffer) -----
const words = new TextDecoder();
const reader = (bytes, at = 0, end = bytes.length) => {
  const number = () => { let value = 0, by = 1, byte; do { byte = bytes[at++]; value += (byte & 127) * by; by *= 128; } while (byte > 127); return value; };
  return {
    number,
    each(found) {
      while (at < end) {
        const tag = number(), field = tag >> 3, kind = tag & 7;
        if (kind === 0) found(field, number());
        else if (kind === 2) { const size = number(), from = at; at += size; found(field, 0, from, from + size); }
        else { found(field, 0, at, at + (kind === 1 ? 8 : 4)); at += kind === 1 ? 8 : 4; }
      }
    },
    packed() { const all = []; while (at < end) all.push(number()); return all; }
  };
};
// The layers asked for: { water: [{ kind, tags, shape }] }, where shape gives its lines as [x, y, x, y…], 0 to 1 over the square.
const readSquare = (bytes, wanted) => {
  const layers = {};
  reader(bytes).each((field, _, from, end) => {
    if (field !== 3) return;
    let name = '', extent = 4096;
    const keys = [], values = [], features = [];
    reader(bytes, from, end).each((part, value, a, b) => {
      if (part === 1) name = words.decode(bytes.subarray(a, b));
      else if (part === 2) features.push([a, b]);
      else if (part === 3) keys.push(words.decode(bytes.subarray(a, b)));
      else if (part === 4) reader(bytes, a, b).each((kind, whole, c, d) => { values.push(kind === 1 ? words.decode(bytes.subarray(c, d)) : whole); });
      else if (part === 5) extent = value;
    });
    if (!wanted.includes(name)) return;
    layers[name] = features.map(([a, b]) => {
      let kind = 0, shapeAt = null;
      const tags = {};
      reader(bytes, a, b).each((part, value, c, d) => {
        if (part === 2) { const all = reader(bytes, c, d).packed(); for (let i = 0; i < all.length; i += 2) tags[keys[all[i]]] = values[all[i + 1]]; }
        else if (part === 3) kind = value;
        else if (part === 4) shapeAt = [c, d];
      });
      return { kind, tags, shape: () => {
        const lines = [], all = shapeAt ? reader(bytes, ...shapeAt).packed() : [], step = (value) => (value % 2 ? -(value + 1) / 2 : value / 2);
        let x = 0, y = 0, line = null;
        for (let i = 0; i < all.length;) {
          const what = all[i] & 7;
          let many = all[i++] >> 3;
          if (what === 7) { if (line) line.push(line[0], line[1]); continue; }
          for (; many; many -= 1) { x += step(all[i++]); y += step(all[i++]); if (what === 1) lines.push(line = []); line.push(x / extent, y / extent); }
        }
        return lines;
      } };
    });
  });
  return layers;
};

// ----- Fetching: from the device when it has been here before -----
const asked = new Map();
const square = (z, x, y) => {
  const path = `/api/street/${z}/${x}/${y}`;
  if (!asked.has(path)) {
    const got = (async () => {
      const kept = await caches.open(KEPT).catch(() => null), had = await kept?.match(path);
      if (had) return new Uint8Array(await had.arrayBuffer());
      const response = await fetch(path);
      if (!response.ok) throw new Error('streets');
      await kept?.put(path, response.clone()).catch(() => {});
      return new Uint8Array(await response.arrayBuffer());
    })();
    asked.set(path, got);
    got.catch(() => {}).then(() => setTimeout(() => asked.delete(path), 4000));
  }
  return asked.get(path);
};
const tidy = async () => { const kept = await caches.open(KEPT), all = await kept.keys(); for (const one of all.slice(0, Math.max(0, all.length - MOST))) await kept.delete(one); };

// ----- Drawing: quiet lines on the dark, water a little blue -----
const ROADS = { motorway: [3, 0.42], trunk: [2.6, 0.4], primary: [2.4, 0.38], secondary: [2, 0.32], tertiary: [1.6, 0.27], minor: [1.1, 0.2], busway: [1.1, 0.16], rail: [0.9, 0.16], transit: [0.9, 0.16], pier: [1, 0.16], ferry: null, service: [0.7, 0.11], path: [0.7, 0.1], track: [0.7, 0.1] };
// Closer than the squares go (14), a piece of one is drawn larger, so the lines stay sharp.
const drawSquare = (bytes, z, x, y) => {
  const canvas = new OffscreenCanvas(SQUARE, SQUARE), ink = canvas.getContext('2d', { alpha: false }), k = 2 ** Math.max(0, z - DEEPEST), long = SQUARE * k, fromX = x % k * SQUARE, fromY = y % k * SQUARE;
  ink.fillStyle = look.room; ink.fillRect(0, 0, SQUARE, SQUARE);
  const { water = [], waterway = [], park = [], landcover = [], transportation = [] } = readSquare(bytes, ['water', 'waterway', 'park', 'landcover', 'transportation']);
  const trace = (lines) => { for (const line of lines) for (let i = 0; i < line.length; i += 2) ink[i ? 'lineTo' : 'moveTo'](line[i] * long - fromX, line[i + 1] * long - fromY); };
  const fill = (list, colour, alpha) => { ink.beginPath(); for (const one of list) if (one.kind === 3) trace(one.shape()); ink.globalAlpha = alpha; ink.fillStyle = colour; ink.fill(); };
  fill(landcover.filter(({ tags }) => tags.class === 'wood' || tags.class === 'grass'), look.green, 0.07);
  fill(water, look.water, 0.2);
  ink.lineJoin = ink.lineCap = 'round';
  ink.beginPath(); for (const one of waterway) if (one.kind === 2) trace(one.shape());
  ink.globalAlpha = 0.25; ink.strokeStyle = look.water; ink.lineWidth = 1; ink.stroke();
  ink.strokeStyle = look.line;
  const thick = z >= 16 ? 3 : z >= 14 ? 1.9 : z >= 12 ? 1.3 : 1;
  for (const [kind, how] of Object.entries(ROADS).reverse()) {
    const list = how && transportation.filter((one) => one.kind === 2 && one.tags.class === kind);
    if (!list?.length) continue;
    ink.beginPath(); for (const one of list) trace(one.shape());
    ink.globalAlpha = how[1]; ink.lineWidth = Math.max(0.6, how[0] * thick); ink.stroke();
  }
  return canvas.transferToImageBitmap();
};

// ----- The nearest address: the closest street with a name, and the closest number when one is near -----
const spotIn = (lat, lon, z) => { const n = 2 ** z, r = lat * Math.PI / 180; return [(lon + 180) / 360 * n, (1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * n]; };
const addressAt = async (lat, lon) => {
  const [atX, atY] = spotIn(lat, lon, 14), x = Math.floor(atX), y = Math.floor(atY), px = atX - x, py = atY - y, metres = 40075017 * Math.cos(lat * Math.PI / 180) / 16384;
  const layers = readSquare(await square(14, x, y), ['transportation_name', 'housenumber', 'place']);
  const apart = (ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, long = dx * dx + dy * dy, t = long ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / long)) : 0; return Math.hypot(ax + dx * t - px, ay + dy * t - py) * metres; };
  let street = '', near = 150, number = '', close = 45, area = '', least = 2500;
  for (const one of layers.transportation_name || []) {
    if (!one.tags.name || ['rail', 'transit', 'motorway', 'motorway_junction'].includes(one.tags.class)) continue;
    for (const line of one.shape()) for (let i = 0; i + 3 < line.length; i += 2) { const far = apart(line[i], line[i + 1], line[i + 2], line[i + 3]); if (far < near) { near = far; street = one.tags.name; } }
  }
  for (const one of layers.housenumber || []) for (const [hx, hy] of one.shape()) { const far = Math.hypot(hx - px, hy - py) * metres; if (far < close) { close = far; number = String(one.tags.housenumber || ''); } }
  for (const one of layers.place || []) {
    if (!['suburb', 'quarter', 'neighbourhood', 'village', 'town', 'hamlet', 'island'].includes(one.tags.class)) continue;
    for (const [hx, hy] of one.shape()) { const far = Math.hypot(hx - px, hy - py) * metres; if (far < least) { least = far; area = one.tags.name || ''; } }
  }
  return { address: street ? `${street}${number ? ` ${number.split(/[;,–]/)[0]}` : ''}` : '', area };
};

addEventListener('message', async ({ data }) => {
  if (data.line) { look = data; tidy().catch(() => {}); return; }
  try {
    if (data.lat !== undefined) { postMessage({ id: data.id, ...(await addressAt(data.lat, data.lon)) }); return; }
    const { z, x, y } = data, up = 2 ** Math.max(0, z - DEEPEST), picture = drawSquare(await square(Math.min(z, DEEPEST), Math.floor(x / up), Math.floor(y / up)), z, x, y);
    postMessage({ id: data.id, picture }, [picture]);
  } catch { postMessage({ id: data.id, failed: true }); }
});

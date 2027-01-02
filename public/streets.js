// The streets under your own map (js/28-week.js), drawn away from the page in a worker of their own, so nothing you touch ever
// waits for them. In: { room, line, water, green } once, then { id, z, x, y } for a square, or { id, lat, lon } for an address.
// and { home } once: the dots of the country that glows on the globe, so its dust glows here too.
// Out: { id, picture } (an ImageBitmap), or { id, address, area }. Squares come from /api/street and stay on the device, so
// an address is worked out here: the exact point is never sent anywhere.
const SQUARE = 768, DEEPEST = 14, KEPT = 'exodia-streets-1', MOST = 500;
let look = null, home = null; /* home: the dots of the country the globe glows in, by the degree they stand in */
const inHome = (lat, lon) => {
  if (!home || lat < 55 || lat > 69.5 || lon < 10 || lon > 25) return false;
  const row = Math.floor(lat), side = Math.floor(lon), flat = Math.cos(lat * Math.PI / 180);
  for (let a = row - 1; a <= row + 1; a += 1) for (let b = side - 1; b <= side + 1; b += 1) for (const [hLat, hLon] of home.get(a * 1000 + b) || []) if (Math.hypot(hLat - lat, (hLon - lon) * flat) < 0.33) return true;
  return false;
};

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

// ----- Drawing, as the globe is drawn: land is dust, coasts are glowing dots, the sea is dark, streets are quiet lines -----
const ROADS = { motorway: [3, 0.42], trunk: [2.6, 0.4], primary: [2.4, 0.38], secondary: [2, 0.32], tertiary: [1.6, 0.27], minor: [1.1, 0.2], busway: [1.1, 0.16], rail: [0.9, 0.16], transit: [0.9, 0.16], pier: [1, 0.16], ferry: null, service: [0.7, 0.11], path: [0.7, 0.1], track: [0.7, 0.1] };
// Closer than the squares go (14), a piece of one is drawn larger, so the lines stay sharp.
// bare: see-through and all in white, for a route on its day (js/56-routes.js), where the page is the ground.
const drawSquare = (bytes, z, x, y, bare = false) => {
  const canvas = new OffscreenCanvas(SQUARE, SQUARE), ink = canvas.getContext('2d', { alpha: bare }), k = 2 ** Math.max(0, z - DEEPEST), long = SQUARE * k, fromX = x % k * SQUARE, fromY = y % k * SQUARE;
  const { water = [], waterway = [], landcover = [], transportation = [] } = readSquare(bytes, ['water', 'waterway', 'landcover', 'transportation']);
  const trace = (lines) => { for (const line of lines) for (let i = 0; i < line.length; i += 2) ink[i ? 'lineTo' : 'moveTo'](line[i] * long - fromX, line[i + 1] * long - fromY); };
  const shapes = (list, kind) => { ink.beginPath(); for (const one of list) if (one.kind === kind) trace(one.shape()); };
  if (!bare) { ink.fillStyle = look.room; ink.fillRect(0, 0, SQUARE, SQUARE); }
  /* the dust of the land, thinner the closer you are; each square has its own, always the same */
  let seed = (x * 7919 + y * 104729 + z * 1299709) % 2147483646 + 1;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, dust = z < 9 ? 4200 : z < 11 ? 3200 : z < 13 ? 2200 : z < 15 ? 1200 : 700, bright = z < 8 ? 1 : z < 10 ? 0.8 : z < 12 ? 0.6 : z < 14 ? 0.42 : 0.3, n = 2 ** z;
  for (let i = 0; i < dust; i += 1) {
    const px = rnd(), py = rnd(), r = rnd(), at = !bare && inHome(Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + py) / n))) * 180 / Math.PI, (x + px) / n * 360 - 180);
    ink.fillStyle = at && r < 0.86 ? look.clay : bare ? 'white' : look.line; ink.globalAlpha = bright * (at ? 0.55 + 0.3 * rnd() : 0.14 + 0.24 * rnd());
    ink.beginPath(); ink.arc(px * SQUARE, py * SQUARE, (at ? 1.7 + 1.5 * r * r : 1.4 + 1.8 * r * r * r) / 2, 0, 7); ink.fill();
  }
  shapes(landcover.filter(({ tags }) => tags.class === 'wood' || tags.class === 'grass'), 3); ink.globalAlpha = bare ? 0.03 : 0.05; ink.fillStyle = bare ? 'white' : look.green; ink.fill();
  shapes(water, 3); ink.globalAlpha = 1; ink.fillStyle = look.room; if (bare) ink.globalCompositeOperation = 'destination-out'; ink.fill(); ink.globalCompositeOperation = 'source-over'; ink.globalAlpha = bare ? 0.1 : 0.055; ink.fillStyle = bare ? 'white' : look.water; ink.fill();
  ink.lineJoin = ink.lineCap = 'round';
  ink.setLineDash([0, z < 9 ? 5 : 6]); ink.lineWidth = z < 9 ? 2.6 : 2.2; ink.globalAlpha = z < 9 ? 0.62 : 0.5; ink.strokeStyle = bare ? 'white' : look.water; ink.stroke(); /* the coast */
  shapes(waterway, 2); ink.globalAlpha = 0.3; ink.lineWidth = 1.6; ink.stroke();
  ink.setLineDash([]); ink.strokeStyle = bare ? 'white' : look.line;
  const thick = z >= 16 ? 3 : z >= 14 ? 1.9 : z >= 12 ? 1.3 : 1;
  for (const [kind, how] of Object.entries(ROADS).reverse()) {
    const list = how && transportation.filter((one) => one.kind === 2 && one.tags.class === kind);
    if (!list?.length) continue;
    shapes(list, 2);
    ink.globalAlpha = how[1] * (z < 8 ? 0.6 : 1); ink.lineWidth = Math.max(0.6, how[0] * thick); ink.stroke();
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

// The area around a point (51-area.js): the closest part of a city, town or village within 2.5 km, and the middle of it. Looked for in the squares
// around it too, since one is only about a kilometre wide up here.
const areaNear = async (lat, lon) => {
  const [atX, atY] = spotIn(lat, lon, 14), x = Math.floor(atX), y = Math.floor(atY), metres = 40075017 * Math.cos(lat * Math.PI / 180) / 16384; let area = null, least = 2500;
  const got = await Promise.allSettled([-1, 0, 1].flatMap((right) => [-1, 0, 1].map(async (down) => ({ right, down, bytes: await square(14, x + right, y + down) }))));
  if (got.every(({ status }) => status === 'rejected')) throw new Error('streets');
  for (const { value } of got) for (const one of value ? readSquare(value.bytes, ['place']).place || [] : []) {
    if (!one.tags.name || !['suburb', 'town', 'village'].includes(one.tags.class)) continue;
    for (const [hx, hy] of one.shape()) { const px = x + value.right + hx, py = y + value.down + hy, far = Math.hypot(px - atX, py - atY) * metres; if (far < least) { least = far; area = { name: one.tags.name, lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * py / 16384))) * 180 / Math.PI, lon: px / 16384 * 360 - 180 }; } }
  }
  return area;
};

addEventListener('message', async ({ data }) => {
  if (data.home) { home = new Map(); for (let i = 0; i < data.home.length; i += 2) { const cell = Math.floor(data.home[i]) * 1000 + Math.floor(data.home[i + 1]); home.set(cell, [...(home.get(cell) || []), [data.home[i], data.home[i + 1]]]); } return; }
  if (data.line) { look = data; tidy().catch(() => {}); return; }
  try {
    if (data.near) { postMessage({ id: data.id, area: await areaNear(data.lat, data.lon) }); return; }
    if (data.lat !== undefined) { postMessage({ id: data.id, ...(await addressAt(data.lat, data.lon)) }); return; }
    const { z, x, y } = data, up = 2 ** Math.max(0, z - DEEPEST), picture = drawSquare(await square(Math.min(z, DEEPEST), Math.floor(x / up), Math.floor(y / up)), z, x, y, data.bare);
    postMessage({ id: data.id, picture }, [picture]);
  } catch { postMessage({ id: data.id, failed: true }); }
});

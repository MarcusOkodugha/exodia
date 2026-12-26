// Makes public/models/brain-dust.bin from tools/brain-source.bin (BodyParts3D, CC BY-SA 2.1 Japan): the brain a little
// larger and rounder than a real one, so it fills the head, and the dust it is drawn with. Each part is an island with an empty
// strip around it (Marcus, 22 Dec: the space between the parts must be wider than any space inside one). The dots come in an order
// where any first share of them is spread as evenly, so a small brain draws fewer. Run: node tools/brain-dots.cjs.
// Three zones on each half with the very same shapes, each half with its own parts (Marcus, 25 and 26 Dec: "zones need to look
// symmetrical, but they can be different color, hold different thing"), so the dots of one half are made and then mirrored.
// Deep inside lies the hippocampus, a horn on each side, drawn here in code. Part numbers as in brain3d.js SECTIONS; 8 is the
// stem, which only a finger meets. The file:
// "BRN3", counts (points, corners, dots), middle and size, then the surface (place, normal, part, how open it lies) and the
// dots (the same, the part with its kind times 8).
const fs = require('fs'), path = require('path');
const buf = fs.readFileSync(path.join(__dirname, 'brain-source.bin')), b = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), dv = new DataView(b);
const nv = dv.getUint32(4, true), ni = dv.getUint32(8, true), c = [12, 16, 20].map((o) => dv.getFloat32(o, true)), e = dv.getFloat32(24, true);
let o = 28;
const q = new Int16Array(b.slice(o, o += nv * 6)), idx = new Uint16Array(b.slice(o, o += ni * 2)); o += nv * 3;
const sec = new Uint8Array(b.slice(o, o += nv)), ao = new Uint8Array(b.slice(o, o += nv));
/* the source's seven parts become the zones: 0 front, 1 top (motor and parietal), 4 temple and back, 6 cerebellum, 7 stem; 5, the walls deep inside, goes */
for (let i = 0; i < nv; i++) { if (sec[i] === 2) sec[i] = 1; if (sec[i] === 3) sec[i] = 4; }
const LEFT = { 0: 0, 1: 1, 4: 2, 6: 6, 7: 8 }, RIGHT = { 0: 3, 1: 4, 4: 5, 6: 6, 7: 8 }, partAt = (zone, x) => (x > 0 ? LEFT : RIGHT)[zone]; /* the face looks along +z, so +x is your own left */
const pos = Float64Array.from(q, (v, i) => v / 32767 * e + c[i % 3]);
let seed = 7;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
// The egg the head has room for, and how far the real brain reaches in each direction.
const CLOUD = { x: 0, y: 0.814, z: -0.0155, wide: 0.078, up: 0.0835, long: 0.1005 }, REAL = Number(process.env.REAL || 0.7), GROW = 1.08, HU = 24, HV = 12;
const polar = (x, y, z) => [(Math.atan2(x, z) / Math.PI * 0.5 + 0.5) * HU, Math.acos(Math.max(-1, Math.min(1, y))) / Math.PI * HV];
const from = (i) => [pos[i * 3] - CLOUD.x, pos[i * 3 + 1] - CLOUD.y, pos[i * 3 + 2] - CLOUD.z];
let reach = new Float64Array(HU * HV);
for (let i = 0; i < nv; i++) { if (sec[i] === 7) continue; const [x, y, z] = from(i), r = Math.hypot(x, y, z) || 1, [u, v] = polar(x / r, y / r, z / r), k = Math.min(HV - 1, v | 0) * HU + (u | 0) % HU; reach[k] = Math.max(reach[k], r); }
for (let round = 0; round < 3; round++) { const was = reach.slice(); for (let v = 0; v < HV; v++) for (let u = 0; u < HU; u++) { let sum = 0, n = 0; for (let a = -1; a <= 1; a++) for (let d = -1; d <= 1; d++) { const r = v + a < 0 || v + a >= HV ? 0 : was[(v + a) * HU + (u + d + HU) % HU]; if (r) { sum += r; n++; } } reach[v * HU + u] = n ? sum / n : 0.07; } }
const reachAt = (u, v) => { const u0 = Math.floor(u - 0.5), v0 = Math.floor(v - 0.5), fu = u - 0.5 - u0, fv = v - 0.5 - v0, at = (a, d) => reach[Math.max(0, Math.min(HV - 1, d)) * HU + (a + HU) % HU]; return (at(u0, v0) * (1 - fu) + at(u0 + 1, v0) * fu) * (1 - fv) + (at(u0, v0 + 1) * (1 - fu) + at(u0 + 1, v0 + 1) * fu) * fv; };
const egg = (x, y, z) => { const down = y < 0 ? 0.080 - 0.030 * Math.max(0, Math.min(1, z * 1.4 + 0.3)) : CLOUD.up; return 1 / Math.hypot(x / CLOUD.wide, y / down, z / CLOUD.long); };
for (let i = 0; i < nv; i++) { if (sec[i] === 7) continue; const [x, y, z] = from(i), r = Math.hypot(x, y, z) || 1, d = [x / r, y / r, z / r], far = egg(...d) * (1 - 0.6 * Math.max(0, 1 - r / reachAt(...polar(...d)))), to = far * (1 - REAL) + r * GROW * REAL; pos[i * 3] = CLOUD.x + d[0] * to; pos[i * 3 + 1] = CLOUD.y + d[1] * to; pos[i * 3 + 2] = CLOUD.z + d[2] * to; }
// The normals of the new surface.
const OWN = 5, nor = new Float64Array(nv * 3), nt = ni / 3, area = new Float64Array(nt), P = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
const same = new Map(), rep = new Uint32Array(nv); for (let i = 0; i < nv; i++) { const k = [q[i * 3], q[i * 3 + 1], q[i * 3 + 2]].join(); if (!same.has(k)) same.set(k, i); rep[i] = same.get(k); }
let total = 0;
for (let t = 0; t < nt; t++) { const [i, j, k] = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]], [A, B, C] = [P(i), P(j), P(k)], u = B.map((v, n) => v - A[n]), w = C.map((v, n) => v - A[n]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  for (const one of [i, j, k]) for (let m = 0; m < 3; m++) nor[rep[one] * 3 + m] += n[m]; area[t] = total += sec[i] === 7 || sec[i] === OWN ? 0 : Math.hypot(...n); }
const normal = (i) => { const n = [0, 1, 2].map((m) => nor[rep[i] * 3 + m]), l = Math.hypot(...n) || 1; return n.map((v) => v / l); };
// Only what you can see from outside gets dust: how far out the surface lies in every direction, on a fine map. The walls deep in a
// fold and between the two halves stay empty, so all the dots go where they count.
const MU = 150, MV = 75, out = new Float64Array(MU * MV), mapAt = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return Math.min(MV - 1, (Math.acos(Math.max(-1, Math.min(1, y / l))) / Math.PI * MV) | 0) * MU + (((Math.atan2(x, z) / Math.PI * 0.5 + 0.5) * MU) | 0) % MU; };
for (let i = 0; i < nv; i++) { if (sec[i] === 7) continue; const at = from(i), k = mapAt(...at); out[k] = Math.max(out[k], Math.hypot(...at)); }
for (let round = 0; round < 2; round++) { const was = out.slice(); for (let v = 0; v < MV; v++) for (let u = 0; u < MU; u++) { let most = 0; for (let a = -1; a <= 1; a++) for (let d = -1; d <= 1; d++) most = Math.max(most, was[Math.max(0, Math.min(MV - 1, v + a)) * MU + (u + d + MU) % MU]); out[v * MU + u] = most; } }
const under = (p) => { const at = [p[0] - CLOUD.x, p[1] - CLOUD.y, p[2] - CLOUD.z]; return out[mapAt(...at)] - Math.hypot(...at); }, DEEP = Number(process.env.DEEP || 0.0085);
const outer = (p, n) => under(p) < DEEP && (n[0] * (p[0] - CLOUD.x) + n[1] * (p[1] - CLOUD.y) + n[2] * (p[2] - CLOUD.z)) > 0;
// Each part is an island: its edge evened out (a majority of the neighbours decides), and an empty strip between it and the next.
const MIX = 0.0085, GAP = Number(process.env.GAP || 0.0046), near = new Map(), key3 = (p, c2) => p.map((v) => Math.floor(v / c2)).join();
const alone = [...new Set(rep)].filter((i) => sec[i] !== 7 && sec[i] !== OWN && outer(P(i), normal(i)));
for (const i of alone) { const k = key3(P(i), MIX); if (!near.has(k)) near.set(k, []); near.get(k).push(i); }
const around = (p, r, use) => { const [x, y, z] = p.map((v) => Math.floor(v / MIX)), s = Math.ceil(r / MIX); for (let a = -s; a <= s; a++) for (let d = -s; d <= s; d++) for (let f = -s; f <= s; f++) for (const i of near.get(`${x + a},${y + d},${z + f}`) || []) { const far = Math.hypot(p[0] - pos[i * 3], p[1] - pos[i * 3 + 1], p[2] - pos[i * 3 + 2]); if (far < r) use(i, far); } };
let isle = Uint8Array.from(sec);
for (let round = 0; round < 6; round++) { const next = isle.slice(); for (const i of alone) { const votes = new Array(8).fill(0); around(P(i), MIX, (one, far) => { votes[isle[one]] += 1 - far / MIX; }); next[i] = votes.indexOf(Math.max(...votes)); } isle = next; }
{ /* the walls nobody sees take the name of the nearest shore */ const seen = new Set(alone); for (const i of new Set(rep)) if (!seen.has(i) && sec[i] !== 7 && sec[i] !== OWN) { let best = 9; around(P(i), 0.017, (one, far) => { if (far < best) { best = far; isle[i] = isle[one]; } }); } }
for (let i = 0; i < nv; i++) isle[i] = isle[rep[i]];
const edgeOf = (p, s) => { let best = 0.02; around(p, 0.0165, (i, far) => { if (isle[i] !== s && far < best) best = far; }); return best; };
// The dust, coarse to fine, never quite even: thick on the crown of a fold, thin at its bottom, none between two parts. `k` is its
// kind: 0 dust, 1 the shore of a part, 2 a thread along a fold.
const MOST = Number(process.env.MOST || 66000) / 2, dots = [], CELL = 0.006, grid = new Map(), cellOf = (p) => p.map((v) => Math.floor(v / CELL));
const free = (p, r, n) => { const [x, y, z] = cellOf(p), s = Math.ceil(r / CELL); for (let a = -s; a <= s; a++) for (let d = -s; d <= s; d++) for (let f = -s; f <= s; f++) for (const one of grid.get(`${x + a},${y + d},${z + f}`) || []) if (Math.hypot(p[0] - one.p[0], p[1] - one.p[1], p[2] - one.p[2]) < r && one.n[0] * n[0] + one.n[1] * n[1] + one.n[2] * n[2] > -0.2) return false; return true; };
const pick = () => { const want = rnd() * total; let lo = 0, hi = nt - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (area[m] < want) lo = m + 1; else hi = m; } let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const at = [idx[lo * 3], idx[lo * 3 + 1], idx[lo * 3 + 2]], mix = (f) => [0, 1, 2].map((m) => f(at[0])[m] * (1 - u - v) + f(at[1])[m] * u + f(at[2])[m] * v); const n = mix(normal), l = Math.hypot(...n) || 1; return { p: mix(P), n: n.map((x) => x / l), s: isle[at[0]], o: (ao[at[0]] * (1 - u - v) + ao[at[1]] * u + ao[at[2]] * v) / 255, k: 0 }; };
const island = (one) => { if (one.p[0] < (one.s === 6 ? 0.0004 : 0.0012) || !outer(one.p, one.n) || (one.s !== 6 && one.p[1] > 0.8 && one.p[0] < 0.0022)) return false; const far = edgeOf(one.p, one.s); if (far < GAP) return false; if (far < GAP + 0.0016) one.k = 1; return true; };
for (let r = 0.009; dots.length < MOST && r > 0.0004; r *= 0.93) { let miss = 0; while (miss < 2600 && dots.length < MOST) { const one = pick(); if (one.p[0] <= 0) continue; if (rnd() > Math.max(0.16, Math.min(1, (one.o - 0.34) / 0.3)) || !free(one.p, r * (0.55 + 0.9 * rnd()), one.n) || !island(one)) { miss++; continue; } miss = 0; dots.push(one); const k = cellOf(one.p).join(); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(one); } }
// The threads: fine lines of dots along the shoulders of the folds, where the surface is as open as LEVEL.
const threads = [], LEVEL = 0.60, STEP = 0.00062; let left = 0;
for (let t = 0; t < nt; t++) { const at = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]]; if (isle[at[0]] >= OWN) continue; const cut = []; for (let e2 = 0; e2 < 3; e2++) { const a = at[e2], d = at[(e2 + 1) % 3], oa = ao[a] / 255 - LEVEL, od = ao[d] / 255 - LEVEL; if (oa * od < 0) { const f = oa / (oa - od), A = P(a), B = P(d), na = normal(a), nb = normal(d); cut.push([A.map((v, m) => v + (B[m] - v) * f), na.map((v, m) => v + (nb[m] - v) * f)]); } } if (cut.length !== 2) continue; const long = Math.hypot(...cut[0][0].map((v, m) => v - cut[1][0][m])); for (left += long; left > 0; left -= STEP) { const f = rnd(), one = { p: cut[0][0].map((v, m) => v + (cut[1][0][m] - v) * f), n: cut[0][1].map((v, m) => v + (cut[1][1][m] - v) * f), s: isle[at[0]], o: LEVEL, k: 2 }; if (island(one)) { one.k = 2; threads.push(one); } } }
const kept = threads.filter(() => rnd() < Math.min(1, 7500 / threads.length)); console.log('dust', dots.length, 'threads', threads.length, 'kept', kept.length, 'by part', [0, 1, 2, 3, 4, 5, 6].map((s) => dots.filter((one) => one.s === s).length).join(' '));
// The hippocampus: a curved horn on each side, thick in front, at temple height. Dust on it, and a skin for the finger and the notes.
const horn = (t, a) => { const r = 0.0075 - 0.004 * t, x = 0.024 + 0.013 * Math.sin(Math.PI * t * 0.75) - Math.max(0, t - 0.6) * 0.028, n = [Math.cos(a), Math.sin(a), 0]; return { p: [x + r * n[0], 0.786 + 0.004 * t + 0.016 * t ** 3 + r * 0.8 * n[1], 0.020 - 0.052 * t], n, s: 7, o: 0.8, k: 0 }; };
const deep = Array.from({ length: 2600 }, () => horn(rnd(), rnd() * Math.PI * 2));
/* mixed in evenly, so any first share of the dots has its share of threads; then the other half, each dot beside its twin */
const flip = (one) => ({ ...one, p: [-one.p[0], one.p[1], one.p[2]], n: [-one.n[0], one.n[1], one.n[2]] }), named = (one) => (one.s === 7 ? one : { ...one, s: partAt(one.s, one.p[0]) });
{ const all = dots.map((one, i) => [i / dots.length, one]).concat([...kept, ...deep].map((one) => [rnd(), one])).sort((a, d) => a[0] - d[0]).flatMap(([, one]) => [named(one), named(flip(one))]); dots.length = 0; for (const one of all) dots.push(one); }
// The surface as it is written: the walls deep inside are left out, the two horns come last.
const skin = { p: [], n: [], s: [], o: [], t: [] }, put = (one) => { skin.p.push(...one.p); skin.n.push(...one.n); skin.s.push(one.s); skin.o.push(Math.round(one.o * 255)); return skin.s.length - 1; }, moved = new Map();
/* a note's dot may only stand where its part has dust: elsewhere the surface counts as closed (0) */
const at2 = (i) => { if (!moved.has(i)) moved.set(i, put({ p: P(i), n: normal(i), s: partAt(isle[i], pos[i * 3]), o: isle[i] > 5 || (outer(P(i), normal(i)) && Math.abs(pos[i * 3]) > 0.004 && edgeOf(P(i), isle[i]) > GAP) ? ao[i] / 255 : 0 })); return moved.get(i); };
for (let t = 0; t < nt; t++) { const three = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]]; if (sec[three[0]] !== OWN) skin.t.push(...three.map(at2)); }
const RINGS = 26, ROUND = 12;
for (const turn of [(one) => one, flip]) { const first = skin.s.length; for (let i = 0; i <= RINGS; i++) for (let k = 0; k < ROUND; k++) put(turn(horn(i / RINGS, k / ROUND * Math.PI * 2))); for (let i = 0; i < RINGS; i++) for (let k = 0; k < ROUND; k++) { const a = first + i * ROUND + k, d = first + i * ROUND + (k + 1) % ROUND; skin.t.push(a, d, a + ROUND, d, d + ROUND, a + ROUND); } }
const nv2 = skin.s.length, nd = dots.length, box = [0, 1, 2].map((m) => { let lo = 9, hi = -9; for (let i = 0; i < nv2; i++) { lo = Math.min(lo, skin.p[i * 3 + m]); hi = Math.max(hi, skin.p[i * 3 + m]); } return [lo, hi]; }), mid = box.map(([lo, hi]) => (lo + hi) / 2), size = Math.max(...box.map(([lo, hi]) => (hi - lo) / 2));
const head = Buffer.alloc(32); head.write('BRN3'); [nv2, skin.t.length, nd].forEach((v, i) => head.writeUInt32LE(v, 4 + i * 4)); mid.forEach((v, i) => head.writeFloatLE(v, 16 + i * 4)); head.writeFloatLE(size, 28);
const q16 = (list) => Int16Array.from(list, (v, i) => Math.round((v - mid[i % 3]) / size * 32767)), bytes = (a) => Buffer.from(a.buffer), n8 = (list) => Int8Array.from(list, (v) => Math.round(v * 127));
const flat = (key) => dots.flatMap((one) => one[key]);
fs.writeFileSync(process.env.OUT || path.join(__dirname, '../public/models/brain-dust.bin'), Buffer.concat([head, bytes(q16(skin.p)), bytes(q16(flat('p'))), bytes(Uint16Array.from(skin.t)), bytes(n8(skin.n)), bytes(n8(flat('n'))), bytes(Uint8Array.from(skin.s)), bytes(Uint8Array.from(skin.o)), bytes(Uint8Array.from(dots, (one) => one.s + 8 * one.k)), bytes(Uint8Array.from(dots, (one) => Math.round(one.o * 255)))]));
console.log('points', nv2, 'corners', skin.t.length / 3, 'dots', nd, 'by part', [0, 1, 2, 3, 4, 5, 6, 7].map((s) => dots.filter((one) => one.s === s).length).join(' '), box);

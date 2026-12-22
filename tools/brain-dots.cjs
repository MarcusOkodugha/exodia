// Makes public/models/brain-dots.bin from tools/brain-source.bin (BodyParts3D, CC BY-SA 2.1 Japan): the brain a little
// larger and softer than a real one, so it fills the head, and the dots it is drawn with. Every dot keeps the same distance to
// its neighbours (Poisson disc), and they come in an order where any first part of them is just as even, so a small brain
// draws fewer. Run: node tools/brain-dots.cjs. The file: "BRN2", counts (points, corners, dots), middle and size, then the
// surface (place, normal, part, how open it lies) and the dots (the same).
const fs = require('fs'), path = require('path');
const buf = fs.readFileSync(path.join(__dirname, 'brain-source.bin')), b = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), dv = new DataView(b);
const nv = dv.getUint32(4, true), ni = dv.getUint32(8, true), c = [12, 16, 20].map((o) => dv.getFloat32(o, true)), e = dv.getFloat32(24, true);
let o = 28;
const q = new Int16Array(b.slice(o, o += nv * 6)), idx = new Uint16Array(b.slice(o, o += ni * 2)); o += nv * 3;
const sec = new Uint8Array(b.slice(o, o += nv)), ao = new Uint8Array(b.slice(o, o += nv));
const pos = Float64Array.from(q, (v, i) => v / 32767 * e + c[i % 3]);
let seed = 7;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
// The egg the head has room for, and how far the real brain reaches in each direction.
const CLOUD = { x: 0, y: 0.814, z: -0.0155, wide: 0.078, up: 0.0835, long: 0.1005 }, REAL = Number(process.env.REAL || 0.78), GROW = 1.08, HU = 24, HV = 12;
const polar = (x, y, z) => [(Math.atan2(x, z) / Math.PI * 0.5 + 0.5) * HU, Math.acos(Math.max(-1, Math.min(1, y))) / Math.PI * HV];
const from = (i) => [pos[i * 3] - CLOUD.x, pos[i * 3 + 1] - CLOUD.y, pos[i * 3 + 2] - CLOUD.z];
let reach = new Float64Array(HU * HV);
for (let i = 0; i < nv; i++) { if (sec[i] === 7) continue; const [x, y, z] = from(i), r = Math.hypot(x, y, z) || 1, [u, v] = polar(x / r, y / r, z / r), k = Math.min(HV - 1, v | 0) * HU + (u | 0) % HU; reach[k] = Math.max(reach[k], r); }
for (let round = 0; round < 3; round++) { const was = reach.slice(); for (let v = 0; v < HV; v++) for (let u = 0; u < HU; u++) { let sum = 0, n = 0; for (let a = -1; a <= 1; a++) for (let d = -1; d <= 1; d++) { const r = v + a < 0 || v + a >= HV ? 0 : was[(v + a) * HU + (u + d + HU) % HU]; if (r) { sum += r; n++; } } reach[v * HU + u] = n ? sum / n : 0.07; } }
const reachAt = (u, v) => { const u0 = Math.floor(u - 0.5), v0 = Math.floor(v - 0.5), fu = u - 0.5 - u0, fv = v - 0.5 - v0, at = (a, d) => reach[Math.max(0, Math.min(HV - 1, d)) * HU + (a + HU) % HU]; return (at(u0, v0) * (1 - fu) + at(u0 + 1, v0) * fu) * (1 - fv) + (at(u0, v0 + 1) * (1 - fu) + at(u0 + 1, v0 + 1) * fu) * fv; };
const egg = (x, y, z) => { const down = y < 0 ? 0.080 - 0.030 * Math.max(0, Math.min(1, z * 1.4 + 0.3)) : CLOUD.up; return 1 / Math.hypot(x / CLOUD.wide, y / down, z / CLOUD.long); };
for (let i = 0; i < nv; i++) { if (sec[i] === 7) continue; const [x, y, z] = from(i), r = Math.hypot(x, y, z) || 1, d = [x / r, y / r, z / r], far = egg(...d) * (1 - 0.6 * Math.max(0, 1 - r / reachAt(...polar(...d)))), to = far * (1 - REAL) + r * GROW * REAL; pos[i * 3] = CLOUD.x + d[0] * to; pos[i * 3 + 1] = CLOUD.y + d[1] * to; pos[i * 3 + 2] = CLOUD.z + d[2] * to; }
// The normals of the new surface.
const nor = new Float64Array(nv * 3), nt = ni / 3, area = new Float64Array(nt), P = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
const same = new Map(), rep = new Uint32Array(nv); for (let i = 0; i < nv; i++) { const k = [q[i * 3], q[i * 3 + 1], q[i * 3 + 2]].join(); if (!same.has(k)) same.set(k, i); rep[i] = same.get(k); }
let total = 0;
for (let t = 0; t < nt; t++) { const [i, j, k] = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]], [A, B, C] = [P(i), P(j), P(k)], u = B.map((v, n) => v - A[n]), w = C.map((v, n) => v - A[n]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  for (const one of [i, j, k]) for (let m = 0; m < 3; m++) nor[rep[one] * 3 + m] += n[m]; area[t] = total += sec[i] === 7 ? 0 : Math.hypot(...n); }
const normal = (i) => { const n = [0, 1, 2].map((m) => nor[rep[i] * 3 + m]), l = Math.hypot(...n) || 1; return n.map((v) => v / l); };
// The dots, coarse to fine.
const MOST = Number(process.env.MOST || 26000), dots = [], CELL = 0.012, grid = new Map(), cellOf = (p) => p.map((v) => Math.floor(v / CELL));
const free = (p, r, n) => { const [x, y, z] = cellOf(p), s = Math.ceil(r / CELL); for (let a = -s; a <= s; a++) for (let d = -s; d <= s; d++) for (let f = -s; f <= s; f++) for (const one of grid.get(`${x + a},${y + d},${z + f}`) || []) if (Math.hypot(p[0] - one.p[0], p[1] - one.p[1], p[2] - one.p[2]) < r && one.n[0] * n[0] + one.n[1] * n[1] + one.n[2] * n[2] > -0.2) return false; return true; };
const pick = () => { const want = rnd() * total; let lo = 0, hi = nt - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (area[m] < want) lo = m + 1; else hi = m; } let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const at = [idx[lo * 3], idx[lo * 3 + 1], idx[lo * 3 + 2]], mix = (f) => [0, 1, 2].map((m) => f(at[0])[m] * (1 - u - v) + f(at[1])[m] * u + f(at[2])[m] * v); const n = mix(normal), l = Math.hypot(...n) || 1; return { p: mix(P), n: n.map((x) => x / l), s: sec[at[0]], o: (ao[at[0]] * (1 - u - v) + ao[at[1]] * u + ao[at[2]] * v) / 255 }; };
for (let r = 0.011; dots.length < MOST && r > 0.0012; r *= 0.94) { let miss = 0; while (miss < 2600 && dots.length < MOST) { const one = pick(); if (one.o < 0.44 && one.s < 5) { miss++; continue; } /* the bottom of a fold stays empty: that is the line you see between two folds */ if (!free(one.p, r, one.n)) { miss++; continue; } miss = 0; dots.push(one); const k = cellOf(one.p).join(); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(one); } if (dots.length) console.log(r.toFixed(5), dots.length); }
const nd = dots.length, box = [0, 1, 2].map((m) => { let lo = 9, hi = -9; for (let i = 0; i < nv; i++) { lo = Math.min(lo, pos[i * 3 + m]); hi = Math.max(hi, pos[i * 3 + m]); } return [lo, hi]; }), mid = box.map(([lo, hi]) => (lo + hi) / 2), size = Math.max(...box.map(([lo, hi]) => (hi - lo) / 2));
const head = Buffer.alloc(32); head.write('BRN2'); [nv, ni, nd].forEach((v, i) => head.writeUInt32LE(v, 4 + i * 4)); mid.forEach((v, i) => head.writeFloatLE(v, 16 + i * 4)); head.writeFloatLE(size, 28);
const q16 = (list) => Int16Array.from(list, (v, i) => Math.round((v - mid[i % 3]) / size * 32767)), bytes = (a) => Buffer.from(a.buffer), n8 = (list) => Int8Array.from(list, (v) => Math.round(v * 127));
const flat = (key) => dots.flatMap((one) => one[key]);
fs.writeFileSync(path.join(__dirname, '../public/models/brain-dots.bin'), Buffer.concat([head, bytes(q16(pos)), bytes(q16(flat('p'))), bytes(idx), bytes(n8(Array.from({ length: nv }, (_, i) => normal(i)).flat())), bytes(n8(flat('n'))), bytes(sec), bytes(ao), bytes(Uint8Array.from(dots, (one) => one.s)), bytes(Uint8Array.from(dots, (one) => Math.round(one.o * 255)))]));
console.log(nv, ni / 3, nd, box);

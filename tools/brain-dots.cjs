// Makes public/models/brain-dust.bin from tools/brain-source.bin (BodyParts3D, CC BY-SA 2.1 Japan): the brain a little
// larger and rounder than a real one, so it fills the head, and the dust it is drawn with. Each part is an island with an empty
// strip around it (Marcus, 22 Dec: the space between the parts must be wider than any space inside one). The dots come in an order
// where any first share of them is spread as evenly, so a small brain draws fewer. Every kind of note
// lies in one direction (Marcus, 26 Dec): what is in the middle has both sides (Projects in front, Thoughts at the back, Body
// underneath), everything else one side only. The shapes are one half of the brain and its mirror image. The hippocampus (Memories) is
// drawn here, deep inside the left half. Run: node tools/brain-dots.cjs (minutes). The file: "BRN4", counts (points, corners, dots), middle and size, then the surface (place, normal, part, how open it lies) and the
// dots (the same, the part with its kind times 16). The parts are numbered as in brain3d.js.
const fs = require('fs'), path = require('path');
const buf = fs.readFileSync(path.join(__dirname, 'brain-source.bin')), b = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), dv = new DataView(b);
let nv = dv.getUint32(4, true), ni = dv.getUint32(8, true); const c = [12, 16, 20].map((o) => dv.getFloat32(o, true)), e = dv.getFloat32(24, true);
let o = 28;
let q = new Int16Array(b.slice(o, o += nv * 6)), idx = new Uint16Array(b.slice(o, o += ni * 2)); o += nv * 3;
let sec = new Uint8Array(b.slice(o, o += nv)), ao = new Uint8Array(b.slice(o, o += nv));
let pos = Float64Array.from(q, (v, i) => v / 32767 * e + c[i % 3]);
// The zones while they are made: 0 front, 1 top (motor and parietal), 2 the back in the middle (precuneus and what lies under it), 4 below
// (temporal), 6 cerebellum, 7 stem. What was the limbic part belongs to the zone it lies in.
for (let i = 0; i < nv; i++) { const was = sec[i]; sec[i] = was === 2 && pos[i * 3 + 2] < -0.058 && Math.abs(pos[i * 3]) < 0.040 ? 2 : [0, 1, 1, 2, 4, 5, 6, 7][was]; }
{ const shore = []; for (let i = 0; i < nv; i++) if ([0, 1, 2, 4].includes(sec[i])) shore.push(i); const own = sec.slice(); for (let i = 0; i < nv; i++) if (sec[i] === 5) { let best = 9; for (const k of shore) { const far = (pos[i * 3] - pos[k * 3]) ** 2 + (pos[i * 3 + 1] - pos[k * 3 + 1]) ** 2 + (pos[i * 3 + 2] - pos[k * 3 + 2]) ** 2; if (far < best) { best = far; own[i] = sec[k]; } } } sec = own; }
// The half on the person's left (x above 0), and the same half mirrored.
{ const kept = new Map(), from = [], tri = []; for (let t = 0; t < ni; t += 3) { const at = [idx[t], idx[t + 1], idx[t + 2]]; if (!at.some((i) => pos[i * 3] > 0)) continue; for (const i of at) { if (!kept.has(i)) { kept.set(i, from.length); from.push(i); } tri.push(kept.get(i)); } }
  const n = from.length, both = (list) => list.concat(list), xyz = from.map((i) => [Math.max(0, pos[i * 3]), pos[i * 3 + 1], pos[i * 3 + 2]]);
  pos = Float64Array.from([...xyz, ...xyz.map(([x, y, z]) => [-x, y, z])].flat()); q = Int32Array.from(pos, (v) => Math.round(v * 1e6)); sec = Uint8Array.from(both(from.map((i) => sec[i]))); ao = Uint8Array.from(both(from.map((i) => ao[i])));
  const mirrored = []; for (let t = 0; t < tri.length; t += 3) mirrored.push(tri[t] + n, tri[t + 2] + n, tri[t + 1] + n); idx = Uint16Array.from([...tri, ...mirrored]); nv = n * 2; ni = idx.length; if (nv > 65535) throw new Error('too many points'); }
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
const nor = new Float64Array(nv * 3), nt = ni / 3, area = new Float64Array(nt), P = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
const same = new Map(), rep = new Uint32Array(nv); for (let i = 0; i < nv; i++) { const k = [q[i * 3], q[i * 3 + 1], q[i * 3 + 2]].join(); if (!same.has(k)) same.set(k, i); rep[i] = same.get(k); }
let total = 0;
for (let t = 0; t < nt; t++) { const [i, j, k] = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]], [A, B, C] = [P(i), P(j), P(k)], u = B.map((v, n) => v - A[n]), w = C.map((v, n) => v - A[n]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  for (const one of [i, j, k]) for (let m = 0; m < 3; m++) nor[rep[one] * 3 + m] += n[m]; area[t] = total += sec[i] === 7 ? 0 : Math.hypot(...n); }
const normal = (i) => { const n = [0, 1, 2].map((m) => nor[rep[i] * 3 + m]), l = Math.hypot(...n) || 1; return n.map((v) => v / l); };
// Only what you can see from outside gets dust: how far out the surface lies in every direction, on a fine map. The walls deep in a
// fold and between the two halves stay empty, so all the dots go where they count.
const MU = 150, MV = 75, out = new Float64Array(MU * MV), mapAt = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return Math.min(MV - 1, (Math.acos(Math.max(-1, Math.min(1, y / l))) / Math.PI * MV) | 0) * MU + (((Math.atan2(x, z) / Math.PI * 0.5 + 0.5) * MU) | 0) % MU; };
for (let i = 0; i < nv; i++) { if (sec[i] === 7) continue; const at = from(i), k = mapAt(...at); out[k] = Math.max(out[k], Math.hypot(...at)); }
for (let round = 0; round < 2; round++) { const was = out.slice(); for (let v = 0; v < MV; v++) for (let u = 0; u < MU; u++) { let most = 0; for (let a = -1; a <= 1; a++) for (let d = -1; d <= 1; d++) most = Math.max(most, was[Math.max(0, Math.min(MV - 1, v + a)) * MU + (u + d + MU) % MU]); out[v * MU + u] = most; } }
const under = (p) => { const at = [p[0] - CLOUD.x, p[1] - CLOUD.y, p[2] - CLOUD.z]; return out[mapAt(...at)] - Math.hypot(...at); }, DEEP = Number(process.env.DEEP || 0.0085);
const outer = (p, n) => under(p) < DEEP && (n[0] * (p[0] - CLOUD.x) + n[1] * (p[1] - CLOUD.y) + n[2] * (p[2] - CLOUD.z)) > 0;
// Each part is an island: its edge evened out (a majority of the neighbours decides), and an empty strip between it and the next.
const MIX = 0.0085, GAP = Number(process.env.GAP || 0.0046), OWN = 5, near = new Map(), key3 = (p, c2) => p.map((v) => Math.floor(v / c2)).join();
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
const MOST = Number(process.env.MOST || 66000), dots = [], CELL = 0.006, grid = new Map(), cellOf = (p) => p.map((v) => Math.floor(v / CELL));
const free = (p, r, n) => { const [x, y, z] = cellOf(p), s = Math.ceil(r / CELL); for (let a = -s; a <= s; a++) for (let d = -s; d <= s; d++) for (let f = -s; f <= s; f++) for (const one of grid.get(`${x + a},${y + d},${z + f}`) || []) if (Math.hypot(p[0] - one.p[0], p[1] - one.p[1], p[2] - one.p[2]) < r && one.n[0] * n[0] + one.n[1] * n[1] + one.n[2] * n[2] > -0.2) return false; return true; };
const pick = () => { const want = rnd() * total; let lo = 0, hi = nt - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (area[m] < want) lo = m + 1; else hi = m; } let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const at = [idx[lo * 3], idx[lo * 3 + 1], idx[lo * 3 + 2]], mix = (f) => [0, 1, 2].map((m) => f(at[0])[m] * (1 - u - v) + f(at[1])[m] * u + f(at[2])[m] * v); const n = mix(normal), l = Math.hypot(...n) || 1; return { p: mix(P), n: n.map((x) => x / l), s: isle[at[0]], o: (ao[at[0]] * (1 - u - v) + ao[at[1]] * u + ao[at[2]] * v) / 255, k: 0 }; };
const island = (one) => { if (one.s >= OWN && one.s !== 6) return true; if (!outer(one.p, one.n) || (one.s !== 6 && one.p[1] > 0.8 && Math.abs(one.p[0]) < 0.0022)) return false; const far = edgeOf(one.p, one.s); if (far < GAP) return false; if (far < GAP + 0.0016) one.k = 1; return true; };
for (let r = 0.009; dots.length < MOST && r > 0.0004; r *= 0.93) { let miss = 0; while (miss < 2600 && dots.length < MOST) { const one = pick(); if (rnd() > Math.max(0.16, Math.min(1, (one.o - 0.34) / 0.3)) * (one.s === OWN ? 0.12 : 1) || !free(one.p, r * (0.55 + 0.9 * rnd()) * (one.s === OWN ? 1.7 : 1), one.n) || !island(one)) { miss++; continue; } miss = 0; dots.push(one); const k = cellOf(one.p).join(); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(one); } }
// The threads: fine lines of dots along the shoulders of the folds, where the surface is as open as LEVEL.
const threads = [], LEVEL = 0.60, STEP = 0.00062; let left = 0;
for (let t = 0; t < nt; t++) { const at = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]]; if (isle[at[0]] >= OWN) continue; const cut = []; for (let e2 = 0; e2 < 3; e2++) { const a = at[e2], d = at[(e2 + 1) % 3], oa = ao[a] / 255 - LEVEL, od = ao[d] / 255 - LEVEL; if (oa * od < 0) { const f = oa / (oa - od), A = P(a), B = P(d), na = normal(a), nb = normal(d); cut.push([A.map((v, m) => v + (B[m] - v) * f), na.map((v, m) => v + (nb[m] - v) * f)]); } } if (cut.length !== 2) continue; const long = Math.hypot(...cut[0][0].map((v, m) => v - cut[1][0][m])); for (left += long; left > 0; left -= STEP) { const f = rnd(), one = { p: cut[0][0].map((v, m) => v + (cut[1][0][m] - v) * f), n: cut[0][1].map((v, m) => v + (cut[1][1][m] - v) * f), s: isle[at[0]], o: LEVEL, k: 2 }; if (island(one)) { one.k = 2; threads.push(one); } } }
const kept = threads.filter(() => rnd() < Math.min(1, 15000 / threads.length)); console.log('dust', dots.length, 'threads', threads.length, 'kept', kept.length, 'by part', [0, 1, 2, 3, 4, 5, 6].map((s) => dots.filter((one) => one.s === s).length).join(' '));
/* mixed in evenly, so any first share of the dots has its share of threads */
{ const all = dots.map((one, i) => [i / dots.length, one]).concat(kept.map((one) => [rnd(), one])).sort((a, d) => a[0] - d[0]).map((one) => one[1]); dots.length = 0; for (const one of all) dots.push(one); }
// The hippocampus: a curved horn on the left, where what you have lived is kept (the right one keeps places), thick in front, at temple height.
const HORN = { points: [], tri: [], dots: [] };
{ const mid2 = (t) => [0.024 + 0.013 * Math.sin(Math.PI * t * 0.75) - Math.max(0, t - 0.6) * 0.028, 0.786 + 0.004 * t + 0.016 * t ** 3, 0.020 - 0.052 * t], at = (t, a, side) => { const m = mid2(t), r = (0.0075 - 0.004 * t) * Math.min(1, Math.sqrt(Math.min(t, 1 - t) * 9 + 0.02)), n = [Math.cos(a), Math.sin(a), 0]; return { p: [side * (m[0] + r * n[0]), m[1] + r * 0.8 * n[1], m[2]], n: [side * n[0], n[1], 0] }; };
  const L = 26, R = 14; for (const side of [1]) { const base = HORN.points.length; for (let i = 0; i <= L; i++) for (let k = 0; k < R; k++) HORN.points.push(at(i / L, k / R * Math.PI * 2, side)); for (let i = 0; i < L; i++) for (let k = 0; k < R; k++) { const a = base + i * R + k, d = base + i * R + (k + 1) % R; HORN.tri.push(a, d, a + R, d, d + R, a + R); }
    for (let i = 0; i < 1500; i++) HORN.dots.push({ ...at(rnd(), rnd() * Math.PI * 2, side), s: 7, o: 0.62 + 0.3 * rnd(), k: 0 }); } }
{ const all = dots.map((one, i) => [i / dots.length, one]).concat(HORN.dots.map((one) => [rnd(), one])).sort((a, d) => a[0] - d[0]).map((one) => one[1]); dots.length = 0; for (const one of all) dots.push(one); }
// The numbers of brain3d.js: a zone in the middle is one part, any other is one part a side.
const partOf = (s, x) => (s === 0 ? 0 : s === 2 ? 5 : s === 1 ? (x > 0 ? 1 : 2) : s === 4 ? (x > 0 ? 3 : 4) : s === 7 ? 8 : s);
const half = nv / 2, normals = Array.from({ length: nv }, (_, i) => normal(i)).concat(HORN.points.map((one) => one.n));
for (const one of dots) if (one.s !== 7) one.s = partOf(one.s, one.p[0]);
sec = Uint8Array.from([...Array.from({ length: nv }, (_, i) => partOf(isle[i], i < half ? 1 : -1)), ...HORN.points.map(() => 7)]); ao = Uint8Array.from([...ao, ...HORN.points.map(() => 220)]);
idx = Uint16Array.from([...idx, ...HORN.tri.map((i) => i + nv)]); pos = Float64Array.from([...pos, ...HORN.points.flatMap((one) => one.p)]); nv += HORN.points.length; ni = idx.length;
const nd = dots.length, box = [0, 1, 2].map((m) => { let lo = 9, hi = -9; for (let i = 0; i < nv; i++) { lo = Math.min(lo, pos[i * 3 + m]); hi = Math.max(hi, pos[i * 3 + m]); } return [lo, hi]; }), mid = box.map(([lo, hi]) => (lo + hi) / 2), size = Math.max(...box.map(([lo, hi]) => (hi - lo) / 2));
const head = Buffer.alloc(32); head.write('BRN4'); [nv, ni, nd].forEach((v, i) => head.writeUInt32LE(v, 4 + i * 4)); mid.forEach((v, i) => head.writeFloatLE(v, 16 + i * 4)); head.writeFloatLE(size, 28);
const q16 = (list) => Int16Array.from(list, (v, i) => Math.round((v - mid[i % 3]) / size * 32767)), bytes = (a) => Buffer.from(a.buffer), n8 = (list) => Int8Array.from(list, (v) => Math.round(v * 127));
const flat = (key) => dots.flatMap((one) => one[key]);
fs.writeFileSync(process.env.OUT || path.join(__dirname, '../public/models/brain-dust.bin'), Buffer.concat([head, bytes(q16(pos)), bytes(q16(flat('p'))), bytes(idx), bytes(n8(normals.flat())), bytes(n8(flat('n'))), bytes(sec), bytes(ao), bytes(Uint8Array.from(dots, (one) => one.s + 16 * one.k)), bytes(Uint8Array.from(dots, (one) => Math.round(one.o * 255)))]));
console.log(nv, ni / 3, nd, box);

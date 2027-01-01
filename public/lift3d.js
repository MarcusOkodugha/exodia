// The deadlift (Marcus, 30 Dec: "take the code that we already have … make it move into this position", "I wanted the style to not
// change at all"): the figure of body3d.js itself, its own points turned at its own joints until it stands with the bar just
// under the knees. body3d.js loads this only when the mode is on (Developer list) and draws it with all it already has: colours,
// fibres, light, lines, brain. Here: the pose (posed, worked out in this same file as a worker), and the bar, bent as far as its load bends it.
/* on: on its way up, the bar just under the knees. top: locked out, standing with the bar at the thighs (Marcus, 30 Dec: "make one when I'm standing up with the deadlift locked out"). */
const POSES = { on: {fing: [[[-0.209, -0.3305, -0.2629], [-0.1867, 0.0005, 0.2208], [0.1858, -0.1066, -0.2947]], [[-0.449, -0.1992, -0.0852], [-1.2005, -0.2076, 0.3318], [-0.4224, 0.1365, 0.1521]], [[-0.3665, -0.0509, 0.0156], [-1.5813, -0.058, 0.2434], [-0.3917, 0.0203, 0.0596]], [[-0.3204, 0.0302, 0.0725], [-1.1867, 0.0408, 0.1135], [-0.6713, 0.0531, 0.046]], [[-0.1362, 0.1274, 0.1864], [-0.8063, 0.1592, 0.0149], [-0.8645, 0.0572, -0.0019]]], wri: [0.2232, 0.0501, 0.1343], pro: -1.8923, irot: -1.2217, gir: [0.004, -0.014, 0.02], nec: [-0.2967, 0, 0], spi: [0.1571, 0, 0], elb: [0.172, 0.1562, 0.1071], sho: [-1.0481, -0.2843, 0.0229], ank: [-0.0524, 0, 0], kne: [0.8901, 0, 0], hip: [-1.7716, 0, 0.0698], pel: [0.9338, 0, 0], org: [0, -0.765, 0.2805], bar: [0, 0.4091, 0.0939]},
  top: {toe: 0.09, fing: [[[-0.2185, -0.3395, -0.2515], [-0.1793, -0.0004, 0.2149], [0.1925, -0.1095, -0.3038]], [[-0.503, -0.2118, -0.072], [-1.1758, -0.1979, 0.3298], [-0.4539, 0.1345, 0.1543]], [[-0.413, -0.0558, 0.02], [-1.5695, -0.058, 0.241], [-0.4105, 0.0193, 0.0612]], [[-0.3579, 0.0287, 0.0725], [-1.1906, 0.038, 0.1109], [-0.6672, 0.0507, 0.0448]], [[-0.1647, 0.1301, 0.1833], [-0.8396, 0.1616, 0.0101], [-0.8397, 0.0495, -0.008]]], wri: [-0.0365, 0.0289, 0.2097], pro: -1.5171, irot: -1.3963, gir: [0.002, -0.012, 0.014], nec: [0.1047, 0, 0], spi: [-0.0349, 0, 0], elb: [0.172, 0.2094, 0.1011], sho: [-0.1857, -0.0992, -0.06], ank: [0, 0, 0], kne: [0, 0, 0], hip: [0.0087, 0, 0], pel: [-0.0087, 0, 0], org: [0, -0.9, -0.045], bar: [0, 0.7967, 0.1128]} };
const HIP = [0.085, 0.03, -0.005], KNEE = [0.088, -0.425, -0.03], ANK = [0.088, -0.835, -0.045], SHO = [0.170, 0.548, -0.035], ELB = [0.232, 0.285, -0.035], WRI = [0.268, 0.004, 0.010], FLOOR = -0.9;
const FINGERS = [[[0.284, -0.004, 0.016], [0.304, -0.022, 0.029], [0.3315, -0.0465, 0.0445], [0.3432, -0.0732, 0.0585], [0.3516, -0.0934, 0.0711]],
  [[0.293, -0.032, 0.023], [0.3135, -0.092, 0.0355], [0.3265, -0.129, 0.0535], [0.3345, -0.1457, 0.072], [0.3362, -0.1566, 0.0865]],
  [[0.282, -0.034, 0.02], [0.2905, -0.0905, 0.0355], [0.2973, -0.1315, 0.0615], [0.3012, -0.156, 0.081], [0.303, -0.1659, 0.0962]],
  [[0.271, -0.034, 0.021], [0.2695, -0.086, 0.035], [0.2712, -0.1255, 0.059], [0.2725, -0.1475, 0.0805], [0.273, -0.1539, 0.0952]],
  [[0.261, -0.032, 0.025], [0.2517, -0.079, 0.0385], [0.2468, -0.111, 0.0568], [0.2435, -0.129, 0.0705], [0.2427, -0.1407, 0.082]]];
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/* a turn: about which line through which point, how far */
const turn = (piv, rv) => { const a = Math.hypot(...rv); return { piv, a, n: a > 1e-9 ? rv.map((x) => x / a) : [1, 0, 0] }; };
const along = (a, b, angle) => unit(sub(b, a)).map((x) => x * angle);
/* the pose that is being worked out: every function below asks for one by name first */
let Q = POSES.on, T = null, SEAT = 0; const turns = {};
const stand = (name) => { const which = POSES[name] ? name : 'on'; Q = POSES[which]; SEAT = which === 'on' ? 0.46 : 0; T = turns[which] ||= joints(); };
const joints = () => ({
  fing: FINGERS.map((ray, k) => [0, 1, 2].map((j) => turn(ray[j + 1], Q.fing[k][j]))), wri: turn(WRI, Q.wri), pro: turn(ELB, along(ELB, WRI, Q.pro)), elb: turn(ELB, Q.elb), irot: turn(SHO, along(SHO, ELB, Q.irot)), sho: turn(SHO, Q.sho),
  toe: turn(ANK, [0, -(Q.toe || 0), 0]), ank: turn(ANK, Q.ank), kne: turn(KNEE, Q.kne), hip: turn(HIP, Q.hip), nec: turn([0, 0.665, -0.045], Q.nec), pel: turn([0, 0.03, -0.005], Q.pel),
  spi: [[0.10, 0.24], [0.24, 0.38], [0.38, 0.52]].map(([a, b]) => ({ a, b, by: turn([0, (a + b) / 2, -0.055], Q.spi.map((x) => x / 3)) })) });
const by = (p, t, w) => { if (w < 1e-6 || t.a < 1e-9) return; const { piv, n } = t, a = t.a * w, c = Math.cos(a), s = Math.sin(a), x = p[0] - piv[0], y = p[1] - piv[1], z = p[2] - piv[2], d = (n[0] * x + n[1] * y + n[2] * z) * (1 - c);
  p[0] = piv[0] + x * c + (n[1] * z - n[2] * y) * s + n[0] * d; p[1] = piv[1] + y * c + (n[2] * x - n[0] * z) * s + n[1] * d; p[2] = piv[2] + z * c + (n[0] * y - n[1] * x) * s + n[2] * d; };
/* where a finger's joints fold: a slanted plane at each knuckle */
const KNUCKLE = FINGERS.map((ray, k) => [0, 1, 2].map((j) => ({ at: ray[j + 1], n: unit(unit(sub(ray[j + 1], ray[j])).map((x, i) => x + unit(sub(ray[j + 2], ray[j + 1]))[i])), t: k === 0 && j === 0 ? 0.014 : 0.007 })));
const near = (r, a, b) => { const d = sub(b, a), e = sub(r, a), t = Math.min(1, Math.max(0, dot(e, d) / dot(d, d))); return Math.hypot(e[0] - d[0] * t, e[1] - d[1] * t, e[2] - d[2] * t); };
const fingerOf = (r) => { let best = 9, at = 0; FINGERS.forEach((ray, k) => { for (let j = 0; j < 4; j++) { const d = near(r, ray[j], ray[j + 1]); if (d < best) { best = d; at = k; } } }); return at; };
/* what a muscle is hung on, from its name */
const kindOf = (name) => { const is = (...list) => list.some((x) => name.includes(x)); return { ctx: is('context'), skin: is('context_skin'),
  arm: is('biceps', 'brachialis', 'brachioradialis', 'forearm', 'hand_muscles', 'triceps') && !is('biceps_femoris'), long: is('triceps_long'), bi: is('biceps') && !is('triceps', 'femoris'), delt: is('delt') && !is('deltoid_x'), pec: is('pec_major'), lat: is('upper_lats', 'teres_major', 'rotator_cuff'),
  trunk: is('obliques', 'rectus_abdominis', 'transverse_abdominis', 'erector_spinae', 'lower_lats', 'upper_lats', 'serratus_anterior', 'lower_traps'), add: is('adductors'), glute: is('glute_max'), flex: is('hip_flexors'), nape: is('mid_traps', 'rhomboids'), trap: is('upper_traps'), fore: is('forearm', 'brachioradialis') }; };
/* one point of the right half, from where it stands to where it is in the lift. arm, fi: whether it hangs on the arm and on which finger */
const move = (x0, y0, z0, k, arm, fi, p) => { let x = x0, y = y0, z = z0;
  /* the sinews lie close at the wrist, under the skin of the hand */
  const slim = k.fore ? 1 - 0.13 * ss(0.09, 0, y) : k.skin && arm && y > -0.4 ? 1 - 0.17 * ss(-0.035, 0.002, y) : 1;
  if (slim < 1) { const t = (y - ELB[1]) / (WRI[1] - ELB[1]), cx = ELB[0] + t * (WRI[0] - ELB[0]), cz = ELB[2] + t * (WRI[2] - ELB[2]); x = cx + (x - cx) * slim; z = cz + (z - cz) * slim; }
  p[0] = x; p[1] = y; p[2] = z;
  if (arm && y < 0.02) { const f = KNUCKLE[fi], w = f.map((j) => ss(-j.t, j.t, (x - j.at[0]) * j.n[0] + (y - j.at[1]) * j.n[1] + (z - j.at[2]) * j.n[2])); if (w[0] > 0) for (let j = 2; j >= 0; j--) by(p, T.fing[fi][j], w[j]); }
  let sho = arm ? 1 : 0;
  if (k.nerve) sho = arm ? ss(0.60, 0.50, y) : 0; else if (k.long) sho = ss(0.555, 0.49, y); else if (k.bi) sho = ss(0.60, 0.52, y); else if (k.delt) sho = ss(-0.03, 0.09, SHO[1] + 0.045 - y + 0.55 * (x - SHO[0])); else if (k.pec) sho = ss(0.125, 0.215, x) * 0.95; else if (k.lat) sho = ss(0.125, 0.20, x) * 0.9;
  const gir = y > 0.3 ? Math.max(sho, ss(0.03, 0.15, x) * ss(0.33, 0.5, y) * ss(0.76, 0.62, y)) : sho;
  if (arm) { by(p, T.wri, ss(0.018, -0.022, y)); by(p, T.pro, Math.min(1, Math.max(0, (0.262 - y) / 0.252)) ** 1.3 /* the bellies by the elbow stay long and smooth, the sinews below them take most of the turn */); by(p, T.elb, ss(0.325, 0.25, y)); by(p, T.irot, ss(0.56, 0.33, y)); }
  by(p, T.sho, sho); p[0] += gir * Q.gir[0]; p[1] += gir * Q.gir[1]; p[2] += gir * Q.gir[2];
  let hip = 0;
  if (!arm) { hip = k.trunk ? 0 : k.add ? ss(0.02, -0.10, y) : k.glute ? ss(0.10, -0.12, y) : k.flex ? ss(0.07, -0.07, y) : ss(0.085, -0.095, y - (-0.01 + 0.02 * ss(0.02, -0.08, z)));
    by(p, T.toe, ss(-0.50, -0.84, y)); by(p, T.ank, ss(-0.80, -0.86, y)); by(p, T.kne, ss(-0.36, -0.49, y));
    /* Behind a bent hip the seat is pulled long, and so it gets flat: without this the glutes stood out with nearly twice their size (Marcus, 30 Dec: "way too big").
       Their surface stays about what it is standing (measured), only the bend pulls it long. */
    const back = ss(0.02, -0.07, z); if (back > 0) { const mid = ss(0.15, 0.01, y) * ss(-0.24, -0.05, y), f = 1 - SEAT * mid * back; p[1] = HIP[1] + (p[1] - HIP[1]) * (1 - (1 - f) * 0.5); p[2] = HIP[2] + (p[2] - HIP[2]) * f; p[0] *= 1 - 0.08 * mid * back; }
    by(p, T.hip, hip);
    by(p, T.nec, k.trap ? ss(0.62, 0.76, y) * 0.8 : k.nape ? 0 : ss(0.60, 0.74, y + 0.8 * Math.max(0, z + 0.01) /* the chin and jaw go with the head, all of them */)); }
  for (const { a, b, by: t } of T.spi) by(p, t, arm ? 1 : hip > 0 && y <= 0.1 ? 0 : ss(a, b, y));
  by(p, T.pel, 1); p[0] -= Q.org[0]; p[1] += FLOOR - Q.org[1]; p[2] -= Q.org[2]; };
/* All points and the way they face. A direction is found by moving two points beside it along: right wherever something bends. */
export const posed = ({ pos, nor, lift, pid, names, how }) => { stand(how); const n = pid.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), L = lift.slice(), kinds = names.map(kindOf), a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0], e = 5e-4;
  for (let i = 0; i < n; i++) { const o = i * 3, side = pos[o] < 0 ? -1 : 1, x = pos[o] * side, y = pos[o + 1], z = pos[o + 2], u = nor[o] * side, v = nor[o + 1], w = nor[o + 2], k = kinds[pid[i]], arm = k.arm || (k.ctx && x > 0.19 && y < 0.35 && y > -0.3), fi = arm && y < 0.02 ? fingerOf([x, y, z]) : 0;
    move(x, y, z, k, arm, fi, a);
    /* two directions along the skin */
    let tx, ty, tz; if (Math.abs(v) < 0.8) { const l = Math.hypot(u, w) || 1; tx = w / l; ty = 0; tz = -u / l; } else { const l = Math.hypot(v, w) || 1; tx = 0; ty = -w / l; tz = v / l; }
    const sx = v * tz - w * ty, sy = w * tx - u * tz, sz = u * ty - v * tx;
    move(x + tx * e, y + ty * e, z + tz * e, k, arm, fi, b); move(x + sx * e, y + sy * e, z + sz * e, k, arm, fi, c);
    const bx = b[0] - a[0], by1 = b[1] - a[1], bz = b[2] - a[2], cx = c[0] - a[0], cy = c[1] - a[1], cz = c[2] - a[2]; let nx = by1 * cz - bz * cy, ny = bz * cx - bx * cz, nz = bx * cy - by1 * cx; const l = Math.hypot(nx, ny, nz) || 1;
    P[o] = a[0] * side; P[o + 1] = a[1]; P[o + 2] = a[2]; N[o] = nx / l * side; N[o + 1] = ny / l; N[o + 2] = nz / l;
    if (k.fore) L[i] *= 0.7 * ss(-0.03, 0.09, y); }
  return { P, N, L }; };
const HEAD = kindOf('body_context');
/* a point of the head, the spine or the brain: where it goes in the lift */
export const spineAt = (x, y, z, how) => { stand(how); const p = [0, 0, 0]; move(Math.abs(x), y, z, { ...HEAD, ctx: false }, false, 0, p); if (x < 0) p[0] = -p[0]; return p; };
/* a nerve on its way out of the spine: down the arm from the shoulder, or down the leg */
const NERVE = { ...HEAD, ctx: false, nerve: true };
export const nerveAt = (x, y, z, how) => { stand(how); const a = Math.abs(x), arm = y > -0.3 && y < 0.6 && a > 0.135 + Math.max(0, 0.548 - y) * 0.12, p = [0, 0, 0]; move(a, y, z, NERVE, arm, arm && y < 0.02 ? fingerOf([a, y, z]) : 0, p); if (x < 0) p[0] = -p[0]; return p; };
/* the whole head goes as one piece, and what is in it with it */
export const headMatrix = (THREE, how) => { const o = spineAt(0, 0.8, 0, how), y = spineAt(0, 0.9, 0, how), z = spineAt(0, 0.8, 0.1, how), Y = sub(y, o).map((v) => v * 10), Z = sub(z, o).map((v) => v * 10), m = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...Y), new THREE.Vector3(...Z)); m.setPosition(new THREE.Vector3(0, o[1] - 0.8 * Y[1], o[2] - 0.8 * Y[2])); return m; };
export const GRIP = Object.fromEntries(Object.entries(POSES).map(([name, { bar }]) => [name, [0.24, bar[1] + FLOOR, bar[2]]]));

// ---------- the bar ----------
// In metres, true to size. The bar is a Texas Deadlift Bar (Marcus, 1 Jan: "Have it be a Texas deadlift bar. So have that end cap"), by its maker's own numbers
// (texaspowerbars.com): 2350 long, 27 thick, 1435 between the collars, 394 to load; each collar 63 wide, the knurl ends 203 before it, one ring, none in the
// middle, the sleeves held by two roll pins and their caps sunk in the end (garage-gyms.com, measured). Bare steel shaft, chrome sleeves, one of the ways it is sold.
// The plates after Eleiko's numbers (Marcus, 31 Dec: "It needs to be absolutely perfectly correct. Width of the plates and everything"), those in his photos (Sport
// Training): 450 across, the 20 is 49 thick and the 15 is 40. Six of 20 and one of 15 a side: 290 kg, and 60 mm of the sleeve stays free. It hangs from the two
// hands and bends as steel does under that load, half as much again so that you see it (Marcus, 30 Dec: "great amount of bar bend").
const THICK = { 20: 0.049, 15: 0.040, 10: 0.030, 5: 0.026, 2.5: 0.019, 1.25: 0.013 }, WIDE = 0.225, ACROSS = { 5: 0.114, 2.5: 0.095, 1.25: 0.080 }, /* the small ones about as large as such plates are, and with their number as the large ones (Marcus, 1 Jan: "What is this new plate?": they were smooth discs) */ MIDDLE = { 2.5: 2840, 1.25: 2980 }, /* twice how far a number stands from the middle (things/marks.json), 2680 on all others */
  /* what stands on each side of a 20 kg bar, the heaviest first, as far as it has room: 290 is six of 20 and one of 15 */
  loaded = (kg) => { const list = []; let left = (kg - 20) / 2, room = 0.394; for (const one of [20, 15, 10, 5, 2.5, 1.25]) while (left >= one - 0.01 && room >= THICK[one]) { list.push(one); left -= one; room -= THICK[one] + 0.0002; } return list; }, SHAFT = 0.7175, COLLAR = 0.781, SLEEVE = 1.175, ROUND = 0.0135;
export const HALF = SLEEVE;
/* worked out off the screen's thread, as the figure is (Marcus, 1 Jan: "less lag"): 0.2 s of work on a computer, and it fell in the middle of the lifts */
export const barParts = (THREE, grip, marks, all = 290) => { const EACH = loaded(all), E = 205e9, I = Math.PI / 64 * (2 * ROUND) ** 4, load = (all - 20) / 2 * 9.81, at = COLLAR + (all === 290 ? 0.167 : EACH.reduce((sum, kg) => sum + THICK[kg], 0) / 2), STEP = 0.005, drop = [0], lean = [0];
  for (let x = 0, s = 0, y = 0; x < SHAFT; x += STEP) { s += 1.5 * load * (x < grip ? at - grip : at - x) / (E * I) * STEP; y += s * STEP; drop.push(y); lean.push(s); }
  const last = drop.length - 1, low = drop[Math.round(grip / STEP)], down = (x) => { const k = x / STEP, i = Math.min(last - 1, Math.floor(k)); return (x >= SHAFT ? drop[last] + (x - SHAFT) * Math.tan(lean[last]) : drop[i] + (drop[i + 1] - drop[i]) * (k - i)) - low; };
  const pos = [], nor = [], tone = [], round = [], grip3 = []; /* round: which way the lathe went, for the light on turned steel */
  const tri = (m, ...v) => { const p = v.map((q) => new THREE.Vector3(...q).applyMatrix4(m)), n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize(); return [p, n]; };
  const put = (p, n, t, way = null, cut = null) => { for (let i = 0; i < 3; i++) { pos.push(p[i].x, p[i].y, p[i].z); const q = Array.isArray(n) ? n[i] : n; nor.push(q.x, q.y, q.z); tone.push(t); const w = way ? way[i] : null; round.push(w ? w.x : 0, w ? w.y : 0, w ? w.z : 0); grip3.push(cut ? cut[i][0] : 0, cut ? cut[i][1] : 0); } };
  /* turned on a lathe: a line of [radius, along] points; every corner of it stays a sharp edge */
  const lathe = (m, line, seg, t) => { const nm = new THREE.Matrix3().getNormalMatrix(m); for (let j = 1; j < line.length; j++) { const [r0, z0] = line[j - 1], [r1, z1] = line[j], l = Math.hypot(r1 - r0, z1 - z0) || 1, nr = (z1 - z0) / l, nz = -(r1 - r0) / l;
      for (let i = 0; i < seg; i++) { const a = i / seg * 2 * Math.PI, b = (i + 1) / seg * 2 * Math.PI, P = (r, q, z) => new THREE.Vector3(z, r * Math.cos(q), r * Math.sin(q)).applyMatrix4(m), N = (q) => new THREE.Vector3(nz, nr * Math.cos(q), nr * Math.sin(q)).applyMatrix3(nm).normalize(), A = P(r0, a, z0), B = P(r1, a, z1), C = P(r1, b, z1), D = P(r0, b, z0), na = N(a), nb = N(b), W = (q) => new THREE.Vector3(0, -Math.sin(q), Math.cos(q)).applyMatrix3(nm).normalize(), wa = W(a), wb = W(b);
        put([A, C, B], [na, nb, na], t, [wa, wb, wa]); put([A, D, C], [na, nb, nb], t, [wa, wb, wb]); } } };
  /* the outside of a plate, turned on a lathe: round edges, and for every point where it is round the plate and from edge to edge (the grooves, body3d.js) */
  const outside = (m, h, R, c, no) => { const nm = new THREE.Matrix3().getNormalMatrix(m), line = []; for (let k = 0; k <= 5; k++) { const a = k / 5 * Math.PI / 2; line.push([R - c + c * Math.sin(a), -h + c - c * Math.cos(a), Math.sin(a), -Math.cos(a)]); } for (let k = 5; k >= 0; k--) { const a = k / 5 * Math.PI / 2; line.push([R - c + c * Math.sin(a), h - c + c * Math.cos(a), Math.sin(a), Math.cos(a)]); }
    const SEG = 160; for (let j = 1; j < line.length; j++) for (let i = 0; i < SEG; i++) { const a = i / SEG * 2 * Math.PI, b = (i + 1) / SEG * 2 * Math.PI, one = ([r, z, u, w], q) => [new THREE.Vector3(z, r * Math.cos(q), r * Math.sin(q)).applyMatrix4(m), new THREE.Vector3(w, u * Math.cos(q), u * Math.sin(q)).applyMatrix3(nm).normalize(), new THREE.Vector3(0, -Math.sin(q), Math.cos(q)).applyMatrix3(nm).normalize(), [q * R + no * 2, z / h]];
      const A = one(line[j - 1], a), B = one(line[j], a), C = one(line[j], b), D = one(line[j - 1], b); for (const t of [[A, C, B], [A, D, C]]) put(t.map((q) => q[0]), t.map((q) => q[1]), 5, t.map((q) => q[2]), t.map((q) => q[3])); } };
  /* one of the four spokes of the cross, its long top edges broken by the mill */
  const spoke = (m, from, to, low, high, half, turnBy) => { const e = 0.0013, side = [[half, low], [half, high - e], [half - e, high], [-half + e, high], [-half, high - e], [-half, low]], c = Math.cos(turnBy), s = Math.sin(turnBy), at = ([w, x], r) => new THREE.Vector3(x, r * c - w * s, r * s + w * c).applyMatrix4(m), way = new THREE.Vector3(0, c, s).transformDirection(m);
    for (let k = 1; k < side.length; k++) { const [a, b] = [side[k - 1], side[k]], A = at(a, from), B = at(b, from), C = at(b, to), D = at(a, to), n = new THREE.Vector3(), wide = b[0] - a[0], tall = b[1] - a[1]; n.set(-wide, -tall * s, tall * c).transformDirection(m); for (const t of [[A, B, C], [A, C, D]]) put(t, n, k === 3 ? 0.98 : k === 2 || k === 4 ? 1.3 : 0.55, [way, way, way]); } };
  /* a turned surface that is round all over: [radius, along] points, the light running on from one to the next */
  const curve = (m, line, seg, t) => { const nm = new THREE.Matrix3().getNormalMatrix(m), way = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
    for (let j = 1; j < line.length; j++) for (let i = 0; i < seg; i++) { const a = i / seg * 2 * Math.PI, b = (i + 1) / seg * 2 * Math.PI, one = (k, q) => [new THREE.Vector3(line[k][1], line[k][0] * Math.cos(q), line[k][0] * Math.sin(q)).applyMatrix4(m), new THREE.Vector3(way[k][1], way[k][0] * Math.cos(q), way[k][0] * Math.sin(q)).applyMatrix3(nm).normalize(), new THREE.Vector3(0, -Math.sin(q), Math.cos(q)).applyMatrix3(nm).normalize()], A = one(j - 1, a), B = one(j, a), C = one(j, b), D = one(j - 1, b); for (const q of [[A, C, B], [A, D, C]]) put(q.map((v) => v[0]), q.map((v) => v[1]), t, q.map((v) => v[2])); } };
  /* Exodia, the weight and the hand: outlines (things/marks.json) made 7.5 mm thick, their edges broken, as the letters of the Wrapped's plate */
  /* As on a real plate you read them from the rim while it rolls: the hand at the bottom stands on its head, and so does the 20 on the far side (Marcus, 31 Dec: "if you roll them, the text still makes sense") */
  const raised = (m, kg, floor, size = 1, tall = 0.0075) => { for (const [edge, ...holes] of [...marks.all, ...(marks[kg] || [])]) { const hand = edge[1] < -800, right = edge[0] > 0, number = Math.abs(edge[1]) < 500 && Math.abs(edge[0]) > 700, far = number && new THREE.Vector3(0, 0, right ? -1 : 1).transformDirection(m).z < 0, over = hand || far, ox = far ? (right ? 1 : -1) * (MIDDLE[kg] || 2680) : 0, oy = hand ? -2940 : 0;
      const path = (row) => { const v = []; for (let i = 0; i < row.length; i += 2) v.push(over ? new THREE.Vector2((ox - row[i]) / 1e4 * size, (oy - row[i + 1]) / 1e4 * size) : new THREE.Vector2(row[i] / 1e4 * size, row[i + 1] / 1e4 * size)); return v; }, shape = new THREE.Shape(path(edge)); shape.holes = holes.map((row) => new THREE.Path(path(row)));
      const geo = new THREE.ExtrudeGeometry(shape, { depth: tall - 0.0009 * Math.sqrt(size), bevelEnabled: true, bevelThickness: 0.0009 * Math.sqrt(size), bevelSize: 0.0008 * size, bevelOffset: -0.0008 * size, bevelSegments: 1, curveSegments: 1 }), p = geo.getAttribute('position').array; for (let i = 0; i < p.length; i += 9) { const v = [0, 3, 6].map((k) => new THREE.Vector3(floor + p[i + k + 2], p[i + k + 1], -p[i + k])), n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize(), low = Math.min(v[0].x, v[1].x, v[2].x) - floor; if (n.x < -0.2 || low < -0.0005) continue; n.transformDirection(m); for (const q of v) q.applyMatrix4(m); put(v, n, low > tall - 0.0003 * size ? 4 : low > tall - 0.0015 * size ? 1.3 : 0.3); } geo.dispose(); } };
  /* The plate of the Wrapped, the one he loves (Marcus, 31 Dec: "this plate, the shine and everything looks awesome. Just put the text that we had and the logo and we're
     done"): the same deep dish, measure for measure as tools/things/dish.py renders it: the rim 8 thick, the smooth turned floor far down, the cross of four spokes 9 wide,
     the tall hub. It stands on the sleeve with its deep side to +x (m turns it). open: that side is seen. */
  let count = 0;
  const plate = (m, kg, open) => { const h = THICK[kg] / 2, R = ACROSS[kg] || WIDE, small = ACROSS[kg], k = R / WIDE, ri = R - (small ? 0.0055 : 0.008), floor = small ? h - Math.min(0.012, h * 1.1) : -h + 0.014, c = small ? 0.0016 : 0.0022, f = small ? 0.003 : 0.007, hub = small ? 0.032 : 0.0455, g = small ? 0.002 : 0.006, e = hub - 0.0005, d = small ? 0.030 : 0.0425; /* a small one is the same dish, only its hub can't shrink with it: the sleeve goes through */
    lathe(m, [[0.0255, -h], [R - c, -h]], 96, 0.5); outside(m, h, R, c, count++);
    if (!open) { lathe(m, [[R - c, h], [0.0255, h]], 96, 0.4); return; }
    lathe(m, [[R - c, h], [ri + c * 0.7, h]], 160, 1); lathe(m, [[ri + c * 0.7, h], [ri, h - c * 0.7]], 160, 1.25);
    const foot = (r0, side, size) => [0, 1, 2, 3, 4, 5, 6].map((k) => { const a = k / 6 * Math.PI / 2; return [r0 - side * size * (1 - Math.cos(a)), floor + size * (1 - Math.sin(a))]; }); /* the curve where a wall comes up out of the floor */
    curve(m, [[ri, h - c * 0.7], [ri, floor + f * 1.6], ...foot(ri, 1, f)], 160, 0.86);
    { const SEG = 128, in0 = hub + g, out0 = ri - f, uv = (v) => [-v.z / R, v.y / R], n = new THREE.Vector3(1, 0, 0).transformDirection(m), at = (q, a) => new THREE.Vector3(floor, q * Math.cos(a), q * Math.sin(a)), way = (a) => new THREE.Vector3(0, -Math.sin(a), Math.cos(a)).transformDirection(m); for (let i = 0; i < SEG; i++) for (let k = 0; k < 4; k++) { const a = i / SEG * 2 * Math.PI, b = (i + 1) / SEG * 2 * Math.PI, r0 = in0 + (out0 - in0) * k / 4, r1 = in0 + (out0 - in0) * (k + 1) / 4, A = at(r0, a), B = at(r1, a), C = at(r1, b), D = at(r0, b), wa = way(a), wb = way(b); for (const [t, w] of [[[A, B, C], [wa, wa, wb]], [[A, C, D], [wa, wb, wb]]]) put(t.map((v) => v.clone().applyMatrix4(m)), n, 3, w, t.map(uv)); } }
    for (let i = 0; i < 4; i++) spoke(m, hub - 0.0055, ri + 0.001, floor - 0.001, h - (small ? 0.0015 : 0.003), small ? 0.0028 : 0.0045, Math.PI / 4 + i * Math.PI / 2);
    curve(m, [...foot(hub, -1, g).reverse(), [hub, floor + g * 1.5], [e, h - 0.0025]], 96, 0.86); lathe(m, [[e, h - 0.0025], [d, h]], 96, 1.25); lathe(m, [[d, h], [0.0275, h]], 96, 1); lathe(m, [[0.0275, h], [0.0255, h - 0.002]], 96, 0.8); lathe(m, [[0.0255, h - 0.002], [0.0255, -h]], 48, 0.05);
    if (small) raised(m, kg, floor, k, (h - floor) * 0.72); else raised(m, kg, floor); };
  /* the shaft, bent */
  const SEG = 48, LONG = 120, line = []; for (let i = 0; i <= LONG; i++) line.push(-SHAFT + i / LONG * 2 * SHAFT);
  for (let i = 0; i < LONG; i++) for (let k = 0; k < SEG; k++) { const Pn = (x, a) => { const s = Math.sign(x) * lean[Math.min(last, Math.round(Math.abs(x) / STEP))], n = new THREE.Vector3(Math.sin(s) * Math.cos(a), Math.cos(s) * Math.cos(a), Math.sin(a)); return [new THREE.Vector3(x, -down(Math.abs(x)), 0).addScaledVector(n, ROUND), n, new THREE.Vector3(-Math.sin(s) * Math.sin(a), -Math.cos(s) * Math.sin(a), Math.cos(a)), [a * ROUND, x]]; };
    const a = k / SEG * 2 * Math.PI, b = (k + 1) / SEG * 2 * Math.PI, A = Pn(line[i], a), B = Pn(line[i + 1], a), C = Pn(line[i + 1], b), D = Pn(line[i], b); for (const q of [[A, C, B], [A, D, C]]) put(q.map((v) => v[0]), q.map((v) => v[1]), 2, q.map((v) => v[2]), q.map((v) => v[3])); }
  for (const side of [1, -1]) { const m = new THREE.Matrix4().makeRotationZ(-side * lean[last]); m.setPosition(side * SHAFT, -down(SHAFT), 0); const out = m.clone().multiply(new THREE.Matrix4().makeRotationY(side > 0 ? 0 : Math.PI)); /* +x is out from here, on both sides */
    /* Where the shaft goes into the sleeve, as on Marcus's own photos of a loaded bar (31 Dec: "Stop making stuff up and look how it actually looks"):
       the dark shaft goes straight into one plain, wide, bright collar, and that stands flat against the plate's hub. */
    const end = SLEEVE - SHAFT, wide = COLLAR - SHAFT - 0.0008, CHROME = 6, round = (r, z, by, from, to, n = 5) => Array.from({ length: n + 1 }, (_, k) => { const a = (from + (to - from) * k / n) * Math.PI / 2; return [r + by * Math.cos(a), z + by * Math.sin(a)]; }); /* a round edge, in quarters of a circle */
    lathe(out, [[0.0137, 0.003], [0.0158, 0.003]], 48, 0.03); lathe(out, [[0.0158, 0.003], [0.0158, 0.0006], [0.0166, 0]], 48, 0.2); lathe(out, [[0.0166, 0], [0.0335, 0]], 96, CHROME); curve(out, [...round(0.0335, 0.003, 0.003, -1, 0), ...round(0.0335, wide - 0.003, 0.003, 0, 1)], 96, CHROME); lathe(out, [[0.0335, wide], [0.0249, wide]], 64, 0.1);
    /* The other end: the sleeve comes out of the last plate, its lip rounded, and the cap sits a little down in it, as on a Texas bar; the two roll pins that
       hold it go in from the side, one over the other. */
    const cap = end - 0.0055; curve(out, [[0.0249, wide], [0.0249, end - 0.0022], ...round(0.0227, end - 0.0022, 0.0022, 0.2, 1)], 96, CHROME); lathe(out, [[0.0227, end], [0.0207, end]], 96, CHROME); curve(out, [[0.0207, end], [0.0203, end - 0.0002], [0.0200, end - 0.001]], 96, 1.3); lathe(out, [[0.0200, end - 0.001], [0.0200, cap - 0.001]], 96, 0.3);
    lathe(out, [[0.0200, cap - 0.001], [0.0191, cap - 0.001]], 96, 0.05); lathe(out, [[0.0191, cap - 0.001], [0.0191, cap]], 96, 0.5); curve(out, [[0.0191, cap], [0.0187, cap + 0.0007], [0.0180, cap + 0.0009]], 96, 1.3);
    { const R = 0.018, N = 96, ring = (q, a) => new THREE.Vector3(cap + 0.0009, q * Math.cos(a), q * Math.sin(a)).applyMatrix4(out), face = new THREE.Vector3(1, 0, 0).transformDirection(out), way = (a) => new THREE.Vector3(0, -Math.sin(a), Math.cos(a)).transformDirection(out); for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, b = (i + 1) / N * 2 * Math.PI, at = (q, c) => [q * Math.cos(c), q * Math.sin(c)]; for (const q of [[[0.0004, a], [R, a], [R, b]], [[0.0004, a], [R, b], [0.0004, b]]]) put(q.map(([l, c]) => ring(l, c)), face, 7, q.map(([, c]) => way(c)), q.map(([l, c]) => at(l, c))); } } /* the cap's face, turned on a lathe (body3d.js) */
    for (const turnTo of [0.9, 0.9 + Math.PI]) { const pin = out.clone().multiply(new THREE.Matrix4().makeRotationX(turnTo)).multiply(new THREE.Matrix4().makeTranslation(end - 0.017, 0, 0)).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)); lathe(pin, [[0.0032, 0.02492], [0.0024, 0.02494]], 24, 0.05); lathe(pin, [[0.0024, 0.02496], [0.0011, 0.02504]], 24, 1); lathe(pin, [[0.0011, 0.02504], [0, 0.02504]], 24, 0.1); }
    let x = COLLAR - SHAFT; EACH.forEach((kg, i) => { const h = THICK[kg]; const m2 = out.clone().multiply(new THREE.Matrix4().makeTranslation(x + h / 2, 0, 0)); if (i === 0) plate(m2.multiply(new THREE.Matrix4().makeRotationY(Math.PI)), kg, true); else plate(m2, kg, EACH.slice(i + 1).every((one) => ACROSS[one])); /* behind a small one you see the last large one's face */ x += h + 0.0002; }); }
  return Object.fromEntries(Object.entries({ position: pos, normal: nor, aCut: grip3, aRound: round, aTone: tone }).map(([name, list]) => [name, Float32Array.from(list)])); };
export const makeBar = (THREE, material, made) => { const geo = new THREE.BufferGeometry(); for (const name in made) geo.setAttribute(name, new THREE.BufferAttribute(made[name], made[name].length / (made.aTone.length))); const mesh = new THREE.Mesh(geo, material); mesh.frustumCulled = false; return mesh; };

if (typeof document === 'undefined' && typeof self !== 'undefined' && typeof self.postMessage === 'function') self.onmessage = async ({ data }) => { try { if (data.bar) { const { three, grip, marks, kg } = data.bar, made = barParts(await import(three), grip, marks, kg); self.postMessage({ key: data.key, made }, Object.values(made).map((one) => one.buffer)); return; } const { P, N, L } = posed(data); self.postMessage({ key: data.key, P, N, L }, [P.buffer, N.buffer, L.buffer]); } catch (error) { self.postMessage({ key: data.key, error: String(error?.message || error) }); } };

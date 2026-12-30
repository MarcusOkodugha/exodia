// The deadlift (Marcus, 30 Dec: "take the code that we already have … make it move into this position", "I wanted the style to not
// change at all"): the figure of body3d.js itself, its own points turned at its own joints until it stands with the bar just
// under the knees. body3d.js loads this only when the mode is on (Developer list) and draws it with all it already has: colours,
// fibres, light, lines, brain. Here: the pose (posed, worked out in this same file as a worker), and the bar, bent as far as its load bends it.
const Q = {fing: [[[-0.0275, -0.2915, -0.3029], [-0.0196, 0.1225, 0.3367], [0.5458, 0.0359, -0.304]], [[-0.1194, 0.0251, 0.0058], [-0.836, 0.1758, 0.0406], [-0.7677, 0.1615, 0.0373]], [[-0.3753, 0.079, 0.0182], [-1.4672, 0.3086, 0.0712], [-0.6312, 0.1328, 0.0306]], [[-0.3412, 0.0718, 0.0166], [-1.2283, 0.2584, 0.0596], [-0.5459, 0.1148, 0.0265]], [[-0.0853, 0.0179, 0.0041], [-1.0407, 0.2189, 0.0505], [-0.6312, 0.1328, 0.0306]]], wri: [0.1405, 0.1065, 0.4608], pro: -2.8487, irot: -0.2618, gir: [0.004, -0.014, 0.02], nec: [-0.4887, 0.0, 0.0], spi: [0.1571, 0.0, 0.0], elb: [0.1382, 0.0326, 0.0929], sho: [-1.0596, -0.1205, -0.0], ank: [-0.0524, 0.0, 0.0], kne: [0.8901, 0.0, 0.0], hip: [-1.7807, 0.0, 0.0698], pel: [0.9429, 0.0, 0.0], org: [0.0, -0.765, 0.2805], bar: [0.0, 0.4158, 0.094]};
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
const SEAT = 0.46;
const T = {
  fing: FINGERS.map((ray, k) => [0, 1, 2].map((j) => turn(ray[j + 1], Q.fing[k][j]))), wri: turn(WRI, Q.wri), pro: turn(ELB, along(ELB, WRI, Q.pro)), elb: turn(ELB, Q.elb), irot: turn(SHO, along(SHO, ELB, Q.irot)), sho: turn(SHO, Q.sho),
  ank: turn(ANK, Q.ank), kne: turn(KNEE, Q.kne), hip: turn(HIP, Q.hip), nec: turn([0, 0.665, -0.045], Q.nec), pel: turn([0, 0.03, -0.005], Q.pel),
  spi: [[0.10, 0.24], [0.24, 0.38], [0.38, 0.52]].map(([a, b]) => ({ a, b, by: turn([0, (a + b) / 2, -0.055], Q.spi.map((x) => x / 3)) })) };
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
  if (arm) { by(p, T.wri, ss(0.018, -0.022, y)); by(p, T.pro, Math.min(1, Math.max(0, (0.262 - y) / 0.252))); by(p, T.elb, ss(0.325, 0.25, y)); by(p, T.irot, ss(0.56, 0.33, y)); }
  by(p, T.sho, sho); p[0] += gir * Q.gir[0]; p[1] += gir * Q.gir[1]; p[2] += gir * Q.gir[2];
  let hip = 0;
  if (!arm) { hip = k.trunk ? 0 : k.add ? ss(0.02, -0.10, y) : k.glute ? ss(0.10, -0.12, y) : k.flex ? ss(0.07, -0.07, y) : ss(0.085, -0.095, y - (-0.01 + 0.02 * ss(0.02, -0.08, z)));
    by(p, T.ank, ss(-0.80, -0.86, y)); by(p, T.kne, ss(-0.36, -0.49, y));
    /* Behind a bent hip the seat is pulled long, and so it gets flat: without this the glutes stood out with nearly twice their size (Marcus, 30 Dec: "way too big").
       Their surface stays about what it is standing (measured), only the bend pulls it long. */
    const back = ss(0.02, -0.07, z); if (back > 0) { const mid = ss(0.15, 0.01, y) * ss(-0.24, -0.05, y), f = 1 - SEAT * mid * back; p[1] = HIP[1] + (p[1] - HIP[1]) * (1 - (1 - f) * 0.5); p[2] = HIP[2] + (p[2] - HIP[2]) * f; p[0] *= 1 - 0.08 * mid * back; }
    by(p, T.hip, hip);
    by(p, T.nec, k.trap ? ss(0.62, 0.76, y) * 0.8 : k.nape ? 0 : ss(0.60, 0.74, y + 0.8 * Math.max(0, z + 0.01) /* the chin and jaw go with the head, all of them */)); }
  for (const { a, b, by: t } of T.spi) by(p, t, arm ? 1 : hip > 0 && y <= 0.1 ? 0 : ss(a, b, y));
  by(p, T.pel, 1); p[0] -= Q.org[0]; p[1] += FLOOR - Q.org[1]; p[2] -= Q.org[2]; };
/* All points and the way they face. A direction is found by moving two points beside it along: right wherever something bends. */
export const posed = ({ pos, nor, lift, pid, names }) => { const n = pid.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), L = lift.slice(), kinds = names.map(kindOf), a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0], e = 5e-4;
  for (let i = 0; i < n; i++) { const o = i * 3, side = pos[o] < 0 ? -1 : 1, x = pos[o] * side, y = pos[o + 1], z = pos[o + 2], u = nor[o] * side, v = nor[o + 1], w = nor[o + 2], k = kinds[pid[i]], arm = k.arm || (k.ctx && x > 0.19 && y < 0.35 && y > -0.3), fi = arm && y < 0.02 ? fingerOf([x, y, z]) : 0;
    move(x, y, z, k, arm, fi, a);
    /* two directions along the skin */
    let tx, ty, tz; if (Math.abs(v) < 0.8) { const l = Math.hypot(u, w) || 1; tx = w / l; ty = 0; tz = -u / l; } else { const l = Math.hypot(v, w) || 1; tx = 0; ty = -w / l; tz = v / l; }
    const sx = v * tz - w * ty, sy = w * tx - u * tz, sz = u * ty - v * tx;
    move(x + tx * e, y + ty * e, z + tz * e, k, arm, fi, b); move(x + sx * e, y + sy * e, z + sz * e, k, arm, fi, c);
    const bx = b[0] - a[0], by1 = b[1] - a[1], bz = b[2] - a[2], cx = c[0] - a[0], cy = c[1] - a[1], cz = c[2] - a[2]; let nx = by1 * cz - bz * cy, ny = bz * cx - bx * cz, nz = bx * cy - by1 * cx; const l = Math.hypot(nx, ny, nz) || 1;
    P[o] = a[0] * side; P[o + 1] = a[1]; P[o + 2] = a[2]; N[o] = nx / l * side; N[o + 1] = ny / l; N[o + 2] = nz / l;
    if (k.fore) L[i] *= ss(-0.03, 0.09, y); }
  return { P, N, L }; };
const HEAD = kindOf('body_context');
/* a point of the head, the spine or the brain: where it goes in the lift */
export const spineAt = (x, y, z) => { const p = [0, 0, 0]; move(Math.abs(x), y, z, { ...HEAD, ctx: false }, false, 0, p); if (x < 0) p[0] = -p[0]; return p; };
/* a nerve on its way out of the spine: down the arm from the shoulder, or down the leg */
const NERVE = { ...HEAD, ctx: false, nerve: true };
export const nerveAt = (x, y, z) => { const a = Math.abs(x), arm = y > -0.3 && y < 0.6 && a > 0.135 + Math.max(0, 0.548 - y) * 0.12, p = [0, 0, 0]; move(a, y, z, NERVE, arm, arm && y < 0.02 ? fingerOf([a, y, z]) : 0, p); if (x < 0) p[0] = -p[0]; return p; };
/* the whole head goes as one piece, and what is in it with it */
export const headMatrix = (THREE) => { const o = spineAt(0, 0.8, 0), y = spineAt(0, 0.9, 0), z = spineAt(0, 0.8, 0.1), Y = sub(y, o).map((v) => v * 10), Z = sub(z, o).map((v) => v * 10), m = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...Y), new THREE.Vector3(...Z)); m.setPosition(new THREE.Vector3(0, o[1] - 0.8 * Y[1], o[2] - 0.8 * Y[2])); return m; };
export const GRIP = [0.275, Q.bar[1] + FLOOR, Q.bar[2]];

// ---------- the bar ----------
// In metres, true to size: a 28.5 mm bar of 20 kg, six plates of 20 and one of 15 a side: 290 kg. It hangs from the two hands and bends as steel
// does under that load, half as much again so that you see it (Marcus, 30 Dec: "great amount of bar bend").
const EACH = [20, 20, 20, 20, 20, 20, 15], THICK = { 20: 0.0545, 15: 0.031 }, WIDE = 0.225, SHAFT = 0.655, COLLAR = 0.685, SLEEVE = 1.10;
/* the letters on Exodia's plates: Archivo Black (OFL), as on the pictures of them in things/plate.webp */
const LETTERS = { 
  E: [722, 'M74 688L669 688L669 523L295 523L295 428L615 428L615 270L295 270L295 165L676 165L676 0L74 0Z'],
  X: [778, 'M778 0L510 0L383 214L379 214L252 0L4 0L250 364L28 688L295 688L399 512L403 512L508 688L755 688L532 363Z'],
  O: [833, 'M788 344Q788 170 691 79Q594 -12 416 -12Q238 -12 142 78Q45 169 45 344Q45 519 142 610Q238 700 416 700Q594 700 691 609Q788 518 788 344ZM271 376L271 312Q271 239 308 196Q345 153 416 153Q487 153 524 196Q562 239 562 312L562 376Q562 449 524 492Q487 535 416 535Q345 535 308 492Q271 449 271 376Z'],
  D: [778, 'M733 344Q733 0 372 0L74 0L74 688L372 688Q733 688 733 344ZM295 165L368 165Q507 165 507 314L507 374Q507 523 368 523L295 523Z'],
  I: [389, 'M84 0L84 688L305 688L305 0Z'],
  A: [778, 'M535 0L506 97L265 97L236 0L10 0L261 688L518 688L769 0ZM311 251L460 251L388 496L384 496Z'],
  "2": [667, 'M611 493Q611 435 582 388Q553 341 509 305Q465 269 388 217Q345 189 318 169L619 169L619 0L49 0L49 48Q49 101 74 142Q98 184 145 226Q193 268 283 340Q355 397 384 427Q413 457 413 486Q413 517 392 538Q370 559 327 559Q282 559 256 533Q230 507 230 465L230 445L52 445Q51 453 51 467Q51 575 126 638Q202 700 346 700Q427 700 486 674Q546 649 578 602Q611 555 611 493Z'],
  "0": [667, 'M626 344Q626 171 560 80Q495 -12 334 -12Q172 -12 106 80Q41 171 41 344Q41 517 106 608Q172 700 334 700Q495 700 560 608Q626 517 626 344ZM238 394L238 295Q238 203 260 163Q282 123 334 123Q386 123 407 163Q428 203 428 295L428 394Q428 486 407 526Q386 565 334 565Q282 565 260 525Q238 485 238 394Z'],
  "1": [667, 'M624 154L624 0L105 0L105 154L268 154L268 465L105 465L105 581Q172 585 255 616Q338 648 400 689L467 689L467 154Z'],
  "5": [667, 'M247 518L239 414Q239 416 259 428Q279 439 312 449Q345 459 386 459Q496 459 560 396Q625 334 625 225Q625 159 590 105Q555 51 491 20Q427 -12 343 -12Q196 -12 118 51Q39 114 39 222L215 222Q215 181 243 154Q271 126 322 126Q373 126 400 154Q428 183 428 228Q428 274 400 302Q373 331 323 331Q285 331 266 318Q246 306 238 295Q229 284 227 281L69 303L98 688L574 688L574 518Z']  };
const shapesOf = (THREE, text) => { const { ShapePath } = THREE; let x = 0; const out = []; for (const ch of text) { const [wide, d] = LETTERS[ch], path = new ShapePath(); for (const [, op, nums] of d.matchAll(/([MLQZ])([^MLQZ]*)/g)) { const v = nums.trim().split(/ /).map(Number); if (op === 'M') path.moveTo(v[0] + x, v[1]); if (op === 'L') path.lineTo(v[0] + x, v[1]); if (op === 'Q') path.quadraticCurveTo(v[0] + x, v[1], v[2] + x, v[3]); }
    out.push(...path.toShapes(false)); x += wide + 25; } return { shapes: out, wide: x - 25 }; };
export const HALF = SLEEVE;
export const makeBar = (THREE, material, grip) => { const E = 205e9, I = Math.PI / 64 * 0.0285 ** 4, load = 135 * 9.81, at = COLLAR + 0.19, STEP = 0.005, drop = [0], lean = [0];
  for (let x = 0, s = 0, y = 0; x < SHAFT; x += STEP) { s += 1.5 * load * (x < grip ? at - grip : at - x) / (E * I) * STEP; y += s * STEP; drop.push(y); lean.push(s); }
  const last = drop.length - 1, low = drop[Math.round(grip / STEP)], down = (x) => { const k = x / STEP, i = Math.min(last - 1, Math.floor(k)); return (x >= SHAFT ? drop[last] + (x - SHAFT) * Math.tan(lean[last]) : drop[i] + (drop[i + 1] - drop[i]) * (k - i)) - low; };
  const group = new THREE.Group(), pos = [], nor = [], tone = [], round = []; /* round: which way the lathe went, for the light on turned steel */
  const tri = (m, ...v) => { const p = v.map((q) => new THREE.Vector3(...q).applyMatrix4(m)), n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize(); return [p, n]; };
  const put = (p, n, t, way = null) => { for (let i = 0; i < 3; i++) { pos.push(p[i].x, p[i].y, p[i].z); const q = Array.isArray(n) ? n[i] : n; nor.push(q.x, q.y, q.z); tone.push(t); const w = way ? way[i] : null; round.push(w ? w.x : 0, w ? w.y : 0, w ? w.z : 0); } };
  /* turned on a lathe: a line of [radius, along] points; every corner of it stays a sharp edge */
  const lathe = (m, line, seg, t) => { const nm = new THREE.Matrix3().getNormalMatrix(m); for (let j = 1; j < line.length; j++) { const [r0, z0] = line[j - 1], [r1, z1] = line[j], l = Math.hypot(r1 - r0, z1 - z0) || 1, nr = (z1 - z0) / l, nz = -(r1 - r0) / l;
      for (let i = 0; i < seg; i++) { const a = i / seg * 2 * Math.PI, b = (i + 1) / seg * 2 * Math.PI, P = (r, q, z) => new THREE.Vector3(z, r * Math.cos(q), r * Math.sin(q)).applyMatrix4(m), N = (q) => new THREE.Vector3(nz, nr * Math.cos(q), nr * Math.sin(q)).applyMatrix3(nm).normalize(), A = P(r0, a, z0), B = P(r1, a, z1), C = P(r1, b, z1), D = P(r0, b, z0), na = N(a), nb = N(b), W = (q) => new THREE.Vector3(0, -Math.sin(q), Math.cos(q)).applyMatrix3(nm).normalize(), wa = W(a), wb = W(b);
        put([A, C, B], [na, nb, na], t, [wa, wb, wa]); put([A, D, C], [na, nb, nb], t, [wa, wb, wb]); } } };
  const box = (m, [x0, y0, z0], [x1, y1, z1], t) => { const c = (i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0]; for (const [a, b, d, e] of [[0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6]]) for (const f of [[a, b, d], [a, d, e]]) put(...tri(m, ...f.map(c)), t); };
  /* a word cast on the plate, bent along the rim: r how far out, cap how tall, wide the whole word */
  const word = (m, text, r, turned, cap, wide, floor, top) => { const { shapes, wide: w } = shapesOf(THREE, text), geo = new THREE.ExtrudeGeometry(shapes, { depth: 1, bevelEnabled: false, curveSegments: 5 }), p = geo.getAttribute('position');
    const V = (i) => { const h = (p.getX(i) / w - 0.5) * wide / r + turned, q = r + (p.getY(i) / 688 - 0.5) * cap; return [floor + (top - floor) * p.getZ(i), q * Math.cos(h), -q * Math.sin(h)]; };
    for (let i = 0; i < p.count; i += 3) { const [v, n] = tri(m, V(i), V(i + 1), V(i + 2)), flat = Math.abs(p.getZ(i) - p.getZ(i + 1)) + Math.abs(p.getZ(i) - p.getZ(i + 2)) < 1e-6; put(v, n, flat ? 1.1 : 0.12); } geo.dispose(); };
  /* A plate stands on the sleeve with its face to +x (m turns it). open: this face is seen, so it has its dish, hub, spokes and letters */
  const plate = (m, kg, open) => { const h = THICK[kg] / 2, R = WIDE, rim = R - 0.008, deep = Math.min(0.022, h * 1.1), floor = h - deep, c = 0.0007;
    lathe(m, [[0.0255, -h], [R - c, -h]], 96, 0.5); lathe(m, [[R - c, -h], [R, -h + c]], 128, 0); lathe(m, [[R, -h + c], [R, h - c]], 128, 0.8); lathe(m, [[R, h - c], [R - c, h]], 128, open ? 1 : 0); /* a dark line between two plates, a bright one round the face */
    if (!open) { lathe(m, [[R - c, h], [0.0255, h]], 96, 0.6); return; }
    lathe(m, [[R - c, h], [rim, h], [rim, floor]], 128, 1); lathe(m, [[rim, floor], [0.05, floor]], 128, 0.32); lathe(m, [[0.05, floor], [0.045, h], [0.0255, h], [0.0255, -h]], 64, 0.85);
    for (let i = 0; i < 4; i++) box(m.clone().multiply(new THREE.Matrix4().makeRotationX(Math.PI / 4 + i * Math.PI / 2)), [floor, 0.044, -0.0045], [h - 0.004, rim, 0.0045], 0.8);
    for (const t of [0, Math.PI]) word(m, 'EXODIA', 0.176, t, 0.043, 0.212, floor, h - 0.002); for (const t of [Math.PI / 2, -Math.PI / 2]) word(m, String(kg), 0.134, t, 0.062, 0.104, floor, h - 0.002); };
  /* the shaft, bent */
  const SEG = 24, line = []; for (let i = 0; i <= 80; i++) line.push(-SHAFT + i / 80 * 2 * SHAFT);
  for (let i = 0; i < 80; i++) for (let k = 0; k < SEG; k++) { const Pn = (x, a) => { const s = Math.sign(x) * lean[Math.min(last, Math.round(Math.abs(x) / STEP))], n = new THREE.Vector3(Math.sin(s) * Math.cos(a), Math.cos(s) * Math.cos(a), Math.sin(a)); return [new THREE.Vector3(x, -down(Math.abs(x)), 0).addScaledVector(n, 0.01425), n]; };
    const a = k / SEG * 2 * Math.PI, b = (k + 1) / SEG * 2 * Math.PI, [A, na] = Pn(line[i], a), [B, nb] = Pn(line[i + 1], a), [C, nc] = Pn(line[i + 1], b), [D, nd] = Pn(line[i], b); put([A, C, B], [na, nc, nb], 0.8); put([A, D, C], [na, nd, nc], 0.8); }
  for (const side of [1, -1]) { const m = new THREE.Matrix4().makeRotationZ(-side * lean[last]); m.setPosition(side * SHAFT, -down(SHAFT), 0); const out = m.clone().multiply(new THREE.Matrix4().makeRotationY(side > 0 ? 0 : Math.PI)); /* +x is out from here, on both sides */
    lathe(out, [[0.0143, 0], [0.036, 0], [0.036, COLLAR - SHAFT], [0.0249, COLLAR - SHAFT], [0.0249, SLEEVE - SHAFT], [0, SLEEVE - SHAFT]], 48, 0.85);
    let x = COLLAR - SHAFT; EACH.forEach((kg, i) => { const h = THICK[kg]; const m2 = out.clone().multiply(new THREE.Matrix4().makeTranslation(x + h / 2, 0, 0)); if (i === 0) plate(m2.multiply(new THREE.Matrix4().makeRotationY(Math.PI)), kg, true); else plate(m2, kg, i === EACH.length - 1); x += h + 0.0006; });
    lathe(out, [[0.0249, x], [0.04, x], [0.04, x + 0.028], [0.0249, x + 0.028]], 48, 0.5); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('aRound', new THREE.Float32BufferAttribute(round, 3)); geo.setAttribute('aTone', new THREE.Float32BufferAttribute(tone, 1));
  const mesh = new THREE.Mesh(geo, material); mesh.frustumCulled = false; group.add(mesh); return { group, geo, half: SLEEVE }; };

if (typeof document === 'undefined' && typeof self !== 'undefined' && typeof self.postMessage === 'function') self.onmessage = ({ data }) => { try { const { P, N, L } = posed(data); self.postMessage({ key: data.key, P, N, L }, [P.buffer, N.buffer, L.buffer]); } catch (error) { self.postMessage({ key: data.key, error: String(error?.message || error) }); } };
